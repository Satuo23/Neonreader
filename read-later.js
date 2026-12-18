'use strict';

const articleAccount = (() => {
  try { return NeonAccount.client(neonAccountConfig, sessionStorage); }
  catch { return null; }
})();

function articleButton(label, action) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.onclick = () => action(node);
  return node;
}
function articleRow(item) {
  const row = document.createElement('div');
  row.className = 'between tile';
  const title = document.createElement('strong');
  title.textContent = item.title;
  row.append(title);
  if (count(item.body)) row.append(articleButton(text('Read here','Burada oku'), () => practice(item.title,item.body,item.url)));
  const url = NeonAccount.articleURL(item.url);
  if (url) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = text('Open original ↗','Orijinali aç ↗');
    row.append(link);
  }
  return row;
}
function accountMessage(error, action) {
  if (error.code === 'offline' || navigator.onLine === false) {
    return text('You’re offline. Reconnect to try again. Your local library is available.',
      'Çevrimdışısın. Yeniden denemek için bağlan. Yerel kitaplığını kullanabilirsin.');
  }
  if (error.code === 'setup') return text('Account service unavailable. You can keep reading offline.',
    'Hesap hizmeti kullanılamıyor. Çevrimdışı okumaya devam edebilirsin.');
  if (error.code === 'registration') return text('Registration is currently by invitation. Existing readers can still sign in.',
    'Yeni kayıtlar şu anda davetle açılıyor. Mevcut kullanıcılar giriş yapabilir.');
  if (error.code === 'signup') return text('No account yet. Choose Start over, then Create account.',
    'Henüz hesabın yok. Baştan başla ve ardından Hesap oluştur seçeneğini seç.');
  if (error.code === 'delivery') return text('Email delivery failed. Wait a minute and request a fresh code.',
    'E-posta gönderilemedi. Bir dakika bekleyip yeni kod iste.');
  if (error.code === 'shelf') return text('Your account shelf is full. Local articles are safe.',
    'Hesaptaki rafın dolu. Yerel makalelerin korunuyor.');
  if (error.status === 429) return text('Too many requests. Wait a little before trying again.',
    'Çok fazla istek gönderildi. Biraz bekleyip yeniden dene.');
  if (error.name === 'TimeoutError') return text('The request timed out. Check your connection and try again.',
    'İstek zaman aşımına uğradı. Bağlantını kontrol edip yeniden dene.');
  if (action === 'verify' && [400,401,403,422].includes(error.status)) {
    return text('This code is incorrect or has expired. Enter the latest code or request a new one.',
      'Kod yanlış veya süresi dolmuş. Son gelen kodu gir ya da yeni bir kod iste.');
  }
  if (action === 'send') return text('Couldn’t send the code. Check your email address and account choice, then retry.',
    'Kod gönderilemedi. E-posta adresini ve hesap seçimini kontrol edip yeniden dene.');
  if (error.code === 'session' || error.status === 401) return text(
    'Your session changed. Sign in again to continue.', 'Oturumun değişti. Devam etmek için yeniden giriş yap.');
  return text('Couldn’t finish this request. Check your connection and try again.',
    'İşlem tamamlanamadı. Bağlantını kontrol edip yeniden dene.');
}

function accountExpired() {
  library(false);
  $('account-tools').open = true;
  $('account-status').textContent = text('Your session expired. Sign in again. Local copies are still here.',
    'Oturumunun süresi doldu. Yeniden giriş yap. Yerel kopyaların burada kalır.');
}
async function accountAction(button, work) {
  if (button.disabled || !button.isConnected) return;
  const status = document.getElementById('account-status');
  button.disabled = true;
  if (status) status.textContent = '';
  try { await work(); }
  catch (error) {
    if (!status?.isConnected) return;
    if (!articleAccount.email()) accountExpired();
    else status.textContent = accountMessage(error);
  } finally { button.disabled = false; }
}

