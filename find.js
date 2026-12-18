'use strict';

// One transient index per open sheet. No queries, snippets or derived index
// leave this tab. In particular, drafts and account-only items are excluded.
const LibraryFind = (() => {
  const string = v => typeof v === 'string' ? v : '';
  // Let either keyboard find e.g. “Işık”, “ışık” and “isik”.
  const fold = s => s.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replaceAll('ı','i');

  // Reader offsets refer to the original UTF-16 string. Decomposed accents
  // can change its length. Resolve only offsets of results actually displayed.
  function offset(field, index) {
    if (field.raw.length === field.key.length) return index;
    // A decomposed passage may contain hundreds of matches. Build its
    // offsets only once, then reuse them for both snippet and navigation.
    if (!field.offsets) {
      const offsets = new Uint32Array(field.key.length+1);
      let pos=0, n=0;
      for (const char of field.raw) {
        const size = fold(char).length;
        for (let k=0;k<size;k++) offsets[n++] = pos;
        pos += char.length;
      }
      offsets[n]=pos;
      field.offsets=offsets;
    }
    return field.offsets[index];
  }

  function index(articles, cards, folders = {}) {
    const rows = [];
    function add(item, kind, title, detail, context, position, part) {
      const fields = [title,detail,context].map(value => {
        const raw = string(value);
        return {raw,key:fold(raw)};
      });
      const lang = ['en','tr'].includes(item.language) ? item.language : '';
      rows.push({item, kind, fields, position, part, lang});
    }
    for (const item of articles) {
      if (!item || typeof item.title !== 'string' || typeof item.body !== 'string') continue;
      let source = '';
      try {
        const url = new URL(item.url);
        if (/^https?:$/.test(url.protocol)) source = url.hostname + url.pathname;
      } catch {}
      const collection = string(folders[item.language]?.[item.id]);
      add(item, item.body.trim() ? 'article' : 'link', item.title, item.body, [collection,source].filter(Boolean).join(' · '));
      for (const h of Array.isArray(item.highlights) ? item.highlights : []) {
        if (!Number.isInteger(h?.start) || !Number.isInteger(h.end) ||
            h.start < 0 || h.end <= h.start || h.end > item.body.length) continue;
        const quote = item.body.slice(h.start,h.end);
        const note = string(h.note).trim();
        add(item, note ? 'note' : 'highlight', note || quote, note ? quote : '', item.title, h.start, h.id);
      }
      for (const b of Array.isArray(item.bookmarks) ? item.bookmarks : []) {
        if (!Number.isInteger(b?.position) || b.position < 0 || b.position >= item.body.length) continue;
        add(item, 'bookmark', b.label, item.body.slice(b.position,b.position+120), item.title, b.position, b.id);
      }
    }
    for (const item of cards) {
      if (!item || typeof item.term !== 'string') continue;
      add(item, item.kind === 'concept' ? 'concept' : 'word', item.term, item.answer,
        [string(item.source),string(item.context)].filter(Boolean).join(' · '));
    }
    return rows;
  }

  function query(rows, value, kind = 'all', lang = 'all') {
    const phrase = fold(value).trim();
    const terms = [...new Set(phrase.split(/\s+/).filter(Boolean))];
    const results = [];
    for (const row of rows) {
      if (lang !== 'all' && row.lang !== lang) continue;
      if (kind !== 'all' && row.kind !== kind) continue;
      const [title,detail] = row.fields;
      const hits = terms.map(t=>row.fields.findIndex(f=>f.key.includes(t)));
      if (hits.includes(-1)) continue;
      const score = !phrase ? 0 : title.key === phrase ? 6 : title.key.startsWith(phrase) ? 5 :
        title.key.includes(phrase) ? 4 : hits.includes(0) ? 3 : detail.key.includes(phrase) ? 2 :
        hits.includes(1) ? 1 : 0;
      const field = hits.includes(1) || (detail.raw && !hits.includes(2)) ? detail : row.fields[2];
      // Show the same passage we open. Prefer the intact phrase, otherwise
      // use the first body match, regardless of the order the user typed.
      let jump = null;
      if (row.kind === 'article' && hits.includes(1)) {
        jump = detail.key.indexOf(phrase);
        if (jump<0) jump = Math.min(...terms.filter((_,i)=>hits[i]===1).map(t=>detail.key.indexOf(t)));
      }
      results.push({row,score,field,jump,showDetail:hits.some(i=>i>0)});
    }
    results.sort((a,b)=>b.score-a.score || (b.row.item.updated||0)-(a.row.item.updated||0));
    return {results,terms};
  }

  // Pick a window around the first match. Work in original text when
  // rendering it so accents, Turkish case and punctuation remain intact.
  function snippet(field, terms, limit, jump) {
    const first = jump ?? Math.min(...terms.map(t=>field.key.indexOf(t)).filter(i=>i>=0));
    let start = Math.max(0,Math.min((Number.isFinite(first) ? first : 0)-Math.floor(limit/4),field.key.length-limit));
    let end = Math.min(field.key.length,start+limit);
    // Keep emoji intact at either edge.
    if (/[\uDC00-\uDFFF]/.test(field.key[start])) start--;
    if (/[\uDC00-\uDFFF]/.test(field.key[end])) end++;
    const chunks = [];
    if (start) chunks.push({text:'…'});
    let at = start;
    const append = (to,mark) => {
      if (to>at) chunks.push({text:field.raw.slice(offset(field,at),offset(field,to)),mark});
      at = to;
    };
    const window = field.key.slice(start,end);
    const matches = [];
    for (const term of terms) {
      if (!term) continue;
      for (let i=window.indexOf(term);i>=0;i=window.indexOf(term,i+term.length)) {
        matches.push([start+i,start+i+term.length]);
      }
    }
    for (const [from,to] of matches.sort((a,b)=>a[0]-b[0])) {
      if (to<=at) continue;
      if (from>at) append(from,false);
      append(to,true);
    }
    append(end,false);
    if (end<field.key.length) chunks.push({text:'…'});
    return chunks;
  }
  return {index,query,snippet,offset};
})();

