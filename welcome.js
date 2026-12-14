'use strict';

(() => {
  const get = id => document.getElementById(id);
  const language = get('language');
  const preference = 'neon-reader-language';
  const translations = [...document.querySelectorAll('[data-tr]')].map(node=>[node,node.textContent]);
  const buttons = [...get('answers').querySelectorAll('button')];
  get('language-icon').innerHTML = glyph('language',17);
  get('language-arrow').innerHTML = glyph('chevron',14);
  for (const icon of document.querySelectorAll('[data-icon]')) icon.innerHTML = glyph(icon.dataset.icon,18);
  function render() {
    const tr = language.value === 'tr';
    document.documentElement.lang = language.value;
    document.title = tr ? 'Neon Reader · Derinlemesine oku. Net düşün. Daha uzun hatırla.' :
      'Neon Reader · Read deeply. Think clearly. Remember longer.';
    for (const [node,en] of translations) node.textContent = tr ? node.dataset.tr : en;
    for (const button of buttons) button.setAttribute('aria-pressed','false');
    get('explanation').replaceChildren();
  }
  function load() {
    try { language.value = localStorage.getItem(preference) === 'tr' ? 'tr' : 'en'; } catch {}
    render();
  }
  language.onchange = () => {
    try { localStorage.setItem(preference,language.value); } catch {}
    render();
  };
  for (const button of buttons) button.onclick = () => {
    const correct = button.id === 'right';
    for (const option of buttons) option.setAttribute('aria-pressed',String(button === option));
    const tr = language.value === 'tr';
    const heading = document.createElement('strong');
    heading.textContent = correct ? (tr ? 'Doğru. İpucu köpüklerde.' : 'Exactly. The clue is in the wake.') :
      (tr ? 'İskeledeki ayrıntıya tekrar bak.' : 'Look again at the pier.');
    const why = document.createElement('p');
    why.textContent = correct ?
      (tr ? 'Vapur yeni ayrılmıştı. Saat ileri gidince evden erken çıkıyorlardı. Oğlu saati düzeltince o fazladan on dakikayı kaybettiler.' :
        'The ferry had just left. The fast clock gave them a head start. By fixing it, her son took those ten minutes away.') :
      (tr ? 'Vapur onlardan önce ayrıldı. Saat on dakika ileride olsaydı ne değişirdi?' :
        'The ferry left before they arrived. What would have changed if the clock had still been ten minutes fast?');
    get('explanation').replaceChildren(heading,why);
  };
  load();
  window.addEventListener('pageshow',e => { if (e.persisted) load(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
