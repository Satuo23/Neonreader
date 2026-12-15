'use strict';

function monthlyPanel(model,host){
  const rows=model.months();
  const title=d=>new Date(d.from).toLocaleDateString(language,{month:'long',year:'numeric'});
  const date=d=>new Date(d.from).toLocaleDateString(language,{month:'short'});
  const rate=(n,d)=>d?reportRate(n,d)+' · '+n+'/'+d:'—';
  const inferenceRows=r=>r.quizzes.flatMap(q=>q.skills||[]).filter(q=>q.skill==='I');
  const indicators=[
    [text('First reads','İlk okumalar'),r=>r.quizzes.length],
    [text('Active days','Etkin günler'),r=>r.active],
    [text('Words added','Yeni kelimeler'),r=>r.words],
    [text('Quiz accuracy','Test başarısı'),r=>r.attempts?100*r.correct/r.attempts:null],
    [text('Delayed recall','Aralıklı hatırlama'),r=>r.delayed?100*r.good/r.delayed:null],
    [text('Inference','Çıkarım'),r=>percentValue(inferenceRows(r))],
    [text('Classic pace','Klasik hız')+' · '+unit(),r=>mean(classic(r.quizzes).map(q=>q.wpm))]
  ];
  function percentValue(rows){return rows.length?100*rows.filter(q=>q.correct).length/rows.length:null;}
  const labels=indicators.map(([name],i)=>[i,name]);
  const recs=deck().filter(c=>c.kind==='concept'&&c.language===language);
  const milestones=[
    [model.first.length, [1,5,10,25,50,75,100],text('different texts','farklı metin')],
    [model.vocabulary,[1,10,25,50,100,250],text('saved words','kayıtlı kelime')],
    [recs.length,[1,5,10,25,50,100],text('idea cards','fikir kartı')]
  ].map(([v,thresholds,name])=>{
    const goal=thresholds.findLast(x=>x<=v);
    if(language==='en' && goal===1) name=name.slice(0,-1);
    return goal?`<span>${glyph('badge',16)}${goal} ${name}</span>`:'';
  }).join('');
  host.innerHTML=`<div class="history-heading"><h3>${text('Six months of learning','Altı aylık öğrenme')}</h3>
    <select id="month-stat" aria-label="${text('Chart','Grafik')}">${options(labels,0)}</select></div>
    <div class="history-bars" id="month-chart"></div><div id="month-summary" aria-live="polite"></div>
    ${milestones?`<h3>${text('Milestones · all time','Dönüm noktaları · tüm zamanlar')}</h3><div class="milestones">${milestones}</div>`:''}
    ${progressAction(model)}`;
  const go=host.querySelector('[data-study-next]');
  if(go) go.onclick=()=>choose(Number(go.dataset.studyNext));
  let selected=5;
  function draw(){
    const metric=+$('month-stat').value;
    const values=rows.map(indicators[metric][1]);
    const percentage=metric>=3 && metric<=5;
    const max=percentage?100:Math.max(1,...values);
    $('month-chart').innerHTML=rows.map((r,i)=>{
      const v=values[i], label=v===null?'—':percentage?reportRate(v,100):v;
      return `<button data-month="${i}" aria-pressed="${i===selected}" aria-label="${title(r)} · ${label}">
        <small>${label}</small><span style="height:${(v??0)*100/max}%"></span><b>${date(r)}</b></button>`;
    }).join('');
    for(const b of $('month-chart').children) b.onclick=()=>{
      selected=+b.dataset.month;draw();$('month-chart').children[selected].focus({preventScroll:true});
    };
    const row=rows[selected];
    const inference=inferenceRows(row);
    const classicReads=row.quizzes.filter(r=>(r.mode||'classic')==='classic');
    const pace=speed(classicReads);
    const metrics=[
      [text('Active days','Etkin günler'),row.active],
      [text('First reads','İlk okumalar'),row.quizzes.length],
      [text('Classic pace','Klasik hız'),pace==='—'?pace:pace+' '+unit()],
      [text('Comprehension','Anlama'),rate(row.correct,row.attempts)],
      [text('Inference','Çıkarım'),rate(inference.filter(q=>q.correct).length,inference.length)],
      [text('Ideas rated Good','İyi puanı alan fikirler'),rate(row.good,row.delayed)],
      [text('Words added','Eklenen kelimeler'),row.words],
      [text('Recalled after difficulty','Zorlanıp hatırladıkların'),row.recovered.length]
    ];
    const recovered=recs.filter(c=>row.recovered.includes(c.id));
    $('month-summary').innerHTML=`<h3>${title(row)}${selected===5?text(' · so far',' · bugüne kadar'):''}</h3>
      <div class="month-grid">${metrics.map(([name,value])=>`<div><small>${name}</small><b>${value}</b></div>`).join('')}</div>
      <p class="hint">${text('First reads across levels and lengths. Pace uses Classic only. Idea recall uses your ratings after 24 hours. Different texts can change these numbers.',
        'Farklı seviye ve uzunluklarda ilk okumalar. Hız yalnızca Klasik moddan, hatırlama 24 saat arayla verdiğin puanlardan hesaplanır. Metinler sonuçları etkileyebilir.')}</p>
      ${recovered.length?`<details><summary>${text('You recalled these after a difficult review','Zor bir tekrardan sonra hatırladıkların')}</summary>
        ${recovered.map((c,i)=>`<button data-recovered="${i}" class="ds-row">${esc(c.term)}</button>`).join('')}</details>`:''}
      <button id="monthly-export">${glyph('download',17)} ${text('Download monthly PNG','Aylık PNG indir')}</button>`;
    for(const b of host.querySelectorAll('[data-recovered]')) b.onclick=()=>{
      navigate('galaxy');galaxy(true,recovered[b.dataset.recovered].id);
    };
    $('monthly-export').onclick=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=1080;canvas.height=1210;
      const ctx=canvas.getContext('2d');
      const gradient=ctx.createLinearGradient(0,0,1080,1210);
      gradient.addColorStop(0,'#101931');gradient.addColorStop(.6,'#211a44');gradient.addColorStop(1,'#10373c');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1210);
      ctx.fillStyle='#66eedb';ctx.font='bold 35px system-ui';ctx.fillText('NEON READER   /   '+language.toUpperCase(),65,95);
      ctx.font='bold 60px system-ui';ctx.fillStyle='white';ctx.fillText($('month-summary').firstChild.textContent,65,205,940);
      metrics.forEach(([name,val],i)=>{
        ctx.font='36px system-ui';ctx.fillStyle='#ccd7f2';ctx.fillText(name,65,340+i*98,550);
        ctx.font='bold 40px system-ui';ctx.fillStyle='#75ffe1';ctx.textAlign='right';ctx.fillText(val,1015,340+i*98,370);
        ctx.textAlign='left';
      });
      ctx.font='30px system-ui';ctx.fillStyle='#cad5f2';
      ctx.fillText(text('First reads · self-rated idea recall after 24 hours','İlk okumalar · 24 saat sonra fikir hatırlama öz değerlendirmesi'),65,1140,950);
      const a=document.createElement('a');
      a.href=canvas.toDataURL();a.download='neon-reader-month.png';a.click();
    };
  }
  $('month-stat').onchange=draw;draw();
}
