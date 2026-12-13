'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {graph, stars, setConnection} = require('../galaxy');

const concept = (id, changes = {}) => ({
  kind:'concept', id, language:'en', term:'Question '+id, answer:'Answer', updated:10, due:120, ...changes
});

test('galaxy separates languages, excludes vocabulary and counts links once', () => {
  const cards = [concept('x',{links:['x','y','y','missing','z']}),
    concept('y',{due:100,links:['x']}),concept('z',{language:'tr'}),{id:'word',language:'en'}];
  const {concepts,peers,connections} = graph(cards,'en');
  assert.deepEqual(concepts.map(c => c.id),['y','x']);
  assert.equal(connections,1);
  assert.deepEqual([...peers.get('y')],['x']);
  assert.deepEqual([...peers.get('x')],['y']);
  assert.equal(graph(cards,'tr').connections,0);
  assert.equal(graph([],'tr').concepts.length,0);
});

test('bounded map prioritises direct neighbours and keeps filters active', () => {
  const all = Array.from({length:21}, (_,i) => concept(String(i),{due:i}));
  all[20].links = ['19','18'];
  const {concepts,peers} = graph(all,'en');
  const points = stars(concepts,all[20],peers);
  assert.equal(points.length,7);
  assert.deepEqual(points.slice(0,3).map(p => p.card.id),['20','18','19']);
  assert.equal(new Set(points.map(p => p.x+','+p.y)).size,points.length);
  const filtered = stars(concepts.filter(c=>c.due<19),all[18],peers);
  assert.ok(filtered.every(p => p.card.due < 19));
});

test('connect and unlink from opposite ends without changing review state', () => {
  const a = concept('a',{rating:'hard',level:2});
  const b = concept('b',{rating:'good',level:4});
  const connected = setConnection([a,b],'a','b',true,50);
  assert.deepEqual(connected,[{...a,updated:50,links:['b']},b]);
  assert.deepEqual(setConnection(connected,'b','a',true,54),connected);
  assert.deepEqual(setConnection(connected,'b','a',false,56),[{...a,updated:56,links:[]},b]);
  assert.equal(a.links,undefined);
  const mutual = [{...a,links:['b','c']},{...b,links:['a']}];
  assert.deepEqual(setConnection(mutual,'a','b',false,4),[
    {...a,updated:11,links:['c']},{...b,updated:11,links:[]}
  ]);
});

test('reject stale, self and cross-language links as well as full link lists', () => {
  const cards = [concept('a',{links:Array.from({length:12},(_,i)=>String(i))}),
    concept('b'),concept('z',{language:'tr'}),{id:'word',language:'en'}];
  for (const target of ['a','z','missing','word']) {
    assert.throws(()=>setConnection(cards,'a',target,true,40),/stale/);
  }
  assert.throws(()=>setConnection(cards,'a','b',true,40),/limit/);
});
