'use strict';
const readerCopy = {
  en: {
    settings: 'Reading settings', size: 'Text size', spacing: 'Line spacing',
    sizes: ['Standard', 'Large', 'Extra large'], spaces: ['Compact', 'Standard', 'Wide'],
    resume: 'Resume reading', paused: 'Reading timer paused',
    sample: 'Rain softened the outlines of the buildings. Across the street, a light came on.'
  },
  tr: {
    settings: 'Okuma ayarları', size: 'Yazı boyutu', spacing: 'Satır aralığı',
    sizes: ['Normal', 'Büyük', 'Çok büyük'], spaces: ['Dar', 'Normal', 'Geniş'],
    resume: 'Okumaya devam et', paused: 'Okuma süresi duraklatıldı',
    sample: 'Yağmur binaların hatlarını belirsizleştirdi. Sokağın karşısında bir ışık yandı.'
  }
};
const readerSizes = ['1.125rem', '1.375rem', '1.625rem'];
const readerSpacing = ['1.45', '1.7', '2'];
const readerPrefs = {size: 0, spacing: 1};
const readerKey = 'neon-reader-typography-v1';
function loadTypography() {
  const stored = Words.load(readerKey);
  readerPrefs.size = [0, 1, 2].includes(stored?.size) ? stored.size : 0;
  readerPrefs.spacing = [0, 1, 2].includes(stored?.spacing) ? stored.spacing : 1;
}
loadTypography();

function applyTypography() {
  panel.style.setProperty('--reader-size', readerSizes[readerPrefs.size]);
  panel.style.setProperty('--reader-spacing', readerSpacing[readerPrefs.spacing]);
}

function readerSelect(setting, label, options) {
  return `<label class="field">${label}<select data-setting="${setting}">
    ${options.map((option, index) =>
      `<option value="${index}" ${readerPrefs[setting] === index ? 'selected' : ''}>${option}</option>`
    ).join('')}
  </select></label>`;
}

// Home keeps a short, device-only list of opens. The shelf remains the
// authority for text, position, deletion and completion, even after a sync.
const ReaderResume = (() => {
  const key = () => 'neon-reader-recent-v1-'+language;
  const validId = id => typeof id==='string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id);
  const time = value => Number.isSafeInteger(value) && value>0 && value<=Date.now() ? value : 0;
  const opens = () => Words.list(key()).slice(0,3)
    .filter(row=>validId(row?.id) && time(row.at))
    .map(({id,at})=>({id,at}));
  function record(article) {
    if (article.language!==language || !validId(article.id)) return;
    const rows = opens().filter(row=>row.id!==article.id);
    rows.unshift({id:article.id,at:Date.now()});
    // A quota error on incidental metadata must never interrupt reading.
    try { localStorage.setItem(key(),JSON.stringify(rows.slice(0,3))); } catch {}
  }
  function recent(source = TrailSources.build()) {
    const order = new Map(opens().map(({id,at})=>[id,at]));
    const candidates = [];
    for (const item of savedTexts()) {
      if (item.language!==language || !validId(item.id)) continue;
      const row = source.rows.get(CollisionSources.key({kind:'article',id:item.id}));
      if (row?.kind!=='article' || !/[\p{L}\p{N}]/u.test(item.body)) continue;
      const offset = Annotations.resume(item);
      // Earlier installations have positions but no list of opens. Never
      // promote a new import, favourite toggle or note to a reading session.
      if (!offset && !order.has(item.id)) continue;
      const openedAt = order.get(item.id) ?? (time(item.positionAt) || time(item.updated));
      candidates.push({item,row,offset,openedAt});
    }
    const speed = speedEstimate();
    return candidates.sort((a,b)=>b.openedAt-a.openedAt).slice(0,3).map(({item,row,offset,openedAt})=>{
      const finished = !!item.finished;
      const percent = finished ? 100 : offset ? Math.min(99,Math.max(1,Math.round(100*offset/item.body.length))) : 0;
      const minutes = finished ? 0 : Math.max(1,Math.ceil(count(item.body.slice(offset))/speed));
      // Use the same address-masked text as Rabbit Holes, retaining the
      // original UTF-16 offsets for the reader. Never show annotation notes.
      const excerpt = row.redacted ? '' : CollisionSources.trim(source.passage(row,offset).text,140);
      return {id:item.id,title:row.name,offset,excerpt,percent,minutes,openedAt,finished};
    });
  }
  function open(id) {
    const item = savedTexts().find(a=>a.id===id && a.language===language);
    if (!item || !count(item.body)) return navigate('library');
    openArticle(item);
  }
  return {recent,open,record};
})();

