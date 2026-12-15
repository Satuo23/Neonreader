'use strict';

const Universe=(()=>{
  const excluded=new Set(('about after before because could would their there these those which should between does what where when with '+
    'from have that this into some than your will might first idea reading different stayed makes only more gibi için '+
    'neden nasıl hangi nedir kadar sonra önce başka hangi için aklımda bölümden şekilde veya daha olabilir').split(' '));
  function terms(card,lang){
    const words=(card.term+' '+card.answer).normalize().toLocaleLowerCase(lang).match(/\p{L}{4,}/gu)||[];
    return new Set(words.filter(w=>!excluded.has(w)));
  }
  function differentSource(a,b) {
    if (a.articleId && b.articleId) return a.articleId !== b.articleId;
    if (a.sourceURL && b.sourceURL) return a.sourceURL !== b.sourceURL;
    return !!(a.source && b.source && a.source.trim().normalize() !== b.source.trim().normalize());
  }
  function related(active,cards,edges,lang){
    const words=terms(active,lang);
    return cards.filter(c=>c.id!==active.id && !edges.has(c.id) && c.language===lang)
      .map(card=>({card,shared:[...terms(card,lang)].filter(word=>words.has(word))}))
      .filter(r=>r.shared.length)
      .sort((a,b)=>Number(differentSource(b.card,active))-Number(differentSource(a.card,active)) || b.shared.length-a.shared.length)
      .slice(0,3);
  }
  function unsteady(log,lang){
    const recent=new Map();
    for(const r of log){
      if(r.language===lang && r.kind==='concept' && (!recent.has(r.id)||recent.get(r.id).at<=r.at)) recent.set(r.id,r);
    }
    return new Set([...recent.values()].filter(r=>['again','hard'].includes(r.rating)).map(r=>r.id));
  }
  return {terms,related,unsteady,differentSource};
})();
if(typeof module!=='undefined') module.exports=Universe;

function universeSuggestions(host,card,cards,edges,connect,compare){
  const rows=Universe.related(card,cards,edges,language);
  host.insertAdjacentHTML('beforeend',`<div class="actions">
     <button id="gx-share">${text('Make a share card','Paylaşım kartı hazırla')}</button>
     <button id="gx-recall">${text('Test myself','Kendimi sına')}</button>
    </div><div id="gx-export"></div>
    ${rows.length?`<h4>${text('Connections to consider','Olası bağlantılar')}</h4>
      <p class="hint">${text('These ideas share words. Decide whether they are related.','Bu fikirlerde ortak kelimeler var. İlişkili olup olmadıklarına sen karar ver.')}</p>
      ${rows.map(({card:candidate,shared},i)=>`<div class="gx-match">
         ${candidate.source ? `<small>${Universe.differentSource(card,candidate) ? '↗ ' : ''}${esc(candidate.source)}</small>` : ''}
         <p>${esc(candidate.term)}</p><small class="gx-common">${esc(shared.slice(0,3).join(' · '))}</small>
         <div class="actions"><button data-pair="${i}">${text('Compare','Karşılaştır')}</button>
         <button data-match="${i}">${text('Link ideas','Fikirleri bağla')}</button></div></div>`).join('')}`:''}`);
  $('gx-share').onclick=()=>Studio.share(card,$('gx-export'));
  $('gx-recall').onclick=()=>Studio.sheet(text('From memory','Hafızadan'),`<h3>${esc(card.term)}</h3>
    <details><summary>${text('Show answer','Yanıtı göster')}</summary><p>${esc(card.answer)}</p></details>
    <p class="hint">${text('Practice leaves the review date unchanged.','Alıştırma tekrar tarihini değiştirmez.')}</p>`);
  for(const b of host.querySelectorAll('[data-pair]')) b.onclick=()=>compare(rows[b.dataset.pair].card);
  for(const b of host.querySelectorAll('[data-match]')) b.onclick=()=>connect(card.id,rows[b.dataset.match].card.id,true);
}

