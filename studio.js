'use strict';

const Studio = (() => {
  function object(key) {
    const data=Words.load(key);
    return data && typeof data==='object' && !Array.isArray(data) ? data : {};
  }
  function sheet(title,html){
    modal.onclose=null;
    modal.innerHTML=`<div class="sheet-top"><h2 id="sheet-title" tabindex="-1">${esc(title)}</h2>
      <button id="sheet-close">${text('Close','Kapat')}</button></div><div class="sheet-content">${html}</div>`;
    $('sheet-close').onclick=()=>modal.close();
    modal.setAttribute('aria-labelledby','sheet-title');
    if(!modal.open){
      modal.addEventListener('close',()=>{if(!modal.open) modal.removeAttribute('aria-labelledby');},{once:true});
      modal.showModal();
    }
    modal.scrollTop=0;
    $('sheet-title').focus({preventScroll:true});
  }

  // Restrict gestures to deliberate horizontal motion. Keep a keyboard
  // alternative for each action, and leave touch scrolling and zoom intact.
  function swipe(node,right,left){
    let start;
    node.addEventListener('touchstart',e=>{
      const p=e.touches[0];
      start=e.touches.length===1 && !e.target.closest('button,input,a,select,summary,textarea') ?
        [p.clientX,p.clientY,performance.now()] : null;
    },{passive:true});
    node.addEventListener('touchcancel',()=>{start=null;});
    node.addEventListener('touchend',e=>{
      if(!start || e.touches.length) return;
      const [x,y,time]=start;
      start=null;
      const p=e.changedTouches[0], dx=p.clientX-x;
      if(Math.abs(dx)>68 && Math.abs(dx)>2*Math.abs(p.clientY-y) && performance.now()-time<800){
        (dx>0?right:left)?.(x,y);
      }
    },{passive:true});
  }

  function undo(message,revert,host=document.body) {
    host.querySelector('.nr-undo')?.remove();
    const box=document.createElement('div');
    box.className='nr-undo';
    box.setAttribute('role','status');
    box.innerHTML=`<span>${esc(message)}</span><button type="button">${text('Undo','Geri al')}</button>`;
    host.append(box);
    const timer=setTimeout(()=>box.remove(),15000);
    box.lastElementChild.onclick=async()=>{
      clearTimeout(timer);
      box.lastElementChild.disabled=true;
      try { if(await revert()) return box.remove(); } catch {}
      box.textContent=text('This item changed. Your latest version was kept.','Bu öğe değişmiş. En son sürüm korundu.');
      setTimeout(()=>box.remove(),5500);
    };
  }

  // Apply single-item undo only while the saved value is still the one we wrote.
  function restore(key,id,old,expected){
    const items=JSON.parse(localStorage.getItem(key)||'null');
    if(!Array.isArray(items)) return false;
    const current=items.find(c=>c.id===id);
    if(JSON.stringify(current)!==JSON.stringify(expected)) return false;
    if(!old && items.some(c=>c.links?.includes(id))) return false;
    const result=items.filter(c=>c.id!==id);
    if(old) {
      const updated=Math.max(Date.now(),(expected?.updated||0)+1,(old.updated||0)+1);
      result.push({...old,updated,...(key===libraryKey?{detailsAt:updated,positionAt:updated}:{})});
    }
    return save(key,result);
  }
  async function capture({term,answer,source,articleId,shortened=false},host){
    const lang=language;
    function write(){
      if(!host.isConnected || lang!==language) return;
      let cards;
      try { cards=JSON.parse(localStorage.getItem(Words.deckKey)??'[]'); } catch {}
      if(!Array.isArray(cards) || cards.some(c=>!c || typeof c.term!=='string')){
        host.textContent=text('Cannot read your cards. No changes saved.','Kartların okunamadı. Değişiklik kaydedilmedi.');
        return;
      }
      const {card,error}=ConceptCards.prepare({language:lang,term,answer,source,articleId,depth:2,studyType:'insight'},cards);
      if(error){
        host.textContent=error==='duplicate'?text('Already saved in Galaxy.','Galaksi’de zaten kayıtlı.'):text('Select a shorter passage.','Daha kısa bir bölüm seç.');
        return;
      }
      if(save(Words.deckKey,[...cards,card])){
        const saved=shortened?text('Excerpt saved to Galaxy','Alıntı kısaltılarak Galaksi’ye kaydedildi'):text('Saved to Galaxy','Galaksi’ye kaydedildi');
        undo(saved,()=>{
          if(lang!==language || reviews().some(r=>r.id===card.id)) return false;
          return restore(Words.deckKey,card.id,undefined,card);
        },host);
      }
    }
    if(navigator.locks) await navigator.locks.request(Words.deckKey,write); else write();
  }

  function share(card,host){
    // Preview exactly the two fields that will be shared. No URL, article
    // metadata or analytics are embedded. The visible answer may be a quote.
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1200;
    const ctx=canvas.getContext('2d');
    const fill=ctx.createLinearGradient(0,0,1080,1200);
    fill.addColorStop(0,'#111731');fill.addColorStop(.58,'#20224a');fill.addColorStop(1,'#10353b');
    ctx.fillStyle=fill;ctx.fillRect(0,0,1080,1200);
    ctx.strokeStyle='#75efdf45';ctx.lineWidth=2;
    for(let i=0;i<16;i++){
      ctx.beginPath();ctx.ellipse(913,102,135,43,i*.18,0,7);ctx.stroke();
    }
    ctx.fillStyle='#74eedb';ctx.font='bold 36px system-ui';ctx.fillText('NEON READER',76,110);
    const block=(value,y,size,limit,colour)=>{
      ctx.fillStyle=colour;
      ctx.font='600 '+size+'px system-ui';
      const lines=[];
      let line='';
      for(const word of value.trim().split(/\s+/u)){
        if(line && ctx.measureText(line+' '+word).width>925){lines.push(line);line='';}
        line+=(line?' ':'')+word;
      }
      lines.push(line);
      lines.slice(0,limit).forEach((s,i)=>{
        ctx.fillText(s+(i===limit-1 && lines.length>limit?'…':''),76,y,925);
        y+=size*1.32;
      });
      return y;
    };
    const y=block(card.term,256,54,6,'#fff');
    block(card.answer,y+45,40,Math.floor((1100-y)/53),'#cddbf6');
    ctx.fillStyle='#74eedb';ctx.fillRect(76,1110,95,6);
    host.innerHTML=`<p>${text('Check the preview before sharing. Long answers are shortened.','Paylaşmadan önce önizlemeyi kontrol et. Uzun yanıtlar kısaltılır.')}</p>
      <div class="actions"><button type="button">${text('Save PNG','PNG indir')}</button></div>`;
    const actions=host.lastElementChild;
    canvas.className='insight-image';
    canvas.setAttribute('aria-label',text('Insight card preview','Çıkarım kartı önizlemesi'));
    canvas.setAttribute('role','img');
    actions.before(canvas);
    actions.firstChild.onclick=()=>{
      const link=document.createElement('a');
      link.href=canvas.toDataURL();link.download='Neon-Reader.png';link.click();
    };
    canvas.toBlob(blob=>{
      if(!blob || !actions.isConnected) return;
      const file=new File([blob],'Neon-Reader.png',{type:'image/png'});
      if(!navigator.canShare?.({files:[file]})) return;
      const b=document.createElement('button');
      b.textContent=text('Share image','Görseli paylaş');
      b.onclick=async()=>{try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError') b.disabled=true;}};
      actions.append(b);
    });
    canvas.scrollIntoView({block:'nearest'});
  }
  function today(){
    const current=object('nr-bookmark-'+language);
    const found=bank().findIndex(p=>p[1]===current.title);
    $('overview').insertAdjacentHTML('beforeend',`<div class="discovery-strip">
      <button id="discover">${glyph('compass',20)}<span>${text('Discovery','Keşfet')}<small>${text('300 short lessons','300 kısa ders')}</small></span></button>
      <button id="weekly-challenge">${glyph('target',20)}${text('Weekly challenge','Haftalık sınav')}</button>
      <button id="surprise">${glyph('sparkles',20)}${text('Surprise me','Beni şaşırt')}</button>
      ${found<0?'':`<button id="resume-passage">${glyph('bookmark',18)}${text('Continue','Devam et')} · ${esc(current.title)}</button>`}
    </div>`);
    featureOriginals();
    if(typeof Collision!=='undefined') Collision.today();
    $('discover').onclick=()=>explore();
    $('weekly-challenge').onclick=()=>explore('week');
    $('surprise').onclick=()=>{
      const read=new Set(qualifiedRuns().map(r=>r.title));
      const candidates=bank().map((_,i)=>i).filter(i=>i!==selected);
      const fresh=candidates.filter(i=>!read.has(bank()[i][1]));
      const pool=fresh.length?fresh:candidates;
      choose(pool[Math.floor(Math.random()*pool.length)]);
    };
    if(found>=0) $('resume-passage').onclick=()=>{mode='classic';selected=found;level=0;read(bank()[found],found);};
  }
  return {object,sheet,swipe,capture,share,undo,restore,today};
})();

function readingTimes(){
  return options([['all',text('Any duration','Tüm süreler')],['short',text('Up to 2 min','En fazla 2 dk')],
    ['medium',text('3–5 min','3–5 dk')],['long',text('6+ min','6+ dk')]],'all');
}
function timeFits(words,wpm,filter){
  if(filter==='all') return true;
  if(!words || !Number.isFinite(wpm) || wpm<=0) return false;
  const mins=Math.ceil(words/Math.max(1,wpm));
  return (mins<=2?'short':mins<=5?'medium':'long')===filter;
}

function shelfCollections(redraw){
  const key='nr-collections-'+language;
  const get=()=>Studio.object(key);
  const filter=$('collection-filter');
  filter.onchange=()=>redraw();
  function names(){
    return [...new Set(Object.values(get()).filter(s=>typeof s==='string' && s.trim()))]
      .sort((a,b)=>a.localeCompare(b,language));
  }
  function refresh(){
    const current=filter.value;
    filter.innerHTML=options([['',text('All collections','Tüm koleksiyonlar')],...names().map(n=>[n,n])],current);
  }
  function edit(item){
    const old=get()[item.id];
    Studio.sheet(text('Collection','Koleksiyon'),`<p>${esc(item.title)}</p>
      <form id="collection-form">
      ${field('existing-folder',text('Use an existing collection','Mevcut koleksiyonu kullan'),[['',text('Unfiled','Koleksiyonsuz')],...names().map(n=>[n,n])],old||'')}
      <label class="field">${text('Or create a new one','Veya yenisini oluştur')}<input id="folder-name" maxlength="48" autocomplete="off"></label>
      <p class="hint">${text('Collections are in your learning backup. Choose Unfiled to remove this article from its collection.',
        'Koleksiyonlar öğrenme yedeğine dahildir. Çıkarmak için Koleksiyonsuz seçeneğini seç.')}</p>
      <button class="primary">${text('Save','Kaydet')}</button></form>`);
    $('collection-form').onsubmit=e=>{
      e.preventDefault();
      const latest=get();
      if(latest[item.id]!==old || !savedTexts().some(a=>a.id===item.id)){
        modal.close();redraw();return;
      }
      const name=$('folder-name').value.trim() || $('existing-folder').value;
      if(name) latest[item.id]=name; else delete latest[item.id];
      if(!saveOrganization(key,latest)) return;
      modal.close();redraw(item.id);
      Studio.undo(text('Collection updated','Koleksiyon güncellendi'),()=>{
        const current=get();
        if(current[item.id]!==latest[item.id]) return false;
        if(old) current[item.id]=old;else delete current[item.id];
        if(!saveOrganization(key,current)) return false;
        if(filter.isConnected) redraw();
        return true;
      });
    };
  }
  return {get,refresh,edit,filter};
}

// The reading desk uses only local state. Neither full episode is fetched by Today.
function featureOriginals(){
  const ferry = Studio.object('neon.originals.ferry.v1');
  const old = Studio.object('neon.originals.prediction.ep1.v1').run;
  const visited = Array.isArray(ferry.seen) ? new Set(ferry.seen.map(e=>e?.[0]).filter(n=>Number.isInteger(n)&&n>=0&&n<5)).size : 0;
  const started = ['read','decide','ending'].includes(ferry.run?.page);
  const finished = ferry.run?.page==='ending';
  const action = started ? (finished ? text('Revisit the ferry','Vapura dön') : text('Continue story','Hikâyeye devam et')) :
    text('Begin story','Hikâyeye başla');
  const meta = visited ? text(`${visited} of 5 endings found`,`5 sondan ${visited} tanesini buldun`) :
    text('3 voices · 5 endings','3 anlatıcı · 5 son');
  const desk=$('overview');
  const primary=desk.querySelector('.today');
  // A bookmarked article or due review keeps the first slot on phones.
  const stats=Study.data();
  const priority=!!(stats.suggestion?.position || stats.ideas+stats.words);
  const row=document.createElement('div');
  row.className='splash'+(priority?' has-task':'');
  row.innerHTML=`<a id="ferry-feature" href="./memory-ferry.html?lang=${language}" referrerpolicy="no-referrer">
    <span class="ferry-kicker">${glyph('sparkles',17)} Neon Originals</span>
    <strong>${text('The Memory <em>Ferry</em>','Hatıra <em>Vapuru</em>')}</strong>
    <span class="ferry-hook">${text('The last ferry out of Istanbul costs one memory. Someone just paid with yours.',
      'İstanbul’dan son vapur kalkıyor. Yol parası bir anı. Biri az önce seninkiyle ödedi.')}</span>
    <span class="ferry-base"><span class="ferry-start">${glyph('book',18)}${action}</span><span>${meta}</span></span>
  </a>`;
  primary.before(row);
  if(priority&&matchMedia('(max-width:840px)').matches) row.prepend(primary);else row.append(primary);
  const rail=document.createElement('div');
  rail.className='more-reading';
  rail.innerHTML=`<a id="neon-original" href="./originals-1.html?lang=${language}" referrerpolicy="no-referrer">
    <span class="original-copy"><span class="original-label">Neon Originals</span>
    <strong>${text('The Prediction Machine','Kehanet Makinesi')}</strong>
    <span class="original-meta">${old?.page>=0?text('Continue mystery','Gizeme devam et'):text('Interactive mystery · 6 min','Etkileşimli gizem · 6 dk')}</span></span>
    </a>`;
  const strip=desk.querySelector('.discovery-strip');
  strip.before(rail);
  rail.append(strip);
  const resume=$('resume-passage');
  if(resume)row.after(resume);
}
function quickMenu(){
  if (modal.open||inSession()) return;
  const commands=[
    ['search',text('Search my library and cards','Kitaplığımda ve kartlarımda ara'),openLibrarySearch],
    ['plus',text('Save an article','Makale kaydet'),()=>{navigate('library');$('save-article').click()}],
    ['book',text('The Memory Ferry','Hatıra Vapuru'),'./memory-ferry.html?lang='+language],
    ['star',text('The Prediction Machine','Kehanet Makinesi'),'./originals-1.html?lang='+language],
    ['sliders',text('Read a passage by depth','Derinliği ayarlayarak oku'),()=>depthPassage(view==='train'?selected:recommend())],
    ...(typeof Collision==='undefined'?[]:[['sparkles',text('Collision Engine','Fikir Çarpışması'),()=>Collision.open()]]),
    ['concept',text('Create an idea card','Fikir kartı oluştur'),()=>newConcept()],
    ['cards',text('Review cards','Kartları tekrarla'),'./cards/index.html?lang='+language],
    ['book',text('Browse all readings','Tüm metinlere göz at'),()=>browseReadings()],
    ['compass',text('Discovery','Keşfet'),()=>explore()],
    ['map',text('Courses','Kurslar'),()=>openCourses()],
    ['target',text('Weekly challenge','Haftalık sınav'),()=>explore('week')],
    ['bookmark',text('Reading queue','Okuma sırası'),()=>ReadingQueue.open()],
    ['language',text('Help and privacy','Yardım ve gizlilik'),'./help.html#faq']
  ];
  Studio.sheet(text('Quick access','Hızlı erişim'),`<label class="quick-input">${glyph('search',19)}<input id="quick-query" type="search" autocomplete="off"
      placeholder="${text('Find a story or action','Hikâye veya işlem ara')}" aria-label="${text('Find a story or action','Hikâye veya işlem ara')}"></label>
    <div id="quick-results">${commands.map(([icon,label,run],i)=>{
      const inner=glyph(icon,19)+'<span>'+label+'</span>';
      return typeof run==='string' ? `<a href="${run}" referrerpolicy="no-referrer">${inner}</a>` : `<button data-command="${i}">${inner}</button>`;
    }).join('')}</div>
    <button id="quick-full" hidden>${glyph('search',19)}${text('Search my library and cards','Kitaplığımda ve kartlarımda ara')}</button>`);
  const input=$('quick-query'),results=$('quick-results'),more=$('quick-full');
  const items=[...results.children];
  const fold=s=>s.trim().toLocaleLowerCase(language).normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ı','i');
  const search=()=>{
    const query=input.value.trim();modal.close();openLibrarySearch();
    if(query){$('find-query').value=query;$('find-query').dispatchEvent(new Event('input'))}
  };
  more.onclick=search;
  input.oninput=()=>{
    const key=fold(input.value);
    items.forEach(el=>el.hidden=!fold(el.textContent).includes(key));
    more.hidden=!key;
  };
  results.onclick=e=>{
    const b=e.target.closest('[data-command]');
    if(!b)return;
    if(b.dataset.command==='0')return search();
    modal.close();commands[Number(b.dataset.command)][2]();
  };
  $('dialog').querySelector('.sheet-content').onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();modal.close();return}
    const list=[input,...items,more].filter(el=>!el.hidden);
    if(e.key==='Enter'&&e.target===input){e.preventDefault();list[1]?.click()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      list[(list.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)+list.length)%list.length].focus();
    }
  };
  if(matchMedia('(pointer:fine)').matches)input.focus();
}
function quickButton(){
  let tool=$('quick-access');
  if(!tool){
    tool=document.createElement('button');
    tool.type='button';tool.id='quick-access';
    tool.setAttribute('aria-haspopup','dialog');
    tool.setAttribute('aria-keyshortcuts','Control+k Meta+k');
    tool.innerHTML=glyph('search',19);
    tool.onclick=quickMenu;$('settings').closest('.tools').prepend(tool);
    window.addEventListener('keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey&&!e.shiftKey&&!modal.open&&!inSession()&&
         !e.target.closest('input,textarea,select,[contenteditable]')){
        e.preventDefault();quickMenu();
      }
    });
  }
  tool.title=text('Quick access','Hızlı erişim')+' · Ctrl K';tool.setAttribute('aria-label',tool.title);
}

