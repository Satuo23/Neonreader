'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {snapshot,subjects,suggest} = require('../insights.js');
const {analyse} = require('../learning-metrics.js');

const day = 86400000;
const now = +new Date(2026,11,15,12);
const view = fields => snapshot({lang:'en',history:[],log:[],cards:[],now,...fields});
const read = (title,fields) => ({title,level:2,score:2,wpm:180,at:now,...fields});
const review = (elapsedMs,fields) => ({language:'en',kind:'concept',rating:'good',at:now,elapsedMs,...fields});

test('word totals use local spelling, distinct terms and the earliest known creation date', () => {
  const tr = (term,created) => ({language:'tr',term,created});
  const cards = [
    tr('  IŞIK   HIZI ',now),tr('ışık hızı',now-8*day),
    tr('İZ',now),tr('iz',now-day),tr('ız',now),
    tr('gu\u0308n',now),tr('GÜN',now-2*day),
    tr('önce'),tr('ÖNCE',now),tr('eski',now),tr('eski'),
    tr('gelecek',now+1),tr(' ',now),tr(null,now),{...tr('kavram',now),kind:'concept'},
    {term:'LIGHT',created:now},{language:'en',term:'light',created:now-9*day}
  ];
  const turkish = view({lang:'tr',cards});
  assert.deepEqual([turkish.vocabulary,turkish.prior.words,turkish.week.words],[6,1,3]);
  assert.deepEqual(turkish.series(7).map(d=>d.words),[0,0,0,0,1,1,1]);
  assert.equal(turkish.week.active,0);
  const english = view({cards});
  assert.deepEqual([english.vocabulary,english.prior.words,english.week.words],[1,1,0]);
});

