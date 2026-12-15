'use strict';

// References open only on an explicit tap. No lesson, card or completion
// information is attached to a request. All lesson text ships in the cache.
const Discovery = (() => {
  const data = typeof module==='undefined' ? DiscoveryData : require('./discovery-data');
  const book = (title,page) => 'https://openstax.org/books/'+title+'/pages/'+page;
  const econ = page => book('principles-economics-3e',page);
  const history = (v,page) => book('world-history-volume-'+v,page);
  const refs = {
    learn:['OpenStax · Learning',book('psychology-2e','6-summary')],
    social:['OpenStax · Social psychology',book('psychology-2e','12-summary')],
    attention:['Noba · Attention','https://nobaproject.com/textbooks/psyc-107-503-introduction-to-psychology/modules/attention'],
    scarce:['OpenStax · Choice',econ('2-key-concepts-and-summary')],
    supply:['OpenStax · Supply and demand',econ('3-key-concepts-and-summary')],
    markets:['OpenStax · Financial markets',econ('4-2-demand-and-supply-in-financial-markets')],
    assets:['OpenStax · Investing',econ('17-key-concepts-and-summary')],
    arguments:['OpenStax · Arguments',book('introduction-philosophy','5-3-arguments')],
    fallacies:['OpenStax · Informal fallacies',book('introduction-philosophy','5-5-informal-fallacies')],
    conscious:['Stanford · Consciousness','https://plato.stanford.edu/entries/consciousness/'],
    qualia:['Stanford · Qualia','https://plato.stanford.edu/entries/qualia-knowledge/'],
    neural:['Stanford · Neuroscience of consciousness','https://plato.stanford.edu/entries/consciousness-neuroscience/'],
    meadows:['Donella Meadows · Leverage points','https://donellameadows.org/archives/leverage-points-places-to-intervene-in-a-system/'],
    bias:['OpenStax · Problem solving',book('psychology-2e','7-3-problem-solving')],
    judgement:['Noba · Judgment and decision making','https://nobaproject.com/textbooks/robert-gutierrez-new-textbook/modules/judgment-and-decision-making'],
    emotion:['Noba · Emotional intelligence','https://nobaproject.com/modules/emotional-intelligence'],
    sources:['OpenStax · Primary sources',history(1,'1-2-primary-sources')],
    ocean:['OpenStax · Indian Ocean',history(1,'12-1-the-indian-ocean-world-in-the-early-middle-ages')],
    routes:['OpenStax · East–West interactions',history(1,'12-2-east-west-interactions-in-the-early-middle-ages')],
    light:['OpenStax · Enlightenment',history(2,'7-1-the-enlightenment')],
    industry:['OpenStax · Industry',history(2,'9-1-the-second-industrial-revolution')],
    probability:['OpenStax · Probability',book('statistics','3-1-terminology')],
    expect:['OpenStax · Expected value',book('introductory-statistics-2e','4-chapter-review')]
  };
  function lesson(track,i,lang) {
    const raw=track.lessons[i][lang==='tr'?1:0];
    const end=raw.indexOf('? ')+1;
    return {id:track.id+'-'+i,source:track[lang],term:raw.slice(0,end),answer:raw.slice(end+1),index:i,track};
  }
  function week(now) {
    const d=new Date(now);
    return +new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7);
  }
  function challenge(lang,done,now) {
    // Freeze the selection on Monday. Work completed later joins next week.
    const monday=week(now);
    const seed=Math.floor(monday/86400000);
    const pool=data.flatMap(t=>t.lessons.map((_,i)=>lesson(t,i,lang)));
    const priority=l=>done[l.id] && done[l.id]<monday?0:l.index<10?1:2;
    const hash=l=>Array.from(l.id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,seed);
    return pool.sort((a,b)=>priority(a)-priority(b)||hash(a)-hash(b)).slice(0,5);
  }
  return {data,refs,lesson,week,challenge};
})();
if (typeof module!=='undefined') module.exports=Discovery;

