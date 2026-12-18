'use strict';

// Bookmarks and highlight ranges use JavaScript string offsets, including for Turkish text.
const ArticleShelf = (() => {
  function state(item) {
    if (item.finished) return 'finished';
    if (!item.body.trim()) return 'link';
    return item.position > 0 ? 'reading' : 'unread';
  }

  function select(items, lang, filter, query) {
    const normal = value => value.normalize().toLocaleLowerCase(lang);
    const term = normal(query.trim());
    const order = {reading:0, unread:1, link:1, finished:2};
    return items.filter(item => {
      if (item.language !== lang) return false;
      if (filter === 'favorites' && !item.favorite) return false;
      if (filter === 'highlights' && !item.highlights?.length) return false;
      if (filter === 'bookmarks' && !item.bookmarks?.length) return false;
      if (filter === 'links' && !item.url) return false;
      if (['reading','unread','finished'].includes(filter) && state(item) !== filter) return false;
      if (!term) return true;
      return [item.title, item.body, item.url, ...(item.highlights || []).map(h => h.note), ...(item.bookmarks || []).map(b=>b.label)]
        .some(value => value && normal(value).includes(term));
    }).sort((a,b) => order[state(a)] - order[state(b)] || (b.updated || 0) - (a.updated || 0));
  }

  // Re-read the whole collection on each save. A stale edit should never overwrite
  // a more recent bookmark or another tab's note.
  function update(items, original, fields, now) {
    const index = items.findIndex(item => item.id === original.id);
    // A sync may combine earlier notes with an equally recent position.
    // Check content too, since the overall edit time could remain unchanged.
    if (index < 0 || items[index].updated !== original.updated ||
        JSON.stringify(items[index]) !== JSON.stringify(original)) return null;
    const result = items.slice();
    if (fields === null) result.splice(index, 1);
    else {
      const old = items[index];
      const updated = Math.max((old.updated || 0) + 1, now);
      const next = {...old, ...fields, updated};
      const changed = next.body !== old.body;
      const progress = ['position','positionAt','finished'];
      next.positionAt = changed || progress.some(k=>Object.hasOwn(fields,k)) ? updated : old.positionAt ?? old.updated ?? 0;
      next.detailsAt = Object.keys(fields).some(k=>!progress.includes(k)) ? updated : old.detailsAt ?? old.updated ?? 0;
      if (changed) {
        // A new body invalidates every offset in the old text.
        delete next.bookmarks;
        delete next.highlights;
        next.position = 0;
        next.finished = false;
      }
      result[index] = next;
    }
    return result;
  }
  return {state, select, update};
})();

function savedTexts() {
  return Words.list(libraryKey).filter(p => p && typeof p.body === 'string' && typeof p.title === 'string');
}

// Keep one immutable, local-only receipt per deletion. Never write filtered
// savedTexts() back here. A malformed or stale library must remain intact.
const DeletedArticles = (() => {
  const prefix = 'neon-reader-deleted-v1:';
  const lifetime = 30 * 86400000;
  function validate(raw) {
    // Apply the same checks as a learning backup, without touching user data
    // outside the article list or dropping fields from the original records.
    LearningBackup.exportData({getItem:key=>key===libraryKey ? raw : null});
    const items = JSON.parse(raw);
    if (new Set(items.map(a=>a.id)).size !== items.length) throw Error('duplicate');
    return items;
  }
  function forget({key,raw}) {
    if (!key.startsWith(prefix) || localStorage.getItem(key) !== raw) return false;
    localStorage.removeItem(key);
    return true;
  }
  function list(lang) {
    const entries = [];
    let unavailable = false;
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix + (lang ? lang + ':' : ''))) continue;
        try {
          const raw = localStorage.getItem(key);
          if (raw === null) continue;
          const {at,item} = JSON.parse(raw);
          if (!Number.isSafeInteger(at) || at < 0 || !key.startsWith(prefix+item.language+':')) throw Error();
          const expires = at + lifetime;
          if (expires <= Date.now()) {
            forget({key,raw});
            continue;
          }
          if (!lang) continue; // Expiry sweep.
          validate(JSON.stringify([item]));
          entries.push({key,raw,item,expires});
        } catch { unavailable = true; }
      }
    } catch { unavailable = true; }
    return {entries:entries.sort((a,b)=>b.expires-a.expires),unavailable};
  }
  function remove(item) {
    list();
    const before = localStorage.getItem(libraryKey);
    if (before === null) return null;
    const after = ArticleShelf.update(validate(before),item,null,Date.now());
    if (!after) return null;
    const key = prefix + item.language + ':' + crypto.randomUUID();
    const at = Date.now();
    const raw = JSON.stringify({at,item});
    const entry = {key,raw,item,expires:at+lifetime};
    if (localStorage.getItem(key) !== null) return null;
    // Write the recovery copy first. Quota errors leave the original in place.
    localStorage.setItem(key,raw);
    try {
      if (localStorage.getItem(key) !== raw || localStorage.getItem(libraryKey) !== before) {
        forget(entry);
        return null;
      }
      localStorage.setItem(libraryKey,JSON.stringify(after));
    } catch (error) {
      forget(entry);
      throw error;
    }
    return entry;
  }
  function restore({key,raw,item,expires}, acceptDuplicate) {
    const current = () => expires > Date.now() && localStorage.getItem(key) === raw;
    if (!current()) return 'stale';
    const before = localStorage.getItem(libraryKey);
    const items = validate(before ?? '[]');
    if (items.some(a=>a.id===item.id)) return 'conflict';
    if (ShareContent.duplicate(items.filter(a=>a.language===item.language),item) &&
        !acceptDuplicate?.()) return 'duplicate';
    // Keep the original ID for study links, and the original timestamps so
    // restoring a local article cannot silently win a merge with newer notes.
    const next = JSON.stringify([item,...items]);
    if (localStorage.getItem(libraryKey)!==before || !current()) return 'stale';
    localStorage.setItem(libraryKey,next);
    if (localStorage.getItem(libraryKey)!==next) return 'stale';
    try { return forget({key,raw}) ? 'restored' : 'retained'; }
    catch { return 'retained'; }
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pageshow',()=>list());
    document.addEventListener('visibilitychange',()=>{if (!document.hidden) list()});
  }
  return {list,remove,restore,forget};
})();

// Resolve the selected item in the picker. Keep its contents and any URL
// out of data attributes, navigation history and the tab's address.
function shelfGalaxyAction(ref, detail = '', open = () => Collision.pick(ref)) {
  const label = text('Connect in Galaxy','Galakside bağla');
  const button = articleButton(detail ? '' : label,open);
  button.className = 'shelf-galaxy';
  button.dataset.connect = ref.kind;
  button.setAttribute('aria-haspopup','dialog');
  button.insertAdjacentHTML('afterbegin',glyph('galaxy',18));
  if (detail) {
    button.title = label;
    button.setAttribute('aria-label',label+' · '+detail);
  }
  return button;
}

