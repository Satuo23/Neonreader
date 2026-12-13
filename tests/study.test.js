'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {summary} = require('../study.js');
const {runs,resume} = require('../annotations.js');
const day = 86400000;
test('Today selects the latest unfinished reading in the active language ahead of favourites or links', () => {
  const articles = [
    {language:'en',body:'First',favorite:true},
    {language:'tr',body:'Dikkat',position:2,updated:99},
    {language:'en',body:'Earlier today',position:2,updated:14},
    {language:'en',body:'Recently finished',finished:true,updated:19},
    {language:'en',body:'Latest',position:3,updated:16},
    {language:'en',body:'',url:'https://example.com/'}
  ];
  const data = summary({articles,cards:[],history:[],log:[],lang:'en',since:1,now:10});
  assert.equal(data.suggestion.body,'Latest');
  assert.equal(data.remaining,3);
});

test('delayed reviews require 24 hours, measured separately from immediate scores',()=>{
  const now = 9*day;
  const data = summary({articles:[], lang:'tr', now, since:3*day,
    cards:[{kind:'concept',language:'en',due:0},{kind:'concept',language:'tr',due:now},
      {language:'tr',due:0},{language:'tr',due:now+1}],
    history:[{score:2,at:now,language:'en'}, {score:1,at:now,language:'tr'},
      {practice:true,at:now,language:'tr'}, {score:0,at:0,language:'tr'}],
    log:[{elapsedMs:day}, {elapsedMs:day,rating:'again'}, {elapsedMs:day-1},
      {elapsedMs:day,kind:'word'}, {elapsedMs:day,language:'en'}, {elapsedMs:day,at:day},
      {elapsedMs:day,at:now+1}, {}].map(e=>({kind:'concept',language:'tr',rating:'good',at:now,...e}))});
  assert.deepEqual([data.words,data.ideas,data.quizzes,data.correct,data.delayed,data.recalled],[1,1,1,1,2,1]);
});

test('resumed and overlapping highlights stay anchored without duplicating text',()=>{
  const body = 'Güneş 🌅\nDüşün, sonra hatırla.\n' + 'Dikkat ve bellek. '.repeat(50);
  const first = body.indexOf('Düşün');
  const marked = runs(body,first,[{start:0,end:first+4},{start:first+1,end:first+7}]);
  assert.equal(marked.map(x=>x.text).join(''),body.slice(first));
  assert.equal(marked.filter(x=>x.marked).map(x=>x.text).join(''),body.slice(first,first+7));
  assert.equal(resume({body,position:first+3}),first);
  assert.equal(resume({body,position:first-1}),first);
  assert.equal(resume({body,position:first,finished:true}),0);
  assert.equal(resume({body,position:body.length}),0);
});
