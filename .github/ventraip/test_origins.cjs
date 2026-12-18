'use strict';
// Run with node --test .github/ventraip/test_origins.cjs. No external services.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const Backup = require('../../cards/backup');
const Queue = require('../../cards/review');
const Study = require('../../article-study');
const Sync = require('../../cloud-sync');

const first = {id:randomUUID(), language:'en', title:'Supply', body:'Fewer seats.',
  highlights:[{id:randomUUID(), start:0, end:5, note:'Capacity'}]};
const second = {id:randomUUID(), language:'en', title:'Demand', body:'Higher price.',
  bookmarks:[{id:randomUUID(), label:'Price', position:0, updated:10}]};
const note = {kind:'note', id:first.id, part:first.highlights[0].id};
const mark = {kind:'bookmark', id:second.id, part:second.bookmarks[0].id};
const insight = {id:randomUUID(), language:'en', kind:'concept', studyType:'insight', depth:4,
  term:'What might explain the price?', answer:'Limited availability.',
  level:0, due:40, updated:10, origins:[note,mark]};

function storage(cards=[], library=[]) {
  const data = new Map([[Backup.keys.cards,JSON.stringify(cards)], [Backup.keys.library,JSON.stringify(library)]]);
  return {getItem:key=>data.get(key) ?? null, setItem:(key,value)=>data.set(key,value), removeItem:key=>data.delete(key)};
}

test('an insight belongs to both source articles but keeps one review schedule', () => {
  const card = {...insight, articleId:first.id};
  const cards = [card, {...insight,id:randomUUID(),language:'tr'},
    {...insight,id:randomUUID(),origins:[{kind:'word',id:first.id},{kind:'concept',id:second.id}]}];
  for (const item of [first,second]) {
    assert.deepEqual(Study.select(cards,item,40),{questions:[],insights:[card],due:1});
    const filter = Queue.filters('?lang=en&kind=concept&article='+item.id);
    assert.deepEqual(Queue.select(cards,filter,39),{matching:[card],current:undefined,due:0,next:card});
    assert.equal(Queue.select(cards,filter,40).current,card);
  }
  const {updated} = Queue.rate(card,[],'good','en',40,randomUUID());
  assert.deepEqual(updated.origins,card.origins);
  assert.equal(Study.select([updated],first,40).due,0);
  assert.equal(Study.select([updated],second,40).due,0);
  const same = {...insight,origins:[{kind:'article',id:first.id},{...note,kind:'highlight'}]};
  assert.equal(Study.select([same],first,40).due,1);
  assert.equal(Study.select([same],second,40).due,0);
  assert.equal(Queue.select([same],Queue.filters('?article='+first.id),40).due,1);
});

test('v1 full and deck-only backups retain references even without the original material', () => {
  const original = {id:randomUUID(),kind:'concept',language:'tr',depth:1,term:'Bilet?',answer:'Giriş.',level:0,due:20,updated:10};
  const cards = [original,insight,
    {...insight,id:randomUUID(),origins:[{kind:'word',id:randomUUID()},{kind:'concept',id:randomUUID()}]},
    {...insight,id:randomUUID(),origins:[{kind:'article',id:second.id}]},
    {...insight,id:randomUUID(),origins:[{...note,kind:'highlight'},note]}];
  const source=storage(cards,[first,second]);
  for (const mode of ['full','deck']) {
    const json=Backup.exportData(source,mode);
    if (mode==='deck') assert.doesNotMatch(json,/Fewer seats|Capacity|Higher price/);
    const backup=Backup.parse(json), target=storage();
    assert.equal(Backup.restore(target,Backup.preview(target,backup)),true);
    assert.deepEqual(Backup.parse(Backup.exportData(target)).data.cards,cards);
    assert.deepEqual(Backup.preview(target,backup).writes,{});
  }
});

test('invalid pointers and extra private data are rejected before restore', () => {
  const ref={kind:'concept',id:randomUUID()};
  for (const origins of [
    null, {}, [], [null], [note,mark,ref], [note,note], [ref,{...ref,kind:'word'}],
    [{...ref,id:insight.id}], [{...ref,id:'broken'}], [{...ref,kind:'draft'}],
    [{...ref,url:'https://private.invalid'}], [{...ref,part:randomUUID()}],
    [{...note,part:undefined}], [{...note,part:'not an annotation ID'}], [{...note,text:'private'}],
    [{...note,kind:'article'}], [{...note,kind:'word'}]
  ]) {
    const raw=JSON.stringify({format:Backup.keys.cards,cards:[{...insight,origins}]});
    assert.throws(()=>Backup.parse(raw),/Invalid Neon Reader backup/);
  }
  for (const fields of [{studyType:undefined},{kind:undefined,depth:undefined,studyType:undefined}]) {
    assert.throws(()=>Backup.exportData(storage([{...insight,...fields}])),/Invalid Neon Reader backup/);
  }
});

test('mocked sync moves a single insight and both pointers across devices', async () => {
  let row=null;
  const account={
    email:()=> 'reader@example.test', sessionVersion:()=>1, sessionTag:()=> 'test',
    readSync:async()=>row,
    writeSync:async(revision,payload)=>{
      assert.equal(revision,null);
      row={revision:randomUUID(),payload};
      return row;
    }
  };
  const a=storage([insight],[first,second]), b=storage();
  await Sync.apply(account,a,await Sync.preview(account,a));
  const preview=await Sync.preview(account,b);
  assert.equal(preview.download,true);
  assert.equal(preview.upload,false);
  await Sync.apply(account,b,preview);
  assert.deepEqual(JSON.parse(b.getItem(Backup.keys.cards)),[insight]);
  assert.equal((await Sync.preview(account,b)).upload,false);
});