function shelfGalaxyPart(content, ref, label) {
  const row = document.createElement('div');
  row.className = 'shelf-part';
  row.append(content,Trails.button(ref,label),shelfGalaxyAction(ref,label));
  return row;
}

function practice(title,body,url) {
  read([text('Practice','Alıştırma'),title,body],null,NeonAccount.articleURL(url));
}

function openArticle(item,jumpTo) {
  const current = savedTexts().find(p => p.id === item.id);
  if (!current || !count(current.body)) return navigate('library');
  read([text('Practice','Alıştırma'),current.title,current.body],null,NeonAccount.articleURL(current.url),current.id,jumpTo);
}

// Drafts live outside the library and the backup/sync allowlist. Each editor
// owns one key. Fork on a conflicting edit so an older tab keeps both versions.
const ArticleDrafts = (() => {
  const prefix = lang => 'neon-reader-draft-v1:' + lang + ':';
  function read(key) {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    let data;
    try { data = JSON.parse(raw); } catch { return null; }
    if (typeof data?.title !== 'string' || data.title.length > 120 ||
        typeof data.body !== 'string' || data.body.length > 80000 ||
        typeof data.url !== 'string' || data.url.length > 2048 ||
        !Number.isFinite(data.at)) return null;
    return {key,raw,data};
  }
  function list(lang) {
    return Object.keys(localStorage).filter(k => k.startsWith(prefix(lang)))
      .map(read).filter(Boolean).sort((a,b) => b.data.at - a.data.at);
  }
  function write(lang, prior, data) {
    const same = prior && localStorage.getItem(prior.key) === prior.raw;
    const key = same ? prior.key : prefix(lang) + crypto.randomUUID();
    const raw = JSON.stringify({...data,at:Date.now()});
    localStorage.setItem(key,raw);
    return {key,raw};
  }
  function remove(prior) {
    if (prior && localStorage.getItem(prior.key) === prior.raw) localStorage.removeItem(prior.key);
  }
  return {read,list,write,remove};
})();

// One small, theme-aware illustration for the empty shelf, also available offline.
function emptyShelfArt() {
  return `<svg class="shelf-art" viewBox="0 0 300 176" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="book-cover" gradientTransform="rotate(30)">
        <stop stop-color="var(--pink)" stop-opacity=".85"/>
        <stop offset="1" stop-color="var(--pink)" stop-opacity=".25"/>
      </linearGradient>
      <linearGradient id="book-pages">
        <stop stop-color="var(--ink)" stop-opacity=".5"/>
        <stop offset="1" stop-color="var(--ink)" stop-opacity=".9"/>
      </linearGradient>
      <g id="closed-book" stroke-linecap="round" stroke-linejoin="round">
        <path d="M73 67 159 40l65 24v22l-83 29-68-25Q63 81 73 67Z" fill="var(--panel)" stroke="currentColor" stroke-width="1.7"/>
        <path d="m73 67 68 25v23L73 90Q63 81 73 67Z" fill="currentColor" opacity=".4"/>
        <path d="m73 67 68 25 83-28-65-24Z" fill="currentColor" stroke="currentColor" stroke-width="1.7"/>
        <path d="m140 95 82-28q-6 7 0 16l-82 28q-5-7 0-16Z" fill="url(#book-pages)"/>
        <path d="m143 101 56-19m-41 19 58-20" stroke="var(--panel)" opacity=".4"/>
        <path d="m72 68 68 25q-6 11 1 21" stroke="currentColor" stroke-width="2"/>
        <path d="M85 73q-6 11 0 21m4-19q-6 11 0 21m30-10q-6 11 0 21" stroke="currentColor" stroke-width="1.5"/>
      </g>
      <path id="shelf-spark" d="M0-10Q.7-1 8 0 .7 1 0 10-1 1-8 0-1-1 0-10Z"/>
    </defs>
    <ellipse cx="149" cy="145" rx="104" ry="10" fill="var(--pink)" opacity=".08"/>
    <ellipse cx="147" cy="87" rx="139" ry="49" transform="rotate(-17 147 87)" stroke="var(--pink)" stroke-opacity=".28" stroke-dasharray="3 6"/>
    <use href="#closed-book" x="5" y="39" color="var(--pink)"/>
    <use href="#closed-book" color="var(--cyan)" transform="translate(-6 21) rotate(-7 145 71)"/>
    <use href="#closed-book" y="-4" color="var(--pink)"/>
    <path d="m74 63 67 25 82-28-64-24Z" fill="var(--panel)"/>
    <path d="m74 63 67 25 82-28-64-24Z" fill="url(#book-cover)" stroke="var(--pink)" stroke-linejoin="round"/>
    <path d="m86 66 84-26m-51 23 35-12 23 8-36 12Z" stroke="var(--ink)" opacity=".65"/>
    <path d="m172 85 14-5 3 27-8-3-7 9Z" fill="var(--cyan)" stroke="var(--panel)" stroke-linejoin="round"/>
    <use href="#shelf-spark" x="69" y="36" fill="var(--cyan)"/>
    <use href="#shelf-spark" x="253" y="96" fill="var(--pink)"/>
    <use href="#shelf-spark" x="209" y="23" fill="var(--cyan)"/>
    <circle cx="39" cy="82" r="2" fill="var(--pink)"/>
    <circle cx="123" cy="25" r="2" fill="var(--cyan)"/>
    <circle cx="245" cy="55" r="2" fill="var(--cyan)"/>
  </svg>`;
}

