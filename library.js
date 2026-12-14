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
      if (filter === 'links' && !item.url) return false;
      if (['reading','unread','finished'].includes(filter) && state(item) !== filter) return false;
      if (!term) return true;
      return [item.title, item.body, item.url, ...(item.highlights || []).map(h => h.note)]
        .some(value => value && normal(value).includes(term));
    }).sort((a,b) => order[state(a)] - order[state(b)] || (b.updated || 0) - (a.updated || 0));
  }

  // Re-read the whole collection on each save. A stale edit should never overwrite
  // a more recent bookmark or another tab's note.
  function update(items, original, fields, now) {
    const index = items.findIndex(item => item.id === original.id);
    if (index < 0 || items[index].updated !== original.updated) return null;
    const result = items.slice();
    if (fields === null) result.splice(index, 1);
    else result[index] = {...items[index], ...fields, updated:Math.max((original.updated || 0) + 1, now)};
    return result;
  }
  return {state, select, update};
})();

function savedTexts() {
  return Words.list(libraryKey).filter(p => p && typeof p.body === 'string' && typeof p.title === 'string');
}

function practice(title,body,url) {
  read([text('Practice','Alıştırma'),title,body],null,NeonAccount.articleURL(url));
}

function openArticle(item) {
  const current = savedTexts().find(p => p.id === item.id);
  if (!current || !count(current.body)) return navigate('library');
  read([text('Practice','Alıştırma'),current.title,current.body],null,NeonAccount.articleURL(current.url),current.id);
}

