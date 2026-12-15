'use strict';

// Keep the browser and the private cloud copy behind the same validation,
// field allowlist, duplicate handling and stale-write checks as file restore.
const CloudSync = (() => {
  const codec = typeof module !== 'undefined' ? require('./cards/backup') : LearningBackup;
  const fail = code => { throw Object.assign(Error(code), {code}); };
  function temporaryStorage() {
    const values = new Map();
    return {
      getItem:key => values.get(key) ?? null,
      setItem:(key,value) => values.set(key,value),
      removeItem:key => values.delete(key)
    };
  }

  // A newer app might add fields inside a version-compatible file. File imports
  // can skip them, but this app must never replace a richer account snapshot.
  function knownFields(raw, parsed) {
    if (raw === parsed) return true;
    if (!raw || !parsed || typeof raw !== 'object' || typeof parsed !== 'object') return false;
    return Object.keys(raw).every(key => Object.hasOwn(parsed, key) && knownFields(raw[key], parsed[key]));
  }
  function readRemote(row) {
    const memory = temporaryStorage();
    if (row === null) return memory;
    const source = JSON.stringify(row.payload);
    if (!source || new TextEncoder().encode(source).length > 8 * 1024 * 1024) fail('invalid');
    const backup = codec.parse(source);
    if (backup.kind !== 'full') fail('invalid');
    const {format,version,exportedAt,...data} = row.payload;
    if (!knownFields(data, backup.data)) fail('newer');
    codec.restore(memory, codec.preview(memory, backup));
    return memory;
  }

  function checkSession(account, plan) {
    if (!plan.email || account.email() !== plan.email || account.sessionVersion() !== plan.session ||
        account.sessionTag() !== plan.tag || !plan.tag) fail('session');
  }
  function changed(plan) {
    return Object.keys(plan.writes).length > 0;
  }
  async function preview(account, storage, settings = 'skip', ties = '') {
    if (!['','device','account'].includes(ties)) fail('invalid');
    if (!['skip','send','receive'].includes(settings)) fail('invalid');
    const plan = {email:account.email(), session:account.sessionVersion(), tag:account.sessionTag(), settings};
    checkSession(account, plan);
    const row = await account.readSync();
    checkSession(account, plan);
    const memory = readRemote(row);
    const device = codec.parse(codec.exportData(storage));
    const cloud = codec.parse(codec.exportData(memory));
    const send = codec.preview(memory, device, settings === 'send', ties === 'device');
    const receive = codec.preview(storage, cloud, settings === 'receive', ties === 'account');
    // Upload-only settings can also change between preview and confirmation.
    if (settings === 'send') {
      for (const name of Object.keys(device.data.preferences)) {
        receive.expected[name] = storage.getItem(codec.keys[name]);
      }
    }
    codec.restore(memory, send);
    const merged = codec.exportData(memory);
    if (new TextEncoder().encode(merged).length > 8 * 1024 * 1024) fail('large');
    const conflicts = Object.values(send.summary).reduce((count, row)=>count+(row.conflicts || 0),0);
    return {...plan, send, receive, device:device.data, cloud:cloud.data, conflicts, ties, revision:row?.revision ?? null,
      upload:changed(send), download:changed(receive), payload:JSON.parse(merged)};
  }

  async function apply(account, storage, plan, guard = ()=>{}) {
    if (plan.conflicts && !plan.ties) fail('conflict');
    guard();
    checkSession(account, plan);
    for (const [name, value] of Object.entries(plan.receive.expected)) {
      if (storage.getItem(codec.keys[name]) !== value) fail('stale');
    }
    let revision = plan.revision;
    if (plan.upload) {
      revision = (await account.writeSync(plan.revision, plan.payload)).revision;
    } else if (plan.download) {
      const row = await account.readSync(true);
      if (row?.revision !== plan.revision) fail('stale');
    }
    guard();
    checkSession(account, plan);
    // A remote write and localStorage cannot be one transaction. Commit the
    // cloud revision first, then recheck the local snapshot after the request.
    if (plan.upload || plan.download) {
      try {
        if (!codec.restore(storage, plan.receive)) fail('stale');
      } catch (err) {
        if (err.code === 'rollback') throw err;
        fail(plan.upload ? 'partial' : err.code || 'storage');
      }
    }
    return revision;
  }

  // Compare by record identity, independent of local list order and preferences.
  // Keep the detailed checkpoint in memory. Only its digest, the cloud revision,
  // a per-login tag and the time go to sessionStorage, never article text.
  function records(data) {
    const values = new Map();
    for (const [name,rows] of Object.entries(data)) {
      if (!Array.isArray(rows)) continue;
      for (const row of rows) {
        const value = JSON.stringify(row);
        const id = name === 'reviews' ? row.eventId : row.id;
        const key = name + ':' + (id || value);
        if (!values.has(key)) values.set(key,value);
        else if (id) fail('conflict');
        else values.set(key,values.get(key)+'+');
      }
    }
    return values;
  }

  async function digest(values) {
    const bytes = new TextEncoder().encode(JSON.stringify([...values.keys()].sort().map(k => [k,values.get(k)])));
    const hash = await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  }

  // A new position on one device can coexist with a new note on the
  // other. Verify the actual codec result retained each edit independently.
  function preservesArticle(before, here, there, outcome) {
    const items = [before,here,there,outcome].map(value=>JSON.parse(value));
    if (!items.every(item=>item.body===items[0].body)) return false;
    function preserved(project) {
      const [base,a,b,merged] = items.map(item=>JSON.stringify(project(item)));
      return (a===base || merged===a) && (b===base || merged===b);
    }
    return preserved(item=>[item.position||0,!!item.finished]) &&
      preserved(({position,finished,positionAt,updated,detailsAt,...details})=>details);
  }

  async function checkpoint(plan, prior, changes) {
    const merged = records(plan.payload);
    const result = {...plan.device};
    for (const [key,value] of Object.entries(plan.receive.writes)) {
      if (Array.isArray(result[key])) result[key] = JSON.parse(value);
    }
    // A tie must not silently leave two divergent versions behind.
    const received = records(result);
    if (merged.size !== received.size || [...merged].some(([k,v])=>received.get(k)!==v)) fail('conflict');
    if (prior) {
      if (prior.revision && !plan.revision) fail('erased');
      const local = records(plan.device);
      const cloud = records(plan.cloud);
      // On reload, reconstruct the baseline only from a known unchanged side.
      const base = changes || (prior.revision === plan.revision ? cloud :
        await digest(local) === prior.hash ? local : null);
      if (!base) fail('conflict');
      for (const key of new Set([...base.keys(), ...merged.keys()])) {
        const before = base.get(key), here = local.get(key), there = cloud.get(key);
        if (here === there) continue;
        // Skip automatic merges after a deletion, a concurrent edit to the
        // same item, or a clock skew that would discard the sole edit.
        if (before && (!here || !there)) fail('conflict');
        if (before && key.startsWith('library:') &&
            preservesArticle(before,here,there,merged.get(key))) continue;
        if (here !== before && there !== before) fail('conflict');
        if (merged.get(key) !== (here === before ? there : here)) fail('conflict');
      }
    }
    return {merged, hash:await digest(merged)};
  }

  function background(account, storage, tab, hooks = {}) {
    const key = 'neon-auto-sync-v1';
    let active, baseline, lastRaw, checking = false, generation = 0;
    let nextCheck = 0, retryAt = 0, state = 'off';
    const report = value => {
      state = value;
      hooks.update?.();
    };
    const enabled = () => !!active;
    // A page recovered from the back/forward cache may hold state that a
    // later page in this same tab already revoked or replaced.
    function currentConsent() {
      try { return tab.getItem(key) === JSON.stringify(active); }
      catch { return false; }
    }
    function stop(reason='off', forget=true) {
      generation++;
      active = baseline = lastRaw = null;
      checking = false;
      nextCheck = retryAt = 0;
      if (forget) try { tab.removeItem(key); } catch {}
      report(reason);
    }
    function resume() {
      try {
        const entry = JSON.parse(tab.getItem(key));
        if (!entry) return;
        if (!entry.tag || entry.tag !== account.sessionTag() || !account.email()
          || !/^[0-9a-f]{64}$/.test(entry.hash) || !Number.isSafeInteger(entry.at)
          || !(entry.revision === null || typeof entry.revision === 'string')) return stop();
        active = entry;
        report('on');
      } catch { stop(); }
    }
    const unchanged = () => lastRaw && Object.entries(lastRaw).every(([k,v]) => storage.getItem(codec.keys[k]) === v);
    async function sync(plan, turn, tag) {
      const guard = () => {
        if (generation !== turn) fail('cancelled');
        if (active && !currentConsent()) {
          stop('off',false);
          fail('cancelled');
        }
        if (!tag || tag !== account.sessionTag()) fail('session');
        if (hooks.safe && !hooks.safe()) fail('defer');
      };
      guard();
      const point = await checkpoint(plan, active, baseline);
      guard();
      const revision = await apply(account, storage, plan, guard);
      guard();
      const entry = {tag,revision,hash:point.hash,at:Date.now()};
      try { tab.setItem(key,JSON.stringify(entry)); }
      catch { fail('storage'); }
      active = entry;
      baseline = point.merged;
      lastRaw = {...plan.receive.expected,...plan.receive.writes};
      nextCheck = Date.now() + 60000;
      retryAt = 0;
      report('on');
      if (plan.download) hooks.received?.();
    }
    // Explicit confirmation of a fresh preview is the only first-run entry.
    async function start(plan) {
      if (active || checking || plan.settings !== 'skip') fail('stale');
      checkSession(account, plan);
      const turn = ++generation;
      checking = true;
      try { await sync(plan, turn, account.sessionTag()); }
      finally { if (turn === generation) checking = false; }
    }
    async function tick(force=false) {
      if (!active || checking) return;
      if (!currentConsent()) return stop('off',false);
      if (active.tag !== account.sessionTag() || !account.email()) return stop('session');
      if (hooks.online && !hooks.online()) return report('offline');
      if (hooks.safe && !hooks.safe()) return;
      if (!force && Date.now() < retryAt) return;
      const turn = generation;
      const tag = active.tag;
      checking = true;
      try {
        const clean = unchanged();
        if (!force && clean && Date.now() < nextCheck) return;
        report('working');
        if (clean) {
          const head = await account.readSync(true);
          if (turn !== generation) return;
          if (!currentConsent()) return stop('off',false);
          if (tag !== account.sessionTag()) return stop('session');
          if ((head?.revision ?? null) === active.revision && unchanged()) {
            nextCheck = Date.now() + 60000;
            retryAt = 0;
            return report('on');
          }
        }
        const plan = await preview(account, storage);
        if (turn !== generation) return;
        await sync(plan, turn, tag);
      } catch (err) {
        if (turn !== generation) return;
        if (err.code === 'defer') return report('on');
        if (err.code === 'session' || [401,403].includes(err.status)) return stop('session');
        if (err.code === 'erased') return stop('erased');
        if (err.status === 409 || ['stale','partial','conflict'].includes(err.code)) return stop('conflict');
        if (err.status === 413 || err.code === 'large') return stop('large');
        if (err.status === 429 || err.status >= 500 || err.code === 'offline' ||
            err.name === 'TimeoutError' || err.name === 'TypeError') {
          retryAt = Date.now() + 60000;
          return report(err.code === 'offline' ? 'offline' : 'retry');
        }
        stop('error');
      } finally {
        if (turn === generation) checking = false;
      }
    }
    return {start,stop,resume,tick,enabled,status:()=>({state,at:active?.at})};
  }
  return {preview, apply, background};
})();

