const panel = document.querySelector('#panel');
const statusLabel = document.querySelector('#status');
const count = s => s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length || 0;
const key = 'neon-reader-history-v1';
let history = [];
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(data)) history = data.filter(r => r && passages.some(p => p[0] === r.domain) && Number.isFinite(r.wpm));
} catch {}
let selected = 0;
const tips = [
  'Try reading short groups of words together. Slow down when a sentence introduces a new idea.',
  'Use punctuation as a natural place to pause. Notice whether the next sentence explains, contrasts, or gives an example.',
  'On your next run, look for the main claim and one detail that supports it.'
];
function update() {
  document.querySelector('#best').textContent = Math.max(0, ...history.filter(r => r.correct).map(r => r.wpm)) || '—';
  document.querySelector('#runs').textContent = history.length;
  document.querySelector('#domains').textContent = new Set(history.map(r => r.domain)).size;
}
function screen(status, html, focus = true) {
  statusLabel.textContent = status;
  panel.innerHTML = html;
  if (focus) document.querySelector('#panel-title').focus();
}
function lobby(focus) {
  screen('READY', `<p class="meta">01 / SELECT A DOMAIN</p><h2 id="panel-title" tabindex="-1">Choose your next transmission</h2>
  <p class="hint">The timer begins when the passage appears. Finish reading before moving on to the comprehension check.</p>
  <div class="controls"><label class="field">WRITING DOMAIN<select id="domain">${passages.map((p,i) => `<option value="${i}" ${i===selected?'selected':''}>${String(i+1).padStart(2,'0')} / ${p[0]}</option>`).join('')}</select></label><button class="primary" id="start">Start timed read →</button></div>
  <p class="hint">${tips[history.length % tips.length]}</p>`, focus);
  panel.querySelector('#domain').onchange = e => selected = Number(e.target.value);
  panel.querySelector('#start').onclick = read;
}
function read() {
  const [domain,title,body] = passages[selected];
  const words = count(body);
  screen('TIMING', `<p class="meta">02 / ${domain} · ${words} WORDS</p><h2 id="panel-title" tabindex="-1">${title}</h2><p class="passage">${body}</p>
  <div class="actions"><button class="primary" id="done">Finish reading →</button><button id="cancel">Cancel run</button></div>`);
  const start = performance.now();
  panel.querySelector('#done').onclick = () => {
    const seconds = (performance.now() - start) / 1000;
    quiz(seconds, words);
  };
  panel.querySelector('#cancel').onclick = () => lobby(true);
}
function quiz(seconds, words) {
  const [domain,,,question,...answers] = passages[selected];
  const order = [0,1,2];
  for (let i=order.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  screen('CHECK', `<p class="meta">03 / COMPREHENSION CHECK</p><h2 id="panel-title" tabindex="-1">${question}</h2><p class="hint">Your reading timer has stopped. Choose the answer that best fits the passage.</p>
  <form>${order.map(i=>`<label class="option"><input type="radio" name="answer" required value="${i}">${answers[i]}</label>`).join('')}<div class="actions"><button class="primary">Reveal results →</button><button type="button" id="cancel">Cancel run</button></div></form>`);
  panel.querySelector('#cancel').onclick = () => lobby(true);
  panel.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const correct = new FormData(e.target).get('answer') === '0';
    const wpm = Math.round(words * 60 / Math.max(1, seconds));
    history.push({domain, wpm, correct});
    try { localStorage.setItem(key, JSON.stringify(history)); } catch {}
    update();
    result({wpm, correct, seconds, answer: answers[0]});
  };
}
function result({wpm, correct, seconds, answer}) {
  screen('COMPLETE', `<p class="meta">04 / RUN REPORT</p><h2 id="panel-title" tabindex="-1">${correct?'Comprehension check passed':'Comprehension check missed'}</h2><p class="metric">${wpm} <small>WPM</small></p>
  <p class="hint">${seconds.toFixed(1)} seconds reading · ${correct?'1 of 1 correct. This run counts toward your best verified pace.':'0 of 1 correct. This speed is measured but does not count toward your best verified pace.'}</p>
  ${correct?'':`<p class="review">Correct answer — ${answer}</p>`}
  <p class="hint">${tips[history.length % tips.length]} For a fairer comparison, try an unread domain.</p>
  <div class="actions"><button id="next" class="primary">Next domain →</button><button id="choose">Choose a domain</button></div>`);
  panel.querySelector('#next').onclick = () => {
    selected = (selected + 1) % passages.length;
    lobby(true);
  };
  panel.querySelector('#choose').onclick = () => lobby(true);
}
update();
lobby(false);
