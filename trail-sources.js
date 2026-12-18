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

  function matches(query,source,exclude=new Set(),accept=()=>true,distinct=false){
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
    const ids=new Set(), excerpts=new Set();
    return found.sort((a,b)=>b.score-a.score||b.row.at-a.row.at).filter(hit=>{
      const id=hit.row.ref.id;
      const phrase=distinct&&fold(hit.quote);
      if(ids.has(id)||(distinct&&excerpts.has(phrase)))return false;
      ids.add(id);
      if(distinct)excerpts.add(phrase);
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
    if(/[?？]["'”’)]*$/u.test(text))return;
    for(const [kind,rx] of cues){
      const hit=rx.exec(field.key);
      if(!hit)continue;
      const end=hit.index+hit[0].length;
      const before=field.key.slice(0,end-hit[1].length).trimEnd();
      const after=field.key.slice(end).trimStart();
      // “After all”, “as if”, “anything but” and clock times are poor
      // evidence for a universal claim, condition or reversal.
      if(hit[1]==='all'&&(/(?:^| )(?:after|above|at|in|first of|not)$/.test(before)||/^(?:of a sudden|the same)\b/.test(after)))continue;
      if(hit[1]==='every'&&/^(?:day|week|month|year|morning|night|evening|hour|minute|second|\d+)\b/.test(after))continue;
      if(hit[1]==='if'&&/(?:^| )(?:as|what|wonder|wondered|asked|see|know)$/.test(before))continue;
      if(hit[1]==='but'&&/(?:^| )(?:anything|nothing|all)$/.test(before))continue;
      const at=LibraryFind.offset(field,end-hit[1].length);
      return {kind,marker:text.slice(at,LibraryFind.offset(field,end)),at};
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
      certainty:t('Test the reach of '+term,term+' ifadesinin kapsamı'),
      doubt:t('Read without '+term,term+' olmadan oku'),
      number:t('Put '+marker+' in context',marker+' ve bağlamı')
    };
    const at=clue.at??line.value.indexOf(marker);
    const left=clean(line.value.slice(0,at)||previous?.value||'').replace(/[,;]$/u,'');
    const right=clean(line.value.slice(at+marker.length)).replace(/^[,;]\s*/u,'');
    const clauses=left&&right?' “'+trim(left,110)+'” / “'+trim(right,110)+'”.':'';
    const detail={
      turn:t(`${term} marks a qualification or reversal.${clauses} Reading only the first part can hide the qualification.`,
        `${term} bir sınırlama veya yön değişikliğini gösteriyor.${clauses} Yalnızca ilk kısmı okumak bu ayrımı gözden kaçırmana yol açabilir.`),
      condition:t(`${term} introduces a boundary.${clauses} The claim may not apply when that condition fails. Treat the condition as part of the argument, not a universal rule.`,
        `${term} bir sınır getiriyor.${clauses} Koşul gerçekleşmediğinde iddia geçerli olmayabilir. Koşulu argümanın parçası olarak oku.`),
      cause:t(`${term} can introduce a causal explanation.${clauses} Check which factor changes first and whether another factor could affect both.`,
        `${term} bir neden açıklamasına işaret edebilir.${clauses} Önce hangi etkenin değiştiğine ve üçüncü bir etkenin ikisini de etkileyip etkilemediğine bak.`),
      certainty:t(`${term} extends this claim across cases. Look for an exception among the very cases it covers.`,
        `${term} iddianın kapsamını genişletiyor. İddianın kapsadığı durumlar arasında bir istisna ara.`),
      doubt:t(`${term} makes the claim provisional. Removing that word would turn a possibility into a stronger assertion without adding evidence.`,
        `${term} iddiayı ihtimale bağlıyor. Bu sözü kaldırmak yeni kanıt eklemeden iddiayı daha kesin hâle getirir.`),
      number:t(`${marker} depends on what was counted. Check the population, unit, baseline and time period in the surrounding lines.`,
        `${marker} ifadesini yorumlarken çevresindeki satırlara bak. Hangi grubun, ölçü biriminin, karşılaştırma noktasının ve zaman aralığının kullanıldığını kontrol et.`)
    };
    // Where the grammar makes the direction clear, show the proposed
    // explanation and the observation separately, in that order.
    if(kind==='cause'&&left&&right&&!/\b(?:not|never|no|isn.t|wasn.t|didn.t|couldn.t|degil|asla)\b/u.test(fold(line.value))){
      const markerKey=fold(marker);
      const backwards=['because','due to','caused by','cunku'].includes(markerKey);
      const forwards=['therefore','as a result','led to','resulted in','bu nedenle','bu yuzden','sonuc olarak'].includes(markerKey);
      if((backwards||forwards)&&!(at===0&&backwards&&markerKey!=='cunku')&&!(markerKey==='as a result'&&/^of /i.test(right))){
        const [reason,result]=(backwards?[right,left]:[left,right]).map(s=>s.replace(/\.$/u,''));
        detail.cause=t(
          'The writer uses '+term+' to propose “'+trim(reason,125)+'” as an explanation for “'+trim(result,125)+'”. Look for a similar case where the proposed cause was absent. If the outcome still occurred, another route may lead to the same result.',
          'Yazar '+term+' ifadesiyle “'+trim(reason,125)+'” bölümünü “'+trim(result,125)+'” için olası bir açıklama olarak sunuyor. Öne sürülen nedenin bulunmadığı benzer bir örneğe bak. Sonuç yine ortaya çıkıyorsa aynı sonuca giden başka bir yol olabilir.');
      }
    }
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
      ['Geri bildirim döngüleri','Bir sonuç sonraki turun girdisi olabilir. Kendini güçlendiren süreç hızlanabilir; kendi hatasını düzelten süreç dengelenebilir.','Bir döngü için geri dönüş yolu gerekir; tek bir sonuç geri bildirim değildir.','geri bildirim döngüsü|geri besleme döngüsü|kısır döngü|erdemli döngü|kendini güçlendiren|kendini düzelten|döngüsel nedensellik']],
    ['proxy',
      ['When a measure becomes a target','An indicator can stop tracking the thing it was designed to represent once rewards depend on the indicator. Behaviour adapts to the measurement.','A target alone is not evidence of gaming; look for divergence between the measure and the underlying goal.','goodhart|campbell law|proxy metric|performance indicator|performance metric|metric gaming|teaching to the test|target fixation|perverse incentive'],
      ['Ölçü hedefe dönüştüğünde','Ödüller göstergeye bağlandığında gösterge temsil ettiği hedefi artık yansıtmayabilir. Davranış ölçüme uyum sağlar.','Tek başına bir hedef manipülasyon kanıtı değildir; ölçü ile asıl amaç arasındaki ayrışmayı ara.','goodhart|campbell yasası|vekil ölçüt|performans göstergesi|performans ölçütü|ölçüt manipülasyonu|sınava yönelik öğretim|ters teşvik']],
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
      ['When a signal becomes familiar','A repeated response to a stimulus can change the response itself. What helps once may behave differently after repeated exposure.','Habituation and sensitisation can move in opposite directions; do not assume the same kind of adaptation across domains.','habituation|sensitization|sensitisation|hedonic adaptation|diminishing returns|tolerance development|desensitization'],
      ['Bir sinyale alışınca','Uyarana tekrar verilen yanıt, yanıtın kendisini değiştirebilir. Bir defa işe yarayan etki tekrarlı maruziyette farklılaşabilir.','Alışma ve duyarlılaşma zıt yönlerde olabilir; her alanda aynı uyumu varsayma.','alışma|duyarlılaşma|hedonik adaptasyon|azalan getiri|duyarsızlaşma|tolerans gelişimi']],
    ['agency',
      ['Incentives and hidden objectives','Someone acting on behalf of another may face rewards or information different from those of the person they serve. The resulting choices need not reflect the stated objective.','Different incentives are not proof of intentional deception; examine information and reward structures.','principal-agent|principal agent|agency problem|moral hazard|information asymmetry|incentive misalignment'],
      ['Teşvikler ve gizli amaçlar','Bir başkası adına karar veren kişi farklı ödüllerle veya bilgilerle karşılaşabilir. Seçimleri açıklanan amaçla örtüşmeyebilir.','Farklı teşvikler kasıtlı aldatmanın kanıtı değildir; bilgi ve ödül yapısını incele.','vekalet sorunu|asil vekil|ahlaki tehlike|bilgi asimetrisi|teşvik uyumsuzluğu']],
    ['threshold',
      ['Nonlinear change','A small change can have a disproportionately large effect near a threshold. The same intervention may make little difference far from it.','Identify the threshold and whether the evidence actually shows a discontinuity.','tipping point|phase transition|critical mass|threshold effect|nonlinear response|network effect'],
      ['Doğrusal olmayan değişim','Eşik yakınında küçük bir değişim orantısız derecede büyük sonuç doğurabilir. Aynı müdahale eşikten uzakta pek fark yaratmayabilir.','Eşiği belirle ve kanıtın gerçekten bir süreksizlik gösterip göstermediğini incele.','devrilme noktası|faz geçişi|kritik kütle|eşik etkisi|doğrusal olmayan tepki|ağ etkisi']],
    ['confounding',
      ['An alternative causal path','Two observations may move together because a third factor influences both, or because the direction of influence is reversed.','A correlation can still reflect causation; the alternative path must be checked against evidence.','confounding variable|common cause|reverse causality|omitted variable|spurious correlation|confounding factor'],
      ['Alternatif nedensellik yolu','İki gözlem birlikte değişebilir çünkü bir üçüncü etken ikisini de etkiliyordur veya etki yönü ters olabilir.','Korelasyon yine de nedensellik içerebilir; alternatif yolu kanıtla karşılaştır.','karıştırıcı değişken|ortak neden|ters nedensellik|atlanmış değişken|sahte korelasyon|karıştırıcı etken']],
    ["sunk", ["The pull of sunk costs", "Time or money already spent can make walking away feel wasteful. That feeling can tip the next decision towards spending even more.", "Set aside what cannot be recovered. Count any future benefit of the work already done, along with the cost of switching.", "sunk cost|sunk costs|sunk cost fallacy|escalation of commitment|throwing good money after bad|too much invested to quit|already spent too much to stop|come too far to quit"], ["Batık maliyetin ağırlığı", "Harcadığımız zaman ya da para yüzünden vazgeçmek bize israf gibi gelebilir. Sırf o emek boşa gitmesin diye daha da çok harcayabiliriz.", "Geri alamayacağın masrafı hesabın dışında tut. Bugüne kadarki emeğinin ileride sağlayacağı faydayı ve başka bir seçeneğe geçmenin bedelini hesaba kat.", "batık maliyet|batık maliyet yanılgısı|batık maliyet safsatası|bu kadar emek verdikten sonra|bu kadar para harcadıktan sonra|bunca emek boşa gitmesin|buraya kadar gelmişken vazgeçemem"]],
    ["social", ["Borrowed certainty", "When the right move is unclear, other people’s choices can serve as clues. A crowd can form even when everyone is following the same first guess.", "Trace the first few decisions. A hundred independent observations carry different weight from a hundred copies of one observation.", "social proof|informational cascade|information cascade|herd behaviour|herd behavior|bandwagon effect|followed the crowd|following the crowd|everyone else was doing it"], ["Kalabalığa güvenmek", "Ne yapacağımızı kestiremediğimizde başkalarının seçimini ipucu sayabiliriz. Herkes aynı ilk tahmini izlese bile ortaya bir kalabalık çıkabilir.", "İlk birkaç kararı geriye doğru izle. Yüz bağımsız gözlemle tek gözlemi tekrarlayan yüz kişinin sözü aynı ağırlığı taşımaz.", "sosyal kanıt|sosyal ispat|bilgi şelalesi|bilgi kaskadı|sürü davranışı|sürü psikolojisi|çoğunluğa uyma|kalabalığa uydu|herkes öyle yapıyordu"]],
    ["bottleneck", ["Where the queue forms", "One step can limit the output of an entire process. Speeding up an earlier step may fill the waiting room faster while the number of finished jobs stays flat.", "Check where work keeps piling up. A brief queue after a rush can disappear without any change in capacity.", "production bottleneck|capacity bottleneck|bottleneck|rate limiting step|binding constraint|theory of constraints|single point of congestion|throughput constraint"], ["Kuyruğun başladığı yer", "Bir süreçte tek bir aşama toplam üretimi sınırlayabilir. Önceki aşamayı hızlandırınca bekleyen işler çoğalır ama tamamlanan iş sayısı aynı kalabilir.", "İşin sürekli nerede biriktiğine bak. Anlık bir yoğunluğun ardından oluşan kuyruk, kapasite artmadan da eriyebilir.", "üretim darboğazı|kapasite darboğazı|darboğaz|hız sınırlayıcı basamak|hız kısıtlayıcı adım|kısıtlar teorisi|kapasite kısıtı|darboğazı aşmak"]],
    ["loss", ["The weight of a loss", "Giving up something we expect to keep can matter more to us than gaining the same amount. The starting point shapes which side of that comparison we feel.", "Compare equally large changes with similar odds and consequences. A loss that puts a basic need out of reach can have a greater practical cost.", "loss aversion|loss averse|aversion to losses|losses loom larger|fear of losing what we have|losses hurt more than gains|pain of a loss"], ["Kaybın ağırlığı", "Elimizde kalacağını düşündüğümüz bir şeyi kaybetmek, aynı miktarı kazanmaktan daha ağır basabilir. Neyi kayıp sayacağımızı başlangıç noktamız belirler.", "Miktarı, olasılığı ve sonuçları benzer değişimleri karşılaştır. Temel bir ihtiyacını karşılamanı engelleyen bir kaybın gerçek bedeli daha yüksek olabilir.", "kayıptan kaçınma|kayıplardan kaçınma|kaybetmekten kaçınma|sahip olduklarını kaybetme korkusu|elindekini kaybetme korkusu|kaybın acısı|kayıplar kazançlardan daha"]],
    ["defaults", ["The choice made by doing nothing", "A preset option takes effect when someone skips a decision. Changing that one setting can shift the outcome even if everyone still has exactly the same choices.", "Check how easy it is to switch. People may keep a setting because they prefer it, overlook it or find the alternative hard to reach.", "default effect|default option|default setting|preselected option|preselected by default|automatic enrolment|automatic enrollment|opt out system|checked by default"], ["Hiçbir şey yapmayınca seçilen", "Bir kararı atladığımızda önceden seçilmiş seçenek geçerli olur. Seçenekler aynı kalsa bile başlangıç ayarını değiştirmek sonucu değiştirebilir.", "Diğer seçeneğe geçmenin ne kadar kolay olduğuna bak. İnsanlar ilk ayarı beğenebilir, fark etmeyebilir ya da değiştirmeyi zahmetli bulabilir.", "varsayılan seçenek|varsayılan ayar|varsayılanın etkisi|önceden işaretlenmiş|otomatik katılım|otomatik kayıt sistemi|varsayılan olarak seçili|varsayılan olarak işaretli"]],
    ["retrieval", ["The moment the page closes", "Trying to recall an idea before checking the source gives you practice finding it again. It also exposes gaps that can stay hidden while the answer is in view.", "Check the attempt against the source. A fluent answer can still contain an error, especially after rehearsing it several times.", "retrieval practice|active recall|testing effect|practice testing|recall from memory|retrieve from memory|closed book practice|self quizzing|free recall test"], ["Sayfa kapanınca", "Kaynağa bakmadan önce bir fikri hatırlamaya çalışmak, onu yeniden akla getirmeyi kolaylaştırabilir. Cevap gözünün önündeyken fark etmediğin eksikler de ortaya çıkar.", "Hatırladıklarını kaynakla karşılaştır. Yanlış bir bilgiyi birkaç kez tekrarladığında onu da akıcı biçimde anlatabilirsin.", "aktif hatırlama|aktif geri çağırma|geri getirme alıştırması|hatırlama alıştırması|hatırlama pratiği|test etkisi|kendini sınama|kitabı kapatıp hatırlamaya|bellekten geri çağırma"]],
    ["anchoring", ["The first number in the room", "An early number can become a starting point for a later estimate. Even after making adjustments, people may stay surprisingly close to it.", "Check whether the starting figure contains useful information. Try an independent estimate before looking at it.", "anchoring bias|anchoring effect|price anchoring|anchor price|numerical anchor|anchoring and adjustment|initial price anchor|first offer advantage"], ["İlk duyduğun sayı", "İlk duyduğumuz sayı sonraki tahminlerimize başlangıç noktası olabilir. Tahminimizi birkaç kez düzeltsek bile o sayıya şaşırtıcı ölçüde yakın kalabiliriz.", "İlk sayının işe yarar bir bilgi taşıyıp taşımadığına bak. Sayıyı görmeden önce kendi tahminini yapmayı dene.", "çapa etkisi|çapalama etkisi|çapalama yanlılığı|çıpalama etkisi|çıpalama yanlılığı|fiyat çıpası|fiyat çapası|sayısal çıpa|çapalama ve düzeltme"]],
    ["commonpool", ["A shared resource, a private reward", "When many people draw from a limited resource, each can keep the benefit of taking a little more while everyone shares the cost of depletion.", "Look for rules, replenishment and cooperation. A shared resource can last when its users have ways to coordinate.", "tragedy of the commons|common pool resource|commons dilemma|overgrazing|overfishing|shared aquifer|depletion of shared resources|common pasture"], ["Ortak kaynak, kişisel kazanç", "Birçok kişi sınırlı bir kaynaktan yararlandığında, fazladan alınan payın getirisi tek kişiye kalabilir. Kaynak azaldıkça bunun bedelini herkes öder.", "Kaynağın nasıl yenilendiğine, kurallara ve iş birliğine bak. Kullanıcılar birlikte hareket edebildiğinde ortak bir kaynak uzun süre dayanabilir.", "müştereklerin trajedisi|ortak malların trajedisi|ortak kaynakların trajedisi|ortak havuz kaynağı|ortak mera|aşırı otlatma|aşırı avlanma|ortak su kaynağı"]],
    ["lag", ["A correction in transit", "When the result of a decision arrives late, the old signal can prompt a second correction. The two adjustments may add up to more than anyone intended.", "Compare the delay with the time between decisions. A slow response causes trouble here only if someone acts again before seeing its effect.", "delayed feedback|feedback delay|time lag|response lag|bullwhip effect|delayed adjustment|overcorrection|lag between action and effect"], ["Sonucu beklemeden", "Bir kararın etkisi geç ortaya çıktığında eski bilgiye bakıp ikinci kez müdahale edebiliriz. İki müdahale birleşince hedefi aşabiliriz.", "Gecikme süresini iki karar arasındaki süreyle karşılaştır. Burada sorun, ilk kararın etkisi görülmeden yeniden harekete geçildiğinde doğar.", "gecikmeli geri bildirim|geri bildirim gecikmesi|gecikmeli geri besleme|kamçı etkisi|gecikmeli tepki|tepki gecikmesi|aşırı düzeltme|etkisini göstermeden"]],
    ["framing", ["The same facts, a different frame", "Two descriptions can be equivalent and still draw attention to different parts of a choice. The wording can shift which option feels attractive.", "Translate both descriptions into counts with the same total and time period. A different comparison group can change the facts as well as the wording.", "framing effect|framing bias|gain frame|loss frame|positive framing|negative framing|equivalent descriptions|framed as a gain|framed as a loss"], ["Aynı bilgi, başka bir çerçeve", "İki ifade aynı bilgiyi verirken bir seçimin farklı yönlerini öne çıkarabilir. Anlatım biçimi hangi seçeneğin cazip göründüğünü değiştirebilir.", "İki ifadeyi de aynı dönem ve aynı toplam üzerinden sayılara çevir. Karşılaştırılan grup değişiyorsa bilginin kendisi de değişebilir.", "çerçeveleme etkisi|çerçeveleme yanlılığı|kazanç çerçevesi|kayıp çerçevesi|olumlu çerçeveleme|olumsuz çerçeveleme|kazanç olarak sunuldu|kayıp olarak sunuldu"]]
  ];

  // Compile only the editorial dictionary. Article text and matches live for
  // one inspection. A single union of the aliases also scans long articles
  // for later passages without folding each book once per mechanism.
  const dictionaries = new Map();
  function dictionary(lang){
    if(dictionaries.has(lang))return dictionaries.get(lang);
    const owners=new Map(), byID=new Map();
    for(const [id,en,tr] of lenses){
      const [title,detail,caution,aliases]=lang==='tr'?tr:en;
      const terms=[...new Set(aliases.split('|').map(a=>fold(a).replace(/[^\p{L}]+/gu,' ').trim()))];
      const query=topic({terms},lang);
      byID.set(id,{id,title,detail,caution,query});
      for(const key of terms)owners.set(key,id);
    }
    const all=topic({terms:[...owners.keys()]},lang);
    const result={byID,owners,all};
    dictionaries.set(lang,result);
    return result;
  }
  function patterns(lang){
    return Array.from(dictionary(lang).byID.values(),({id,title,detail,caution})=>({id,title,detail,caution}));
  }
  function examples({id,source,lang,exclude=new Set()}){
    const lens=dictionary(lang).byID.get(id);
    if(!lens)return [];
    return matches(lens.query,source,exclude,row=>row.kind==='article',true);
  }
  function discoveries({row,snippet,source,lang}){
    if(row.redacted||row.kind==='link')return [];
    const nearbyLenses=[];
    for(const {id,title,detail,caution,query} of dictionary(lang).byID.values()){
      const anchor=strongest(snippet.text,query);
      if(anchor)nearbyLenses.push({id,title,detail,caution,query,words:anchor.words,score:anchor.score});
    }
    // Limit full scans even when a glossary lists every concept in one place.
    const found=nearbyLenses.sort((a,b)=>b.score-a.score).slice(0,5).map(({query,...d})=>{
      const claims=d.words.map(fold);
      const peers=matches(query,source,new Set([row.ref.id]),p=>['article','concept','word'].includes(p.kind),true)
        .filter(p=>fold(p.quote)!==fold(snippet.text))
        .map(p=>({...p,novel:p.words.some(w=>!claims.includes(fold(w)))}))
        .sort((a,b)=>Number(b.novel)-Number(a.novel)||b.score-a.score);
      return {...d,peers:peers.slice(0,2)};
    });
    return found.sort((a,b)=>Number(!!b.peers.length)-Number(!!a.peers.length)||b.score-a.score).slice(0,3);
  }

  function deeper({row,snippet,source,lang}){
    if(row.kind!=='article'||row.redacted||snippet.next===null)return [];
    const {byID,owners,all}=dictionary(lang);
    const raw=row.body.slice(snippet.next);
    const field={raw,key:fold(raw)};
    const results=[], seen=new Set();
    all.rx.lastIndex=0;
    for(const m of field.key.matchAll(all.rx)){
      const meta=all.variants.get(m[1].replace(/[\s-]+/gu,' '));
      if(!meta||meta.weight<10||(meta.soft&&!/^[iuae]/.test(m[2])))continue;
      const id=owners.get(meta.term);
      if(!id||seen.has(id))continue;
      const end=m.index+m[0].length;
      const at=snippet.next+LibraryFind.offset(field,end-m[1].length-m[2].length);
      const word=clean(row.body.slice(at,snippet.next+LibraryFind.offset(field,end)));
      let cut=source.passage(row,Math.max(snippet.next,nearby(row.body,at)));
      if(!cut.text.includes(word))cut=source.passage(row,at);
      if(!cut.text.includes(word))continue;
      seen.add(id);
      if(results.some(r=>r.offset===cut.start))continue;
      results.push({id,title:byID.get(id).title,offset:cut.start,quote:cut.text,words:[word],score:meta.weight});
      if(results.length===2)break;
    }
    return results;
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
  return {inspect,connections,recommend,related,discoveries,deeper,patterns,examples};
})();
if(typeof module!=='undefined')module.exports.InquirySources=InquirySources;


// Compare statements in URL-masked local articles. A match needs two
// independent signals: shared subject wording and different claim language.
// This reports the wording, never a verdict about which author is right.
const PassageEvidence = (() => {
  const {fold} = CollisionSources;
  const stop = new Set(fold(
    'the and are was were did does has had have for one two three four five six first second last new old long short large small their these those there that this how when where what which who why whom both them they his her she our you your its about above after again almost already also another around away back because before being below between each even every from having here into just keep know like made make makes many more most much next often once only other over people read reading really same should some still such take takes than then thing things through very want with without would someone something different instead example think thought question text article idea ideas saved title link answer words else ever look enough well little said says come came went time year years month months week weeks days day season period level levels later earlier everyone everything anything found find report reports reported study studies case cases research researchers data analysis observation observed evidence sample group groups results result show shows showed suggests change changes changed important best number total average higher lower general common might may could can will must always never all sometimes usually often during across under but now according recent both clearly today tomorrow compare direct compared measured possible likely effect effects significant while although since based found published public private experience using support seems rather another explain first several test small part however history estimate details different scientists experts concluded conclusion percentage rate rates point points high low growth daily percent cent yüzde red blue green door room house city road left right side open closed issue fact work better worse come goes get think problem good bad morning night people increase increased increases decrease decreased decreases rise rises fell rose decline reduce reduced reducing fall improve improved growth showed evidence higher lower bought sold output authors author result additional reading text viewed year quarter number '+
    'bir bu şu olan olur olmaz oldu daha bazı aslında bazen başka belki bile biraz biri böyle bunu buna bunun bütün değil demek diye eğer gibi hangi hatta için kadar nasıl neden nedir önce olarak olabilir sonra sanki şimdi sadece şeyler zaman aynı birçok çünkü hemen yeni yoksa önceki yapmak veya yine yerde yalnızca kayıtlı bağlantı başlık metin makale fikir soru yanıt cevap bize bizim sana senin sizin onlar kendi herkes kimse hiçbir hakkında insan insanlar kendini bugün günler şunu orada burada ayrıca iki üç yarın birisi örnek örneğin ancak sonuç araştırma araştırmacılar araştırmaya çalışma çalışmada göre bazı gösteriyor sonuçlar sonuçları önemli artış azalış artarken azaldı arttı küçük büyük fark hafta dönem bazen genellikle tüm her ilk geçen ilk son ile ama kadar sırada zaman daha çok çokça yüksek düşük içinde göre önce sonra ayrı farklı aynı yıl ay boyunca yeni veri veriler grup oran kişi ortalama toplam bulundu göre önemli için kanıt fazla azdır üzerinde diğer kesin birinci ikinci yıl '
  ).split(/\s+/));
  // Patterns match complete tokens in a folded sentence. Convert the match
  // back to its original spelling before showing it, including Turkish case.
  const cues = {
    up:'increase[sd]?|increasing|ris(?:e[sn]?|ing)|rose|grew|grow(?:s|ing|n)?|gain(?:s|ed)?|improve(?:s|d)?|raised?|boost(?:s|ed)?|doubled|climbed|surged|higher|faster|artti|artiyor|artar|artmis(?:tir)?|yukseldi|yukseliyor|buyudu|cogaldi|iyilesti|artirdi|hizlandi|yukselt(?:ir|ti)',
    down:'decrease[sd]?|decreasing|decline[sd]?|declining|fall(?:ing|en|s)?|fell|drop(?:s|ped)?|shrank|shrink(?:s|ing)?|cut(?:s)?|lower(?:s|ed)?|reduc(?:e[sd]?|ing)|slower|halved|slowed|worsened|azaldi|azaliyor|azalir|azalmis(?:tir)?|dustu|dusuyor|kuculdu|azaltti|geriledi|kotulesti|yavasladi|dusurdu',
    negative:'did not|does not|do not|was not|were not|is not|are not|could not|cannot|can not|has not|have not|had not|didn t|doesn t|don t|isn t|wasn t|won t|no evidence|no significant|no effect|no change|unchanged|unaffected|never|artmadi|arttirmadi|artirmadi|azalmadi|azaltmadi|degismedi|olusturmadi|etkilemedi|olmadi|yoktu|degildir|gostermedi|dusmedi|yukselmedi|bulunamadi',
    hedge:'may|might|could|possibly|perhaps|probably|tentative(?:ly)?|uncertain|appears? to|seems? to|suggests?|olabilir|edebilir|artabilir|azalabilir|etkileyebilir|muhtemelen|belki|olasi|dusunduruyor|gorunuyor',
    absolute:'always|every|all|guarantees?|inevitably|certainly|without exception|invariably|definitely|necessarily|daima|butun|her zaman|her durumda|istisnasiz|kesinlikle|mutlaka|tum|kacinilmaz',
    condition:'only if|only when|only in|unless|provided that|limited to|depends on|except for|restricted to|yalnizca|sadece|kosuluyla|surece|takdirde|baglidir|haric',
    cause:'caus(?:e[sd]?|ing)|because|led to|leads? to|resulted in|due to|brought about|produced|drove|neden (?:oldu|olur|oluyor)|yol (?:acti|acar|aciyor)|sebep oldu|cunku|sayesinde',
    association:'(?:correlate[sd]?|associated|association|linked|relationship|covaries) (?:with|between|to)|correlation|coincided with|corresponded to|iliskili(?:dir|ydi)?|iliski|korelasyon|baglanti|birlikte degisti|eslik etti',
    positive:'helps?|helped|worked|supports?|support(?:ed|s)|effective|predict(?:s|ed)?|affect(?:s|ed)?|found|yararli|etkiledi|etkilidir|destekledi|gosterdi'
  };
  const rules=Object.entries(cues).map(([name,expression])=>[name,new RegExp('(?:^| )('+expression+')(?= |$)','g')]);

  // Stream sentence-sized windows. Avoid building a second copy of a book
  // or computing offsets in a normalized string with a different length.
  function eachSentence(row,start,end,visit) {
    const body=row.body;
    const split=/[.!?…。！？]+["'»”’)}\]]*(?=\s|$)|[\r\n\u2028\u2029]+/gu;
    split.lastIndex=start;
    let cursor=start;
    // Search or a previous 640-character slice can land inside a statement.
    // Never turn a sentence fragment into a more confident assertion.
    const partial=start>0&&!/(?:[.!?…。！？]["'»”’)}\]]*|[\r\n\u2028\u2029])\s*$/u.test(body.slice(Math.max(0,start-1000),start));
    function take(until){
      if(partial&&cursor===start)return;
      while(cursor<until&&/\s/u.test(body[cursor]))cursor++;
      while(until>cursor&&/\s/u.test(body[until-1]))until--;
      if(until-cursor<18||until-cursor>320)return;
      const quote=body.slice(cursor,until);
      if(/[?？]["'»”’)}\]]*$/u.test(quote))return;
      visit({row,quote,offset:cursor});
    }
    for(let hit;cursor<end&&(hit=split.exec(body));){
      if(split.lastIndex>end)break;
      if(hit[0]==='.'&&/(?:^|\s)(?:mr|mrs|ms|dr|prof|sn|doç|av|e\.g|i\.e|fig|no|\p{Lu})\.$/iu.test(body.slice(Math.max(cursor,hit.index-11),split.lastIndex)))continue;
      take(split.lastIndex);
      cursor=split.lastIndex;
    }
    if(end===body.length)take(end);
  }
  function analyse(quote){
    const tokens=[];
    let normalized='';
    for(const match of quote.matchAll(/\p{L}[\p{L}\p{M}]*|\d+/gu)){
      const key=fold(match[0]);
      if(normalized)normalized+=' ';
      tokens.push({key,at:match.index,end:match.index+match[0].length,pos:normalized.length});
      normalized+=key;
    }
    if(tokens.length<3)return;
    const signs={}, omitted=new Set();
    for(const [type,pattern] of rules){
      pattern.lastIndex=0;
      for(let hit;(hit=pattern.exec(normalized));){
        const index=tokens.findIndex(t=>t.pos===pattern.lastIndex-hit[1].length);
        if(index<0)continue;
        const last=index+hit[1].split(' ').length-1;
        if(type==='negative'&&tokens[last+1]?.key==='only')continue;
        if(type==='hedge'&&hit[1]==='may'&&(/^\d/.test(tokens[last+1]?.key)||['in','during','by','since','until','from'].includes(tokens[index-1]?.key)))continue;
        for(let i=index;i<=last;i++)omitted.add(i);
        signs[type]??=quote.slice(tokens[index].at,tokens[last].end);
      }
    }
    const pct=[...quote.matchAll(/(?:[%]\s*\d+(?:[.,]\d+)?|(?:\d+(?:[.,]\d+)?)\s*(?:%|per cent|percent\b)|yüzde\s+\d+(?:[.,]\d+)?)/giu)];
    if(pct.length===1&&!/\d\s*(?:[-–—]|to)\s*\d/iu.test(quote)){
      signs.percent=pct[0][0];
      signs.value=Number(signs.percent.match(/\d+(?:[.,]\d+)?/)[0].replace(',','.'));
    }
    if(!Object.keys(signs).length)return;
    const terms=new Map();
    tokens.forEach((t,i)=>{
      if(!omitted.has(i)&&t.key.length>=3&&t.key.length<=36&&!stop.has(t.key)&&/^\p{L}+$/u.test(t.key))terms.set(t.key,t);
    });
    if(terms.size<2)return;
    return {terms,signs,quote};
  }
  function relation(a,b){
    // Negated verbs never count as an opposite movement. Mixed directions
    // or several quantities in a sentence are deliberately left ambiguous.
    const direction=s=>s.up&&s.down?null:s.up||s.down;
    if(a.negative||b.negative){
      if(a.negative&&b.negative)return;
      const stated=a.negative?b:a;
      const signal=direction(stated)||stated.positive||stated.cause||stated.association;
      if(signal)return ['negation',a.negative||signal,b.negative||signal,9];
      return;
    }
    if(direction(a)&&direction(b)&&!!a.up!==!!b.up)return ['direction',direction(a),direction(b),10];
    if(a.cause&&!a.association&&b.association&&!b.cause||b.cause&&!b.association&&a.association&&!a.cause)
      return ['causation',a.cause||a.association,b.cause||b.association,9];
    if(a.absolute&&!a.condition&&b.condition&&!b.absolute||b.absolute&&!b.condition&&a.condition&&!a.absolute)
      return ['scope',a.absolute||a.condition,b.absolute||b.condition,8];
    if(a.hedge&&!a.absolute&&b.absolute&&!b.hedge||b.hedge&&!b.absolute&&a.absolute&&!a.hedge)
      return ['certainty',a.hedge||a.absolute,b.hedge||b.absolute,8];
    if(a.percent&&b.percent&&a.value!==b.value)return ['quantity',a.percent,b.percent,6];
  }
  function shared(a,b){
    const same=[...a.terms.keys()].filter(k=>b.terms.has(k)).sort((p,q)=>a.terms.get(p).at-a.terms.get(q).at);
    if(same.length<2)return;
    const adjacent=(x,i,j)=>/^[\s-]{1,4}$/u.test(x.quote.slice(x.terms.get(i).end,x.terms.get(j).at));
    // Prefer the longest contiguous phrase in both excerpts, e.g. “urban
    // tree cover”. Do not join tokens separated by omitted qualifiers.
    let run=0, phrase='';
    for(let i=1;i<same.length;i++){
      const p=same[i-1], q=same[i];
      if(!adjacent(a,p,q)||!adjacent(b,p,q)){run=i;continue}
      if(i-run>=5)run++;
      const candidate=a.quote.slice(a.terms.get(same[run]).at,a.terms.get(q).end);
      if(candidate.length>phrase.length&&candidate.length<=72&&candidate.replace(/[\s-]/gu,'').length>=9)phrase=candidate;
    }
    if(phrase)return {words:[phrase],score:9+Math.min(5,same.length)};
    // Separated terms need more support than a distinctive word pair.
    const best=same.sort((p,q)=>q.length-p.length);
    if(best[1].length<5||best[0].length+best[1].length<(same.length>=3?11:14))return;
    return {words:best.slice(0,2).map(k=>a.quote.slice(a.terms.get(k).at,a.terms.get(k).end)),score:3+Math.min(5,same.length)};
  }
  function explain(kind,words,first,second,lang){
    const t=(en,tr)=>lang==='tr'?tr:en;
    const topic=words.map(w=>'“'+w+'”').join(' · ');
    const clues='“'+first+'” '+t('and','ve')+' “'+second+'”';
    const [title,insight,limit]={
      direction:[
        t('A reversal in direction','Yön değişikliği'),
        t('Both passages mention '+topic+'. The words '+clues+' point in opposite directions. A short rise can be part of a longer decline.',
          'İki metinde de '+topic+' geçiyor. '+clues+' ifadeleri zıt yönlere işaret ediyor. Kısa süreli bir yükseliş, daha uzun bir dönemdeki düşüşün parçası olabilir.'),
        t('Check that both statements track the same measure, group and period before treating them as conflicting.',
          'Çelişki sonucuna varmadan önce ölçütün, grubun ve dönemin aynı olup olmadığına bak.')],
      negation:[
        t('A limit on the claim','İddianın sınırı'),
        t('The wording around '+topic+' changes between '+clues+'. A result that disappears under different conditions can reveal where an explanation stops working.',
          'İki metinde de '+topic+' geçiyor. '+clues+' ifadelerini yan yana oku. Farklı koşullarda kaybolan bir sonuç, açıklamanın nerede geçerliliğini yitirdiğini gösterebilir.'),
        t('Identify exactly what is denied. Failure to detect a change cannot establish that a change is impossible.',
          'Hangi yargının olumsuzlandığını kontrol et. Değişimi saptayamamak değişimin imkânsız olduğunu göstermez.')],
      causation:[
        t('From association to cause','İlişkiden nedene'),
        t('The shared wording is '+topic+'. The expressions '+clues+' distinguish an observed association from a proposed cause.',
          'Ortak ifade '+topic+'. '+clues+' ifadelerinden biri birlikte değişime, diğeri olası bir nedene işaret ediyor.'),
        t('A third factor could affect both observations. Look for evidence that separates those possibilities.',
          'Üçüncü bir etken her iki gözlemi de etkileyebilir. Bu olasılıkları ayıran kanıtı ara.')],
      scope:[
        t('The exception that matters','Belirleyici istisna'),
        t('Two descriptions of '+topic+' differ in reach. Put '+clues+' side by side. One leaves room for cases that the broader statement might include.',
          'İki metinde de '+topic+' geçiyor. '+clues+' ifadelerini yan yana getir. Biri, daha geniş iddianın kapsayabileceği bazı durumları dışarıda bırakıyor.'),
        t('A narrow condition can refine a broad rule. Check whether the passages refer to the same cases.',
          'Bir koşul genel bir kuralı netleştirebilir. İki metnin aynı durumları ele alıp almadığına bak.')],
      certainty:[
        t('A jump in confidence','Kesinlik farkı'),
        t('Both passages mention '+topic+'. Compare '+clues+'. One leaves open a possibility, while the other makes a broader commitment.',
          'İki metinde de '+topic+' geçiyor. '+clues+' arasındaki fark, ihtimal tanımakla daha kapsamlı bir iddiada bulunmak arasındaki fark.'),
        t('Confidence in the wording can change even when the evidence stays the same. Check what each writer observed.',
          'Dayanak aynı kalsa bile ifadenin kesinliği değişebilir. Her yazarın ne gözlemlediğine bak.')],
      quantity:[
        t('What the percentages hide','Yüzdelerin gizlediği ayrıntı'),
        t('The passages share '+topic+' but cite '+clues+'. A smaller share in a much larger group can represent more people or events.',
          'İki metinde de '+topic+' geçiyor. '+clues+' oranlarını karşılaştırırken büyük bir gruptaki küçük payın daha fazla kişiye ya da olaya karşılık gelebileceğini hesaba kat.'),
        t('Check the denominator and whether each percentage is a share or a change from a baseline.',
          'Paydayı kontrol et. Her bir yüzde bir payı mı, başlangıca göre değişimi mi gösteriyor, ayırt et.')]
    }[kind];
    return {title,insight,limit};
  }
  function scan({row,snippet,source,lang}){
    if(!row||row.kind!=='article'||row.redacted||source.rows.get(row.key)!==row||!Number.isSafeInteger(snippet?.start)||snippet.start<0)return [];
    const start=snippet.start,end=Math.min(snippet.next??row.body.length,start+640);
    const seeds=[], keys=new Set();
    eachSentence(row,start,end,left=>{
      const parsed=analyse(left.quote);
      if(!parsed)return;
      seeds.push({left,parsed});
      for(const term of parsed.terms.keys())keys.add(term);
    });
    if(!seeds.length)return [];
    // Only letters from the bounded passage enter this prefilter. The later
    // token test enforces full-word equality and accounts for accents.
    const loose=k=>k.replace(/[icgosu]/g,c=>({i:'[iİı]',c:'[cç]',g:'[gğ]',o:'[oö]',s:'[sş]',u:'[uü]'})[c]);
    const likely=new RegExp([...keys].map(loose).join('|'),'iu');
    const winners=new Map();
    for(const other of source.rows.values()){
      if(other.kind!=='article'||other.redacted)continue;
      const recent=new Set();
      eachSentence(other,0,other.body.length,right=>{
        if(row.key===other.key&&right.offset<end&&right.offset+right.quote.length>start)return;
        if(recent.has(right.quote)||!likely.test(right.quote.normalize()))return;
        if(recent.size>=128)recent.clear();
        recent.add(right.quote);
        const parsed=analyse(right.quote);
        if(!parsed)return;
        for(const {left,parsed:seed} of seeds){
          const match=relation(seed.signs,parsed.signs);
          if(!match)continue;
          const common=shared(seed,parsed);
          if(!common)continue;
          const [kind,a,b,weight]=match;
          const score=common.score+weight+(row.key!==other.key?2:0);
          if(score<=(winners.get(other.key)?.score||0))continue;
          winners.set(other.key,{left,right,kind,a,b,score,words:common.words});
        }
      });
    }
    const seen=new Set(), found=[];
    for(const hit of [...winners.values()].sort((a,b)=>b.score-a.score)){
      const {left,right,kind,words,a,b}=hit;
      const signature=fold(right.quote).replace(/[^\p{L}\d]+/gu,' ');
      if(seen.has(signature))continue;
      seen.add(signature);
      found.push({kind,left,right,words,...explain(kind,words,a,b,lang)});
      if(found.length===3)break;
    }
    return found;
  }
  return {scan};
})();
if(typeof module!=='undefined')module.exports.PassageEvidence=PassageEvidence;
