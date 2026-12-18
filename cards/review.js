'use strict';

// The interface language and review filters are independent. Legacy cards can
// lack a language, and always remain available in the mixed deck.
const ReviewQueue = (() => {
  const {fromArticle} = typeof module !== 'undefined' ? require('./backup') : LearningBackup;
  const intervals = [1, 3, 7, 14, 30, 60, 120];
  const kindOf = card => card.kind === 'concept' ? 'concept' : 'word';

  function matchesPrompt(item, candidate) {
    if (candidate.id && item.id === candidate.id) return false;
    if (item.language !== candidate.language || kindOf(item) !== kindOf(candidate)) return false;
    if (kindOf(item) === 'concept' && item.articleId !== candidate.articleId) return false;
    const normalize = s => s.trim().normalize().replace(/\s+/gu,' ').toLocaleLowerCase(candidate.language || 'en');
    return normalize(item.term) === normalize(candidate.term);
  }

  function filters(search) {
    const params = new URLSearchParams(search);
    const lang = params.get('lang');
    const kind = params.get('kind');
    const article = params.get('article');
    return {
      lang:['en','tr'].includes(lang) ? lang : 'all',
      kind:['concept','word'].includes(kind) ? kind : 'all',
      card:params.get('card'),
      article:/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(article || '') ? article : null
    };
  }

  function select(cards, {lang, kind, card, article}, now) {
    const matching = cards.filter(c => (lang === 'all' || c.language === lang) &&
      (kind === 'all' || kindOf(c) === kind) && (!article || fromArticle(c,article)));
    const sorted = [...matching].sort((a,b) => a.due - b.due);
    const due = sorted.filter(c => c.due <= now);
    // A link from the galaxy can prioritise a card, never bypass the schedule.
    const current = due.find(c => c.id === card) || due[0];
    return {matching, current, due:due.length, next:sorted[due.length]};
  }

  function schedule(card, rating) {
    switch (rating) {
      case 'again': return {minutes:10, level:0};
      case 'hard': return {minutes:1440, level:Math.max(0,card.level-1)};
      case 'good': return {minutes:1440*intervals[card.level], level:Math.min(card.level+1, intervals.length-1)};
      default: throw Error('Unknown review rating');
    }
  }

  function rate(card, log, rating, language, at, eventId) {
    if (card.due > at) throw Error('Review not due');
    const {minutes, level} = schedule(card, rating);
    const event = {at, eventId, id:card.id, rating, language:card.language || language};
    if (card.kind === 'concept') event.kind = 'concept';
    // Editing a card or connecting two concepts also changes updated. Only
    // calculate recall delay from a real review or the initial study time.
    let last;
    for (const entry of log) {
      if (entry?.id === card.id && Number.isSafeInteger(entry.at)) last = Math.max(last ?? 0,entry.at);
    }
    if (last === undefined && !card.rating) last = card.created;
    if (Number.isSafeInteger(last) && last <= at) event.elapsedMs = at-last;
    const updated = {...card, created:card.created ?? card.updated, level, updated:at, due:at+minutes*60000, rating};
    return {updated, event};
  }
  return {matchesPrompt, filters, select, schedule, rate};
})();
if (typeof module !== 'undefined') module.exports = ReviewQueue;