function library(focus) {
  const accountOpen = $('account-tools')?.open;
  const filters = [
    ['all',text('All articles','Tüm makaleler')], ['reading',text('In progress','Devam edenler')],
    ['unread',text('Unread texts','Okunmamış metinler')], ['favorites',text('Favourites','Favoriler')],
    ['highlights',text('With highlights','Vurgulananlar')], ['bookmarks',text('With bookmarks','Yer işareti olanlar')], ['links',text('With links','Bağlantısı olanlar')],
    ['finished',text('Finished','Bitirilenler')]
  ];
  const stateLabels = {
    link:text('Link only','Yalnızca bağlantı'), reading:text('In progress','Devam ediyor'),
    unread:text('Unread','Okunmadı'), finished:text('Finished','Bitti')
  };
  screen(text('My library','Kitaplığım'), `
    <div class="shelf-top">
      <button id="save-article" class="primary">${glyph('plus',19)} ${text('Save article','Makale kaydet')}</button>
    </div>
    <div id="article-drafts"></div>
    <details id="account-tools" hidden><summary>${text('Account & sync','Hesap ve eşitleme')}</summary>
      <div id="account-area"></div>
    </details>
    <div class="organizer-tools">
      <button id="search-library" aria-haspopup="dialog">${glyph('search',17)}${text('Search all','Tümünde ara')}</button>
      <button id="reading-queue" aria-haspopup="dialog">${glyph('book',17)}${text('Reading queue','Okuma sırası')}</button>
      <button id="connect-library" aria-haspopup="dialog">${glyph('galaxy',18)}${text('Connect in Galaxy','Galakside bağla')}</button>
      <button id="recently-deleted" aria-haspopup="dialog">${glyph('clock',18)}${text('Recently deleted','Son silinenler')}</button>
    </div>
    <div class="shelf-tools">
      <div class="shelf-search">${glyph('search',19)}
        <input id="shelf-search" type="search" placeholder="${text('Search library','Kitaplıkta ara')}"
          aria-label="${text('Search articles and notes','Makale ve not ara')}">
      </div>
      <select id="shelf-filter" aria-label="${text('Filter articles','Makaleleri filtrele')}">${options(filters,'all')}</select>
    </div>
    <div class="collection-tools">
      <select id="collection-filter" aria-label="${text('Collections','Koleksiyonlar')}"></select>
      <select id="shelf-time" aria-label="${text('Reading time','Okuma süresi')}">${readingTimes()}</select>
    </div>
    <div class="shelf-info">
      <small id="shelf-count" role="status"></small>
      <details id="shelf-mode"><summary>${glyph('sliders',16)} <span></span></summary>${trainingControls()}</details>
    </div>
    <div id="shelf"></div>
    <details id="revisit" hidden>
      <summary>${text('Words to revisit','Pekiştirilecek kelimeler')}</summary>
      <p class="hint">${text('Try a word you rated Again or Hard in a different context.', 'Tekrar veya Zor olarak işaretlediğin bir kelimeyi farklı bir bağlamda çalış.')}</p>
      <div id="recycle"></div>
    </details>`,focus);
  panel.querySelector('.shelf-top').prepend($('panel-title'));
  if (focus) $('panel-title').focus({preventScroll:true});
  bindControls();
  const modeName = () => {
    $('shelf-mode').querySelector('summary span').textContent = text('Mode · ','Mod · ') + modeNames()[mode];
  };
  modeName();
  panel.querySelector('.modes').addEventListener('click',modeName);
  const account = bindReadLater($('account-area'));
  $('account-tools').hidden = !account;
  $('account-tools').open = !!accountOpen;

  const shelf = $('shelf');
  const folders=shelfCollections(draw);
  $('search-library').onclick = () => openLibrarySearch();
  $('reading-queue').onclick = () => ReadingQueue.open(null,folders.filter.value);
  $('connect-library').onclick = () => Collision.pick();
  shelf.addEventListener('refresh-library',()=>draw());
  const duration=$('shelf-time');
  duration.onchange=()=>draw();
  const saveButton = $('save-article');
  const weak = deck().filter(c => c.kind !== 'concept' && (!c.language || c.language === language) && ['again','hard'].includes(c.rating));
  const query = $('shelf-search');
  const filter = $('shelf-filter');
  const node = (tag,value,cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value) el.textContent = value;
    return el;
  };
  function withIcon(element, name) {
    element.insertAdjacentHTML('afterbegin',glyph(name,18));
    return element;
  }

  function revise(item, changes) {
    const updated = ArticleShelf.update(savedTexts(),item,changes,Date.now());
    if (!updated) {
      alert(text('This article changed. Check the current copy before editing again.',
        'Makale değişti. Düzenlemeden önce güncel kopyayı kontrol et.'));
      draw();
      return false;
    }
    if (!save(libraryKey,updated)) return false;
    draw(item.id);
    const expected=updated.find(a=>a.id===item.id);
    Studio.undo(text('Article updated','Makale güncellendi'),()=>{
      if(!Studio.restore(libraryKey,item.id,item,expected)) return false;
      if(shelf.isConnected) draw(item.id);
      return true;
    });
    return true;
  }

  const storageWarning = text('Check browser storage and try again. Your saved copies were kept.',
    'Tarayıcı depolama alanını kontrol edip tekrar dene. Kayıtlı kopyaların korundu.');
  function removeArticle(item) {
    if (!confirm(text('Move “'+item.title+'” to Recently deleted? You can recover it with your reading position, highlights and notes in this browser for 30 days.',
      '“'+item.title+'” Son silinenler’e taşınsın mı? Bu tarayıcıda 30 gün içinde okuma konumu, vurguları ve notlarıyla geri yükleyebilirsin.'))) return;
    let entry;
    try { entry = DeletedArticles.remove(item); }
    catch { alert(storageWarning); return; }
    if (!entry) {
      alert(text('This article changed. Check the current copy before trying again.',
        'Makale değişti. Tekrar denemeden önce güncel kopyayı kontrol et.'));
      draw();
      return;
    }
    draw(item.id);
    Studio.undo(text('Article removed','Makale silindi'),()=>{
      const status = DeletedArticles.restore(entry);
      if (status !== 'restored' && status !== 'retained') return false;
      if (shelf.isConnected) draw(item.id);
      return true;
    });
    // Dismiss only this article’s undo if restored from the sheet instead.
    const toast = document.querySelector('body > .nr-undo');
    if (toast) toast.dataset.receipt = entry.key;
  }

  function showDeleted(message = '') {
    const {entries,unavailable} = DeletedArticles.list(language);
    Studio.sheet(text('Recently deleted','Son silinenler'),`
      <div class="shelf-bin">
        <p class="hint">${text('Recover articles in this language for 30 days in this browser. Recovery copies stay out of backups and account sync.',
          'Bu dildeki makaleleri 30 gün içinde aynı tarayıcıdan geri alabilirsin. Kurtarma kopyaları yedeklere ve hesap eşitlemesine dahil edilmez.')}</p>
        <div id="bin-status" role="status"></div>
        <div id="bin-items"></div>
      </div>`);
    const items = $('bin-items'), status = $('bin-status');
    status.textContent = message;
    if (unavailable) items.append(node('p',text('Some recovery copies could not be read.',
      'Bazı kurtarma kopyaları okunamadı.')));
    else if (!entries.length) items.append(node('p',text('No recently deleted articles.','Son silinenlerde makale yok.')));
    function report(message) {
      status.textContent = message;
      status.scrollIntoView({block:'nearest'});
    }
    function restore(entry) {
      let result;
      try {
        result = DeletedArticles.restore(entry,()=>confirm(text(
          'A matching article is already in your library. Restore this as a separate copy?',
          'Kitaplığında eşleşen bir makale var. Ayrı bir kopya olarak geri yüklensin mi?')));
      } catch { return report(storageWarning); }
      if (result === 'duplicate') return;
      if (result === 'conflict') {
        return report(text('This article is already in your library. Both copies were kept.',
          'Bu makale zaten kitaplığında. İki kopya da korundu.'));
      }
      if (result === 'stale') return showDeleted(changed);
      dismiss(entry);
      query.value = folders.filter.value = '';
      filter.value = duration.value = 'all';
      modal.close();
      draw(entry.item.id);
      document.getElementById('article-'+entry.item.id)?.scrollIntoView({block:'nearest'});
      if (result === 'retained') alert(text('Article restored. The recovery copy is still here.',
        'Makale geri yüklendi. Kurtarma kopyası hâlâ burada.'));
    }
    const changed = text('This copy expired or changed. Check the updated list.',
      'Bu kopyanın süresi doldu veya kopya değişti. Güncel listeyi kontrol et.');
    function dismiss(entry) {
      const toast = document.querySelector('body > .nr-undo');
      if (toast?.dataset.receipt === entry.key) toast.remove();
    }
    function erase(entry) {
      if (!confirm(text('Permanently delete the recovery copy of “'+entry.item.title+'”? This cannot be undone.',
        '“'+entry.item.title+'” kurtarma kopyası kalıcı olarak silinsin mi? Bu işlem geri alınamaz.'))) return;
      try {
        if (!DeletedArticles.forget(entry)) return showDeleted(changed);
      } catch { return report(storageWarning); }
      dismiss(entry);
      showDeleted(text('Recovery copy deleted.','Kurtarma kopyası silindi.'));
    }
    for (const entry of entries) {
      const row = node('section'), title = node('h3',entry.item.title);
      title.dir = 'auto';
      const date = new Date(entry.expires).toLocaleString(language,{dateStyle:'medium',timeStyle:'short'});
      const until = node('small',text('Recover until ','Son kurtarma tarihi ')+date);
      const actions = node('div',null,'shelf-actions');
      const back = articleButton(text('Restore','Geri yükle'),()=>restore(entry));
      back.className = 'primary';
      actions.append(back,articleButton(text('Delete forever','Kalıcı olarak sil'),()=>erase(entry)));
      row.append(title,until,actions);
      items.append(row);
    }
  }
  $('recently-deleted').onclick = () => showDeleted();

  const drafts = $('article-drafts');
  function showDrafts() {
    if (!drafts.isConnected) return;
    drafts.replaceChildren();
    try {
      const list = ArticleDrafts.list(language);
      if (!list.length) return;
      const group = node('details');
      if (list.length > 1) group.append(node('summary',
        text('Drafts on this device','Bu cihazdaki taslaklar') + ' · ' + list.length));
      for (const {key,data} of list) {
        const resume = articleButton(text('Resume draft','Taslağa devam et'),() => {
          try {
            const current = ArticleDrafts.read(key);
            if (!current) return showDrafts();
            const id = current.data.articleId;
            const source = id && savedTexts().find(a => a.language === language && a.id === id);
            editArticle(source,false,current);
          } catch { alert(text('Could not open this draft.','Bu taslak açılamadı.')); }
        });
        resume.className = 'resume-draft';
        const title = node('span',data.title.trim() || text('Untitled','Başlıksız'));
        title.dir = 'auto';
        resume.append(title);
        (list.length > 1 ? group : drafts).append(resume);
      }
      if (list.length > 1) drafts.append(group);
    } catch {
      drafts.textContent = text('Browser storage unavailable. Drafts cannot be loaded.',
        'Tarayıcı depolama alanına erişilemiyor. Taslaklar yüklenemedi.');
    }
  }
  showDrafts();

  function editArticle(item, fetchNow = false, draft = null) {
    // Reading offsets, notes and study cards belong to the original text.
    // Keep an existing excerpt as its own entry when importing the full page.
    const lang = language;
    const sourceUpdated = draft ? draft.data.sourceUpdated : item?.updated;
    const separate = !!item && (!!item.body || sourceUpdated !== item.updated);
    modal.onclose = null;
    modal.innerHTML = `<form id="paste" aria-labelledby="paste-heading">
      <h2 id="paste-heading" autofocus tabindex="-1">${fetchNow ? text('Import full text','Tam metni al') :
        item ? text('Add article text','Makale metni ekle') : text('Save article','Makale kaydet')}</h2>
      ${separate ? `<p class="hint">${text('The original will stay in your library. This saves a separate copy.',
        'Asıl makale kitaplığında kalacak. Bu işlem ayrı bir kopya kaydeder.')}</p>` : ''}
      <div class="paste-source">
        <label class="field">${text('Article link (optional)','Makale bağlantısı (isteğe bağlı)')}
          <input id="article-url" type="url" maxlength="2048" placeholder="https://" dir="ltr"></label>
        <div class="shelf-actions">
          <button type="button" id="fetch-text">${glyph('download',17)} ${text('Import full text','Tam metni al')}</button>
          <button type="button" id="stop-import" hidden>${text('Cancel import','Metin almayı iptal et')}</button>
          <button type="button" id="retry-import" hidden>${text('Retry import','Yeniden dene')}</button>
          <button type="button" id="choose-text">${glyph('file',17)} ${text('Open file','Dosya aç')}</button>
          <input type="file" id="text-file" accept=".html,.htm,.txt" hidden>
        </div>
        <div id="import-status" role="status"></div>
      </div>
      <div id="article-feedback" role="alert"></div>
      <label class="field">${text('Title','Başlık')}<input id="title" required maxlength="120" dir="auto"></label>
      <label class="field">${text('Article text','Makale metni')}<textarea id="body" rows="5" maxlength="80000" dir="auto"
        placeholder="${text('Paste text or review the imported article here','Metni yapıştır veya alınan makaleyi burada incele')}"></textarea></label>
      <div class="draft-tools">
        <span id="draft-status" role="status"></span>
        <button id="draft-discard" type="button" hidden>${text('Discard draft','Taslağı sil')}</button>
      </div>
      <div class="shelf-actions paste-submit"><button class="primary">${glyph('bookmark',18)} ${separate ? text('Save a copy','Kopya kaydet') : text('Save to library','Kitaplığa kaydet')}</button>
        <button type="button" id="article-cancel">${text('Cancel','Vazgeç')}</button></div>
    </form>`;
    if (item) {
      $('title').value = item.title;
      $('article-url').value = item.url || '';
      $('body').required = true;
    }
    const form = $('paste');
    const titleField = $('title'), linkField = $('article-url'), content = $('body');
    const status = $('import-status'), feedback = $('article-feedback');
    const fetchButton = $('fetch-text'), fileButton = $('choose-text'), file = $('text-file');
    const stopButton = $('stop-import'), retryButton = $('retry-import');
    const draftStatus = $('draft-status'), discard = $('draft-discard'), close = $('article-cancel');
    const initial = {title:titleField.value,url:linkField.value,body:content.value};
    const initialMessage = text('Drafts stay in this browser. Backups exclude drafts.',
      'Taslaklar bu tarayıcıda kalır. Yedeklere dahil edilmez.');
    let unsaved = false;
    function warnBeforeLeaving(e) {
      e.preventDefault();
      e.returnValue = true;
    }
    function draftMessage(message, warning = false) {
      unsaved = warning;
      if (warning) window.addEventListener('beforeunload',warnBeforeLeaving);
      else window.removeEventListener('beforeunload',warnBeforeLeaving);
      if (draftStatus.textContent !== message) draftStatus.textContent = message;
      draftStatus.classList.toggle('review',warning);
      discard.hidden = !draft;
      close.textContent = draft && !warning ? text('Keep draft','Taslağı sakla') : text('Close','Kapat');
    }
    if (draft) {
      titleField.value = draft.data.title;
      linkField.value = draft.data.sourceLink ? initial.url : draft.data.url;
      content.value = draft.data.body;
      if (draft.data.omitLink) {
        draftMessage(text('Draft restored without your last link. Check the address before saving.',
          'Taslak son bağlantı olmadan geri yüklendi. Kaydetmeden önce adresi kontrol et.'));
      } else draftMessage(text('Draft restored from this browser.','Taslak bu tarayıcıdan geri yüklendi.'));
    } else draftMessage(initialMessage);

    function rememberDraft() {
      const title = titleField.value, body = content.value, url = linkField.value;
      // Reference an existing private link instead of copying it into a draft.
      // The importer strips fragments, so check those for credentials too.
      const restricted = !!url && (!ArticleImport.publicLink(url) ||
        /#.*(?:token|auth|signature|password|secret|session|key|code)=/i.test(url));
      const omitLink = restricted && url !== initial.url;
      try {
        if (title === initial.title && url === initial.url && body === initial.body) {
          ArticleDrafts.remove(draft);
          draft = null;
          return draftMessage(initialMessage);
        }
        const prior = draft;
        draft = ArticleDrafts.write(lang,prior,{title,body,url:restricted ? '' : url,
          sourceLink:restricted && !!item,omitLink,
          articleId:item?.id,sourceUpdated});
        if (omitLink) draftMessage(text('Only public HTTPS links are kept in drafts. Copy this link before closing.',
          'Taslaklarda yalnızca herkese açık HTTPS bağlantıları saklanır. Kapatmadan önce bağlantıyı kopyala.'),true);
        else if (prior && prior.key !== draft.key) draftMessage(text('Another tab changed this draft. A separate version was saved.',
          'Taslak başka sekmede değişti. Ayrı bir sürüm kaydedildi.'));
        else draftMessage(text('Draft saved in this browser.','Taslak bu tarayıcıda saklandı.'));
      } catch {
        draftMessage(text('Draft not saved. Copy changes before closing or free up browser storage.',
          'Taslak kaydedilemedi. Kapatmadan önce değişikliklerini kopyala veya tarayıcıda yer aç.'),true);
      }
    }
    for (const input of [titleField,linkField,content]) input.addEventListener('input',rememberDraft);
    const privacy = ArticleImport.usesService ?
      text('Import sends the public link to Neon Reader. Files and pasted text stay on this device.',
        'Metni almak için herkese açık bağlantı Neon Reader’a gönderilir. Dosyalar ve yapıştırılan metin bu cihazda kalır.') :
      text('Use a public HTTPS link, an HTML or TXT file, or paste the text.',
        'Herkese açık bir HTTPS bağlantısı kullan, HTML veya TXT dosyası aç ya da metni yapıştır.');
    const failures = {
      busy: ['The import service is at capacity. Wait a minute, then retry.',
        'Metin alma hizmeti şu anda yoğun. Bir dakika bekleyip yeniden dene.'],
      publisherBusy: ['The publisher is limiting requests. Wait a minute, then retry.',
        'Yayıncı istekleri sınırlıyor. Bir dakika bekleyip yeniden dene.'],
      unavailable: ['No readable public text was available. Open the original, paste text you can access, or choose a saved file.',
        'Herkese açık, okunabilir metin alınamadı. Orijinali aç, erişebildiğin metni yapıştır veya kayıtlı bir dosya seç.'],
      temporary: ['The server is temporarily unavailable. Try again shortly.',
        'Sunucuya geçici olarak ulaşılamıyor. Biraz sonra yeniden dene.'],
      connection: ['Couldn’t connect to the import source. Check your connection, then try again.',
        'Metin kaynağına bağlanılamadı. Bağlantını kontrol edip yeniden dene.'],
      offline: ['You’re offline. Reconnect to retry, open a file, or paste the text.',
        'Çevrimdışısın. Yeniden denemek için bağlan, bir dosya aç veya metni yapıştır.'],
      timeout: ['The import took too long. Try again or open the original.',
        'Metni almak çok uzun sürdü. Yeniden dene veya orijinali aç.'],
      response: ['The import service returned an unreadable response. Try again or open the original.',
        'Metin alma hizmeti okunamayan bir yanıt verdi. Yeniden dene veya orijinali aç.'],
      service: ['The import service couldn’t accept this request. Open the original, paste the text, or choose a file.',
        'Metin alma hizmeti isteği kabul edemedi. Orijinali aç, metni yapıştır veya bir dosya seç.']
    };
    let pending;
    const active = () => modal.open && form.isConnected;
    function offerRetry(show) {
      retryButton.hidden = !show;
      fetchButton.hidden = show;
    }
    const stop = reason => pending?.abort(reason);
    const canClose = () => !unsaved || confirm(text('Some changes were not saved. Close anyway?',
      'Bazı değişiklikler kaydedilmedi. Yine de kapatılsın mı?'));
    modal.oncancel = e => {
      if (pending && !stopButton.hidden) {
        e.preventDefault();
        stop('cancelled');
      } else if (!canClose()) e.preventDefault();
    };
    modal.onclose = () => {
      stop('closed');
      modal.oncancel = null;
      window.removeEventListener('beforeunload',warnBeforeLeaving);
      showDrafts();
    };
    close.onclick = () => {
      if (!canClose()) return;
      stop('closed');
      modal.close();
    };
    discard.onclick = () => {
      if (!confirm(text('Discard this draft and close? Your library will stay unchanged.',
        'Bu taslak silinip kapatılsın mı? Kitaplığın değişmeyecek.'))) return;
      try { ArticleDrafts.remove(draft); }
      catch {
        feedback.textContent = text('Could not discard the draft.','Taslak silinemedi.');
        return;
      }
      modal.close();
    };
    stopButton.onclick = () => stop('cancelled');
    status.textContent = privacy;
    linkField.oninput = () => {
      offerRetry(false);
      feedback.textContent = '';
      status.textContent = privacy;
    };

    async function loadText(source) {
      if (pending) return;
      feedback.textContent = '';
      const raw = linkField.value.trim();
      const url = !source && ArticleImport.publicLink(raw);
      if (!source && !url) {
        offerRetry(false);
        feedback.textContent = text('Use a public HTTPS link without sign-in details.',
          'Giriş bilgisi içermeyen, herkese açık bir HTTPS bağlantısı kullan.');
        return;
      }
      const offline = !source && navigator.onLine === false;
      if (!offline && content.value.trim() && !confirm(text('Replace the draft in the text box?', 'Metin kutusundaki taslak değiştirilsin mi?'))) return;
      const controls = [fetchButton,fileButton,discard,form.querySelector('.primary')];
      const restoreFocus = [fetchButton,retryButton].includes(document.activeElement);
      offerRetry(false);
      stopButton.hidden = !!source || offline;
      if (restoreFocus && !stopButton.hidden) stopButton.focus();
      form.dataset.importing = '';
      for (const button of controls) button.disabled = true;
      for (const input of [titleField,linkField,content]) input.readOnly = true;
      status.textContent = source ? text('Reading file…','Dosya okunuyor…') :
        text('Looking for article text…','Makale metni aranıyor…');
      const controller = pending = new AbortController();
      const timer = !source && !offline && setTimeout(() => controller.abort('timeout'),
        ArticleImport.usesService ? 105000 : 15000);
      const waiting = !source && !offline && ArticleImport.usesService && setTimeout(() => {
        if (!active() || controller.signal.aborted) return;
        status.textContent = text('Still loading. The import service can take about a minute to wake up.',
          'Yükleniyor. Metin alma hizmetinin açılması yaklaşık bir dakika sürebilir.');
      }, 9000);
      try {
        if (offline) throw Error();
        const result = source ? await ArticleImport.readFile(source) : await ArticleImport.load(raw,controller.signal);
        if (!active()) return;
        if (controller.signal.aborted) throw Error();
        if (result.title && (!titleField.value.trim() || (fetchNow && titleField.value === initial.title))) titleField.value = result.title;
        if (!titleField.value.trim() && source) titleField.value = source.name.slice(0,120);
        content.value = result.body;
        content.scrollTop = 0;
        rememberDraft();
        status.textContent = count(result.body) + text(' words · Check the beginning and end before saving offline.',
          ' kelime · Çevrimdışı kaydetmeden önce metnin başını ve sonunu kontrol et.');
      } catch (error) {
        if (!active() || controller.signal.reason === 'closed') return;
        if (controller.signal.reason === 'cancelled') {
          status.textContent = text('Import cancelled. The form was left unchanged.',
            'Metin alma iptal edildi. Formda değişiklik yapılmadı.');
          offerRetry(true);
          return;
        }
        status.textContent = '';
        if (source) {
          feedback.textContent = text('Choose a readable HTML or TXT file up to 2 MiB and 80,000 characters.',
            'En fazla 2 MiB ve 80.000 karakterlik okunabilir bir HTML veya TXT dosyası seç.');
          return;
        }
        const code = controller.signal.reason === 'timeout' ? 'timeout' :
          offline || (error?.code === 'connection' && navigator.onLine === false) ? 'offline' :
          error?.code || 'response';
        feedback.textContent = code === 'busy' && error.retryAfter ?
          text(`The import service is at capacity. Try again in ${error.retryAfter} ${error.retryAfter === 1 ? 'second' : 'seconds'}.`,
            `Metin alma hizmeti şu anda yoğun. ${error.retryAfter} saniye sonra yeniden dene.`) :
          text(...(failures[code] || failures.service));
        offerRetry(['busy','publisherBusy','temporary','connection','offline','timeout','response'].includes(code));
        const link = node('a',text('Open original ↗','Orijinali aç ↗'));
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        feedback.append(' ',link);
      } finally {
        clearTimeout(timer);
        clearTimeout(waiting);
        pending = null;
        const returnFocus = document.activeElement === stopButton;
        stopButton.hidden = true;
        delete form.dataset.importing;
        for (const button of controls) button.disabled = false;
        for (const input of [titleField,linkField,content]) input.readOnly = false;
        if (active() && returnFocus) (retryButton.hidden ? fetchButton : retryButton).focus();
      }
    }
    fetchButton.onclick = retryButton.onclick = () => loadText();
    fileButton.onclick = () => file.click();
    file.onchange = () => {
      if (file.files.length) loadText(file.files[0]);
      file.value = '';
    };
    modal.showModal();
    if (fetchNow && !draft) loadText();
    else if (item) content.focus();
    form.onsubmit = e => {
      e.preventDefault();
      if (fetchButton.disabled) return;
      const title = $('title').value.trim();
      const body = $('body').value.trim();
      const raw = $('article-url').value.trim();
      const url = NeonAccount.articleURL(raw);
      if (raw && !url) {
        $('article-feedback').textContent = text('Enter a valid HTTP or HTTPS link.', 'Geçerli bir HTTP veya HTTPS bağlantısı gir.');
        return;
      }
      const linkOnly = !item && url && !body;
      if (!title || body.length > 80000 || (!linkOnly && !count(body))) {
        $('article-feedback').textContent = item ? text('Add a title and some text.','Başlık ve metin ekle.') :
          text('Enter a title and either a link or some text.', 'Başlık ve bağlantı ya da metin gir.');
        return;
      }
      const id = (separate ? null : item?.id) || crypto.randomUUID();
      const match = ShareContent.duplicate(savedTexts().filter(a=>a.language === language && a.id !== id),{url,body});
      if (match) {
        feedback.textContent = text('Already in your library.','Zaten kitaplığında.');
        return;
      }
      if (item && !separate) {
        if (!revise(item,{title,body,url:url || undefined,position:0,finished:false})) return;
      } else {
        const saved = {id,title,body,language,updated:Date.now(),...(url ? {url} : {})};
        if (!save(libraryKey,[saved,...savedTexts()])) return;
      }
      try { ArticleDrafts.remove(draft); }
      catch { alert(text('Article saved. Could not remove its draft.','Makale kaydedildi. Taslağı silinemedi.')); }
      modal.close();
      query.value = '';
      filter.value = 'all';
      draw(id);
      document.getElementById('article-'+id)?.scrollIntoView({block:'nearest'});
    };
  }

  function editNote(item, highlight) {
    modal.onclose = null;
    modal.innerHTML = `<form id="shelf-note">
      <h2>${text('Highlight note','Vurgu notu')}</h2>
      <blockquote></blockquote>
      <label class="field">${text('Note','Not')}<textarea maxlength="500" rows="4"></textarea></label>
      <div class="shelf-actions"><button class="primary">${text('Save note','Notu kaydet')}</button>
        <button id="note-cancel" type="button">${text('Cancel','Vazgeç')}</button></div>
    </form>`;
    modal.querySelector('blockquote').textContent = item.body.slice(highlight.start,highlight.end);
    const input = modal.querySelector('textarea');
    input.value = highlight.note || '';
    $('note-cancel').onclick = () => modal.close();
    modal.showModal();
    input.focus();
    $('shelf-note').onsubmit = e => {
      e.preventDefault();
      const highlights = item.highlights.map(h => h.id === highlight.id ? {...h,note:input.value.trim()} : h);
      if (revise(item,{highlights})) modal.close();
    };
  }

  function idea(item, context = '') {
    return articleButton(text('Create an idea card','Fikir kartı oluştur'), () =>
      newConcept({source:item.title,sourceURL:NeonAccount.articleURL(item.url),articleId:item.id,context}));
  }

  function highlightsPanel(item) {
    const block = node('details',null,'shelf-highlights');
    block.append(node('summary',text('Highlights','Vurgular') + ' · ' + item.highlights.length));
    block.ontoggle = () => {
      if (!block.open || block.childElementCount > 1) return;
      for (const h of [...item.highlights].sort((a,b)=>a.start-b.start)) {
        const quote = item.body.slice(h.start,h.end);
        const entry = node('div',null,'shelf-quote');
        const ref = {id:item.id,part:h.id};
        entry.append(shelfGalaxyPart(node('blockquote',quote),{...ref,kind:'highlight'},text('Highlight','Vurgu')));
        if (h.note) entry.append(shelfGalaxyPart(node('p',h.note),{...ref,kind:'note'},text('Note','Not')));
        const actions = node('div',null,'shelf-actions');
        actions.append(
          idea(item,quote),
          articleButton(h.note ? text('Edit note','Notu düzenle') : text('Add note','Not ekle'), () => editNote(item,h)),
          articleButton(text('Remove highlight','Vurguyu kaldır'), () => {
            if (confirm(text('Remove this highlight and its note?', 'Bu vurgu ve notu kaldırılsın mı?'))) {
              revise(item,{highlights:item.highlights.filter(other => other.id !== h.id)});
            }
          })
        );
        actions.append(articleButton(text('Read from here','Buradan oku'),()=>openArticle(item,h.start)));
        entry.append(actions);
        block.append(entry);
      }
    };
    return block;
  }

  function article(item) {
    const row = node('article',null,'shelf-article tile');
    row.id = 'article-'+item.id;
    const state = ArticleShelf.state(item);
    row.dataset.state = state;
    const head = node('div',null,'shelf-head');
    const title = node('h3',item.title);
    title.dir = 'auto';
    title.tabIndex = -1;
    const fav = withIcon(articleButton('', () => revise(item,{favorite:!item.favorite})),'star');
    fav.className = 'shelf-star';
    fav.setAttribute('aria-label',text('Favourite','Favori')+' · '+item.title);
    fav.setAttribute('aria-pressed',String(!!item.favorite));
    head.append(title,fav);
    const meta = [stateLabels[state]];
    const group=folders.get()[item.id];
    if(group) meta.push(group);
    if (item.body) meta.push(count(item.body) + text(' words',' kelime'));
    if (state === 'reading') {
      const remaining = count(item.body.slice(item.position));
      const minutes = Math.max(1,Math.ceil(remaining / speedEstimate()));
      meta.push(text('~'+minutes+' min left','~'+minutes+' dk kaldı'));
      const percent = Math.min(99,Math.max(1,Math.round(100*item.position/item.body.length)));
      meta[0] += ' · '+percent+'%';
    }
    const details = node('div',null,'shelf-meta');
    const symbols = {reading:'bookmark',unread:'book',link:'bookmark',finished:'check'};
    details.append(withIcon(node('span',meta[0]),symbols[state]));
    for (const value of meta.slice(1)) details.append(node('span',value));
    row.append(head,details);
    if (state === 'reading') {
      const bar = node('progress');
      bar.max = item.body.length;
      bar.value = item.position;
      bar.setAttribute('aria-label',text('Reading position','Okuma konumu'));
      row.append(bar);
    }
    const actions = node('div',null,'shelf-actions');
    if (item.body) {
      const label = state === 'reading' ? text('Continue','Devam et') :
        item.finished ? text('Read again','Tekrar oku') : text('Read here','Burada oku');
      const button = withIcon(articleButton(label, () => openArticle(item)),'book');
      if (state === 'reading') button.className = 'primary';
      actions.append(button);
    }
    const url = NeonAccount.articleURL(item.url);
    let importButton;
    if (url) {
      const source = new URL(url);
      const link = node('a',null,'shelf-source');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label',text('Open original ↗','Orijinali aç ↗'));
      link.title = link.getAttribute('aria-label');
      const address = node('span',source.hostname + source.pathname);
      address.dir = 'ltr';
      link.append(address,node('span',text('Open original','Orijinali aç'),'shelf-open'));
      details.after(withIcon(link,'link'));
      if (ArticleImport.publicLink(url)) {
        if (ArticleImport.usesService && item.body.length < 240) {
          link.after(node('small',text('Import sends this public link to Neon Reader.',
            'Metni almak için bu bağlantı Neon Reader’a gönderilir.'),'import-privacy'));
        }
        importButton = withIcon(articleButton(text('Import full text','Tam metni al'), () => editArticle(item,true)),'download');
        importButton.className = item.body ? 'import-text' : 'import-text primary';
        if (item.body.length < 240) actions.append(importButton);
      }
    }
    if (!item.body) actions.append(articleButton(text('Add text','Metin ekle'), () => editArticle(item)));
    const study = withIcon(articleButton(text('Study article','Makale çalış'), () =>
      openArticleStudy({source:item.title, sourceURL:url, articleId:item.id, context:item.body})),'cards');
    if(item.body.trim()){
      const depth=withIcon(articleButton(text('Read by depth','Derinlemesine oku'),()=>depthArticle(item.id)),'sliders');
      depth.className='article-depth';
      depth.setAttribute('aria-haspopup','dialog');
      actions.append(depth);
    }
    if (item.body) actions.append(study);
    actions.append(Trails.button({kind:'article',id:item.id}),shelfGalaxyAction({kind:'article',id:item.id}));
    row.append(actions);
    if (item.highlights?.length) row.append(highlightsPanel(item));
    const marks = articleMarks(item);
    if (marks) row.append(marks);
    const more = node('details',null,'shelf-more');
    more.append(withIcon(node('summary',text('Manage','Yönet')),'more'));
    const controls = node('div',null,'shelf-actions');
    if (!item.body) controls.append(study);
    if (importButton && !importButton.parentNode) controls.append(importButton);
    controls.append(articleButton(text('Collection','Koleksiyon'),()=>folders.edit(item)));
    controls.append(idea(item));
    if (count(item.body)) controls.append(articleButton(text('Reading queue','Okuma sırası'),()=>ReadingQueue.open(item)));
    controls.append(articleButton(item.finished ? text('Mark unread','Okunmadı olarak işaretle') :
      text('Mark finished','Bitirildi olarak işaretle'), () => revise(item,{finished:!item.finished,position:0})));
    if (account?.email()) {
      const identity = account.email();
      const session = account.sessionVersion();
      controls.append(articleButton(text('Copy article to account','Makaleyi hesaba kopyala'), async button => {
        if (!confirm(text(
          `Copy “${item.title}” to ${identity}? This sends the title, link, article text and language. An existing copy is kept.`,
          `“${item.title}” ${identity} hesabına kopyalansın mı? Başlık, bağlantı, makale metni ve dil gönderilir. Mevcut kopya korunur.`))) return;
        await accountAction(button,async () => {
          const current = savedTexts().find(a => a.id === item.id);
          if (!button.isConnected) return;
          if (account.email() !== identity || account.sessionVersion() !== session ||
              !current || ['updated','title','url','body','language'].some(k => current[k] !== item[k])) {
            $('account-status').textContent = text('The article or account changed. Reopen the library before copying.',
              'Makale veya hesap değişti. Kopyalamadan önce kitaplığı yeniden aç.');
            return;
          }
          await account.add({...current,url:current.url || ''});
          if (!button.isConnected || account.email() !== identity || account.sessionVersion() !== session) return;
          button.textContent = text('In account','Hesapta');
          $('account-refresh')?.click();
        });
        if (button.isConnected && $('account-status')?.textContent) {
          $('account-tools').open = true;
          $('account-status').scrollIntoView({block:'nearest'});
        }
      }));
      more.append(node('p',text('Copying keeps any existing account copy. Use account sync for later changes and highlights.',
        'Kopyalama, hesaptaki mevcut kopyayı korur. Sonraki değişiklikler ve vurgular için hesabını eşitle.'),'hint'));
    }
    controls.append(articleButton(text('Delete local copy','Yerel kopyayı sil'),()=>removeArticle(item)));
    more.append(controls);
    row.append(more);
    return row;
  }

  function draw(focusedId) {
    const open = new Set([...shelf.querySelectorAll('.shelf-highlights[open]')].map(el => el.parentElement.id));
    const articles = savedTexts().filter(item=>item.language === language);
    folders.refresh();
    const groups=folders.get(), wpm=speedEstimate();
    const results = ArticleShelf.select(articles,language,filter.value,query.value).filter(a=>
      (!folders.filter.value || groups[a.id]===folders.filter.value) &&
      timeFits(count(a.body.slice(a.finished?0:a.position||0)),wpm,duration.value));
    duration.parentElement.hidden=!articles.length;
    const total = articles.length;
    const top = panel.querySelector('.shelf-top');
    panel.querySelector('.shelf-tools').hidden = !total;
    panel.querySelector('.shelf-info').hidden = !total && !weak.length;
    $('shelf-count').textContent = text('On this device','Bu cihazda') + ' · ' + results.length + ' / ' + total;
    if (total && saveButton.parentElement !== top) top.append(saveButton);
    shelf.replaceChildren();
    for (const item of results) {
      const row = article(item);
      if (open.has(row.id) && item.highlights?.length) row.querySelector('.shelf-highlights').open = true;
      shelf.append(row);
    }
    if (!total) {
      const welcome = node('section',null,'shelf-welcome');
      welcome.innerHTML = emptyShelfArt();
      welcome.append(node('h3',text('Start your reading list','Okuma listeni oluştur')),
        node('p',text('Share a link to Neon Reader or paste an article here. Save the text to read and highlight it offline.',
          'Neon Reader ile bir bağlantı paylaş veya makaleni buraya yapıştır. Çevrimdışı okumak ve vurgulamak için metni kaydet.')),
        saveButton);
      shelf.append(welcome);
    } else if (!results.length) {
      const reset = articleButton(text('Clear filters','Filtreleri temizle'), () => {
        filter.value = 'all';
        query.value = '';
        folders.filter.value='';duration.value='all';
        draw();
        query.focus();
      });
      const empty = node('div',null,'shelf-no-match');
      empty.append(node('p',text('No matching articles.','Eşleşen makale yok.')),reset);
      shelf.append(empty);
    }
    if (focusedId) {
      const heading = document.getElementById('article-'+focusedId)?.querySelector('h3');
      (heading || (total ? filter : saveButton)).focus({preventScroll:true});
    }
  }

  // Rabbit Holes offers a paste editor for saved titles. The reader
  // must still explicitly request an import to contact an outside site.
  shelf.addEventListener('add-saved-text',event=>{
    const item=savedTexts().find(a=>a.language===language&&a.id===event.detail&&!a.body.trim());
    if(item)editArticle(item);
  });
  saveButton.onclick = () => editArticle();
  query.oninput = () => draw();
  filter.onchange = () => draw();
  draw();
  const revisit = $('revisit');
  revisit.hidden = !weak.length;
  revisit.ontoggle = () => {
    if (!revisit.open || !revisit.isConnected) return;
    const texts = savedTexts().filter(item=>item.language === language);
    $('recycle').replaceChildren(...weak.map(card => {
      const item = recycle(card,texts);
      return articleButton(card.term + ' · ' + item.title + ' →', () =>
        item.id ? openArticle(item) : practice(item.title,item.body,item.url));
    }));
  };
}

if (typeof module !== 'undefined') module.exports = ArticleShelf;
