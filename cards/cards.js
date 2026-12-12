'use strict';

const labels = {
  en: {
    title: 'Flashcards', add: '+ New card', word: 'Word or phrase',
    meaning: 'Meaning, translation or example', save: 'Save card', cancel: 'Cancel',
    library: 'All cards', transfer: 'Transfer between devices',
    guide: 'Cards stay in this browser. Export a file, send it to your device and import it there. For the same card, the most recent edit or review wins. Deleted cards can return from an older file.',
    export: 'Export deck', import: 'Import deck', install: 'Get the Chrome extension',
    steps: 'On desktop, unzip the download. At chrome://extensions enable Developer mode and choose Load unpacked. Select the folder containing manifest.json. Highlight a word on a page, right-click and choose Create Neon Reader flashcard. Use the extension icon to review. On phones, paste words here or import a deck.',
    download: 'Download Chrome extension (.zip)', due: 'due', total: 'total',
    empty: 'Add a word and its meaning to start reviewing.',
    next: 'Next review', show: 'Show answer', prompt: 'Recall the meaning',
    again: 'Again', hard: 'Hard', good: 'Good', min: 'min', day: 'd',
    edit: 'Edit', remove: 'Delete', confirm: 'Delete this card?',
    duplicate: 'This word is already in your deck. Edit it under All cards.',
    invalid: 'Enter a word and its meaning.', saved: 'Card saved.',
    storage: 'Unable to save. Check browser storage and try again.',
    stale: 'This card changed in another tab. Check the latest version under All cards.',
    tooLong: 'Selection shortened to 160 characters. Check the word before saving.',
    review: 'Review'
  },
  tr: {
    title: 'Kelime kartları', add: '+ Yeni kart', word: 'Kelime veya ifade',
    meaning: 'Anlam, çeviri veya örnek', save: 'Kartı kaydet', cancel: 'İptal',
    library: 'Tüm kartlar', transfer: 'Cihazlar arasında aktar',
    guide: 'Kartlar bu tarayıcıda saklanır. Dosyayı dışa aktar, diğer cihazına gönder ve orada içe aktar. Aynı kart için en son düzenleme veya tekrar geçerli olur. Eski bir dosya silinen kartları geri getirebilir.',
    export: 'Dışa aktar', import: 'İçe aktar', install: 'Chrome uzantısını edin',
    steps: 'Bilgisayarda ZIP dosyasını aç. chrome://extensions sayfasında Geliştirici modunu etkinleştir ve Paketlenmemiş öğe yükle seçeneğiyle manifest.json dosyasının bulunduğu klasörü seç. Bir sayfada kelimeyi seçip sağ tıkla ve Neon Reader kartı oluştur seçeneğini kullan. Tekrar için uzantı simgesine dokun. Telefonda kelimeleri buraya yapıştırabilir veya kartları içe aktarabilirsin.',
    download: 'Chrome uzantısını indir (.zip)', due: 'tekrar zamanı gelen', total: 'toplam',
    empty: 'Başlamak için bir kelime ve anlamını ekle.',
    next: 'Sonraki tekrar', show: 'Yanıtı göster', prompt: 'Anlamını hatırla',
    again: 'Tekrar', hard: 'Zor', good: 'İyi', min: 'dk', day: 'gün',
    edit: 'Düzenle', remove: 'Sil', confirm: 'Bu kart silinsin mi?',
    duplicate: 'Bu kelime zaten kayıtlı. Tüm kartlar bölümünden düzenleyebilirsin.',
    invalid: 'Kelimeyi ve anlamını gir.', saved: 'Kart kaydedildi.',
    storage: 'Kaydedilemedi. Tarayıcı depolama alanını kontrol edip tekrar dene.',
    stale: 'Kart başka bir sekmede değişti. Tüm kartlar bölümünden son hâlini kontrol et.',
    tooLong: 'Seçim 160 karaktere kısaltıldı. Kaydetmeden önce kontrol et.',
    review: 'Tekrar'
  }
};