function read(passage,index,sourceURL,articleId,jumpTo) {
  const [domain,title,original] = passage;
  const article = articleId && savedTexts().find(a=>a.id === articleId && a.body === original);
  const offset = Annotations.resume(article,jumpTo);
  const body = original.slice(offset);
  const labels = readerCopy[language];
  const words = count(body);
  document.body.className = 'reading';
  applyTypography();
  const paced = mode !== 'classic';
  const pulse = mode === 'pulse';
  const cancel = article ? text('Save & exit','Kaydet ve çık') : text('Cancel run','İptal et');
  screen(title, `
    <div class="reader-heading"><p class="meta">${esc(domain)} · ${words} ${text('words','kelime')}</p>
      <div class="reader-actions">
        ${paced ? '' : Immersion.tools()}
        <button id="reader-settings" aria-controls="reader-options" aria-expanded="false" aria-label="${labels.settings}" title="${labels.settings}">
          ${glyph('sliders',18)}<span>${labels.settings}</span>
        </button>
      </div>
    </div>
    <section id="reader-options" hidden>
      <h3 id="paused-title" tabindex="-1">${labels.paused}</h3>
      <div class="controls">${readerSelect('size',labels.size,labels.sizes)}
      ${readerSelect('spacing',labels.spacing,labels.spaces)}</div>
      <p class="reading-sample">${labels.sample}</p>
      <button id="resume" class="primary">${labels.resume}</button>
      <button id="stop">${cancel}</button>
    </section>
    <div id="reading-content">
      <p id="listening-note" class="meta" hidden>${text('Listening practice · Untimed','Dinleme alıştırması · Süresiz')}</p>
      ${offset ? `<p class="resume-note"><span id="resume-message">${text('Showing the rest of this article. Only this part is timed.','Makalenin devamını okuyorsun. Yalnızca bu bölümün süresi ölçülür.')}</span>
        <button id="restart" class="link">${text('Start over','Baştan başla')}</button></p>` : ''}
      ${article ? `<div class="reading-tools">
        ${!paced ? `<button id="mark-text">${text('Highlight','Vurgula')}</button>
          <button id="idea-from-text">${text('Idea card','Fikir kartı')}</button>` : ''}
        <button id="bookmark">${text('Bookmark','İşaretle')}</button>
        <button id="save-exit">${cancel}</button>
        <button id="reader-places" aria-haspopup="dialog" hidden></button>
        <small id="reader-status" role="status">${paced ? text('Switch to Classic to highlight.','Vurgulamak için Klasik modunu seç.') :
          text('Select text or tap a sentence.','Metin seç veya bir cümleye dokun.')}</small>
      </div>` : ''}
      ${paced ? `<div class="player"><button id="pause">${text('Pause','Duraklat')}</button>
      <progress id="position" aria-label="${text('Progress','İlerleme')}"></progress>
      <small>${pace} ${unit()}</small></div>` : ''}
      <div class="passage" id="passage"></div>
      <div class="actions"><button class="primary" id="done" ${pulse?'disabled':''}>${text('Finish reading','Okumayı bitir')} →</button>
      <button id="cancel">${cancel}</button></div>
    </div>`);
  const area = $('passage');
  const chunks = paced ? body.match(/(?:\s*\S+){1,3}/gu) : [];
  if (!paced && !article) area.textContent = body;
  if (pulse) area.classList.add('pulse');
  if (mode === 'flow') {
    const fragment = document.createDocumentFragment();
    for (const chunk of chunks) {
      const span = document.createElement('span');
      span.textContent = chunk;
      fragment.append(span);
    }
    area.append(fragment);
  }
  const offsets = [0], positions = [0];
  for (const chunk of chunks) {
    offsets.push(offsets.at(-1)+Math.max(1,count(chunk))*60000/pace);
    positions.push(positions.at(-1)+chunk.length);
  }
  let timer;
  let active = -1;
  let complete = false;
  let paused = false;
  let listened = false;
  let assisted = false;
  let tools;
  let elapsed = 0;
  let start = performance.now();
  let scrollPosition = 0;
  const time = () => elapsed + (paused || (pulse && complete) ? 0 : performance.now()-start);

  function advance() {
    const now = time();
    if (now >= offsets.at(-1)) {
      if (pulse) elapsed = now;
      complete = true;
      $('done').disabled = false;
      $('pause').hidden = true;
      $('position').value = 1;
      if (!pulse) area.querySelector('.active')?.classList.remove('active');
      else area.textContent = text('Complete','Tamamlandı');
      return;
    }
    let next = Math.max(active,0);
    while (offsets[next+1] <= now) next++;
    if (pulse) area.textContent = chunks[next].trim();
    else {
      area.children[active]?.classList.remove('active');
      const span = area.children[next];
      span.classList.add('active');
      const rect = span.getBoundingClientRect();
      if (rect.bottom > innerHeight - 55 || rect.top < 70) span.scrollIntoView({block:'center'});
    }
    active = next;
    $('position').value = (active+1)/chunks.length;
    timer = setTimeout(advance, Math.max(0,offsets[active+1]-time()));
  }
  const tracking = article && trackArticle(area,article,offset,
    paced ? () => positions[Math.max(0,active)] : null,openDialog,at=>{
      // A jump starts a fresh interval. Count and time only the new text.
      finish(false,true);
      read(passage,index,sourceURL,articleId,at);
    });
  function openDialog(open) {
    clearTimeout(timer);
    elapsed = time();
    tools?.pause(true,true);
    paused = true;
    open();
    modal.addEventListener('close',()=>{
      if (!area.isConnected) return;
      start = performance.now();
      paused = false;
      if (document.hidden) toggleSettings();
      else if (paced && !complete) advance();
      else tools?.pause(false,true);
    },{once:true});
  }
  function listeningPractice(){
    listened = true;
    $('listening-note').hidden = false;
    if (offset) $('resume-message').hidden = true;
    $('paused-title').textContent = labels.settings;
    $('done').textContent = text('Finish practice','Alıştırmayı bitir')+' →';
  }
  const immersion = !paced && Immersion.mount(body,openDialog,listeningPractice);
  const sentences = !paced && typeof Invisible !== 'undefined' && Invisible.supportsTools?.() && Invisible.reader({area,original,offset,tracking,title,index,
    articleId:article?.id,openDialog,listeningPractice});
  if (!paced) tools=focusStudio({area,passage,body,index,articleId,openDialog,
    restart:()=>{if(finish(false,true)) read(passage,index);},
    practice:()=>{
      assisted=true;
      $('listening-note').hidden=false;
      $('listening-note').textContent=text('Untimed practice','Süresiz alıştırma');
      $('paused-title').textContent=labels.settings;
      $('done').textContent=text('Finish practice','Alıştırmayı bitir')+' →';
    }});
  if (article) {
    ReaderResume.record(article);
    $('save-exit').onclick = () => $('cancel').click();
    if (offset) $('restart').onclick = () => {
      if (!tracking.restart()) return;
      finish(false,true);
      read(passage,index,sourceURL,articleId);
    };
    area.addEventListener('idea-request', event=>{
      openDialog(()=>newConcept({source:title,sourceURL,articleId,context:event.detail}));
    });
  }
  if (paced) {
    $('pause').onclick = toggleSettings;
    advance();
  }
  function toggleSettings() {
    if (!paused) {
      tracking?.remember();
      elapsed = time();
      scrollPosition = scrollY;
      clearTimeout(timer);
    } else start = performance.now();
    tools?.pause(!paused);
    paused = !paused;
    $('reader-options').hidden = !paused;
    $('reading-content').hidden = paused;
    $('reader-settings').setAttribute('aria-expanded', String(paused));
    if (immersion) immersion.pause(paused);
    if (sentences) sentences.pause(paused);
    if (paused) $('paused-title').focus();
    else {
      (document.body.classList.contains('focus-reader') ? $('reader-focus') : $('reader-settings')).focus({preventScroll:true});
      window.scrollTo(0,scrollPosition);
      if (paced && !complete) advance();
    }
  }
  function visibility() {
    if (document.hidden && !paused) toggleSettings();
  }
  document.addEventListener('visibilitychange',visibility);
  $('reader-settings').onclick = toggleSettings;
  $('resume').onclick = toggleSettings;
  $('reader-options').onchange = event => {
    if(!event.target.dataset.setting) return;
    readerPrefs[event.target.dataset.setting] = Number(event.target.value);
    applyTypography();
    save(readerKey,readerPrefs);
  };
  function finish(completed = false, restarting = false) {
    if (tracking && !tracking.finish(completed,restarting)) return false;
    tools?.dispose(completed || restarting);
    if (sentences) sentences.dispose();
    if (immersion) immersion.dispose();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange',visibility);
    return true;
  }
  $('cancel').onclick = $('stop').onclick = () => {
    if (finish()) navigate(view);
  };
  $('done').onclick = () => {
    const seconds = Math.max(time()/1000,1);
    if (!finish(true)) return;
    const run = listened || assisted ? {language,mode,words,listened,assisted} :
      {language,mode,words,seconds,wpm:Math.round(words*60/seconds)};
    if (paced) run.target = pace;
    document.body.className = 'session';
    if (index === null) {
      run.practice = true;
      run.title = title;
      if (article) run.articleId = article.id;
      completeRun(run,passage,[],sourceURL);
    } else {
      Object.assign(run,{domain,title,level:difficulty[language][index]});
      quiz(run,passage,index);
    }
  };
}

