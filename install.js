'use strict';

let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => { installPrompt = null; });

function settingsDialog() {
  const themeNames = text(['Cyberpunk Purple','Arctic Cyan','Matrix Green','AMOLED Black','Paper'],
    ['Siberpunk moru','Buz mavisi','Matrix yeşili','AMOLED siyahı','Kâğıt']);
  modal.innerHTML = `<div class="between"><h2>${text('Settings','Ayarlar')}</h2>
    <button id="close">${text('Done','Bitti')}</button></div>
    ${field('theme',text('Theme','Tema'),Words.themes.map((name,i)=>[name,themeNames[i]]), document.documentElement.dataset.theme)}
    <div class="actions">
      <button id="open-plan">${glyph('target',18)}${text('Reading plan','Okuma planı')}</button>
      ${articleAccount ? `<button id="open-account">${text('Account & sync','Hesap ve eşitleme')}</button>` : ''}
    </div>
    <p id="account-mode" class="hint"></p>
    <h3>${text('Learning backup','Öğrenme yedeği')}</h3>
    <p><a href="./cards/index.html#transfer">${text('Export or restore learning data','Öğrenme verilerini dışa aktar veya geri yükle')}</a></p>
    <details id="privacy"><summary>${text('Privacy and storage','Gizlilik ve depolama')}</summary>
      <p class="hint">${text('Clearing site data removes your local copies. Drafts stay in this browser and are excluded from backups. Save them to your library before exporting. Keep backups private because they can include articles and notes.',
        'Site verilerini temizlediğinde yerel kopyalar silinir. Taslaklar yalnızca bu tarayıcıda saklanır ve yedeğe alınmaz. Dışa aktarmadan önce taslaklarını kitaplığına kaydet. Yedeklerde makaleler ve notlar bulunabileceği için dosyaları gizli tut.')}</p>
      <p class="hint">${text('The glossary works on this device. If you choose Look up for a missing word, it goes to Free Dictionary for English or TDK for Turkish.',
        'Yerleşik sözlük cihazında çalışır. Burada bulunmayan bir kelime için Sözlük düğmesine dokunursan kelime İngilizcede Free Dictionary’ye, Türkçede TDK’ye gönderilir.')}</p>
      <p class="hint">${typeof ArticleImport === 'undefined' ? '' : ArticleImport.usesService ?
        text('Import full text sends the public URL to Neon Reader’s import service.',
          'Tam metni al düğmesi herkese açık bağlantıyı Neon Reader’ın metin alma hizmetine gönderir.') :
        text('Import full text requests the page directly from its publisher.',
          'Tam metni al düğmesi sayfayı doğrudan yayıncıdan ister.')}
        ${text('Android shares can include the link and text in the page address. The site host may receive them before offline mode is active.',
          'Android’de paylaştığın bağlantı ve metin sayfa adresinde yer alabilir. Çevrimdışı mod etkinleşmeden önce bu bilgiler siteyi barındıran sunucuya ulaşabilir.')}</p>
    </details>
    <h3>${text('Install Neon Reader','Neon Reader’ı yükle')}</h3>
    <p id="offline" class="hint" role="status"></p>
    <button id="retry-offline" hidden>${text('Retry offline setup','Çevrimdışı kurulumu yeniden dene')}</button>
    <div id="install"></div>
    <h3>${text('Review reminders','Tekrar hatırlatıcıları')}</h3>
    <p class="hint">${text('Import a daily reminder into your calendar for alerts even when the app is closed.','Uygulama kapalıyken de bildirim almak için günlük hatırlatıcıyı takvimine aktar.')}</p>
    <div class="actions"><input type="time" id="time" value="18:00" required aria-label="${text('Time','Saat')}">
    <button id="calendar">${text('Download calendar event','Takvim etkinliğini indir')}</button></div>
    <p class="hint">${text('While Neon Reader is open, optional alerts check for due cards once a day after your chosen time.', 'Neon Reader açıkken seçtiğin saatten sonra günde bir kez zamanı gelen kartlar için bildirim alabilirsin.')}</p>
    <button id="notify"></button><p id="notify-status" role="status"></p>
    ${betaLinks()}`;
  modal.onclose = null;
  modal.showModal();
  $('close').onclick = () => modal.close();
  $('open-plan').onclick = () => { modal.close(); openReadingPlan(); };
  $('account-mode').textContent = articleAccount?.email() ||
    (articleAccount ? text('Sign in only if you want to sync.','Yalnızca eşitlemek istersen giriş yap.') :
      text('This beta saves data in your browser. Use a backup to move to another device.',
        'Bu beta sürümü verilerini tarayıcında saklar. Başka bir cihaza aktarmak için yedek kullan.'));
  if ($('open-account')) $('open-account').onclick = () => {
    modal.close();
    navigate('library');
    const tools = $('account-tools');
    tools.open = true;
    tools.querySelector('summary').focus({preventScroll:true});
    tools.scrollIntoView({block:'center'});
  };
  $('theme').onchange = e => {
    Words.theme(e.target.value);
    save(Words.themeKey,e.target.value);
  };
  offlineSetup.render();
  $('retry-offline').onclick = offlineSetup.start;
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
    $('install').textContent = text('Running as an app','Uygulama olarak çalışıyor');
  } else if (installPrompt) {
    $('install').innerHTML = `<button class="primary">${text('Install','Yükle')}</button>`;
    $('install').firstChild.onclick = async () => {
      const pending = installPrompt;
      installPrompt = null;
      await pending.prompt();
      modal.close();
    };
  } else {
    $('install').textContent = text('Choose Install or Add to Home Screen in your browser menu. On iPhone use Safari → Share → Add to Home Screen.',
      'Tarayıcı menüsünden Yükle veya Ana ekrana ekle seçeneğini kullan. iPhone’da Safari → Paylaş → Ana Ekrana Ekle.');
  }
  const time=$('time');
  const preferred=Words.load('nr-reminder-time');
  if(/^([01]\d|2[0-3]):[0-5]\d$/.test(preferred)) time.value=preferred;
  time.onchange=()=>{if(time.reportValidity()) save('nr-reminder-time',time.value);};
  $('calendar').onclick = downloadCalendar;
  const notices = $('notify');
  const update = () => {
    notices.textContent = Words.load('nr-notify') ? text('Disable alerts','Bildirimleri kapat') : text('Enable alerts','Bildirimleri aç');
  };
  update();
  notices.onclick = async () => {
    if (Words.load('nr-notify')) save('nr-notify',false);
    else if ('Notification' in window && 'serviceWorker' in navigator && await Notification.requestPermission() === 'granted') {
      save('nr-notify',true);
      checkReminder();
    } else $('notify-status').textContent = text('Notifications unavailable. Use the calendar option.', 'Bildirimler kullanılamıyor. Takvim seçeneğini kullan.');
    update();
  };
}

