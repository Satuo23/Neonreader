'use strict';

const $ = id => document.getElementById(id);
const panel = $('panel');
const modal = $('dialog');
const key = 'neon-reader-history-v1';
const libraryKey = 'neon-reader-library';
const preference = 'neon-reader-language';
let language = 'en';
try { if (localStorage.getItem(preference) === 'tr') language = 'tr'; } catch {}
let records = readRecords();
let view = 'train';
let level = 0;
let selected = 0;
let mode = 'classic';
let pace = 250;
const text = (en, tr) => language === 'tr' ? tr : en;
const unit = () => text('WPM', 'kelime/dk');
const bank = () => banks[language];
const domains = () => [...new Set(bank().map(p => p[0]))];
const deck = () => Words.list(Words.deckKey).filter(c => c && typeof c.term === 'string');
const reviews = () => Words.list(Words.logKey).filter(r => r && Number.isFinite(r.at));
const due = () => deck().filter(c => c.due <= Date.now()).length;
const levels = () => text(['All levels','Everyday','Conversational','Intermediate','Advanced','Academic'],
  ['Tüm seviyeler','Günlük','Akıcı','Orta','İleri','Akademik']);
const modeNames = () => text({classic:'Classic', flow:'Flow', pulse:'Pulse'}, {classic:'Klasik', flow:'Akış', pulse:'Nabız'});
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count = s => s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length || 0;

function readRecords() {
  return Words.list(key).filter(r => r && Number.isFinite(r.wpm));
}
function save(name, value) {
  try { localStorage.setItem(name, JSON.stringify(value)); return true; }
  catch {
    alert(text('Could not save. Check browser storage.', 'Kaydedilemedi. Tarayıcı depolama alanını kontrol et.'));
    return false;
  }
}
function runs(lang = language) {
  return records.filter(r => (r.language || 'en') === lang && !r.practice);
}
function qualifiedRuns(lang = language) {
  return runs(lang).filter(LearningMetrics.valid);
}
function screen(title, html, focus = true) {
  if (typeof Invisible !== 'undefined') Invisible.leaveTrail();
  panel.innerHTML = `<h2 id="panel-title" tabindex="-1">${esc(title)}</h2>${html}`;
  // A read, quiz and its report share one temporary Back entry. Keep the
  // article, answers and timer entirely in the current document.
  if (inSession() && !history.state?.readerSession) pushCurrentView();
  if (focus) {
    $('panel-title').focus({preventScroll:true});
    panel.closest('section').scrollIntoView({block:'start'});
  }
}
function options(items, active) {
  return items.map(([value, label]) =>
    `<option value="${esc(value)}" ${value === active ? 'selected' : ''}>${esc(label)}</option>`).join('');
}
function field(id, title, items, active) {
  return `<label class="field">${title}<select id="${id}">${options(items, active)}</select></label>`;
}

const pages = {
  train:Trails.discover, trail:Trails.render, remember:Trails.remember,
  practice:lobby, map:skillTree, progress:analytics, library, galaxy
};
function inSession() {
  return document.body.matches('.reading,.session') || !!$('article-study-back');
}
function pushCurrentView() {
  history.pushState({readerView:view,readerSession:inSession()},'');
}
function leaveSession() {
  if ($('retry-session')) return confirm(text('Leave this session unsaved?','Kaydetmeden çıkılsın mı?'));
  if (document.body.matches('.session') && $('cancel')) {
    return confirm(text('Leave the quiz and discard your answers?', 'Testten çıkıp yanıtlarını silmek istiyor musun?'));
  }
  if (document.body.matches('.reading') && !$('save-exit')) {
    // Time spent deciding whether to exit must not count as reading.
    const running = $('reader-options').hidden;
    if (running) $('reader-settings').click();
    const leave = confirm(text('Cancel this reading?', 'Bu okuma iptal edilsin mi?'));
    if (!leave && running) $('resume').click();
    return leave;
  }
  return true;
}

