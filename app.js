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
function screen(title, html, focus = true) {
  panel.innerHTML = `<h2 id="panel-title" tabindex="-1">${esc(title)}</h2>${html}`;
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

function navigate(page, focus = true) {
  records = readRecords();
  view = page;
  document.documentElement.lang = language;
  document.body.className = page;
  document.title = text('Neon Reader — Speed & Comprehension','Neon Reader — Hız ve Anlama');
  $('language').value = language;
  $('settings').textContent = text('Settings','Ayarlar');
  const links = {
    train: text('Today','Bugün'), library: text('Library','Kitaplık'), galaxy: text('Galaxy','Galaksi'),
    map: text('Skill tree','Beceri ağı'), progress: text('Progress','İlerleme')
  };
  $('nav').innerHTML = Object.entries(links).map(([name, title]) =>
    `<button data-view="${name}" ${name === page ? 'aria-current="page"' : ''}>${title}</button>`).join('') +
    `<a class="online" href="./cards/index.html">${text('Cards','Kartlar')}${due() ? ' · '+due() : ''}</a>`;
  $('nav').onclick = e => {
    if (e.target.dataset.view) navigate(e.target.dataset.view);
  };
  $('overview').replaceChildren();
  $('missions').replaceChildren();
  document.querySelector('footer').textContent = text('Progress saved in this browser','İlerlemen bu tarayıcıda saklanır');
  const pages = {train: lobby, map: skillTree, progress: analytics, library, galaxy};
  pages[page](focus && page !== 'train');
  if (page === 'train' && focus) {
    if ($('today-title')) $('today-title').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
$('language').onchange = event => {
  language = event.target.value;
  try { localStorage.setItem(preference, language); } catch {}
  level = 0;
  selected = recommend();
  navigate(view, false);
};
$('settings').onclick = settingsDialog;

function suggestedLevel() {
  const recent = runs().filter(r => r.level && Number.isInteger(r.score));
  const last = recent.at(-1);
  if (!last) return 1;
  const series = recent.slice(-3);
  if (series.length === 3 && series.every(r => r.level === last.level && r.score === 2)) {
    return Math.min(5, last.level + 1);
  }
  if (series.length >= 2 && series.slice(-2).every(r => r.level === last.level && r.score < 2)) {
    return Math.max(1, last.level - 1);
  }
  return last.level;
}
function recommend(target = suggestedLevel()) {
  const attempted = runs().map(r => r.title).reverse();
  const available = bank().map((_,i) => i).filter(i => difficulty[language][i] === target);
  const lastSeen = i => {
    const index = attempted.indexOf(bank()[i][1]);
    return index === -1 ? Infinity : index;
  };
  return available.reduce((best,i) => lastSeen(i) > lastSeen(best) ? i : best);
}
function trainingControls() {
  return `<div class="modes">${Object.entries(modeNames()).map(([id,label]) =>
    `<button data-mode="${id}" aria-pressed="${id === mode}">${label}</button>`).join('')}</div>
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
  }
  panel.querySelector('.modes').onclick = e => {
    if (e.target.dataset.mode) mode = e.target.dataset.mode;
    refresh();
  };
  $('pace').oninput = e => { pace = Number(e.target.value); refresh(); };
  refresh();
}
function lobby(focus) {
  const past = runs();
  const baseline = past.find(r => r.baseline);
  const rec = recommend();
  todayOverview(rec);
  const available = bank().map((_,i)=>i).filter(i=>!level || difficulty[language][i] === level);
  const names = [...new Set(available.map(i => bank()[i][0]))];
  const currentDomain = bank()[selected][0];
  const passagesHere = available.filter(i => bank()[i][0] === currentDomain);
  const readTitles = new Set(past.map(r=>r.title));
  screen(text('Reading session','Okuma oturumu'), `
    ${!past.length ? `<p class="hint">${text('Set your baseline with a comfortable first read and two questions.', 'Başlangıç düzeyini belirlemek için rahatça oku ve iki soruyu yanıtla.')}</p>` : ''}
    <div class="controls">
    ${field('level',text('Difficulty','Zorluk'),levels().map((l,i)=>[i,i ? i+' · '+l : l]),level)}
    ${field('domain',text('Domain','Alan'),names.map(d=>[d,d]),currentDomain)}
    ${field('text',text('Passage','Metin'),passagesHere.map(i=>[i,(readTitles.has(bank()[i][1])?'✓ ':'')+bank()[i][1]]),selected)}
    </div>
    <div class="between"><span id="length"></span>
    <button id="recommend" class="link">${text('Suggested','Önerilen')} · ${levels()[difficulty[language][rec]]} · ${bank()[rec][1]} →</button></div>
    ${trainingControls()}
    <button class="primary" id="start">${text('Start timed read','Süreli okumaya başla')} →</button>
    ${baseline ? `<p class="hint baseline">${text('Baseline','Başlangıç')} · ${baseline.wpm} ${unit()} · ${baseline.score}/2</p>` : ''}`,focus);
  function showLength() {
    $('recommend').hidden = selected === rec;
    $('length').textContent = (selected === rec ? text('Suggested · ', 'Önerilen · ') : '') + levels()[difficulty[language][selected]] + ' · ' + count(bank()[selected][2]) + text(' words',' kelime');
  }
  showLength();
  $('level').onchange = e => {
    level = Number(e.target.value);
    if (level) selected = recommend(level);
    lobby(false);
    $('level').focus();
  };
  $('domain').onchange = e => {
    selected = available.find(i => bank()[i][0] === e.target.value);
    lobby(false);
    $('domain').focus();
  };
  $('text').onchange = e => { selected = Number(e.target.value); showLength(); };
  $('recommend').onclick = () => choose(rec);
  bindControls();
  $('start').onclick = () => read(bank()[selected], selected);
  dailyMissions();
}
function choose(index) {
  selected = index;
  level = 0;
  navigate('train');
  $('panel-title').focus({preventScroll:true});
  panel.closest('section').scrollIntoView({block:'start'});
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
navigate('train',false);
window.addEventListener('pageshow', e => {
  if (!e.persisted || !['train','library','map','progress','galaxy'].includes(document.body.className)) return;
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
  if (!fields.some(k=>clean.searchParams.has('share_'+k))) return;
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
