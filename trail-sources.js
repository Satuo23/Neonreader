'use strict';

// A trail reads the same local, language-scoped records as Collision. Each
// build is a snapshot; no snippets, search history or index are persisted.
const TrailSources = (() => {
  const {fold, label} = CollisionSources;
  // Mask pasted addresses too. Whitespace preserves UTF-16 reader positions.
  const mask = s => /[/?#]|www\./i.test(s)
    ? s.replace(/(?:https?:\/\/|www\.|\/\/|(?:^|\s)[^\s/?#]+\.[^\s./?#]+[/?#])\S*/gi,
        address => ' '.repeat(address.length))
    : s;
  const spaces = s => s.replace(/\s+/g,' ').trim();
  const skip = new Set(fold(
    'about above after again almost already also another around away back because before being below between both could '+
    'each even every first from have having here into just keep know last like made make makes many might more most much '+
    'next often once only other over people read reading really same should some still such take takes than that their them '+
    'then there these they thing things this those through very want were what when where which while will with without '+
    'would your yourself does doesn didn never someone something always different instead example think thought '+
    'question text article idea ideas saved title link answer words ever look enough well little said says '+
    'aslında bazı bazen başka belki bile biraz biri böyle bunu buna bunun bütün daha dahil değil demek diye '+
    'eğer gibi hangi hatta için kadar nasıl neden nedir önce olan olarak olur olabilir sonra sanki şimdi sadece '+
    'şeyler zaman aynı birçok çünkü hemen yeni yoksa önceki yapmak veya yine yerde yalnızca '+
    'kayıtlı bağlantı başlık metin makale fikir soru yanıt cevap bize bizim sana senin sizin onlar kendi'
  ).split(/\s+/));

  // Shared vocabulary is evidence of literal overlap only. Accent folding
  // follows the library search keyboard rules; show the source spelling.
  function terms(text, lang) {
    const found = new Map();
    const words = mask(text).normalize().toLocaleLowerCase(lang).matchAll(/\p{L}[\p{L}\p{M}]*/gu);
    for (const [word] of words) {
      if (word.length < 4 || word.length > 36) continue;
      const token = fold(word);
      if (/^\p{L}{4,36}$/u.test(token) && !skip.has(token)) found.set(token, word);
    }
    return found;
  }
  function overlap(a,b,lang) {
    const left = terms(a,lang), right = terms(b,lang);
    return [...left].filter(([key])=>right.has(key)).map(([,word])=>word);
  }

  // Lead a search hit with enough context to read its sentence. An excerpt
  // handed to passage() can also be opened directly in the original article.
  function lead(field, at) {
    if (at <= 0) return 0;
    const hit = LibraryFind.offset(field,at);
    const start = Math.max(0,hit-180);
    const prefix = field.raw.slice(start,hit);
    const boundary = [...prefix.matchAll(/[.!?…]["'”’)]*\s+|\n+/gu)].at(-1);
    if (boundary) return start+boundary.index+boundary[0].length;
    return start ? start + Math.max(0,prefix.search(/\s/)) : 0;
  }

  function passage(row,offset=0) {
    const body = row.body;
    const content = pos => {
      while (pos<body.length && /\s/.test(body[pos])) pos++;
      return pos;
    };
    let start = content(Number.isSafeInteger(offset) ? Math.max(0,Math.min(body.length,offset)) : 0);
    if (start && /[\uDC00-\uDFFF]/.test(body[start])) start--;
    let end = Math.min(start+640,body.length);
    if (end<body.length) {
      const chunk = body.slice(start,end+1);
      // Use a natural pause where possible, even in single-paragraph imports.
      const breaks = Array.from(chunk.matchAll(/[.!?…]["'”’)]*(?=\s)|\n/gu), m=>m.index+m[0].length);
      const close = breaks.filter(i=>i>=230 && i<=640).at(-1);
      const gap = chunk.search(/\s(?=\S*$)/u);
      if (close) end = start+close;
      else if (gap>=300) end = start+gap;
      if (/[\uDC00-\uDFFF]/.test(body[end])) end--;
    }
    const next = content(end);
    return {text:spaces(body.slice(start,end)),start,next:next<body.length ? next : null};
  }

  function build() {
    const lang = language, cards = deck();
    const rows = CollisionSources.current(cards);
    for (const card of cards) {
      if (card.studyType==='insight' && card.language===lang) {
        const row = rows.get(CollisionSources.key({kind:'concept',id:card.id}));
        if (row) row.insight = true;
      }
    }
    // A selection or bookmark can begin *inside* a private address. Redact
    // the full article first, then project its masked characters onto every
    // child using the original UTF-16 offsets. Do not use a shortened name
    // derived from the unmasked material as a second route to the address.
    const articles=new Map();
    for(const row of rows.values())if(row.kind==='article'){
      row.body=mask(row.body);
      articles.set(row.ref.id,row.body);
    }
    for (const row of rows.values()) {
      const parent=articles.get(row.ref.id);
      row.origin = spaces(mask(row.origin));
      if(row.kind==='highlight' && parent){
        row.body=parent.slice(row.position,row.position+row.body.length);
        row.name=CollisionSources.trim(spaces(row.body),72);
      }else if(row.kind==='bookmark' && parent){
        const part=parent.slice(row.position,row.position+801);
        const cleaned=part.trim()?CollisionSources.trim(part,800):'';
        if(cleaned!==row.body && (row.body.startsWith(row.name.slice(0,12)) ||
            /^\s/u.test(cleaned) || !cleaned.trim())){
          row.name=CollisionSources.trim(spaces(cleaned),90);
        }
        row.body=cleaned;
      }else if(row.kind!=='article'){
        row.body=mask(row.body);
        if(row.kind==='note')row.name=CollisionSources.trim(spaces(row.body),72);
      }
      row.name = spaces(mask(row.name)) || label(row.kind,lang);
      if(!row.body.trim()){
        row.redacted=true;
        row.body=label(row.kind,lang);
      }
    }
    // Build normalized fields lazily. Browsing an unrelated authored trail
    // or opening the unfiltered picker need not fold every large import.
    let index;
    const fields = () => index ||= Array.from(rows.values(),row=>({
      row, item:{updated:row.at}, kind:row.kind,
      fields:[row.name,row.body,row.origin].map(raw=>({raw,key:fold(raw)}))
    }));
    function search(query='',kind='all') {
      const phrase = fold(query).trim();
      const accepts = row=>kind==='all' || kind===row.kind || (kind==='insight' && row.insight);
      if (!phrase) return [...rows.values()].filter(accepts).sort((a,b)=>b.at-a.at).map(row=>({row,offset:0}));
      const {results,terms} = LibraryFind.query(fields().filter(({row})=>accepts(row)),phrase);
      return results.map(({row:entry})=>{
        const body = entry.fields[1];
        let at = body.key.indexOf(phrase);
        if (at===-1) at = Math.min(...terms.map(t=>body.key.indexOf(t)).filter(i=>i>=0));
        return {row:entry.row,offset:Number.isFinite(at)?lead(body,at):0};
      });
    }

    function match(text,exclude=new Set()) {
      const wanted = terms(text,lang);
      if (!wanted.size) return [];
      // Search once per field, allocating only actual hits in large books.
      // terms() admits letters only. Bound the pattern even if a full article
      // is passed instead of a short fragment.
      const pattern = wanted.size<=160
        ? new RegExp('(?:^|[^\\p{L}])('+[...wanted.keys()].join('|')+')(?=$|[^\\p{L}])','gu')
        : /(\p{L}+)/gu;
      const ranked = [];
      for (const {row,fields:[name,body]} of fields()) {
        if (exclude.has(row.key) || exclude.has(row.ref.id)) continue;
        const hits = new Map();
        for (const f of [name,body]) {
          if (hits.size===wanted.size) break;
          for (const m of f.key.matchAll(pattern)) {
            const term = m[1];
            if (!wanted.has(term) || hits.has(term)) continue;
            const at = f===name ? null : m.index+m[0].length-term.length;
            hits.set(term,{at,weight:1+(f===name?1:0)+Math.min(10,term.length)/10});
            if (hits.size===wanted.size) break;
          }
        }
        if (!hits.size) continue;
        // Keep the explanation honest: every word we cite must be in the
        // actual excerpt or its title, not scattered through a long book.
        const best = [...hits.values()].filter(hit=>hit.at!==null).sort((a,b)=>b.weight-a.weight)[0];
        const offset = best ? lead(body,best.at) : 0;
        const window = terms(row.name+' '+passage(row,offset).text,lang);
        const shared = [...hits.keys()].filter(key=>window.has(key));
        if (!shared.length) continue;
        const score = shared.reduce((n,key)=>n+hits.get(key).weight,0);
        ranked.push({row,offset,words:shared.map(key=>window.get(key)),score});
      }
      ranked.sort((a,b)=>b.score-a.score || b.row.at-a.row.at);
      const selected = [], used = new Set();
      for (const {row,offset,words} of ranked) {
        if (used.has(row.ref.id)) continue;
        selected.push({row,offset,words});
        used.add(row.ref.id);
        if (selected.length===6) break;
      }
      return selected;
    }
    return {rows,search,passage,match};
  }
  return {build,overlap};
})();
if (typeof module!=='undefined') module.exports=TrailSources;


// Investigations operate on the active, URL-masked catalogue only. Return
// offsets and exact excerpts. Nothing is indexed outside this invocation.
const InquirySources = (() => {
  const {fold,trim,label,key} = CollisionSources;
  const clean = s => s.replace(/\s+/gu,' ').trim();
  const redact = s => s.replace(/(?:https?:\/\/|www\.|\/\/|(?:^|\s)[^\s/?#]+\.[^\s./?#]+[/?#])\S*/gi,' ');
  const ignore = new Set(fold(
    'about above after again almost already also another around away back because before being below between both could '+
    'each even every first from have having here into just keep know last like made make makes many might more most much '+
    'next often once only other over people read reading really same should some still such take takes than that their them '+
    'then there these they thing things this those through very want were what when where which while will with without '+
    'would your yourself does doesn didn never someone something always different instead example think thought '+
    'question text article idea ideas saved title link answer words else ever look enough well little said says '+
    'come came went time city more found write about later earlier everyone everything anything three four five '+
    'room person door before during study story year years change changes different important best tomorrow today '+
    'aslında bazı bazen başka belki bile biraz biri böyle bunu buna bunun bütün daha dahil değil demek diye '+
    'eğer gibi hangi hatta için kadar nasıl neden nedir önce olan olarak olur olabilir sonra sanki şimdi sadece '+
    'şeyler zaman aynı birçok çünkü hemen yeni yoksa önceki yapmak veya yine yerde yalnızca '+
    'kayıtlı bağlantı başlık metin makale fikir soru yanıt cevap bize bizim sana senin sizin onlar kendi '+
    'daha herkes kimse hiçbir başka hakkında insan insanlar kendini olur oldu bugün günler böyle aynı şunu orada '+
    'bunun nasıl oldu bunu burada ayrıca iki üç yarın önce birisi bütün şeyler bazen örnek örneğin'
  ).split(/\s+/));

  const fragments = value => [...value.matchAll(/\p{L}[\p{L}\p{M}]*/gu)]
    .map(m=>({word:m[0],at:m.index,k:fold(m[0])}))
    .filter(t=>t.k.length>=4 && t.k.length<=40 && !ignore.has(t.k));

  // The author supplies the subject terms of each chapter. Do not infer
  // relationships from arbitrary words in its fictional setting.
  // An ambiguous word needs a second local clue. For instance, a family
  // expectation by itself says nothing about visual attention in a gallery.
  const broad=new Set(fold(
    'expectation expectations performance observation recognition commitment promise radio family '+
    'responsibility assumption assumptions counting detection listening hearing demand targets gaming memory '+
    'expertise decisions measurement observer sibling siblings fiction change changes music '+
    'beklenti beklentiler performans gözlem tanıma bağlılık radyo aile sorumluluk varsayımlar '+
    'sayma dinleme işitme talep hedefler bellek uzmanlık karar ölçüm gözlemci kardeşler'
  ).split(' '));
  function topic(story,lang) {
    const terms=new Map();
    for(const term of story?.terms||[]){
      const phrase=fold(term).match(/\p{L}+/gu)?.join(' ');
      if(!phrase||phrase.length<4||phrase.length>78||ignore.has(phrase))continue;
      const specific=phrase.length>=6 || /^(jung|riya|niyet|ihlas|nefis|algi)$/.test(phrase);
      const weight=phrase.includes(' ')?20:broad.has(phrase)?5:specific?10:4;
      terms.set(phrase,{weight});
    }
    return compile(terms,lang,true);
  }

  function keywords(text,lang) {
    const terms=new Map(), tokens=fragments(text);
    for(const {k} of tokens){
      // A long technical term or a precise single-term vocabulary lookup
      // can stand alone. Ordinary words need a second, nearby match.
      const anchor=tokens.length===1 && k.length>=5 && fold(text.trim())===k;
      const weight=anchor||k.length>=12?10:k.length>=6?5:3;
      terms.set(k,{weight});
    }
    for(let i=1;i<tokens.length;i++){
      const prev=tokens[i-1], here=tokens[i];
      if(/^[\s-]+$/u.test(text.slice(prev.at+prev.word.length,here.at))){
        terms.set(prev.k+' '+here.k,{weight:19});
      }
    }
    return compile(terms,lang,false);
  }

  function compile(terms,lang,authored){
    if(!terms.size)return null;
    const variants=new Map();
    for(const [term,{weight}] of terms){
      variants.set(term,{term,weight});
      if(lang==='tr'&&authored&&term.length>=5&&term.endsWith('k')){
        const soft=term.slice(0,-1)+'g';
        if(!terms.has(soft))variants.set(soft,{term,weight,soft:true});
      }
    }
    // Pattern fragments come from bounded letter sequences only. Never
    // interpolate a raw title, regular expression or private URL.
    const alternatives=[...variants.keys()].sort((a,b)=>b.length-a.length)
      .map(v=>v.replaceAll(' ','[\\s-]{1,6}')).join('|');
    const suffix=!authored?'':lang==='tr'?
      "(?:['’]?(?:(?:lar|ler)?(?:imiz|umuz|iniz|unuz|leri|lari|si|su|ini|unu|ina|ine|una|une|in|un|im|um|nin|nun|li|lu|yi|yu|ya|ye|i|u|a|e)?(?:dan|den|tan|ten|da|de|ta|te|la|le)?))":
      "(?:['’]?s)?";
    return {variants,rx:new RegExp('(?:^|[^\\p{L}\\p{M}])((?:'+alternatives+'))('+suffix+')(?=$|[^\\p{L}\\p{M}])','gu')};
  }

  // Find a cluster in one region of the text. A word on page 1 and a
  // second on page 80 cannot form a match. Keep offsets in UTF-16.
  function strongest(raw,query) {
    if(!query||!raw)return;
    const field={raw,key:fold(raw)};
    const recent=new Map();
    let best;
    query.rx.lastIndex=0;
    for(let m;(m=query.rx.exec(field.key));){
      const base=m[1].replace(/[\s-]+/gu,' ');
      const meta=query.variants.get(base);
      if(!meta||(meta.soft&&!/^[iuae]/.test(m[2])))continue;
      const end=query.rx.lastIndex, start=end-m[1].length-m[2].length;
      for(const [word,last] of recent)if(end-last.start>185)recent.delete(word);
      const duplicate=recent.has(meta.term);
      recent.set(meta.term,{start,end,weight:meta.weight});
      if(duplicate)continue;
      const ranked=[...recent.values()].sort((a,b)=>b.weight-a.weight);
      const hits=ranked.filter(h=>ranked[0].weight<19||h.weight>=10).slice(0,4);
      const score=hits.reduce((n,x)=>n+x.weight,0);
      if(score<10||score<=(best?.score||0))continue;
      best={score,hits};
      if(score>=55)break;
    }
    if(!best)return;
    const at=Math.min(...best.hits.map(h=>h.start));
    const words=best.hits.map(h=>clean(raw.slice(LibraryFind.offset(field,h.start),LibraryFind.offset(field,h.end))));
    return {score:best.score,words,at:LibraryFind.offset(field,at)};
  }

  function recommend({text,stories,lang}){
    const body=redact(text).slice(0,1800);
    const matches=[];
    stories.forEach((story,id)=>{
      const hit=strongest(body,topic(story,lang));
      if(!hit)return;
      const direct=hit.words.some(w=>fold(w)===fold(story.topic||''));
      matches.push({id,words:hit.words,score:hit.score+(direct?2:0)});
    });
    // Do not offer three chapters on the strength of the same lone word.
    const reasons=new Set();
    return matches.sort((a,b)=>b.score-a.score).filter(m=>{
      const reason=m.words.map(fold).sort().join('|');
      if(reasons.has(reason))return false;
      reasons.add(reason);
      return true;
    }).slice(0,3);
  }

  function nearby(body,at){
    const prefix=body.slice(Math.max(0,at-110),at);
    const part=prefix.split(/[.!?…]["'”’)]*\s+|\n+/u).at(-1);
    if(part.length===prefix.length&&at>110){
      const boundary=part.search(/\s+/u);
      return boundary<0?at:at-part.length+boundary;
    }
    return at-part.length;
  }

  function matches(query,source,exclude=new Set(),accept=()=>true){
    if(!query)return [];
    const found=[];
    for(const row of source.rows.values()){
      if(row.redacted||exclude.has(row.ref.id)||exclude.has(row.key)||!accept(row))continue;
      const hit=strongest(row.body,query);
      if(!hit)continue;
      const start=nearby(row.body,hit.at);
      let cut=source.passage(row,start);
      // If a paragraph break cut the evidence, start with the first hit.
      const visible=()=>hit.words.every(w=>cut.text.includes(w));
      if(!visible())cut=source.passage(row,hit.at);
      if(!visible())continue;
      found.push({row,offset:cut.start,words:hit.words,quote:cut.text,score:hit.score});
    }
    const ids=new Set();
    return found.sort((a,b)=>b.score-a.score||b.row.at-a.row.at).filter(hit=>{
      const id=hit.row.ref.id;
      if(ids.has(id))return false;
      ids.add(id);
      return true;
    }).slice(0,6);
  }

  function connections({story,source,lang,exclude}) {
    return matches(topic(story,lang),source,exclude);
  }

  function related({text,source,lang,exclude}) {
    return matches(keywords(redact(text).slice(0,900),lang),source,exclude);
  }

  // A cue is an invitation to inspect wording. It is never a verdict on
  // whether the writer's explanation is correct or the two sources agree.
  const cues = [
    ['turn', /but|however|although|despite|instead|except|nevertheless|whereas|unlike|oysa|ama|fakat|ancak|buna ragmen|aksine|halbuki|yine de|buna karsilik/],
    ['condition', /only if|unless|provided that|as long as|only when|if|eger|yalnizca|ancak o zaman|kosuluyla|takdirde|surece/],
    ['cause', /because|therefore|as a result|due to|led to|resulted in|caused by|cunku|bu nedenle|bu yuzden|sonuc olarak|yol acti|neden oldu|sayesinde/],
    ['certainty', /always|every|all|never|nobody|everyone|impossible|without exception|asla|daima|her zaman|hicbir|herkes|kesinlikle|imkansiz/],
    ['doubt', /might|perhaps|probably|suggests|possibly|seems|appears to|belki|olabilir|muhtemelen|gorunuyor|dusunduruyor|olasi/]
  ].map(([kind,pattern])=>[kind,new RegExp('(?:^|[^\\p{L}])('+pattern.source+')(?=$|[^\\p{L}])','u')]);
  function hint(line){
    const text=line.value,field={raw:text,key:fold(text)};
    for(const [kind,rx] of cues){
      const hit=rx.exec(field.key);
      if(!hit)continue;
      const end=hit.index+hit[0].length;
      return {kind,marker:text.slice(LibraryFind.offset(field,end-hit[1].length),LibraryFind.offset(field,end))};
    }
    const data=text.match(/(?:^|[^\p{L}\p{N}])(%?\d+(?:[.,]\d+)?(?:\s?%|\s?(?:percent|per cent|yüzde))?)(?![\p{L}\p{N}])/iu);
    if(data)return {kind:'number',marker:data[1]};
  }

  function reading(lines,lang){
    const tr=lang==='tr', t=(en,turkish)=>tr?turkish:en;
    const markers=lines.map(hint);
    let chosen=0, best=-1;
    for(const [i,line] of lines.entries()){
      const score=(markers[i]?markers[i].kind==='number'?2:4:0)+
        (line.value.length>=24&&line.value.length<=270?2:0)+Math.min(line.value.length,140)/140;
      if(score>best){chosen=i;best=score}
    }
    const clue=markers[chosen];
    const line=lines[chosen], previous=lines[chosen-1], next=lines[chosen+1];
    if(!clue)return {line};
    const {kind,marker}=clue;
    const term='“'+marker+'”';
    const labels={
      turn:t('The turn at '+term,term+' ile yön değişimi'),
      condition:t('The boundary at '+term,term+' ile gelen koşul'),
      cause:t('Trace '+term,term+' bağını izle'),
      certainty:t('Test the reach of '+term,term+' ne kadar kapsayıcı?'),
      doubt:t('Read without '+term,term+' olmadan oku'),
      number:t('Put '+marker+' in context',marker+' ve bağlamı')
    };
    const parts=line.value.split(marker);
    const left=clean(parts[0]||previous?.value||'');
    const right=clean(parts.slice(1).join(marker));
    const clauses=left&&right?' “'+trim(left,110)+'” / “'+trim(right,110)+'”.':'';
    const detail={
      turn:t(`${term} marks a qualification or reversal.${clauses} The second claim may limit the first; retaining only the opening claim may distort the argument.`,
        `${term} bir sınırlama veya yön değişikliğini gösteriyor.${clauses} İkinci iddia ilkini sınırlayabilir; yalnızca başlangıcı almak argümanı çarpıtabilir.`),
      condition:t(`${term} introduces a boundary.${clauses} The claim may not apply when that condition fails. Treat the condition as part of the argument, not a universal rule.`,
        `${term} bir sınır getiriyor.${clauses} Koşul gerçekleşmediğinde iddia geçerli olmayabilir. Koşulu argümanın parçası olarak oku.`),
      cause:t(`${term} signals an asserted causal link.${clauses} The direction could matter: association alone cannot establish which factor causes the other, or rule out a third factor.`,
        `${term} öne sürülen nedensel bağı gösteriyor.${clauses} Yön önemli olabilir: birlikte değişim tek başına nedenselliği veya üçüncü bir etkenin yokluğunu göstermez.`),
      certainty:t(`${term} extends this claim across cases. A genuine exception within its stated scope would undermine a universal claim; a case outside that scope would not.`,
        `${term} iddianın kapsamını genişletiyor. Belirtilen kapsam içindeki gerçek bir istisna evrensel iddiayı zayıflatır; kapsam dışındaki durum zayıflatmaz.`),
      doubt:t(`${term} makes the claim provisional. Removing that word would turn a possibility into a stronger assertion without adding evidence.`,
        `${term} iddiayı ihtimale bağlıyor. Bu sözü kaldırmak yeni kanıt eklemeden iddiayı daha kesin hâle getirir.`),
      number:t(`${marker} is a quantity, not an explanation. Its interpretation depends on the population, unit, baseline and time period; these may not all be specified in the excerpt.`,
        `${marker} bir nicelik, açıklama değil. Yorumu evrene, birime, karşılaştırma noktasına ve döneme bağlıdır; bunların tümü alıntıda belirtilmemiş olabilir.`)
    };
    const paired=previous && line.value.startsWith(marker) && ['turn','cause'].includes(kind);
    const focus=paired?previous:line;
    const second=paired?line:kind==='number'?(next||previous):null;
    const finding={label:labels[kind],detail:detail[kind]};
    if(second && second.value!==focus.value)finding.quote=second.value;
    return {line:focus,finding};
  }

  // A small bilingual conceptual vocabulary, not a language model. Each lens
  // describes a transferable mechanism; aliases are evidence of a possible
  // connection, not proof that the authors agree or even mean the same thing.
  const lenses = [
    ['feedback',
      ['Feedback loops','A result can become an input to the next round. A process that reinforces itself may accelerate; one that corrects its own error may stabilise.','A loop needs a return path; an isolated consequence is not feedback.','feedback loop|reinforcing loop|positive feedback|negative feedback|self-reinforcing|self-correcting|vicious cycle|virtuous cycle|circular causality'],
      ['Geri bildirim döngüleri','Bir sonuç sonraki turun girdisi olabilir. Kendini güçlendiren süreç hızlanabilir; kendi hatasını düzelten süreç dengelenebilir.','Bir döngü için geri dönüş yolu gerekir; tek bir sonuç geri bildirim değildir.','geri bildirim|geri besleme|kısır döngü|erdemli döngü|kendini güçlendiren|kendini düzelten|döngüsel nedensellik']],
    ['proxy',
      ['When a measure becomes a target','An indicator can stop tracking the thing it was designed to represent once rewards depend on the indicator. Behaviour adapts to the measurement.','A target alone is not evidence of gaming; look for divergence between the measure and the underlying goal.','goodhart|campbell law|proxy metric|performance indicator|metric gaming|teaching to the test|target fixation|perverse incentive'],
      ['Ölçü hedefe dönüştüğünde','Ödüller göstergeye bağlandığında gösterge temsil ettiği hedefi artık yansıtmayabilir. Davranış ölçüme uyum sağlar.','Tek başına bir hedef manipülasyon kanıtı değildir; ölçü ile asıl amaç arasındaki ayrışmayı ara.','goodhart|campbell yasası|vekil ölçüt|performans göstergesi|ölçüt manipülasyonu|sınava yönelik öğretim|ters teşvik']],
    ['selection',
      ['The missing denominator','Observing only what passes a filter can make an outcome seem more common or successful than it is in the whole population.','Identify what the sampling process excluded; the observed group may still be representative.','survivorship bias|selection bias|sampling bias|ascertainment bias|nonresponse bias|missing denominator|publication bias'],
      ['Eksik payda','Yalnızca filtreden geçenleri gözlemlemek, bir sonucu tüm grupta olduğundan daha yaygın veya başarılı gösterebilir.','Örnekleme sürecinin neyi dışarıda bıraktığına bak; gözlenen grup yine de temsili olabilir.','hayatta kalma yanlılığı|seçilim yanlılığı|seçim yanlılığı|örneklem yanlılığı|yayın yanlılığı|eksik payda']],
    ['attention',
      ['Attention has a cost','Prioritising one signal can improve its processing while making competing signals harder to notice. Better focus is not always better awareness.','This analogy concerns selective processing, not a claim that every missed signal has the same cause.','selective attention|inattentional blindness|change blindness|attentional tunneling|attentional narrowing|attentional aperture|spotlight attention'],
      ['Dikkatin bedeli','Bir sinyale öncelik vermek onun işlenmesini iyileştirirken rakip sinyallerin fark edilmesini zorlaştırabilir. Daha iyi odak her zaman daha geniş farkındalık değildir.','Bu benzerlik seçici işlemeyle ilgilidir; her kaçırılan sinyalin nedeni aynı değildir.','seçici dikkat|dikkat körlüğü|değişim körlüğü|dikkat daralması|dikkat tüneli|dikkat açıklığı']],
    ['tradeoff',
      ['The price of a choice','Choosing one option can consume resources that would otherwise serve another. Optimising a single outcome may hide what has been sacrificed.','Compare the best feasible alternative, not every imaginable alternative.','opportunity cost|trade-off|tradeoff|foregone alternative|resource allocation|speed-accuracy tradeoff|speed accuracy trade-off'],
      ['Seçimin bedeli','Bir seçenek, başka bir seçeneğe ayrılabilecek kaynakları tüketebilir. Tek sonucu iyileştirmek vazgeçilen şeyi gizleyebilir.','Hayal edilebilecek her seçeneği değil, uygulanabilir en iyi alternatifi karşılaştır.','fırsat maliyeti|alternatif maliyet|ödünleşim|kaynak tahsisi|hız doğruluk dengesi']],
    ['prior',
      ['Expectations shape interpretation','Existing beliefs influence how ambiguous evidence is interpreted. New observations can be used either to update the belief or to protect it.','Different mechanisms can produce similar interpretations; do not infer that a person is biased simply from a disagreement.','confirmation bias|motivated reasoning|belief perseverance|predictive processing|prior belief|expectation bias|top-down processing'],
      ['Beklentiler yorumu biçimlendirir','Önceki inançlar belirsiz kanıtların nasıl yorumlandığını etkiler. Yeni gözlemler inancı güncellemek veya korumak için kullanılabilir.','Farklı mekanizmalar benzer yorumlar doğurabilir; anlaşmazlıktan tek başına yanlılık çıkarma.','doğrulama yanlılığı|güdülenmiş akıl yürütme|inançta ısrar|öngörücü işleme|öncül inanç|beklenti yanlılığı|yukarıdan aşağı işleme']],
    ['adaptation',
      ['Short-term relief, long-term adaptation','A repeated response to a stimulus can change the response itself. What helps once may behave differently after repeated exposure.','Habituation and sensitisation can move in opposite directions; do not assume the same kind of adaptation across domains.','habituation|sensitization|sensitisation|hedonic adaptation|diminishing returns|tolerance development|desensitization'],
      ['Kısa vadeli rahatlama, uzun vadeli uyum','Uyarana tekrar verilen yanıt, yanıtın kendisini değiştirebilir. Bir defa işe yarayan etki tekrarlı maruziyette farklılaşabilir.','Alışma ve duyarlılaşma zıt yönlerde olabilir; her alanda aynı uyumu varsayma.','alışma|duyarlılaşma|hedonik adaptasyon|azalan getiri|duyarsızlaşma|tolerans gelişimi']],
    ['agency',
      ['Incentives and hidden objectives','Someone acting on behalf of another may face rewards or information different from those of the person they serve. The resulting choices need not reflect the stated objective.','Different incentives are not proof of intentional deception; examine information and reward structures.','principal-agent|principal agent|agency problem|moral hazard|information asymmetry|incentive misalignment'],
      ['Teşvikler ve gizli amaçlar','Bir başkası adına karar veren kişi farklı ödüllerle veya bilgilerle karşılaşabilir. Seçimleri açıklanan amaçla örtüşmeyebilir.','Farklı teşvikler kasıtlı aldatmanın kanıtı değildir; bilgi ve ödül yapısını incele.','vekalet sorunu|asil vekil|ahlaki tehlike|bilgi asimetrisi|teşvik uyumsuzluğu']],
    ['threshold',
      ['Nonlinear change','A small change can have a disproportionately large effect near a threshold. The same intervention may make little difference far from it.','Identify the threshold and whether the evidence actually shows a discontinuity.','tipping point|phase transition|critical mass|threshold effect|nonlinear response|network effect'],
      ['Doğrusal olmayan değişim','Eşik yakınında küçük bir değişim orantısız derecede büyük sonuç doğurabilir. Aynı müdahale eşikten uzakta pek fark yaratmayabilir.','Eşiği belirle ve kanıtın gerçekten bir süreksizlik gösterip göstermediğini incele.','devrilme noktası|faz geçişi|kritik kütle|eşik etkisi|doğrusal olmayan tepki|ağ etkisi']],
    ['confounding',
      ['An alternative causal path','Two observations may move together because a third factor influences both, or because the direction of influence is reversed.','A correlation can still reflect causation; the alternative path must be checked against evidence.','confounding variable|common cause|reverse causality|omitted variable|spurious correlation|confounding factor'],
      ['Alternatif nedensellik yolu','İki gözlem birlikte değişebilir çünkü bir üçüncü etken ikisini de etkiliyordur veya etki yönü ters olabilir.','Korelasyon yine de nedensellik içerebilir; alternatif yolu kanıtla karşılaştır.','karıştırıcı değişken|ortak neden|ters nedensellik|atlanmış değişken|sahte korelasyon|karıştırıcı etken']]
  ];

  function discoveries({row,snippet,source,lang}){
    if(row.redacted||row.kind==='link')return [];
    const found=[];
    for(const [id,en,tr] of lenses){
      const [title,detail,caution,aliases]=lang==='tr'?tr:en;
      const vocabulary=aliases.split('|').map(a=>fold(a).replace(/[^\p{L}]+/gu,' ').trim());
      // Hyphens and spaces are interchangeable; precise multiword strings
      // and curated distinctive words are the only signals.
      const q=topic({terms:vocabulary},lang);
      const anchor=strongest(snippet.text,q);
      if(!anchor)continue;
      const claims=anchor.words.map(fold);
      const peers=matches(q,source,new Set([row.ref.id]),p=>['article','concept','word'].includes(p.kind))
        .map(p=>({...p,novel:p.words.some(w=>!claims.includes(fold(w)))}))
        .sort((a,b)=>Number(b.novel)-Number(a.novel)||b.score-a.score);
      found.push({id,title,detail,caution,words:anchor.words,score:anchor.score,peers:peers.slice(0,2)});
    }
    return found.sort((a,b)=>Number(!!b.peers.length)-Number(!!a.peers.length)||b.score-a.score).slice(0,3);
  }

  // The opening paragraph need not contain the article's main mechanism.
  // Search the remaining text for a precise conceptual clue and open the
  // actual passage, rather than claiming to have summarised the whole book.
  function deeper({row,snippet,source,lang}){
    if(row.kind!=='article'||row.redacted||snippet.next===null)return [];
    const remaining=row.body.slice(snippet.next), found=[];
    for(const [id,en,tr] of lenses){
      const [title,,,aliases]=lang==='tr'?tr:en;
      const q=topic({terms:aliases.split('|').map(a=>fold(a).replace(/[^\p{L}]+/gu,' ').trim())},lang);
      const hit=strongest(remaining,q);
      if(!hit)continue;
      const at=snippet.next+hit.at;
      const cut=source.passage(row,Math.max(snippet.next,nearby(row.body,at)));
      if(hit.words.every(w=>cut.text.includes(w)))found.push({id,title,offset:cut.start,quote:cut.text,words:hit.words,score:hit.score});
    }
    return found.sort((a,b)=>b.score-a.score||a.offset-b.offset).slice(0,2);
  }

  function inspect({row,snippet,source,stories,lang}){
    const tr=lang==='tr', t=(en,turkish)=>tr?turkish:en;
    const isCard=row.kind==='word'||row.kind==='concept';
    const isLink=row.kind==='link';
    const text=snippet.text;
    const visible=isLink&&text===label('link',lang)?'':text;
    if(row.redacted&&!isLink){
      const detail=t('This selection contains only an address. Its contents stay out of the investigation.',
        'Bu seçim yalnızca adres içeriyor. Adres incelemenin dışında kalır.');
      return {focus:'',findings:[{label:t('Address hidden','Adres gizlendi'),detail}],related:[],chapters:[]};
    }
    const query=isCard&&snippet.start===0 ? row.name : visible;
    const exclude=new Set([row.ref.id]);
    let peers=query?related({text:query,source,lang,exclude}):[];
    if(isCard && query!==text){
      const ids=new Set(peers.map(p=>p.row.ref.id));
      peers=peers.concat(related({text,source,lang,exclude}).filter(p=>!ids.has(p.row.ref.id)));
    }
    const chapters=visible?recommend({text:visible,stories,lang}):[];
    const findings=[];
    const lines=Annotations.sentences(text,lang).map(({start,end})=>({value:text.slice(start,end)}));
    const chosen=reading(lines.length?lines:[{value:text}],lang);
    let focus=chosen.line.value;
    const id=row.ref.id;
    const parent=source.rows.get(key({kind:'article',id}));
    function pair(other,title,detail,offset=0) {
      if(!other||other.redacted||other.key===row.key)return;
      const cut=source.passage(other,offset);
      if(!cut.text)return;
      findings.push({label:title,detail,quote:cut.text,target:{row:other,offset:cut.start}});
    }
    if(isLink){
      const title=trim(visible,96);
      findings.push({action:'add',
        label:t('Open the text behind the title','Başlığın ardındaki metne ulaş'),
        detail:visible?
          t(`Only the title “${title}” is saved. Add the article text to trace its evidence. Any matches here use the title alone.`,
            `Yalnızca “${title}” başlığı kayıtlı. Dayanaklarını incelemek için makale metnini ekle. Buradaki eşleşmeler yalnızca başlığa dayanıyor.`):
          t('There is only an address here. Paste the article to start with a passage. The address stays out of the investigation.',
            'Bu kayıtta yalnızca bir adres var. Bir bölümden başlamak için makaleyi yapıştır. Adres incelemenin dışında kalır.')});
      return {focus:visible,findings,related:peers,chapters};
    }
    if(isCard&&snippet.start===0){
      focus=row.name;
      const saved=clean(row.body.slice(row.body.indexOf('\n')+1));
      const term='“'+trim(row.name,90)+'”';
      if(saved) findings.push({
        label:row.kind==='word'?t('Your definition','Senin tanımın'):row.insight?t('Your earlier insight','Önceki çıkarımın'):t('Your saved answer','Kayıtlı yanıtın'),
        detail:row.kind==='word'?
          t(`Use ${term} in a sentence. Check which part of the definition your example brings out.`,
            `${term} ifadesini bir cümlede kullan. Örneğinin tanımın hangi yönünü ortaya çıkardığına bak.`):
          t(`Say what ${term} means to you now. Compare the part you remembered most clearly with the detail you left out.`,
            `${term} ifadesinin bugün sana ne anlattığını söyle. En iyi hatırladığın kısımla atladığın ayrıntıyı karşılaştır.`),
        quote:source.passage(row,row.body.indexOf('\n')+1).text
      });
    }

    if(row.kind==='note'||row.kind==='highlight'){
      const note=row.kind==='note';
      const other=source.rows.get(key({kind:note?'highlight':'note',id,part:row.ref.part}));
      pair(other,note?t('The line behind your note','Notunun dayandığı satır'):t('Your note on this line','Bu satırdaki notun'),
        note?t('Compare your interpretation with the exact words you marked. Look for a detail your note added.',
          'Kendi yorumunla vurguladığın sözleri karşılaştır. Notunun eklediği bir ayrıntıyı ara.'):
          t('Separate the words on the page from the interpretation you wrote beside them.',
          'Metindeki sözlerle yanına yazdığın yorumu birbirinden ayır.'));
    }
    if(parent&&['note','bookmark','highlight'].includes(row.kind)){
      const before=nearby(parent.body,Math.max(0,row.position-1));
      const prefix=clean(parent.body.slice(before,row.position));
      const bookmark=row.kind==='bookmark';
      pair(parent,
        bookmark?t('Just before your bookmark','Yer iminin hemen öncesi'):t('Read the surrounding lines','Çevresindeki satırları oku'),
        prefix?t('Start a little earlier in “'+trim(parent.name,90)+'”. Read up to your mark, then across it.',
                 '“'+trim(parent.name,90)+'” içinde biraz geriden başla. İşaretine kadar oku, sonra devam et.'):
          t('Read on from the mark in “'+trim(parent.name,90)+'” to see what follows.',
            '“'+trim(parent.name,90)+'” içinde işaretlediğin yerden sonrasını oku.'),before);
    }
    if(row.kind==='article'){
      const local=[...source.rows.values()].filter(x=>x.ref.id===id && ['highlight','bookmark'].includes(x.kind)
        && x.position>=snippet.start && x.position<(snippet.next??row.body.length));
      const marked=local.find(x=>x.kind==='highlight')||local[0];
      if(marked) pair(marked,marked.kind==='bookmark'?t('Your bookmark here','Buradaki yer imin'):t('A line you marked','İşaretlediğin bir satır'),
        t('Revisit the part of “'+trim(row.name,90)+'” you marked in this passage.',
          '“'+trim(row.name,90)+'” metninde bu bölümde işaretlediğin yere dön.'));
    }
    if(chosen.finding&&(!isCard||snippet.start!==0))findings.push(chosen.finding);
    if(row.kind==='article'&&findings.length<3){
      // Seek an independently readable section elsewhere in this source.
      // Do not match against the currently visible section.
      const pattern=keywords(focus,lang);
      const start=snippet.start, end=snippet.next??row.body.length;
      const other=[{body:row.body.slice(end),base:end},{body:row.body.slice(0,start),base:0}]
        .map(part=>({...part,hit:strongest(part.body,pattern)})).filter(p=>p.hit)
        .sort((a,b)=>b.hit.score-a.hit.score)[0];
      if(other){
        const offset=other.base+nearby(other.body,other.hit.at);
        const chunk=source.passage(row,offset);
        const quote=other.base?chunk.text:clean(row.body.slice(chunk.start,Math.min(start,chunk.next??start))).slice(0,640).replace(/[\uD800-\uDBFF]$/u,'');
        const shared=other.hit.words.slice(0,2).join(' · ');
        if(quote&&!text.includes(quote)&&other.hit.words.every(w=>quote.includes(w))){
          findings.push({label:other.base?t('Later in the article','Makalenin devamında'):t('Earlier in the article','Makalenin başlarında'),
            detail:t(`Follow “${shared}” to a second passage. Compare how the writer uses the same wording in both places.`,
              `“${shared}” ifadesini başka bir bölüme kadar izle. Yazarın aynı sözleri iki yerde nasıl kullandığını karşılaştır.`),
            quote,offset:chunk.start});
        }
      }
    }
    if(!findings.length){
      // An isolated fragment may have no argument, cue or counterpart.
      // Seed a literal, editable search with a phrase found in the source.
      const tokens=fragments(focus);
      const phrases=[];
      for(const [i,token] of tokens.entries()){
        const prev=tokens[i-1], end=token.at+token.word.length;
        const joined=prev && end-prev.at<=52 && /^[\s-]+$/u.test(focus.slice(prev.at+prev.word.length,token.at));
        phrases.push(focus.slice(joined?prev.at:token.at,end));
      }
      const query=phrases.sort((a,b)=>b.length-a.length)[0]||
        focus.slice(0,52).replace(/[\uD800-\uDBFF]$/u,'');
      findings.push({action:'search',query,
        label:t('Find “'+query+'”','“'+query+'” ifadesini ara'),
        detail:t('Search the English library for “'+query+'”.',
          'Türkçe kitaplıkta “'+query+'” ifadesini ara.')});
    }
    return {focus,findings:findings.slice(0,3),related:peers.slice(0,5),chapters};
  }
  return {inspect,connections,recommend,related,discoveries,deeper};
})();
if(typeof module!=='undefined')module.exports.InquirySources=InquirySources;
