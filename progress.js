'use strict';

const ranks = [
  [0,'Initiate'], [500,'Decoder'], [1500,'Neural Runner'],
  [3500,'Synapse'], [7500,'Cortex'], [15000,'Transcendent']
];
const skillLabels = () => text(
  {V:'Vocabulary',I:'Inference',M:'Main idea',D:'Factual recall'},
  {V:'Kelime bilgisi',I:'Çıkarım',M:'Ana fikir',D:'Ayrıntıları hatırlama'}
);
const mean = values => values.length ? Math.round(values.reduce((sum,n)=>sum+n,0)/values.length) : null;
const percent = values => values.length ? mean(values.map(v=>Number(v)*100))+'%' : '—';
const accuracy = data => percent(data.filter(r=>Number.isInteger(r.score)).map(r=>r.score/2));
const classic = data => data.filter(r=>!r.mode || r.mode==='classic');
const speed = data => mean(classic(data).map(r=>r.wpm)) ?? '—';
const reviewXP = r => r.rating === 'good' ? 10 : 5;
const xpFor = (data,log) => data.reduce((sum,r)=>sum+(r.xp || 0),0) + log.reduce((sum,r)=>sum+reviewXP(r),0);

function rankInfo() {
  const xp = xpFor(records,reviews());
  const i = ranks.findLastIndex(([minimum])=>xp >= minimum);
  const [base,name] = ranks[i];
  const next = ranks[i+1];
  return {name,xp,span:next?next[0]-base:1,value:next?xp-base:1,
    next:next ? (next[0]-xp)+' XP → '+next[1] : text('Highest rank','En yüksek rütbe')};
}

function startDay(offset=0) {
  const date = new Date();
  return new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset).getTime();
}

function dailyMissions() {
  const today = startDay();
  const todaysRuns = qualifiedRuns().filter(r=>r.at>=today);
  const readingsToday = records.filter(r=>(r.language || 'en') === language && r.at>=today && (r.practice || LearningMetrics.valid(r)));
  const previous = new Set(qualifiedRuns().filter(r=>!r.at || r.at<today).map(r=>r.domain));
  const log = reviews().filter(r=>r.at>=today);
  const reviewCount = new Set(log.map(r=>r.id)).size;
  const knownCards = new Set(deck().filter(c=>(c.created || c.updated)<today).map(c=>c.id));
  reviews().filter(r=>r.at<today).forEach(r=>knownCards.add(r.id));
  const scheduled = new Set(log.map(r=>r.id));
  for (const card of deck()) {
    if (card.due < startDay(1)) scheduled.add(card.id);
  }
  const target = readingPlan()?.goal || 2;
  const daily = text(['Complete one reading','Complete two readings','Complete three readings'],
    ['Bir okuma tamamla','İki okuma tamamla','Üç okuma tamamla']);
  const goals = [
    [daily[target-1],readingsToday.length,target],
    domains().some(name=>!previous.has(name))
      ? [text('Explore a new domain','Yeni bir alan keşfet'), Number(todaysRuns.some(r=>!previous.has(r.domain))),1]
      : [text('Practice in two domains','İki alanda çalış'),new Set(todaysRuns.map(r=>r.domain)).size,2],
    knownCards.size && scheduled.size
      ? [text('Review flashcards','Kartları tekrar et'),reviewCount,Math.min(10,scheduled.size)]
      : [text('Save a word','Bir kelime kaydet'),Number(deck().some(c=>(c.created || c.updated)>=today)),1]
  ];
  const done = goals.filter(([,n,max])=>n>=max).length;
  const rank = rankInfo();
  const symbols = ['book','compass',knownCards.size && scheduled.size ? 'cards' : 'bookmark'];
  $('missions').innerHTML = `<div class="mission-heading">
    <h2>${glyph('target',22)}${text('Daily missions','Günlük görevler')}</h2>
    <span>${done} / 3</span></div>
    <div class="goals">${goals.map(([label,n,max],i)=>`<div class="goal">
      <i>${glyph(n>=max?'success':symbols[i],18)}</i>
      <div><span>${label}</span><b>${Math.min(n,max)} / ${max}</b>
      <progress aria-label="${label}" value="${Math.min(n,max)}" max="${max}"></progress></div>
    </div>`).join('')}</div>
    <button type="button" class="today-rank">
      <i>${glyph('badge',28)}</i>
      <span><strong>${rank.name} <b>${rank.xp} XP</b></strong>
        <progress aria-label="${text('Rank','Rütbe')}" max="${rank.span}" value="${rank.value}"></progress>
        <small>${rank.next}</small></span>
      ${glyph('next',18)}
    </button>`;
  $('missions').querySelector('.today-rank').onclick = () => navigate('progress');
}

