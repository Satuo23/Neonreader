'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const Account = require('../account-api');
const Sync = require('../cloud-sync');
const Backup = require('../cards/backup');

function storage() {
  const map = new Map();
  return {
    getItem:k=>map.get(k) ?? null, setItem:(k,v)=>map.set(k,v), removeItem:k=>map.delete(k),
    put:(name,data)=>map.set(Backup.keys[name],JSON.stringify(data)),
    read:name=>JSON.parse(map.get(Backup.keys[name]) ?? 'null')
  };
}

// Simulate PostgREST's write responses, including stale PATCH/DELETE filters.
function fixture() {
  const rows = new Map();
  const calls = [];
  const config = {url:'https://demo.supabase.co',key:'sb_publishable_test'};
  function device(email = 'student@example.test') {
    const session = storage();
    session.setItem('neon-account:' + config.url, JSON.stringify({
      email, access_token:'token-' + email, expires_at:Date.now()/1000 + 3600
    }));
    const account = Account.client(config,session,async (url,opts)=>{
      const {pathname,searchParams} = new URL(url);
      const {method,body,headers} = opts;
      calls.push({method,body});
      assert.equal(headers.Authorization,'Bearer token-' + email);
      assert.equal(headers.apikey,config.key);
      assert.equal(opts.cache,'no-store');
      if (pathname === '/auth/v1/logout') return new Response(null,{status:204});
      assert.equal(pathname,'/rest/v1/learning_sync');
      const existing = rows.get(email);
      const select = searchParams.get('select');
      if (method === 'GET') return Response.json(existing ?
        [select === 'revision' ? {revision:existing.revision} : existing] : []);
      assert.equal(headers.Prefer,'return=representation');
      assert.equal(select,'revision');
      if (method === 'POST' && existing) return new Response(null,{status:409});
      if (method !== 'POST' && (!existing || searchParams.get('revision') !== 'eq.' + existing.revision)) {
        return Response.json([]);
      }
      if (method === 'DELETE') {
        rows.delete(email);
        return Response.json([{revision:existing.revision}]);
      }
      assert.ok(['POST','PATCH'].includes(method));
      const data = JSON.parse(body);
      assert.deepEqual(Object.keys(data), ['payload']);
      const revision = randomUUID();
      rows.set(email,{revision,...data});
      return Response.json([{revision}]);
    });
    return {account, local:storage(), email};
  }
  return {device,rows,calls};
}

test('preview is read-only and sync keeps bilingual concepts, highlights and delayed reviews',async()=>{
  const {device,rows,calls} = fixture();
  const a = device(), b = device();
  const article = {id:randomUUID(), title:'Örnek', language:'tr', body:'Bugün.', updated:20,
    position:2, favorite:true, highlights:[{id:randomUUID(),start:0,end:5,note:'Today'}]};
  const card = {id:randomUUID(),language:'tr',kind:'concept',depth:3,term:'Ne?',answer:'Bugün',
    due:11, updated:11, level:1, links:[randomUUID()], articleId:article.id};
  a.local.put('library',[article]);
  a.local.put('cards',[card]);
  a.local.put('theme','paper');
  a.local.setItem('ignored','private');
  const plan = await Sync.preview(a.account,a.local);
  assert.equal(plan.send.summary.cards.added,1);
  assert.equal(plan.receive.summary.cards.added,0);
  assert.equal(rows.size,0);
  await Sync.apply(a.account,a.local,plan);
  assert.equal(rows.get(a.email).payload.preferences.theme,null);
  assert.doesNotMatch(calls.at(-1).body,/private|token-|student@/);
  b.local.put('readings',[{id:randomUUID(),language:'en',wpm:220,score:2,at:42}]);
  const both = await Sync.preview(b.account,b.local);
  assert.equal(both.download,true);
  assert.equal(both.upload,true);
  assert.equal(b.local.read('cards'),null);
  await Sync.apply(b.account,b.local,both);
  assert.deepEqual(b.local.read('library'),[article]);
  assert.deepEqual(b.local.read('cards'),[card]);
  b.local.put('library',[{...article,position:4,updated:21}]);
  b.local.put('cards',[{...card,level:2,updated:22}]);
  b.local.put('reviews',[{id:card.id,eventId:randomUUID(),language:'tr',at:22,
    rating:'good',kind:'concept',elapsedMs:86400000}]);
  await Sync.apply(b.account,b.local,await Sync.preview(b.account,b.local));
  await Sync.apply(a.account,a.local,await Sync.preview(a.account,a.local));
  assert.equal(a.local.read('cards')[0].level,2);
  assert.equal(a.local.read('library')[0].position,4);
  assert.equal(a.local.read('reviews')[0].elapsedMs,86400000);
  assert.equal(a.local.read('readings')[0].language,'en');
  const same = await Sync.preview(a.account,a.local);
  assert.equal(same.upload || same.download,false);
  assert.equal(same.receive.summary.reviews.skipped,1);
});

