'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const Queue = require('../cards/review');
const Backup = require('../cards/backup');

const day = 86400000;
const concept = (fields={}) => ({
  id:randomUUID(), kind:'concept', depth:3, language:'en', term:'What changed?', answer:'The cost of time.',
  level:0, created:100, updated:100, due:100+day, ...fields
});
const storage = (values={}) => {
  const map = new Map(Object.entries(values).map(([key,v]) => [Backup.keys[key],JSON.stringify(v)]));
  return {getItem:k=>map.get(k) ?? null, setItem:(k,v)=>map.set(k,v), removeItem:k=>map.delete(k)};
};

test('review filters keep interface language independent and never pull a target forward', () => {
  const vocab = {id:randomUUID(),language:'en',due:40};
  const old = {id:randomUUID(),due:10};
  const first = concept({due:60});
  const requested = concept({due:80});
  const tr = concept({language:'tr',due:50});
  const deck = [first,old,vocab,tr,requested];
  const filters = Queue.filters('?lang=en&kind=concept&card='+requested.id);
  assert.deepEqual(Queue.select(deck, filters, 70), {
    matching:[first,requested], due:1, current:first, next:requested
  });
  assert.equal(Queue.select(deck, filters, 80).current,requested);
  assert.equal(Queue.select(deck, Queue.filters('?lang=tr'), 70).current,tr);
  assert.equal(Queue.select(deck, Queue.filters('?kind=word'), 80).due,2);
  assert.equal(Queue.select(deck, Queue.filters('?lang=invalid&kind=invalid'), 80).due,5);
  assert.equal(deck[0],first);
});

test('language, card kind, normalization and Turkish casing distinguish duplicate prompts', () => {
  const en = {id:randomUUID(),term:'Son',language:'en'};
  assert.equal(Queue.matchesPrompt(en,{term:'son ',language:'en'}),true);
  assert.equal(Queue.matchesPrompt(en,{term:'son',language:'tr'}),false);
  assert.equal(Queue.matchesPrompt(en,{term:'son',language:'en',kind:'concept'}),false);
  assert.equal(Queue.matchesPrompt(en,en),false);
  assert.equal(Queue.matchesPrompt({term:'IŞIK',language:'tr'},{term:'ışık',language:'tr'}),true);
  assert.equal(Queue.matchesPrompt({term:'I',language:'tr'},{term:'i',language:'tr'}),false);
});

test('recall delay uses the last actual review or initial learning, never an article link edit', () => {
  const c = concept({updated:day});
  const at = day+100;
  assert.throws(()=>Queue.rate(c,[],'good','en',at-1,randomUUID()),/not due/);
  const {event,updated} = Queue.rate(c,[],'good','tr',at,randomUUID());
  assert.equal(event.kind,'concept');
  assert.equal(event.language,'en');
  assert.equal(event.elapsedMs,day);
  assert.equal(updated.due,at+day);
  assert.equal(updated.depth,3);
  assert.equal(updated.level,1);
  const second = Queue.rate({...updated,updated:at+day-5},
    [event, {at:at-10,id:c.id}, {at:at+day-5,id:randomUUID()}], 'again','tr',at+day,randomUUID());
  assert.equal(second.event.elapsedMs,day);
  assert.equal(second.updated.due,at+day+600000);
  assert.equal(second.updated.level,0);
  assert.equal(Queue.rate(updated,[],'hard','en',at+day,randomUUID()).event.elapsedMs,undefined);
  assert.deepEqual(Queue.schedule({level:6},'good'),{level:6,minutes:120*1440});
});

function sample() {
  const article = {id:randomUUID(),title:'A reading',language:'en',body:'One day. Two ideas.',
    updated:200,favorite:true,position:9,finished:false,
    highlights:[{id:randomUUID(),start:9,end:18,note:'Think about this.'}]};
  const other = concept({term:'What is our alternative?'});
  const card = concept({links:[other.id],articleId:article.id,context:'Two ideas.',source:article.title});
  const {event} = Queue.rate(card,[],'good','en',day+100,randomUUID());
  return {cards:[card,other],library:[article],reviews:[event],
    readings:[{wpm:100,practice:true,language:'en',articleId:article.id}]};
}
test('concepts, connections, note offsets and bookmarks survive full export and newer article merges', () => {
  const fields = sample();
  const source = storage(fields);
  const snapshot = Backup.parse(Backup.exportData(source));
  for (const [key,list] of Object.entries(fields)) assert.deepEqual(snapshot.data[key],list);
  assert.deepEqual(Backup.parse(Backup.exportData(source,'deck')).data.cards,fields.cards);
  const article = fields.library[0];
  for (const updated of [undefined,100,200,300]) {
    const dest = storage({library:[{...article,position:0,updated}]});
    const first = Backup.preview(dest,snapshot);
    const shouldChange = updated === undefined || updated < 200;
    assert.equal(first.summary.library.updated,shouldChange ? 1 : 0);
    assert.ok(Backup.restore(dest,first));
    assert.equal(JSON.parse(dest.getItem(Backup.keys.library))[0].position,shouldChange ? 9 : 0);
    assert.deepEqual(Backup.preview(dest,snapshot).writes,{});
  }
});

test('bad study metadata is rejected before import', () => {
  const data = JSON.parse(Backup.exportData(storage(sample())));
  for (const bad of [
    d=>delete d.cards[0].depth, d=>d.cards[0].depth=6, d=>d.cards[0].kind='inference',
    d=>d.cards[0].links=[d.cards[0].id], d=>d.cards[0].links=Array.from({length:13},()=>randomUUID()),
    d=>d.cards[0].links=['bad reference'], d=>d.cards[0].articleId={},
    d=>d.library[0].highlights[0].end=999, d=>d.library[0].highlights[0].start=18,
    d=>d.library[0].highlights[0].note='x'.repeat(501), d=>d.library[0].position=20,
    d=>d.library[0].finished='false', d=>d.library[0].highlights.push(d.library[0].highlights[0]),
    d=>d.reviews[0].elapsedMs=-1, d=>d.readings[0].articleId='not an id'
  ]) {
    const input = structuredClone(data);
    bad(input);
    assert.throws(()=>Backup.parse(JSON.stringify(input)), /Invalid Neon Reader backup/);
  }
});