if (typeof module !== 'undefined') module.exports = CloudSync;

// Only run while this tab is visible. Wait until the user leaves the reader
// or finishes editing before downloading a new library into local storage.
let autoSync, syncTimer, syncPanel;
function connectAutoSync(account) {
  if (!account?.sessionTag || autoSync) return autoSync;
  try {
    autoSync = CloudSync.background(account,localStorage,sessionStorage,{
      safe:() => !document.hidden && !inSession() && !document.querySelector('dialog[open]') &&
        !document.activeElement?.matches('input, textarea, [contenteditable="true"]'),
      online:() => navigator.onLine !== false,
      received:() => dispatchEvent(new Event('neon-sync-received')),
      update:() => {
        if (autoSync.enabled() && !syncTimer) syncTimer = setInterval(()=>autoSync.tick(),5000);
        if (!autoSync.enabled()) { clearInterval(syncTimer); syncTimer = null; }
        syncPanel?.();
      }
    });
    autoSync.resume();
  } catch { return null; }
  return autoSync;
}
if (typeof window !== 'undefined') {
  addEventListener('DOMContentLoaded', () => {
    if (typeof articleAccount !== 'undefined') connectAutoSync(articleAccount)?.tick();
  });
  for (const event of ['neon-account-clear','neon-account-delete-start']) {
    addEventListener(event,()=>autoSync?.stop());
  }
  for (const event of ['online','offline','pageshow']) {
    addEventListener(event,()=>autoSync?.tick(true));
  }
  document.addEventListener('visibilitychange',()=>autoSync?.tick(true));
}


