'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {data,refs,lesson,challenge,week} = require('../discovery');
const {prepare} = require('../concepts');
const {snapshot} = require('../insights');
const {related,unsteady} = require('../universe');

const day=86400000;
const now=+new Date(2026,11,15,12);

test('each Discovery journey has 30 paired, distinct prompts that fit the existing insight deck',()=>{
  assert.equal(data.length,10);
  assert.equal(new Set(data.map(t=>t.id)).size,10);
  for(const language of ['en','tr']){
    const cards=[];
    const ids=new Set();
    for(const t of data){
      assert.ok(t[language] && t.refs.length);
      for(const k of t.refs) assert.equal(new URL(refs[k][1]).protocol,'https:');
      assert.equal(t.lessons.length,30);
      assert.equal(t.cases.length,3);
      for(const pair of t.cases) assert.ok(pair.length===2 && pair.every(c=>c.length>=65));
      for(let i=0;i<30;i++){
        const l=lesson(t,i,language);
        ids.add(l.id);
        assert.match(l.term,/\?$/u,l.id);
        assert.ok(l.answer.trim().length>=12,l.id);
        assert.notEqual(t.lessons[i][0],t.lessons[i][1]);
        const {card,error}=prepare({...l,language,depth:2,studyType:'insight'},cards,now);
        assert.equal(error,undefined,l.term);
        assert.equal(card.due,now+day);
        assert.equal(card.studyType,'insight');
        cards.push(card);
      }
    }
    assert.equal(ids.size,300);
    assert.equal(cards.length,300);
  }
});

test('weekly challenge prioritises completed lessons and stays stable across the local week',()=>{
  const monday=+new Date(2026,11,14);
  assert.equal(week(now),monday);
  const done={'mind-22':monday-1,'attention-24':monday-5000};
  const list=(t,lang='en')=>challenge(lang,done,t).map(c=>c.id);
  const ids=list(now);
  assert.equal(new Set(ids).size,5);
  assert.deepEqual(new Set(ids.slice(0,2)),new Set(Object.keys(done)));
  done['history-27']=now;
  assert.deepEqual(list(+new Date(2026,11,20,23,59)),ids);
  assert.deepEqual(list(now,'tr'),ids);
  assert.ok(list(+new Date(2026,11,21)).includes('history-27'));
});

test('local calendar months count first attempts and delayed recoveries, without recounting later Good ratings',()=>{
  const first=+new Date(2026,11,1);
  const read=at=>({at,language:'en',title:'First',level:2,wpm:160,score:1});
  const rating=(id,at,value='good',language='en')=>({language,id,at,rating:value,kind:'concept',elapsedMs:day});
  const log=[rating('a',now),rating('a',first-2*day,'hard'),rating('a',first),
    rating('b',first-6*day,'again'),rating('b',first-day),rating('b',now),
    rating('c',first-2*day,'hard','tr'),rating('c',now),
    {...rating('d',now),elapsedMs:day-1},rating('d',first,'hard'),rating('e',now+1)];
  const model=snapshot({lang:'en',history:[read(first-1),read(first)],cards:[{term:'word',created:first}],log,now});
  const rows=model.months();
  assert.equal(rows.length,6);
  const [nov,dec]=rows.slice(-2);
  assert.deepEqual([nov.until,dec.from,dec.until],[first,first,+new Date(2027,0,1)]);
  assert.deepEqual([nov.attempts,dec.attempts,nov.words,dec.words],[2,0,0,1]);
  assert.deepEqual(nov.recovered,['b']);
  assert.deepEqual(dec.recovered,['a']);
  assert.equal(dec.good,4);
  assert.equal(dec.delayed,5);
});

test('Galaxy filters by most recent personal rating and offers only unlinked same-language ideas',()=>{
  const item=(id,source,language='tr')=>({id,source,language,term:'IŞIK',answer:'ışık ve gölge'});
  const cards=[item('a','X'),item('b','Y'),item('c','Z'),item('d','X'),item('e','Y','en')];
  const matches=related(cards[0],cards,new Set(['c']),'tr');
  assert.deepEqual(matches.map(m=>m.card.id),['b','d']);
  assert.ok(matches[0].shared.includes('ışık'));
  const log=cards.map(c=>({...c,kind:'concept',at:now,rating:'hard'}));
  log.unshift({...log[0],rating:'good',at:now+1});
  log[1].rating='again';
  log[2].kind='word';
  assert.deepEqual([...unsteady(log,'tr')],['c','d']);
});
