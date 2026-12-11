const panel=document.querySelector('#panel'), statusLabel=document.querySelector('#status');
const count=s=>s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length||0;
const key='neon-reader-history-v1';
let history=[];
try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data))history=data.filter(r=>r&&Number.isFinite(r.wpm));}catch{}
const english=passages.map((p,i)=>[...p,...secondEnglish[i]]).concat(extraEnglish);
const banks={en:english,tr:turkish};
const copy={
en:{ready:'READY',choose:'Choose your next transmission',intro:'Choose a language, domain, and passage. The timer begins when the passage appears.',language:'LANGUAGE',domain:'WRITING DOMAIN',passage:'PASSAGE',start:'Start timed read →',words:'WORDS',done:'Finish reading →',cancel:'Cancel run',check:'Comprehension check',checkHint:'Your reading timer has stopped. Answer both questions.',reveal:'Reveal results →',complete:'RUN REPORT',passed:'Comprehension check passed',missed:'Keep practicing',seconds:'seconds reading',correct:'correct',verified:'This run counts toward your best verified pace.',unverified:'Both answers must be correct to count toward your best verified pace.',answers:'Correct answers',next:'Next domain →',back:'Choose a passage',tip:'Try reading short groups of words together. Slow down when a sentence introduces a new idea.'},
tr:{ready:'HAZIR',choose:'Sıradaki metni seç',intro:'Bir dil, alan ve metin seç. Metin göründüğünde süre başlar.',language:'DİL',domain:'YAZI ALANI',passage:'METİN',start:'Süreli okumaya başla →',words:'KELİME',done:'Okumayı bitir →',cancel:'İptal et',check:'Anlama kontrolü',checkHint:'Okuma süresi durdu. İki soruyu da yanıtla.',reveal:'Sonuçları göster →',complete:'OKUMA RAPORU',passed:'Anlama kontrolü başarılı',missed:'Pratiğe devam',seconds:'saniye okuma',correct:'doğru',verified:'Bu sonuç en iyi doğrulanmış hızına sayılır.',unverified:'En iyi doğrulanmış hıza sayılması için iki yanıt da doğru olmalı.',answers:'Doğru yanıtlar',next:'Sonraki alan →',back:'Metin seç',tip:'Kelimeleri küçük gruplar hâlinde okumayı dene. Yeni bir fikirle karşılaştığında yavaşla.'}
};
let language='en', selectedDomain=0, selectedText=0;
try { const saved=localStorage.getItem('neon-reader-language'); if(saved==='en'||saved==='tr') language=saved; } catch {}
const ui={
 en:{hero:'Read faster.',heroEm:'Keep the meaning.',intro:'Train across 15 writing domains in English and Turkish. Time your read, check what stuck, and build speed without leaving comprehension behind.',eyebrow:'READING LAB / 01',online:'● SYSTEM ONLINE',orb:'COGNITIVE INTERFACE',terminal:'◈ TRAINING TERMINAL',footer:'NEON READER // READING TRAINING LAB',privacy:'PROGRESS STAYS ON THIS DEVICE',runs:'RUNS',unit:'WPM',stats:'Training stats',baselineTitle:'Start with a baseline',baselineIntro:'Your first completed reading in this language is your starting point. Read at a comfortable pace, then answer two questions. Your speed and comprehension matter together.',baselineResult:'Your starting point',baselineNote:'Use this as a reference, not a rating. Reading speed varies by passage and familiarity. Aim to understand the text as you practice.',explanation:'Why',yourAnswer:'Your answer',right:'Correct',wrong:'Not quite'},
 tr:{hero:'Daha hızlı oku.',heroEm:'Anlamı kaçırma.',intro:'Türkçe ve İngilizce 15 farklı alanda pratik yap. Okuma hızını ölç, anladıklarını kontrol et ve anlamdan ödün vermeden hızlan.',eyebrow:'OKUMA LABORATUVARI / 01',online:'● SİSTEM AKTİF',orb:'BİLİŞSEL ARAYÜZ',terminal:'◈ EĞİTİM TERMİNALİ',footer:'NEON READER // OKUMA LABORATUVARI',privacy:'İLERLEMEN BU CİHAZDA SAKLANIR',runs:'OKUMA',unit:'KDK',stats:'Eğitim istatistikleri',baselineTitle:'Başlangıç düzeyini belirle',baselineIntro:'Bu dilde tamamladığın ilk okuma başlangıç noktan olacak. Rahat bir hızda oku ve ardından iki soruyu yanıtla. Hızın ve anlama düzeyin birlikte önemlidir.',baselineResult:'Başlangıç noktan',baselineNote:'Bunu bir değerlendirme değil, karşılaştırma noktası olarak kullan. Okuma hızı metne ve aşinalığa göre değişir. Pratik yaparken metni anlamaya odaklan.',explanation:'Neden',yourAnswer:'Yanıtın',right:'Doğru',wrong:'Tam olarak değil'}
};
function localize(){
 const t=ui[language]; document.documentElement.lang=language;
 document.title=language==='tr'?'Neon Reader — Hız ve Anlama':'Neon Reader — Speed & Comprehension';
 document.querySelector('.hero h1').innerHTML=t.hero+'<br><em>'+t.heroEm+'</em>';
 document.querySelector('.hero .intro').textContent=t.intro;
 document.querySelector('.eyebrow').textContent=t.eyebrow;
 document.querySelector('.online').textContent=t.online;
 document.querySelector('.orb small').textContent=t.orb;
 document.querySelector('.console-head span').textContent=t.terminal;
 document.querySelector('footer span:first-child').textContent=t.footer;
 document.querySelector('footer span:last-child').textContent=t.privacy;
 document.querySelector('.dashboard').setAttribute('aria-label',t.stats);
 document.querySelectorAll('.dashboard > div span')[0].textContent=t.unit;
 document.querySelectorAll('.dashboard > div span')[1].textContent=t.runs;
}
function isBaseline(){return !history.some(r=>(r.language||'en')===language)}
function domains(){return [...new Set(banks[language].map(p=>p[0]))]}
function choices(){return banks[language].filter(p=>p[0]===domains()[selectedDomain])}
function update(){
 const records=history.filter(r=>(r.language||'en')===language);
 document.querySelector('#best').textContent=Math.max(0,...records.filter(r=>r.correct).map(r=>r.wpm))||'—';
 document.querySelector('#runs').textContent=records.length;
 document.querySelector('#domains').textContent=new Set(records.map(r=>r.domain)).size;
 document.querySelectorAll('.dashboard small')[0].textContent=language==='tr'?'EN İYİ DOĞRULANMIŞ HIZ':'BEST VERIFIED PACE';
 document.querySelectorAll('.dashboard small')[1].textContent=language==='tr'?'TAMAMLANAN OKUMA':'COMPLETED RUNS';
 document.querySelectorAll('.dashboard small')[2].textContent=language==='tr'?'KEŞFEDİLEN ALAN':'DOMAINS EXPLORED';
}
function screen(status,html,focus=true){statusLabel.textContent=status;panel.innerHTML=html;if(focus)document.querySelector('#panel-title').focus()}
function lobby(focus){
 const t=copy[language];update();localize();
 screen(t.ready,`<p class="meta">01 / ${t.domain}</p><h2 id="panel-title" tabindex="-1">${t.choose}</h2><p class="hint">${t.intro}</p>
 ${isBaseline()?`<div class="baseline"><strong>${ui[language].baselineTitle}</strong><p>${ui[language].baselineIntro}</p></div>`:''}
 ${history.filter(r=>(r.language||'en')===language).find(r=>r.baseline)?(()=>{const b=history.find(r=>r.baseline&&(r.language||'en')===language);return `<div class="baseline"><strong>${ui[language].baselineResult}</strong><p>${b.wpm} ${ui[language].unit} · ${b.score}/2 ${t.correct}</p></div>`})():''}
 <div class="controls"><label class="field">${t.language}<select id="language"><option value="en" ${language==='en'?'selected':''}>English</option><option value="tr" ${language==='tr'?'selected':''}>Türkçe</option></select></label>
 <label class="field">${t.domain}<select id="domain">${domains().map((d,i)=>`<option value="${i}" ${i===selectedDomain?'selected':''}>${d}</option>`).join('')}</select></label>
 <label class="field">${t.passage}<select id="text">${choices().map((p,i)=>`<option value="${i}" ${i===selectedText?'selected':''}>${p[1]}</option>`).join('')}</select></label><button class="primary" id="start">${t.start}</button></div><p class="hint">${t.tip}</p>`,focus);
 panel.querySelector('#language').onchange=e=>{language=e.target.value;selectedDomain=0;selectedText=0;try{localStorage.setItem('neon-reader-language',language)}catch{}lobby(true)};
 panel.querySelector('#domain').onchange=e=>{selectedDomain=Number(e.target.value);selectedText=0;lobby(true)};
 panel.querySelector('#text').onchange=e=>selectedText=Number(e.target.value);
 panel.querySelector('#start').onclick=read;
}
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
try {
  const stored = JSON.parse(localStorage.getItem(readerKey));
  for (const setting of Object.keys(readerPrefs)) {
    if ([0, 1, 2].includes(stored?.[setting])) readerPrefs[setting] = stored[setting];
  }
} catch {}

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