function library(focus) {
  const accountOpen = $('account-tools')?.open;
  const filters = [
    ['all',text('All articles','Tüm makaleler')], ['reading',text('In progress','Devam edenler')],
    ['unread',text('Unread texts','Okunmamış metinler')], ['favorites',text('Favourites','Favoriler')],
    ['highlights',text('With highlights','Vurgulananlar')], ['links',text('With links','Bağlantısı olanlar')],
    ['finished',text('Finished','Bitirilenler')]
  ];
  const stateLabels = {
    link:text('Link only','Yalnızca bağlantı'), reading:text('In progress','Devam ediyor'),
    unread:text('Unread','Okunmadı'), finished:text('Finished','Bitti')
  };
  screen(text('My library','Kitaplığım'), `
    <div class="shelf-top">
      <button id="save-article" class="primary">+ ${text('Save article','Makale kaydet')}</button>
    </div>
    <details id="account-tools" hidden><summary>${text('Account & sync','Hesap ve eşitleme')}</summary>
      <div id="account-area"></div>
    </details>
    <div class="shelf-tools">
      <input id="shelf-search" type="search" placeholder="${text('Search library','Kitaplıkta ara')}"
        aria-label="${text('Search articles and notes','Makale ve not ara')}">
      <select id="shelf-filter" aria-label="${text('Filter articles','Makaleleri filtrele')}">${options(filters,'all')}</select>
    </div>
    <div class="shelf-info">
      <small id="shelf-count" role="status"></small>
      <details id="shelf-mode"><summary></summary>${trainingControls()}</details>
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
    $('shelf-mode').querySelector('summary').textContent = text('Mode · ','Mod · ') + modeNames()[mode];
  };
  modeName();
  panel.querySelector('.modes').addEventListener('click',modeName);
  const account = bindReadLater($('account-area'));
  $('account-tools').hidden = !account;
  $('account-tools').open = !!accountOpen;

  const shelf = $('shelf');
  const query = $('shelf-search');
  const filter = $('shelf-filter');
  const node = (tag,value,cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value) el.textContent = value;
    return el;
  };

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
    return true;
  }

  function editArticle(item, fetchNow = false) {
    // Reading offsets, notes and study cards belong to the original text.
    // Keep an existing excerpt as its own entry when importing the full page.
    const separate = !!item?.body;
    modal.onclose = null;
    modal.innerHTML = `<form id="paste">
      <h2 ${fetchNow ? 'autofocus tabindex="-1"' : ''}>${fetchNow ? text('Import full text','Tam metni al') :
        item ? text('Add article text','Makale metni ekle') : text('Save article','Makale kaydet')}</h2>
      ${separate ? `<p class="hint">${text('Your existing text will stay in your library. This saves a separate copy.',
        'Mevcut metin kitaplığında kalacak. Bu işlem ayrı bir kopya kaydeder.')}</p>` : ''}
      <label class="field">${text('Title','Başlık')}<input id="title" required maxlength="120"></label>
      <label class="field">${text('Article link (optional)','Makale bağlantısı (isteğe bağlı)')}<input id="article-url" type="url" maxlength="2048"></label>
      <div class="shelf-actions">
        <button type="button" id="fetch-text">${text('Import full text','Tam metni al')}</button>
        <button type="button" id="choose-text">${text('Open file','Dosya aç')}</button>
        <input type="file" id="text-file" accept=".html,.htm,.txt" hidden>
      </div>
      <div id="import-status" role="status"></div>
      <div id="article-feedback" role="alert"></div>
      <label class="field">${text('Article text','Makale metni')}<textarea id="body" rows="6" maxlength="80000"
        placeholder="${text('Paste text or review the imported article here','Metni yapıştır veya alınan makaleyi burada incele')}"></textarea></label>
      <div class="shelf-actions"><button class="primary">${separate ? text('Save a copy','Kopya kaydet') : text('Save to library','Kitaplığa kaydet')}</button>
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
    let pending;
    modal.onclose = () => pending?.abort();
    $('article-cancel').onclick = () => modal.close();
    status.textContent = text('Use a public HTTPS link, an HTML or TXT file, or paste the text.',
      'Herkese açık bir HTTPS bağlantısı kullan, HTML veya TXT dosyası aç ya da metni yapıştır.');
    if (ArticleImport.usesService) {
      status.textContent = text('Import sends the public link to Neon Reader. Files and pasted text stay on this device.',
        'Metni almak için herkese açık bağlantı Neon Reader’a gönderilir. Dosyalar ve yapıştırılan metin bu cihazda kalır.');
    }
    async function loadText(source) {
      feedback.textContent = '';
      if (!source && !ArticleImport.publicLink(linkField.value.trim())) {
        feedback.textContent = text('Use a public HTTPS link without sign-in details.',
          'Giriş bilgisi içermeyen, herkese açık bir HTTPS bağlantısı kullan.');
        return;
      }
      if (content.value.trim() && !confirm(text('Replace the draft in the text box?', 'Metin kutusundaki taslak değiştirilsin mi?'))) return;
      const controls = [fetchButton,fileButton,form.querySelector('.primary')];
      for (const button of controls) button.disabled = true;
      for (const input of [titleField,linkField,content]) input.readOnly = true;
      status.textContent = source ? text('Reading file…','Dosya okunuyor…') :
        text('Looking for article text…','Makale metni aranıyor…');
      pending = new AbortController();
      const timer = setTimeout(() => pending.abort(), ArticleImport.usesService ? 105000 : 15000);
      const waiting = !source && ArticleImport.usesService && setTimeout(() => {
        status.textContent = text('Still loading. The import service can take about a minute to wake up.',
          'Yükleniyor. Metin alma hizmetinin açılması yaklaşık bir dakika sürebilir.');
      }, 9000);
      try {
        const result = source ? await ArticleImport.readFile(source) :
          await ArticleImport.load(linkField.value.trim(),pending.signal);
        if (!modal.open || !form.isConnected) return;
        if (result.title && (!titleField.value.trim() || fetchNow)) titleField.value = result.title;
        if (!titleField.value.trim() && source) titleField.value = source.name.slice(0,120);
        content.value = result.body;
        content.scrollTop = 0;
        status.textContent = count(result.body) + text(' words · Check the beginning and end before saving offline.',
          ' kelime · Çevrimdışı kaydetmeden önce metnin başını ve sonunu kontrol et.');
      } catch {
        status.textContent = '';
        feedback.textContent = source ? text('Choose a readable HTML or TXT file up to 2 MiB and 80,000 characters.',
          'En fazla 2 MiB ve 80.000 karakterlik okunabilir bir HTML veya TXT dosyası seç.') :
          navigator.onLine === false ? text('Offline. Try again when connected, open a file or paste the text.',
            'Çevrimdışısın. Bağlanınca tekrar dene, bir dosya aç veya metni yapıştır.') :
          text('Couldn’t retrieve the article. Some sites restrict access. Open the original and paste the text you can read, or choose a saved file.',
            'Makale alınamadı. Bazı siteler erişimi kısıtlar. Orijinali açıp okuyabildiğin metni yapıştır veya kayıtlı bir dosya seç.');
        if (!source) {
          const link = node('a',text('Open original ↗','Orijinali aç ↗'));
          link.href = ArticleImport.publicLink(linkField.value.trim());
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          feedback.append(' ',link);
        }
      } finally {
        clearTimeout(timer);
        clearTimeout(waiting);
        pending = null;
        for (const button of controls) button.disabled = false;
        for (const input of [titleField,linkField,content]) input.readOnly = false;
      }
    }
    fetchButton.onclick = () => loadText();
    fileButton.onclick = () => file.click();
    file.onchange = () => {
      if (file.files.length) loadText(file.files[0]);
      file.value = '';
    };
    modal.showModal();
    if (fetchNow) loadText();
    else $(item ? 'body' : 'title').focus();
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
        entry.append(node('blockquote',quote));
        if (h.note) entry.append(node('p',h.note));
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
    const fav = articleButton(item.favorite ? '★' : '☆', () => revise(item,{favorite:!item.favorite}));
    fav.className = 'shelf-star';
    fav.setAttribute('aria-label',text('Favourite','Favori')+' · '+item.title);
    fav.setAttribute('aria-pressed',String(!!item.favorite));
    head.append(title,fav);
    const meta = [stateLabels[state]];
    if (item.body) meta.push(count(item.body) + text(' words',' kelime'));
    if (state === 'reading') {
      const remaining = count(item.body.slice(item.position));
      const minutes = Math.max(1,Math.ceil(remaining / speedEstimate()));
      meta.push(text('~'+minutes+' min left','~'+minutes+' dk kaldı'));
      const percent = Math.min(99,Math.max(1,Math.round(100*item.position/item.body.length)));
      meta[0] += ' · '+percent+'%';
    }
    const details = node('small',null,'shelf-meta');
    for (const value of meta) details.append(node('span',value));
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
      const button = articleButton(label, () => openArticle(item));
      if (state === 'reading') button.className = 'primary';
      actions.append(button);
    }
    const url = NeonAccount.articleURL(item.url);
    let importButton;
    if (url) {
      if (ArticleImport.publicLink(url)) {
        const source = new URL(url);
        const address = node('small',source.hostname + source.pathname,'shelf-source');
        address.dir = 'ltr';
        details.after(address);
        if (ArticleImport.usesService && item.body.length < 240) {
          address.after(node('small',text('Import sends this public link to Neon Reader.',
            'Metni almak için bu bağlantı Neon Reader’a gönderilir.'),'import-privacy'));
        }
        importButton = articleButton(text('Import full text','Tam metni al'), () => editArticle(item,true));
        importButton.className = item.body ? 'import-text' : 'import-text primary';
        if (item.body.length < 240) actions.append(importButton);
      }
      const link = node('a',text('Open original ↗','Orijinali aç ↗'));
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.append(link);
    }
    if (!item.body) actions.append(articleButton(text('Add text','Metin ekle'), () => editArticle(item)));
    actions.append(articleButton(text('Study article','Makale çalış'), () =>
      openArticleStudy({source:item.title, sourceURL:url, articleId:item.id, context:item.body})));
    row.append(actions);
    if (item.highlights?.length) row.append(highlightsPanel(item));
    const more = node('details',null,'shelf-more');
    more.append(node('summary',text('Manage','Yönet')));
    const controls = node('div',null,'shelf-actions');
    if (importButton && !importButton.parentNode) controls.append(importButton);
    controls.append(idea(item));
    controls.append(articleButton(item.finished ? text('Mark unread','Okunmadı olarak işaretle') :
      text('Mark finished','Bitirildi olarak işaretle'), () => revise(item,{finished:!item.finished,position:0})));
    if (account?.email()) {
      controls.append(articleButton(text('Copy article to account','Makaleyi hesaba kopyala'), async button => {
        const identity = account.email();
        await accountAction(button,async () => {
          await account.add({...item,url:item.url || ''});
          if (!button.isConnected || account.email() !== identity) return;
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
    controls.append(articleButton(text('Delete local copy','Yerel kopyayı sil'), () => {
      if (confirm(text('Delete this article and its highlights from this device?', 'Bu makale ve vurguları bu cihazdan silinsin mi?'))) {
        revise(item,null);
      }
    }));
    more.append(controls);
    row.append(more);
    return row;
  }

  function draw(focusedId) {
    const open = new Set([...shelf.querySelectorAll('.shelf-highlights[open]')].map(el => el.parentElement.id));
    const articles = savedTexts().filter(item=>item.language === language);
    const results = ArticleShelf.select(articles,language,filter.value,query.value);
    $('shelf-count').textContent = text('On this device','Bu cihazda') + ' · ' + results.length + ' / ' + articles.length;
    shelf.replaceChildren();
    for (const item of results) {
      const row = article(item);
      if (open.has(row.id) && item.highlights?.length) row.querySelector('.shelf-highlights').open = true;
      shelf.append(row);
    }
    if (!results.length) {
      const message = articles.length ? text('No matching articles. Try a different filter.', 'Eşleşen makale yok. Başka bir filtre dene.') :
        text('Save a link, import an article or paste text to read and highlight offline.',
          'Çevrimdışı okuyup vurgulamak için bağlantı kaydet, makale al veya metin yapıştır.');
      shelf.append(node('p',message,'hint'));
    }
    if (focusedId) {
      const heading = document.getElementById('article-'+focusedId)?.querySelector('h3');
      (heading || filter).focus({preventScroll:true});
    }
  }

  $('save-article').onclick = () => editArticle();
  query.oninput = () => draw();
  filter.onchange = () => draw();
  draw();
  const weak = deck().filter(c => c.kind !== 'concept' && (!c.language || c.language === language) && ['again','hard'].includes(c.rating));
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