function domainStats(data) {
  return domains().map((name,index)=>{
    const texts = bank().filter(p=>p[0] === name).map(p=>p[1]);
    const attempts = data.filter(r=>r.domain === name && texts.includes(r.title));
    const passed = new Set(attempts.filter(r=>r.score === 2).map(r=>r.title)).size;
    return {name,index,attempts,passed,total:texts.length};
  });
}

function skillTree(focus) {
  const stats = domainStats(qualifiedRuns());
  const symbols = ['brain','heart','chart','scale','telescope','leaf','cpu','landmark','feather',
    'compass','languages','building','pen','palette','earth','map'];
  screen(text('Skill tree','Beceri ağı'), `
    <p class="hint">${text('Choose a domain. The bar counts different passages with a perfect score. Accuracy includes rereads.',
      'Bir alan seç. Çubuk tam puan aldığın farklı metinleri gösterir. Başarı oranına tekrar okumalar dahildir.')}</p>
    <div class="network"><canvas aria-hidden="true"></canvas>
    ${stats.map(s=>`<button class="node stage-${Math.min(3,s.passed)}" data-index="${s.index}">
      <span class="node-icon">${glyph(symbols[s.index],24)}</span>${s.name}
      <small>${s.passed}/${s.total} · ${accuracy(s.attempts)}</small>
      <progress aria-label="${esc(s.name)}" max="${s.total}" value="${s.passed}"></progress>
    </button>`).join('')}</div>`,focus);
  const graph = panel.querySelector('.network');
  const nodes = [...graph.querySelectorAll('.node')];
  nodes.forEach((node,index)=>{
    node.onclick = () => {
      const possible = bank().map((p,i)=>i).filter(i=>bank()[i][0]===stats[index].name);
      const done = qualifiedRuns().map(r=>r.title);
      choose(possible.find(i=>!done.includes(bank()[i][1])) ?? possible[0]);
    };
  });
  const canvas = graph.querySelector('canvas');
  const observer = new ResizeObserver(() => {
    if (!graph.isConnected) return observer.disconnect();
    const ratio = devicePixelRatio || 1;
    canvas.width = graph.clientWidth*ratio;
    canvas.height = graph.clientHeight*ratio;
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio,ratio);
    const accent = getComputedStyle(graph).getPropertyValue('--cyan');
    const columns = nodes.filter(n=>n.offsetTop===nodes[0].offsetTop).length;
    const position = node => [node.offsetLeft+node.offsetWidth/2,node.offsetTop+node.offsetHeight/2];
    function connect(i,j) {
      if (j>=nodes.length) return;
      ctx.beginPath();
      ctx.moveTo(...position(nodes[i]));
      ctx.lineTo(...position(nodes[j]));
      ctx.strokeStyle = accent;
      ctx.globalAlpha = stats[i].passed && stats[j].passed ? .95 : .28;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    nodes.forEach((node,i)=>{
      if ((i+1)%columns) connect(i,i+1);
      connect(i,i+columns);
      if (columns === 2 && i%2===0) connect(i,i+3);
      if (columns === 3 && i%columns===1) {
        connect(i,i+columns-1);
        connect(i,i+columns+1);
      }
    });
  });
  observer.observe(graph);
}

