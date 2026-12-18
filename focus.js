'use strict';

// Generate each texture locally. Nothing starts until a reader explicitly
// enables sound. Destroy the graph on exit instead of leaving a loop running.
function soundscape(){
  let audio,gain;
  const stop=()=>{if(audio){audio.close().catch(()=>{});audio=null;gain=null;}};
  function start(name,volume){
    stop();
    if(name==='off') return;
    const a=audio=new AudioContext();
    gain=a.createGain();
    gain.gain.value=volume/400;
    gain.connect(a.destination);
    if(name==='space'){
      for(const hz of [110,164.81,220.4,329.7]){
        const osc=a.createOscillator(), level=a.createGain();
        osc.frequency.value=hz;
        level.gain.value=.12;
        osc.connect(level).connect(gain);
        osc.start();
      }
    }else{
      const rate=a.sampleRate;
      const buffer=a.createBuffer(1,Math.floor(rate*12),rate);
      const samples=buffer.getChannelData(0);
      let low=0,crackle=0;
      for(let i=0;i<samples.length;i++){
        const noise=Math.random()*2-1;
        low=.975*low+.025*noise;
        if(Math.random()<6/rate) crackle=Math.random()*.8;
        crackle*=.995;
        const swell=.52-.36*Math.cos(4*Math.PI*i/samples.length);
        samples[i]=name==='rain'?noise*.20+low*.6:
          name==='fire'?low*.9+noise*crackle:(low*2+noise*.08)*swell;
      }
      const source=a.createBufferSource();
      source.buffer=buffer;source.loop=true;source.connect(gain);source.start();
    }
    return a.resume();
  }
  return {start,stop,volume:v=>{if(gain) gain.gain.value=v/400;},
    pause:async paused=>{if(audio) await (paused?audio.suspend():audio.resume());}};
}

// Use DOM ranges over the original text. Guides never split words, replace
// article marks or change the offsets stored in backups.
function passageGeometry(area,body){
  function locate(x,y){
    const caret=document.caretPositionFromPoint?.(x,y);
    const fallback=!caret && document.caretRangeFromPoint?.(x,y);
    const node=caret?.offsetNode || fallback?.startContainer;
    if(!node || !area.contains(node)) return null;
    const range=document.createRange();
    range.selectNodeContents(area);
    range.setEnd(node,caret?.offset ?? fallback.startOffset);
    return Math.min(range.toString().length,body.length-1);
  }
  function box(start,end){
    const walker=document.createTreeWalker(area,NodeFilter.SHOW_TEXT);
    const r=document.createRange();
    let n,at=0,found=false;
    while((n=walker.nextNode())){
      const limit=at+n.length;
      if(!found && start<limit){
        r.setStart(n,Math.max(0,start-at));
        found=true;
      }
      if(found && end<=limit){
        r.setEnd(n,end-at);
        return r.getBoundingClientRect();
      }
      at=limit;
    }
  }
  function paragraph(at){
    const start=body.lastIndexOf('\n',at-1)+1;
    const end=body.indexOf('\n',at);
    return [start,end<0?body.length:end];
  }
  return {locate,box,paragraph};
}

