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
  date.setHours(0,0,0,0);
  date.setDate(date.getDate()+offset);
  return date.getTime();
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
    previous.size < 15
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
    'compass','languages','building','pen','palette','earth'];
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

function insight(data) {
  const weakest = LearningMetrics.weakest(data);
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
  return text('Practice next','Sıradaki alıştırma') + ' · ' + skillLabels()[weakest] + '. ' + hints[weakest];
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
    'Compare two new passages at the same level. In Flow or Pulse, use the same target speed.',
    'Aynı seviyede iki yeni metni karşılaştır. Akış veya Nabız modunda aynı hedef hızı seç.')}</p>` + note;

  const {level,before,after} = comparison;
  const target = selectedMode === 'classic' ? '' :
    ' · ' + text('Target','Hedef') + ' ' + before[0].target + ' ' + unit();
  const sets = [[text('Earlier','Önce'),before],[text('Latest','Sonra'),after]];
  const rate = set => mean(set.map(r=>r.wpm));
  const top = Math.max(rate(before),rate(after));
  const pairing = before.length === 1 ?
    text('One text per group. A single pair is too little to establish a trend.',
      'Her grupta bir metin var. Tek bir karşılaştırma eğilimi göstermez.') :
    text(`Each group averages ${before.length} new passages. Texts can vary in difficulty within a level.`,
      `Her grup ${before.length} yeni metnin ortalamasını gösterir. Aynı seviyedeki metinlerin zorluğu değişebilir.`);
  return split + `<div class="matched-reads">
    <strong>${text('First reads','İlk okumalar')} · ${levels()[level]}${target}</strong>
    ${sets.map(([label,set])=>`<div class="read-pair">
      <div><span>${label}</span><b>${rate(set)} ${unit()}</b><b>${accuracy(set)}</b></div>
      <progress aria-hidden="true" max="${top}" value="${rate(set)}"></progress>
    </div>`).join('')}
    <p class="hint">${pairing}</p>
    <details><summary>${text('Passages compared','Karşılaştırılan metinler')}</summary>
      ${sets.map(([label,set])=>`<p>${label} · ${set.map(r=>esc(r.title)).join(', ')}</p>`).join('')}
    </details></div>` + note;
}

function analytics(focus) {
  const data = qualifiedRuns();
  const firstReads = Object.keys(modeNames()).flatMap(m=>LearningMetrics.analyse(data,m).first);
  const log = reviews();
  const rank = rankInfo();
  const tests = firstReads.flatMap(r=>r.skills || []);
  const summary = Object.keys(skillLabels()).map(code=>{
    const testsHere = tests.filter(q=>q.skill===code);
    return {code,tests:testsHere,rate:testsHere.filter(q=>q.correct).length/testsHere.length};
  });
  const strongest = domainStats(firstReads).filter(s=>s.passed)
    .sort((a,b)=>b.passed/b.attempts.length-a.passed/a.attempts.length || b.passed-a.passed).slice(0,3);
  const thisWeek = startDay(-6);
  const weeklyRuns = records.filter(r=>r.at>=thisWeek);
  const weeklyReviews = log.filter(r=>r.at>=thisWeek);
  const recentMode = data.at(-1)?.mode || 'classic';
  const recent = records.filter(r=>(r.language || 'en')===language).slice(-8).reverse();
  const sections = [
    ['overview','progress',text('Overview','Genel')],
    ['skills','target',text('Skills','Beceriler')],
    ['week','calendar',text('This week','Bu hafta')]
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
    <div class="baseline">${insight(data)}</div>
    <section class="reading-comparison">
      <div class="between">
        <h3>${text('Speed and accuracy','Hız ve doğruluk')}</h3>
        <select id="compare-mode" aria-label="${text('Compare reading mode','Okuma modunu karşılaştır')}">${options(Object.entries(modeNames()),recentMode)}</select>
      </div>
      <div id="reading-metrics" aria-live="polite">${comparisonPanel(recentMode)}</div>
    </section>
    ${recallPanel()}
    ${recent.length ? `<details><summary>${text('Recent readings','Son okumalar')}</summary>${recent.map(r=>`<p>${esc(r.title || r.domain || text('Practice','Alıştırma'))} · ${modeNames()[r.mode || 'classic']} · ${LearningMetrics.valid(r) ? r.wpm+' '+unit() : text('Untimed','Süresiz')} ${Number.isInteger(r.score)?'· '+r.score+'/2':''}</p>`).join('')}</details>` : ''}
    </section>
    <section id="report-skills" hidden>
    <h3>${text('Comprehension · first reads','Anlama · ilk okumalar')}</h3>
    <div class="summary">${summary.map(s=>`<div class="tile"><div class="between">${skillLabels()[s.code]}
      <b>${percent(s.tests.map(q=>q.correct))}</b></div>
      <progress aria-label="${skillLabels()[s.code]}" max="1" value="${s.rate || 0}"></progress>
      <small>${s.tests.length} ${text(s.tests.length===1?'question':'questions','soru')}</small></div>`).join('')}</div>
    <h3>${text('Perfect first reads by domain','Alanlara göre ilk okumada tam puan')}</h3>
    ${strongest.map(s=>`<div class="between">${s.name}<b>${s.passed}/${s.attempts.length}</b></div>`).join('') || `<p class="hint">${text('Score 2/2 on a new passage to see its domain here.', 'Yeni bir metinde 2/2 yaptığında alanı burada görünür.')}</p>`}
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
    <section id="report-week" hidden>
    <h3>${text('Your week · both languages','Haftan · iki dil')}</h3>
    <canvas id="weekly" width="1080" height="760" role="img"></canvas>
    <div class="actions"><button class="primary" id="download">${glyph('download',18)}${text('Download PNG','PNG indir')}</button>
    <button id="share" hidden>${text('Share','Paylaş')}</button></div>
    </section>`,focus);
  $('compare-mode').onchange = e => { $('reading-metrics').innerHTML = comparisonPanel(e.target.value); };
  const controls = panel.querySelectorAll('.report-switch button');
  for (const choice of controls) choice.onclick = () => {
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
  const draw = (value,x,y,size,color='#f5f3ff') => {
    ctx.fillStyle=color;
    ctx.font = 'bold '+size+'px system-ui';
    ctx.fillText(value,x,y,900);
  };
  const cyan = '#64e9d5';
  const date = d => new Date(d).toLocaleDateString(language,{month:'short',day:'numeric'});
  draw('◈ NEON READER     /     '+date(from)+' – '+date(Date.now()),60,85,32,cyan);
  draw(rank.name,60,200,76);
  draw('+'+xpFor(data,log)+' XP   ·   '+rank.xp+' XP '+text('total','toplam'),60,265,32,'#bc9cff');
  const measured = data.filter(r=>r.practice || LearningMetrics.valid(r));
  const quizzes = measured.filter(r=>!r.practice);
  const metrics = [[measured.length,text('Readings','Okuma')],[speed(quizzes),text('Classic WPM','Klasik kelime/dk')],
    [accuracy(quizzes),text('Accuracy','Başarı')],[log.length,text('Card reviews','Kart tekrarı')],
    [new Set(quizzes.map(r=>r.domain)).size,text('Domain tracks','Alan / dil')],
    [quizzes.filter(r=>r.correct).length,text('Perfect quizzes','Tam puan')]];
  metrics.forEach(([value,label],i)=>{
    const x=60+(i%3)*335;
    const y=410+Math.floor(i/3)*190;
    draw(value,x,y,62,cyan);
    draw(label,x,y+54,29);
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