function insight(data,weakest) {
  if (!weakest) return data.length
    ? text('Try an unread passage at the suggested level.','Önerilen seviyede yeni bir metin dene.')
    : text('Complete your first quiz to see your strengths.', 'Güçlü yönlerini görmek için ilk testini tamamla.');
  const hints = text({
    V:'Try substituting a familiar word and check whether the sentence still makes sense.',
    I:'Before drawing a conclusion, find two clues that support it.',
    M:'Summarize the author’s main point in one sentence before the quiz.',
    D:'Pause at the end and recall one name, number or example.'
  },{
    V:'Bildiğin bir sözcüğü yerine koyup cümlenin anlamını kontrol et.',
    I:'Sonuca varmadan önce sonucu destekleyen iki ipucu bul.',
    M:'Testten önce yazarın ana fikrini tek cümlede özetle.',
    D:'Sonda durup bir isim, sayı veya örnek hatırla.'
  });
  return hints[weakest];
}

// Averages across levels describe activity only. The chart uses first
// attempts at one level and, for a paced mode, one selected target speed.
function comparisonPanel(selectedMode) {
  const {first,repeats,excluded,comparison} = LearningMetrics.analyse(runs(),selectedMode);
  const groups = [[text('First reads','İlk okuma'),first],[text('Rereads','Tekrar okuma'),repeats]];
  const split = `<div class="reading-split">${groups.map(([label,items])=>
    `<div><span>${label} · ${items.length}</span><strong>${accuracy(items)}</strong></div>`).join('')}</div>`;
  const note = excluded.length ? `<p class="hint">${text(
    `Excluded due to unreliable timing or incomplete quiz details · ${excluded.length}`,
    `Süre veya test bilgileri yetersiz olduğu için hariç tutulan oturum sayısı · ${excluded.length}`)}</p>` : '';
  if (!comparison) return split + `<p class="hint">${text(
    'Try two new readings of similar length at the same level. In Flow or Pulse, use the same target speed.',
    'Aynı seviyede, benzer uzunlukta iki yeni metin dene. Akış veya Nabız modunda aynı hedef hızı seç.')}</p>` + note;

  const {level,before,after} = comparison;
  const target = selectedMode === 'classic' ? '' :
    ' · ' + text('Target','Hedef') + ' ' + before[0].target + ' ' + unit();
  const sets = [[text('Earlier','Önce'),before],[text('Latest','Sonra'),after]];
  const rate = set => mean(set.map(r=>r.wpm));
  const top = Math.max(1,rate(before),rate(after));
  const size = before[0].words>=500 ? text('Long reads','Uzun metinler') : text('Short reads','Kısa metinler');
  const delta = rate(after)-rate(before);
  const scoreDelta = Math.round(50*meanScore(after))-Math.round(50*meanScore(before));
  const change = value => (value>0?'+':'')+value;
  const difference = before.length>1 && delta>0 && scoreDelta<0 ? text('A faster pace came with fewer correct answers. Try slowing down on the next read.',
    'Hızın arttı, doğru yanıt sayın düştü. Sonraki metinde biraz yavaşlamayı dene.') : '';
  function meanScore(group) { return group.reduce((n,r)=>n+r.score,0)/group.length; }
  const pairing = before.length === 1 ?
    text('One text per group. A single pair is too little to establish a trend.',
      'Her grupta bir metin var. Tek bir karşılaştırma eğilimi göstermez.') :
    text(`Each group averages ${before.length} new passages. Texts can vary in difficulty within a level.`,
      `Her grup ${before.length} yeni metnin ortalamasını gösterir. Aynı seviyedeki metinlerin zorluğu değişebilir.`);
  return split + `<div class="matched-reads">
    <strong>${text('First reads','İlk okumalar')} · ${levels()[level]} · ${size}${target}</strong>
    ${sets.map(([label,set])=>`<div class="read-pair">
      <div><span>${label}</span><b>${rate(set)} ${unit()}</b><b>${accuracy(set)}</b></div>
      <div class="pair-bars" aria-hidden="true">
        <progress max="${top}" value="${rate(set)}"></progress>
        <progress max="2" value="${meanScore(set)}"></progress>
      </div>
    </div>`).join('')}
    <div class="pair-legend"><span>${text('Pace','Hız')} ${change(delta)} ${unit()}</span>
      <span>${text('Accuracy','Doğruluk')} ${change(scoreDelta)} ${text('percentage points','yüzde puan')}</span></div>
    <p class="hint">${difference} ${pairing}</p>
    <details><summary>${text('Passages compared','Karşılaştırılan metinler')}</summary>
      ${sets.map(([label,set])=>`<p>${label} · ${set.map(r=>esc(r.title)).join(', ')}</p>`).join('')}
    </details></div>` + note;
}

