'use strict';

// All offsets refer to the original article, including after a resume. Use
// text nodes throughout so punctuation, newlines and selections stay aligned.
const Annotations = (() => {
  function resume(item, jumpTo) {
    if (!item || (!Number.isInteger(jumpTo) && item.finished)) return 0;
    const pos = Number.isInteger(jumpTo) ? jumpTo : item.position;
    if (!Number.isInteger(pos) || pos <= 0 || pos >= item.body.length) return 0;
    const at = wordStart(item.body,pos);
    return /[\p{L}\p{N}]/u.test(item.body.slice(at)) ? at : 0;
  }

  function bookmarkLabel(body,position) {
    const excerpt = body.slice(position,position+100).trim().split(/\s+/u,7).join(' ');
    return excerpt.length <= 90 ? excerpt : excerpt.slice(0,89).replace(/[\uD800-\uDBFF]$/u,'')+'…';
  }

  function wordStart(body,offset) {
    // Paced groups include their leading separator.
    if (/\s/u.test(body[offset])) {
      while (offset < body.length && /\s/u.test(body[offset])) offset++;
      return offset < body.length ? offset : 0;
    }
    while (offset > 0 && !/\s/u.test(body[offset-1])) offset--;
    return offset;
  }

  function runs(body, start, highlights) {
    const changes = new Map([[start,0],[body.length,0]]);
    const change = (at, value) => changes.set(at, (changes.get(at)||0)+value);
    for (const h of highlights) {
      if (h.end <= start || h.end > body.length || h.start >= h.end) continue;
      change(Math.max(start,h.start),1);
      change(h.end,-1);
    }
    // Short sections let us bookmark a useful location even when one
    // paragraph fills several screens. Boundaries never split a word.
    let prev = start;
    for (const m of body.matchAll(/\s+/gu)) {
      const pos = m.index+m[0].length;
      if (pos > start && (m[0].includes('\n') || pos-prev >= 160)) {
        change(pos,0);
        prev = pos;
      }
    }
    const points = Array.from(changes.keys()).sort((a,b)=>a-b);
    let layers = 0;
    return points.slice(0,-1).map((at,i)=>{
      layers += changes.get(at);
      return {at, text:body.slice(at,points[i+1]), marked:layers>0};
    });
  }
  return {runs,resume,wordStart,bookmarkLabel};
})();
if (typeof module !== 'undefined') module.exports = Annotations;

