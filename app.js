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
 const t=copy[language];update();document.documentElement.lang=language;
 screen(t.ready,`<p class="meta">01 / ${t.domain}</p><h2 id="panel-title" tabindex="-1">${t.choose}</h2><p class="hint">${t.intro}</p>
 <div class="controls"><label class="field">${t.language}<select id="language"><option value="en" ${language==='en'?'selected':''}>English</option><option value="tr" ${language==='tr'?'selected':''}>Türkçe</option></select></label>
 <label class="field">${t.domain}<select id="domain">${domains().map((d,i)=>`<option value="${i}" ${i===selectedDomain?'selected':''}>${d}</option>`).join('')}</select></label>
 <label class="field">${t.passage}<select id="text">${choices().map((p,i)=>`<option value="${i}" ${i===selectedText?'selected':''}>${p[1]}</option>`).join('')}</select></label><button class="primary" id="start">${t.start}</button></div><p class="hint">${t.tip}</p>`,focus);
 panel.querySelector('#language').onchange=e=>{language=e.target.value;selectedDomain=0;selectedText=0;lobby(true)};
 panel.querySelector('#domain').onchange=e=>{selectedDomain=Number(e.target.value);selectedText=0;lobby(true)};
 panel.querySelector('#text').onchange=e=>selectedText=Number(e.target.value);
 panel.querySelector('#start').onclick=read;
}
function read(){
 const t=copy[language],p=choices()[selectedText],words=count(p[2]);
 screen('02 / '+t.words,`<p class="meta">02 / ${p[0]} · ${words} ${t.words}</p><h2 id="panel-title" tabindex="-1">${p[1]}</h2><p class="passage">${p[2]}</p><div class="actions"><button class="primary" id="done">${t.done}</button><button id="cancel">${t.cancel}</button></div>`);
 const start=performance.now();
 panel.querySelector('#done').onclick=()=>quiz((performance.now()-start)/1000,words,p);
 panel.querySelector('#cancel').onclick=()=>lobby(true);
}
function quiz(seconds,words,p){
 const t=copy[language], questions=[[p[3],...p.slice(4,7)],[p[7],...p.slice(8,11)]];
 screen('03 / '+t.check,`<p class="meta">03 / ${t.check}</p><h2 id="panel-title" tabindex="-1">${t.check}</h2><p class="hint">${t.checkHint}</p><form>${questions.map((q,n)=>{let order=[0,1,2];for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}return `<fieldset><legend>${n+1}. ${q[0]}</legend>${order.map(i=>`<label class="option"><input type="radio" name="answer${n}" value="${i}" required>${q[i+1]}</label>`).join('')}</fieldset>`}).join('')}<div class="actions"><button class="primary">${t.reveal}</button><button type="button" id="cancel">${t.cancel}</button></div></form>`);
 panel.querySelector('#cancel').onclick=()=>lobby(true);
 panel.querySelector('form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target),score=[0,1].filter(i=>data.get('answer'+i)==='0').length,wpm=Math.round(words*60/Math.max(1,seconds)),correct=score===2;
 history.push({domain:p[0],language,wpm,correct});try{localStorage.setItem(key,JSON.stringify(history))}catch{}update();result({wpm,score,seconds,questions})};
}
function result({wpm,score,seconds,questions}){
 const t=copy[language];
 screen(t.complete,`<p class="meta">04 / ${t.complete}</p><h2 id="panel-title" tabindex="-1">${score===2?t.passed:t.missed}</h2><p class="metric">${wpm} <small>WPM</small></p><p class="hint">${seconds.toFixed(1)} ${t.seconds} · ${score}/2 ${t.correct}. ${score===2?t.verified:t.unverified}</p><p class="review">${t.answers}<br>1. ${questions[0][1]}<br>2. ${questions[1][1]}</p><p class="hint">${t.tip}</p><div class="actions"><button id="next" class="primary">${t.next}</button><button id="choose">${t.back}</button></div>`);
 panel.querySelector('#next').onclick=()=>{selectedDomain=(selectedDomain+1)%domains().length;selectedText=0;lobby(true)};
 panel.querySelector('#choose').onclick=()=>lobby(true);
}
lobby(false);
