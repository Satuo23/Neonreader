'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const {valid, analyse, suggestedLevel, weakest, recommend} = require('../learning-metrics.js');

const run = (title, fields = {}) => ({title, level:2, score:2, wpm:200, ...fields});
const missed = (title, skill) => run(title, {score:1, skills:[{skill, correct:false}, {skill:'D', correct:true}]});

test('timing rejects accidental finishes, including rounded rate edge cases, without dropping legacy rates', () => {
  assert.equal(valid({seconds:3, words:45, wpm:900}), true);
  assert.equal(valid({wpm:178}), true);
  for (const record of [
    {seconds:1, words:94, wpm:5640}, {seconds:2.99, words:3, wpm:60},
    {seconds:5.999, words:90, wpm:900}, {seconds:12, words:0, wpm:220},
    {seconds:Infinity, wpm:200}, {wpm:901}, {wpm:NaN}, {wpm:0}, null
  ]) assert.equal(valid(record), false);
});

test('baselines are per mode, timed exposure crosses modes, and historical values never change', () => {
  const accidental = run('A', {baseline:true, seconds:1, wpm:5640});
  const old = {wpm:130, correct:true};
  const flow = run('A', {mode:'flow', target:200});
  const again = run('A', {mode:'classic', baseline:false});
  const first = run('B');
  const pulse = run('B', {mode:'pulse', target:200});
  const other = run('C');
  const history = [accidental, old, flow, again, run('C',{practice:true}), first, pulse, other];
  const saved = JSON.stringify(history);
  const report = analyse(history);
  assert.equal(report.baseline, again);
  assert.deepEqual(report.first, [first,other]);
  assert.deepEqual(report.repeats, [again]);
  assert.deepEqual(report.excluded, [accidental,old]);
  assert.equal(analyse(history,'flow').baseline, flow);
  assert.deepEqual(analyse(history,'flow').first, [flow]);
  assert.equal(analyse(history,'pulse').baseline, pulse);
  assert.deepEqual(analyse(history,'pulse').repeats, [pulse]);
  assert.equal(JSON.stringify(history), saved);
});

test('comparison includes only matched difficulty, mode and pace, with both speed and score retained', () => {
  const level3 = run('A',{level:3});
  const flow = run('B',{mode:'flow',target:250});
  const invalid = run('C',{wpm:5640});
  const missing = run('D',{level:undefined});
  const level2 = run('E');
  const history = [level3, flow, invalid, missing, level2, run('F',{mode:'flow',target:300}),
    run('G',{mode:'flow'}), run('E',{wpm:450})];
  assert.equal(analyse(history).comparison, null);
  assert.equal(analyse(history,'flow').comparison, null);
  const last = run('H',{wpm:272,score:0});
  history.push(last);
  assert.deepEqual(analyse(history).comparison, {level:2, before:[level2], after:[last]});
  const secondFlow = run('I',{mode:'flow',target:250});
  history.push(secondFlow);
  assert.deepEqual(analyse(history,'flow').comparison, {level:2, before:[flow], after:[secondFlow]});
  const last3 = run('J',{level:3});
  history.push(last3);
  assert.deepEqual(analyse(history).comparison, {level:3, before:[level3], after:[last3]});
});

test('comparison uses the newest equal-sized sets and at most three fresh texts per set', () => {
  const history = Array.from('ABCDEFGH', title => run(title));
  const sample = n => analyse(history.slice(0,n)).comparison;
  assert.deepEqual(sample(3).before, history.slice(1,2));
  assert.deepEqual(sample(4).before, history.slice(0,2));
  assert.deepEqual(sample(5).after, history.slice(3,5));
  assert.deepEqual(sample(8).before, history.slice(2,5));
  assert.deepEqual(sample(8).after, history.slice(5,8));
});

test('promotion and reduction require different titles at one level and ignore unmeasured records', () => {
  const a = run('A'), b = run('B'), c = run('C');
  const miss = missed('A','V');
  assert.equal(suggestedLevel([]),1);
  assert.equal(suggestedLevel([a,b,c]),3);
  assert.equal(suggestedLevel([a,a,a]),2);
  assert.equal(suggestedLevel([a,b,a]),2);
  assert.equal(suggestedLevel([run('A',{level:1}),b,c]),2);
  assert.equal(suggestedLevel([a,b,{...c,seconds:1}]),2);
  assert.equal(suggestedLevel([a,b,{...c,practice:true}]),2);
  assert.equal(suggestedLevel([miss,miss]),2);
  assert.equal(suggestedLevel([miss,missed('B','I')]),1);
  assert.equal(suggestedLevel([run('A',{score:1,level:1}),run('B',{score:0,level:1})]),1);
});

test('adaptive choices favour weak skills on unseen texts, then rotate through the level', () => {
  const bank = Array.from('ABCD', title => ['Domain',title]);
  const choose = history => recommend(history,2,bank,[2,2,2,1],['IV','DD','IM','IV']);
  const miss = missed('A','I');
  assert.equal(weakest([miss,missed('A','D'),missed('A','V')]),'I');
  assert.equal(weakest([miss,...Array.from('BCDEFGHI', title => run(title))]),null);
  assert.equal(weakest([{...miss,seconds:1},run('B')]),null);
  assert.equal(choose([]),0);
  assert.equal(choose([miss]),2);
  assert.equal(choose([miss,run('C')]),1);
  assert.equal(choose([miss,run('C'),run('B'),run('A')]),2);
});

test('both shipped curricula support promotion from each level and a return to level one', () => {
  const source = ['passages','extra','explanations','curriculum']
    .map(name => readFileSync(join(__dirname,'..',name + '.js'),'utf8')).join('\n');
  const {banks,difficulty,skills} = vm.runInNewContext(source + '\n;({banks,difficulty,skills})', {Courses:require('../courses/catalog')});
  for (const language of ['en','tr']) {
    const history = [];
    const play = score => {
      const level = suggestedLevel(history);
      const i = recommend(history,level,banks[language],difficulty[language],skills[language]);
      assert.equal(difficulty[language][i], level);
      history.push(run(banks[language][i][1], {level,score}));
    };
    for (let level=1;level<=4;level++) {
      for (let i=0;i<3;i++) play(2);
      assert.equal(suggestedLevel(history), level+1);
    }
    for (let level=5;level>=2;level--) {
      play(1);
      play(0);
      assert.equal(suggestedLevel(history), level-1);
    }
  }
});