function analytics(focus) {
  const data = qualifiedRuns();
  const now = Date.now();
  const log = reviews();
  const model = Insights.snapshot({history:records,cards:deck(),log,lang:language,now});
  const firstReads = model.first;
  const subjects = Insights.subjects(firstReads,bank());
  const rank = rankInfo();
  const tests = firstReads.flatMap(r=>r.skills || []);
  const summary = Object.keys(skillLabels()).map(code=>{
    const testsHere = tests.filter(q=>q.skill===code);
    return {code,tests:testsHere,rate:testsHere.filter(q=>q.correct).length/testsHere.length};
  });
  const thisWeek = model.week.from;
  const weeklyRuns = records.filter(r=>r.at>=thisWeek && r.at<=now);
  const weeklyReviews = log.filter(r=>r.at>=thisWeek && r.at<=now);
  const recentMode = data.at(-1)?.mode || 'classic';
  const recent = records.filter(r=>(r.language || 'en')===language).slice(-8).reverse();
  const sections = [
    ['overview','progress',text('Overview','Genel')],
    ['skills','target',text('Skills','Beceriler')],
    ['week','calendar',text('This week','Bu hafta')],
    ['month','chart',text('Monthly','Aylık')]
  ];
  screen(text('Your progress','İlerlemen'),`
    <div class="report-switch" role="group" aria-labelledby="panel-title">
      ${sections.map(([key,icon,label],i)=>`<button type="button" aria-pressed="${i===0}"
        aria-controls="report-${key}">${glyph(icon,18)}${label}</button>`).join('')}
    </div>
    <section id="report-overview">
    <div class="between"><strong class="good">${rank.name} · ${rank.xp} XP</strong><small>${rank.next}</small></div>
    <progress aria-label="${text('Rank','Rütbe')}" max="${rank.span}" value="${rank.value}"></progress>
    <details><summary>${text('Ranks and XP','Rütbeler ve XP')}</summary>
    <p>${text('10 XP per timed quiz, 20 per correct answer. Each review earns 5 XP or 10 for Good. XP combines both languages.', 'Süreli test başına 10, doğru yanıt başına 20 XP. Kart tekrarı 5, İyi yanıtı 10 XP kazandırır. İki dilin XP puanı ortaktır.')}</p>
    ${ranks.map(([n,name])=>`<div class="between">${name}<b>${n} XP</b></div>`).join('')}</details>
    ${progressAction(model)}
    <section class="reading-comparison">
      <div class="between">
        <h3>${text('Speed and accuracy','Hız ve doğruluk')}</h3>
        <select id="compare-mode" aria-label="${text('Compare reading mode','Okuma modunu karşılaştır')}">${options(Object.entries(modeNames()),recentMode)}</select>
      </div>
      <div id="reading-metrics" aria-live="polite">${comparisonPanel(recentMode)}</div>
    </section>
    ${learningHistory(model)}
    ${recallPanel()}
    ${recent.length ? `<details><summary>${text('Recent readings','Son okumalar')}</summary>${recent.map(r=>`<p>${esc(r.title || r.domain || text('Practice','Alıştırma'))} · ${modeNames()[r.mode || 'classic']} · ${LearningMetrics.valid(r) ? r.wpm+' '+unit() : text('Untimed','Süresiz')} ${Number.isInteger(r.score)?'· '+r.score+'/2':''}</p>`).join('')}</details>` : ''}
    </section>
    <section id="report-skills" hidden>
    <h3>${text('Comprehension · first reads','Anlama · ilk okumalar')}</h3>
    <div class="summary">${summary.map(s=>`<div class="tile"><div class="between">${skillLabels()[s.code]}
      <b>${percent(s.tests.map(q=>q.correct))}</b></div>
      <progress aria-label="${skillLabels()[s.code]}" max="1" value="${s.rate || 0}"></progress>
      <small>${s.tests.length} ${text(s.tests.length===1?'question':'questions','soru')}</small></div>`).join('')}</div>
    ${subjectBreakdown(subjects)}
    <details><summary>${text('Perfect first reads by domain','Alanlara göre ilk okumada tam puan')}</summary>
      ${domainStats(firstReads).filter(s=>s.attempts.length)
        .sort((a,b)=>b.passed/b.attempts.length-a.passed/a.attempts.length || b.passed-a.passed)
        .map(s=>`<div class="between">${esc(s.name)}<b>${s.passed}/${s.attempts.length}</b></div>`).join('') ||
        `<p class="hint">${text('Complete a new reading to see its subject here.','Yeni bir okuma tamamladığında konusu burada görünür.')}</p>`}
    </details>
    <h3>${text('Languages','Diller')}</h3>
    <div class="summary">${['en','tr'].map(lang=>{
      const answers = log.filter(r=>r.language===lang);
      return `<div class="tile"><strong>${lang==='en'?'English':'Türkçe'}</strong>
        <p>${text('Classic average','Klasik ortalama')} · ${speed(qualifiedRuns(lang))} ${unit()}<br>
        ${text('Quiz accuracy','Test başarısı')} · ${accuracy(qualifiedRuns(lang))}<br>
        ${text('Card recall','Kart hatırlama')} · ${percent(answers.map(r=>r.rating==='good'))}</p></div>`;
    }).join('')}</div>
    <p class="hint">${text('Card recall is the share of reviews rated Good. Earlier sessions appear where data is available.', 'Hatırlama oranı İyi olarak işaretlenen tekrarların payıdır. Eski oturumlar mevcut verilerine göre gösterilir.')}</p>
    </section>
    <section id="report-month" hidden></section>
    <section id="report-week" hidden>
    ${personalWeek(model)}
    <h3>${text('Your week · both languages','Haftan · iki dil')}</h3>
    <canvas id="weekly" width="1080" height="760" role="img"></canvas>
    <div class="actions"><button class="primary" id="download">${glyph('download',18)}${text('Download PNG','PNG indir')}</button>
    <button id="share" hidden>${text('Share','Paylaş')}</button></div>
    </section>`,focus);
  bindHistory(model);
  for (const button of panel.querySelectorAll('[data-study-next]')) {
    button.onclick = () => choose(Number(button.dataset.studyNext));
  }
  $('compare-mode').onchange = e => { $('reading-metrics').innerHTML = comparisonPanel(e.target.value); };
  const controls = panel.querySelectorAll('.report-switch button');
  const monthPanel=$('report-month');
  for (const choice of controls) choice.onclick = () => {
    if(choice.getAttribute('aria-controls')==='report-month' && !monthPanel.hasChildNodes()) monthlyPanel(model,monthPanel);
    for (const button of controls) {
      button.setAttribute('aria-pressed',String(button === choice));
      $(button.getAttribute('aria-controls')).hidden = button !== choice;
    }
  };
  drawReport(weeklyRuns,weeklyReviews,rank,thisWeek);
}

