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
    train: text('Train','Çalış'), map: text('Skill tree','Beceri ağı'),
    progress: text('Progress','İlerleme'), library: text('Library','Kitaplık')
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
  const pages = {train: lobby, map: skillTree, progress: analytics, library};
  pages[page](focus);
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
  const best = past.reduce((n,r) => r.correct && (!r.mode || r.mode === 'classic') ? Math.max(n,r.wpm) : n,0);
  const baseline = past.find(r => r.baseline);
  const explored = new Set(past.map(r => r.domain)).size;
  const rec = recommend();
  const rank = rankInfo();
  $('overview').innerHTML = `<section class="hero">
    <div><p class="eyebrow">${rank.name} · ${rank.xp} XP</p>
    <h1>${text('Read faster.','Daha hızlı oku.')}<br><em>${text('Keep the meaning.','Anlamı kaçırma.')}</em></h1>
    <div class="rank-track"><progress max="${rank.span}" value="${rank.value}"></progress>
    <small>${rank.next}</small></div></div>
    <div class="orb" aria-hidden="true"><div class="ring"><span>NR</span></div></div></section>
    <div class="dashboard">
    <div><small>${text('Best classic · 2/2','Klasik rekoru · 2/2')}</small><strong id="best">${best || '—'}</strong><span>${unit()}</span></div>
    <div><small>${text('Quiz runs','Testli okuma')}</small><strong id="runs">${past.length}</strong></div>
    <div><small>${text('Domains','Alanlar')}</small><strong id="domains">${explored}</strong><span>/ 15</span></div></div>`;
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
}

function savedTexts() {
  return Words.list(libraryKey).filter(p => p && typeof p.body === 'string' && typeof p.title === 'string');
}
function library(focus) {
  const texts = savedTexts().filter(p => p.language === language);
  const weak = deck().filter(c => (!c.language || c.language === language) && ['again','hard'].includes(c.rating));
  screen(text('Personal library','Kişisel kitaplık'), `
    <p class="hint">${text('Practice with your own texts. These runs measure speed without a quiz.', 'Kendi metinlerinle çalış. Bu okumalar hızını testsiz ölçer.')}</p>
    <div id="account-area"></div>
    <form id="paste">
    <label class="field">${text('Title','Başlık')}<input id="title" required maxlength="120"></label>
    <label class="field">${text('Article link (optional)','Makale bağlantısı (isteğe bağlı)')}<input id="article-url" type="url" maxlength="2048"></label>
    <label class="field">${text('Paste text to read inside Neon Reader (optional)','Neon Reader’da okumak için metin yapıştır (isteğe bağlı)')}<textarea id="body" rows="5" maxlength="80000"></textarea></label>
    <button class="primary">${text('Save to library','Kitaplığa kaydet')}</button></form>
    ${trainingControls()}
    <div id="shelf"></div>
    <h3>${text('Words to revisit','Pekiştirilecek kelimeler')}</h3>
    <p class="hint">${text('Rate a card Again or Hard to find it in another reading.', 'Başka bir metinde çalışmak için bir karta Tekrar veya Zor puanı ver.')}</p>
    <div id="recycle"></div>`,focus);
  bindControls();
  $('paste').onsubmit = e => {
    e.preventDefault();
    const title = $('title').value.trim();
    const body = $('body').value.trim();
    const rawURL = $('article-url').value.trim();
    const url = NeonAccount.articleURL(rawURL);
    if (rawURL && !url) return alert(text('Enter a valid HTTP or HTTPS link.', 'Geçerli bir HTTP veya HTTPS bağlantısı gir.'));
    if (!title || (!count(body) && !url)) return alert(text('Enter a title and either an article link or text.', 'Başlık ve makale bağlantısı ya da metin gir.'));
    const saved = {id:crypto.randomUUID(),title,body,language,...(url ? {url} : {})};
    if (save(libraryKey,[saved,...savedTexts()])) {
      library(false);
      $('shelf').scrollIntoView({block:'center'});
    }
  };
  const account = bindReadLater($('account-area'));
  for (const item of texts) {
    const row = articleRow(item);
    if (account?.email()) row.append(articleButton(text('Sync to account','Hesaba aktar'), (button) =>
      accountAction(button, async () => {
        await account.add({...item,url:item.url || ''});
        button.textContent = text('Saved to account','Hesaba kaydedildi');
        $('account-refresh')?.click();
      })));
    row.append(articleButton(text('Delete local copy','Yerel kopyayı sil'), () => {
      if (confirm(text('Delete this local article?', 'Bu yerel makale silinsin mi?')) && save(libraryKey,savedTexts().filter(p=>p.id !== item.id))) library(false);
    }));
    $('shelf').append(row);
  }
  for (const card of weak) {
    const item = recycle(card,texts);
    const button = document.createElement('button');
    button.textContent = card.term + ' · ' + item.title + ' →';
    button.onclick = () => practice(item.title,item.body,item.url);
    $('recycle').append(button);
  }
}
function practice(title,body,url) {
  read([text('Practice','Alıştırma'),title,body],null,NeonAccount.articleURL(url));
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
  if (!e.persisted || !['train','library','map','progress'].includes(document.body.className)) return;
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