const get = id => document.getElementById(id);
const storageKey = Words.deckKey;
const preference = 'neon-reader-language';
const intervals = [1, 3, 7, 14, 30, 60, 120];
const extension = location.protocol === 'chrome-extension:';
if (!extension) {
  const appSupport = document.createElement('script');
  appSupport.src = '../install.js';
  document.head.append(appSupport);
}
const language = get('language');
const editor = get('editor');
const review = get('review');
let cards = [];
let editing = null;
let clearLookup;
function dictionary() {
  clearLookup?.();
  clearLookup = Words.bind(get('term'), get('answer'), get('dictionary'), language.value);
}
let current = null;
let revealed = false;
let timer;
let t;

function notify(message) {
  get('notice').textContent = message;
}

function valid(card) {
  return card && typeof card.id === 'string' && /^[a-f0-9-]{36}$/.test(card.id)
    && typeof card.term === 'string' && card.term.trim() && card.term.length <= 160
    && typeof card.answer === 'string' && card.answer.trim() && card.answer.length <= 1500
    && [card.due, card.updated].every(time => Number.isSafeInteger(time) && time >= 0 && time < 8640000000000000)
    && Number.isInteger(card.level) && card.level >= 0 && card.level < intervals.length;
}

function readDeck() {
  const deck = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (!Array.isArray(deck) || !deck.every(valid)) throw Error('Invalid deck');
  return deck;
}

function writeDeck(deck) {
  localStorage.setItem(storageKey, JSON.stringify(deck));
  cards = deck;
}