function drawReport(data,log,rank,from) {
  const canvas = $('weekly');
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0,0,1080,760);
  gradient.addColorStop(0,'#141e39');
  gradient.addColorStop(.7,'#241e4d');
  gradient.addColorStop(1,'#0d3240');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1080,760);
  ctx.strokeStyle = '#93effc55';
  for (let i=0;i<17;i++) {
    ctx.beginPath();
    ctx.ellipse(945,130,185,65,i*.18,0,Math.PI*2);
    ctx.stroke();
  }
  const draw = (value,x,y,size,color='#f5f3ff',width=900) => {
    ctx.fillStyle=color;
    ctx.font = 'bold '+size+'px system-ui';
    ctx.fillText(value,x,y,width);
  };
  const cyan = '#64e9d5';
  const date = d => new Date(d).toLocaleDateString(language,{month:'short',day:'numeric'});
  draw('◈ NEON READER     /     '+date(from)+' – '+date(Date.now()),60,85,32,cyan);
  draw(rank.name,60,200,76);
  draw('+'+xpFor(data,log)+' XP   ·   '+rank.xp+' XP '+text('total','toplam'),60,265,32,'#bc9cff');
  const measured = data.filter(r=>r.practice || LearningMetrics.valid(r));
  const quizzes = measured.filter(r=>!r.practice);
  const activeDays = new Set([...measured,...log].map(r=>new Date(r.at).toDateString())).size;
  const metrics = [[measured.length,text('Readings','Okuma')],[speed(quizzes),text('Classic WPM','Klasik kelime/dk')],
    [accuracy(quizzes),text('Accuracy','Başarı')],[log.length,text('Card reviews','Kart tekrarı')],
    [activeDays+'/7',text('Active days','Etkin günler')],
    [quizzes.filter(r=>r.correct).length,text('Perfect quizzes','Tam puan')]];
  metrics.forEach(([value,label],i)=>{
    const x=60+(i%3)*335;
    const y=410+Math.floor(i/3)*190;
    draw(value,x,y,62,cyan,312);
    draw(label,x,y+54,29,'#f5f3ff',312);
  });
  canvas.setAttribute('aria-label',rank.name+' · '+metrics.map(m=>m.join(' ')).join(', '));
  $('download').onclick = () => {
    const link=document.createElement('a');
    link.download='neon-reader.png';
    link.href=canvas.toDataURL();
    link.click();
  };
  canvas.toBlob(blob=>{
    if (!blob || !canvas.isConnected) return;
    const file = new File([blob],'neon-reader.png',{type:'image/png'});
    if (navigator.canShare?.({files:[file]})) {
      $('share').hidden=false;
      $('share').onclick=async()=>{
        try { await navigator.share({files:[file]}); }
        catch (e) { if (e.name !== 'AbortError') $('download').click(); }
      };
    }
  });
}