function explore(initial='home') {
  const key='nr-discovery-'+language;
  const progress=()=>Studio.object(key);
  const label=text('Discovery','Keşfet');
  const completed=(track,done)=>track.lessons.filter((_,i)=>done[track.id+'-'+i]).length;
  const item=(track,i)=>Discovery.lesson(track,i,language);
  const stages=text(['Foundations','Applications','Deeper questions'],['Temeller','Uygulamalar','Derin sorular']);
  function home(){
    const done=progress();
    const last=Studio.object(key+'-last');
    const current=Discovery.data.find(t=>t.id===last.track);
    const resume=current && Number.isInteger(last.i) && current.lessons[last.i];
    Studio.sheet(label,`<div class="ds-heading">
      <strong>${text('10 journeys · 300 short lessons','10 yolculuk · 300 kısa ders')}</strong>
      <p>${text('Think of an answer, then compare. Progress stays on this device.','Bir yanıt düşün, sonra karşılaştır. İlerleme bu cihazda kalır.')}</p>
      ${resume?`<button id="ds-resume" class="primary">${text('Continue','Devam et')} · ${current[language]} · ${last.i+1} →</button>`:''}
      <button id="ds-week" class="link">${glyph('quiz',17)} ${text('Weekly challenge','Haftalık sınav')} →</button></div>
      <div class="journeys">${Discovery.data.map(t=>`<button data-journey="${t.id}">
        ${glyph(t.icon,22)}<span>${t[language]}<progress aria-hidden="true" max="30" value="${completed(t,done)}"></progress></span>
        <small>${completed(t,done)}/30</small></button>`).join('')}</div>`);
    if(resume) $('ds-resume').onclick=()=>show(item(current,last.i));
    $('ds-week').onclick=weekly;
    modal.querySelectorAll('[data-journey]').forEach((b,i)=>b.onclick=()=>outline(Discovery.data[i]));
  }
  function outline(track){
    const done=progress();
    const next=track.lessons.findIndex((_,i)=>!done[track.id+'-'+i]);
    Studio.sheet(track[language],`<div class="between"><button class="link" id="ds-back">← ${label}</button><b>${completed(track,done)}/30</b></div>
      ${next<0?`<p class="good">${text('Journey complete','Yolculuk tamamlandı')}</p>`:`<button class="primary" id="ds-next">${text('Start lesson','Derse başla')} ${next+1} →</button>`}
      ${stages.map((s,j)=>`<h3>${s}</h3>${track.lessons.slice(j*10,j*10+10).map((_,k)=>{
        const l=item(track,j*10+k);
        return `<button class="ds-row" data-ds="${l.index}"><b>${done[l.id]?'✓':l.index+1}</b>${esc(l.term)}</button>`;
      }).join('')}`).join('')}`);
    $('ds-back').onclick=home;
    if(next>=0) $('ds-next').onclick=()=>show(item(track,next));
    for(const b of modal.querySelectorAll('[data-ds]')) b.onclick=()=>show(item(track,+b.dataset.ds));
  }
  function show(l){
    const {track,index}=l;
    save(key+'-last',{track:track.id,i:index});
    const other=Discovery.lesson(track,index,language==='en'?'tr':'en');
    Studio.sheet(track[language],`<div class="between"><button id="ds-back" class="link">← ${text('Lessons','Dersler')}</button>
      <small>${stages[Math.floor(index/10)]} · ${index+1}/30</small></div>
      <div id="ds-face"><h3>${esc(l.term)}</h3>
        <button id="ds-reveal">${text('Show explanation','Açıklamayı göster')}</button>
        <div id="ds-content" hidden>
          <p>${esc(l.answer)}</p>
          <details><summary>${text('Read in Turkish','İngilizce oku')}</summary><p lang="${text('tr','en')}">${esc(other.term)} ${esc(other.answer)}</p>${index%10===9?`<p lang="${text('tr','en')}">${esc(track.cases[Math.floor(index/10)][language==='en'?1:0])}</p>`:''}</details>
          ${index%10===9?`<aside class="ds-case"><strong>${text('Try it in context','Günlük hayatta düşün')}</strong><p>${esc(track.cases[Math.floor(index/10)][language==='en'?0:1])}</p></aside>`:''}
          <small>${text('Swipe right to save this insight','Çıkarımı kaydetmek için sağa kaydır')}</small>
        </div></div>
      <div id="ds-tools" hidden>
        <div class="actions"><button id="ds-save">${text('Save insight','Çıkarımı kaydet')}</button>
        <button id="ds-share">${text('Share card','Kartı paylaş')}</button></div>
        <div id="ds-state" role="status"></div>
        <details><summary>${text('Journey sources · English','Yolculuk kaynakları · İngilizce')}</summary>
        ${track.refs.map(k=>Discovery.refs[k]).map(([name,url])=>`<p><a target="_blank" rel="noopener noreferrer" href="${url}">${esc(name)} ↗</a></p>`).join('')}</details>
        <button id="ds-finish" class="primary">${index===29?text('Finish lesson','Dersi bitir'):text('Complete & continue','Tamamla ve ilerle')} →</button>
      </div>`);
    $('ds-back').onclick=()=>outline(track);
    $('ds-reveal').onclick=()=>{
      $('ds-reveal').hidden=true;
      $('ds-content').hidden=$('ds-tools').hidden=false;
      $('ds-save').focus({preventScroll:true});
    };
    $('ds-save').onclick=()=>Studio.capture(l,$('ds-state'));
    Studio.swipe($('ds-face'),()=>{if(!$('ds-content').hidden) $('ds-save').click();});
    $('ds-share').onclick=()=>Studio.share(l,$('ds-state'));
    $('ds-finish').onclick=()=>{
      const done=progress();
      done[l.id]??=Date.now();
      if(!save(key,done)) return;
      if(index===29) {
        const gap=track.lessons.findIndex((_,i)=>!done[track.id+'-'+i]);
        save(key+'-last',gap<0?{}:{track:track.id,i:gap});
        outline(track);
      } else show(item(track,index+1));
    };
  }
  function weekly(){
    const now=Date.now();
    const questions=Discovery.challenge(language,progress(),now);
    const slot=key+'-week';
    const prior=Studio.object(slot);
    const week=Discovery.week(now);
    const scores=prior.week===week && Array.isArray(prior.scores)?prior.scores.filter(s=>typeof s==='boolean').slice(0,5):[];
    const title=text('Weekly challenge','Haftalık sınav');
    function draw(){
      const l=questions[scores.length];
      Studio.sheet(title,`<button id="ds-back" class="link">← ${label}</button>
      ${l?`<p class="hint">${scores.length+1}/5 · ${l.source}</p><h3>${esc(l.term)}</h3>
        <button id="wk-open">${text('Check my answer','Yanıtımı kontrol et')}</button>
        <div id="wk-answer" hidden><p>${esc(l.answer)}</p><div class="actions">
        <button id="wk-repeat">${text('Revisit','Tekrar et')}</button><button class="primary" id="wk-good">${text('I recalled it','Hatırladım')}</button></div></div>`:
      `<h3>${text('Self-rated recall','Hatırlama öz değerlendirmesi')} · ${scores.filter(Boolean).length}/5</h3>
        <p>${text('A fresh set arrives on Monday. Revisit any question.','Yeni sorular pazartesi gelir. İstediğin soruya tekrar bak.')}</p>
        ${questions.map((q,i)=>`<button class="ds-row" data-review="${i}"><b>${scores[i]?'✓':'↻'}</b>${esc(q.term)}</button>`).join('')}`}`);
      $('ds-back').onclick=home;
      if(!l){
        for(const b of modal.querySelectorAll('[data-review]')) b.onclick=()=>show(questions[b.dataset.review]);
        return;
      }
      $('wk-open').onclick=()=>{$('wk-open').hidden=true;$('wk-answer').hidden=false;$('wk-repeat').focus();};
      for(const good of [true,false]) $(good?'wk-good':'wk-repeat').onclick=()=>{
        if(save(slot,{week,scores:[...scores,good]})){scores.push(good);draw();}
      };
    }
    draw();
  }
  if(initial==='week') weekly(); else home();
}
