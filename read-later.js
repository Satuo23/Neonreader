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
async function accountAction(button, work, label) {
  if (button.disabled) return;
  const status = document.getElementById('account-status');
  button.disabled = true;
  if (status) status.textContent = '';
  try { await work(); }
  catch {
    if (status) status.textContent = label || text('Account request failed. Check your connection or sign in again. Local articles are unchanged.',
      'Hesap işlemi başarısız. Bağlantını kontrol et veya yeniden giriş yap. Yerel makaleler değişmedi.');
  } finally { button.disabled = false; }
}
function bindReadLater(root) {
  if (!articleAccount) return null;
  const account = articleAccount;
  const currentLanguage = language;
  const heading = document.createElement('h3');
  heading.textContent = text('Read Later account','Sonra Oku hesabı');
  const status = document.createElement('p');
  status.id = 'account-status';
  status.setAttribute('role','status');
  root.append(heading,status);
  if (!account.email()) {
    const form = document.createElement('form');
    form.innerHTML = `<label class="field">${text('Email','E-posta')}<input type="email" required autocomplete="email"></label>
      <button type="submit">${text('Email me a sign-in code','Giriş kodu gönder')}</button>
      <div hidden><label class="field">${text('Email code','E-posta kodu')}
        <input autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6,10}"></label>
        <button type="submit">${text('Sign in','Giriş yap')}</button></div>`;
    const [email,code] = form.querySelectorAll('input');
    const [send,verify] = form.querySelectorAll('button');
    let address;
    const startOver = articleButton(text('Start over','Baştan başla'), () => {
      address = undefined;
      email.readOnly = false;
      code.value = '';
      code.required = false;
      send.formNoValidate = false;
      send.textContent = text('Email me a sign-in code','Giriş kodu gönder');
      verify.parentElement.hidden = startOver.hidden = true;
      status.textContent = '';
      email.focus();
    });
    startOver.hidden = true;
    code.addEventListener('keydown', e => {
      if (e.key === 'Enter' && address) {
        e.preventDefault();
        form.requestSubmit(verify);
      }
    });
    form.onsubmit = e => {
      e.preventDefault();
      const button = e.submitter || (address ? verify : send);
      accountAction(button, async () => {
        if (button === verify && address) {
          if (!code.value || !code.checkValidity()) return code.reportValidity();
          startOver.disabled = send.disabled = true;
          try { await account.verify(address,code.value); }
          finally { startOver.disabled = send.disabled = false; }
          if (root.isConnected) library(false);
        } else {
          const sentTo = email.value.trim();
          email.readOnly = true;
          startOver.disabled = true;
          try { await account.sendCode(sentTo); }
          catch (error) {
            if (!address) email.readOnly = false;
            throw error;
          } finally { startOver.disabled = false; }
          startOver.hidden = false;
          send.textContent = text('Send another code','Yeni kod gönder');
          address = sentTo;
          email.readOnly = true;
          send.formNoValidate = true;
          code.required = true;
          verify.parentElement.hidden = false;
          status.textContent = text('Check your inbox and enter your code to continue.',
            'E-postanı kontrol et ve devam etmek için kodunu gir.');
          code.focus();
        }
      });
    };
    form.append(startOver);
    root.append(form);
    return account;
  }
  const signedIn = document.createElement('p');
  signedIn.textContent = account.email();
  const signOut = articleButton(text('Sign out','Çıkış yap'), button => accountAction(button, async()=>{
    try { await account.signOut(); } finally { if (root.isConnected) library(false); }
  }));
  const list = document.createElement('div');
  let offset = 0;
  const next = articleButton(text('More articles','Daha fazla makale'), button => accountAction(button,()=>load(offset)));
  next.hidden = true;
  const reload = articleButton(text('Refresh saved articles','Kaydedilen makaleleri yenile'), button => accountAction(button,()=>load(0)));
  reload.id = 'account-refresh';
  const sync = document.createElement('div');
  root.append(signedIn,signOut,sync,reload,list,next);
  bindCloudSync(sync,account);
  let revision = 0;
  async function load(from) {
    const turn = ++revision;
    next.disabled = true;
    try {
      const rows = await account.list(currentLanguage,from);
      if (turn !== revision || !root.isConnected) return;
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
          const articles = savedTexts();
          if (!articles.some(a=>a.id === item.id)) {
            const {url,...article} = item;
            if (!save(libraryKey,[{...article,...(NeonAccount.articleURL(url) ? {url} : {})},...articles])) return;
          }
          library(false);
        }));
        row.append(articleButton(text('Remove from account','Hesaptan kaldır'), button => {
          if (confirm(text('Remove this article from your account?', 'Bu makale hesabından kaldırılsın mı?'))) {
            accountAction(button, async()=>{ await account.remove(item.id); await load(0); });
          }
        }));
        list.append(row);
      }
      offset = from + rows.length;
      next.hidden = rows.length < 20;
    } finally {
      if (turn === revision) next.disabled = false;
    }
  }
  reload.click();
  return account;
}