// The overview and weekly report use the same underlying counts. The PNG
// stays aggregate-only, so the learner's titles and card text remain private.
function reportDate(at) {
  return new Date(at).toLocaleDateString(language,{month:'short',day:'numeric'});
}
function reportRate(n,total) {
  if (!total) return '—';
  const rate = Math.round(100*n/total);
  return text(rate+'%','%'+rate);
}
function learningHistory(model) {
  return `<section class="learning-history" aria-labelledby="history-label">
    <div class="history-heading">
      <h3 id="history-label">${text('Words and ideas','Kelimeler ve fikirler')}</h3>
      <select id="history-range" aria-label="${text('Time range','Zaman aralığı')}">${options([
        [7,text('7 days','7 gün')],[28,text('4 weeks','4 hafta')],[84,text('12 weeks','12 hafta')]],28)}</select>
    </div>
    <div class="history-switch" role="group" aria-label="${text('Learning measure','Öğrenme ölçütü')}">
      <button data-series="words" aria-pressed="true">${text('Words saved','Kayıtlı kelimeler')}</button>
      <button data-series="ideas" aria-pressed="false">${text('Idea recall','Fikirleri hatırlama')}</button>
    </div>
    <div id="history-chart"></div>
    <p class="hint" id="history-note"></p>
    <p class="hint">${text('Distinct words in your current deck','Destendeki farklı kelime sayısı')} · <b id="word-total">${model.vocabulary}</b></p>
  </section>`;
}