// Re-read under a lock so saving from a selection tab preserves other tabs' reviews.
async function changeDeck(change) {
  try {
    const commit = () => {
      const deck = readDeck();
      if (!change(deck)) return false;
      writeDeck(deck);
      return true;
    };
    return navigator.locks ? await navigator.locks.request(storageKey, commit) : commit();
  } catch {
    notify(t.storage);
    return false;
  }
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(label, action, primary = false) {
  const node = element('button', label);
  node.onclick = action;
  node.classList.toggle('primary', primary);
  return node;
}

function row() {
  const node = document.createElement('div');
  node.className = 'bar';
  return node;
}

function localize() {
  t = labels[language.value];
  document.documentElement.lang = language.value;
  if (!editor.hidden) dictionary();
  document.title = 'Neon Reader · ' + t.title;
  document.querySelectorAll('[data-label]').forEach(node => {
    node.textContent = t[node.dataset.label];
  });
  localizeBackup();
  render();
}

function openEditor(card, term = '') {
  editing = card;
  notify('');
  get('library').open = false;
  get('term').value = card ? card.term : term;
  get('answer').value = card ? card.answer : '';
  editor.hidden = false;
  dictionary();
  review.hidden = true;
  get('new').hidden = true;
  get(term ? 'answer' : 'term').focus();
}

function closeEditor() {
  editing = null;
  clearLookup?.();
  editor.hidden = true;
  get('new').hidden = false;
  review.hidden = false;
  render();
}

function sameWord(first, second) {
  return first.trim().normalize().toLowerCase() === second.trim().normalize().toLowerCase();
}

function findVersion(deck, card) {
  const index = deck.findIndex(item => item.id === card.id && item.updated === card.updated);
  if (index < 0) notify(t.stale);
  return index;
}

editor.onsubmit = async event => {
  event.preventDefault();
  const term = get('term').value.trim();
  const answer = get('answer').value.trim();
  if (!term || !answer) return notify(t.invalid);
  const original = editing;
  const saved = await changeDeck(deck => {
    if (deck.some(item => item.id !== original?.id && sameWord(item.term, term))) {
      notify(t.duplicate);
      return false;
    }
    const now = Date.now();
    if (original) {
      const index = findVersion(deck, original);
      if (index < 0) return false;
      deck[index] = {...original, created: original.created || original.updated, term, answer, language: original.language || language.value, updated: now};
    } else {
      deck.push({id: crypto.randomUUID(), created: now, term, answer, language: language.value, updated: now, due: now, level: 0});
    }
    return true;
  });
  if (saved) {
    closeEditor();
    notify(t.saved);
  }
};

function renderLibrary() {
  const list = get('list');
  list.replaceChildren();
  if (!cards.length) list.append(element('p', t.empty));
  for (const card of cards) {
    const item = row();
    const word = element('strong', card.term);
    word.dir = 'auto';
    item.append(word, button(t.edit, () => openEditor(card)), button(t.remove, async () => {
      if (!confirm(t.confirm)) return;
      if (await changeDeck(deck => {
        const index = findVersion(deck, card);
        if (index < 0) return false;
        deck.splice(index, 1);
        return true;
      })) {
        notify('');
        if (editing?.id === card.id) closeEditor();
        else render();
      }
    }));
    list.append(item);
  }
}

async function rate(card, minutes, level, rating) {
  if (await changeDeck(deck => {
    const index = findVersion(deck, card);
    if (index < 0) return false;
    const now = Date.now();
    deck[index] = {...card, created: card.created || card.updated, level, updated: now, due: now + minutes * 60000, rating};
    return true;
  })) {
    const log = Words.list(Words.logKey);
    log.push({eventId: crypto.randomUUID(), at: Date.now(), id: card.id, rating, language: card.language || language.value});
    try {
      localStorage.setItem(Words.logKey, JSON.stringify(log));
      notify('');
    } catch { notify(t.storage); }
    render();
  }
}

function render() {
  clearTimeout(timer);
  const now = Date.now();
  const sorted = [...cards].sort((a,b) => a.due - b.due);
  const due = sorted.filter(card => card.due <= now);
  const next = sorted[due.length];
  if (next) timer = setTimeout(render, Math.min(next.due - now + 10, 2147483647));
  get('counts').textContent = due.length + ' ' + t.due + ' · ' + cards.length + ' ' + t.total;
  if (get('library').open) renderLibrary();
  review.replaceChildren();
  const card = due[0];
  if (current?.id !== card?.id || current?.updated !== card?.updated) revealed = false;
  current = card;
  if (!card) {
    if (!next) review.append(element('p', t.empty));
    else review.append(element('small', t.next), element('p', new Date(next.due).toLocaleString(language.value, {
      dateStyle: 'medium', timeStyle: 'short'
    })));
    return;
  }
  const word = element('h2', card.term);
  word.dir = 'auto';
  review.append(element('small', revealed ? t.review : t.prompt), word);
  if (!revealed) {
    review.append(button(t.show, () => {
      revealed = true;
      notify('');
      render();
      review.querySelector('button').focus();
    }, true));
    return;
  }
  const answer = element('p', card.answer);
  answer.dir = 'auto';
  if (typeof card.context === 'string' && card.context) {
    answer.textContent += '\n\n“' + card.context + '”';
  }
  const choices = row();
  const days = intervals[card.level];
  choices.append(
    button(t.again + ' · 10 ' + t.min, () => rate(card, 10, 0, 'again')),
    button(t.hard + ' · 1 ' + t.day, () => rate(card, 1440, Math.max(0, card.level - 1), 'hard')),
    button(t.good + ' · ' + days + ' ' + t.day, () => rate(card, days * 1440, Math.min(card.level + 1, intervals.length - 1), 'good'), true)
  );
  review.append(answer);
  try {
    const url = new URL(card.sourceURL);
    if (['http:','https:'].includes(url.protocol) && !url.username && !url.password) {
      const link = element('a', card.source || (language.value === 'tr' ? 'Makale' : 'Source article'));
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      review.append(link);
    }
  } catch {}
  review.append(choices);
}

const backupCopy = {
  en: {
    backup:'Export learning backup', restore:'Preview backup restore', heading:'Restore preview',
    invalid:'This is not a supported Neon Reader backup or deck, or it exceeds 32 MiB.',
    unreadable:'Neon Reader could not read local learning data. Nothing was changed.',
    help:'A learning backup includes both languages, flashcards, quiz results, reviews, personal texts and preferences. Keep this file private. Deck-only files still work with the Chrome extension.',
    merge:'Restoring merges with your current data. Newer versions of the same card win. An older file can bring back deleted items.',
    prefs:'Restore preferences from this file', preferenceNames:{language:'Language',theme:'Theme',typography:'Reading typography',reminders:'Review alerts'},
    sections:{cards:'Flashcards',readings:'Readings and comprehension',reviews:'Review history',library:'Personal texts'},
    counts:({added,updated,skipped}) => `${added} added · ${updated} updated · ${skipped} skipped`,
    apply:'Restore now', done:'Restore complete.', none:'No changes to restore.',
    stale:'Local data changed. Review the updated preview before restoring.',
    rollback:'Restore was interrupted and some changes could not be undone. Keep your original backup file.',
    large:'This export exceeds the 32 MiB transfer limit.',
    value:{purple:'Cyberpunk Purple',arctic:'Arctic Cyan',matrix:'Matrix Green',black:'AMOLED Black',paper:'Paper'},
    sizes:['Standard','Large','Extra large'], spaces:['Compact','Standard','Wide'],
    on:'On', off:'Off', unset:'Not set'
  },
  tr: {
    backup:'Öğrenme yedeğini dışa aktar', restore:'Yedeği geri yükle', heading:'Geri yükleme önizlemesi',
    invalid:'Dosya desteklenen bir Neon Reader yedeği veya kart destesi değil ya da 32 MiB sınırını aşıyor.',
    unreadable:'Bu tarayıcıdaki öğrenme verileri okunamadı. Hiçbir değişiklik yapılmadı.',
    help:'Öğrenme yedeği iki dili, kelime kartlarını, test sonuçlarını, tekrarları, kişisel metinleri ve tercihleri içerir. Dosyanı özel tut. Yalnızca kart içeren dosyalar Chrome uzantısıyla da çalışır.',
    merge:'Yedek mevcut verilerinle birleştirilir. Aynı kartın en yeni sürümü kullanılır. Eski dosyalar silinen kayıtları geri getirebilir.',
    prefs:'Bu dosyadaki tercihleri geri yükle', preferenceNames:{language:'Dil',theme:'Tema',typography:'Okuma yazı ayarları',reminders:'Tekrar bildirimleri'},
    sections:{cards:'Kelime kartları',readings:'Okuma ve anlama',reviews:'Tekrar geçmişi',library:'Kişisel metinler'},
    counts:({added,updated,skipped}) => `${added} eklenecek · ${updated} güncellenecek · ${skipped} atlanacak`,
    apply:'Şimdi geri yükle', done:'Geri yükleme tamamlandı.', none:'Geri yüklenecek değişiklik yok.',
    stale:'Yerel veriler değişti. Geri yüklemeden önce güncel önizlemeyi incele.',
    rollback:'Geri yükleme yarıda kaldı ve bazı değişiklikler geri alınamadı. Asıl yedek dosyanı sakla.',
    large:'Dışa aktarılan dosya 32 MiB aktarım sınırını aşıyor.',
    value:{purple:'Siberpunk moru',arctic:'Buz mavisi',matrix:'Matris yeşili',black:'AMOLED siyahı',paper:'Kâğıt'},
    sizes:['Normal','Büyük','Çok büyük'], spaces:['Dar','Normal','Geniş'],
    on:'Açık', off:'Kapalı', unset:'Ayarlanmamış'
  }
};
const copy = () => backupCopy[language.value];
const previewDialog = get('backup-preview');
const includePrefs = get('backup-prefs');
const applyBackup = get('backup-apply');
let pendingBackup;
let backupPlan;
let fileRequest = 0;

function localizeBackup() {
  const c = copy();
  get('backup-help').textContent = c.help;
  get('backup-export').textContent = c.backup;
  get('backup-import').textContent = c.restore;
}

function exportBackup(kind, filename) {
  try {
    const data = LearningBackup.exportData(localStorage, kind);
    const blob = new Blob([data], {type:'application/json'});
    if (blob.size > LearningBackup.maxBytes) return notify(copy().large);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } catch { notify(copy().unreadable); }
}

function preferenceValue(name, value) {
  const c = copy();
  if (value === null) return c.unset;
  if (name === 'language') return value === 'tr' ? 'Türkçe' : 'English';
  if (name === 'reminders') return value ? c.on : c.off;
  if (name === 'theme') return c.value[value];
  return c.sizes[value.size] + ' / ' + c.spaces[value.spacing];
}
function renderBackupPreview(message = '') {
  const c = copy();
  backupPlan = LearningBackup.preview(localStorage, pendingBackup, includePrefs.checked);
  get('backup-heading').textContent = c.heading;
  get('backup-merge').textContent = c.merge;
  get('backup-pref-label').textContent = c.prefs;
  get('backup-cancel').textContent = t.cancel;
  const rows = Object.entries(backupPlan.summary).map(([name, counts]) =>
    element('li', c.sections[name] + ' — ' + c.counts(counts)));
  for (const [name, {before, after}] of Object.entries(backupPlan.changes)) {
    rows.push(element('li', c.preferenceNames[name] + ' — ' +
      preferenceValue(name, before) + ' → ' + preferenceValue(name, after)));
  }
  get('backup-summary').replaceChildren(...rows);
  applyBackup.textContent = c.apply;
  applyBackup.disabled = !Object.keys(backupPlan.writes).length;
  get('backup-status').textContent = message || (applyBackup.disabled ? c.none : '');
}

get('export').onclick = () => exportBackup('deck', 'neon-reader-cards.json');
get('backup-export').onclick = () => exportBackup('full', 'neon-reader-learning-backup.json');
get('import').onclick = get('backup-import').onclick = () => get('file').click();
get('backup-cancel').onclick = () => previewDialog.close();
includePrefs.onchange = () => {
  try { renderBackupPreview(); }
  catch {
    applyBackup.disabled = true;
    get('backup-status').textContent = copy().unreadable;
  }
};
get('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  const request = ++fileRequest;
  notify('');
  let parsed;
  try {
    if (file.size > LearningBackup.maxBytes) throw Error('File too large');
    parsed = LearningBackup.parse(await file.text());
    if (extension && parsed.kind !== 'deck') throw Error('Deck required');
  } catch {
    if (request === fileRequest) notify(copy().invalid);
    return;
  }
  if (request !== fileRequest) return;
  pendingBackup = parsed;
  includePrefs.checked = pendingBackup.kind === 'full';
  get('backup-pref-row').hidden = !includePrefs.checked;
  try {
    renderBackupPreview();
    previewDialog.showModal();
    get('backup-cancel').focus();
  } catch { notify(copy().unreadable); }
};

applyBackup.onclick = async () => {
  applyBackup.disabled = true;
  const plan = backupPlan;
  try {
    const commit = () => previewDialog.open && plan === backupPlan &&
      LearningBackup.restore(localStorage, plan);
    const saved = navigator.locks ? await navigator.locks.request(storageKey, commit) : commit();
    if (!previewDialog.open || plan !== backupPlan) return;
    if (!saved) {
      renderBackupPreview(copy().stale);
      return;
    }
  } catch (error) {
    if (!previewDialog.open) return;
    get('backup-status').textContent = error.code === 'rollback' ? copy().rollback : t.storage;
    applyBackup.disabled = error.code === 'rollback';
    return;
  }
  previewDialog.close();
  if (plan.changes.language) language.value = plan.changes.language.after;
  if (plan.changes.theme) Words.theme(plan.changes.theme.after);
  cards = readDeck();
  if (editing) closeEditor();
  localize();
  notify(copy().done);
};

language.value = navigator.language.startsWith('tr') ? 'tr' : 'en';
try {
  const saved = localStorage.getItem(preference);
  if (saved === 'tr' || saved === 'en') language.value = saved;
  cards = readDeck();
} catch {
  notify(labels[language.value].storage);
}
language.onchange = () => {
  notify('');
  localize();
  try { localStorage.setItem(preference, language.value); } catch { notify(t.storage); }
};
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    try {
      cards = readDeck();
      render();
    } catch { notify(t.storage); }
  }
});
get('new').onclick = () => openEditor(null);
get('cancel').onclick = () => {
  closeEditor();
  notify('');
};
get('library').ontoggle = renderLibrary;
get('install').hidden = extension;
get('full-backup').hidden = extension;
if (extension) get('home').removeAttribute('href');
if (!extension && location.hash === '#transfer') get('transfer').open = true;
localize();

if (extension && location.hash.length > 1) {
  let selection = '';
  try { selection = decodeURIComponent(location.hash.slice(1)).trim(); } catch {}
  history.replaceState(null, '', location.pathname);
  if (selection) {
    const existing = cards.find(card => sameWord(card.term, selection));
    openEditor(existing, selection.slice(0, 160));
    if (selection.length > 160) notify(t.tooLong);
  }
}
