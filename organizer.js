'use strict';

// Keep the original per-language keys usable by the reader and the new
// timestamped records usable by the backup and account merge code.
function saveOrganization(key,value) {
  if (LearningBackup.saveOrganizer(localStorage,key,value)) return true;
  alert(text('Could not save. Check browser storage and try again.',
             'Kaydedilemedi. Tarayıcı depolama alanını kontrol edip tekrar dene.'));
  return false;
}

const ReadingQueue = (() => {
  function node(tag,label) {
    const el = document.createElement(tag);
    if (label !== undefined) el.textContent = label;
    return el;
  }
  const key = () => 'nr-queue-'+language;
  function current() {
    const data = Studio.object(key());
    if (typeof data.name !== 'string' || !Array.isArray(data.items) ||
        !Number.isInteger(data.goal) || data.goal<1 || data.goal>20) return null;
    return data;
  }
  function articles() {
    return new Map(savedTexts().filter(a=>a.language===language && count(a.body)).map(a=>[a.id,a]));
  }
  function next() {
    const plan = current();
    if (!plan) return;
    const byId = articles();
    return plan.items.map(id=>byId.get(id)).find(a=>a && !a.finished);
  }
  function open(seed=null,folder='') {
    const original = current(), storageKey = key();
    const byId = articles();
    const folderKey = 'nr-collections-'+language;
    const grouped = Studio.object(folderKey);
    const groups = [...new Set([...byId.keys()].map(id=>grouped[id]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,language));
    const choices = [...byId.values()].sort((a,b)=>a.title.localeCompare(b.title,language));
    const ids = [...new Set(original?.items || [])].filter(id=>byId.has(id));
    const title = text('Reading queue','Okuma sırası');
    const missing = (original?.items.length||0)-ids.length;
    const name = original?.name || folder || text('My reading list','Okuma listem');
    Studio.sheet(title,`<div class="queue">
      <p class="hint">${text('Today suggests your next article in this order.',
        'Bugün, sonraki makaleyi bu sıraya göre önerir.')}</p>
      ${missing?`<p>${text('Unavailable articles will leave this list when you save.','Kaydederken kullanılamayan makaleler listeden çıkarılır.')} (${missing})</p>`:''}
      <form id="queue-form">
        <div class="queue-fields">
          <label class="field">${text('List name','Liste adı')}<input id="queue-name" required maxlength="48" value="${esc(name)}"></label>
          <label class="field">${text('Goal in articles','Makale hedefi')}<input id="queue-goal" required type="number" inputmode="numeric" min="1" max="20" value="${original?.goal||3}"></label>
        </div>
        <div id="queue-meter"><span></span><progress></progress></div>
        <details id="queue-picker" ${!ids.length || folder?'open':''}>
          <summary>${glyph('plus',16)} ${groups.length ? text('Add articles or a collection','Makale veya koleksiyon ekle') : text('Add articles','Makale ekle')}</summary>
          <p class="hint">${text('Save the full text to include an article here.','Makale eklemek için önce tam metni kaydet.')}</p>
        ${groups.length ? `<div class="queue-picker"><label class="field">${text('Collection','Koleksiyon')}
          <select id="queue-folder">${options([['',text('All collections','Tüm koleksiyonlar')],...groups.map(n=>[n,n])],folder)}</select></label>
          <button type="button" id="queue-batch">${text('Add collection','Koleksiyonu ekle')}</button></div>` : ''}
        <div class="queue-picker"><label class="field">${text('Article','Makale')}<select id="queue-source"></select></label>
          <button type="button" id="queue-add">${text('Add','Ekle')}</button></div>
        </details>
        <div id="queue-status" role="status"></div>
        <ol id="queue-list"></ol>
        <div class="queue-footer">
          <button class="primary" id="queue-save">${text('Save list','Listeyi kaydet')}</button>
          <button type="submit" id="queue-start">${text('Save & read','Kaydet ve oku')} →</button>
        </div>
        ${original?`<button type="button" class="link" id="queue-clear">${text('Clear list','Listeyi temizle')}</button>`:''}
      </form></div>`);
    const source = $('queue-source'), select = $('queue-folder'), batch = $('queue-batch');
    const goal = $('queue-goal'), input = $('queue-name'), list = $('queue-list');
    const state = $('queue-status'), addButton = $('queue-add');
    function updateMeter() {
      const done = ids.filter(id=>byId.get(id).finished).length;
      const target = Math.max(1,Math.min(20,Number(goal.value)||1));
      const value = text('Finished','Biten')+' · '+done+' / '+target;
      const bar = $('queue-meter').querySelector('progress');
      bar.max=target;bar.value=done;bar.setAttribute('aria-label',value);
      $('queue-meter').querySelector('span').textContent = value + (done>=target?text(' · Goal reached',' · Hedefe ulaştın'):'');
      $('queue-start').disabled = done===ids.length;
    }
    function refresh() {
      const assigned = new Set(ids);
      const available = choices.filter(a=>!assigned.has(a.id) && (!select?.value || grouped[a.id]===select.value));
      source.innerHTML=options(available.length ? available.map(a=>[a.id,a.title]) :
        [['',byId.size?text('All added','Tümü eklendi'):text('Save an article first','Önce bir makale kaydet')]],'');
      source.disabled=addButton.disabled=!available.length || ids.length>=500;
      if (batch) batch.disabled=!select.value || addButton.disabled;
      $('queue-save').disabled=!ids.length;
      state.textContent = ids.length===500 ? text('List full · 500 articles','Liste dolu · 500 makale') :
        ids.length ? text('Reading order','Okuma sırası')+' · '+ids.length : text('Add an article to begin.','Başlamak için bir makale ekle.');
      list.replaceChildren();
      ids.forEach((id,i)=>{
        const item=byId.get(id);
        const li=node('li');
        const label=node('span',(i+1)+'. '+item.title);
        if (item.finished) label.append(node('small',text('Finished','Bitti')));
        li.append(label);
        for (const [move,symbol,action] of [[-1,'↑',text('Move up','Yukarı taşı')],[1,'↓',text('Move down','Aşağı taşı')],[0,'×',text('Remove','Kaldır')]]) {
          const button=node('button',symbol);
          button.type='button';button.setAttribute('aria-label',action+' · '+item.title);
          button.disabled=i+move<0 || i+move>=ids.length;
          button.onclick=()=>{
            ids.splice(i,1);
            if (!ids.length && !move) $('queue-picker').open=true;
            if(move) ids.splice(i+move,0,id);
            refresh();
            const row=list.children[Math.min(i+move,ids.length-1)];
            const same=row?.querySelectorAll('button')[move===-1?0:move===1?1:2];
            (same&&!same.disabled?same:row?.querySelector('button:enabled')||source).focus();
          };
          li.append(button);
        }
        list.append(li);
      });
      updateMeter();
    }
    function add(values) {
      const additions=values.filter(id=>byId.has(id)&&!ids.includes(id));
      if (ids.length+additions.length>500) {
        state.textContent=text('This would exceed the 500 article limit.','500 makalelik sınır aşılır.');
        return;
      }
      ids.push(...additions);
      if (additions.length) $('queue-picker').open=false;
      refresh();
    }
    if (select) {
      select.onchange=refresh;
      batch.onclick=()=>add([...source.options].map(o=>o.value));
    }
    addButton.onclick=()=>add([source.value]);
    goal.oninput=updateMeter;
    input.oninput=()=>input.setCustomValidity('');
    function commit(value) {
      const fresh=articles();
      if (key()!==storageKey || JSON.stringify(current())!==JSON.stringify(original) ||
          value?.items.some(id=>!fresh.has(id))) {
        state.textContent=text('Your list or library changed. Reopen the queue to review it.',
          'Listen veya kitaplığın değişti. Kontrol etmek için okuma sırasını yeniden aç.');
        state.scrollIntoView({block:'center'});
        return false;
      }
      if (!saveOrganization(storageKey,value)) return false;
      modal.close();
      return true;
    }
    $('queue-form').onsubmit=e=>{
      e.preventDefault();
      if (!ids.length) return;
      if (!input.value.trim()) {
        input.setCustomValidity(text('Enter a list name.','Bir liste adı gir.'));input.reportValidity();return;
      }
      if (commit({name:input.value.trim(),goal:Number(goal.value),items:ids}) && e.submitter?.id==='queue-start') {
        const item=next();
        if (item) openArticle(item);
      }
    };
    if ($('queue-clear')) $('queue-clear').onclick=()=>{
      if (confirm(text('Clear this list and keep all articles?','Liste temizlensin mi? Makalelerin korunacak.'))) commit(null);
    };
    refresh();
    if (seed) add([seed.id]);
  }
  return {open,next};
})();