function bindHistory(model) {
  const tabs = panel.querySelectorAll('[data-series]');
  function draw() {
    const words = panel.querySelector('[data-series][aria-pressed=true]').dataset.series==='words';
    const rows = model.series(Number($('history-range').value));
    const max = words ? Math.max(1,...rows.map(r=>r.words)) : 100;
    const label = row => words ? row.words+text(row.words===1?' new word':' new words',' yeni kelime') :
      row.delayed ? reportRate(row.good,row.delayed)+' · '+row.good+'/'+row.delayed+text(' rated Good',' İyi') :
      text('No delayed reviews','Aralıklı tekrar yok');
    const date = row => reportDate(row.from)+(rows.length===7?'':' – '+reportDate(row.until-1));
    const total = rows.reduce((sum,row)=>sum+(words?row.words:row.delayed),0);
    $('history-chart').innerHTML = total ?
      `<div class="history-bars ${words?'word-series':'recall-series'}">${rows.map(row=>{
        const height = words ? row.words/max : row.delayed ? row.good/row.delayed : 0;
        const value = words ? row.words : reportRate(row.good,row.delayed);
        return `<button aria-label="${date(row)+' · '+label(row)}" aria-pressed="false">
          <span style="height:${100*height}%"></span>
          ${rows.length<=7?`<small aria-hidden="true">${value}</small>`:''}
        </button>`;
      }).join('')}</div>
      <div class="between"><small>${reportDate(rows[0].from)}</small><small>${reportDate(rows.at(-1).until-1)}</small></div>
      <output id="history-point" aria-live="polite"></output>` :
      `<p class="history-empty">${words ? text('No new words in this period. After a quiz, tap a word to save it.',
        'Bu dönemde yeni kelime yok. Testten sonra bir kelimeye dokunarak kaydet.') :
        text('Review an idea card after a day to see your recall here.',
        'Hatırlama oranını görmek için bir gün sonra bir fikir kartını tekrar et.')}</p>`;
    const bars = [...$('history-chart').querySelectorAll('button')];
    bars.forEach((bar,i)=>{
      bar.onclick = () => {
        for (const b of bars) b.setAttribute('aria-pressed',String(b===bar));
        $('history-point').textContent = date(rows[i])+' · '+label(rows[i]);
      };
    });
    if (total) bars.at(rows.findLastIndex(r=>words?r.words:r.delayed)).click();
    $('history-note').textContent = words ? text('Counts each saved word once by its creation date. Undated words only count toward the total.',
      'Her kelime kaydedildiği tarihte bir kez sayılır. Tarihsiz kelimeler yalnızca toplama eklenir.') :
      text('Share of idea reviews you rated Good after a gap of at least 24 hours. Select a bar for the counts.',
        'En az 24 saat ara verdiğin fikir tekrarlarında İyi oranı. Sayıları görmek için bir çubuğa dokun.');
  }
  for (const tab of tabs) tab.onclick = () => {
    for (const other of tabs) other.setAttribute('aria-pressed',String(other===tab));
    draw();
  };
  $('history-range').onchange = draw;
  draw();
}

function subjectBreakdown(subjects) {
  const names = group => group.map(g=>esc(g.domain)).join(' · ');
  return `<section class="subject-scores">
    <h3>${text('Understanding by subject','Konulara göre anlama')}</h3>
    ${subjects.strong.length ? `<div class="reading-split">
      <div><span>${text('Highest accuracy','En yüksek başarı')}</span><strong>${names(subjects.strong)}</strong></div>
      <div><span>${text('Practise next','Çalışma önerisi')}</span><strong>${names(subjects.practice)}</strong></div>
    </div>` : ''}
    <p class="hint">${text('Correct answers on first reads across all levels and modes. To compare subjects, read three different texts in each. Tied scores stay together.',
      'Tüm mod ve seviyelerde ilk okumada verdiğin doğru yanıtlar. Karşılaştırmak istediğin her konuda üç farklı metin oku. Eşit puanlar birlikte gösterilir.')}</p>
    ${subjects.list.map(item=>`<div class="subject-row"><span>${esc(item.domain)}</span>
      <progress aria-hidden="true" max="${item.total}" value="${item.correct}"></progress>
      <small>${item.correct} / ${item.total}</small><b>${reportRate(item.correct,item.total)}</b></div>`).join('')}
  </section>`;
}