function quiz(run,passage,index) {
  const questions = [passage.slice(3,7),passage.slice(7,11)];
  const fields = questions.map(([question,...answers],i) => {
    const order = [0,1,2];
    for (let j=2;j>0;j--) {
      const other = Math.floor(Math.random()*(j+1));
      [order[j],order[other]] = [order[other],order[j]];
    }
    return `<fieldset><legend>${i+1}. ${esc(question)}</legend>
      ${order.map(j=>`<label class="option"><input type="radio" name="answer${i}" value="${j}" required>${esc(answers[j])}</label>`).join('')}</fieldset>`;
  });
  screen(text('Comprehension check','Anlama kontrolü'), `
    <p class="hint">${run.listened || run.assisted
      ? text('Try the quiz for practice or restart for a timed reading.',
        'Alıştırma için testi çöz veya süreli okuma için yeniden başla.')
      : LearningMetrics.valid(run)
      ? text('The timer has stopped. Answer both questions.', 'Süre durdu. İki soruyu da yanıtla.')
      : text('This reading was too short to measure. Try the quiz for practice or restart the timer.',
        'Okuma süresi ölçüm için çok kısaydı. Alıştırma için testi çöz veya süreyi yeniden başlat.')}</p>
    ${LearningMetrics.valid(run) ? '' : `<button id="restart-timer">${text('Restart reading','Okumayı yeniden başlat')}</button>`}
    <form>${fields.join('')}<div class="actions">
      <button class="primary">${text('Reveal results','Sonuçları göster')} →</button>
      <button type="button" id="cancel">${text('Cancel run','İptal et')}</button>
    </div></form>`);
  $('cancel').onclick = () => navigate(view);
  if ($('restart-timer')) $('restart-timer').onclick = () => read(passage,index);
  panel.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.target);
    const checks = questions.map(([question,...answers],i) => {
      const choice = Number(data.get('answer'+i));
      return {question,correct:choice===0,answer:answers[choice],key:answers[0],
        explanation:explanationBank[language][index][i],skill:skills[language][index][i]};
    });
    run.score = checks.filter(c=>c.correct).length;
    run.correct = run.score === 2;
    run.skills = checks.map(({skill,correct})=>({skill,correct}));
    completeRun(run,passage,checks);
  };
}

