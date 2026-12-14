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
      <input autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6,10}" maxlength="10" dir="ltr" disabled>
    </label>
    <button type="submit" class="primary"></button>
    <div class="actions" hidden>
      <button type="button" class="link">${text('Send another code','Yeni kod gönder')}</button>
      <button type="button" class="link">${text('Start over','Baştan başla')}</button>
    </div>
    <p class="hint">${text('When you request a code, Supabase receives your email address. Your articles stay on this device until you choose to copy or sync them.',
      'Kod istediğinde e-posta adresin Supabase’e gönderilir. Kopyalamayı veya eşitlemeyi seçene kadar makalelerin bu cihazda kalır.')}</p>`;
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
      hint.textContent = text('Check your inbox and spam folder. Use the most recent code.',
        'Gelen kutunu ve spam klasörünü kontrol et. Son gelen kodu kullan.');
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
        row.append(articleButton(text('Keep an offline copy','Çevrimdışı kopya sakla'), () => {
          if (!current()) return;
          const articles = savedTexts();
          if (!articles.some(a=>a.id === item.id)) {
            const {url,...article} = item;
            if (!save(libraryKey,[{...article,...(NeonAccount.articleURL(url) ? {url} : {})},...articles])) return;
          }
          library(false);
        }));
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
