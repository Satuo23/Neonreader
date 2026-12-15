'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {stages, prepare} = require('../concepts');
const backup = require('../cards/backup');

const articleId = randomUUID();
const idea = {
  language:'en', depth:3, source:'The midnight bakery', sourceURL:'https://example.test/bakery',
  articleId, context:'The same repair can make sense on one evening and not another.',
  term:'Why could the repair wait until Monday?', answer:'The forgone value of the buns would be smaller.'
};

test('the five comprehension prompts fit into a card, including a long multilingual title', () => {
  for (const lang of ['en','tr']) {
    const prompts = stages(lang,'📖'.repeat(60));
    assert.equal(prompts.length,5);
    for (const column of [0,1,2]) assert.equal(new Set(prompts.map(row => row[column])).size,5);
    for (const [i,[label,term,hint]] of prompts.entries()) {
      assert.ok(label && hint && term.includes('📖') && term.length <= 160);
      assert.equal(Buffer.from(term).toString(),term);
      assert.equal(prepare({...idea,language:lang,term,depth:i+1},[]).card.depth,i+1);
    }
  }
  assert.match(stages('tr')[0][1],/^Bu metinde /);
  assert.match(stages('tr','Bir Gün')[2][1],/^“Bir Gün” metninden /);
});

test('linked ideas and the first delayed review survive a deck transfer', () => {
  const prior = prepare({...idea,term:'What is the forgone alternative?'},[]).card;
  const {card} = prepare({...idea,linkedId:prior.id},[prior],1700000000000);
  assert.equal(card.kind,'concept');
  assert.equal(card.level,0);
  assert.equal(card.depth,3);
  assert.equal(card.due - card.created,24*60*60*1000);
  assert.equal(card.updated,card.created);
  assert.deepEqual(card.links,[prior.id]);
  const data = JSON.stringify({format:backup.keys.cards,cards:[prior,card]});
  assert.deepEqual(backup.parse(data).data.cards,[prior,card]);
});

test('only existing concepts in the active language are eligible connections', () => {
  const prior = prepare({...idea,term:'What is opportunity cost?'},[]).card;
  for (const deck of [[],[{...prior,kind:undefined}],[{...prior,language:'tr'}]]) {
    assert.equal(prepare({...idea,linkedId:prior.id},deck).error,'missing');
  }
});

test('duplicates are checked per language and type using Turkish case rules', () => {
  const card = prepare({...idea,term:'İZ',language:'tr'},[]).card;
  const draft = {...idea,term:' iz ',language:'tr'};
  assert.equal(prepare(draft,[card]).error,'duplicate');
  assert.ok(prepare(draft,[{...card,language:'en'}]).card);
  assert.ok(prepare(draft,[{...card,kind:undefined}]).card);
});

test('rejects invalid prompts and drops unsafe source metadata', () => {
  for (const change of [{term:' '},{answer:'\t'},{answer:'A'.repeat(1501)},{term:'x'.repeat(161)},
    {depth:0},{depth:6},{depth:1.5},{language:'xx'}]) {
    assert.equal(prepare({...idea,...change},[]).error,'invalid');
  }
  for (const sourceURL of ['javascript:alert(1)','https://user:pass@example.test','file:///foo']) {
    const {card} = prepare({...idea,sourceURL,articleId:'invalid'},[]);
    assert.equal(card.sourceURL,undefined);
    assert.equal(card.articleId,undefined);
  }
});

test('all built-in readings have five distinct, self-contained prompts in their language', () => {
  const {readFileSync} = require('node:fs');
  const {join} = require('node:path');
  const {runInNewContext} = require('node:vm');
  const code = ['passages.js','extra.js','explanations.js','curriculum.js']
    .map(file => readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
  const banks = runInNewContext(code+'\nbanks', {Courses:require('../courses/catalog')});
  for (const [lang,bank] of Object.entries(banks)) {
    const seen = new Set();
    for (const [,title] of bank) {
      const prompts = stages(lang,title,true);
      assert.equal(prompts.length,5);
      const custom = stages(lang,title,false);
      for (const [i,[,question]] of prompts.entries()) {
        assert.ok(question && question.length <= 160,title);
        assert.notEqual(question,custom[i][1],title);
        assert.ok(!seen.has(question),question);
        seen.add(question);
      }
    }
  }
});

test('large passages only save a short excerpt with the card', () => {
  const {card} = prepare({...idea,context:'📖'.repeat(3000)},[]);
  assert.ok(card.context.length <= 1600);
  assert.ok(card.context.endsWith('…'));
  assert.equal(Buffer.from(card.context).toString(),card.context);
});