// START READING DEPTHS
function readingDepths(body, lang) {
  // Offsets are half-open UTF-16 ranges in the unmodified source. Keep all
  // punctuation inside a range, with whitespace between ranges left in body.
  if (typeof body !== 'string' || !body.trim()) return [];
  const locale = /^tr(?:-|$)/i.test(lang) ? 'tr' : 'en';
  const tr = locale === 'tr';
  let segmenter;
  try { segmenter = new Intl.Segmenter(locale,{granularity:'sentence'}); } catch {}
  const rows = [];
  let paragraph = 0;
  const abbrev = /(?:^|\s)(?:mr|mrs|ms|dr|prof|sr|jr|st|vs|no|e\.g|i\.e|sn|doç|av|örn|bkz|yard|uzm|vb|vd)\.$/iu;
  for (const line of body.matchAll(/[^\r\n\u2028\u2029]+/gu)) {
    const source = line[0];
    if (!source.trim()) continue;
    let cursor = 0;
    function cut(end) {
      let boundary = end;
      while (boundary < source.length && /\s/u.test(source[boundary])) boundary++;
      // ICU sometimes breaks after professional titles and name initials.
      // Look back only a bounded distance even in a list of abbreviations.
      const tail = source.slice(Math.max(cursor,end-22),end);
      if (boundary < source.length && (abbrev.test(tail) ||
          (tr && /\d\.$/.test(tail) && /\p{Ll}/u.test(source[boundary])) ||
          (/(?:^|\s)\p{Lu}\.$/u.test(tail) && /\p{Lu}/u.test(source[boundary] || '')))) return;
      const raw = source.slice(cursor,boundary);
      const text = raw.trim();
      if (text) {
        const start = line.index + cursor + raw.indexOf(text);
        rows.push({text,start,end:start+text.length,paragraph,tier:4});
      }
      cursor = boundary;
    }
    function candidate(end) {
      // Segmenter includes following spaces. A run of spaces is visited once.
      while (end > cursor && /\s/u.test(source[end-1])) end--;
      if (end > cursor) cut(end);
    }
    if (!/[.!?…。！？]/u.test(source)) {
      cut(source.length);
    } else if (segmenter) {
      for (const part of segmenter.segment(source)) candidate(part.index+part.segment.length);
    } else {
      // Consume complete punctuation runs before checking the boundary. This
      // keeps decimals, email addresses, URLs and closing quotes together.
      for (const mark of source.matchAll(/[.!?…。！？]+["'»”’)}\]]*/gu)) {
        const end = mark.index + mark[0].length;
        if (end === source.length || /\s/u.test(source[end])) candidate(end);
      }
    }
    if (cursor < source.length) cut(source.length);
    paragraph++;
  }

  // Count recurring content terms once per sentence. Normalisation is for
  // scoring only. Use short Turkish prefixes to tolerate suffix variations.
  const stop = new Set((tr ?
    'bir bu da de ile ve için gibi ya ama ise olarak olan daha çok en her ben biz hiç hem kadar sonra önce sadece değil' :
    'the a an to of is it in i on and as for this that are was by from has have had with can will would they you when or but not their your its into more than about also which what'
  ).split(' '));
  const frequency = new Map();
  const features = rows.map(({text})=>{
    const words = text.normalize('NFC').toLocaleLowerCase(locale).match(/\p{L}+/gu) || [];
    const terms = new Set();
    for (const word of words) {
      if (word.length >= 3 && !stop.has(word)) terms.add(tr ? word.slice(0,6) : word);
    }
    for (const term of terms) frequency.set(term,(frequency.get(term)||0)+1);
    return {terms,length:words.length};
  });
  const scores = features.map(({terms,length},i)=>{
    let relevance = 0;
    for (const term of terms) relevance += Math.min(3,Math.log2(frequency.get(term)));
    const lead = !i || rows[i-1].paragraph !== rows[i].paragraph;
    const closing = i === rows.length-1;
    return relevance / Math.sqrt(terms.size || 1) + (lead ? 1 : 0) +
      (!i ? 1 : 0) + (closing ? .65 : 0) - (length < 4 ? 1.5 : 0) - (length > 60 ? 1 : 0);
  });

  // Add one representative per evenly distributed band of remaining lines.
  // Four linear passes give exact rounded-up sizes and nested selections.
  let remaining = rows.map((_,i)=>i);
  [10,25,50,75].forEach((percent,tier)=>{
    const slots = Math.ceil(rows.length*percent/100)-(rows.length-remaining.length);
    for (let slot=0; slot<slots; slot++) {
      const first = Math.floor(slot*remaining.length/slots);
      const limit = Math.floor((slot+1)*remaining.length/slots);
      let best = remaining[first];
      for (let j=first+1; j<limit; j++) {
        if (scores[remaining[j]] > scores[best]) best = remaining[j];
      }
      rows[best].tier = tier;
    }
    remaining = remaining.filter(i=>rows[i].tier===4);
  });
  return rows;
}
// END READING DEPTHS

// Preview the source without starting a timer, changing a bookmark or marking it read.
function depthPassage(index){
  const [,title,body]=bank()[index];
  showDepth({title,body,readFull:()=>read(bank()[index],index)});
}
function depthArticle(id){
  const entry=savedTexts().find(a=>a.id===id&&(a.language||'en')===language);
  if(!entry?.body?.trim())return navigate('library');
  showDepth({title:entry.title,body:entry.body,id,readFull:()=>openArticle(entry)});
}
function showDepth({title,body,id,readFull}){
  const rows=readingDepths(body,language);
  if(!rows.length)return;
  const steps=[10,25,50,75,100];
  let active=1,kept=-1;
  const extras=new Set();
  Studio.sheet(title,`<div id="depth-view">
    <div id="depth-steps" role="group" aria-label="${text('Reading depth','Okuma derinliği')}">
      ${steps.map((n,i)=>`<button data-tier="${i}">${text(n+'%','%'+n)}</button>`).join('')}
    </div>
    <div id="depth-count" role="status"></div>
    <div id="depth-text" tabindex="0" role="region" aria-label="${text('Passage','Metin')}"></div>
    <div class="depth-tools">
      <button id="depth-idea" disabled>${glyph('concept',18)} ${text('Make idea card','Fikir kartı oluştur')}</button>
      <button id="depth-full" class="primary">${glyph('book',18)} ${text('Start reading','Okumaya başla')}</button>
    </div></div>`);
  const area=$('depth-text'), caption=$('depth-count'), create=$('depth-idea');
  const available=i=>rows[i].tier<=active||extras.has(i);
  function draw(anchor){
    const highlighted=anchor?.closest('[data-sentence],[data-gap]');
    const top=highlighted?.getBoundingClientRect().top;
    const pos=highlighted?.dataset.sentence??highlighted?.dataset.gap;
    let html='',last=0,total=0;
    for(let i=0;i<rows.length;){
      const r=rows[i];
      html+=esc(body.slice(last,r.start));
      if(available(i)){
        html+=`<span data-sentence="${i}" role="button" tabindex="${total===0?'0':'-1'}" aria-pressed="${kept===i}">${esc(r.text)}</span>`;
        i++;total++;
      }else{
        const first=i;
        while(i<rows.length&&!available(i))i++;
        const count=i-first;
        html+=`<button data-gap="${first}" data-limit="${i}" aria-label="${text('Show omitted sentences','Gizlenen cümleleri göster')} (${count})">…</button>`;
      }
      last=rows[i-1].end;
    }
    area.innerHTML=html+esc(body.slice(last));
    if(kept!==-1&&!available(kept))kept=-1;
    create.disabled=kept===-1;
    caption.textContent=total+' / '+rows.length+text(' sentences · Tap a line to keep it. Tap … for context.',' cümle · Seçmek için cümleye, bağlam için … işaretine dokun.');
    for(const item of $('depth-steps').children)item.setAttribute('aria-pressed',String(Number(item.dataset.tier)===active));
    if(pos!=null){
      const line=area.querySelector(`[data-sentence="${pos}"]`)||
        [...area.querySelectorAll('[data-gap]')].find(x=>+x.dataset.gap<=+pos&&+x.dataset.limit>+pos);
      if(line)area.scrollTop+=line.getBoundingClientRect().top-top;
    }
  }
  function change(level,anchor){
    if(!anchor){
      const box=area.getBoundingClientRect();
      anchor=document.elementFromPoint(box.left+30,box.top+24);
      if(!area.contains(anchor))anchor=null;
    }
    active=Math.max(0,Math.min(4,level));extras.clear();draw(anchor);
  }
  $('depth-steps').onclick=e=>{if(e.target.matches('[data-tier]'))change(+e.target.dataset.tier)};
  area.onclick=e=>{
    const button=e.target;
    if(button.matches('[data-gap]')){
      const first=+button.dataset.gap;
      for(let k=first;k<+button.dataset.limit;k++)extras.add(k);
      draw(button);
      if(!e.detail)area.querySelector(`[data-sentence="${first}"]`)?.focus({preventScroll:true});
    }else if(button.matches('[data-sentence]')){
      const i=+button.dataset.sentence;
      kept=kept===i?-1:i;
      area.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      area.querySelector('[data-sentence][tabindex="0"]')?.setAttribute('tabindex','-1');
      button.tabIndex=0;
      button.setAttribute('aria-pressed',String(kept===i));
      create.disabled=kept===-1;
    }
  };
  area.onkeydown=e=>{
    if(!e.target.matches('[data-sentence]'))return;
    if(['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      const list=[...area.querySelectorAll('[data-sentence]')];
      const next=list[list.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1)];
      if(next){e.preventDefault();e.target.tabIndex=-1;next.tabIndex=0;next.focus()}
    }
  };
  let pinch;
  const distance=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  area.addEventListener('touchstart',e=>{
    if(e.touches.length===2){
      if(e.cancelable)e.preventDefault();
      pinch={start:distance(e.touches),delta:0,anchor:e.target};
    }
  },{passive:false});
  area.addEventListener('touchmove',e=>{
    if(pinch&&e.touches.length===2){if(e.cancelable)e.preventDefault();pinch.delta=distance(e.touches)-pinch.start}
  },{passive:false});
  area.ontouchcancel=()=>{pinch=null};
  area.ontouchend=e=>{
    if(!pinch)return;
    if(e.cancelable)e.preventDefault();
    const {delta,anchor}=pinch;pinch=null;
    if(Math.abs(delta)>=30)change(active+Math.sign(delta),anchor);
  };
  $('depth-full').onclick=()=>{modal.close();readFull()};
  create.onclick=()=>{
    if(kept<0)return;
    if(id&&!savedTexts().some(a=>a.id===id&&a.body===body)){
      create.disabled=true;
      caption.textContent=text('This article changed. Reopen it from your library.','Makale değişti. Kitaplığından yeniden aç.');
      return;
    }
    const context=rows[kept].text;
    modal.close();
    newConcept({source:title,context,articleId:id,depth:2,studyType:'insight'});
    $('concept-context').open=true;
    $('concept-question').value=text('What do I want to remember from “','“')+
      (title.length>75?Array.from(title).slice(0,45).join('')+'…':title)+text('”?','” metninden neyi hatırlamak istiyorum?');
    $('concept-answer').focus();
  };
  draw();
}

// Only public story indices travel in the fragment. The card uses the regular
// editor, validation, storage, undo boundaries, backup and review scheduler.
function storyReflection(route){
  const match=/^ferry-([0-4])-(?:([0-2])-([0-9]|1[0-9])|x-x)-(en|tr)$/.exec(route);
  if(!match)return;
  const [,ending,voice,n,lang]=match;
  const pick=pair=>pair[lang==='tr'?1:0];
  const [name,question,cost]=ferryReflection.ends[+ending].map(pick);
  const context=voice==null?cost:ferryReflection.names[+voice]+' · '+pick(ferryReflection.lines[+voice][+n]);
  // The story can be in a different language from the reader. Respect that
  // one visit without overwriting the user's saved app language.
  if(language!==lang){language=lang;level=0;selected=recommend();navigate('train',false)}
  newConcept({source:text('The Memory Ferry','Hatıra Vapuru')+' · '+name,context,depth:4,studyType:'insight'});
  $('concept-question').value=question;
  $('concept-context').open=true;
  $('concept-context').querySelector('summary').textContent=voice==null?text('Your ending','Hikâyenin sonu'):text('Your carried line','Taşıdığın cümle');
  $('concept-answer').placeholder=text('What did you decide, and why?','Neye karar verdin, neden?');
  $('concept-title').textContent=text('The Memory Ferry','Hatıra Vapuru')+' · '+name;
}


// Extracted verbatim from the bilingual edition. Never import personal text from a URL.
const ferryReflection={"names":["Elif","Rana","Cem"],"lines":[[["Mum has paid for my place on the last ferry out of Istanbul with a dance, the only memory in which I can still hear Dad.","Annem son vapurda bana yer almak için babamın sesini hâlâ duyabildiğim tek anımı, onunla ettiğim dansı vermiş."],["We haven’t spoken in six years.","Altı yıldır konuşmuyoruz."],["She still cuts the tags out of my scarves so they won’t scratch.","Hâlâ boynum kaşınmasın diye atkılarımın etiketini kesiyor."],["She’s brought a yellow one tonight, folded small as a sandwich.","Bu gece de sarı bir tane getirmiş, sandviç gibi katlayıp küçültmüş."],["Inside the yellow scarf is a little brass disc, and down in the brass I’m eight years old.","Sarı atkının içinde küçük bir pirinç jeton var, jetonun içinde de sekiz yaşındaki ben."],["The first flood has just come in under the kitchen door.","İlk selin suları mutfak kapısının altından yeni girmiş."],["A lemon floats past the legs of the table.","Masanın ayaklarının arasından bir limon süzülüyor."],["Dad taps his heel twice and I put my bare feet on his shoes.","Babam topuğunu iki kez yere vuruyor, ben de çıplak ayaklarımla ayakkabılarının üstüne çıkıyorum."],["Somewhere behind us a woman hums a waltz.","Arkamızda bir yerde bir kadın vals mırıldanıyor."],["“Mind the ships, Captain,” he says, steering us round a floating lemon.","“Gemilere dikkat kaptan,” diyor, suda yüzen limonun etrafından dönerken."],["For nineteen years I’ve played those four words to myself before falling asleep.","On dokuz yıldır her gece uyumadan önce o üç kelimeyi içimden dinlerim."],["I’ve worn the rest of him down to facts.","Ondan geriye kalan her şey kuru bilgiye dönüştü."],["Size forty-three, two sugars, buried on a Tuesday.","Kırk üç numara, iki şeker, bir salı günü toprağa verildi."],["The water on the pier is up to the buckles of Mum’s shoes.","İskelede su annemin ayakkabılarının tokalarına kadar yükseldi."],["When the horn sounds, I’ll lose the dance and she’ll be left on the pier.","Vapur düdüğü çalınca ben dansımızı kaybedeceğim, annem de iskelede kalacak."],["I tell her to take my place.","Yerime onun gitmesini söylüyorum."],["She says only somebody who was in that kitchen can use the ticket.","Bu bileti ancak o mutfakta bulunmuş biri kullanabilir diyor."],["“You told me you were at work that night.”","“Hani o gece işteydin?”"],["She looks at the clock tower, the last dry place on our shore.","Bu kıyıda kuru kalan son yere, saat kulesine bakıyor."],["For the first time in my life I see my mother blush.","Hayatımda ilk defa annemin yüzünün kızardığını görüyorum."]],[["I’ve put my daughter’s name on the last ticket and told her I can’t use it.","Son bilete kızımın adını yazdırdım, sonra da o bileti benim kullanamayacağımı söyledim."],["She’s trying to give it back.","Şimdi bana geri vermeye çalışıyor."],["I used to have the same trouble with the last apricot.","Son kayısıyı da hep benimle paylaşırdı."],["Even at four she’d bite it exactly in half.","Dört yaşındayken bile tam ortasından ısırırdı."],["If she finds out where I was the night her father died, she’ll find a way to put me on that boat.","Babasının öldüğü gece nerede olduğumu öğrenirse bir yolunu bulup beni o vapura bindirir."],["I was already in my coat when the water came in.","Evi su bastığında paltomu giymiştim bile."],["My husband had just put our little girl on his shoes.","Kocam kızımızı ayakkabılarının üstüne yeni çıkarmıştı."],["The woman humming in the kitchen was me.","Mutfakta o şarkıyı mırıldanan kadın bendim."],["I always went flat on the high note and he always bent his knees to match.","Ben hep tiz notada pes kalırdım, o da bana uymak için dizlerini kırardı."],["Halfway through the waltz my husband saw the suitcase in my hand.","Valsin ortasında kocam elimdeki bavulu gördü."],["He gave me a small, courteous nod, as if we’d passed on the stairs.","Merdivenlerde karşılaşmışız gibi hafifçe başını eğip selam verdi."],["I put the case down and finished the tune.","Bavulu yere bıraktım, şarkıyı bitirdim."],["By morning he was gone, swept off the steps trying to bring our neighbour home.","Sabaha kalmadı, komşumuzu eve getirmeye çalışırken merdivenlerde sele kapıldı."],["I never packed another bag.","Bir daha hiç bavul toplamadım."],["If Elif boards on that ticket, at midnight we’ll both forget the dance in our kitchen.","Elif o biletle vapura binerse gece yarısı ikimiz de mutfaktaki dansı unutacağız."],["Six years ago she found the old case with a one-way ticket in the lining.","Altı yıl önce eski bavulu buldu, astarında da tek yön bir bilet."],["She asked if I’d meant to leave her too.","Onu da bırakıp gitmeyi düşünüp düşünmediğimi sordu."],["I said I had a bus to catch.","Otobüse yetişmem gerek dedim."],["There are three minutes left and here I am looking at a clock again.","Üç dakika kaldı, ben yine bir saate bakıyorum."],["This time I owe her an answer.","Bu kez ona bir cevap borçluyum."]],[["One ticket left, two women at my window and a hundred empty seats on the ferry.","Bir bilet kaldı, gişemin önünde iki kadın var, vapurda da yüz boş koltuk."],["People always ask about the seats.","Herkes önce koltukları sorar."],["I show them the press with its little round mouth.","Onlara presin o küçücük yuvarlak ağzını gösteririm."],["It takes a month to cast a blank disc and a second to stamp it.","Boş bir jetonun dökümü bir ay sürer, üstüne damgayı vurması bir saniye."],["I’ve just stamped the last of the brass with a dance and the name Elif.","Son pirinç jetona bir dansla Elif adını bastım."],["Until the horn I can still turn the disc over and stamp it again.","Düdük çalana kadar jetonu ters çevirip yeniden basabilirim."],["The brass only takes a whole minute that changed something between two people.","Pirinç, iki insanın arasında bir şeyleri değiştiren kesintisiz bir dakika ister."],["I used to tell families to choose the minute they hurt each other most.","Eskiden ailelere birbirinizi en çok kırdığınız dakikayı seçin derdim."],["I thought we’d be happier without the things we’d shouted at each other.","Birbirimize bağırarak söylediğimiz sözleri unutursak daha mutlu oluruz sanmıştım."],["Our son says that the spring after my wife and I paid with a quarrel, we had the same fight word for word.","Oğlumuzun dediğine göre, karımla yol parasını bir kavgayla ödedikten sonraki bahar aynı kavgayı kelimesi kelimesine tekrarlamışız."],["My wife kept a carbon copy of our ticket.","Karım biletimizin karbon kopyasını saklamış."],["She’s underlined a clause in green pencil.","Bir maddenin altını yeşil kalemle çizmiş."],["Every witness who signs for the same memory gets a seat.","Aynı anıya imza atan her tanığa bir koltuk düşer."],["I slide the copy under the glass, but the mother pushes it back.","Kopyayı camın altından uzatıyorum, anne geri itiyor."],["The mother swears she missed the dance, and I can’t let anyone aboard without their own signature.","Anne o dansı görmediğine yemin ediyor, ben de kendi imzası olmadan kimseyi vapura alamam."],["Already the water has lifted the wooden bench outside my booth.","Dışarıdaki ahşap sırayı su çoktan yerinden kaldırdı."],["At dawn a rescue crew will try to reach the clock tower.","Şafakta bir kurtarma ekibi saat kulesine ulaşmayı deneyecek."],["The last time I counted, there were forty people on the stairs.","Son saydığımda merdivenlerde kırk kişi vardı."],["I’ve got time to stamp one more scene on the back of that disc.","O jetonun arkasına bir sahne daha basacak vaktim var."],["Nobody ever asks how old a memory has to be.","Bir anının kaç yıllık olması gerektiğini kimse sormuyor."]]],"ends":[[["The arrivals board","Gelen yolcular"],["If the rescue boat came tomorrow, would that change whether you were right to leave?","Yarın kurtarma teknesi gelse gitmekte haklı olup olmadığın değişir miydi?"],["Elif crosses. Rana waits for rescue. Both lose the dance.","Elif karşıya geçer. Rana kurtarılmayı bekler. İkisi de dansı unutur."]],[["Thirty-nine steps","Otuz dokuz basamak"],["Which part of the price could Elif choose for herself?","Elif bu bedelin ne kadarına kendi adına karar verebilirdi?"],["Keep the dance. Take your chances together in the clock tower.","Dans ikinizde de kalsın. Saat kulesinde birlikte kurtarılmayı bekleyin."]],[["The answer","Cevap"],["Would you give up a beloved voice to hear an honest answer?","Dürüst bir cevap duymak için sevdiğin bir sesten vazgeçer miydin?"],["Both cross. Keep tonight’s conversation and give up the kitchen dance.","İkiniz de karşıya geçin. Bu geceki konuşma kalsın, mutfaktaki danstan vazgeçin."]],[["Half an apricot","Yarım kayısı"],["When Elif chose for her mother, did she repeat her mother’s mistake?","Elif annesinin yerine karar verince onun hatasını tekrarladı mı?"],["Rana crosses. Elif stays behind. Both lose the dance.","Rana karşıya geçer. Elif kalır. İkisi de dansı unutur."]],[["One minute old","Bir dakikalık"],["If nobody remembers an apology, what is left of it?","Bir özrü kimse hatırlamıyorsa ondan geriye ne kalır?"],["Dance on the pier and pay with that minute. Both cross with Dad’s voice, but lose whatever you say to each other.","İskelede dans edin ve o bir dakikayla ödeyin. İkiniz de babanın sesiyle karşıya geçin, o sırada birbirinize söyledikleriniz silinsin."]]]};