let restoringPage = false;
function navigate(page, focus = true) {
  assessmentPassage = null;
  if (!restoringPage) {
    const state = history.state;
    if (state?.readerSession && state.readerView === page) {
      // Explicit cancel/exit consumes the temporary entry just like Back.
      history.back();
    } else if (state?.readerView !== page) {
      if (state?.readerSession || !state?.readerView) history.replaceState({readerView:page},'');
      else history.pushState({readerView:page},'');
    }
  }
  records = readRecords();
  view = page;
  document.documentElement.lang = language;
  document.body.className = page === 'practice' ? 'train practice' : page === 'train' ? 'discover' : page;
  document.title = text('Neon Reader — Read, explore, remember','Neon Reader — Oku, keşfet, hatırla');
  $('language').value = language;
  const review = Study.data();
  readerHeader(language,page,review.ideas+review.words);
  quickButton();
  $('nav').onclick = e => {
    const tab = e.target.closest('[data-view]');
    if (tab) {
      navigate(tab.dataset.view);
      window.scrollTo(0,0);
    }
  };
  $('overview').replaceChildren();
  $('missions').replaceChildren();
  document.querySelector('footer').textContent = text('Progress saved in this browser','İlerlemen bu tarayıcıda saklanır');
  document.querySelector('footer').insertAdjacentHTML('beforeend',betaLinks());
  pages[page](focus && !['train','practice'].includes(page));
  if (['practice','library','map','progress','remember'].includes(page)) Trails.subnav(page);
  if (page==='practice' && focus) { $('today-title')?.focus({preventScroll:true}); window.scrollTo(0,0); }
  if (page === 'train' && focus) {
    if ($('rh-hero-title')) $('rh-hero-title').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
$('language').onchange = event => {
  language = event.target.value;
  try { localStorage.setItem(preference, language); } catch {}
  level = 0;
  selected = recommend();
  navigate(view === 'trail' ? 'train' : view, false);
};
$('settings').onclick = settingsDialog;
document.querySelector('.brand').onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (leaveSession()) navigate('train');
};

function suggestedLevel() {
  return qualifiedRuns().length ? LearningMetrics.suggestedLevel(runs()) : readingPlan()?.level || 1;
}
function recommend(target = suggestedLevel()) {
  return LearningMetrics.recommend(runs(), target, bank(), difficulty[language], skills[language], readingPlan()?.topics);
}
function trainingControls() {
  return `<div class="modes">${Object.entries(modeNames()).map(([id,label]) =>
    `<button data-mode="${id}" aria-pressed="${id === mode}">${glyph(id,18)}${label}</button>`).join('')}</div>
    <div class="pace" id="speed"><input aria-label="${unit()}" type="range" id="pace" min="80" max="600" step="10" value="${pace}"><output for="pace"></output></div>
    <p class="hint" id="mode-help"></p>`;
}
function bindControls() {
  const help = {
    classic: text('Read at your own speed. The timer starts when the text appears.', 'Kendi hızında oku. Metin göründüğünde süre başlar.'),
    flow: text('Follow the moving highlight. Finish when you reach the end.', 'Hareketli vurguyu izle. Sona ulaştığında okumayı bitir.'),
    pulse: text('Read three words at a time. Timing stops after the last group.', 'Her seferinde üç kelime oku. Son gruptan sonra süre durur.')
  };
  function refresh() {
    panel.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    $('mode-help').textContent = help[mode];
    $('speed').hidden = mode === 'classic';
    $('speed').querySelector('output').textContent = pace + ' ' + unit();
    const label = $('mode-baseline');
    if (label) {
      const {baseline} = LearningMetrics.analyse(runs(), mode);
      label.hidden = !baseline;
      label.textContent = baseline ? [modeNames()[mode] + text(' baseline',' başlangıcı'),
        levels()[baseline.level],baseline.wpm+' '+unit(),baseline.score+'/2'].filter(Boolean).join(' · ') : '';
    }
  }
  panel.querySelector('.modes').onclick = e => {
    const choice = e.target.closest('[data-mode]');
    if (choice) mode = choice.dataset.mode;
    refresh();
  };
  $('pace').oninput = e => { pace = Number(e.target.value); refresh(); };
  refresh();
}
function lobby(focus) {
  const past = qualifiedRuns();
  const rec = recommend();
  todayOverview(rec);
  Studio.today();
  courseResume();
  renderPlanPrompt();
  const available = bank().map((_,i)=>i).filter(i=>!level || difficulty[language][i] === level);
  const names = [...new Set(available.map(i => bank()[i][0]))];
  const currentDomain = bank()[selected][0];
  const passagesHere = available.filter(i => bank()[i][0] === currentDomain);
  const readTitles = new Set(past.map(r=>r.title));
  screen(text('Reading session','Okuma oturumu'), `
    <div class="controls">
    ${field('level',text('Difficulty','Zorluk'),levels().map((l,i)=>[i,i ? i+' · '+l : l]),level)}
    ${field('domain',text('Domain','Alan'),names.map(d=>[d,d]),currentDomain)}
    ${field('text',text('Passage','Metin'),passagesHere.map(i=>[i,(readTitles.has(bank()[i][1])?'✓ ':'')+bank()[i][1]]),selected)}
    </div>
    <div class="session-choice"><span id="length"></span>
    <button id="recommend" class="link">${text('Suggested','Önerilen')} · ${levels()[difficulty[language][rec]]} · ${bank()[rec][1]} →</button></div>
    <div id="lesson-goal" hidden></div>
    <div class="session-mode">${text('Reading mode','Okuma modu')}</div>
    ${trainingControls()}
    <div class="practice-actions"><button class="primary" id="start">${glyph('timer',18)}${text('Start timed read','Süreli okumaya başla')}</button>
    <button id="depth-start" aria-haspopup="dialog">${glyph('sliders',18)}${text('Read by depth','Derinlemesine oku')}</button></div>
    <p class="hint baseline" id="mode-baseline" hidden></p>`,focus);
  $('panel-title').insertAdjacentHTML('afterbegin',glyph('sliders',21));
  const heading = document.createElement('div');
  heading.className = 'reading-heading';
  $('panel-title').before(heading);
  heading.append($('panel-title'));
  heading.insertAdjacentHTML('beforeend',`<div class="reading-options"><button id="open-courses" aria-haspopup="dialog">
    ${glyph('map',17)}${text('Courses','Kurslar')}</button>
    <button id="search-home" aria-haspopup="dialog">${glyph('search',17)}${text('Search all','Tümünde ara')}</button>
    <button id="browse-readings" aria-haspopup="dialog">
    ${glyph('book',17)}${text(`Browse ${bank().length} readings`,`${bank().length} metne göz at`)}</button></div>`);
  $('search-home').onclick = () => openLibrarySearch();
  $('browse-readings').onclick = () => browseReadings();
  $('open-courses').onclick = () => openCourses();
  function showLength() {
    $('recommend').hidden = selected === rec;
    const goal = $('lesson-goal');
    const path = coursePaths().find(p=>p.lessons.some(l=>l.title===bank()[selected][1]));
    goal.hidden = !path;
    if (path) {
      const lesson = path.lessons.find(l=>l.title===bank()[selected][1]);
      goal.innerHTML = `<button class="link" aria-haspopup="dialog">${glyph(path.icon,18)}${path.name} · ${lesson.number}/${path.lessons.length}</button>
        <span>${esc(lesson.objective)}</span>`;
      goal.firstElementChild.onclick = () => openCourses(path.id);
    }
    $('length').textContent = levels()[difficulty[language][selected]] + ' · ' + count(bank()[selected][2]) + text(' words',' kelime');
  }
  showLength();
  $('level').onchange = e => {
    level = Number(e.target.value);
    if (level) selected = recommend(level);
    navigate('practice',false);
    $('level').focus();
  };
  $('domain').onchange = e => {
    selected = available.find(i => bank()[i][0] === e.target.value);
    navigate('practice',false);
    $('domain').focus();
  };
  $('text').onchange = e => { selected = Number(e.target.value); showLength(); };
  $('recommend').onclick = () => choose(rec);
  bindControls();
  $('depth-start').onclick = () => depthPassage(selected);
  $('start').onclick = () => read(bank()[selected], selected);
  dailyMissions();
  renderBackupReminder();
}
function choose(index) {
  selected = index;
  level = 0;
  navigate('practice');
  $('panel-title').focus({preventScroll:true});
  panel.closest('section').scrollIntoView({block:'start'});
}

// Keep the existing bank order and history IDs. Only the browsing list puts
// recent additions first. Picking a result still lets the reader choose a mode.
function browseReadings(category = 'all') {
  const completed = new Set(qualifiedRuns().map(run => run.title));
  const first = newReadingStart[language];
  const readings = bank().map(([domain,title,body],index) => ({
    domain,title,index,words:count(body),level:difficulty[language][index],
    added:index >= first, read:completed.has(title),
    search:(title+' '+domain).toLocaleLowerCase(language)
  })).sort((a,b) => b.added - a.added || a.level - b.level);
  const filters = [
    ['all',text('All','Tümü')],['new',text('New','Yeni')],['unread',text('Unread','Okunmamış')],
    ['long',text('Long reads','Uzun metinler')]
  ];
  const search = text('Search by title or topic','Başlık veya konu ara');
  modal.onclose = null;
  modal.innerHTML = `<div class="reading-heading">
    <h2 id="browse-title" tabindex="-1">${text('Browse readings','Metinlere göz at')}</h2>
    <button id="browse-close">${text('Close','Kapat')}</button>
  </div>
  <div class="browse-tools">
    <input id="browse-query" type="search" aria-label="${search}" placeholder="${search}" maxlength="120" autocomplete="off">
    <select id="browse-level" aria-label="${text('Difficulty','Zorluk')}">${options(levels().map((s,i)=>[i,s]),0)}</select>
    <select id="browse-time" aria-label="${text('Reading time','Okuma süresi')}">${readingTimes()}</select>
  </div>
  <div class="browse-filters" role="group" aria-label="${text('Filter readings','Metinleri filtrele')}">
    ${filters.map(([value,name])=>`<button data-browse="${value}">${name}</button>`).join('')}
    <span id="browse-count" role="status"></span>
  </div>
  <div id="browse-results"></div>`;
  const wpm = Math.max(1,speedEstimate());
  const buttons = [...modal.querySelectorAll('[data-browse]')];
  const list = $('browse-results');
  const matches = {all:()=>true, new:r=>r.added, unread:r=>!r.read, long:r=>r.words>=500};
  function draw() {
    const query = $('browse-query').value.trim().toLocaleLowerCase(language);
    const target = Number($('browse-level').value);
    const visible = readings.filter(r =>
      (!target || r.level === target) && r.search.includes(query) &&
      matches[category](r) && timeFits(r.words,wpm,$("browse-time").value));
    for (const button of buttons) button.setAttribute('aria-pressed',button.dataset.browse === category);
    $('browse-count').textContent = visible.length+' / '+readings.length;
    list.innerHTML = visible.map(r=>`<button class="reading-item" data-passage="${r.index}">
      <span><strong>${esc(r.title)}</strong>
        <small>${esc(r.domain)} · ${levels()[r.level]} · ${r.words} ${text('words','kelime')} · ~${Math.ceil(r.words/wpm)}${text(' min',' dk')}</small></span>
      ${r.read ? `<b>${text('Read','Okundu')}</b>` : r.added ? `<b>${text('New','Yeni')}</b>` : ''}
      ${glyph('next',17)}</button>`).join('') ||
      `<p class="hint">${text('No matches. Try another level or search term.','Sonuç bulunamadı. Başka bir seviye veya kelime dene.')}</p>`;
    list.scrollTop = 0;
  }
  for (const button of buttons) button.onclick = () => { category = button.dataset.browse; draw(); };
  $('browse-query').oninput = $('browse-level').onchange = $('browse-time').onchange = draw;
  $('browse-close').onclick = () => modal.close();
  list.onclick = e => {
    const result = e.target.closest('[data-passage]');
    if (!result) return;
    modal.close();
    choose(Number(result.dataset.passage));
  };
  draw();
  modal.setAttribute('aria-labelledby','browse-title');
  modal.addEventListener('close',()=>modal.removeAttribute('aria-labelledby'),{once:true});
  if (!modal.open) modal.showModal();
  $('browse-title').focus({preventScroll:true});
}

function recycle(card, texts) {
  const term = card.term.toLocaleLowerCase(language);
  const candidates = bank().map(p=>({title:p[1],body:p[2]})).concat(texts.filter(p=>count(p.body)));
  const matchTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp('(?:^|[^\\p{L}\\p{N}])'+matchTerm+'(?=$|[^\\p{L}\\p{N}])','u');
  const matches = candidates.filter(p => p.title !== card.source && pattern.test(p.body.toLocaleLowerCase(language)));
  if (matches.length) return matches[Math.floor(Math.random()*matches.length)];
  const context = typeof card.context === 'string' ? card.context : '';
  const clue = context ? '“' + context + '”' : '';
  const word = '“' + card.term + '”';
  const stories = text([
    `The note tucked inside a borrowed book contained a single expression, ${word}. ${clue} Mina stopped at the window and tried to explain it in her own words. She covered the page and invented a sentence she could use at dinner. Only then did she check the note on the back. It read, “${card.answer}”.`,
    `Our editor had circled ${word} in the first draft. ${clue} The margin held a simple challenge. Could I keep the same meaning if I rewrote the sentence without that expression? I tried twice before opening my notebook. Beside ${word}, I had written “${card.answer}”.`
  ],[
    `Kütüphaneden aldığı kitabın arasından bir not düştü. En üstte ${word} yazıyordu. ${clue} Mina sayfayı kapattı. Bu ifadeyi akşam arkadaşına nasıl anlatacağını düşündü. Kendi örneğini bulduktan sonra kâğıdı çevirdi. Arkasında şu açıklama vardı. “${card.answer}”`,
    `Editörüm ilk taslakta ${word} ifadesinin altını çizmişti. ${clue} Kenara da bir soru yazmıştı. Bu ifadeyi kullanmadan aynı anlamı aktarabilir miydim? İki denemeden sonra defterimi açtım. ${word} için aldığım notu buldum. “${card.answer}”`
  ]);
  return {title:text('Word practice','Kelime çalışması'),body:stories[Math.floor(Math.random()*stories.length)]};
}

selected = recommend();
// Explicit reloads still start on Discover. Back from Cards must also restore
// the last tab in browsers that had discarded the previous document.
const returning = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
const initialView = returning && history.state?.readerView || location.hash.slice(1);
const initialPage = ({discover:'train',read:'library'})[initialView] || initialView;
const firstPage = Object.hasOwn(pages,initialPage) ? initialPage : 'train';
history.scrollRestoration = 'manual';
history.replaceState({readerView:firstPage},'',location.pathname + location.search);
navigate(firstPage,false);
window.addEventListener('popstate', event => {
  const page = event.state?.readerView;
  if (!Object.hasOwn(pages,page)) return;
  // Android normally closes the native dialog before a traversal. The
  // browser toolbar may deliver Back directly while the dialog is open.
  if (modal.open || !leaveSession()) {
    pushCurrentView();
    if (modal.open) {
      if (modal.requestClose) modal.requestClose();
      else if (modal.dispatchEvent(new Event('cancel',{cancelable:true}))) modal.close();
    }
    return;
  }
  restoringPage = true;
  try {
    // Use the reader's own cleanup so timers stop and bookmarks persist.
    if (document.body.matches('.reading')) {
      $('cancel').click();
      // A failed bookmark write can leave the reader open for another try.
      if (document.body.matches('.reading')) return pushCurrentView();
    }
    if (page !== view || inSession()) navigate(page);
  } finally { restoringPage = false; }
});
// Keep ongoing reading, text entry and the account panel intact during sync.
window.addEventListener('neon-sync-received', () => {
  records = readRecords();
  if (inSession()) return;
  if (view === 'library') $('shelf')?.dispatchEvent(new Event('refresh-library'));
  else if (!modal.open && !document.activeElement.matches('input,textarea,select,[contenteditable]')) navigate(view,false);
});
window.addEventListener('pageshow', e => {
  if (!e.persisted || inSession()) return;
  const before = language;
  try { language = localStorage.getItem(preference) === 'tr' ? 'tr' : 'en'; } catch {}
  loadTypography();
  if (language !== before) {
    records = readRecords();
    level = 0;
    selected = recommend();
  }
  navigate(view,false);
});

// GET shares can also be ordinary links to this page. Keep the initial save
// local and wait for a deliberate tap before contacting any publisher.
function receiveSharedArticle() {
  const clean = new URL(location.href);
  const fields = ['title','text','url'];
  if (!fields.some(k=>clean.searchParams.has('share_'+k))) {
    if (initialView.startsWith('ferry-')) storyReflection(initialView);
    if (initialView === 'readings') browseReadings();
    if (initialView === 'discovery') explore();
    if (initialView === 'challenge') explore('week');
    if (initialView === 'courses') openCourses();
    if (initialView === 'longreads') browseReadings('long');
    if (initialView === 'setup') openReadingPlan();
    if (initialView === 'install') {
      settingsDialog();
      $('install').scrollIntoView({block:'center'});
    }
    return;
  }
  const payload = {};
  for (const field of fields) {
    payload[field] = clean.searchParams.get('share_'+field);
    clean.searchParams.delete('share_'+field);
  }
  history.replaceState(null,'',clean);
  const {title,body,url,warning} = ShareContent.prepare(payload);
  const notice = document.createElement('p');
  notice.className = 'share-notice';
  notice.setAttribute('role','status');
  if (!title || (!url && !count(body)) || body.length > 80000 ||
      (warning && /https?:\/\/[^\s/]+@/i.test(body))) {
    navigate('library',false);
    notice.textContent = text('Could not save this share. Use a public link or paste up to 80,000 characters.',
      'Paylaşım kaydedilemedi. Herkese açık bir bağlantı kullan veya en fazla 80.000 karakter yapıştır.');
  } else {
    const articles = savedTexts();
    const item = {title,body,language,...(url ? {url} : {})};
    const existing = ShareContent.duplicate(articles.filter(a=>a.language === language),item);
    const id = existing?.id || crypto.randomUUID();
    if (!existing && !save(libraryKey,[{...item,id,updated:Date.now()},...articles])) return;
    navigate('library',false);
    const row = $('article-'+id);
    if (row) $('shelf').prepend(row);
    notice.textContent = existing ? text('Already in your library.','Zaten kitaplığında.') :
      body ? text('Shared text saved on this device.','Paylaşılan metin bu cihaza kaydedildi.') :
      ArticleImport.publicLink(url) ? text('Link saved. Tap “Import full text” to read offline.','Bağlantı kaydedildi. Çevrimdışı okumak için “Tam metni al”a dokun.') :
        text('Link saved. Use “Add text” to read offline.','Bağlantı kaydedildi. Çevrimdışı okumak için “Metin ekle”yi kullan.');
  }
  panel.querySelector('.shelf-top').after(notice);
}
receiveSharedArticle();
