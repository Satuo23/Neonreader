'use strict';

// Both languages share a single full backup. This device-only deadline
// stays out of the backup and account sync, just like the drafts.
function renderBackupReminder() {
  const day = 86400000;
  const now = Date.now();
  const after = Words.load('nr-backup-after');
  if (Number.isSafeInteger(after) && after > now && after <= now + 30 * day) return;
  if (!records.length && !deck().length && !reviews().length && !savedTexts().length) return;

  const box = document.createElement('aside');
  box.id = 'backup-reminder';
  box.setAttribute('aria-labelledby','backup-heading');
  box.innerHTML = `<strong id="backup-heading">${text('Back up your progress','İlerlemeni yedekle')}</strong>
    <p class="hint">${text('Save drafts to your library first. Keep the backup for both languages private.',
      'Önce taslaklarını kitaplığına kaydet. İki dili de içeren yedeğini gizli tut.')}</p>
    <div class="actions">
      <a href="./cards/index.html#transfer">${text('Open backups','Yedekleri aç')}</a>
      <button type="button">${text('Remind me in 2 weeks','2 hafta sonra hatırlat')}</button>
    </div>`;
  $('missions').append(box);
  box.querySelector('button').onclick = () => {
    try { localStorage.setItem('nr-backup-after',String(Date.now() + 14 * day)); }
    catch {
      box.removeAttribute('aria-labelledby');
      box.setAttribute('role','status');
      box.textContent = text('Reminder hidden for now. Browser storage is unavailable.',
        'Hatırlatıcı şimdilik gizlendi. Tarayıcıya kaydedilemedi.');
      return;
    }
    box.remove();
    $('missions').querySelector('.today-rank')?.focus({preventScroll:true});
  };
}
