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
    if (!plan.email || account.email() !== plan.email || account.sessionVersion() !== plan.session) fail('session');
  }
  function changed(plan) {
    return Object.keys(plan.writes).length > 0;
  }
  async function preview(account, storage, settings = 'skip') {
    if (!['skip','send','receive'].includes(settings)) fail('invalid');
    const plan = {email:account.email(), session:account.sessionVersion()};
    checkSession(account, plan);
    const row = await account.readSync();
    checkSession(account, plan);
    const memory = readRemote(row);
    const device = codec.parse(codec.exportData(storage));
    const cloud = codec.parse(codec.exportData(memory));
    const send = codec.preview(memory, device, settings === 'send');
    const receive = codec.preview(storage, cloud, settings === 'receive');
    // Upload-only settings can also change between preview and confirmation.
    if (settings === 'send') {
      for (const name of Object.keys(device.data.preferences)) {
        receive.expected[name] = storage.getItem(codec.keys[name]);
      }
    }
    codec.restore(memory, send);
    const merged = codec.exportData(memory);
    if (new TextEncoder().encode(merged).length > 8 * 1024 * 1024) fail('large');
    return {...plan, send, receive, revision:row?.revision ?? null,
      upload:changed(send), download:changed(receive), payload:JSON.parse(merged)};
  }

  async function apply(account, storage, plan) {
    checkSession(account, plan);
    for (const [name, value] of Object.entries(plan.receive.expected)) {
      if (storage.getItem(codec.keys[name]) !== value) fail('stale');
    }
    if (plan.upload) {
      await account.writeSync(plan.revision, plan.payload);
    } else if (plan.download) {
      const row = await account.readSync(true);
      if (row?.revision !== plan.revision) fail('stale');
    }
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
  }
  return {preview, apply};
})();

if (typeof module !== 'undefined') module.exports = CloudSync;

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
    'Preview changes before merging all saved articles, links, notes, highlights, cards, readings and reviews in both languages. Drafts and the Read Later shelf stay separate.',
    'İki dildeki tüm kayıtlı makale, bağlantı, not, vurgu, kart, okuma ve tekrarları birleştirmeden önce değişiklikleri önizle. Taslaklar ve Sonra Oku rafı ayrı kalır.'));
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
  function reset() {
    revision++;
    box.replaceChildren();
    status.textContent = '';
  }
  settings.onchange = reset;
  async function run(work) {
    if (busy || !container.isConnected) return;
    busy = true;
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
    }
  }
  function showPlan(plan) {
    const table = node('table');
    table.append(node('caption',text('Changes to review','Önizlenen değişiklikler')));
    const labels = {
      cards:text('Cards','Kartlar'), readings:text('Readings','Okumalar'),
      reviews:text('Reviews','Tekrarlar'), library:text('Articles','Makaleler')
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
      'The newest card or article wins. Deleted items can return. Only merge your own data with this account.',
      'Kart veya makalenin en yeni sürümü kullanılır. Silinen öğeler geri gelebilir. Bu hesapla yalnızca kendi verilerini birleştir.'));
    info.className = 'hint';
    const confirmSync = button(text('Merge with ','Birleştir · ') + plan.email);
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
      await CloudSync.apply(account, localStorage, plan);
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
  preview.onclick = () => {
    reset();
    run(async () => {
      const plan = await CloudSync.preview(account, localStorage, settings.value);
      if (!panel.isConnected) return;
      status.textContent = '';
      if (plan.upload || plan.download) showPlan(plan);
      else status.textContent = text('No changes to sync.','Eşitlenecek değişiklik yok.');
    });
  };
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