for (const [zone,month,date,hours] of [
  ['Australia/Sydney',10,4,23],['America/New_York',11,1,25],['America/Santiago',9,6,23]
]) {
  test('local days and weeks meet exactly across the clock change in '+zone, () => {
    const saved = process.env.TZ;
    try {
      process.env.TZ = zone;
      const midnight = offset => +new Date(2026,month-1,date+offset);
      const at = +new Date(2026,month-1,date,12);
      const history = [midnight(-6)-1,midnight(-6),midnight(-1),midnight(0),at,at+1]
        .map((time,i)=>read('Text '+i,{at:time}));
      const report = view({history,now:at});
      const daily = report.series(7);
      assert.deepEqual(daily.map(d=>d.reads),[1,0,0,0,0,1,2]);
      assert.equal(daily[6].until-daily[6].from,hours*3600000);
      assert.equal(report.week.active,3);
      assert.equal(report.week.until,midnight(1));
      assert.equal(report.prior.until,midnight(-6));
      const weekly = report.series(28);
      assert.deepEqual(weekly.map(w=>w.reads),[0,0,1,4]);
      assert.deepEqual(weekly.slice(-2),[report.prior,report.week]);
      const extended = report.series(84);
      assert.equal(extended.length,12);
      assert.equal(extended[0].from,midnight(-83));
      assert.deepEqual(extended.slice(-4),weekly);
    } finally {
      if (saved===undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }
  });
}

test('only delayed concept reviews contribute to recall, independent of quiz scores', () => {
  const log = [
    review(day-1),review(day),review(7*day,{rating:'hard'}),review(30*day,{rating:'again'}),
    review(day,{kind:'word'}),review(now+1),review(undefined),review(day,{at:now-day}),
    review(day,{at:now-8*day}),review(day,{language:'tr'}),review(day,{at:now+1}),
    review(day,{rating:'invalid'}),review(day,{at:'today'})
  ];
  const {week,prior} = view({log,history:[read('Quiz',{score:0})]});
  assert.deepEqual([week.reviews,week.delayed,week.good,week.active],[8,4,2,2]);
  assert.deepEqual([prior.reviews,prior.delayed,prior.good],[1,1,1]);
  assert.deepEqual([week.correct,week.attempts],[0,2]);
});

test('first exposure crosses modes and time windows, while practice and rereads count as sessions', () => {
  const history = [
    read('Prior',{mode:'pulse'}),read('Fresh',{mode:'classic'}),read('Legacy'),
    read('Prior',{at:now-8*day,mode:'flow',score:1}),read('Legacy',{at:undefined}),
    read('Fresh',{at:now-1,mode:'pulse',score:0}),read('Fresh',{at:now-2,language:'tr'}),
    read('Article',{practice:true}),read('Accidental',{seconds:1}),read('Future',{at:now+1}),
    read('Second',{mode:'flow',score:1}),read('Outside',{at:-1})
  ];
  const report = view({history});
  assert.deepEqual(report.first.map(q=>q.title),['Legacy','Prior','Fresh','Second']);
  assert.deepEqual(report.week.quizzes.map(q=>q.mode),['pulse','flow']);
  assert.deepEqual([report.week.reads,report.week.correct,report.week.attempts],[6,1,4]);
  assert.deepEqual([report.prior.reads,report.prior.correct,report.prior.attempts],[1,1,2]);
});

const group = (domain,...scores) => scores.map((score,i)=>read(domain+i,{domain,score}));
const titles = first => first.map(r=>[r.domain,r.title]);

test('subject distinctions require six answers, a real difference and a matching curriculum entry', () => {
  const high = [...group('Art',2,2,2),...group('Music',2,2,2,2)];
  const low = [...group('Physics',1,0,2),...group('History',1,1,1)];
  const first = [...high,...low,...group('Biology',0,0)];
  const bank = [...titles(first),['Art','Moved']];
  const report = subjects([...first,read('Moved',{domain:'History'}),read('Deleted',{domain:'Art'})],bank);
  assert.deepEqual(report.strong.map(g=>g.domain),['Music','Art']);
  assert.deepEqual(report.practice.map(g=>g.domain),['Physics','History']);
  assert.deepEqual(report.list.map(g=>[g.total,g.correct,g.rate]),
    [[8,8,1],[6,6,1],[6,3,0.5],[6,3,0.5],[4,0,0]]);
  for (const subset of [[],high.slice(0,3),high]) {
    const {strong,practice} = subjects(subset,bank);
    assert.deepEqual([strong,practice],[[],[]]);
  }
});

test('recommendations prefer a fresh subject and skill match at the target level, then fall back', () => {
  const first = [...group('Art',2,2,2),...group('Physics',1,1,1)];
  first.at(-1).skills = [{skill:'I',correct:false},{skill:'D',correct:true}];
  const bank = [...titles(first),['Art','Colour'],['Physics','Light'],['Physics','Sound'],['Physics','Force']];
  const skills = ['DI','DI','DI','DI','DI','DI','MI','VD','MI','IV'];
  const choose = (levels,fallback=6) => suggest(first,bank,[2,2,2,2,2,2,...levels],2,skills,fallback);
  assert.deepEqual(choose([2,2,3,2]),{index:9,domain:'Physics',title:'Force',subject:true,skill:'I'});
  assert.equal(choose([2,2,3,3]).index,7);
  assert.equal(choose([2,3,3,3]).index,6);
  assert.deepEqual(choose([3,3,3,3],0),{index:0,title:'Art0',repeat:true});
});

test('deriving multiple reports leaves saved order, terms, skill records and review times intact', () => {
  const data = {history:[read('A'),read('B',{at:now-day,skills:[{skill:'V',correct:false}]})],
    cards:[{term:'  READ  ',created:now}],log:[review(day),review(day,{at:now-day})]};
  const saved = structuredClone(data);
  const report = view(data);
  report.series(28);
  suggest(report.first,titles(report.first),[2,2],2,['DV','DI'],0);
  assert.deepEqual(data,saved);
});

test('comparison samples separate long reads from shorter passages at 500 words', () => {
  for (const mode of ['classic','flow','pulse']) {
    const history = [499,500,130,850].map((words,i)=>read('Text '+i,{mode,target:200,words}));
    const comparison = n => analyse(history.slice(0,n),mode).comparison;
    assert.equal(comparison(2),null);
    assert.deepEqual(comparison(3),{level:2,before:[history[0]],after:[history[2]]});
    assert.deepEqual(comparison(4),{level:2,before:[history[1]],after:[history[3]]});
  }
});