function downloadCalendar() {
  const clock = $('time');
  if (!clock.reportValidity()) return;
  const now = new Date();
  const start = new Date();
  const [hour,minute] = clock.value.split(':').map(Number);
  start.setHours(hour,minute,0,0);
  if (start <= now) start.setDate(start.getDate()+1);
  const two = n => String(n).padStart(2,'0');
  const stamp = now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  const date = start.getFullYear()+two(start.getMonth()+1)+two(start.getDate());
  const title = text('Review Neon Reader flashcards','Neon Reader kartlarını tekrar et');
  const data = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Neon Reader//Study//EN',
    'BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@neonreader','DTSTAMP:'+stamp,
    'DTSTART:'+date+'T'+two(hour)+two(minute)+'00','DURATION:PT10M','RRULE:FREQ=DAILY',
    'SUMMARY:'+title,'URL:'+new URL('./cards/index.html',location.href).href,
    'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+title,
    'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}));
  link.download = 'neon-reader.ics';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}

async function checkReminder() {
  if (!Words.load('nr-notify') || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now=new Date();
  const time=Words.load('nr-reminder-time')||'18:00';
  if(now.toTimeString().slice(0,5)<time) return;
  const today = now.toDateString();
  if (Words.load('nr-reminded') === today) return;
  const count = Words.list(Words.deckKey).filter(c=>c?.due <= Date.now()).length;
  if (!count) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const body = document.documentElement.lang === 'tr' ? count+' kart tekrar için hazır.' : 'Flashcards due · '+count;
    await registration.showNotification('Neon Reader',{body,tag:'neon-review',icon:new URL('icon-192.png',registration.scope).href});
    localStorage.setItem('nr-reminded',JSON.stringify(today));
  } catch {}
}

// register() can resolve before a required asset fails. In that case
// serviceWorker.ready can stay pending forever, so observe the install itself.
const offlineSetup = (() => {
  const script = new URL('sw.js',document.currentScript.src);
  let state = 'unsupported', attempt, timer, reminders;
  function render() {
    const status = document.getElementById('offline');
    if (!status) return; // Settings is closed or this is the Cards page.
    const messages = {
      unsupported: ['Offline mode is unavailable in this browser.', 'Bu tarayıcıda çevrimdışı mod kullanılamıyor.'],
      preparing: ['Preparing offline readings and cards…', 'Çevrimdışı okuma ve kartlar hazırlanıyor…'],
      slow: ['Still preparing offline files. Check your connection or retry.',
        'Çevrimdışı dosyalar hâlâ hazırlanıyor. Bağlantını kontrol et veya yeniden dene.'],
      failed: ['Offline setup failed. Check your connection and available storage, then retry.',
        'Çevrimdışı kurulum başarısız oldu. Bağlantını ve boş depolama alanını kontrol edip yeniden dene.'],
      ready: ['Offline readings and flashcards ready.', 'Metinler ve kartlar çevrimdışı kullanıma hazır.']
    };
    status.textContent = text(...messages[state]);
    $('retry-offline').hidden = state !== 'failed' && state !== 'slow';
  }
  async function start() {
    attempt?.abort();
    attempt = new AbortController();
    const {signal} = attempt;
    function update(next) {
      if (signal.aborted) return;
      clearTimeout(timer);
      state = next;
      render();
      if (next === 'ready' && !reminders) {
        checkReminder();
        reminders = setInterval(checkReminder,60000);
      }
    }
    update('preparing');
    timer = setTimeout(() => update('slow'),45000);
    let service;
    const fallback = () => update(service?.controller ? 'ready' : 'failed');
    try {
      service = navigator.serviceWorker;
      const registration = await service.register(script);
      if (signal.aborted) return;
      const worker = registration.installing || registration.waiting || registration.active;
      if (!worker) return fallback();
      const changed = () => {
        if (worker.state === 'activated') update('ready');
        if (worker.state === 'redundant') fallback();
      };
      worker.addEventListener('statechange',changed,{signal});
      changed();
    } catch { fallback(); }
  }
  if ('serviceWorker' in navigator && location.protocol !== 'chrome-extension:') start();
  return {render,start};
})();
