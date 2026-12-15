'use strict';

// Separate from learning records, backups and account sync. Only curriculum
// labels are allowed through, even after a local edit or a curriculum update.
function checkedPlan(value, subjects) {
  if (![1,2,3].includes(value?.goal) || ![1,2,3,4,5].includes(value.level) || !Array.isArray(value.topics)) return null;
  const topics = subjects.filter(name => value.topics.includes(name)).slice(0,3);
  return {goal:value.goal,level:value.level,topics};
}
const planKey = () => 'neon-reader-plan-v1-' + language;
function readingPlan() {
  return checkedPlan(Words.load(planKey()), domains());
}

function betaLinks() {
  return `<div class="beta-links">
    <a href="./welcome.html">Neon Reader 5.3</a>
    <a href="./help.html#faq">${text('Help','Yardım')}</a>
    <a href="./help.html#privacy">${text('Privacy','Gizlilik')}</a>
    <a href="./help.html#terms">${text('Terms','Koşullar')}</a>
    <a href="./help.html#feedback">${text('Feedback','Geri bildirim')}</a>
  </div>`;
}
function renderPlanPrompt() {
  if (readingPlan() || Words.load(planKey()) === 'later') return;
  $('overview').insertAdjacentHTML('beforeend',`<aside class="plan-prompt">
    <button id="make-plan">${glyph('target',20)}${text('Set up my reading plan','Okuma planımı oluştur')}</button>
    <span>${text('Choose a daily goal and favourite topics.','Günlük hedefini ve sevdiğin konuları seç.')}</span>
    <button id="plan-later" class="link">${text('Later','Daha sonra')}</button>
  </aside>`);
  $('make-plan').onclick = openReadingPlan;
  $('plan-later').onclick = () => {
    if (save(planKey(),'later')) {
      $('plan-later').closest('aside').remove();
      $('today-title').focus({preventScroll:true});
    }
  };
}

