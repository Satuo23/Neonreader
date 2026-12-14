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
  const todaysRuns = runs().filter(r=>r.at>=today);
  const readingsToday = records.filter(r=>(r.language || 'en') === language && r.at>=today);
  const previous = new Set(runs().filter(r=>!r.at || r.at<today).map(r=>r.domain));
  const log = reviews().filter(r=>r.at>=today);
  const reviewCount = new Set(log.map(r=>r.id)).size;
  const knownCards = new Set(deck().filter(c=>(c.created || c.updated)<today).map(c=>c.id));
  reviews().filter(r=>r.at<today).forEach(r=>knownCards.add(r.id));
  const scheduled = new Set(log.map(r=>r.id));
  for (const card of deck()) {
    if (card.due < startDay(1)) scheduled.add(card.id);
  }
  const goals = [
    [text('Complete two readings','İki okuma tamamla'),readingsToday.length,2],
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
    const attempts = data.filter(r=>r.domain === name);
    const passed = attempts.filter(r=>r.correct).length;
    return {name,index,attempts,passed};
  });
}

function skillTree(focus) {
  const stats = domainStats(runs());
  const symbols = ['brain','heart','chart','scale','telescope','leaf','cpu','landmark','feather',
    'compass','languages','building','pen','palette','earth'];
  screen(text('Skill tree','Beceri ağı'), `
    <p class="hint">${text('Choose a domain to train. Each perfect quiz lights one segment, up to three.', 'Çalışmak için bir alan seç. Her tam puan üç bölümden birini aydınlatır.')}</p>
    <div class="network"><canvas aria-hidden="true"></canvas>
    ${stats.map(s=>`<button class="node stage-${Math.min(3,s.passed)}" data-index="${s.index}">
      <span class="node-icon">${glyph(symbols[s.index],24)}</span>${s.name}
      <small>${Math.min(3,s.passed)}/3 · ${accuracy(s.attempts)}</small>
      <progress max="3" value="${Math.min(3,s.passed)}"></progress>
    </button>`).join('')}</div>`,focus);
  const graph = panel.querySelector('.network');
  const nodes = [...graph.querySelectorAll('.node')];
  nodes.forEach((node,index)=>{
    node.onclick = () => {
      const possible = bank().map((p,i)=>i).filter(i=>bank()[i][0]===stats[index].name);
      const done = runs().map(r=>r.title);
      choose(possible.find(i=>!done.includes(bank()[i][1])) ?? index);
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

function insight(data, summary) {
  const samples = classic(data).filter(r=>Number.isInteger(r.score));
  let note = '';
  if (samples.length >= 6) {
    const first = samples.slice(-6,-3);
    const last = samples.slice(-3);
    const delta = speed(last)-speed(first);
    note = text('Last three Classic reads vs. previous three','Son üç klasik okuma ile önceki üç okuma')+
      ' · '+(delta>0?'+':'')+delta+' '+unit()+' · '+accuracy(first)+' → '+accuracy(last)+'. ';
  }
  const recent = samples.filter(r=>r.at >= startDay(-29));
  const previous = samples.filter(r=>r.at >= startDay(-59) && r.at < startDay(-29));
  for (const domain of new Set(recent.map(r=>r.domain))) {
    const currentGroup = recent.filter(r=>r.domain === domain);
    const priorGroup = previous.filter(r=>r.domain === domain);
    if (currentGroup.length < 3 || priorGroup.length < 3 || !speed(priorGroup)) continue;
    const change = Math.round(100*(speed(currentGroup)/speed(priorGroup)-1));
    note = esc(domain) + ' · ' + text('Classic speed, last 30 days vs. previous 30','Klasik hız, son 30 gün ve önceki 30 gün') +
      ' · '+(change>0?'+':'')+change+'% · '+accuracy(priorGroup)+' → '+accuracy(currentGroup)+'. ';
    break;
  }
  const weakest = summary.filter(s=>s.tests.length && s.tests.some(q=>!q.correct))
    .sort((a,b)=>a.rate-b.rate)[0];
  if (!weakest) return note + (data.length
    ? text('Try an unread passage at the suggested level.','Önerilen seviyede yeni bir metin dene.')
    : text('Complete your first quiz to see your strengths.', 'Güçlü yönlerini görmek için ilk testini tamamla.'));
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
  return note + skillLabels()[weakest.code]+' · '+weakest.tests.filter(q=>q.correct).length+'/'+weakest.tests.length+'. '+hints[weakest.code];
}

function analytics(focus) {
  const data = runs();
  const log = reviews();
  const rank = rankInfo();
  const tests = data.flatMap(r=>r.skills || []);
  const summary = Object.keys(skillLabels()).map(code=>{
    const testsHere = tests.filter(q=>q.skill===code);
    return {code,tests:testsHere,rate:testsHere.filter(q=>q.correct).length/testsHere.length};
  });
  const strongest = domainStats(data).filter(s=>s.passed)
    .sort((a,b)=>b.passed/b.attempts.length-a.passed/a.attempts.length || b.passed-a.passed).slice(0,3);
  const thisWeek = startDay(-6);
  const weeklyRuns = records.filter(r=>r.at>=thisWeek);
  const weeklyReviews = log.filter(r=>r.at>=thisWeek);
  const trend = classic(data).slice(-10);
  const max = Math.max(...trend.map(r=>r.wpm),1);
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
    <p>${text('10 XP per quiz, 20 per correct answer. Each review earns 5 XP or 10 for Good. XP combines both languages.', 'Test başına 10, doğru yanıt başına 20 XP. Kart tekrarı 5, İyi yanıtı 10 XP kazandırır. İki dilin XP puanı ortaktır.')}</p>
    ${ranks.map(([n,name])=>`<div class="between">${name}<b>${n} XP</b></div>`).join('')}</details>
    <div class="baseline">${insight(data,summary)}</div>
    ${recallPanel()}
    ${trend.length ? `<h3>${text('Classic speed · last 10','Klasik hız · son 10')} (${unit()})</h3>
    <div class="trend">${trend.map(r=>`<div><small>${r.wpm}</small><i style="height:${Math.max(2,100*r.wpm/max)}px"></i><small>${Number.isInteger(r.score)?r.score+'/2':'—'}</small></div>`).join('')}</div>` : ''}
    ${recent.length ? `<details><summary>${text('Recent readings','Son okumalar')}</summary>${recent.map(r=>`<p>${esc(r.title || r.domain || text('Practice','Alıştırma'))} · ${modeNames()[r.mode || 'classic']} · ${r.wpm} ${unit()} ${Number.isInteger(r.score)?'· '+r.score+'/2':''}</p>`).join('')}</details>` : ''}
    </section>
    <section id="report-skills" hidden>
    <h3>${text('Comprehension','Anlama')}</h3>
    <div class="summary">${summary.map(s=>`<div class="tile"><div class="between">${skillLabels()[s.code]}
      <b>${percent(s.tests.map(q=>q.correct))}</b></div>
      <progress aria-label="${skillLabels()[s.code]}" max="1" value="${s.rate || 0}"></progress>
      <small>${s.tests.length} ${text(s.tests.length===1?'question':'questions','soru')}</small></div>`).join('')}</div>
    <h3>${text('Strongest domains · perfect quizzes','En güçlü alanlar · tam puan')}</h3>
    ${strongest.map(s=>`<div class="between">${s.name}<b>${s.passed}/${s.attempts.length}</b></div>`).join('') || `<p class="hint">${text('Score 2/2 on a quiz to see its domain here.', 'Bir testte 2/2 yaptığında alanı burada görünür.')}</p>`}
    <h3>${text('Languages','Diller')}</h3>
    <div class="summary">${['en','tr'].map(lang=>{
      const answers = log.filter(r=>r.language===lang);
      return `<div class="tile"><strong>${lang==='en'?'English':'Türkçe'}</strong>
        <p>${text('Classic average','Klasik ortalama')} · ${speed(runs(lang))} ${unit()}<br>
        ${text('Quiz accuracy','Test başarısı')} · ${accuracy(runs(lang))}<br>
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
  const quizzes = data.filter(r=>!r.practice);
  const metrics = [[data.length,text('Readings','Okuma')],[speed(quizzes),text('Classic WPM','Klasik kelime/dk')],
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
