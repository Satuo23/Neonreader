'use strict';

const GalaxyModel = (() => {
  const types = ['related', 'supports', 'contrasts', 'applies', 'explains'];
  // Legacy links can be stored at either end. A directed link is owned by
  // its origin. Independently linked pairs resolve in the same order on
  // both devices even if a deck contains both directions.
  function connection(a,b) {
    const owners = [a,b].filter(c => c.links?.includes(c === a ? b.id : a.id));
    if (!owners.length) return null;
    const kind = c => c.relations?.[c === a ? b.id : a.id];
    const typed = c => Number(types.includes(kind(c)) && kind(c) !== 'related');
    const from = owners.sort((c,d) => typed(d)-typed(c) || d.updated-c.updated || c.id.localeCompare(d.id))[0];
    return {from, to:from === a ? b : a, type:types.includes(kind(from)) ? kind(from) : 'related'};
  }

  // A link may be stored on either question. Show it as one undirected edge.
  function graph(cards, lang) {
    const concepts = cards.filter(c => c?.kind === 'concept' && c.language === lang)
      .sort((a,b) => a.due - b.due || a.id.localeCompare(b.id));
    const byId = new Map(concepts.map(c => [c.id, c]));
    const peers = new Map(concepts.map(c => [c.id, new Set()]));
    let connections = 0;
    for (const card of concepts) {
      for (const id of card.links || []) {
        if (id === card.id || !byId.has(id) || peers.get(id).has(card.id)) continue;
        peers.get(id).add(card.id);
        peers.get(card.id).add(id);
        connections++;
      }
    }
    return {concepts, byId, peers, connections};
  }

  // Keep labels legible on narrow phones. The picker and links reach every question.
  function stars(matches, active, peers) {
    const related = peers.get(active.id);
    const ordered = [active, ...matches.filter(c => related.has(c.id)),
      ...matches.filter(c => c.id !== active.id && !related.has(c.id))].slice(0,7);
    const slots = [[50,50],[50,17],[50,83],[17,32],[83,68],[83,32],[17,68]];
    if (ordered.length === 2) slots.splice(0,2,[30,62],[70,36]);
    return ordered.map((card,i) => ({card, x:slots[i][0], y:slots[i][1]}));
  }

  // Breadth-first traversal keeps the route short and never walks into
  // vocabulary, a missing card, or the other language.
  function path(peers, start, end) {
    if (!peers.has(start) || !peers.has(end)) return [];
    const queued = [start], previous = new Map([[start,null]]);
    for (const node of queued) {
      if (node === end) {
        const trail = [];
        for (let i=end; i!=null; i=previous.get(i)) trail.push(i);
        return trail.reverse();
      }
      for (const id of peers.get(node)) if (!previous.has(id)) {
        queued.push(id);
        previous.set(id,node);
      }
    }
    return [];
  }

  function setConnection(cards, id, other, connect, now, type) {
    const a = cards.find(c => c?.kind === 'concept' && c.id === id);
    const b = cards.find(c => c?.kind === 'concept' && c.id === other);
    if (!a || !b || a === b || a.language !== b.language) throw Error('stale');
    const has = (from,to) => from.links?.includes(to.id);
    if (type !== undefined && !types.includes(type)) throw Error('invalid');
    if (connect && type === undefined && (has(a,b) || has(b,a))) return cards;
    if (connect && !has(a,b) && a.links?.length >= 12) throw Error('limit');
    return cards.map(c => {
      if (c !== a && c !== b) return c;
      const target = c === a ? b : a;
      const keep = connect && c === a;
      if (!keep && !has(c,target)) return c;
      const links = keep ? [...new Set([...(c.links || []),other])] : c.links.filter(link => link !== target.id);
      const next = {...c, links};
      const relations = {...c.relations};
      if (keep && type && type !== 'related') relations[target.id] = type;
      else delete relations[target.id];
      if (Object.keys(relations).length) next.relations = relations;
      else delete next.relations;
      if (JSON.stringify(next) === JSON.stringify(c)) return c;
      return {...next, updated:Math.max(now,(c.updated || 0)+1)};
    });
  }
  return {graph, stars, types, connection, path, setConnection};
})();

