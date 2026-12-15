'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const Courses = require('../courses/catalog');
const {stages} = require('../concepts');

// Load the actual bank, word counter and history filters before app navigation starts.
const read = file => readFileSync(join(__dirname,'..',file),'utf8');
const source = ['passages.js','extra.js','explanations.js','curriculum.js','courses.js'].map(read);
source.push(read('app.js').split('const pages =')[0]);
const {banks,difficulty,newReadingStart,count,fromHistory} = runInNewContext(source.join('\n') + `
  function fromHistory(lang, history) {
    language = lang;
    records = history;
    return coursePaths();
  }
  ({banks,difficulty,newReadingStart,count,fromHistory})`, {
  Courses, LearningMetrics:require('../learning-metrics'),
  Words:{list:()=>[]}, document:{getElementById:()=>null}
});

test('five paired courses add 120 lessons and ten long final readings to the bank', () => {
  const ids = ['psychology','economics','neuroscience','philosophy','systems'];
  const en = Courses.paths('en',[]), tr = Courses.paths('tr',[]);
  let total = 0, longReads = 0;
  for (const [lang,paths] of Object.entries({en,tr})) {
    assert.deepEqual(paths.map(p=>p.id),ids);
    assert.equal(Courses.current(paths),undefined);
    const objectives = new Set();
    for (const [index,path] of paths.entries()) {
      const course = Courses.all[index];
      assert.equal(path.name,course.name[lang]);
      assert.notEqual(en[index].name,tr[index].name);
      assert.equal(path.lessons.length,12,path.name);
      assert.equal(path.finished,0);
      assert.equal(path.next,path.lessons[0]);
      const levels = path.lessons.map(l=>l.level);
      assert.deepEqual(levels,course.levels,path.name);
      assert.deepEqual([...new Set(levels)],[1,2,3,4,5],path.name);
      assert.deepEqual(levels,[...levels].sort((a,b)=>a-b),path.name);
      for (const [i,lesson] of path.lessons.entries()) {
        const {title,body,objective,level} = lesson;
        const data = course[lang][i];
        assert.equal(title,data.title);
        assert.equal(body,data.body,title);
        assert.equal(lesson.number,i+1,title);
        assert.equal(lesson.complete,false,title);
        assert.equal(objective,data.objective,title);
        assert.ok(objective.trim() && objective !== title && !objectives.has(objective),title);
        objectives.add(objective);
        const n = banks[lang].findIndex(row=>row[1]===title);
        assert.ok(n>=newReadingStart[lang],title);
        assert.equal(difficulty[lang][n],level,title);
        assert.equal(data.quiz.length,2,title);
        assert.deepEqual([...banks[lang][n]],[path.name,title,body,...data.quiz.flat()],title);
        assert.equal(data.prompts.length,5,title);
        assert.deepEqual(stages(lang,title,true).map(row=>row[1]),data.prompts,title);
        const words = count(body);
        if (words>=500) longReads++;
        if (i===11) {
          assert.ok(words>=500 && words<=1500,title+' has '+words+' words');
          assert.match(body,/\n\s*\n/u,title);
        } else assert.ok(words<500,title);
        total++;
      }
    }
  }
  assert.equal(total,120);
  assert.equal(longReads,10);
});

const run = ({title},at,fields={}) => ({title,at,wpm:200,score:2,language:'en',...fields});

test('resume uses the most recent unfinished course and the first gap, even after repeats', () => {
  const [a,b] = Courses.all;
  const history = [
    run(b.en[2],50),run(a.en[0],40),run(b.en[0],30,{score:0}),
    run(b.en[2],10,{score:1}),run(a.en[1],70,{practice:true})
  ];
  for (const records of [history,[...history].reverse()]) {
    const before = JSON.stringify(records);
    const paths = Courses.paths('en',records);
    const current = Courses.current(paths);
    assert.equal(JSON.stringify(records),before);
    assert.equal(current,paths[1]);
    assert.equal(current.finished,2);
    assert.equal(current.last,50);
    assert.equal(current.next,current.lessons[1]);
    assert.deepEqual(current.lessons.slice(0,3).map(l=>l.complete),[true,false,true]);
  }
});

test('practice, missing or invalid scores, unrelated reads and the other language do not advance lessons', () => {
  const {en,tr} = Courses.all[0];
  const history = [
    run(en[0],1,{language:undefined,score:1}),run(tr[1],2,{language:'tr'}),
    run(en[1],3,{language:'tr'}),run(tr[0],4),run(en[2],5,{practice:true}),
    run(en[3],6,{score:undefined}),run(en[4],7,{score:null}),run(en[5],8,{score:3}),
    run({title:banks.en[0][1]},9)
  ];
  for (const lang of ['en','tr']) {
    const paths = Courses.paths(lang,history);
    const current = Courses.current(paths);
    assert.equal(current.finished,1);
    assert.equal(current.last,lang==='en'?1:2);
    assert.equal(current.next,current.lessons[lang==='en'?1:0]);
    assert.equal(paths.filter(p=>p.finished).length,1);
  }
});

test('the app applies timing checks before deriving progress from history', () => {
  const {tr} = Courses.all[0];
  const paths = fromHistory('tr',[
    run(tr[0],1,{language:'tr',seconds:1}),run(tr[1],2,{language:'tr',wpm:901}),
    run(tr[2],3,{language:'tr',score:0})
  ]);
  assert.equal(paths[0].finished,1);
  assert.equal(paths[0].next,paths[0].lessons[0]);
  assert.equal(paths[0].lessons[2].complete,true);
});

test('finishing a course resumes an earlier partial course and finishing all clears resume', () => {
  for (const language of ['en','tr']) {
    const history = Courses.all.flatMap(course=>course[language].map(lesson=>run(lesson,100,{language})));
    const first = run(Courses.all[0][language][0],1,{language});
    const partial = Courses.paths(language,[first,...history.slice(12)]);
    assert.equal(Courses.current(partial),partial[0]);
    assert.equal(partial[0].next,partial[0].lessons[1]);
    const complete = Courses.paths(language,history);
    assert.equal(Courses.current(complete),undefined);
    for (const path of complete) {
      assert.equal(path.finished,12,path.name);
      assert.equal(path.next,undefined,path.name);
      assert.ok(path.lessons.every(l=>l.complete),path.name);
    }
  }
});
