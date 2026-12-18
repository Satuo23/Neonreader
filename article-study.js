'use strict';

const ArticleStudy = (() => {
  const {fromArticle} = typeof module !== 'undefined' ? require('./cards/backup') : LearningBackup;
  function select(cards, article, now) {
    const matching = cards.filter(card => card.kind === 'concept' &&
      card.language === article.language && fromArticle(card,article.id));
    return {
      insights:matching.filter(card => card.studyType === 'insight'),
      questions:matching.filter(card => card.studyType !== 'insight'),
      due:matching.filter(card => card.due <= now).length
    };
  }

  return {select};
})();
if (typeof module !== 'undefined') module.exports = ArticleStudy;

function openArticleStudy({source, sourceURL, articleId, context = ''}) {
  const article = {id:articleId, title:source, body:context, language};
  // An unsaved practice text can become a durable, article-scoped study set.
  function add(studyType) {
    if (!article.id && !article.body.trim()) return;
    if (!article.id) {
      const id = crypto.randomUUID();
      if (!save(libraryKey,[{...article,id,updated:Date.now(), ...(sourceURL ? {url:sourceURL} : {})},...savedTexts()])) return;
      article.id = id;
    }
    newConcept({source, sourceURL, articleId:article.id, context,
      depth:2, studyType, onSaved:() => render(false)});
  }

  function render(focus = true) {
    const canConnect = article.id && typeof Collision !== 'undefined' && typeof Collision.pick === 'function';
    const {insights, questions, due} = article.id ?
      ArticleStudy.select(deck(),article,Date.now()) : {insights:[],questions:[],due:0};
    const review = './cards/index.html?lang='+article.language+'&kind=concept&article='+encodeURIComponent(article.id || '');
    const cardList = (cards, empty) => cards.length ? cards.map(card =>
      `<details class="article-recall"><summary dir="auto">${esc(card.term)}</summary>
        <p dir="auto">${esc(card.answer)}</p></details>`).join('') : `<p class="hint">${empty}</p>`;
    screen(text('Article study','Makale çalışması'), `
      <section class="article-study">
        <h3 dir="auto">${esc(source)}</h3>
        <p class="hint">${text('Answer from memory before opening a card. This practice does not change your review schedule.',
          'Kartı açmadan önce aklında kaldığı kadarıyla yanıtla. Bu alıştırma tekrar planını değiştirmez.')}</p>
        ${!article.id ? `<p class="hint">${text('Adding a question or insight saves this text to your library.',
          'Soru veya çıkarım eklediğinde metin kitaplığına kaydedilir.')}</p>` : ''}
        <div class="actions">
          <button id="article-question" class="primary">${text('Add a question','Soru ekle')}</button>
          <button id="article-insight">${text('Add a key insight','Önemli çıkarım ekle')}</button>
          ${canConnect ? `<button id="article-connect" aria-haspopup="dialog">${text('Connect in Galaxy','Galaksi’de bağla')}</button>` : ''}
          ${due ? `<a href="${esc(review)}">${text('Review due cards','Zamanı gelen kartları tekrarla')} · ${due}</a>` : ''}
          <button id="article-study-back">${text('Back to library','Kitaplığa dön')}</button>
        </div>
        <h3>${text('Comprehension questions','Anlama soruları')}</h3>
        ${cardList(questions,text('No questions yet. Try asking why the author’s main claim holds.',
          'Henüz soru yok. Yazarın ana iddiasının neden geçerli olduğunu sorabilirsin.'))}
        <h3>${text('Key insights','Önemli çıkarımlar')}</h3>
        ${cardList(insights,text('No insights yet. Save an idea you want to explain in your own words.',
          'Henüz çıkarım yok. Kendi sözcüklerinle açıklamak istediğin bir fikri kaydet.'))}
      </section>`, focus);
    $('article-study-back').onclick = () => navigate('library');
    $('article-question').onclick = () => add('question');
    $('article-insight').onclick = () => add('insight');
    if (canConnect) $('article-connect').onclick = () => Collision.pick({kind:'article',id:article.id});
    if (!focus) $('article-question').focus({preventScroll:true});
  }
  render();
}