// For directional connections the wording follows the currently selected card.
function galaxyLabel(type, incoming = false) {
  const labels = text({
    related:['Related to'], supports:['Supports','Supported by'], contrasts:['Contrasts with'],
    applies:['Applies','Applied in'], explains:['Explains','Explained by']
  },{
    related:['Bağlantılı'], supports:['Destekler','Destekleyen'], contrasts:['Çelişir'],
    applies:['Uygular','Uygulandığı fikir'], explains:['Açıklar','Açıklayan']
  });
  return labels[type][Number(incoming)] || labels[type][0];
}

function galaxyTypes() {
  return GalaxyModel.types.map(type => [type,galaxyLabel(type)]);
}

function galaxy(focus, selectedId) {
  const {concepts, byId, peers, connections} = GalaxyModel.graph(deck(),language);
  const now = Date.now();
  const dueNow = c => c.due <= now;
  const dueLabel = text('Due now','Tekrar zamanı');
  const scheduled = text('Scheduled','Planlandı');
  const add = text('+ New concept','+ Yeni kavram');
  const title = text('Knowledge galaxy','Bilgi galaksisi');
  const library=CollisionSources.current();
  const ref=c=>({kind:'concept',id:c.id});
  const picker=`<section id="gx-engine" class="gx-sky">
    <div class="gx-cross" aria-hidden="true"><i></i><i></i><i></i></div>
    <div><small>${text('Collision Engine','Fikir Çarpışması')}</small>
      <h3>${text('Where do your ideas meet?','Fikirlerin nerede buluşuyor?')}</h3>
      <p>${text('Pair an article, note or card with another source. Save what you discover as a star.',
         'Bir makaleyi, notu veya kartı başka bir kaynakla eşleştir. Bulduğun bağlantıyı yıldız olarak kaydet.')}</p></div>
    <div><button class="primary" id="gx-collision">${glyph('galaxy',19)}${text('Pair my material','Kayıtlarımı eşleştir')}</button>
      <button class="link" id="gx-daily">${text('Try today’s pair','Günün ikilisini dene')} →</button></div>
  </section>`;
  function connect(){
    $('gx-collision').onclick=()=>Collision.pick();
    $('gx-daily').onclick=()=>Collision.open();
    $('gx-new').onclick=()=>newConcept({});
  }
  if (!concepts.length) {
    screen(title,picker+`<div class="gx-empty">
      <h3>${text('Start with one question','Bir soruyla başla')}</h3>
      <p>${text('Your first insight will appear here. You can also start with a single idea.',
        'İlk çıkarımın burada görünecek. Tek bir fikirle de başlayabilirsin.')}</p>
      <div class="actions"><button id="gx-new">${add}</button>
      <button id="gx-library">${text('Open library','Kitaplığı aç')}</button></div>
    </div>`,focus);
    $('gx-library').onclick = () => navigate('library');
    connect();
    return;
  }
  screen(title,picker+`<div class="between">
    <small>${concepts.length} ${text(concepts.length === 1 ? 'concept' : 'concepts','kavram')} · ${concepts.filter(dueNow).length} ${text('due','tekrar')} · ${connections} ${text(connections === 1 ? 'link' : 'links','bağlantı')}</small>
    <button id="gx-new">${add}</button></div>
    <div class="gx-tools"><button id="gx-universe">${glyph('galaxy',20)} ${text('Explore all stars','Tüm yıldızları keşfet')}</button>
      ${concepts.length > 1 ? `<button id="gx-path"><span aria-hidden="true">⌁</span> ${text('Trace a path','Bağlantı yolunu bul')}</button>` : ''}</div>
    <div class="controls gx-filters">
      ${field('gx-filter',text('Show','Göster'),[['all',text('All','Tümü')],
        ['due',dueLabel],['solo',text('Unconnected','Bağlantısız')],
        ['paired',text('Saved pairs','Kaydedilen ikililer')],
        ['cross',text('Across sources','Farklı kaynaklar')],...galaxyTypes()],'all')}
      <label class="field">${text('Explore a question','Bir soru seç')}<select id="gx-pick"></select></label>
    </div>
    <p id="gx-status" role="status"></p>
    <div id="gx-layout">
      <div><div id="gx-map" class="gx-sky" role="group" aria-label="${title}"></div>
        <div class="gx-key"><span>✦ ${dueLabel}</span><span>● ${scheduled}</span></div>
        <div id="gx-legend"></div>
        <p class="hint">${text('Choose a star to explore a question. Select a connection to compare both answers.',
          'Bir soruyu keşfetmek için yıldızı seç. İki yanıtı karşılaştırmak için bağlantıyı seç.')}</p>
      </div>
      <div class="tile" id="gx-detail"></div>
    </div>`,focus);
  const pick = $('gx-pick');
  const filter = $('gx-filter');
  const status = $('gx-status');
  const sky = $('gx-map');
  const detail = $('gx-detail');
  const labels = new Intl.DateTimeFormat(language,{dateStyle:'medium',timeStyle:'short'});
  const log = reviews();
  connect();

  function edge(a,b) { return GalaxyModel.connection(byId.get(a), byId.get(b)); }
  function includes(a,b) {
    if (filter.value === 'cross') return Universe.differentSource(byId.get(a),byId.get(b));
    return !GalaxyModel.types.includes(filter.value) || edge(a,b).type === filter.value;
  }
  function explore(id) {
    filter.value = 'all';
    populate(id);
    detail.querySelector('h3').focus();
  }
  function populate(id) {
    const matches = concepts.filter(c => filter.value === 'due' ? dueNow(c) :
      filter.value === 'paired' ? !!c.origins?.length :
      filter.value === 'cross' && new Set(originRows(c).filter(Boolean).map(row=>row.ref.id)).size>1 ? true :
      filter.value === 'solo' ? !peers.get(c.id).size && !originRows(c).some(Boolean) :
      filter.value === 'all' || [...peers.get(c.id)].some(peer => includes(c.id,peer)));
    pick.replaceChildren(...matches.map(c => new Option(c.term,c.id)));
    pick.disabled = !matches.length;
    $('gx-layout').hidden = !matches.length;
    status.textContent = matches.length ? '' : text('No matching concepts. Select All to reset the filter.',
      'Eşleşen kavram yok. Filtreyi sıfırlamak için Tümü seçeneğini kullan.');
    if (!matches.length) return;
    function show(card, refocus = false) {
      pick.value = card.id;
      draw(matches,card);
      describe(card);
      if (refocus) sky.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }
    pick.onchange = () => show(byId.get(pick.value));
    sky.onclick = event => {
      const star = event.target.closest('button');
      if (star?.dataset.origin) showSource(library.get(star.dataset.origin));
      else if (star && byId.has(star.value)) show(byId.get(star.value),true);
    };
    show(matches.find(c => c.id === id) || matches[0]);
  }
  filter.onchange = () => populate(pick.value);
  populate(selectedId);
  $('gx-universe').onclick = () => fullUniverse(concepts,peers,explore);
  if ($('gx-path')) $('gx-path').onclick = () => trace(byId.get(pick.value) || concepts[0]);

  function originRows(card){
    return (card.origins||[]).map(r=>library.get(CollisionSources.key(r)));
  }
  function showSource(row){
    const latest=row && CollisionSources.current().get(row.key);
    if(!latest){
      status.textContent=text('Source no longer available.','Kaynak artık mevcut değil.');return;
    }
    if(latest.kind==='concept' && byId.has(latest.ref.id)){explore(latest.ref.id);return}
    const article=latest.kind==='word'?null:savedTexts().find(a=>a.id===latest.ref.id && a.language===language);
    const linked=concepts.filter(c=>c.id!==pick.value && (article ?
      LearningBackup.fromArticle(c,article.id) : c.origins?.some(ref=>CollisionSources.key(ref)===latest.key)));
    Studio.sheet(CollisionSources.label(latest.kind,language),`<div id="gx-source">
      <h3 dir="auto">${esc(latest.origin||latest.name)}</h3>
      <p dir="auto">${esc(CollisionSources.windowAt(latest.body))}</p>
      <div class="actions">
        <button id="gx-source-pair" class="primary">${text('Pair with another source','Başka bir kaynakla eşleştir')}</button>
        ${article?.body.trim()?`<button id="gx-read-source">${text('Read article','Makaleyi oku')}</button>`:''}
      </div>
      ${linked.length?`<h4>${text('Other ideas from this source','Bu kaynaktan başka fikirler')}</h4>
        ${linked.map((c,i)=>`<button class="link" data-source-idea="${i}">${esc(c.term)}</button>`).join('')}`:''}
      </div>`);
    for(const b of $('gx-source').querySelectorAll('[data-source-idea]')){
      b.onclick=()=>{modal.close();explore(linked[b.dataset.sourceIdea].id)};
    }
    $('gx-source-pair').onclick=()=>Collision.pick(latest.ref);
    if($('gx-read-source'))$('gx-read-source').onclick=()=>{modal.close();openArticle(article,latest.position)};
  }
  function draw(matches,active) {
    const direct = new Set([...peers.get(active.id)].filter(id => includes(active.id,id)));
    // Source markers are displayed alongside this insight. They have no
    // review state and never enter the concept graph or its path algorithm.
    const origins=originRows(active).filter(row=>row && row.kind!=='concept')
      .map(row=>({id:row.key,term:row.name,row}));
    const visible=new Set([...direct,...origins.map(o=>o.id)]);
    const points = GalaxyModel.stars([...origins,...matches],active,new Map([[active.id,visible]]));
    const lines = [], types = new Set();
    points.forEach(({card,x,y},i) => {
      for (const p of points.slice(i+1)) {
        if(card.row || p.card.row){
          if(i===0)lines.push(`<path d="M ${x} ${y} L ${p.x} ${p.y}" class="gx-from gx-direct"/>`);
          continue;
        }
        if (!peers.get(card.id).has(p.card.id) || !includes(card.id,p.card.id)) continue;
        const {type} = edge(card.id,p.card.id);
        types.add(type);
        // A line between opposing outer stars would falsely cross the active star.
        const opposite = i && x + p.x === 100 && y + p.y === 100;
        const segment = opposite ? `Q ${50 - (p.y-y)*.62} ${50 + (p.x-x)*.62}` : 'L';
        lines.push(`<path d="M ${x} ${y} ${segment} ${p.x} ${p.y}" class="gx-${type} ${i === 0 ? 'gx-direct' : ''}"><title>${galaxyLabel(type)}</title></path>`);
      }
    });
    sky.innerHTML = `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>`;
    $('gx-legend').innerHTML = [...types].map(type =>
      `<span class="gx-kind gx-${type}">${galaxyLabel(type)}</span>`).join('');
    if(origins.length)$('gx-legend').insertAdjacentHTML('beforeend',`<span class="gx-kind gx-from">${text('Source','Kaynak')}</span>`);
    for (const {card,x,y} of points) {
      const button = document.createElement('button');
      button.className = dueNow(card) ? 'gx-due' : '';
      button.value = card.id;
      button.style.left = x+'%';
      button.style.top = y+'%';
      button.setAttribute('aria-pressed',String(card === active));
      button.title = card.term;
      const link = direct.has(card.id) ? edge(active.id,card.id) : null;
      const relation = link ? galaxyLabel(link.type,link.from !== active)+' · ' : '';
      button.setAttribute('aria-label',relation+card.term+' · '+(dueNow(card) ? dueLabel : scheduled));
      const label = document.createElement('span');
      label.textContent = card.term;
      if(card.row){
        button.className='gx-source-star';
        button.dataset.origin=card.row.key;
        button.removeAttribute('aria-pressed');
        button.setAttribute('aria-label',CollisionSources.label(card.row.kind,language)+' · '+card.term);
      }
      button.append(label);
      sky.append(button);
    }
  }

  function describe(card) {
    const related = peers.get(card.id);
    const history = log.filter(r => r.id === card.id);
    const source = savedTexts().find(item => item.id === card.articleId && item.language === language && count(item.body));
    const url = NeonAccount.articleURL(card.sourceURL);
    const choices = concepts.filter(c => c !== card && !related.has(c.id));
    detail.innerHTML = `<small class="eyebrow">${esc(conceptStage(card.depth))}</small>
      <h3 tabindex="-1" aria-live="polite">${esc(card.term)}</h3>
      <p class="hint">${history.length} ${text(history.length === 1 ? 'review' : 'reviews','tekrar')} · ${dueNow(card) ? dueLabel : text('Next','Sonraki')+' '+labels.format(card.due)}</p>
      ${dueNow(card) ? `<a class="gx-review" href="./cards/index.html?kind=concept&amp;lang=${language}&amp;card=${encodeURIComponent(card.id)}">${text('Review now','Şimdi tekrarla')} →</a>` : ''}
      <details><summary>${text('Answer and source','Yanıt ve kaynak')}</summary>
        <p>${esc(card.answer)}</p>
        ${card.context ? `<blockquote>${esc(card.context)}</blockquote>` : ''}
        ${source ? `<button class="link" id="gx-open">${esc(source.title)} →</button>` :
          url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(card.source || text('Original article','Özgün makale'))} ↗</a>` :
          card.source ? `<p class="hint">${esc(card.source)}</p>` : ''}
      </details>
      <div id="gx-origins"></div>
      <button id="gx-pair-star">${glyph('sparkles',17)} ${text('Pair this idea','Bu fikri eşleştir')}</button>
      <h4>${text('Connected questions','Bağlantılı sorular')} · ${related.size}</h4>
      <div id="gx-related"></div>
      ${choices.length ? `<form id="gx-connect">
        ${field('gx-other',text('Connect to','Bağlantı kur'),choices.map(c => [c.id,c.term]),choices[0].id)}
        <button type="button" id="gx-preview">${text('Compare','Karşılaştır')}</button>
        <button class="primary">${text('Link','Bağla')}</button></form>` : ''}
      <button id="gx-build" class="link">${text('+ Add a linked idea','+ Bağlantılı fikir ekle')}</button>`;
    const attached=originRows(card);
    if(attached.length) {
      const originHost=$('gx-origins');
      originHost.innerHTML=`<small>${text('From your material','Kayıtlarından')}</small>`;
      for(const row of attached){
        const b=document.createElement('button');
        b.className='gx-origin';
        if(row){
          b.innerHTML=`<small>${esc(CollisionSources.label(row.kind,language))}</small><span dir="auto">${esc(CollisionSources.trim(row.name,84))}</span>`;
          b.onclick=()=>showSource(row);
        }else{
          b.disabled=true;
          b.classList.add('is-missing');
          b.textContent=text('Source no longer available','Kaynak artık mevcut değil');
        }
        originHost.append(b);
      }
    }
    $('gx-pair-star').onclick=()=>Collision.pick(ref(card));
    universeSuggestions(detail,card,concepts,related,change,other=>compare(card, other));
    if (choices.length) $('gx-preview').onclick=()=>compare(card,byId.get($('gx-other').value));
    $('gx-build').onclick = () => newConcept({source:card.source,sourceURL:card.sourceURL,
      articleId:card.articleId,context:card.context,linkedId:card.id,depth:Math.min(5,card.depth+1)});
    if (source) $('gx-open').onclick = () => openArticle(source);
    for (const id of related) {
      const row = document.createElement('div');
      const go = document.createElement('button');
      go.className = 'link';
      const peer = byId.get(id);
      const connection = edge(card.id,id);
      const kind = document.createElement('small');
      kind.className = 'gx-kind gx-' + connection.type;
      kind.textContent = galaxyLabel(connection.type, connection.from === peer);
      go.textContent = peer.term;
      go.onclick = () => explore(id);
      const edit = document.createElement('button');
      edit.textContent = text('Compare & edit','Karşılaştır ve düzenle');
      edit.setAttribute('aria-label',edit.textContent+' · '+peer.term);
      edit.onclick = () => compare(card,peer);
      const remove = document.createElement('button');
      remove.textContent = text('Unlink','Ayır');
      remove.setAttribute('aria-label',remove.textContent+' · '+go.textContent);
      remove.onclick = () => change(card.id,id,false);
      row.append(kind,go,edit,remove);
      $('gx-related').append(row);
    }
    if (choices.length) $('gx-connect').onsubmit = event => {
      event.preventDefault();
      change(card.id,$('gx-other').value,true);
    };
  }

  function trace(start) {
    const choices = concepts.filter(c=>c !== start);
    const remote = choices.find(c=>!peers.get(start.id).has(c.id));
    Studio.sheet(text('Trace a path','Bağlantı yolunu bul'),`
      <div class="gx-route">
        <small class="eyebrow">${text('From','Başlangıç')}</small>
        <h3>${esc(start.term)}</h3>
        ${field('gx-destination',text('To','Hedef'),choices.map(c=>[c.id,c.term]),(remote || choices[0]).id)}
        <p class="hint" id="gx-route-status" role="status"></p>
        <ol id="gx-trail"></ol><button id="gx-compare-ends">${text('Compare the two ideas','İki fikri karşılaştır')}</button>
      </div>`);
    const destination = $('gx-destination');
    const trail = $('gx-trail');
    function showTrail() {
      const route = GalaxyModel.path(peers,start.id,destination.value);
      $('gx-route-status').textContent = route.length ?
        text('Shortest path','En kısa yol') + ' · ' + (route.length - 1) + ' ' +
          text(route.length === 2 ? 'link' : 'links','bağlantı') :
        text('No path yet. Compare these ideas and decide if they belong together.',
          'Henüz bir yol yok. Bu fikirleri karşılaştırıp aralarında bağ olup olmadığına karar ver.');
      trail.innerHTML = route.map((id,index)=>{
        const c = byId.get(id);
        const link = index ? edge(route[index-1],id) : null;
        return `<li>${link ? `<small class="gx-kind gx-${link.type}">${galaxyLabel(link.type,link.from === c)}</small>` : ''}
            <button class="link" data-hop="${index}">${esc(c.term)}</button>
            ${c.source ? `<small>${esc(c.source)}</small>` : ''}</li>`;
      }).join('');
      trail.onclick = e=>{
        const hop = e.target.closest('[data-hop]');
        if (hop) { modal.close(); explore(route[hop.dataset.hop]); }
      };
    }
    $('gx-compare-ends').onclick=()=>compare(start,byId.get(destination.value));
    destination.onchange = showTrail;
    showTrail();
  }

  function compare(a,b) {
    const existing = GalaxyModel.connection(a,b);
    let from = existing?.from || a;
    let to = existing?.to || b;
    function excerpt(card) {
      return `<article><small>${esc(card.source || text('My ideas','Fikirlerim'))}</small>
        <h3>${esc(card.term)}</h3><p>${esc(card.answer)}</p>
        ${card.context ? `<details><summary>${text('Read excerpt','Alıntıyı oku')}</summary><blockquote>${esc(card.context)}</blockquote></details>` : ''}</article>`;
    }
    Studio.sheet(text('Compare ideas','Fikirleri karşılaştır'),`<form id="gx-compare">
      <div id="gx-pair"></div>
      <button type="button" id="gx-collide-both">${glyph('sparkles',18)}${text('Explore this pair in Collision Engine','İkiliyi Fikir Çarpışması’nda incele')}</button>
      <div class="gx-relation-row">
        ${field('gx-type',text('First idea → Second idea','İlk fikir → İkinci fikir'),galaxyTypes(),existing?.type || 'related')}
        <button id="gx-swap" type="button">⇄ ${text('Swap','Yer değiştir')}</button>
      </div>
      <p class="hint" id="gx-prompt" aria-live="polite"></p>
      <button class="primary">${existing ? text('Save changes','Değişiklikleri kaydet') : text('Save connection','Bağlantıyı kaydet')}</button>
    </form>`);
    $('gx-collide-both').onclick=()=>Collision.pair(ref(from),ref(to));
    const row = $('gx-pair');
    const kind = $('gx-type');
    function prompt() {
      $('gx-prompt').textContent = {
        related:text('What do the two ideas have in common?','İki fikrin ortak noktası ne?'),
        supports:text('What evidence in the first answer supports the second?','İlk yanıttaki hangi kanıt ikinciyi destekliyor?'),
        contrasts:text('Where do the answers disagree? Could both hold under different conditions?',
          'Yanıtlar nerede çelişiyor? Farklı koşullarda ikisi de doğru olabilir mi?'),
        applies:text('How does the first idea put the second into practice?','İlk fikir, ikincisini nasıl uygulamaya koyuyor?'),
        explains:text('How does the first idea explain why the second happens?','İlk fikir, ikincisinin nedenini nasıl açıklıyor?')
      }[kind.value];
    }
    row.innerHTML = excerpt(from) + excerpt(to);
    prompt();
    kind.onchange = prompt;
    $('gx-swap').onclick = () => {
      [from,to] = [to,from];
      row.prepend(row.lastElementChild);
      prompt();
      $('gx-prompt').prepend(from.term + ' → ' + to.term + ' · ');
    };
    $('gx-compare').onsubmit = e => {
      e.preventDefault();
      modal.close();
      change(from.id,to.id,true,kind.value,a.id);
    };
  }

  async function change(id,other,connect,type,selected = id) {
    try {
      let before,after;
      const commit = () => {
        const cards = JSON.parse(localStorage.getItem(Words.deckKey));
        if (!detail.isConnected) throw Error('stale');
        for (const key of [id,other]) {
          if (JSON.stringify(cards.find(c=>c.id===key)) !== JSON.stringify(byId.get(key))) throw Error('stale');
        }
        const next = GalaxyModel.setConnection(cards,id,other,connect,Date.now(),type);
        before=cards;after=next;
        localStorage.setItem(Words.deckKey,JSON.stringify(next));
      };
      if (navigator.locks) await navigator.locks.request(Words.deckKey,commit);
      else commit();
      if (!detail.isConnected) return;
      galaxy(false,selected);
      Studio.undo(text('Connections updated','Bağlantılar güncellendi'),()=>{
        const current=JSON.parse(localStorage.getItem(Words.deckKey));
        if(!Array.isArray(current)) return false;
        const changed=[id,other];
        const take=(rows,key)=>rows.find(c=>c.id===key);
        if(changed.some(key=>JSON.stringify(take(current,key))!==JSON.stringify(take(after,key)))) return false;
        const restored=current.map(c=>changed.includes(c.id)?{...take(before,c.id),updated:Math.max(Date.now(),c.updated+1)}:c);
        if(!save(Words.deckKey,restored)) return false;
        if($('gx-universe')) galaxy(false,selected);
        return true;
      });
      $('gx-detail').querySelector('h3').focus({preventScroll:true});
      $('gx-status').textContent = connect ? text('Link saved.','Bağlantı kaydedildi.') : text('Link removed.','Bağlantı kaldırıldı.');
    } catch (e) {
      status.textContent = e.message === 'stale' ?
        text('One of these ideas changed. Reopen Galaxy to see the latest version.','Fikirlerden biri değişti. Güncel hâli için Galaksi’yi yeniden aç.') :
        e.message === 'limit' ? text('Unlink a question first. You can add 12 links from each concept.',
        'Önce bir bağlantıyı kaldır. Her kavramdan 12 bağlantı kurabilirsin.') :
        text('Could not save. Reopen the galaxy and check browser storage.', 'Kaydedilemedi. Galaksiyi yeniden aç ve depolama alanını kontrol et.');
    }
  }
}

if (typeof window !== 'undefined') window.addEventListener('concept-saved', event => {
  if ($('gx-new')) galaxy(false,event.detail?.id);
});
if (typeof module !== 'undefined') module.exports = GalaxyModel;