let assessmentPassage = null;
function openReadingPlan() {
  const existing = readingPlan();
  const choices = existing || {goal:2,level:suggestedLevel(),topics:[]};
  const hasHistory = qualifiedRuns().length > 0;
  const title = text('Reading plan','Okuma planı');
  const step = (number, html) => {
    modal.innerHTML = `<div class="between">
      <small class="plan-step">${language.toUpperCase()} · ${number} / 2</small>
      <button id="plan-close">${text('Cancel','Vazgeç')}</button>
    </div><h2 tabindex="-1" id="plan-title">${title}</h2>${html}`;
    $('plan-close').onclick = () => modal.close();
    modal.onclose = null;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    $('plan-title').focus({preventScroll:true});
  };
  function edit() {
    step(1,`<div class="plan-fields">
      ${field('plan-goal',text('Daily readings','Günlük okuma sayısı'),
        [[1,text('One','Bir')],[2,text('Two','İki')],[3,text('Three','Üç')]],choices.goal)}
      ${hasHistory ? '' : field('plan-level',text('Starting level','Başlangıç seviyesi'),
        levels().slice(1).map((l,i)=>[i+1,l]),choices.level)}
    </div>
    <fieldset class="plan-topics"><legend>${text('Favourite topics','Sevdiğin konular')}</legend>
      <p id="topic-limit" class="hint" aria-live="polite"></p>
      <div>${domains().map(topic=>`<label><input type="checkbox" value="${esc(topic)}" ${choices.topics.includes(topic)?'checked':''}>
        <span>${esc(topic)}</span></label>`).join('')}</div>
    </fieldset>
    <p class="hint">${text('This plan stays in this browser for English. You can edit it in Settings.',
      'Bu Türkçe planı yalnızca bu tarayıcıda saklanır. Ayarlar’dan düzenleyebilirsin.')}</p>
    <div class="actions"><button id="plan-continue" class="primary">${text('Continue','Devam et')} →</button>
      ${existing ? `<button id="plan-reset">${text('Reset plan','Planı sıfırla')}</button>` : ''}
    </div>`);
    const boxes = [...modal.querySelectorAll('.plan-topics input')];
    const update = () => {
      choices.topics = boxes.filter(b=>b.checked).map(b=>b.value);
      for (const box of boxes) box.disabled = !box.checked && choices.topics.length >= 3;
      $('topic-limit').textContent = text('Choose up to three','En fazla üç konu seç') + ' · ' + choices.topics.length + ' / 3';
    };
    update();
    for (const box of boxes) box.onchange = update;
    $('plan-continue').onclick = () => {
      choices.goal = Number($('plan-goal').value);
      if (!hasHistory) choices.level = Number($('plan-level').value);
      preview();
    };
    if ($('plan-reset')) $('plan-reset').onclick = () => {
      if (!confirm(text('Reset your English plan? Your reading history and library will stay as they are.',
        'Türkçe planını sıfırlamak istiyor musun? Geçmişin ve kitaplığın korunur.'))) return;
      try { localStorage.removeItem(planKey()); }
      catch { alert(text('Could not reset the plan.','Plan sıfırlanamadı.')); return; }
      finish();
    };
  }
  function finish(index) {
    modal.close();
    level = 0;
    selected = index ?? recommend();
    navigate('train');
    if (index != null) {
      mode = 'classic';
      assessmentPassage = bank()[index];
      read(assessmentPassage,index);
    }
  }
  function preview() {
    const target = hasHistory ? suggestedLevel() : choices.level;
    const index = LearningMetrics.recommend(runs(),target,bank(),difficulty[language],skills[language],choices.topics);
    const [domain, name, body] = bank()[index];
    step(2,`<p>${text('Daily goal','Günlük hedef')} · ${choices.goal}
      ${choices.topics.length ? ' · '+choices.topics.map(esc).join(', ') : ''}</p>
    <p class="hint">${text('Your level and missed skills come first. When several readings fit, your topics help choose one.',
      'Önce seviyene ve zorlandığın becerilere bakarız. Birden fazla metin uyduğunda sevdiğin konulara öncelik veririz.')}</p>
    <div class="plan-preview">
      <small>${text('Optional reading check','İsteğe bağlı okuma testi')}</small>
      <h3>${esc(name)}</h3>
      <p>${esc(domain)} · ${levels()[target]} · ${count(body)} ${text('words','kelime')}</p>
      <p class="hint">${text('Read at your own pace in Classic mode, then answer two questions. The timer starts when you open the text. Completed timed results go into your progress.',
        'Klasik modda kendi hızında oku ve iki soruyu yanıtla. Metni açınca süre başlar. Tamamladığın süreli okumalar ilerlemene eklenir.')}</p>
    </div>
    <div class="actions">
      <button id="plan-check" class="primary">${text('Save & start check','Kaydet ve teste başla')}</button>
      <button id="plan-save">${text('Save plan only','Yalnızca planı kaydet')}</button>
      <button id="plan-back" class="link">${text('Back','Geri')}</button>
    </div>`);
    $('plan-back').onclick = edit;
    $('plan-save').onclick = () => { if (save(planKey(),choices)) finish(); };
    $('plan-check').onclick = () => { if (save(planKey(),choices)) finish(index); };
  }
  edit();
}

function assessmentFeedback(checks) {
  const missed = checks.find(c=>!c.correct);
  const tips = text({
    M:'Sum up the whole passage in one sentence before you choose an answer.',
    V:'Try a substitute for the unfamiliar word and reread the sentence.',
    D:'After each paragraph, recall one specific detail.',
    I:'Find the clue that makes your conclusion more likely.'
  },{
    M:'Bir yanıt seçmeden önce metnin tamamını tek cümlede özetle.',
    V:'Bilmediğin kelimenin yerine başka bir kelime koyup cümleyi yeniden oku.',
    D:'Her paragraftan sonra belirli bir ayrıntıyı hatırlamaya çalış.',
    I:'Çıkarımını destekleyen ipucunu bul.'
  });
  return `<div class="plan-preview" id="plan-feedback"><strong>${text('For your next reading','Sıradaki okuman için')} · ${levels()[suggestedLevel()]}</strong>
    <p>${missed ? tips[missed.skill] : text('Both answers were correct. Try a fresh passage and explain the main idea from memory.',
      'İki yanıtın da doğru. Yeni bir metin oku ve ana fikri hafızandan anlatmaya çalış.')}</p></div>`;
}

if (typeof module !== 'undefined') module.exports = {checkedPlan};