function focusStudio({area,passage,body,index,articleId,openDialog,practice,restart}){
  const controller=new AbortController();
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:controller.signal});
  const bookmark='nr-bookmark-'+language;
  const prefsKey='nr-focus-settings';
  const sound=soundscape();
  const geom=passageGeometry(area,body);
  const pair=Courses.all.flatMap(c=>c[language].map((l,i)=>({title:l.title,other:c[language==='en'?'tr':'en'][i]})))
    .find(l=>index!==null && l.title===passage[1])?.other;
  const settings=Studio.object(prefsKey);
  const choices={
    guide:[text('Reading guide','Okuma kılavuzu'),['off','line','paragraph','ruler'],text(['Off','Line focus','Paragraph focus','Reading ruler'],['Kapalı','Satır odağı','Paragraf odağı','Okuma cetveli'])],
    paper:[text('Page','Sayfa'),['auto','warm','midnight','oled','sepia'],text(['App theme','Warm paper','Midnight','OLED black','Sepia'],['Uygulama teması','Sıcak kâğıt','Gece yarısı','OLED siyahı','Sepya'])],
    font:[text('Typeface','Yazı tipi'),['app','serif','system','mono'],text(['Manrope','Serif','System','Monospace'],['Manrope','Serif','Sistem','Eş aralıklı'])],
    margin:[text('Margins','Kenar boşlukları'),['normal','wide','narrow'],text(['Normal','Wide','Narrow'],['Normal','Geniş','Dar'])],
    sound:[text('Ambience','Ortam sesi'),['off','rain','fire','ocean','space'],text(['Off','Rain','Fireplace','Ocean','Deep space'],['Kapalı','Yağmur','Şömine','Okyanus','Derin uzay'])]
  };
  const fields=Object.entries(choices).map(([k,[label,values,names]])=>{
    if(!values.includes(settings[k])) settings[k]=values[0];
    return field('pro-'+k,label,values.map((v,i)=>[v,names[i]]),settings[k]);
  });
  const percent=(n,min,max,fallback)=>Number.isInteger(n)&&n>=min&&n<=max?n:fallback;
  settings.volume=percent(settings.volume,0,100,25);
  settings.height=percent(settings.height,1,6,2);
  settings.position=percent(settings.position,15,85,40);
  $('reader-options').querySelector('.controls').insertAdjacentHTML('beforeend',fields.join('')+`
    <label class="field">${text('Volume','Ses düzeyi')}<input id="pro-volume" type="range" min="0" max="100" value="${settings.volume}"></label>
    <label class="field">${text('Guide position','Kılavuz konumu')}<input id="pro-position" type="range" min="15" max="85" value="${settings.position}"></label>
    <label class="field">${text('Ruler height · lines','Cetvel yüksekliği · satır')}<input id="pro-height" type="range" min="1" max="6" value="${settings.height}"></label>`);
  $('resume').insertAdjacentHTML('beforebegin',`<p class="hint" id="pro-help">${text(
    'Tap a line to move the guide. Double-tap a word for its meaning. Swipe right to save an idea or left to move down. Sounds start on Resume.',
    'Kılavuzu taşımak için satıra, anlamı için kelimeye iki kez dokun. Fikir kaydetmek için sağa, ilerlemek için sola kaydır. Ses, devam edince başlar.')}</p>`);
  area.insertAdjacentHTML('beforebegin',`<div class="pro-guide" hidden></div>`);
  const guide=area.previousElementSibling;
  area.insertAdjacentHTML('afterend',`<div id="pro-dock">
    <div id="pro-meter"><progress aria-label="${text('Reading position','Okuma konumu')}" max="100"></progress><small></small></div>
    <div class="pro-buttons">
      <button id="pro-config" aria-label="${text('Reading tools','Okuma araçları')}">${glyph('sliders',18)}</button>
      <button id="pro-idea">${glyph('concept',16)}${text('Save idea','Fikir kaydet')}</button>
      <button id="pro-word">${text('Word','Kelime')}</button>
      ${pair?`<button id="pro-pair">${text('EN / TR','TR / EN')}</button>`:''}
      <button id="pro-down" aria-label="${text('Page down','Sayfa aşağı')}">↓</button>
    </div><div id="pro-status" role="status"></div>
  </div>`);
  const dock=$('pro-dock');
  const status=$('pro-status');
  const estimate=Math.max(1,speedEstimate()), total=count(body);
  let frame,active=true,spot,lastTap,paused=false,pinned,position=0;
  function apply(){
    document.body.dataset.page=settings.paper;
    document.body.dataset.font=settings.font;
    document.body.dataset.margin=settings.margin;
    $('pro-height').disabled=settings.guide!=='ruler';
    $('pro-position').disabled=settings.guide==='off';
    $('pro-volume').disabled=settings.sound==='off';
  }
  apply();
  for(const k of [...Object.keys(choices),'volume','height','position']){
    $('pro-'+k).oninput=e=>{
      settings[k]=choices[k]?e.target.value:Number(e.target.value);
      apply();save(prefsKey,settings);
      if(k==='volume') sound.volume(settings.volume);
    };
  }
  function update(){
    frame=0;
    if(!active||paused||!area.isConnected||modal.open){guide.hidden=true;return;}
    const rect=area.getBoundingClientRect();
    const unit=parseFloat(getComputedStyle(area).lineHeight);
    const limit=Math.min(rect.bottom-unit*.5,innerHeight-dock.offsetHeight-8);
    const top=document.body.classList.contains('focus-reader')?66:10;
    const y=Math.max(rect.top+unit*.5,Math.min(limit,spot??innerHeight*settings.position/100));
    const x=rect.left+Math.max(3,parseFloat(getComputedStyle(area).paddingLeft)+3);
    const at=geom.locate(x,y)??0;
    const anchor=geom.locate(x,Math.max(top+unit/2,rect.top+unit/2));
    if(anchor!==null) position=Annotations.wordStart(body,anchor);
    if(rect.top>=top) position=0;
    const rate=Math.round(100*Math.max(0,Math.min(1,(innerHeight-dock.offsetHeight-rect.top)/Math.max(rect.height,1))));
    $('pro-meter').firstElementChild.value=rate;
    const minutes=Math.ceil((1-rate/100)*total/estimate);
    $('pro-meter').lastElementChild.textContent=rate+'% · '+(minutes?'~'+minutes+text(' min left',' dk kaldı'):text('End in view','Son satır görünür'));
    guide.hidden=settings.guide==='off'||limit<top||rect.top>limit;
    if(guide.hidden) return;
    const anchorBox=geom.box(at,at+1);
    const center=anchorBox?.height ? anchorBox.top+anchorBox.height/2 : y;
    let start=center-unit*(Math.floor((settings.height-1)/2)+.5),height=unit*settings.height;
    if(settings.guide!=='ruler'){
      const box=settings.guide==='paragraph'?geom.box(...geom.paragraph(at)):anchorBox;
      height=Math.max(box?.height||unit,unit);
      start=box?.height ? box.top-(height-box.height)/2 : y-unit/2;
    }
    const a=Math.max(rect.top,start),b=Math.min(rect.bottom,start+height);
    const tint='color-mix(in srgb,var(--bg) 66%, transparent)';
    guide.classList.toggle('ruler',settings.guide==='ruler');
    const colour=settings.guide==='ruler'?'transparent':tint;
    guide.style.cssText=`top:${rect.top}px;left:${rect.left}px;width:${rect.width}px;height:${rect.height}px;background:linear-gradient(to bottom,${colour} ${a-rect.top}px,transparent ${a-rect.top}px,transparent ${b-rect.top}px,${colour} ${b-rect.top}px);--band:${a-rect.top}px;--lines:${b-a}px`;
  }
  const refresh=()=>{if(!frame && active) frame=requestAnimationFrame(update);};
  on(window,'scroll',refresh);
  on(window,'resize',refresh);
  on($('reader-focus'),'click',refresh);
  on(modal,'close',refresh);
  const resize=new ResizeObserver(refresh);
  resize.observe(area);
  $('pro-config').onclick=()=>$('reader-settings').click();
  const down=()=>window.scrollBy(0,Math.max(90,innerHeight-dock.offsetHeight-140));
  $('pro-down').onclick=down;
  function selected(){
    const sel=getSelection();
    if(sel && area.contains(sel.anchorNode) && area.contains(sel.focusNode)) return sel.toString().trim();
    return '';
  }
  function idea(at){
    const quote=selected() || body.slice(...geom.paragraph(at??position)).trim();
    if(!quote) return;
    const short=ConceptCards.excerpt(quote,1500);
    const term=text('What stayed with me from “','Şu bölümden aklımda ne kaldı? “')+ConceptCards.excerpt(short,105)+text('”?','”');
    Studio.capture({term,answer:short,source:passage[1],articleId,shortened:short!==quote},status);
  }
  $('pro-idea').onclick=()=>idea(pinned);
  function word(at){
    let entry;
    if(at!==undefined) for(const match of body.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)){
      if(match.index>at) break;
      if(match.index+match[0].length>=at){entry=match;break;}
    }
    const term=entry?.[0]||selected().split(/\s+/u)[0];
    if(!term) {status.textContent=text('Select a word first.','Önce bir kelime seç.');return;}
    const offset=at??Math.max(0,body.indexOf(selected()));
    const excerpt=body.slice(Math.max(0,offset-85),offset+120);
    openDialog(()=>cardDialog(term,excerpt,passage[1]));
  }
  $('pro-word').onclick=()=>word(selected()?undefined:pinned);
  on(area,'click',e=>{
    if(document.body.classList.contains('invisible-reader')){lastTap=null;return;}
    const at=geom.locate(e.clientX,e.clientY);
    if(at===null) return;
    pinned=at;spot=e.clientY;refresh();
    const now=performance.now();
    if(lastTap && now-lastTap.time<410 && Math.abs(lastTap.x-e.clientX)<23 && Math.abs(lastTap.y-e.clientY)<23){
      lastTap=null;word(at);
    }else lastTap={x:e.clientX,y:e.clientY,time:now};
  });
  const ordinary=fn=>(...args)=>{if(!document.body.classList.contains('invisible-reader'))fn(...args)};
  Studio.swipe(area,ordinary((x,y)=>idea(geom.locate(x,y))),ordinary(down));
  if(pair) $('pro-pair').onclick=()=>openDialog(()=>{
    const other=text('tr','en');
    Studio.sheet(text('Parallel reading','Paralel okuma'),`<p class="hint">${text('Opening both texts switches this session to untimed practice.','İki metni açınca bu oturum süresiz alıştırmaya dönüşür.')}</p>
      <button id="parallel-start" class="primary">${text('Show both','İkisini göster')}</button>`);
    $('parallel-start').onclick=()=>{
      practice();
      const blocks=s=>s.split(/\n\s*\n/u);
      const a=blocks(body), b=blocks(pair.body);
      const column=(lang,heading,rows,i)=>`<section lang="${lang}">${i?`<b>${lang.toUpperCase()} · ${i+1}</b>`:`<h3>${esc(heading)}</h3>`}${rows.map(s=>`<p>${esc(s)}</p>`).join('')}</section>`;
      // Keep the two translations together on phones. Some stories use
      // different paragraph breaks, so show both in full when counts differ.
      const content=a.length===b.length ? a.map((s,i)=>
        column(language,passage[1],[s],i)+column(other,pair.title,[b[i]],i)).join('') :
        column(language,passage[1],a)+column(other,pair.title,b);
      Studio.sheet(text('Parallel reading','Paralel okuma'),`<div class="parallel">${content}</div>`);
    };
  });
  let previous=Studio.object(bookmark),restoredY;
  function setBookmark(value){
    // A newer position may have arrived from another device while this
    // reader was open. Leave that position intact until the next read.
    const latest=Studio.object(bookmark);
    if(latest.title!==previous.title || latest.position!==previous.position) return;
    if(LearningBackup.saveOrganizer(localStorage,bookmark,value)) previous=value||{};
    else status.textContent=text('Could not save your place.','Okuma konumu kaydedilemedi.');
  }
  function remember(){
    if(index===null || !active || paused) return;
    if(restoredY!==undefined && Math.abs(scrollY-restoredY)<12) return;
    update();
    if(position>0 && (previous.title!==passage[1] || previous.position!==position)){
      setBookmark({title:passage[1],position});
    }
  }
  on(window,'pagehide',()=>{remember();sound.stop();});
  if(index!==null && previous.title===passage[1] && previous.position>0 && previous.position<body.length){
    const at=previous.position;
    const line=geom.box(at,at+1);
    if(line){
      window.scrollBy(0,line.top-75);
      practice();
      status.insertAdjacentHTML('beforebegin',`<button class="link" id="fresh-read">${text('Resumed · Restart timed reading','Devam ediyorsun · Süreli okumayı yeniden başlat')}</button>`);
      $('fresh-read').onclick=restart;
      restoredY=scrollY;
      on(window,'scroll',()=>{
        if(!paused && Math.abs(scrollY-restoredY)>=12) restoredY=undefined;
      });
    }
  }
  function dispose(completed){
    if(!active) return;
    if(completed && index!==null && previous.title===passage[1]) setBookmark(null);
    if(!completed) remember();
    active=false;
    cancelAnimationFrame(frame);controller.abort();resize.disconnect();sound.stop();
    for(const k of ['page','margin','font']) delete document.body.dataset[k];
  }
  let playing;
  async function pause(value,dialog=false){
    if(value) remember();
    paused=value;guide.hidden=value;
    try{
      if(value) await sound.pause(true);
      else if(!dialog && playing!==settings.sound){
        playing=settings.sound;
        await sound.start(playing,settings.volume);
      }else await sound.pause(false);
    }catch{playing=null;sound.stop();status.textContent=text('Audio unavailable','Ses kullanılamıyor');}
    refresh();
  }
  refresh();
  return {pause,dispose};
}