function openLibrarySearch() {
  if (inSession() || modal.open) return;
  const kindName = text(
    {article:'Article',link:'Saved link',note:'Note',highlight:'Highlight',bookmark:'Bookmark',concept:'Concept',word:'Word'},
    {article:'Makale',link:'Bağlantı',note:'Not',highlight:'Vurgu',bookmark:'Yer imi',concept:'Kavram',word:'Kelime'});
  const icons = {article:'book',link:'link',note:'pen',highlight:'feather',bookmark:'bookmark',concept:'galaxy',word:'word'};
  const kinds = [
    ['all',text('All items','Tümü')],['article',text('Articles','Makaleler')],['link',text('Saved links','Bağlantılar')],
    ['highlight',text('Highlights','Vurgular')],['note',text('Notes','Notlar')],['bookmark',text('Bookmarks','Yer imleri')],
    ['concept',text('Concepts','Kavramlar')],['word',text('Words','Kelimeler')]
  ];
  Studio.sheet(text('Search all','Tümünde ara'),`
    <div id="find-tools">
      <label class="find-input">${glyph('search',20)}
        <input id="find-query" type="search" maxlength="120" autocomplete="off" autocorrect="off"
          autocapitalize="off" spellcheck="false" enterkeyhint="search"
          aria-label="${text('Search saved items','Kayıtlı öğelerde ara')}"
          placeholder="${text('Articles, notes, cards…','Makale, not, kart…')}">
      </label>
      <select id="find-kind" aria-label="${text('Item type','Öğe türü')}">${options(kinds,'all')}</select>
      <select id="find-language" aria-label="${text('Item language','Öğe dili')}">
        <option value="all">${text('All languages','Tüm diller')}</option>
        <option value="en">English</option><option value="tr">Türkçe</option>
      </select>
    </div>
    <div id="find-summary" role="status"></div>
    <div id="find-results"></div>
    <div id="find-word" hidden></div>`);
  const input = $('find-query'), kind = $('find-kind'), lang = $('find-language');
  const tools = $('find-tools'), status = $('find-summary');
  const list = $('find-results'), word = $('find-word');
  const collect = () => LibraryFind.index(savedTexts(),deck(),{
    en:Studio.object('nr-collections-en'),tr:Studio.object('nr-collections-tr')
  });
  let rows = collect();
  const node = (tag,label) => {
    const el = document.createElement(tag);
    if (label) el.textContent = label;
    return el;
  };
  function activate(hit,trigger,ref) {
    const {row,jump} = hit;
    const card = row.kind === 'concept' || row.kind === 'word';
    const item = (card ? deck() : savedTexts()).find(a=>a.id===row.item.id);
    if (!item || JSON.stringify(item)!==JSON.stringify(row.item)) {
      rows=collect();
      show();
      status.textContent=text('Item changed. Results refreshed.','Öğe değişti. Sonuçlar yenilendi.');
      input.focus();
      return;
    }
    if (ref) return Collision.pick(ref);
    if (row.kind === 'word' || (row.kind === 'concept' && !row.lang)) {
      tools.hidden=status.hidden=list.hidden=true;
      word.hidden=false;
      const back=node('button',text('← Back to results','← Sonuçlara dön'));
      word.replaceChildren(back,node('h3',item.term),node('p',item.answer));
      if (item.context) word.append(node('blockquote',item.context));
      if (item.source) word.append(node('small',item.source));
      back.onclick=()=>{
        word.hidden=true;
        tools.hidden=status.hidden=list.hidden=false;
        trigger.focus();
      };
      back.focus();
      return;
    }
    modal.close();
    if (row.lang && row.lang!==language) {
      // Open the chosen item's track for this visit. A search must never
      // rewrite the reader's language preference.
      language=row.lang;
      level=0;
      selected=recommend();
    }
    if (row.kind==='concept') {
      navigate('galaxy',false);
      galaxy(false,item.id);
      const detail=$('gx-detail');
      if (detail && hit.showDetail) {
        const answer=detail.querySelector('details');
        if (answer) answer.open=true;
      }
      detail?.querySelector('h3')?.focus();
    } else {
      navigate('library',false);
      if (row.kind==='link' || !count(item.body)) {
        const heading=$('article-'+item.id)?.querySelector('h3');
        heading?.focus();
        heading?.scrollIntoView({block:'center'});
      } else {
        openArticle(item,jump===null ? row.position : LibraryFind.offset(row.fields[1],jump));
      }
    }
  }

  function show() {
    const {results,terms} = LibraryFind.query(rows,input.value,kind.value,lang.value);
    const n=results.length;
    status.textContent=text(
      n+' '+(terms.length ? (n===1?'match':'matches') : (n===1?'item':'items'))+' on this device',
      'Bu cihazda '+n+(terms.length?' sonuç':' öğe'));
    list.replaceChildren();
    list.scrollTop=0;
    if (!n) {
      const empty=node('div');
      empty.className='find-empty';
      empty.innerHTML=glyph('search',26);
      empty.append(node('p',rows.length ?
        text('Try fewer words or change the filters.','Daha az kelimeyle ara veya filtreleri değiştir.') :
        text('Save an article or a card to find it here.','Burada görmek için bir makale veya kart kaydet.')));
      if (rows.length) {
        const reset=node('button',text('Clear search','Aramayı temizle'));
        reset.onclick=()=>{input.value='';kind.value=lang.value='all';show();input.focus();};
        empty.append(reset);
      }
      list.append(empty);
      return;
    }
    const excerpt = (tag,field,length,jump) => {
      const el=node(tag);
      el.dir='auto';
      for(const chunk of LibraryFind.snippet(field,terms,length,jump)){
        el.append(chunk.mark ? node('mark',chunk.text) : chunk.text);
      }
      return el;
    };
    let rendered=0;
    const next=()=>{
      const start=rendered;
      for (const hit of results.slice(start,start+20)) {
        const {row,field}=hit;
        const button=node('button');
        button.className='find-result';
        button.dataset.kind=row.kind;
        button.innerHTML=`<span class="find-symbol">${glyph(icons[row.kind],18)}</span>`;
        const body=node('span');
        const meta=node('small',kindName[row.kind]+(row.lang?' · '+row.lang.toUpperCase():''));
        if (row.position !== undefined && row.fields[2].raw && field !== row.fields[2]) {
          meta.append(' · ',excerpt('span',row.fields[2],42));
        }
        body.append(meta,excerpt('strong',row.fields[0],88));
        if (field.raw) body.append(excerpt('span',field,128,hit.jump));
        button.append(body);
        button.insertAdjacentHTML('beforeend',glyph('next',16));
        button.onclick=()=>activate(hit,button);
        const line=node('div');
        line.className='find-line';
        line.append(button);
        if (row.lang===language && row.item.id && (row.position===undefined || row.part)) {
          const ref={kind:row.kind==='link'?'article':row.kind,id:row.item.id};
          if (row.part) ref.part=row.part;
          const detail=kindName[row.kind]+' · '+row.fields[0].raw.slice(0,80);
          line.append(shelfGalaxyAction(ref,detail,()=>activate(hit,button,ref)));
        }
        list.append(line);
        rendered++;
      }
      if(start) list.children[start].querySelector('.find-result').focus();
      if(rendered<n){
        const more=node('button',text('More results','Daha fazla sonuç'));
        more.className='find-more';
        more.onclick=()=>{more.remove();next();};
        list.append(more);
      }
    };
    next();
  }
  input.oninput=kind.onchange=lang.onchange=show;
  input.onkeydown=e=>{
    if(e.isComposing || !['ArrowDown','Enter'].includes(e.key)) return;
    const first=list.querySelector('.find-result');
    if(!first) return;
    e.preventDefault();
    if(e.key==='Enter') first.click(); else first.focus();
  };
  list.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    // Arrow keys move between results. Tab reaches a row's Galaxy action.
    const line=e.target.closest('.find-line,.find-more');
    if (!line) return;
    const up=e.key==='ArrowUp';
    const target=up?line.previousElementSibling:line.nextElementSibling;
    if (target) (target.querySelector('.find-result') || target).focus();
    else if (up) input.focus();
  };
  // Release the in-memory results and the query as soon as the sheet closes.
  modal.addEventListener('close',()=>{
    if(!modal.open && tools.isConnected) modal.replaceChildren();
  },{once:true});
  show();
  input.focus();
}

if (typeof module!=='undefined') module.exports=LibraryFind;
