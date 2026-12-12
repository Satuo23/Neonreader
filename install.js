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
    <h3>${text('Learning backup','Öğrenme yedeği')}</h3>
    <p><a href="./cards/index.html#transfer">${text('Export or restore learning data','Öğrenme verilerini dışa aktar veya geri yükle')}</a></p>
    <h3>${text('Install Neon Reader','Neon Reader’ı yükle')}</h3>
    <p id="offline" class="hint"></p>
    <div id="install"></div>
    <h3>${text('Review reminders','Tekrar hatırlatıcıları')}</h3>
    <p class="hint">${text('Import a daily reminder into your calendar for alerts even when the app is closed.','Uygulama kapalıyken de bildirim almak için günlük hatırlatıcıyı takvimine aktar.')}</p>
    <div class="actions"><input type="time" id="time" value="18:00" required aria-label="${text('Time','Saat')}">
    <button id="calendar">${text('Download calendar event','Takvim etkinliğini indir')}</button></div>
    <p class="hint">${text('Browser notifications check for due cards once a day while Neon Reader is open.', 'Tarayıcı bildirimleri, Neon Reader açıkken günde bir kez tekrar zamanı gelen kartları kontrol eder.')}</p>
    <button id="notify"></button><p id="notify-status" role="status"></p>`;
  modal.onclose = null;
  modal.showModal();
  $('close').onclick = () => modal.close();
  $('theme').onchange = e => {
    Words.theme(e.target.value);
    save(Words.themeKey,e.target.value);
  };
  const offline = $('offline');
  offline.textContent = text('Offline files require a first visit online.', 'Çevrimdışı kullanım için önce internet bağlantısıyla aç.');
  if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then(()=>{
    offline.textContent = text('Offline readings and flashcards ready.', 'Metinler ve kartlar çevrimdışı kullanıma hazır.');
  });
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
  const today = new Date().toDateString();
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
if ('serviceWorker' in navigator && location.protocol !== 'chrome-extension:') {
  const worker = new URL('sw.js',document.currentScript.src);
  navigator.serviceWorker.register(worker).then(()=>{
    checkReminder();
    setInterval(checkReminder,60000);
  }).catch(()=>{});
}
