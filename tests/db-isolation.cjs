'use strict';

// Optional isolated PostgreSQL test. Run from the repository root:
// npm install --prefix /tmp/neon-pg-test --no-audit --no-fund @electric-sql/pglite@0.6.3
// NODE_PATH=/tmp/neon-pg-test/node_modules node --test tests/db-isolation.cjs
// No network, credentials, or live Supabase instance are used by the test.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');
const { PGlite } = require('@electric-sql/pglite');

const schema = readFileSync(join(__dirname, '../supabase/neon-reader.sql'), 'utf8');
const alice = randomUUID(), bob = randomUUID(), article = randomUUID();
const snapshot = label => JSON.stringify({format:'neon-reader-learning-backup', label});

test('Postgres ownership and revision policies', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const rows = async (sql, ...args) => (await db.query(sql, args)).rows;
  const denied = (sql, ...args) => assert.rejects(rows(sql, ...args), {code:'42501'});
  async function as(user) {
    await db.exec('reset role');
    await rows("select set_config('request.jwt.claim.sub', $1, false)", user || '');
    await db.exec(user ? 'set role authenticated' : 'set role anon');
  }
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
  `);
  await rows('insert into auth.users(id) values ($1), ($2)', alice, bob);
  await db.exec(schema);

  const saveArticle = `insert into read_later(id,title,body,language)
    values ($1,$2,'Text','en') on conflict (owner_id,id) do nothing returning owner_id`;
  const add = 'insert into learning_sync(payload) values ($1) returning revision';
  const write = 'update learning_sync set payload=$1 where revision=$2 returning revision';
  const remove = 'delete from learning_sync where revision=$1 returning revision';
  const read = 'select revision,payload from learning_sync';

  await as(alice);
  assert.deepEqual(await rows(saveArticle, article, 'A'), [{owner_id:alice}]);
  const [{revision:first}] = await rows(add, snapshot('A'));

  await t.test('reapplying the setup keeps existing rows and denies anonymous access', async () => {
    await db.exec('reset role');
    await db.exec(schema);
    await as(alice);
    assert.deepEqual(await rows(read), [{revision:first,payload:JSON.parse(snapshot('A'))}]);
    assert.deepEqual(await rows('select title from read_later'), [{title:'A'}]);
    await as(null);
    await denied(read);
    await denied(add, snapshot('Anon'));
    await denied(write, snapshot('Anon'), first);
    await denied(remove, first);
    await denied('select * from read_later');
    await denied(saveArticle, article, 'Anon');
    await denied('delete from read_later');
  });

  await t.test('a second user can have the same article ID but cannot access the first shelf', async () => {
    await as(bob);
    assert.deepEqual(await rows('select * from read_later'), []);
    assert.deepEqual(await rows('delete from read_later where id=$1 returning id', article), []);
    await denied("insert into read_later(owner_id,title,body,language) values ($1,'A','Text','en')", alice);
    assert.deepEqual(await rows(saveArticle, article, 'B'), [{owner_id:bob}]);
    assert.deepEqual(await rows(saveArticle, article, 'Changed'), []);
    assert.deepEqual(await rows('select title from read_later'), [{title:'B'}]);
    await denied("update read_later set title='Changed'");
    await assert.rejects(rows("insert into read_later(title,language) values ('Blank','en')"), {code:'23514'});
    assert.deepEqual(await rows('delete from read_later returning id'), [{id:article}]);
    await as(alice);
    assert.deepEqual(await rows('select title from read_later'), [{title:'A'}]);
  });

  await t.test('a known revision cannot expose or modify a different account', async () => {
    await as(bob);
    assert.deepEqual(await rows(read), []);
    assert.deepEqual(await rows(write, snapshot('B'), first), []);
    assert.deepEqual(await rows(remove, first), []);
    await denied('insert into learning_sync(owner_id,payload) values ($1,$2)', alice, snapshot('B'));
    await denied('insert into learning_sync(revision,payload) values ($1,$2)', first, snapshot('B'));
    await assert.rejects(rows(add, '{}'), {code:'23514'});
    await rows(add, snapshot('B'));
    await denied('update learning_sync set revision=$1', first);
    await denied('update learning_sync set owner_id=$1', alice);
    const [{payload}] = await rows(read);
    assert.deepEqual(payload, JSON.parse(snapshot('B')));
    await as(alice);
    assert.deepEqual(await rows(read), [{revision:first,payload:JSON.parse(snapshot('A'))}]);
  });

  await t.test('two devices loading the same revision cannot both commit against it', async () => {
    await as(alice);
    await assert.rejects(rows(add, snapshot('second create')), {code:'23505'});
    const [{revision:second}] = await rows(write, snapshot('A2'), first);
    assert.notEqual(second, first);
    assert.deepEqual(await rows(write, snapshot('stale write'), first), []);
    assert.deepEqual(await rows(remove, first), []);
    assert.deepEqual(await rows(read), [{revision:second,payload:JSON.parse(snapshot('A2'))}]);
    assert.deepEqual(await rows(remove, second), [{revision:second}]);
    assert.deepEqual(await rows(read), []);
    await as(bob);
    assert.equal((await rows(read))[0].payload.label, 'B');
  });
});