function fullUniverse(cards,peers,select){
  const sources=new Map(bank().map(([domain,title])=>[title,domain]));
  const byId = new Map(cards.map(c=>[c.id,c]));
  const groups=new Map();
  const shaky=Universe.unsteady(reviews(),language);
  for(const c of cards){
    const name=sources.get(c.source)||c.source||text('My ideas','Fikirlerim');
    if(!groups.has(name)) groups.set(name,[]);
    groups.get(name).push(c);
  }
  Studio.sheet(text('Knowledge universe','Bilgi evreni'),`<div class="universe-filters">
    <input id="uv-search" aria-label="${text('Search ideas','Fikir ara')}" placeholder="${text('Search ideas','Fikir ara')}" type="search">
    <select id="uv-source" aria-label="${text('Subject','Konu')}">${options([['',text('All subjects','Tüm konular')],...[...groups.keys()].map(n=>[n,n])],'')}</select>
    <select id="uv-kind" aria-label="${text('Connection type','Bağlantı türü')}">${options([['',text('All links','Tüm bağlantılar')],['cross',text('Across sources','Farklı kaynaklar')],...galaxyTypes()],'')}</select>
    <select id="uv-show" aria-label="${text('Review state','Tekrar durumu')}">${options([['all',text('All stars','Tüm yıldızlar')],['hard',text('Hard or Again','Zor veya Tekrar')],['due',text('Due now','Tekrar zamanı')]],'all')}</select>
    </div>
    <div class="between"><small id="uv-size" role="status"></small><div class="uv-zoom">
      <button id="uv-minus" aria-label="${text('Zoom out','Uzaklaştır')}">−</button>
      <button id="uv-plus" aria-label="${text('Zoom in','Yakınlaştır')}">+</button></div>
    </div>
    <div class="gx-sky" id="uv-scroll" tabindex="0"><div id="uv-plane"></div></div>
    <p class="hint">${text('Scroll to explore. Select a star to open it. Gold marks ideas rated Hard or Again.',
      'Kaydırarak keşfet. Açmak için bir yıldız seç. Altın renk Zor veya Tekrar dediğin fikirleri gösterir.')}</p>`);
  let zoom=1;
  const plane=$('uv-plane'), frame=$('uv-scroll');
  function draw(){
    const query=$('uv-search').value.trim().toLocaleLowerCase(language);
    const source=$('uv-source').value, state=$('uv-show').value;
    const kind = $('uv-kind').value;
    const include = (a,b) => !kind || (kind === 'cross' ? Universe.differentSource(a,b) :
      GalaxyModel.connection(a,b).type === kind);
    const points=new Map(),nodes=[];
    const cols=Math.max(2,Math.min(6,Math.floor(frame.clientWidth/(148*zoom))));
    let y=0,i=0;
    for(const [name,rows] of groups){
      if(source && source!==name) continue;
      const visible=rows.filter(c=>(!kind || [...peers.get(c.id)].some(id=>include(c,byId.get(id)))) && (state==='all'||(state==='due'?c.due<=Date.now():shaky.has(c.id))) &&
        (name+' '+c.term+' '+c.answer).toLocaleLowerCase(language).includes(query));
      if(!visible.length) continue;
      nodes.push(`<b style="top:${y+10}px">${esc(name)}</b>`);
      y+=30;
      visible.forEach((c,j)=>{
        const x=(j%cols+.5)*148,cy=y+17+Math.floor(j/cols)*104+(j%2)*8;
        points.set(c.id,{x,y:cy});
        nodes.push(`<button class="uv-star ${shaky.has(c.id)?'uv-hard':''}" data-star="${esc(c.id)}"
          aria-label="${esc(c.term)}" style="left:${x}px;top:${cy-16}px;--hue:${(188+i*41)%360}"><span>✦</span><small>${esc(c.term)}</small></button>`);
      });
      y+=Math.ceil(visible.length/cols)*104;
      i++;
    }
    const lines=[];
    for(const [id,p] of points){
      for(const other of peers.get(id)){
        const q=points.get(other);
        if(q && other>id && include(byId.get(id),byId.get(other))) {
          const {type}=GalaxyModel.connection(byId.get(id),byId.get(other));
          lines.push(`<path class="gx-${type}" d="M${p.x} ${p.y} Q${(p.x+q.x)/2+35} ${(p.y+q.y)/2-38} ${q.x} ${q.y}"/>`);
        }
      }
    }
    $('uv-size').textContent=points.size+' / '+cards.length+text(' stars',' yıldız')+' · '+lines.length+text(' links',' bağ');
    $('uv-minus').disabled=zoom<=.75;
    $('uv-plus').disabled=zoom>=1.75;
    plane.style.cssText=`width:${cols*148}px;height:${Math.max(90,y)}px;zoom:${zoom}`;
    plane.innerHTML=points.size?`<svg aria-hidden="true" width="100%" height="100%">${lines.join('')}</svg>${nodes.join('')}`:`<p>${text('No matching stars','Eşleşen yıldız yok')}</p>`;
  }
  plane.onclick=e=>{
    const node=e.target.closest('[data-star]');
    if(!node) return;
    modal.close();select(node.dataset.star);
  };
  $('uv-search').oninput=$('uv-source').onchange=$('uv-show').onchange=$('uv-kind').onchange=draw;
  $('uv-minus').onclick=()=>{zoom-=.25;draw();};
  $('uv-plus').onclick=()=>{zoom+=.25;draw();};
  draw();
}
