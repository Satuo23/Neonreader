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
    imported: 'Deck imported.', error: 'Choose a valid Neon Reader deck file.',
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
    imported: 'Kartlar içe aktarıldı.', error: 'Geçerli bir Neon Reader kart dosyası seç.',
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
    log.push({at: Date.now(), id: card.id, rating, language: card.language || language.value});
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
  review.append(answer, choices);
}

get('export').onclick = () => {
  try {
    const data = JSON.stringify({format: storageKey, cards: readDeck()});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
    link.download = 'neon-reader-cards.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } catch {
    notify(t.storage);
  }
};

get('import').onclick = () => get('file').click();
get('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const data = JSON.parse(await file.text());
    if (data.format !== storageKey || !Array.isArray(data.cards) || !data.cards.every(valid)) {
      return notify(t.error);
    }
    const saved = await changeDeck(deck => {
      const byId = new Map(deck.map(card => [card.id, card]));
      for (const imported of data.cards) {
        const existing = byId.get(imported.id);
        if (!existing || existing.updated < imported.updated) byId.set(imported.id, imported);
      }
      deck.length = 0;
      for (const card of byId.values()) deck.push(card);
      return true;
    });
    if (saved) {
      render();
      notify(t.imported);
    }
  } catch {
    notify(t.error);
  }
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
if (extension) get('home').removeAttribute('href');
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
