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
    $('overview').insertAdjacentHTML('beforeend',`<a id="neon-original" href="./originals-1.html?lang=${language}" referrerpolicy="no-referrer">
      <span class="original-copy">
        <span class="original-label">NEON ORIGINALS · ${text('Episode 1','1. Bölüm')}</span>
        <strong>${text('The Prediction Machine','Kehanet Makinesi')}</strong>
        <span class="original-meta">${text('Interactive mystery · 6 min','Etkileşimli gizem · 6 dk')}</span>
      </span>
      <span class="original-start">${text('Play episode','Bölümü oyna')}<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1 15 8 3 15Z"/></svg></span>
    </a>`);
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