function accountForm(root,account,status) {
  const form = document.createElement('form');
  form.className = 'account-form';
  form.innerHTML = `<div class="account-choice" role="group" aria-label="${text('Account access','Hesap erişimi')}">
      <button type="button" aria-pressed="true">${text('Sign in','Giriş yap')}</button>
      <button type="button" aria-pressed="false">${text('Create account','Hesap oluştur')}</button>
    </div>
    <p class="hint" id="account-hint"></p>
    <label class="field">${text('Email','E-posta')}
      <input required type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false">
    </label>
    <label class="field" hidden>${text('Email code','E-posta kodu')}
      <input autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" dir="ltr" disabled>
    </label>
    <button type="submit" class="primary"></button>
    <div class="actions" hidden>
      <button type="button" class="link">${text('Send another code','Yeni kod gönder')}</button>
      <button type="button" class="link">${text('Start over','Baştan başla')}</button>
    </div>
    <p class="hint">${text('Neon Reader uses your email to send an eight-digit code. Your articles stay on this device until you choose to copy or sync them.',
      'Neon Reader e-posta adresine sekiz haneli bir kod gönderir. Kopyalamayı veya eşitlemeyi seçene kadar makalelerin bu cihazda kalır.')}</p>`;
  const choice = form.querySelector('.account-choice');
  const [signIn,create,submit,resend,reset] = form.querySelectorAll('button');
  const [email,code] = form.querySelectorAll('input');
  const hint = form.querySelector('#account-hint');
  let register = false, address = '', busy = false;
  function mode(creating) {
    register = creating;
    address = code.value = '';
    signIn.setAttribute('aria-pressed',String(!register));
    create.setAttribute('aria-pressed',String(register));
    hint.textContent = register ?
      text('Use an email you control. If it already has an account, this code signs you in.',
        'Kendi e-posta adresini kullan. Bu adresle zaten hesabın varsa kodla giriş yapabilirsin.') :
      text('Enter the email you used to create your account.', 'Hesabını açarken kullandığın e-posta adresini gir.');
    email.readOnly = code.required = choice.hidden = false;
    code.disabled = code.parentElement.hidden = resend.parentElement.hidden = true;
    submit.textContent = register ? text('Email me a registration code','Kayıt kodu gönder') :
      text('Email me a sign-in code','Giriş kodu gönder');
    status.textContent = '';
  }
  async function run(action) {
    if (busy || !root.isConnected) return;
    busy = true;
    const verifying = action === 'verify';
    const target = address || email.value.trim();
    email.readOnly = code.readOnly = true;
    for (const button of form.querySelectorAll('button')) button.disabled = true;
    status.textContent = verifying ? text('Checking code…','Kod kontrol ediliyor…') :
      text('Sending code…','Kod gönderiliyor…');
    try {
      if (verifying) {
        await account.verify(target,code.value,() => root.isConnected);
        if (root.isConnected) library(false);
        return;
      }
      await account.sendCode(target,register);
      if (!root.isConnected) return;
      address = target;
      choice.hidden = code.required = true;
      code.disabled = code.parentElement.hidden = resend.parentElement.hidden = false;
      code.value = '';
      hint.textContent = text('Enter the latest eight-digit code within 10 minutes. Check spam too.',
        'Son gelen sekiz haneli kodu 10 dakika içinde gir. Spam klasörüne de bak.');
      submit.textContent = register ? text('Verify email','E-postayı doğrula') : text('Sign in','Giriş yap');
      status.textContent = text('Code requested.','Kod istendi.');
      code.readOnly = false;
      code.focus();
    } catch (error) {
      status.textContent = accountMessage(error,action);
      if (verifying) code.select();
    } finally {
      email.readOnly = !!address;
      code.readOnly = busy = false;
      for (const button of form.querySelectorAll('button')) button.disabled = false;
    }
  }
  signIn.onclick = () => mode(false);
  create.onclick = () => mode(true);
  resend.onclick = () => run('send');
  reset.onclick = () => { mode(register); email.focus(); };
  form.onsubmit = event => {
    event.preventDefault();
    run(address ? 'verify' : 'send');
  };
  mode(false);
  form.querySelector('button.primary').before(status);
  root.append(form);
  const moving = document.createElement('details');
  moving.innerHTML = `<summary>${text('Moving from Render?','Render’dan mı geliyorsun?')}</summary>
    <p class="hint">${text('Save your drafts as articles on the old site and export a full backup. Restore it here before your first merge. Your old data stays on the old site.','Eski sitede taslaklarını makale olarak kaydet ve tam yedek al. İlk eşitlemeden önce burada geri yükle. Eski verilerin eski sitede kalır.')}</p>
    <p><a href="https://neonreader.onrender.com/cards/index.html#transfer" target="_blank" rel="noopener noreferrer">${text('Old site · Export backup','Eski site · Yedeği dışa aktar')}</a></p>
    <p><a href="./cards/index.html#transfer">${text('New site · Preview restore','Yeni site · Geri yüklemeyi önizle')}</a></p>`;
  root.append(moving);
}
function bindAccountData(root,account,current) {
  const panel = document.createElement('details');
  panel.className = 'account-data';
  panel.innerHTML = `<summary>${text('Your account data','Hesap verilerin')}</summary>
    <p class="hint">${text('Download everything stored in your account, including both languages, the Read Later shelf and your last sync. Keep this unencrypted JSON file private.',
      'Her iki dildeki Sonra Oku rafın ve son eşitlemen dahil tüm hesap verilerini indir. Şifrelenmemiş bu JSON dosyasını gizli tut.')}</p>
    <div class="actions">
      <button type="button" data-export="all">${text('Download account','Hesap verilerini indir')}</button>
      <button type="button" data-export="backup">${text('Download sync backup','Eşitleme yedeğini indir')}</button>
    </div>
    <p class="hint">${text('The sync backup is a separate, restorable copy of your last sync. Unsynced changes stay on this device.',
      'Eşitleme yedeği, son eşitlemenin ayrıca geri yüklenebilen kopyasıdır. Eşitlenmemiş değişiklikler bu cihazda kalır.')}
      <a href="./cards/index.html#transfer">${text('Export or restore device data','Cihaz verilerini dışa aktar veya geri yükle')}</a>
    </p>
    <p class="account-export-status" role="status"></p>
    <div class="account-removal">
      <button type="button" class="link" data-delete="review">${text('Review account deletion','Hesabı silme adımlarını gör')}</button>
      <div class="account-scope" hidden>
        <strong>${text('Delete this account?','Bu hesap silinsin mi?')}</strong>
        <p class="account-summary"></p>
        <p class="hint">${text('This permanently removes your account, its Read Later shelf and its sync copy. All sessions end. Local data, drafts and downloaded files stay on each device.',
          'Hesabın, Sonra Oku rafın ve eşitleme kopyan kalıcı olarak silinir. Tüm oturumlar kapanır. Yerel veriler, taslaklar ve indirilen dosyalar cihazlarda kalır.')}</p>
        <p class="hint">${text('Requesting a deletion code turns off automatic sync here. If you cancel, you can enable it again through Preview sync.',
          'Silme kodu istediğinde burada otomatik eşitleme kapanır. Vazgeçersen eşitleme önizlemesinden yeniden açabilirsin.')}</p>
        <form hidden>
          <label class="field">${text('Deletion code','Silme kodu')}
            <input required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8" dir="ltr">
          </label>
          <label class="consent">
            <input type="checkbox" required>
            <span>${text('I understand that account deletion cannot be undone.','Hesabımı silersem geri alamayacağımı anlıyorum.')}</span>
          </label>
          <button type="submit" disabled class="account-erase">${text('Delete permanently','Kalıcı olarak sil')}</button>
        </form>
        <div class="actions">
          <button type="button" data-delete="cancel">${text('Cancel','Vazgeç')}</button>
          <button type="button" data-delete="send">${text('Email a deletion code','Silme kodu gönder')}</button>
        </div>
      </div>
      <p class="account-delete-status" role="status"></p>
    </div>`;
  root.append(panel);
  const get = selector=>panel.querySelector(selector);
  const exports = panel.querySelectorAll('[data-export]');
  const exporting = get('.account-export-status');
  const review = get('[data-delete=review]');
  const cancel = get('[data-delete=cancel]');
  const send = get('[data-delete=send]');
  const scope = get('.account-scope');
  const summary = get('.account-summary');
  const status = get('.account-delete-status');
  const form = get('form');
  const [code,consent] = form.querySelectorAll('input');
  const erase = get('.account-erase');
  let busy = false, info = null;
  function refresh() {
    for (const b of [...exports,review,send,cancel,consent,code]) b.disabled = busy;
    erase.disabled = busy || !consent.checked || !/^[0-9]{8}$/.test(code.value);
  }
  function reset() {
    info = null;
    form.reset();
    scope.hidden = form.hidden = true;
    review.hidden = false;
    send.textContent = text('Email a deletion code','Silme kodu gönder');
    status.textContent = '';
    refresh();
  }
  code.oninput = consent.onchange = refresh;
  cancel.onclick = () => { reset(); review.focus(); };
  panel.ontoggle = () => {
    if (!panel.open && !busy) reset();
  };
  async function run(destination,progress,work) {
    if (busy || !current()) return;
    busy = true;
    refresh();
    destination.textContent = progress;
    try { await work(); }
    catch (err) {
      if (!root.isConnected) return;
      if (!account.email()) { accountExpired(); return; }
      if (!current()) return;
      if (err.status===409) {
        reset();
        destination.textContent = text('Your account data changed. Review the latest data and try again.',
          'Hesap verilerin değişti. Son verileri kontrol edip yeniden dene.');
      } else if (err.code==='empty') {
        destination.textContent = text('There is no sync backup yet. Preview and complete your first sync to create one.',
          'Henüz eşitleme yedeğin yok. Yedek oluşturmak için ilk eşitlemeni önizleyip tamamla.');
      } else if (err.code==='code') {
        requestAnimationFrame(()=>{ if (current() && panel.open) { code.focus(); code.select(); } });
        destination.textContent = text('That deletion code is wrong or expired. Check the latest code or request another.',
          'Silme kodu yanlış veya süresi dolmuş. Son kodu kontrol et ya da yenisini iste.');
      } else {
        destination.textContent = accountMessage(err);
      }
    } finally {
      busy = false;
      refresh();
      if (!panel.open) reset();
    }
  }
  for (const button of exports) {
    button.onclick = () => run(exporting,text('Preparing your download…','Dosyan hazırlanıyor…'),async()=>{
      const backup = button.dataset.export==='backup';
      const blob = await account.exportData(backup,current);
      if (!current()) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'neon-reader-' + (backup?'sync':'account') + '-' + new Date().toISOString().slice(0,10) + '.json';
      panel.append(link);
      try { link.click(); }
      finally { link.remove(); setTimeout(()=>URL.revokeObjectURL(link.href),60000); }
      exporting.textContent = text('Download requested. Check your downloads.','İndirme başlatıldı. İndirilenleri kontrol et.');
    });
  }
  review.onclick = () => run(status,text('Checking your account…','Hesabın kontrol ediliyor…'),async()=>{
    info = await account.accountInfo();
    if (!current()) return;
    summary.textContent = account.email() + ' · ' +
      text('Read Later items','Sonra Oku öğeleri') + ' ' + info.count + ' · ' +
      (info.revision ? text('One sync copy','Bir eşitleme kopyası') : text('No sync copy','Eşitleme kopyası yok'));
    status.textContent = '';
    scope.hidden = false;
    review.hidden = true;
  });
  send.onclick = () => run(status,text('Sending deletion code…','Silme kodu gönderiliyor…'),async()=>{
    globalThis.dispatchEvent(new Event('neon-account-delete-start'));
    await account.sendDeleteCode(info.state);
    if (!current()) return;
    form.reset();
    form.hidden = false;
    send.textContent = text('Send a new code','Yeni kod gönder');
    status.textContent = text('Enter the eight-digit deletion code from your email within ten minutes.',
      'E-postana gelen sekiz haneli silme kodunu on dakika içinde gir.');
    requestAnimationFrame(()=>{ if (current() && panel.open) code.focus(); });
  });
  form.onsubmit = event => {
    event.preventDefault();
    if (erase.disabled || form.hidden || !info || !consent.checked) return;
    run(status,text('Deleting your account…','Hesabın siliniyor…'),async()=>{
      await account.deleteAccount(info.state,code.value,consent.checked);
      if (!root.isConnected || account.email()) return;
      library(false);
      $('account-tools').open = true;
      $('account-status').textContent = text('Account deleted. Your local data and drafts are still here.',
        'Hesap silindi. Yerel verilerin ve taslakların burada kaldı.');
    });
  };
}

