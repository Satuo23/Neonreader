'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = fs.readFileSync(path.resolve(__dirname, '../../trail-stories.js'), 'utf8');
const {InvestigationBooks, ChapterBridges} =
  vm.runInNewContext(script + ';({InvestigationBooks, ChapterBridges})');
const books = InvestigationBooks.flatMap(book=>book.chapters.map(()=>book.id));

test('Each chapter links to another investigation with unique bilingual analysis and a limit',()=>{
  assert.equal(ChapterBridges.length, books.length);
  for (const [i,entry] of ChapterBridges.entries()) {
    assert.ok(Number.isInteger(entry.to) && entry.to >= 0 && entry.to < books.length);
    assert.notEqual(books[i], books[entry.to]);
    for (const field of ['title','bridge','limit']) {
      for (const lang of ['en','tr']) {
        const value=entry[lang][field];
        assert.equal(typeof value,'string');
        assert.ok(value.trim() && value === value.trim());
        assert.doesNotMatch(value, /[<>]|https?:\/\//u);
      }
      assert.notEqual(entry.en[field],entry.tr[field]);
    }
  }
  for (const lang of ['en','tr']) {
    for (const field of ['title','bridge','limit']) {
      assert.equal(new Set(ChapterBridges.map(b=>b[lang][field])).size, books.length);
    }
  }
});

test('Following the cross-book thread visits every chapter before returning to the start',()=>{
  const seen = new Set();
  let id = 0;
  while (!seen.has(id)) {
    seen.add(id);
    id=ChapterBridges[id].to;
  }
  assert.equal(seen.size,books.length);
  assert.equal(id,0);
});