// Keep one stable ID across retries and preserve concurrent writes from other tabs.
// A failed or unreadable history must never be replaced by an empty list.
async function storeSession(run) {
  function commit() {
    const raw = localStorage.getItem(key);
    const history = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(history) || history.some(r=>!Number.isFinite(r?.wpm))) return false;
    if (!history.some(r=>r.id === run.id)) {
      const prior = history.filter(r=>(r.language || 'en') === run.language && r.at <= run.at);
      run.baseline = !run.practice && !LearningMetrics.analyse(prior,run.mode).baseline;
      history.push(run);
      history.sort((a,b)=>(a.at || 0)-(b.at || 0));
      localStorage.setItem(key,JSON.stringify(history));
    }
    records = history;
    return true;
  }
  try {
    // Use the same lock as the restore preview and deck updates.
    return navigator.locks ? await navigator.locks.request(Words.deckKey,commit) : commit();
  } catch { return false; }
}

function exportSession(run) {
  const data = LearningBackup.exportData({getItem:name => name === key ? JSON.stringify([run]) : null});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data],{type:'application/json'}));
  link.download = 'neon-reader-session.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}

window.addEventListener('beforeunload', event => {
  if (!$('retry-session')) return;
  event.preventDefault();
  event.returnValue = true;
});

async function completeRun(run,passage,checks,sourceURL) {
  const heading = $('panel-title');
  if (heading.hasAttribute('aria-busy')) return;
  heading.setAttribute('aria-busy','true');
  run.at = Date.now();
  run.id = crypto.randomUUID();
  run.xp = run.practice ? 0 : 10 + 20*run.score;
  // Listening is practice only, including for personal articles. Short
  // timed personal articles can still be finished and studied.
  if (run.listened || run.assisted || (!run.practice && !LearningMetrics.valid(run))) {
    run.xp = 0;
  } else if (!await storeSession(run)) {
    if (!heading.isConnected) return;
    document.querySelector('footer').textContent = text('Session pending','Oturum kaydedilmeyi bekliyor');
    screen(text('Reading not saved','Okuma kaydedilmedi'),`
      <div class="baseline" role="alert">
        <strong>${esc(run.title)}</strong>
        <p>${text('Check browser storage, then retry. You can also download this session and restore it from Settings.',
          'Tarayıcı depolama alanını kontrol et ve tekrar dene. Bu oturumu indirip Ayarlar’dan geri yükleyebilirsin.')}</p>
        <p id="session-save-status" role="status"></p>
      </div>
      <div class="actions">
        <button class="primary" id="retry-session">${text('Retry save','Tekrar kaydet')}</button>
        <button id="export-session">${text('Download session','Oturumu indir')}</button>
        <button id="discard-session">${text('Leave without saving','Kaydetmeden çık')}</button>
      </div>`);
    $('export-session').onclick = () => exportSession(run);
    $('discard-session').onclick = () => {
      if (confirm(text('Leave this session unsaved?','Kaydetmeden çıkılsın mı?'))) navigate(view);
    };
    const retry = $('retry-session');
    retry.onclick = async () => {
      retry.disabled = true;
      $('session-save-status').textContent = text('Saving…','Kaydediliyor…');
      if (!await storeSession(run)) {
        if (!retry.isConnected) return;
        $('session-save-status').textContent = text('Still unable to save. Download this session before leaving.',
          'Hâlâ kaydedilemiyor. Çıkmadan önce bu oturumu indir.');
        retry.disabled = false;
        retry.focus();
        return;
      }
      if (retry.isConnected) readingReport(run,passage,checks,sourceURL);
    };
    return;
  }
  if (heading.isConnected) readingReport(run,passage,checks,sourceURL);
}

