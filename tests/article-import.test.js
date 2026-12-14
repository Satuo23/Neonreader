'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {publicLink,readFile} = require('../article-import.js');
const {duplicate} = require('../share-content.js');

test('strip fragments and campaign parameters only for import, reject common private links', () => {
  const post = 'https://writer.substack.com/p/article';
  assert.equal(publicLink(post+'?r=friend&utm_medium=android&triedRedirect=true#selection'),post);
  assert.equal(publicLink('https://example.org/post?id=2&r=keep&utm_source=mobile'),'https://example.org/post?id=2&r=keep');
  for (const link of ['http://example.org','https://localhost','https://127.1','https://[::1]/',
    'https://reader:secret@example.org','https://home.local','https://example.org:9443',
    post+'?access_token=x',post+'?signature=x',post+'?key=x','file:///x']) assert.equal(publicLink(link),'');
});

test('new selections survive and repeat shares with tracking parameters match the existing text', () => {
  const url = 'https://writer.substack.com/p/learning';
  const item = {url:url+'?r=user',body:'A selection'};
  assert.equal(duplicate([item],{url,body:'Another selection'}),undefined);
  assert.equal(duplicate([item],{url:url+'?utm_source=new',body:item.body}),item);
  assert.equal(duplicate([item],{url}),item);
});

test('local files are bounded and long text is never silently truncated', async () => {
  const file = (value,name='example.txt') => new File([value],name);
  assert.deepEqual(await readFile(file('İlk satır.\r\nSon.')),{title:'',body:'İlk satır.\nSon.'});
  for (const value of [file('nothing','test.pdf'),file('  '),file('x'.repeat(80001)),file('a\0b'),file('x'.repeat(2097153),'large.html')])
    await assert.rejects(readFile(value));
});

test('the local Readability asset matches the locked module, and main scripts are precached', () => {
  const read = path => readFileSync(join(__dirname,'..',path),'utf8');
  assert.equal(read('vendor/readability/Readability.js'),read('importer/node_modules/@mozilla/readability/Readability.js'));
  const sw = read('sw.js');
  for (const [,asset] of read('index.html').matchAll(/<script defer src="([^"]+)"/g)) {
    assert.ok(sw.includes("'"+asset+"'"),asset);
  }
});
