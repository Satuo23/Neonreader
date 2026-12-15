'use strict';

const GalaxyModel = (() => {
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

  function setConnection(cards, id, other, connect, now) {
    const a = cards.find(c => c?.kind === 'concept' && c.id === id);
    const b = cards.find(c => c?.kind === 'concept' && c.id === other);
    if (!a || !b || a === b || a.language !== b.language) throw Error('stale');
    const has = (from,to) => from.links?.includes(to.id);
    if (connect && (has(a,b) || has(b,a))) return cards;
    if (connect && a.links?.length >= 12) throw Error('limit');
    return cards.map(c => {
      if (c !== a && c !== b) return c;
      const target = c === a ? b : a;
      if (connect ? c !== a : !has(c,target)) return c;
      const links = connect ? [...(c.links || []),other] : c.links.filter(link => link !== target.id);
      return {...c, links, updated:Math.max(now,c.updated+1)};
    });
  }
  return {graph, stars, setConnection};
})();

function galaxy(focus, selectedId) {
  const {concepts, byId, peers, connections} = GalaxyModel.graph(deck(),language);
  const now = Date.now();
  const dueNow = c => c.due <= now;
  const dueLabel = text('Due now','Tekrar zamanı');
  const scheduled = text('Scheduled','Planlandı');
  const add = text('+ New concept','+ Yeni kavram');
  const title = text('Knowledge galaxy','Bilgi galaksisi');
  if (!concepts.length) {
    screen(title,`<div class="gx-sky gx-empty">
      <div class="gx-glyph" aria-hidden="true">✧</div>
      <h3>${text('Start with one question','Bir soruyla başla')}</h3>
      <p>${text('Save a concept in English to light up your first star. Link it to another idea as you read.',
        'İlk yıldızın için Türkçe bir kavram kaydet. Okudukça diğer fikirlerle bağlantı kur.')}</p>
      <div class="actions"><button id="gx-new" class="primary">${add}</button>
      <button id="gx-library">${text('Open library','Kitaplığı aç')}</button></div>
    </div>`,focus);
    $('gx-library').onclick = () => navigate('library');
    $('gx-new').onclick = () => newConcept({});
    return;
  }
  screen(title,`<div class="between">
    <small>${concepts.length} ${text(concepts.length === 1 ? 'concept' : 'concepts','kavram')} · ${concepts.filter(dueNow).length} ${text('due','tekrar')} · ${connections} ${text(connections === 1 ? 'link' : 'links','bağlantı')}</small>
    <button id="gx-new">${add}</button></div>
    <button id="gx-universe">${glyph('galaxy',20)} ${text('Explore all stars','Tüm yıldızları keşfet')}</button>
    <div class="controls gx-filters">
      ${field('gx-filter',text('Show','Göster'),[['all',text('All','Tümü')],
        ['due',dueLabel],['solo',text('Unconnected','Bağlantısız')]],'all')}
      <label class="field">${text('Explore a question','Bir soru seç')}<select id="gx-pick"></select></label>
    </div>
    <p id="gx-status" role="status"></p>
    <div id="gx-layout">
      <div><div id="gx-map" class="gx-sky" role="group" aria-label="${title}"></div>
        <div class="gx-key"><span>✦ ${dueLabel}</span><span>● ${scheduled}</span></div>
        <p class="hint">${text('Choose any star to explore its question. Lines show the links you made.',
          'Sorusunu görmek için bir yıldız seç. Çizgiler kurduğun bağlantıları gösterir.')}</p>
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
  $('gx-new').onclick = () => newConcept({});

  function populate(id) {
    const matches = concepts.filter(c => filter.value === 'due' ? dueNow(c) :
      filter.value === 'solo' ? !peers.get(c.id).size : true);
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
      if (star) show(byId.get(star.value),true);
    };
    show(matches.find(c => c.id === id) || matches[0]);
  }
  filter.onchange = () => populate(pick.value);
  populate(selectedId);
  $('gx-universe').onclick=()=>fullUniverse(concepts,peers,id=>{
    filter.value='all';populate(id);detail.querySelector('h3').focus();
  });

  function draw(matches,active) {
    const points = GalaxyModel.stars(matches,active,peers);
    const lines = [];
    points.forEach(({card,x,y},i) => {
      for (const p of points.slice(i+1)) {
        if (!peers.get(card.id).has(p.card.id)) continue;
        // A line between opposing outer stars would falsely cross the active star.
        const opposite = i && x + p.x === 100 && y + p.y === 100;
        const segment = opposite ? `Q ${50 - (p.y-y)*.62} ${50 + (p.x-x)*.62}` : 'L';
        lines.push(`<path d="M ${x} ${y} ${segment} ${p.x} ${p.y}" class="${i === 0 ? 'gx-direct' : ''}"/>`);
      }
    });
    sky.innerHTML = `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>`;
    for (const {card,x,y} of points) {
      const button = document.createElement('button');
      button.className = dueNow(card) ? 'gx-due' : '';
      button.value = card.id;
      button.style.left = x+'%';
      button.style.top = y+'%';
      button.setAttribute('aria-pressed',String(card === active));
      button.title = card.term;
      button.setAttribute('aria-label',card.term+' · '+(dueNow(card) ? dueLabel : scheduled));
      const label = document.createElement('span');
      label.textContent = card.source ? card.depth+' · '+card.source : card.term;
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
      <h4>${text('Connected questions','Bağlantılı sorular')} · ${related.size}</h4>
      <div id="gx-related"></div>
      ${choices.length ? `<form id="gx-connect">
        ${field('gx-other',text('Connect to','Bağlantı kur'),choices.map(c => [c.id,c.term]),choices[0].id)}
        <button>${text('Link','Bağla')}</button></form>` : ''}
      <button id="gx-build" class="link">${text('+ Add a linked idea','+ Bağlantılı fikir ekle')}</button>`;
    universeSuggestions(detail,card,concepts,related,change);
    $('gx-build').onclick = () => newConcept({source:card.source,sourceURL:card.sourceURL,
      articleId:card.articleId,context:card.context,linkedId:card.id,depth:Math.min(5,card.depth+1)});
    if (source) $('gx-open').onclick = () => openArticle(source);
    for (const id of related) {
      const row = document.createElement('div');
      const go = document.createElement('button');
      go.className = 'link';
      go.textContent = byId.get(id).term;
      go.onclick = () => {
        filter.value = 'all';
        populate(id);
        detail.querySelector('h3').focus();
      };
      const remove = document.createElement('button');
      remove.textContent = text('Unlink','Ayır');
      remove.setAttribute('aria-label',remove.textContent+' · '+go.textContent);
      remove.onclick = () => change(card.id,id,false);
      row.append(go,remove);
      $('gx-related').append(row);
    }
    if (choices.length) $('gx-connect').onsubmit = event => {
      event.preventDefault();
      change(card.id,$('gx-other').value,true);
    };
  }

  async function change(id,other,connect) {
    try {
      let before,after;
      const commit = () => {
        const cards = JSON.parse(localStorage.getItem(Words.deckKey));
        const next = GalaxyModel.setConnection(cards,id,other,connect,Date.now());
        before=cards;after=next;
        localStorage.setItem(Words.deckKey,JSON.stringify(next));
      };
      if (navigator.locks) await navigator.locks.request(Words.deckKey,commit);
      else commit();
      if (!detail.isConnected) return;
      galaxy(false,id);
      Studio.undo(text('Connections updated','Bağlantılar güncellendi'),()=>{
        const current=JSON.parse(localStorage.getItem(Words.deckKey));
        if(!Array.isArray(current)) return false;
        const changed=[id,other];
        const take=(rows,key)=>rows.find(c=>c.id===key);
        if(changed.some(key=>JSON.stringify(take(current,key))!==JSON.stringify(take(after,key)))) return false;
        const restored=current.map(c=>changed.includes(c.id)?{...take(before,c.id),updated:Math.max(Date.now(),c.updated+1)}:c);
        if(!save(Words.deckKey,restored)) return false;
        if($('gx-universe')) galaxy(false,id);
        return true;
      });
      $('gx-detail').querySelector('h3').focus({preventScroll:true});
      $('gx-status').textContent = connect ? text('Link saved.','Bağlantı kaydedildi.') : text('Link removed.','Bağlantı kaldırıldı.');
    } catch (e) {
      status.textContent = e.message === 'limit' ? text('Unlink a question first. You can add 12 links from each concept.',
        'Önce bir bağlantıyı kaldır. Her kavramdan 12 bağlantı kurabilirsin.') :
        text('Could not save. Reopen the galaxy and check browser storage.', 'Kaydedilemedi. Galaksiyi yeniden aç ve depolama alanını kontrol et.');
    }
  }
}

if (typeof window !== 'undefined') window.addEventListener('concept-saved', event => {
  if ($('gx-new')) galaxy(false,event.detail?.id);
});
if (typeof module !== 'undefined') module.exports = GalaxyModel;