function readingReport(run,passage,checks,sourceURL) {
  const timed = LearningMetrics.valid(run);
  document.querySelector('footer').textContent = timed || (run.practice && !run.listened) ?
    text('Progress saved in this browser','İlerlemen bu tarayıcıda saklanır') : '';
  const title = run.baseline ? text('Your starting point','Başlangıç noktan') : text('Reading report','Okuma raporu');
  const result = run.practice ? text('Practice','Alıştırma') : run.score + '/2 ' + text('correct','doğru') +
    (timed ? ' · +' + run.xp + ' XP' : '');
  const repeat = !run.practice && timed && LearningMetrics.analyse(runs(),run.mode).repeats.includes(run);
  const attempt = repeat ? text('Reread','Tekrar okuma') : text('First read','İlk okuma');
  screen(title,`
    ${timed ? `<p class="metric">${run.wpm} <small>${unit()}</small></p>` :
      `<p class="baseline" id="unmeasured">${run.assisted ? text('Untimed practice. No speed, history or XP recorded.','Süresiz alıştırma. Hız, geçmiş veya XP kaydı yapılmadı.') : run.listened
        ? text('Listening practice. No speed, history or XP recorded.',
          'Dinleme alıştırması. Hız, geçmiş veya XP kaydı yapılmadı.')
        : run.practice
        ? text('Practice saved. There was too little time to estimate a pace.','Alıştırma kaydedildi. Hızı hesaplamak için süre çok kısaydı.')
        : text('Practice only. This short attempt was excluded from your history, speed and XP.',
          'Yalnızca alıştırma. Bu kısa deneme geçmişe, hız ölçümüne ve XP puanına eklenmedi.')}</p>`}
    <p>${modeNames()[run.mode]}${!run.practice && timed ? ' · '+attempt : ''}${timed ? ' · '+run.seconds.toFixed(1)+' '+text('seconds','saniye') : ''} · ${result}</p>
    ${run.baseline ? `<p class="hint">${text('Compare future readings at a similar difficulty. Keep both answers in mind as you increase speed.', 'Benzer zorluktaki okumalarını karşılaştır. Hızlanırken iki soruyu da doğru yanıtlamaya çalış.')}</p>` : ''}
    ${assessmentPassage === passage && timed ? assessmentFeedback(checks) : ''}
    ${checks.map((q,i)=>`<div class="answer-review">
      <small class="${q.correct?'good':'review'}">${skillLabels()[q.skill]} · ${q.correct?text('Correct','Doğru'):text('Missed','Yanlış')}</small>
      <h3>${i+1}. ${esc(q.question)}</h3>
      <p>${text('Your answer','Yanıtın')} · ${esc(q.answer)}</p>
      ${q.correct?'':`<p>${text('Correct answer','Doğru yanıt')} · ${esc(q.key)}</p>`}
      <p class="hint">${esc(q.explanation)}</p></div>`).join('')}
    <div class="actions">
      ${run.practice?'':`<button id="next" class="primary">${timed ? text('Recommended next','Sıradaki öneri')+' · '+esc(bank()[recommend()][1]) : text('Read again','Yeniden oku')} →</button>
      <button id="domain-next">${text('Next domain','Sonraki alan')}</button>`}
      <button id="choose">${run.practice?text('Library','Kitaplık'):text('Choose a passage','Metin seç')}</button>
    </div>
    <section class="memory-step">
      <div><small>${text('FROM MEMORY','HAFIZADAN')}</small>
        <h3>${text('What is worth remembering?','Neyi hatırlamak istersin?')}</h3>
        <p class="hint">${text('Ask a question and write your own answer. Revisit it tomorrow.','Bir soru sor ve kendi yanıtını yaz. Yarın tekrar et.')}</p></div>
      <button id="idea-after" class="primary">${text('Create an idea card','Fikir kartı oluştur')}</button>
      ${run.practice ? `<button id="study-after">${text('Study article','Makale çalış')}</button>` : ''}
    </section>
    <details class="review-words"><summary>${text('Tap a word to make a flashcard','Kart oluşturmak için kelimeye dokun')}</summary>
    <p id="vocabulary" class="passage"></p><p id="saved" role="status"></p></details>`);
  $('idea-after').onclick = () => newConcept({source:passage[1], sourceURL,
    articleId:run.articleId,context:passage[2],depth:2,builtIn:!run.practice});
  if (run.practice) $('study-after').onclick = () => openArticleStudy({source:passage[1], sourceURL,
    articleId:run.articleId, context:passage[2]});
  if (!run.practice) {
    $('next').onclick = () => timed ? choose(recommend()) : read(passage,bank().indexOf(passage));
    $('domain-next').onclick = () => {
      const name = domains()[(domains().indexOf(run.domain)+1)%domains().length];
      choose(bank().findIndex(row=>row[0]===name));
    };
  }
  $('choose').onclick = () => navigate(run.practice ? 'library' : view);
  if (!run.practice && timed) courseFollowUp(passage);
  const wordsPanel = panel.querySelector('.review-words');
  wordsPanel.ontoggle = () => {
    if (wordsPanel.open && !$('vocabulary').hasChildNodes()) addWords(passage,sourceURL);
  };
}

