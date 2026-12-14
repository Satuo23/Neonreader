'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {retention, summary} = require('../study.js');
const {rate} = require('../cards/review.js');

const day = 86400000;
const now = 180 * day;
const review = (elapsedMs, fields = {}) => ({
  kind:'concept', language:'en', rating:'good', at:now, elapsedMs, ...fields
});

test('each eligible review falls into one band using completed 24-hour periods', () => {
  const log = [
    review(day-1), review(day), review(7*day-1, {rating:'hard'}),
    review(7*day), review(30*day-1), review(30*day, {rating:'again'}),
    review(90*day, {at:now-10*day, rating:'hard'})
  ];
  assert.deepEqual(retention(log, 'en', now), [
    {days:1, good:1, total:2},
    {days:7, good:2, total:2},
    {days:30, good:0, total:2}
  ]);
  const weekly = summary({log, lang:'en', now, since:now-7*day, cards:[], articles:[], history:[]});
  assert.deepEqual([weekly.recalled,weekly.delayed], [3,5]);
});

test('separate languages, omit missing or impossible delays and never infer recall from word cards', () => {
  const log = [
    review(day,{language:'tr'}), review(day,{kind:'word'}), review(day,{kind:undefined}),
    review(day,{at:now+1}), review(day,{rating:'unknown'}), review(day,{language:undefined}),
    review(now+day), review('86400000'), review(undefined), review(NaN), null
  ];
  assert.deepEqual(retention(log,'en',now), [
    {days:1, good:0, total:0},
    {days:7, good:0, total:0},
    {days:30, good:0, total:0}
  ]);
  assert.deepEqual(retention(log,'tr',now)[0], {days:1, good:1, total:1});
});

test('late insight reviews use actual gaps, including the first gap from creation', () => {
  const card = {id:'a', kind:'concept', studyType:'insight', language:'tr',
    created:day, due:2*day, level:0};
  const first = rate(card, [], 'hard', 'en', 8*day, 'first');
  const second = rate(first.updated, [first.event], 'good', 'en', 38*day, 'second');
  assert.deepEqual(retention([second.event,first.event],'tr',now), [
    {days:1, good:0, total:0},
    {days:7, good:0, total:1},
    {days:30, good:1, total:1}
  ]);
});
