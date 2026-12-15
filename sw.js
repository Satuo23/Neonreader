const cacheName = 'neon-reader-v6.5-ventra-1';
// The desktop extension ZIP is a separate, on-demand download. Only files
// needed to run the offline reader belong in this atomic installation.
const assets = [
  'organizer.js','organizer.css','find.js','find.css','resume.css','account-tools.css',
  'studio.js','studio.css','focus.js','discovery.js','discovery-data.js','universe.js','monthly.js',
  'courses/psychology.js','courses/economics.js','courses/neuroscience.js','courses/philosophy.js','courses/systems.js','courses/catalog.js',
  'immersion.js','immersion.css','insights.js','courses.js','learning.css',
  'onboarding.js','backup-reminder.js','help.html','help.css','help.js','welcome.html','welcome.css','welcome.js',
  'starlight.webp','dashboard.css','cards/interface.js','cards/interface.css','cards/assets/latin.woff2','cards/assets/latin-ext.woff2',
  'index.html','account-config.js','account-api.js','read-later.js','style.css','lab.css','app.js','curriculum.js','reader.js','progress.js',
  'share-content.js','vendor/readability/Readability.js','article-extract.js','article-import.js',
  'library.js','library.css','cloud-sync.js','cloud-sync.css','learning-metrics.js','study.js','article-study.js','study.css','annotations.js',
  'concepts.js','concepts.css','galaxy.js','galaxy.css','cards/review.js',
  'passages.js','extra.js','explanations.js','install.js','manifest.webmanifest','icon-192.png',
  'icon-512.png','cards/index.html','cards/cards.css','cards/theme.css','cards/words.js','cards/backup.js','cards/cards.js'
];
const local = path => new URL(path,self.registration.scope).href;
const urls = new Set(assets.map(local));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(path=>new Request(local(path), {cache:'reload'})));
    // A background reader tab can stay open for days. Only take over after
    // the entire shell is ready. Never reload a reading session or draft.
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys = await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('neon-reader-v') && key!==cacheName).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';
  url.search = '';
  url.hash = '';
  if (!urls.has(url.href)) return;
  event.respondWith((async()=>{
    const cache = await caches.open(cacheName);
    return await cache.match(url.href) || fetch(event.request);
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.openWindow(local('cards/index.html')));
});
