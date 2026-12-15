'use strict';

// All offsets refer to the original article, including after a resume. Use
// text nodes throughout so punctuation, newlines and selections stay aligned.
const Annotations = (() => {
  function resume(item) {
    const pos = item?.position;
    if (item?.finished || !(pos > 0) || !/[\p{L}\p{N}]/u.test(item.body.slice(pos))) return 0;
    return wordStart(item.body,pos);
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
  return {runs,resume,wordStart};
})();
if (typeof module !== 'undefined') module.exports = Annotations;

function trackArticle(area, item, start, activeOffset) {
  const source = item.body;
  const controller = new AbortController();
  const options = {signal:controller.signal};
  const classicMode = !activeOffset;
  let selectedRange, pinned;
  const status = $('reader-status');
  const message = value => { status.textContent = value; };
  function commit(fields) {
    const list = savedTexts();
    const current = list.find(x=>x.id === item.id);
    if (!current || current.updated !== item.updated || current.body !== source) {
      message(text('This article changed. Reopen it in Library.', 'Makale değişti. Kitaplıktan yeniden aç.'));
      return false;
    }
    const result = ArticleShelf.update(list, current, fields, Date.now());
    if (!result || !save(libraryKey,result)) return false;
    item = result.find(a=>a.id===item.id);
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

  function currentPosition() {
    if (activeOffset) return start + activeOffset();
    if (pinned !== undefined) return pinned;
    const box=area.getBoundingClientRect();
    if(box.top<0){
      const at=passageGeometry(area,source.slice(start)).locate(box.left+parseFloat(getComputedStyle(area).paddingLeft)+4,95);
      if(at!==null) return start+at;
    }
    let low = 0, high = area.children.length-1;
    while (low < high) {
      const mid = (low+high) >> 1;
      if (area.children[mid].getBoundingClientRect().bottom < 95) low = mid+1;
      else high = mid;
    }
    return Number(area.children[low]?.dataset.at ?? start);
  }

  let pendingPosition;
  function remember(explicit=false) {
    if (area.closest('[hidden]') && pendingPosition === undefined) return true;
    const at = area.closest('[hidden]') ? pendingPosition : Annotations.wordStart(source,currentPosition());
    pendingPosition = undefined;
    if (!explicit && (item.position || 0) === at) return true;
    if (!commit({position:at,finished:false})) {
      pendingPosition = at;
      return false;
    }
    if (explicit) message(text('Bookmark saved','Yer işareti kaydedildi'));
    return true;
  }
  if (classicMode) {
    paint();
    document.addEventListener('selectionchange',()=>{
      const range = selection();
      if (range) {
        selectedRange = range;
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
      message(text('Saved in Library','Kitaplığa kaydedildi'));
    };
    $('idea-from-text').onclick = () => {
      const range = selection() || selectedRange;
      if (!range) return message(text('Select text or tap a section first.','Önce metin seç veya bölüme dokun.'));
      area.dispatchEvent(new CustomEvent('idea-request',{detail:source.slice(range.start,range.end)}));
    };
  }
  $('bookmark').onclick = () => {
    const range = classicMode && (selection() || selectedRange);
    pinned = range ? range.start : undefined;
    remember(true);
  };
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