function trackArticle(area, item, start, activeOffset, openDialog, jump) {
  const source = item.body;
  const controller = new AbortController();
  const options = {signal:controller.signal};
  const classicMode = !activeOffset;
  let selectedRange, selectedY, tapped, pinned, pinnedY, saveTimer;
  const status = $('reader-status');
  const message = value => { status.textContent = value; };
  function commit(fields) {
    const list = savedTexts();
    const current = list.find(x=>x.id === item.id);
    if (!current || current.updated !== item.updated || current.body !== source ||
        JSON.stringify(current)!==JSON.stringify(item)) {
      message(text('This article changed. Reopen it in Library.', 'Makale değişti. Kitaplıktan yeniden aç.'));
      return false;
    }
    const result = ArticleShelf.update(list, current, fields, Date.now());
    if (!result || !save(libraryKey,result)) return false;
    item = result.find(a=>a.id===item.id);
    refreshPlaces();
    return true;
  }
  function paint() {
    const nodes = Annotations.runs(source,start,item.highlights || []).map(run=>{
      const span = document.createElement(run.marked ? 'mark' : 'span');
      span.dataset.at = run.at;
      span.textContent = run.text;
      return span;
    });
    area.replaceChildren(...nodes);
  }
  function selection() {
    const sel = window.getSelection();
    if (!sel?.rangeCount || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    if (!area.contains(range.startContainer) || !area.contains(range.endContainer)) return null;
    const part = range.toString();
    if (!part.trim()) return null;
    const prefix = document.createRange();
    prefix.selectNodeContents(area);
    prefix.setEnd(range.startContainer,range.startOffset);
    const offset = start + prefix.toString().length;
    return {start:offset+part.length-part.trimStart().length,end:offset+part.trimEnd().length};
  }

  const places = $('reader-places');
  function refreshPlaces() {
    const count = (item.bookmarks?.length || 0)+(item.highlights?.length || 0);
    places.hidden = !count;
    places.textContent = text('Saved','Kayıtlar')+' · '+count;
    places.setAttribute('aria-label',text('Bookmarks and highlights','Yer işaretleri ve vurgular')+' · '+count);
  }
  refreshPlaces();

  // Use the actual sticky toolbar height (including wrapped Turkish text)
  // and the first visible line. Avoid saving a pixel position tied to this
  // particular phone, typeface or margin width.
  function currentPosition() {
    if (activeOffset) return start+activeOffset();
    if (pinned !== undefined && Math.abs(scrollY-pinnedY)<12) return pinned;
    const top = Math.max(0,places.parentElement.getBoundingClientRect().bottom,
      document.body.classList.contains('focus-reader') ?
        panel.querySelector('.reader-heading').getBoundingClientRect().bottom : 0);
    const box = area.getBoundingClientRect();
    if (box.top >= top || box.height === 0) return start;
    const line = parseFloat(getComputedStyle(area).lineHeight);
    const y = Math.min(box.bottom-1,top+line*.45);
    // Runs form contiguous, non-overlapping spans even for overlapping
    // highlights. Find the first visible run, then the first visible letter.
    let low = 0, high = area.children.length-1;
    while (low < high) {
      const mid = (low+high) >> 1;
      if (area.children[mid].getBoundingClientRect().bottom <= y) low = mid+1;
      else high = mid;
    }
    const span = area.children[low], node = span?.firstChild;
    if (!node?.length) return start;
    const range = document.createRange();
    low=0; high=node.length-1;
    while (low < high) {
      const mid=(low+high)>>1;
      range.setStart(node,mid);
      range.setEnd(node,mid+1);
      if (range.getBoundingClientRect().bottom <= y) low=mid+1;
      else high=mid;
    }
    return Number(span.dataset.at)+low;
  }

  function progress(at) {
    return {position:at,finished:false};
  }
  let pendingPosition;
  function remember() {
    const hidden = !!area.closest('[hidden]');
    if (hidden && pendingPosition === undefined) return true;
    const at = hidden ? pendingPosition : Annotations.wordStart(source,currentPosition());
    pendingPosition = undefined;
    if ((item.position || 0) === at) return true;
    if (!commit(progress(at))) {
      pendingPosition = at;
      return false;
    }
    return true;
  }
  // Bound synchronous localStorage writes. The final save on pause, exit
  // or pagehide is never throttled, even in Pulse mode.
  function checkpoint() {
    if (pendingPosition===undefined && area.isConnected && !modal.open &&
        !document.hidden && !area.closest('[hidden]')) remember();
  }
  if (classicMode) {
    window.addEventListener('scroll',()=>{
      if (modal.open || area.closest('[hidden]')) return;
      if (Math.abs(scrollY-pinnedY)>=12) pinned=undefined;
      clearTimeout(saveTimer);
      saveTimer=setTimeout(checkpoint,850);
    },{...options,passive:true});
  } else {
    saveTimer=setInterval(checkpoint,12000);
  }
  controller.signal.addEventListener('abort',()=>clearTimeout(saveTimer),{once:true});
  if (classicMode) {
    paint();
    document.addEventListener('selectionchange',()=>{
      const range = selection();
      if (range) {
        selectedRange = range;
        selectedY = scrollY;
        tapped = undefined;
        message(text('Text selected','Metin seçildi'));
      }
    },options);
    area.addEventListener('click',e=>{
      if (selection()) return;
      const span = e.target.closest('[data-at]');
      if (!span) return;
      // Tapping a passage also gives touch readers a selection without dragging handles.
      const at = Number(span.dataset.at);
      if (span.textContent.trim()) {
        selectedRange = {start:at,end:at+span.textContent.length};
        selectedY = scrollY;
        const point = passageGeometry(area,source.slice(start)).locate(e.clientX,e.clientY);
        tapped = point === null ? at : start+point;
        area.querySelector('.picked')?.classList.remove('picked');
        span.classList.add('picked');
        message(text('Section selected','Bölüm seçildi'));
      }
    },options);
    $('mark-text').onclick = () => {
      const range = selection() || selectedRange;
      if (!range) return message(text('Select text or tap a section first.','Önce metin seç veya bölüme dokun.'));
      const highlights = item.highlights || [];
      if (highlights.some(h=>h.start===range.start && h.end===range.end)) {
        return message(text('Already highlighted','Zaten vurgulandı'));
      }
      if (!commit({highlights:[...highlights,{id:crypto.randomUUID(),...range}]})) return;
      window.getSelection()?.removeAllRanges();
      paint();
      selectedRange = range;
      message(text('Highlighted · Add a note in Saved','Vurgulandı · Kayıtlar’dan not ekle'));
    };
    $('idea-from-text').onclick = () => {
      const range = selection() || selectedRange;
      if (!range) return message(text('Select text or tap a section first.','Önce metin seç veya bölüme dokun.'));
      area.dispatchEvent(new CustomEvent('idea-request',{detail:source.slice(range.start,range.end)}));
    };
  }
  $('bookmark').onclick = () => {
    const chosen = classicMode && selection();
    const selected = chosen || (classicMode && Math.abs(scrollY-selectedY)<12 && selectedRange);
    const at = Annotations.wordStart(source, selected ? (chosen?.start ?? tapped ?? selected.start) : currentPosition());
    const existing = item.bookmarks || [];
    const found = existing.some(b=>b.position===at);
    if (!found && existing.length>=100) {
      return message(text('100 bookmarks. Remove one in Saved first.', '100 yer işareti var. Önce Kayıtlar’dan birini sil.'));
    }
    const next = found ? existing : [...existing,{
      id:crypto.randomUUID(),position:at,label:Annotations.bookmarkLabel(source,at),updated:Date.now()
    }];
    if (!commit(found ? progress(at) : {...progress(at),bookmarks:next})) return;
    pinned = at;
    pinnedY = scrollY;
    message(text('Bookmarked · Rename in Saved','İşaretlendi · Kayıtlar’dan adlandır'));
  };

  places.onclick = () => openDialog(()=>{
    modal.onclose = null;
    modal.innerHTML = '<div id="saved-places"><div class="places-head"><h2 id="places-title"></h2><button type="button"></button></div><p role="status"></p><div class="places-list"></div></div>';
    const sheet = $('saved-places');
    $('places-title').textContent = text('Saved places','Kaydedilen yerler');
    const close = modal.querySelector('.places-head button');
    close.textContent = text('Close','Kapat');
    close.onclick = ()=>modal.close();
    const list = modal.querySelector('.places-list');
    const report = modal.querySelector('#saved-places [role=status]');
    const failure = ()=>{ report.textContent = text('Changes could not be saved. Check your library.', 'Değişiklikler kaydedilemedi. Kitaplığını kontrol et.'); };
    const button = (label, fn)=>{
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.onclick = fn;
      return b;
    };
    const rows = [
      ...(item.bookmarks||[]).map(data=>({data,at:data.position,bookmark:true})),
      ...(item.highlights||[]).map(data=>({data,at:data.start,bookmark:false}))
    ].sort((a,b)=>a.at-b.at);
    for (const {data,at,bookmark} of rows) {
      const row = document.createElement('section');
      const key = bookmark ? 'bookmarks' : 'highlights';
      const label = bookmark ? text('Bookmark name','Yer işareti adı') : text('Highlight note','Vurgu notu');
      const kind = bookmark ? text('Bookmark','Yer işareti') : text('Highlight','Vurgu');
      const header=document.createElement('small');
      header.textContent = kind+' · '+Math.floor(100*at/source.length)+'%';
      const target = Annotations.wordStart(source,at);
      const quote = source.slice(at,Math.min(data.end??source.length,at+140));
      const go = button(bookmark ? data.label : quote,()=>{
        if (!commit(progress(target))) return failure();
        modal.close();
        jump(target);
      });
      go.dir='auto';
      go.className='place-jump';
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = bookmark ? text('Rename or remove','Adını değiştir veya sil') :
        data.note ? text('Edit note or remove','Notu düzenle veya sil') : text('Add note or remove','Not ekle veya sil');
      const edit = document.createElement('form');
      const field = document.createElement('label');
      field.className = 'field';
      field.textContent = label;
      const value = document.createElement(bookmark?'input':'textarea');
      value.maxLength = bookmark ? 90 : 500;
      value.required = bookmark;
      value.value = bookmark ? data.label : data.note || '';
      value.dir='auto';
      field.append(value);
      const actions = document.createElement('div');
      actions.className = 'actions';
      const apply = document.createElement('button');
      apply.className = 'primary';
      apply.textContent = text('Save','Kaydet');
      const remove = button(text('Remove','Sil'),()=>{
        if (!confirm(bookmark ? text('Remove this bookmark?','Yer işareti silinsin mi?') :
          text('Remove this highlight and note?','Bu vurgu ve notu silinsin mi?'))) return;
        if (!commit({[key]:item[key].filter(record=>record.id!==data.id)})) return failure();
        if (classicMode && !bookmark) paint();
        row.remove();
        if (!list.children.length) modal.close();
        else close.focus();
        message(text('Removed','Silindi'));
        report.textContent = text('Removed','Silindi');
      });
      actions.append(apply,remove);
      edit.append(field,actions);
      edit.onsubmit=event=>{
        event.preventDefault();
        const input = value.value.trim();
        if (bookmark && !input) {
          report.textContent = text('Enter a name.','Bir ad gir.');
          value.focus();
          return;
        }
        const change = bookmark ? {label:input,updated:Math.max(Date.now(),data.updated+1)} : {note:input};
        if (!commit({[key]:item[key].map(record=>record.id===data.id ? {...record,...change}:record)})) return failure();
        message(text('Changes saved','Değişiklikler kaydedildi'));
        modal.close();
      };
      row.append(header,go);
      if (!bookmark && data.note) {
        const note = document.createElement('p');
        note.dir='auto';
        note.textContent = data.note;
        row.append(note);
      }
      details.append(summary,edit);
      row.append(details);
      list.append(row);
    }
    modal.setAttribute('aria-labelledby','places-title');
    modal.addEventListener('close',()=>{
      if (!sheet.isConnected || modal.open) return;
      modal.removeAttribute('aria-labelledby');
      sheet.remove();
    },{once:true});
    modal.showModal();
    modal.scrollTop=0;
    close.focus({preventScroll:true});
  });
  window.addEventListener('pagehide',()=>remember(),options);
  return {
    remember,
    finish:(completed,restarting)=>{
      if (!restarting) {
        const saved = completed ? commit({finished:true,position:0}) : remember();
        if (!saved && !confirm(text('Leave without saving your position?', 'Konumunu kaydetmeden çıkılsın mı?'))) return false;
      }
      controller.abort();
      return true;
    },
    restart:()=>commit({position:0,finished:false})
  };
}

// Render names as plain text. Following a bookmark starts reading at its
// original word offset without exposing article titles or text in a URL.
function articleMarks(item) {
  if (!item.bookmarks?.length) return null;
  const details = document.createElement('details');
  details.className = 'shelf-bookmarks';
  const summary = document.createElement('summary');
  summary.textContent = text('Bookmarks','Yer işaretleri')+' · '+item.bookmarks.length;
  details.append(summary);
  details.ontoggle=()=>{
    if (!details.open || details.childElementCount>1) return;
    for (const place of [...item.bookmarks].sort((a,b)=>a.position-b.position)) {
      const button = document.createElement('button');
      button.type='button';
      button.className='place-jump';
      button.dir='auto';
      button.textContent = place.label;
      button.onclick = ()=>openArticle(item,place.position);
      details.append(shelfGalaxyPart(button,{kind:'bookmark',id:item.id,part:place.id},place.label));
    }
  };
  return details;
}
