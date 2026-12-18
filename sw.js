const cacheName = 'neon-reader-v9.3-investigations-2';
// The desktop extension ZIP is a separate, on-demand download. Only files
// needed to run the offline reader belong in this atomic installation.
const assets = [
  'invisible.js','invisible.css',
  'trail-stories.js','trail-data.js','trail-sources.js','trail.js','trail.css','portal.webp',
  'originals-1.webp','ferry.webp','organizer.js','organizer.css','find.js','find.css','resume.css','account-tools.css',
  'collision.css','collision-sources.js','collision.js','studio.js','studio.css','focus.js','discovery.js','discovery-data.js','universe.js','monthly.js',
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
// Leave the previous episode's cache intact across shell upgrades. Each
// bilingual story has just one public key and an independent in-flight read.
const bookCache = 'neon-originals-1';
const editions = [
  {url:local('originals-1.html'), message:'cache-originals-1',
    sha:'37266c6b052e530be8edbcf17a08f47306df9827de2c64aead17f208c936626c'},
  {url:local('memory-ferry.html'), message:'cache-memory-ferry',
    sha:'ef8236d5928a1d78488c904e3b58379cb2993a59dcdfa547e7e7ae8813839286'}
];
function editionFor(url) {
  if (url.origin!==self.location.origin || (url.search && !/^\?lang=(en|tr)$/.test(url.search))) return;
  return editions.find(item=>item.url===url.origin+url.pathname);
}
async function exactEdition(response,sha) {
  if (response?.status!==200 || !/^text\/html(?:;|$)/i.test(response.headers.get('Content-Type'))) return false;
  const bytes = await response.clone().arrayBuffer();
  const sum = await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(sum)].map(x=>x.toString(16).padStart(2,'0')).join('')===sha;
}
async function loadStory({url,sha}) {
  let cache;
  try {
    cache = await caches.open(bookCache);
    const previous = await cache.match(url);
    if (await exactEdition(previous,sha)) return previous;
  } catch {}
  const response = await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  try {
    if (cache && await exactEdition(response,sha)) await cache.put(url,response.clone());
  } catch {} // A quota error must not interrupt online reading.
  return response;
}
function story(item) {
  if (!item.pending) item.pending=loadStory(item).finally(()=>{item.pending=null});
  return item.pending.then(response=>response.clone());
}
self.addEventListener('message',event=>{
  if (!event.source?.url) return;
  const item=editionFor(new URL(event.source.url));
  if (item && event.data===item.message) event.waitUntil(story(item).catch(()=>{}));
});
function firstVisit(tr){
  const note=tr?'Bu bölümü ilk kez açmak için internete bağlan.':'Connect to the internet to open this episode for the first time.';
  const label=tr?'Neon Reader’a dön':'Back to Neon Reader';
  return new Response(`<!doctype html><html lang="${tr?'tr':'en'}"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Neon Originals</title>
    <body style="max-width:31rem;margin:20vh auto;padding:24px;font:18px/1.6 system-ui;background:#07131e;color:#eee">
    <h1 style="font:2rem Georgia;color:#ffd18b">Neon Originals</h1><p>${note}</p>
    <a style="color:#79e6ed" href="./index.html">${label}</a></body></html>`,
    {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
self.addEventListener('fetch',event=>{
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const item=editionFor(url);
  if (item && event.request.mode==='navigate') {
    event.respondWith(story(item).catch(()=>firstVisit(url.searchParams.get('lang')==='tr')));
    return;
  }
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