function bindReadLater(root) {
  if (!articleAccount) return null;
  const account = articleAccount;
  const currentLanguage = language;
  const status = document.createElement('p');
  status.id = 'account-status';
  status.setAttribute('role','status');
  if (!account.email()) {
    accountForm(root,account,status);
    return account;
  }
  const session = account.sessionVersion();
  const current = () => root.isConnected && account.sessionVersion() === session;
  const signedIn = document.createElement('div');
  signedIn.className = 'account-identity';
  const identity = document.createElement('strong');
  identity.textContent = account.email();
  const signOut = articleButton(text('Sign out','Çıkış yap'), async () => {
    if (!current()) return;
    // Local credentials and account content disappear immediately, including offline.
    const logout = account.signOut();
    library(false);
    const message = $('account-status');
    message.textContent = text('Signed out of this tab. Your local data remains here.',
      'Bu sekmede çıkış yaptın. Yerel verilerin burada kaldı.');
    try { await logout; }
    catch {
      if (message.isConnected && !account.email()) message.textContent = text(
        'Signed out of this tab. Couldn’t confirm sign-out with the server. Local data remains here.',
        'Bu sekmede çıkış yaptın. Sunucudan çıkış onayı alınamadı. Yerel verilerin burada kaldı.');
    }
  });
  signedIn.append(identity,signOut);
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = text('Signing out leaves local data in this browser. Use a separate browser profile on a shared device.',
    'Çıkış yaptığında yerel verilerin bu tarayıcıda kalır. Ortak cihazda ayrı bir tarayıcı profili kullan.');
  const heading = document.createElement('h3');
  heading.textContent = text('Read Later shelf','Sonra Oku rafı');
  const list = document.createElement('div');
  const loading = document.createElement('p');
  loading.className = 'hint';
  loading.setAttribute('role','status');
  let offset = 0;
  const next = articleButton(text('More articles','Daha fazla makale'), button => accountAction(button,()=>load(offset)));
  next.hidden = true;
  const reload = articleButton(text('Refresh saved articles','Kaydedilen makaleleri yenile'), button => accountAction(button,()=>load(0)));
  reload.id = 'account-refresh';
  const sync = document.createElement('div');
  root.append(signedIn,note,sync,heading,reload,status,loading,list,next);
  bindCloudSync(sync,account);
  bindAccountData(root,account,current);
  let revision = 0;
  async function load(from) {
    if (!current()) return;
    const turn = ++revision;
    next.disabled = true;
    list.setAttribute('aria-busy','true');
    loading.textContent = text('Loading account articles…','Hesaptaki makaleler yükleniyor…');
    try {
      const rows = await account.list(currentLanguage,from);
      if (turn !== revision || !current()) return;
      if (from === 0) list.replaceChildren();
      if (!rows.length && from === 0) {
        const empty = document.createElement('p');
        empty.textContent = text('No account articles in this language. To sync one, first save it locally below, then choose Manage → Copy article to account.',
          'Bu dilde hesap makalesi yok. Önce aşağıda yerel olarak kaydet, ardından Yönet → Makaleyi hesaba kopyala’yı seç.');
        list.append(empty);
      }
      for (const item of rows) {
        const row = articleRow(item);
        function keep(explore=false) {
          if (!current()) return;
          const articles = savedTexts();
          const prior=articles.find(a=>a.id===item.id);
          if(explore && prior && (prior.language!==item.language || prior.body!==item.body || prior.title!==item.title)){
            status.textContent=text('Your offline copy differs. Open it in Read to explore it.','Çevrimdışı kopyan farklı. Keşfetmek için Oku bölümünde aç.');
            return;
          }
          if (!prior) {
            const {url,...article} = item;
            if (!save(libraryKey,[{...article,...(NeonAccount.articleURL(url) ? {url} : {})},...articles])) return;
          }
          if(explore)Trails.openSource({kind:'article',id:item.id});
          else library(false);
        }
        row.append(articleButton(text('Keep an offline copy','Çevrimdışı kopya sakla'),()=>keep()));
        row.append(articleButton(text('Save offline & explore','Çevrimdışı kaydet ve keşfet'),()=>keep(true)));
        row.append(articleButton(text('Remove from account','Hesaptan kaldır'), button => {
          if (current() && confirm(text('Remove this article from your account?', 'Bu makale hesabından kaldırılsın mı?'))) {
            accountAction(button, async()=>{ await account.remove(item.id); await load(0); });
          }
        }));
        list.append(row);
      }
      offset = from + rows.length;
      next.hidden = rows.length < 20;
    } finally {
      if (turn === revision) {
        next.disabled = false;
        list.setAttribute('aria-busy','false');
        loading.textContent = '';
      }
    }
  }
  // Merely navigating to Library should not fetch the remote shelf.
  const tools = root.closest('details');
  tools.addEventListener('toggle', () => {
    if (current() && tools.open && !revision) reload.click();
  });
  return account;
}