test('preference direction is explicit and upload checks for concurrent changes',async()=>{
  const {device} = fixture();
  const a = device(), b = device();
  a.local.put('theme','matrix');
  const plan = await Sync.preview(a.account,a.local,'send');
  a.local.put('theme','paper');
  await assert.rejects(Sync.apply(a.account,a.local,plan),{code:'stale'});
  await Sync.apply(a.account,a.local,await Sync.preview(a.account,a.local,'send'));
  b.local.put('theme','black');
  assert.equal((await Sync.preview(b.account,b.local)).download,false);
  await Sync.apply(b.account,b.local,await Sync.preview(b.account,b.local,'receive'));
  assert.equal(b.local.read('theme'),'paper');
});

test('stale first upload, stale read and stale update all require a fresh preview',async()=>{
  const {device} = fixture();
  const a = device(), b = device(), c = device();
  const run = () => ({id:randomUUID(),wpm:222});
  a.local.put('readings',[run()]);
  b.local.put('readings',[run()]);
  const old = await Sync.preview(b.account,b.local);
  await Sync.apply(a.account,a.local,await Sync.preview(a.account,a.local));
  await assert.rejects(Sync.apply(b.account,b.local,old),{status:409});
  const update = await Sync.preview(b.account,b.local);
  const download = await Sync.preview(c.account,c.local);
  a.local.put('readings',[...a.local.read('readings'),run()]);
  await Sync.apply(a.account,a.local,await Sync.preview(a.account,a.local));
  await assert.rejects(Sync.apply(b.account,b.local,update),{status:409});
  await assert.rejects(Sync.apply(c.account,c.local,download),{code:'stale'});
  await assert.rejects(b.account.clearSync(update.revision),{status:409});
  assert.equal(c.local.read('readings'),null);
  assert.equal(b.local.read('readings').length,1);
});

test('active account and revision are required, and erasure only removes the private sync copy',async()=>{
  const {device,rows} = fixture();
  const a = device(), b = device('other@example.test');
  a.local.put('readings',[{id:randomUUID(),wpm:90}]);
  const plan = await Sync.preview(a.account,a.local);
  await assert.rejects(Sync.apply(b.account,b.local,plan),{code:'session'});
  await Sync.apply(a.account,a.local,plan);
  assert.equal(await b.account.readSync(),null);
  await assert.rejects(a.account.clearSync('bad&filter'),/Invalid revision/);
  const {revision} = await a.account.readSync(true);
  await a.account.clearSync(revision);
  assert.equal(rows.size,0);
  assert.equal(a.local.read('readings').length,1);
  const pending = await Sync.preview(a.account,a.local);
  await a.account.signOut();
  await assert.rejects(Sync.apply(a.account,a.local,pending),{code:'session'});
  await assert.rejects(Sync.preview(a.account,a.local),{code:'session'});
});

test('malformed or obsolete remote copies cannot cause local writes',async()=>{
  const {device,rows} = fixture();
  const a = device();
  for (const payload of [null,{format:Backup.keys.cards,cards:[]},
    {...JSON.parse(Backup.exportData(a.local)),version:999},
    {...JSON.parse(Backup.exportData(a.local)),readings:[{wpm:220,futureScore:17}]},
    {...JSON.parse(Backup.exportData(a.local)),library:[{id:'<bad>'}]}]) {
    rows.set(a.email,{revision:randomUUID(),payload});
    await assert.rejects(Sync.preview(a.account,a.local));
    assert.equal(a.local.read('library'),null);
  }
});

test('local edits while the server is responding are preserved and the next sync can recover',async()=>{
  const {device} = fixture();
  const a = device(), b = device();
  a.local.put('readings',[{id:randomUUID(),wpm:100}]);
  b.local.put('readings',[{id:randomUUID(),wpm:200}]);
  await Sync.apply(a.account,a.local,await Sync.preview(a.account,a.local));
  const plan = await Sync.preview(b.account,b.local);
  const write = b.account.writeSync;
  b.account.writeSync = async (...args) => {
    const result = await write(...args);
    b.local.put('readings',[...b.local.read('readings'),{id:randomUUID(),wpm:300}]);
    return result;
  };
  await assert.rejects(Sync.apply(b.account,b.local,plan),{code:'partial'});
  assert.deepEqual(b.local.read('readings').map(r=>r.wpm),[200,300]);
  b.account.writeSync = write;
  await Sync.apply(b.account,b.local,await Sync.preview(b.account,b.local));
  assert.deepEqual(b.local.read('readings').map(r=>r.wpm).sort(),[100,200,300]);
});
