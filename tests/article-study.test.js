'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {select,prompt} = require('../article-study');
const {prepare} = require('../concepts');
const Backup = require('../cards/backup');
const Queue = require('../cards/review');

const article = {id:randomUUID(), title:'The bakery', body:'A private source "quotation".', language:'en'};
const draft = {articleId:article.id, language:'en', depth:2, term:'Why wait?', answer:'A lower opportunity cost.'};
const now = 1700000000000;
const day = 86400000;

test('article study separates insights from questions and excludes other sources and languages', () => {
  const question = prepare(draft,[],now).card;
  const insight = prepare({...draft,term:'What is the tradeoff?',studyType:'insight'},[],now).card;
  const other = prepare({...draft,articleId:randomUUID()},[question],now).card;
  const turkish = prepare({...draft,language:'tr'},[],now).card;
  const vocabulary = {...question,kind:undefined};
  const cards = [question, insight, other, turkish, vocabulary];
  assert.equal(prepare(draft,cards,now).error,'duplicate');
  assert.deepEqual(select(cards,article,now),{questions:[question],insights:[insight],due:0});
  assert.deepEqual(select(cards,article,now+day),{questions:[question],insights:[insight],due:2});
  const query = Queue.filters('?lang=en&kind=concept&article='+article.id);
  assert.equal(Queue.select(cards,query,now+day-1).due,0);
  assert.equal(Queue.select(cards,query,now+day).due,2);
  assert.equal(Queue.filters('?article=bogus').article,null);
  assert.equal(Queue.matchesPrompt(question,other),false);
});

test('insights and scheduled reviews round-trip without rewriting legacy cards', () => {
  const legacy = prepare(draft,[],now).card;
  const insight = prepare({...draft,studyType:'insight'},[],now).card;
  const {updated,event} = Queue.rate(insight,[],'good','en',now+day,randomUUID());
  assert.equal(event.elapsedMs,day);
  assert.equal(updated.due,now+2*day);
  const store = new Map([
    [Backup.keys.cards,JSON.stringify([legacy,updated])],
    [Backup.keys.reviews,JSON.stringify([event])],
    [Backup.keys.library,JSON.stringify([article])]
  ]);
  const file = Backup.exportData({getItem:key => store.get(key) ?? null});
  const {data} = Backup.parse(file);
  assert.deepEqual(data.cards,[legacy,updated]);
  assert.deepEqual(data.reviews,[event]);
  assert.deepEqual(data.library,[article]);
});

test('AI prompt uses the article language and only includes its text when opted in', () => {
  assert.match(prompt(article),/Respond in English/);
  assert.doesNotMatch(prompt(article),/private source/);
  assert.equal(JSON.parse(prompt(article,true).split('\n\n').at(-1)),article.body);
  assert.match(prompt({...article,language:'tr'}),/Türkçe yanıt ver/);
  assert.match(prompt({...article,body:' '},true),/Paste the source/);
});
