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

  function sentences(body, lang) {
    // Offsets are half-open UTF-16 ranges in the unmodified source. Keep all
    // punctuation inside a range, with whitespace between ranges left in body.
    if (typeof body !== 'string' || !body.trim()) return [];
    const locale = /^tr(?:-|$)/i.test(lang) ? 'tr' : 'en';
    const tr = locale === 'tr';
    let segmenter;
    try { segmenter = new Intl.Segmenter(locale,{granularity:'sentence'}); } catch {}
    const rows = [];
    const abbrev = /(?:^|\s)(?:mr|mrs|ms|dr|prof|sr|jr|st|vs|no|e\.g|i\.e|sn|doç|av|örn|bkz|yard|uzm|vb|vd|yrd|öğr|gör|müh|mah|cad|sok|ph\.d|fig)\.$/iu;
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
          rows.push({start,end:start+text.length});
        }
        cursor = boundary;
      }
      function candidate(end) {
        // Segmenter includes following spaces. A run of spaces is visited once.
        while (end > cursor && /\s/u.test(source[end-1])) end--;
        // Keep URL query strings and domains intact when ICU suggests a
        // break after an ASCII question mark or period within one token.
        if (end<source.length && /[.?]/.test(source[end-1]) && !/\s/u.test(source[end])) return;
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
    }
    return rows;
  }

  // Offsets in a separator (including a caret immediately after the full
  // stop) refer to the preceding sentence. Leading space uses the first.
  function rangeAt(ranges, offset) {
    if (!ranges.length || !Number.isInteger(offset) || offset<0) return null;
    let low=0, high=ranges.length;
    while (low+1<high) {
      const mid=(low+high)>>>1;
      if (ranges[mid].start<=offset) low=mid;
      else high=mid;
    }
    return ranges[low];
  }

  function runs(body, start, highlights, picked) {
    const changes = new Map([[start,0],[body.length,0]]);
    const change = (at, value) => changes.set(at, (changes.get(at)||0)+value);
    if (picked && picked.end>start && picked.end<=body.length && picked.start<picked.end) {
      change(Math.max(start,picked.start),0);
      change(picked.end,0);
    }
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
  // Use the same language-scoped, URL-masked catalogue as Rabbit Holes. A
  // note is a separate row and is never eligible for the home screen. A
  // highlight has no creation date, so never treat an article edit as one.
  function daily(source=TrailSources.build()) {
    const marks = [];
    for (const row of source.rows.values()) {
      if (row.kind!=='highlight' || row.redacted || /^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/.test(row.body)) continue;
      marks.push(row.key);
    }
    if (!marks.length) return null;
    // Stable across edits and reloads. Advance at local midnight, including
    // during daylight saving changes, without writing a daily history.
    const today = new Date();
    const day = Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())/86400000;
    const mark = source.rows.get(marks.sort()[day % marks.length]);
    return {
      title:mark.origin || text('Article','Makale'),
      excerpt:CollisionSources.trim(mark.body.replace(/\s+/gu,' ').trim(),160),
      open:revisit.bind(null,language,mark.key,mark.position,mark.body)
    };
  }

  // Preview in a read-only sheet. Jumping into a timed reader would move
  // the saved position even if the reader simply closed the preview.
  function revisit(lang,key,start,quote) {
    const rows = TrailSources.build().rows;
    const mark = rows.get(key);
    const article = mark && rows.get(CollisionSources.key({kind:'article',id:mark.ref.id}));
    const title = text('Your highlight','Vurgun');
    if (language!==lang || !article || mark.redacted || mark.position!==start || mark.body!==quote ||
        article.body.slice(start,start+quote.length)!==quote) {
      Studio.sheet(title,'<p>'+text('This highlight changed or was removed.','Bu vurgu değişti veya kaldırıldı.')+'</p>');
      return;
    }
    const body = article.body;
    const end = start+quote.length;
    let left = Math.max(0,start-140), right = Math.min(body.length,end+250);
    if (left) {
      const gap = body.slice(left,start).search(/\s/u);
      if (gap>=0) left+=gap+1;
      else if (/[\uDC00-\uDFFF]/.test(body[left])) left--;
    }
    if (right<body.length) {
      const gap = body.slice(end,right).search(/\s(?=\S*$)/u);
      if (gap>=0) right=end+gap;
      else if (/[\uDC00-\uDFFF]/.test(body[right])) right--;
    }
    Studio.sheet(title,`<strong dir="auto">${esc(article.name)}</strong>
      <p id="daily-passage" dir="auto"></p>
      <small class="meta">${text('Your reading position stays saved.','Okuma konumun korunur.')}</small>`);
    const passage = $('daily-passage');
    const selected = document.createElement('mark');
    selected.textContent = quote;
    passage.append((left?'…':'')+body.slice(left,start),selected,body.slice(end,right)+(right<body.length?'…':''));
    modal.addEventListener('close',()=>{
      if (!modal.open && passage.isConnected) modal.replaceChildren();
    },{once:true});
  }
  return {runs,resume,wordStart,bookmarkLabel,sentences,rangeAt,daily};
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
  const feedback = (ok, value=status.textContent) => {
    message(value);
    return {ok,message:value};
  };
  function commit(fields) {
    const list = savedTexts();
    const current = list.find(x=>x.id === item.id);
    if (!current || current.updated !== item.updated || current.body !== source ||
        JSON.stringify(current)!==JSON.stringify(item)) {
      message(text('This article changed. Reopen it in Library.', 'Makale değişti. Kitaplıktan yeniden aç.'));
      return false;
    }
    const result = ArticleShelf.update(list, current, fields, Date.now());
    if (!result || !save(libraryKey,result)) {
      message(text('Could not save. Check browser storage.', 'Kaydedilemedi. Tarayıcı depolama alanını kontrol et.'));
      return false;
    }
    item = result.find(a=>a.id===item.id);
    refreshPlaces();
    return true;
  }
  function clearPreview() {
    window.CSS?.highlights?.delete('classic-sentence');
    area.querySelectorAll('.picked').forEach(node=>node.classList.remove('picked'));
  }
  function paint(picked) {
    clearPreview();
    const nodes = Annotations.runs(source,start,item.highlights || [],picked).map(run=>{
      const span = document.createElement(run.marked ? 'mark' : 'span');
      span.dataset.at = run.at;
      span.textContent = run.text;
      if (picked && run.at>=picked.start && run.at<picked.end) span.classList.add('picked');
      return span;
    });
    area.replaceChildren(...nodes);
  }
  function showSentence(range) {
    // A sentence can span several marks and text runs. Use a transient range
    // so tapping does not replace text nodes during native word selection.
    if (!window.CSS?.highlights || !window.Highlight) return paint(range);
    const preview = document.createRange();
    for (const span of area.children) {
      const at = Number(span.dataset.at), node = span.firstChild;
      const from = Math.max(start,range.start);
      if (at<=from && from<at+node.length) preview.setStart(node,from-at);
      if (at<range.end && range.end<=at+node.length) {
        preview.setEnd(node,range.end-at);
        window.CSS.highlights.set('classic-sentence',new window.Highlight(preview));
        break;
      }
    }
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
  // Cache offsets only for this reading. A resumed view may start in the
  // middle of a sentence, so segment the original text before clipping.
  let sentences;
  function sentenceRanges() {
    return sentences ??= Annotations.sentences(source,item.language || language);
  }
  function sentenceAt(offset) {
    return Annotations.rangeAt(sentenceRanges(),offset);
  }
  function matches(range) {
    return (item.highlights || []).filter(h=>h.start===range?.start && h.end===range?.end);
  }
  function sentenceState(range) {
    const all = matches(range);
    return all.some(h=>h.note) ? 'noted' : all.length ? 'marked' : 'none';
  }
  function addHighlight(range) {
    const mark = {id:crypto.randomUUID(),start:range.start,end:range.end};
    return commit({highlights:[...(item.highlights || []),mark]});
  }
  function toggleSentence(range) {
    const sentence = sentenceAt(range?.start);
    if (!classicMode || !sentence || sentence.start!==range.start || sentence.end!==range.end || range.end<=start) {
      return feedback(false,text('Choose a sentence first.','Önce bir cümle seç.'));
    }
    const exact = matches(range);
    if (exact.some(h=>h.note)) {
      return feedback(false,text('This highlight has a note. Manage it in Saved.','Bu vurgunun bir notu var. Kayıtlar’dan düzenle.'));
    }
    if (exact.length>1) {
      return feedback(false,text('Multiple highlights here. Review them in Saved.','Burada birden çok vurgu var. Kayıtlar’dan incele.'));
    }
    const remove = exact.length===1;
    const changed = remove ?
      commit({highlights:item.highlights.filter(h=>h!==exact[0])}) : addHighlight(sentence);
    if (!changed) return feedback(false);
    if (selection()) window.getSelection()?.removeAllRanges();
    tapped = selectedRange = undefined;
    paint();
    return feedback(true,remove ? text('Highlight removed','Vurgu kaldırıldı') :
      text('Sentence highlighted','Cümle vurgulandı'));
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
  controller.signal.addEventListener('abort',()=>{
    clearTimeout(saveTimer);
    if (classicMode) clearPreview();
  },{once:true});
  if (classicMode) {
    paint();
    document.addEventListener('selectionchange',()=>{
      if (document.body.classList.contains('invisible-reader')) return;
      const range = selection();
      if (range) {
        clearPreview();
        selectedRange = range;
        selectedY = scrollY;
        tapped = undefined;
        message(text('Text selected','Metin seçildi'));
      }
    },options);
    area.addEventListener('click',e=>{
      if (document.body.classList.contains('invisible-reader') || selection()) return;
      const span = e.target.closest('[data-at]');
      if (!span) return;
      const point = passageGeometry(area,source.slice(start)).locate(e.clientX,e.clientY);
      const at = point === null ? Number(span.dataset.at) : start+point;
      const sentence = sentenceAt(at);
      if (!sentence || sentence.end<=start) return;
      selectedRange = sentence;
      selectedY = scrollY;
      tapped = at;
      showSentence(sentence);
      message(text('Sentence selected','Cümle seçildi'));
    },options);
    $('mark-text').onclick = () => {
      const range = selection() || selectedRange;
      if (!range) return message(text('Select text or tap a sentence first.','Önce metin seç veya bir cümleye dokun.'));
      if (matches(range).length) {
        return message(text('Already highlighted','Zaten vurgulandı'));
      }
      if (!addHighlight(range)) return;
      window.getSelection()?.removeAllRanges();
      paint();
      selectedRange = range;
      message(text('Highlighted · Add a note in Saved','Vurgulandı · Kayıtlar’dan not ekle'));
    };
    $('idea-from-text').onclick = () => {
      const range = selection() || selectedRange;
      if (!range) return message(text('Select text or tap a sentence first.','Önce metin seç veya bir cümleye dokun.'));
      area.dispatchEvent(new CustomEvent('idea-request',{detail:source.slice(range.start,range.end)}));
    };
  }
  $('bookmark').onclick = () => {
    const chosen = classicMode && selection();
    const selected = chosen || (classicMode && Math.abs(scrollY-selectedY)<12 && selectedRange);
    bookmarkAt(selected ? (chosen?.start ?? tapped ?? selected.start) : currentPosition());
  };
  function bookmarkAt(offset) {
    if (!Number.isInteger(offset) || offset<0 || offset>=source.length) {
      return feedback(false,text('Choose a reading position.','Okuma konumunu seç.'));
    }
    const at = Annotations.wordStart(source,offset);
    const existing = item.bookmarks || [];
    const found = existing.some(b=>b.position===at);
    if (!found && existing.length>=100) {
      return feedback(false,text('100 bookmarks. Remove one in Saved first.', '100 yer işareti var. Önce Kayıtlar’dan birini sil.'));
    }
    const next = found ? existing : [...existing,{
      id:crypto.randomUUID(),position:at,label:Annotations.bookmarkLabel(source,at),updated:Date.now()
    }];
    if (!commit(found ? progress(at) : {...progress(at),bookmarks:next})) return feedback(false);
    pinned = at;
    pinnedY = scrollY;
    return feedback(true,text('Bookmarked · Rename in Saved','İşaretlendi · Kayıtlar’dan adlandır'));
  }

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
    remember,currentPosition,sentenceRanges,sentenceState,toggleSentence,bookmarkAt,
    clearSelection() {
      tapped = selectedRange = undefined;
      clearPreview();
    },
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
