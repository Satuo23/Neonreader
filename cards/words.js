'use strict';

// Shared by the website, passage editor and extension.
const Words = (() => {
  const deckKey = 'neon-reader-cards-v1';
  const logKey = 'neon-reader-reviews-v1';
  const themeKey = 'neon-reader-theme';
  const themes = ['purple', 'arctic', 'matrix', 'black', 'paper'];
  const glossary = {
    en: {
      anchor: ['A fixed point used as a reference.', 'reference point', 'The first price became an anchor.'],
      habitual: ['Done regularly, often without thinking.', 'customary, routine', 'Checking the gate became habitual.'],
      awkward: ['Difficult to handle smoothly.', 'tricky, clumsy', 'She slowed down at the awkward transition.'],
      transition: ['A change from one state to another.', 'shift, change', 'A blue light marked the transition.'],
      forgone: ['Given up in favor of another choice.', 'sacrificed', 'They counted the forgone earnings.'],
      attention: ['The act of focusing on something.', 'focus, concentration', 'The bell caught her attention.'],
      cue: ['A signal that prompts an action.', 'prompt, signal', 'The light was his cue to enter.'],
      linger: ['To stay longer than expected.', 'remain, stay', 'We linger by the river.'],
      rehearsal: ['Practice before a performance.', 'practice', 'The rehearsal ended at noon.'],
      awning: ['A cover projecting over a window or entrance.', 'canopy', 'They waited beneath the awning.']
    },
    tr: {
      dikkat: ['Düşünceyi bir konuya yöneltme.', 'özen, odaklanma', 'Bu iş dikkat ister.'],
      dikkatiniz: ['Bir konuya yönelttiğiniz zihinsel çaba.', 'odağınız', 'Dikkatiniz bir anda dağıldı.'],
      ipucu: ['Bir sorunu çözmeye yardım eden küçük bilgi.', 'işaret, belirti', 'İlk ipucu kapıdaydı.'],
      alışkanlık: ['Tekrar yoluyla yerleşmiş davranış.', 'alışkı, âdet', 'Her gün yürümek alışkanlık oldu.'],
      fincan: ['Sıcak içecekler için kullanılan küçük kap.', 'kahve kabı', 'Masada bir fincan vardı.'],
      mavi: ['Açık bir gökyüzünün rengi.', 'gök rengi', 'Mavi kapı açıldı.'],
      sözcük: ['Dilde anlam taşıyan söz birimi.', 'kelime', 'Bu sözcük nereden geliyor?'],
      gölge: ['Işığın engellendiği yerde oluşan karanlık alan.', 'gölgelik', 'Ağacın altında gölge vardı.'],
      bellek: ['Bilgileri saklama ve hatırlama yetisi.', 'hafıza', 'Bellek zamanla değişir.'],
      anlam: ['Bir sözün veya işaretin anlattığı şey.', 'mana', 'Söz yeni bir anlam kazandı.']
    }
  };

  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function list(key) {
    const value = load(key, []);
    return Array.isArray(value) ? value : [];
  }
  function theme(name) {
    document.documentElement.dataset.theme = themes.includes(name) ? name : 'purple';
  }
  theme(load(themeKey));
  window.addEventListener('storage', event => {
    if (event.key === themeKey) theme(load(themeKey));
  });

  async function lookupOnline(word, lang, signal) {
    const url = lang === 'tr' ? 'https://sozluk.gov.tr/gts?ara=' : 'https://api.dictionaryapi.dev/api/v2/entries/en/';
    const response = await fetch(url + encodeURIComponent(word), {
      signal, referrerPolicy:'no-referrer', credentials:'omit', cache:'no-store'
    });
    if (!response.ok) return [];
    const data = await response.json();
    if (lang === 'tr') {
      const entry = data[0];
      const sense = entry?.anlamlarListe?.[0];
      if (!sense) return [];
      const synonyms = (sense.anlam || '').split(';').slice(1).join(', ');
      return [sense.anlam.split(';')[0], synonyms, sense.orneklerListe?.[0]?.ornek, entry.telaffuz, 'TDK'];
    }
    const entry = data[0];
    const meaning = entry?.meanings?.[0];
    const sense = meaning?.definitions?.[0];
    if (!sense) return [];
    const synonyms = [...new Set([...(meaning.synonyms || []), ...(sense.synonyms || [])])];
    return [sense.definition, synonyms.slice(0,4).join(', '), sense.example,
      entry.phonetic || entry.phonetics?.find(p => p.text)?.text, 'Free Dictionary · Wiktionary'];
  }

  function bind(term, answer, container, lang) {
    const tr = lang === 'tr';
    container.innerHTML = `<div class="word-actions">
      <button type="button" class="lookup">${tr ? 'Sözlük' : 'Look up'}</button>
      <button type="button" class="listen">${tr ? 'Dinle' : 'Listen'}</button></div>
      <small class="provider">${tr ? 'Kelime cihazda yoksa Sözlük düğmesi onu TDK’ye gönderir.' :
        'If a word is missing from the built-in glossary, Look up sends it to Free Dictionary.'}</small>
      <div class="suggestion" role="status"></div>`;
    const box = container.querySelector('.suggestion');
    const listen = container.querySelector('.listen');
    listen.hidden = !('speechSynthesis' in window);
    listen.onclick = () => {
      speechSynthesis.cancel();
      const voice = new SpeechSynthesisUtterance(term.value.trim());
      voice.lang = tr ? 'tr-TR' : 'en-US';
      speechSynthesis.speak(voice);
    };
    let controller;
    function clear() {
      controller?.abort();
      controller = null;
      box.replaceChildren();
    }
    async function search(online) {
      clear();
      const word = term.value.trim();
      if (!word) return;
      const key = word.toLocaleLowerCase(lang).normalize();
      const local = Object.hasOwn(glossary[lang],key) && glossary[lang][key];
      if (!local && !online) return;
      if (!local && navigator.onLine === false) {
        box.textContent = tr ? 'Çevrimdışısın. Anlamı yaz veya bağlanınca yeniden dene.' :
          'You’re offline. Enter the meaning or try again when connected.';
        return;
      }
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => request.abort(), 12000);
      if (!local) box.textContent = tr ? 'Aranıyor…' : 'Looking up…';
      try {
        const [definition, synonyms, example, pronunciation, source] = local ?
          [...local, '', 'Neon Reader'] : await lookupOnline(key, lang, request.signal);
        if (controller !== request || term.value.trim() !== word) return;
        if (!definition) throw Error('No entry');
        const lines = [definition, synonyms && (tr ? 'Yakın anlamlılar · ' : 'Related words · ') + synonyms, example].filter(Boolean);
        box.textContent = [pronunciation, ...lines, source].filter(Boolean).join('\n');
        const use = document.createElement('button');
        use.type = 'button';
        use.textContent = tr ? 'Anlamı kullan' : 'Use meaning';
        use.onclick = () => {
          answer.value = lines.join('\n').slice(0, answer.maxLength);
          answer.focus();
        };
        box.append(use);
      } catch {
        if (request === controller && term.value.trim() === word) {
          box.textContent = tr ? 'Sonuç yok. Kökü dene veya anlamını yaz.' : 'No result. Try the base word or enter your own meaning.';
        }
      } finally { clearTimeout(timeout); }
    }
    term.oninput = () => search(false);
    container.querySelector('.lookup').onclick = () => search(true);
    search(false);
    return clear;
  }
  return {deckKey, logKey, list, load, theme, themeKey, themes, bind};
})();
