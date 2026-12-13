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

function read(passage,index,sourceURL,articleId) {
  const [domain,title,original] = passage;
  const article = articleId && savedTexts().find(a=>a.id === articleId && a.body === original);
  const offset = Annotations.resume(article);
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
      <button id="reader-settings" aria-controls="reader-options" aria-expanded="false">${labels.settings}</button>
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
      ${offset ? `<p class="resume-note">${text('Resumed · Only the remaining text is timed.','Kaldığın yerden · Yalnızca kalan metnin süresi ölçülür.')}
        <button id="restart" class="link">${text('Start over','Baştan başla')}</button></p>` : ''}
      ${article ? `<div class="reading-tools">
        ${!paced ? `<button id="mark-text">${text('Highlight','Vurgula')}</button>
          <button id="idea-from-text">${text('Idea card','Fikir kartı')}</button>` : ''}
        <button id="bookmark">${text('Bookmark','İşaretle')}</button>
        <button id="save-exit">${cancel}</button>
        <small id="reader-status" role="status">${paced ? text('Switch to Classic to highlight.','Vurgulamak için Klasik modunu seç.') :
          text('Select text or tap a section.','Metin seç veya bir bölüme dokun.')}</small>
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
  const offsets = [0];
  for (const chunk of chunks) offsets.push(offsets.at(-1)+Math.max(1,count(chunk))*60000/pace);
  let timer;
  let active = -1;
  let complete = false;
  let paused = false;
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
  const tracking = article && trackArticle(area,article,offset,paced ?
    () => chunks.slice(0,Math.max(0,active)).join('').length : null);
  if (article) {
    $('save-exit').onclick = () => $('cancel').click();
    if (offset) $('restart').onclick = () => {
      if (!tracking.restart()) return;
      finish(false,true);
      read(passage,index,sourceURL,articleId);
    };
    area.addEventListener('idea-request', event=>{
      elapsed = time();
      paused = true;
      newConcept({source:title,sourceURL,articleId,context:event.detail});
      modal.addEventListener('close',()=>{
        start = performance.now();
        paused = false;
        if (document.hidden) toggleSettings();
      },{once:true});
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
    paused = !paused;
    $('reader-options').hidden = !paused;
    $('reading-content').hidden = paused;
    $('reader-settings').setAttribute('aria-expanded', String(paused));
    if (paused) $('paused-title').focus();
    else {
      $('reader-settings').focus({preventScroll:true});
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
    readerPrefs[event.target.dataset.setting] = Number(event.target.value);
    applyTypography();
    save(readerKey,readerPrefs);
  };
  function finish(completed = false, restarting = false) {
    if (tracking) tracking.finish(completed,restarting);
    clearTimeout(timer);
    document.removeEventListener('visibilitychange',visibility);
  }
  $('cancel').onclick = $('stop').onclick = () => {
    finish();
    navigate(view);
  };
  $('done').onclick = () => {
    const seconds = Math.max(time()/1000,1);
    finish(true);
    const run = {language,mode,words,seconds,wpm:Math.round(words*60/seconds)};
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
    <p class="hint">${text('The timer has stopped. Answer both questions.', 'Süre durdu. İki soruyu da yanıtla.')}</p>
    <form>${fields.join('')}<div class="actions">
      <button class="primary">${text('Reveal results','Sonuçları göster')} →</button>
      <button type="button" id="cancel">${text('Cancel run','İptal et')}</button>
    </div></form>`);
  $('cancel').onclick = () => navigate('train');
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

function completeRun(run,passage,checks,sourceURL) {
  records = readRecords();
  run.at = Date.now();
  run.id = crypto.randomUUID();
  run.baseline = !run.practice && !runs().length;
  run.xp = run.practice ? 0 : 10 + 20*run.score;
  records.push(run);
  save(key,records);
  const title = run.baseline ? text('Your starting point','Başlangıç noktan') : text('Reading report','Okuma raporu');
  const result = run.practice ? text('Practice','Alıştırma') : run.score + '/2 ' + text('correct','doğru') + ' · +' + run.xp + ' XP';
  screen(title,`
    <p class="metric">${run.wpm} <small>${unit()}</small></p>
    <p>${modeNames()[mode]} · ${run.seconds.toFixed(1)} ${text('seconds','saniye')} · ${result}</p>
    ${run.baseline ? `<p class="hint">${text('Compare future readings at a similar difficulty. Keep both answers in mind as you increase speed.', 'Benzer zorluktaki okumalarını karşılaştır. Hızlanırken iki soruyu da doğru yanıtlamaya çalış.')}</p>` : ''}
    ${checks.map((q,i)=>`<div class="answer-review">
      <small class="${q.correct?'good':'review'}">${skillLabels()[q.skill]} · ${q.correct?text('Correct','Doğru'):text('Missed','Yanlış')}</small>
      <h3>${i+1}. ${esc(q.question)}</h3>
      <p>${text('Your answer','Yanıtın')} · ${esc(q.answer)}</p>
      ${q.correct?'':`<p>${text('Correct answer','Doğru yanıt')} · ${esc(q.key)}</p>`}
      <p class="hint">${esc(q.explanation)}</p></div>`).join('')}
    <div class="actions">
      ${run.practice?'':`<button id="next" class="primary">${text('Recommended next','Sıradaki öneri')} · ${bank()[recommend()][1]} →</button>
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
    $('next').onclick = () => choose(recommend());
    $('domain-next').onclick = () => choose((domains().indexOf(run.domain)+1)%domains().length);
  }
  $('choose').onclick = () => navigate(run.practice ? 'library' : view);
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
        $('saved').textContent = term + text(' saved',' kaydedildi');
        document.querySelector('.online').textContent = text('Cards','Kartlar') + ' · ' + due();
      }
    };
    if (navigator.locks) await navigator.locks.request(Words.deckKey,commit);
    else commit();
  };
}
