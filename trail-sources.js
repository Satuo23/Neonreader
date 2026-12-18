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
    for (const row of rows.values()) {
      row.name = spaces(mask(row.name)) || label(row.kind,lang);
      row.origin = spaces(mask(row.origin));
      row.body = mask(row.body);
      if (!row.body.trim()) row.body = row.name;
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
