'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const shelf = require('../library.js');
const backup = require('../cards/backup.js');

const link = {id:randomUUID(), language:'en', title:'Writer', body:'', url:'https://example.org/articles/1'};
const old = {id:randomUUID(), language:'en', title:'Older text', body:'Baking bread.'};
const highlighted = {
  id:randomUUID(), language:'tr', title:'İzmir günlüğü', body:'☕ İki fincan kahve.', position:2,
  favorite:true, updated:35, highlights:[{id:randomUUID(), start:2, end:5, note:'IŞIK'}]
};
const complete = {...link, id:randomUUID(), updated:89, finished:true};
const resumed = {...old, id:randomUUID(), title:'☀️ Bread', position:3, updated:10};
const recent = {...resumed, id:randomUUID(), updated:65, favorite:true};
const articles = [complete,link,old,resumed,highlighted,recent];
const select = (filter = 'all', query = '', lang = 'en') => shelf.select(articles,lang,filter,query);

test('shelf puts unfinished reading first, handles legacy texts and keeps link-only items separate', () => {
  assert.deepEqual(select(), [recent,resumed,link,old,complete]);
  assert.deepEqual(select('reading'), [recent,resumed]);
  assert.deepEqual(select('unread'), [old]);
  assert.deepEqual(select('finished'), [complete]);
  assert.deepEqual(select('links'), [link,complete]);
  assert.deepEqual(select('favorites'), [recent]);
  assert.deepEqual(select('favorites','Writer'), []);
  assert.deepEqual(select('all','articles/1'), [link,complete]);
  assert.deepEqual(select('all',' baking '), [recent,resumed,old]);
  assert.deepEqual(select('highlights'), []);
  assert.equal(articles[0],complete);
});

test('Turkish titles, decomposed characters, notes and article text use the selected language', () => {
  for (const term of ['izmir', 'I\u0307zmir', 'ışık', 'İKİ']) {
    assert.deepEqual(select('highlights',term,'tr'), [highlighted]);
    assert.deepEqual(select('highlights',term,'en'), []);
  }
  assert.deepEqual(select('all','isik','tr'), []);
});

test('editing in a stale tab cannot replace newer reading progress or bring back a deleted copy', () => {
  const saved = shelf.update(articles, highlighted, {favorite:false}, 34);
  const fresh = saved.find(row=>row.id===highlighted.id);
  assert.equal(fresh.updated,36);
  assert.equal(highlighted.favorite,true);
  assert.equal(fresh.favorite,false);
  assert.equal(fresh.position,2);
  assert.deepEqual(fresh.highlights,highlighted.highlights);
  assert.equal(shelf.update(saved,highlighted,{finished:true},100), null);
  const deleted = shelf.update(saved,fresh,null,110);
  assert.equal(shelf.update(deleted,fresh,{favorite:true},111), null);
  assert.equal(deleted.length,articles.length-1);
  assert.deepEqual(deleted,articles.filter(a=>a.id !== highlighted.id));
});

test('adding text to an existing bookmark preserves its identity and upgrades older copies on restore', () => {
  const updated = shelf.update([link], link, {body:'A new page.',position:0,finished:false},60)[0];
  assert.equal(shelf.state(updated),'unread');
  assert.equal(updated.id,link.id);
  assert.equal(updated.url,link.url);
  const entries = new Map([[backup.keys.library, JSON.stringify([updated,highlighted])]]);
  const storage = {getItem:k=>entries.get(k) ?? null,setItem:(k,v)=>entries.set(k,v)};
  const file = backup.parse(backup.exportData(storage));
  assert.deepEqual(file.data.library, [updated,highlighted]);
  entries.set(backup.keys.library,JSON.stringify([link]));
  const plan = backup.preview(storage,file);
  assert.deepEqual(plan.summary.library,{added:1,updated:1,skipped:0});
  assert.equal(backup.restore(storage,plan), true);
  assert.deepEqual(JSON.parse(entries.get(backup.keys.library)), [updated,highlighted]);
  assert.deepEqual(backup.preview(storage,file).writes,{});
});
