'use strict';

// A calendar day and an elapsed day answer different questions here. The
// review must follow a full 24-hour break to count towards delayed recall.
const Study = (() => {
  function summary({cards, articles, log, history, lang, since, now}) {
    const local = c => (c.language || 'en') === lang;
    const shelf = articles.filter(local).filter(a => !a.finished && /[\p{L}\p{N}]/u.test(a.body));
    const resume = shelf.filter(a => a.position > 0)
      .sort((a,b) => (b.updated || 0) - (a.updated || 0))[0];
    const suggestion = resume || shelf.find(a => a.favorite) || shelf[0];
    const due = cards.filter(c => c.language === lang && c.due <= now);
    const ideas = due.filter(c => c.kind === 'concept').length;
    const quizzes = history.filter(local).filter(r => !r.practice && r.at >= since && r.at <= now && Number.isInteger(r.score));
    const delayed = log.filter(local).filter(r => r.kind === 'concept' && r.at >= since && r.at <= now && r.elapsedMs >= 86400000);
    return {
      suggestion, remaining:shelf.length, words:due.length-ideas, ideas,
      quizzes:quizzes.length,
      correct:quizzes.reduce((n,r)=>n+r.score,0),
      delayed:delayed.length, recalled:delayed.filter(r=>r.rating === 'good').length
    };
  }

  function data() {
    return summary({cards:deck(), articles:savedTexts(), log:reviews(), history:records,
      lang:language, since:startDay(-6), now:Date.now()});
  }
  return {summary, data};
})();
if (typeof module !== 'undefined') module.exports = Study;

function todayOverview(rec) {
  const stats = Study.data();
  const article = stats.suggestion;
  const dueCount = stats.ideas + stats.words;
  const reviewFirst = dueCount > 0 && !article?.position;
  const next = bank()[rec];
  const title = reviewFirst ? text('Time for a review','Tekrar zamanı') : article ? article.title : next[1];
  const descriptor = reviewFirst ? text('Due now','Şimdi tekrarla') :
    article?.position ? text('Continue reading','Kaldığın yerden devam et') :
    article ? text('From your library','Kitaplığından') : text('Suggested reading','Önerilen okuma');
  const speed = Math.max(1, speedEstimate());
  const words = count(article ? article.body.slice(article.position || 0) : next[2]);
  const minutes = Math.max(1,Math.ceil(words/speed));
  const estimate = minutes + text(' min',' dk');
  const details = reviewFirst ? [['cards', dueCount + text(' due',' kart')],['clock',text('Ready now','Şimdi hazır')]] :
    article ? [['clock',estimate],['file', words + text(' words left',' kelime kaldı')]] :
      [['category',next[0]],['clock',estimate],['question',text('2 questions','2 soru')]];
  const reviewURL = './cards/index.html?lang='+language;
  const action = reviewFirst ? text('Daily review','Günlük tekrar') :
    article?.position ? text('Resume','Devam et') : text('Start reading','Okumaya başla');
  const items = [
    [stats.ideas, text('Ideas due','Kavram tekrarı'), 'concept'],
    [stats.words, text('Words due','Kelime tekrarı'), 'word'],
    [stats.remaining, text('To read','Okunacak'), 'library'],
    [stats.quizzes ? Math.round(stats.correct*50/stats.quizzes)+'%' : '—', text('Quiz accuracy · 7d','Test başarısı · 7g'), 'progress']
  ];
  const symbols = {concept:'concept', word:'word', library:'book', progress:'quiz'};
  $('overview').innerHTML = `<section class="today" aria-labelledby="today-title">
    <div class="today-next">
      <div class="today-label">${glyph('sparkles',17)}${descriptor}</div>
      <h1 id="today-title" tabindex="-1" class="${title.length>26?'long-title':''}">${esc(title)}</h1>
      <div class="today-meta">${details.map(([icon,label])=>`<span>${glyph(icon,16)}${esc(label)}</span>`).join('')}</div>
      <div class="actions">
        <button class="primary" id="today-go">${action} →</button>
        ${!reviewFirst && dueCount ? `<a href="${reviewURL}">${text('Daily review','Günlük tekrar')} · ${dueCount}</a>` : ''}
        <button id="today-alternate">${glyph(article?'book':'plus',18)}${reviewFirst && article ? text('Read an article','Makale oku') :
          article ? text('Train with a quiz','Testle çalış') : text('Save article','Makale kaydet')}</button>
      </div>
    </div>
  </section>
  <div class="today-totals">${items.map(([value,label,type]) =>
    `<button type="button" data-today="${type}">
      <i class="metric-icon">${glyph(symbols[type],24)}</i>
      <span class="metric-copy"><strong>${value}</strong><span>${label}</span></span>
      ${glyph('next',17)}
    </button>`
  ).join('')}</div>`;
  $('today-go').onclick = () => {
    if (reviewFirst) location.href = reviewURL;
    else if (article) openArticle(article);
    else read(next,rec);
  };
  $('today-alternate').onclick = () => {
    if (reviewFirst && article) openArticle(article);
    else if (article) choose(rec);
    else {
      navigate('library');
      $('save-article')?.click();
    }
  };
  for (const button of document.querySelectorAll('[data-today]')) {
    const type = button.dataset.today;
    button.onclick = () => {
      if (type === 'concept' && !stats.ideas) navigate('galaxy');
      else if (type === 'word' || type === 'concept') location.href = reviewURL + '&kind=' + type;
      else navigate(type);
    };
  }
}

function speedEstimate() {
  const samples = classic(runs()).filter(r => r.wpm > 0 && r.correct).slice(-5);
  return samples.length ? mean(samples.map(r=>r.wpm)) : 200;
}

function recallPanel() {
  const s = Study.data();
  const best = classic(runs()).filter(r=>r.correct).reduce((n,r)=>Math.max(n,r.wpm),0);
  return `<section class="recall-stats">
    <h3>${text('Recall after a day or more','En az bir gün sonra hatırlama')}</h3>
    <div class="summary">
      <div class="tile"><small>${text('Idea reviews · 7 days','Kavram tekrarları · 7 gün')}</small>
        <p><b>${s.delayed ? s.recalled+' / '+s.delayed : '—'}</b> ${text('rated Good','İyi olarak değerlendirildi')}</p></div>
      <div class="tile"><small>${text('Quiz answers · 7 days','Test yanıtları · 7 gün')}</small>
        <p><b>${s.quizzes ? s.correct+' / '+2*s.quizzes : '—'}</b> ${text('correct','doğru')}</p></div>
    </div>
    <p class="hint">${text('Only self-ratings after at least 24 hours since creation or the previous review count here. Quiz results are scored separately.',
      'Yalnızca kart oluşturulduktan veya son tekrardan en az 24 saat sonraki öz değerlendirmeler sayılır. Test puanları ayrıdır.')}</p>
    <p class="meta">${text('All time','Tüm zamanlar')} · ${runs().length} ${text('quiz runs','test')} · ${new Set(runs().map(r=>r.domain)).size}/15 ${text('domains','alan')} · ${text('Best Classic (2/2)','Klasik rekoru (2/2)')} ${best||'—'} ${unit()}</p>
  </section>`;
}