function progressAction(model,week=false) {
  const dueIdeas = deck().filter(c=>c.language===language && c.kind==='concept' && c.due<=Date.now()).length;
  const {index,title,subject,skill,repeat} = Insights.suggest(model.first,bank(),difficulty[language],suggestedLevel(),skills[language],recommend());
  const topic = subject ? bank()[index][0] : null;
  const headline = week ? text('Your next seven days','Önümüzdeki yedi gün') : text('Next step','Sıradaki adım');
  const badge = topic || (skill && skillLabels()[skill]) || levels()[difficulty[language][index]];
  const reason = topic ? text('Revisit a subject with lower first-read accuracy.','İlk okuma başarının daha düşük olduğu bir konuyu tekrar et.') :
    repeat ? text('You’ve read this level. Try recalling the main idea before rereading.','Bu seviyeyi bitirdin. Tekrar okumadan önce ana fikri hatırla.') :
    insight(model.first,skill);
  const message = week && model.week.attempts && !repeat
    ? text(`You answered ${model.week.correct} of ${model.week.attempts} first-read questions correctly. `,
      `İlk okumalarda ${model.week.attempts} sorudan ${model.week.correct} tanesini doğru yanıtladın. `) + reason
    : reason;
  return `<div class="progress-action">
    <div><small>${headline} · ${dueIdeas?text('Recall','Hatırlama'):esc(badge)}</small>
    <p>${dueIdeas?text(`${dueIdeas===1?'One idea card is':dueIdeas+' idea cards are'} due. Try answering from memory first.`,
      `Tekrar zamanı gelen ${dueIdeas} fikir kartın var. Önce hafızandan yanıtlamayı dene.`):message}</p></div>
    ${dueIdeas ? `<a href="./cards/index.html?lang=${language}&amp;kind=concept">${text('Review ideas','Fikirleri tekrarla')} →</a>` :
      `<button class="link" data-study-next="${index}">${esc(title)} →</button>`}
  </div>`;
}

function personalWeek(model) {
  const {week,prior} = model;
  const days = model.series(7);
  const rows = [
    [text('Active days','Etkin gün'),d=>d.active+'/7'],
    [text('First reads','İlk okuma'),d=>d.quizzes.length],
    [text('Correct answers','Doğru yanıtlar'),d=>d.attempts?d.correct+'/'+d.attempts:'—'],
    [text('New words','Yeni kelime'),d=>d.words],
    [text('Ideas rated Good','İyi puanı alan fikirler'),d=>d.delayed?d.good+'/'+d.delayed:'—']
  ];
  const label = d => reportDate(d.from)+' – '+reportDate(d.until-1);
  return `<section class="personal-week"><h3>${text('English','Türkçe')} · ${label(week)}</h3>
    <div class="week-days">${days.map(d=>`<span class="${d.active?'studied':''}" role="img" aria-label="${reportDate(d.from)} · ${d.active?text('Active','Etkin'):text('No activity','Etkinlik yok')}">
      <small>${new Date(d.from).toLocaleDateString(language,{weekday:'short'})}</small>
      <b>${new Date(d.from).getDate()}</b></span>`).join('')}</div>
    <table><thead><tr><th scope="col">${text('Last 14 days','Son 14 gün')}</th><th scope="col">${label(prior)}</th>
      <th scope="col">${label(week)}</th></tr></thead>
      <tbody>${rows.map(([name,value])=>`<tr><th scope="row">${name}</th><td>${value(prior)}</td><td>${value(week)}</td></tr>`).join('')}</tbody>
    </table>
    <p class="hint">${text('Active days include reading or card review. Quiz scores use first reads. Idea ratings follow a break of at least 24 hours.',
      'Okuma veya kart tekrarı yapılan günler sayılır. Test puanları ilk okumaya, fikir puanları en az 24 saat arayla yapılan tekrarlara aittir.')}</p>
    ${progressAction(model,true)}
  </section>`;
}