function read() {
  const t = copy[language];
  const labels = readerCopy[language];
  const passage = choices()[selectedText];
  const [domain, title, body] = passage;
  const words = count(body);
  const baseline = isBaseline();
  document.body.classList.add('reading');
  applyTypography();
  screen(t.words, `
    <div class="reader-heading"><p class="meta">${domain} · ${words} ${t.words}</p>
    <button id="reader-settings" aria-controls="reader-options" aria-expanded="false">${labels.settings}</button></div>
    <h2 id="panel-title" tabindex="-1">${title}</h2>
    <section id="reader-options" hidden aria-labelledby="paused-title">
      <h3 id="paused-title" tabindex="-1">${labels.paused}</h3>
      <div class="controls">${readerSelect('size', labels.size, labels.sizes)}
      ${readerSelect('spacing', labels.spacing, labels.spaces)}</div>
      <p class="reading-sample">${labels.sample}</p>
      <button id="resume" class="primary">${labels.resume}</button>
    </section>
    <div id="reading-content"><p class="passage">${body}</p>
    <div class="actions"><button class="primary" id="done">${t.done}</button>
    <button id="cancel">${t.cancel}</button></div></div>`);
  const settingsButton = panel.querySelector('#reader-settings');
  const settings = panel.querySelector('#reader-options');
  const content = panel.querySelector('#reading-content');
  let segmentStart = performance.now();
  let elapsed = 0;

  function toggleSettings() {
    const opening = settings.hidden;
    if (opening) elapsed += performance.now() - segmentStart;
    else segmentStart = performance.now();
    settings.hidden = !opening;
    content.hidden = opening;
    settingsButton.setAttribute('aria-expanded', String(opening));
    if (opening) panel.querySelector('#paused-title').focus();
    else settingsButton.focus();
  }
  settingsButton.onclick = toggleSettings;
  panel.querySelector('#resume').onclick = toggleSettings;
  settings.onchange = event => {
    const select = event.target;
    readerPrefs[select.dataset.setting] = Number(select.value);
    applyTypography();
    try { localStorage.setItem(readerKey, JSON.stringify(readerPrefs)); } catch {}
  };
  panel.querySelector('#done').onclick = () => {
    const seconds = (elapsed + performance.now() - segmentStart) / 1000;
    document.body.classList.remove('reading');
    quiz(seconds, words, passage, baseline);
  };
  panel.querySelector('#cancel').onclick = () => {
    document.body.classList.remove('reading');
    lobby(true);
  };
}
function quiz(seconds,words,p,baseline){
 const t=copy[language], questions=[[p[3],...p.slice(4,7)],[p[7],...p.slice(8,11)]];
 screen('03 / '+t.check,`<p class="meta">03 / ${t.check}</p><h2 id="panel-title" tabindex="-1">${t.check}</h2><p class="hint">${t.checkHint}</p><form>${questions.map((q,n)=>{let order=[0,1,2];for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}return `<fieldset><legend>${n+1}. ${q[0]}</legend>${order.map(i=>`<label class="option"><input type="radio" name="answer${n}" value="${i}" required>${q[i+1]}</label>`).join('')}</fieldset>`}).join('')}<div class="actions"><button class="primary">${t.reveal}</button><button type="button" id="cancel">${t.cancel}</button></div></form>`);
 panel.querySelector('#cancel').onclick=()=>lobby(true);
 panel.querySelector('form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target),selected=[0,1].map(i=>Number(data.get('answer'+i))),score=selected.filter(i=>i===0).length,wpm=Math.round(words*60/Math.max(1,seconds)),correct=score===2;
 history.push({domain:p[0],language,wpm,correct,score,baseline});try{localStorage.setItem(key,JSON.stringify(history))}catch{}update();result({wpm,score,seconds,questions,selected,baseline,explanations:explanationBank[language][banks[language].indexOf(p)]})};
}
function result({wpm,score,seconds,questions,selected,baseline,explanations}){
 const t=copy[language],u=ui[language];
 screen(t.complete,`<p class="meta">04 / ${t.complete}</p><h2 id="panel-title" tabindex="-1">${baseline?u.baselineResult:(score===2?t.passed:t.missed)}</h2>${baseline?`<p class="hint">${u.baselineNote}</p>`:''}<p class="metric">${wpm} <small>${u.unit}</small></p><p class="hint">${seconds.toFixed(1)} ${t.seconds} · ${score}/2 ${t.correct}. ${score===2?t.verified:t.unverified}</p>${questions.map((q,i)=>`<div class="answer-review"><strong>${i+1}. ${q[0]}</strong><p>${u.yourAnswer} — ${q[selected[i]+1]} · ${selected[i]===0?u.right:u.wrong}</p><p>${t.answers} — ${q[1]}</p><p class="hint">${u.explanation} — ${explanations[i]}</p></div>`).join('')}<p class="hint">${t.tip}</p><div class="actions"><button id="next" class="primary">${t.next}</button><button id="choose">${t.back}</button></div>`);
 panel.querySelector('#next').onclick=()=>{selectedDomain=(selectedDomain+1)%domains().length;selectedText=0;lobby(true)};
 panel.querySelector('#choose').onclick=()=>lobby(true);
}
lobby(false);