function bindCloudSync(container, account) {
  if (!account?.email()) return;
  const node = (tag,label) => {
    const el = document.createElement(tag);
    if (label != null) el.textContent = label;
    return el;
  };
  const button = label => {
    const el = node('button',label);
    el.type = 'button';
    return el;
  };
  const panel = node('details');
  panel.className = 'cloud-sync';
  const heading = node('summary',text('Sync learning across devices','Öğrenme verilerini eşitle'));
  const description = node('p',text(
    'Preview both languages before merging articles, links, positions, bookmarks, highlights, notes, cards, readings, reviews, collections, reading queues and plans. Drafts and the Read Later shelf stay separate.',
    'İki dildeki makale, bağlantı, okuma konumu, yer imi, vurgu, not, kart, okuma, tekrar, koleksiyon, okuma sırası ve planları birleştirmeden önce önizle. Taslaklar ve Sonra Oku rafı ayrı kalır.'));
  const settings = node('select');
  for (const [value,label] of [
    ['skip',text('Keep settings separate','Ayarları ayrı tut')],
    ['send',text('Send device settings to account','Cihaz ayarlarını hesaba aktar')],
    ['receive',text('Use settings from account','Hesaptaki ayarları kullan')]
  ]) {
    const option = node('option',label);
    option.value = value;
    settings.append(option);
  }
  const label = node('label',text('Preferences','Tercihler'));
  label.className = 'field';
  label.append(settings);
  const status = node('p');
  status.setAttribute('role','status');
  const actions = node('div');
  actions.className = 'actions';
  const preview = button(text('Preview sync','Eşitlemeyi önizle'));
  const erase = button(text('Delete sync copy','Eşitleme kopyasını sil'));
  erase.className = 'link';
  const box = node('div');
  actions.append(preview,erase);
  panel.append(heading,description,label,actions,box,status);
  container.append(panel);
  let busy = false;
  let revision = 0;
  const auto = connectAutoSync(account);
  const autoBox = node('div');
  autoBox.className = 'cloud-auto';
  const autoTitle = node('strong',text('Auto-sync','Otomatik eşitleme'));
  const autoHint = node('p',text(
    'While this tab is visible and signed in, sync saved data after changes and check for updates every minute. Settings, drafts and the separate shelf stay out. Changes wait while you read or edit.',
    'Bu sekme açık ve görünürken, oturum boyunca kaydedilen veriler eşitlenir. Her dakika güncellemeler kontrol edilir. Ayarlar, taslaklar ve ayrı raf dahil edilmez. Okuma ve düzenleme sırasında eşitleme bekler.'));
  autoHint.className = 'hint';
  const autoState = node('span');
  autoState.setAttribute('role','status');
  const switchAuto = button('');
  const runNow = button(text('Sync now','Şimdi eşitle'));
  const autoBar = node('div');
  autoBar.className = 'actions';
  autoBar.append(switchAuto, runNow);
  autoBox.append(autoTitle,autoState,autoHint,autoBar);
  function renderAuto() {
    if (!auto || !panel.isConnected) {
      if (syncPanel === renderAuto) syncPanel = null;
      return;
    }
    const {state,at} = auto.status();
    const on = auto.enabled();
    const messages = {
      off:text('Off','Kapalı'),
      working:text('Syncing…','Eşitleniyor…'),
      offline:text('Offline · Will retry on reconnect','Çevrimdışı · Bağlanınca tekrar denenecek'),
      retry:text('Connection interrupted. Retrying in a minute.','Bağlantı kesildi. Bir dakika içinde tekrar denenecek.'),
      session:text('Off · Sign in again to sync.','Kapalı · Eşitlemek için tekrar giriş yap.'),
      conflict:text('Paused · Edits or deletions need your review. Preview before merging.',
        'Durduruldu · Değişiklikler veya silinen öğeler için birleştirmeden önce önizle.'),
      erased:text('Off · The account copy was removed.','Kapalı · Hesaptaki kopya silindi.'),
      large:text('Off · Over 8 MiB. Export a backup.','Kapalı · 8 MiB sınırı aşıldı. Yedek al.'),
      error:text('Paused · Check the sync preview. Your local data is still here.',
        'Durduruldu · Eşitleme önizlemesini kontrol et. Yerel verilerin burada.')
    };
    autoState.textContent = state === 'on' ? text('On · Last synced ','Açık · Son eşitleme ') +
      new Date(at).toLocaleTimeString(document.documentElement.lang,{hour:'2-digit',minute:'2-digit'}) : messages[state];
    autoBox.dataset.state = state;
    switchAuto.textContent = on ? text('Turn off','Kapat') : text('Set up auto-sync','Otomatik eşitlemeyi ayarla');
    switchAuto.disabled = busy;
    runNow.hidden = !on;
    runNow.disabled = state === 'working' || busy;
    settings.disabled = preview.disabled = erase.disabled = busy || on;
  }
  if (auto) {
    panel.insertBefore(autoBox,label);
    syncPanel = renderAuto;
    renderAuto();
    switchAuto.onclick = () => {
      if (!auto.enabled()) return review(true);
      auto.stop();
      reset();
      status.textContent = text('Auto-sync is off. You can still preview changes manually.',
        'Otomatik eşitleme kapalı. Değişiklikleri kendin önizleyebilirsin.');
    };
    runNow.onclick = () => auto.tick(true);
  }

  function reset() {
    revision++;
    box.replaceChildren();
    status.textContent = '';
  }
  settings.onchange = reset;
  async function run(work) {
    if (busy || !container.isConnected) return;
    busy = true;
    renderAuto();
    const session = account.sessionVersion();
    preview.disabled = erase.disabled = settings.disabled = true;
    status.textContent = text('Checking account…','Hesap kontrol ediliyor…');
    try { await work(); }
    catch (error) {
      reset();
      if (!container.isConnected) return;
      if (!account.email()) accountExpired();
      else if (session !== account.sessionVersion() || error.code === 'session') {
        status.textContent = text('Your account changed. Check the address and preview again.',
          'Hesabın değişti. Adresini kontrol edip yeniden önizle.');
      } else if (error.code === 'conflict') {
        status.textContent = text('Conflicting copies need review. Preview again or export a backup.',
          'Çakışan kopyaları kontrol et. Tekrar önizle veya yedek al.');
      } else if (error.status === 409 || error.code === 'stale') {
        status.textContent = text('Data changed. Preview again before syncing.', 'Veriler değişti. Eşitlemeden önce yeniden önizle.');
      } else if (error.code === 'partial') {
        status.textContent = text('Account updated. The local copy could not be merged. Check browser storage and preview again.',
          'Hesap güncellendi. Yerel kopya birleştirilemedi. Tarayıcı depolama alanını kontrol edip yeniden önizle.');
      } else if (error.code === 'rollback') {
        status.textContent = text('Some local changes could not be undone. Check your data and export a backup.',
          'Bazı yerel değişiklikler geri alınamadı. Verilerini kontrol et ve yedekle.');
      } else if ([401,403].includes(error.status)) {
        status.textContent = text('Sign in again to sync.', 'Eşitlemek için yeniden giriş yap.');
      } else if (error.code === 'offline' || error.status === 429 || error.name === 'TimeoutError') {
        status.textContent = accountMessage(error) + text(' Preview again before merging.',
          ' Birleştirmeden önce yeniden önizle.');
      } else if (error.code === 'storage') {
        status.textContent = text('Couldn’t save the changes. Check browser storage and preview again.',
          'Değişiklikler kaydedilemedi. Tarayıcı depolama alanını kontrol edip yeniden önizle.');
      } else if (error.code === 'large' || error.status === 413) {
        status.textContent = text('This account copy exceeds 8 MiB. Your local library is unchanged. Use a file backup.', 'Hesap kopyası 8 MiB sınırını aşıyor. Yerel kitaplığın değişmedi. Dosya yedeği kullan.');
      } else if (error.code === 'newer') {
        status.textContent = text('Your account contains newer data. Update the app before syncing.',
          'Hesabında daha yeni veriler var. Eşitlemeden önce uygulamayı güncelle.');
      } else {
        status.textContent = text('Could not complete sync. Check the connection and browser storage, then preview again.',
          'Eşitleme tamamlanamadı. Bağlantını ve tarayıcı depolama alanını kontrol edip yeniden önizle.');
      }
    } finally {
      busy = false;
      preview.disabled = erase.disabled = settings.disabled = false;
      renderAuto();
    }
  }
  function showPlan(plan,automatic) {
    const table = node('table');
    table.append(node('caption',text('Changes to review','Önizlenen değişiklikler')));
    const labels = {
      cards:text('Cards','Kartlar'), readings:text('Readings','Okumalar'),
      reviews:text('Reviews','Tekrarlar'), library:text('Articles','Makaleler'),
      organizer:text('Collections & plans','Koleksiyonlar ve planlar')
    };
    const head = node('tr');
    for (const name of [text('Changes','Değişiklikler'),text('To account','Hesaba'),text('To device','Cihaza')]) {
      head.append(node('th',name));
    }
    table.append(head);
    const count = row => row.added + row.updated;
    for (const [key, row] of Object.entries(plan.send.summary)) {
      const tr = node('tr');
      tr.append(node('th', labels[key] || key),node('td',count(row)),node('td',count(plan.receive.summary[key])));
      table.append(tr);
    }
    const prefs = node('tr');
    prefs.append(node('th',text('Settings','Ayarlar')),node('td',Object.keys(plan.send.changes).length),
      node('td',Object.keys(plan.receive.changes).length));
    table.append(prefs);
    const info = node('p',text(
      'Newer edits take priority. Reading positions can merge separately from notes when the text matches. Deleted items can return. Only merge your own data with this account.',
      'Yeni değişiklikler önceliklidir. Metin aynıysa okuma konumu ve notlar ayrı ayrı birleştirilebilir. Silinen öğeler geri gelebilir. Bu hesapla yalnızca kendi verilerini birleştir.'));
    info.className = 'hint';
    if (plan.conflicts) {
      const marker = node('p',text(
        plan.conflicts+' changes have the same edit time. Choose which version to keep for those items.',
        plan.conflicts+' değişiklik aynı anda kaydedildi. Bu öğeler için hangi sürümün korunacağını seç.'));
      const tieRows = node('ul');
      for (const [key,row] of Object.entries(plan.send.summary)) {
        if (row.conflicts) tieRows.append(node('li',labels[key]+' · '+row.conflicts));
      }
      box.append(marker,tieRows);
      if (!plan.ties) {
        const choices = node('div');
        choices.className = 'actions';
        const local = button(text('Keep device versions','Cihazdakileri koru'));
        const remote = button(text('Keep account versions','Hesaptakileri koru'));
        const cancel = button(text('Cancel','Vazgeç'));
        local.onclick = () => review(automatic,'device',plan);
        remote.onclick = () => review(automatic,'account',plan);
        cancel.onclick = () => { reset(); preview.focus(); };
        choices.append(local,remote,cancel);
        box.append(choices);
        local.focus();
        return;
      }
      marker.textContent = plan.ties === 'device' ?
        text('For matching edit times, keep the versions on this device.',
          'Aynı anda düzenlenen öğeler için bu cihazdaki sürümler korunacak.') :
        text('For matching edit times, keep the account versions.',
          'Aynı anda düzenlenen öğeler için hesaptaki sürümler korunacak.');
    }
    if (automatic) box.append(node('p',text(
      'After this merge, saved data syncs automatically in this tab. Sync pauses if both sides edit the same item or a deletion needs review.',
      'Birleştirmeden sonra bu sekmede kaydedilen veriler otomatik eşitlenir. İki tarafta da aynı öğe değiştirilirse veya bir silme işlemi inceleme gerektirirse eşitleme durur.')));
    const confirmSync = button((automatic ? text('Merge & enable for ','Birleştir ve etkinleştir · ') :
      text('Merge with ','Birleştir · ')) + plan.email);

    confirmSync.className = 'primary';
    const cancel = button(text('Cancel','Vazgeç'));
    const row = node('div');
    row.className = 'actions';
    row.append(cancel,confirmSync);
    const current = revision;
    cancel.onclick = () => { reset(); preview.focus(); };
    confirmSync.onclick = () => run(async () => {
      if (!panel.isConnected || current !== revision || !confirmSync.isConnected) return;
      box.replaceChildren();
      if (automatic) await auto.start(plan);
      else {
        await CloudSync.apply(account, localStorage, plan);
        if (plan.download) dispatchEvent(new Event('neon-sync-received'));
      }
      status.textContent = text('Sync complete.','Eşitleme tamamlandı.');
      if (plan.download) {
        const refresh = button(text('Reload to see changes','Değişiklikleri görmek için yenile'));
        refresh.onclick = () => location.reload();
        box.append(refresh);
      }
    });
    box.append(table,info,row);
    cancel.focus();
  }
  function review(automatic, ties='', prior=null) {
    if (busy || auto?.enabled()) return;
    reset();
    if (automatic) settings.value = 'skip';
    run(async () => {
      const plan = await CloudSync.preview(account, localStorage, settings.value,ties);
      if (!panel.isConnected) return;
      if (prior && (prior.revision !== plan.revision || prior.tag !== plan.tag || prior.session !== plan.session ||
          Object.entries(prior.receive.expected).some(([k,v])=>plan.receive.expected[k] !== v))) {
        throw Object.assign(Error(),{code:'stale'});
      }
      status.textContent = '';
      if (automatic || plan.conflicts || plan.upload || plan.download) showPlan(plan,automatic);
      else status.textContent = text('No changes to sync.','Eşitlenecek değişiklik yok.');
    });
  }
  preview.onclick = () => review(false);
  erase.onclick = () => {
    reset();
    run(async () => {
      const session = account.sessionVersion();
      const row = await account.readSync(true);
      if (session !== account.sessionVersion()) throw Object.assign(Error(),{code:'session'});
      status.textContent = '';
      if (!row) {
        status.textContent = text('No sync copy in your account.','Hesabında eşitleme kopyası yok.');
        return;
      }
      if (panel.isConnected && confirm(text(
        'Delete your account’s sync copy? Local copies and your Read Later shelf will remain.',
        'Hesabındaki eşitleme kopyası silinsin mi? Yerel kopyalar ve Sonra Oku rafın korunur.'))) {
        await account.clearSync(row.revision);
        status.textContent = text('Sync copy deleted.','Eşitleme kopyası silindi.');
      }
    });
  };
}