function addWords([,title,body],sourceURL) {
  const root = $('vocabulary');
  const sentences = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(language,{granularity:'sentence'}).segment(body), part=>part.segment)
    : body.split(/(?<=[.!?])(?=\s)/u);
  const fragment = document.createDocumentFragment();
  sentences.forEach((sentence,id) => {
    const line = document.createElement('span');
    line.dataset.sentence = id;
    const tokens = sentence.split(/([\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*)/gu);
    tokens.forEach((token,i) => {
      if (i%2 === 0) line.append(token);
      else {
        const word = document.createElement('button');
        word.textContent = token;
        line.append(word);
      }
    });
    fragment.append(line);
  });
  root.append(fragment);
  root.onclick = e => {
    if (e.target.tagName !== 'BUTTON') return;
    cardDialog(e.target.textContent,sentences[e.target.parentElement.dataset.sentence].trim(),title,sourceURL);
  };
}

function cardDialog(term,context,source,sourceURL) {
  modal.innerHTML = `<form id="capture">
    <h2>${text('New flashcard','Yeni kart')}</h2>
    <label class="field">${text('Word','Kelime')}<input id="word" maxlength="160" required></label>
    <blockquote>${esc(context)}</blockquote>
    <div id="dictionary"></div>
    <label class="field">${text('Meaning or example','Anlam veya örnek')}<textarea id="meaning" rows="3" maxlength="1500" required></textarea></label>
    <p id="feedback" role="status"></p>
    <div class="actions"><button class="primary">${text('Save card','Kartı kaydet')}</button>
      <button type="button" id="close">${text('Cancel','Vazgeç')}</button></div></form>`;
  $('word').value = term.slice(0,160);
  modal.showModal();
  modal.onclose = Words.bind($('word'),$('meaning'),$('dictionary'),language);
  $('close').onclick = () => modal.close();
  $('capture').onsubmit = async e => {
    e.preventDefault();
    const term = $('word').value.trim();
    const answer = $('meaning').value.trim();
    if (!term || !answer) {
      $('feedback').textContent = text('Enter a word and meaning.', 'Kelimeyi ve anlamını gir.');
      return;
    }
    const commit = () => {
      const cards = deck();
      if (cards.some(c=>c.kind !== 'concept' && c.language===language &&
          c.term.trim().normalize().toLocaleLowerCase(language) === term.normalize().toLocaleLowerCase(language))) {
        $('feedback').textContent = text('Already saved. Edit it under Flashcards.', 'Zaten kayıtlı. Kartlar bölümünden düzenleyebilirsin.');
        return;
      }
      const now = Date.now();
      cards.push({term,answer,context,source,...(sourceURL ? {sourceURL} : {}),language,created:now,updated:now,due:now,id:crypto.randomUUID(),level:0});
      if (save(Words.deckKey,cards)) {
        modal.close();
        const message=term+text(' saved',' kaydedildi');
        if($('saved')) $('saved').textContent=message;
        else if($('pro-status')) $('pro-status').textContent=message;
        readerHeader(language, view, due());
      }
    };
    if (navigator.locks) await navigator.locks.request(Words.deckKey,commit);
    else commit();
  };
}
