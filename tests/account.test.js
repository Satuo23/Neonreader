'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {articleURL,client} = require('../account-api');
const config = {url:'https://sample.supabase.co',key:'sb_publishable_example'};
function storage() {
  const map = new Map();
  return {getItem:k=>map.get(k) ?? null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
function fixture() {
  const requests = [];
  const records = storage();
  const fetcher = async (url, options) => {
    const path = new URL(url).pathname;
    requests.push({url, ...options});
    if (path === '/auth/v1/verify' || path === '/auth/v1/token') {
      return Response.json({access_token:'bearer',refresh_token:'refresh',expires_in:3600,user:{email:'reader@example.test'}});
    }
    return options.method === 'GET' ? Response.json([]) : new Response(null,{status:204});
  };
  return {account:client(config,records,fetcher),records,fetcher,requests};
}

test('only permits safe outbound article links and supported public project configuration', () => {
  for (const url of ['javascript:alert(1)','file:///a','data:text/html,hi','https://user:pass@example.test','//example.test']) assert.equal(articleURL(url),'');
  assert.equal(articleURL('HTTPS://example.test/a'),'https://example.test/a');
  assert.equal(client({url:config.url,key:'sb_secret_example'},storage()),null);
  assert.equal(client({...config,url:'https://sample.supabase.co.evil.test'},storage()),null);
});
test('OTP flow, authenticated shelf operations and sign-out use only the intended endpoints', async () => {
  const {account,requests,records,fetcher} = fixture();
  await assert.rejects(account.list('en'),/Not signed in/);
  await account.sendCode('reader@example.test', true);
  assert.equal(requests[0].headers.Authorization,undefined);
  assert.equal(JSON.parse(requests[0].body).create_user,true);
  await account.verify('reader@example.test','123456');
  assert.equal(account.email(),'reader@example.test');
  assert.deepEqual(await account.list('tr',20),[]);
  assert.match(requests[2].url,/language=eq.tr.*offset=20/);
  assert.equal(requests[2].headers.Authorization,'Bearer bearer');
  const article = {id:'00000000-0000-0000-0000-000000000000',title:'Article',body:'',url:'https://example.test/',language:'tr'};
  await account.add({...article,owner_id:'untrusted'});
  assert.deepEqual(JSON.parse(requests[3].body),article);
  assert.match(requests[3].headers.Prefer,/ignore-duplicates/);
  await assert.rejects(account.remove('1&owner_id=eq.other'),/Invalid/);
  await account.remove(article.id);
  assert.equal(requests[4].method,'DELETE');
  assert.equal(client(config,records,fetcher).email(),'reader@example.test');
  await account.signOut();
  assert.equal(account.email(),undefined);
  assert.equal(client(config,records,fetcher).email(),undefined);
});
test('expired sessions refresh once for concurrent operations',async()=>{
  const {records, fetcher, requests} = fixture();
  records.setItem('neon-account:'+config.url,JSON.stringify({email:'reader@example.test',refresh_token:'refresh',expires_at:0}));
  const account = client(config,records,fetcher);
  await Promise.all([account.list('en'),account.list('tr')]);
  assert.equal(requests.filter(x=>x.url.includes('grant_type=refresh_token')).length,1);
});
test('link-only local articles round-trip through backups; unsafe links are rejected',()=>{
  const Backup = require('../cards/backup');
  const source = storage();
  const item = {id:'00000000-0000-0000-0000-000000000000',title:'Reading list',body:'',url:'https://example.test/',language:'en'};
  source.setItem(Backup.keys.library,JSON.stringify([item]));
  const data = Backup.exportData(source);
  assert.deepEqual(Backup.parse(data).data.library,[item]);
  const invalid = JSON.parse(data);
  invalid.library[0].url = 'javascript:alert(1)';
  assert.throws(()=>Backup.parse(JSON.stringify(invalid)));
});

test('new registrations are explicit, and code requests omit ambient credentials and referrers',async()=>{
  const {account,requests,records} = fixture();
  await account.sendCode('reader@example.test');
  await account.sendCode('new@example.test', true);
  assert.deepEqual(requests.map(req=>JSON.parse(req.body)),[
    {email:'reader@example.test',create_user:false}, {email:'new@example.test',create_user:true}
  ]);
  for (const req of requests) {
    assert.equal(req.credentials,'omit');
    assert.equal(req.referrerPolicy,'no-referrer');
    assert.equal(req.cache,'no-store');
    assert.equal(req.redirect,'error');
    assert.equal(req.headers.Authorization,undefined);
  }
  assert.equal(records.getItem('neon-account:' + config.url),null);
});

test('a pending verification cannot restore a session after sign-out or navigation',async()=>{
  const {records,fetcher} = fixture();
  let release;
  const wait = new Promise(resolve=>{ release = resolve; });
  const account = client(config,records,async (...args)=>{await wait; return fetcher(...args);});
  const pending = account.verify('reader@example.test','123456');
  await account.signOut();
  release();
  await assert.rejects(pending,{code:'session'});
  await assert.rejects(account.verify('reader@example.test','123456',()=>false),{code:'session'});
  assert.equal(account.email(),undefined);
  assert.equal(client(config,records,fetcher).email(),undefined);
});

test('replaced sessions reject old shelf results, including a late 401 for the same address',async()=>{
  const {records,fetcher} = fixture();
  let finish;
  const account = client(config,records,(url,options)=>{
    if (options.method !== 'GET') return fetcher(url,options);
    return new Promise(resolve=>{ finish = resolve; });
  });
  await account.verify('reader@example.test','123456');
  for (const response of [Response.json([]),new Response(null,{status:401})]) {
    const pending = account.list('en');
    await new Promise(resolve=>setImmediate(resolve));
    await account.signOut();
    await account.verify('reader@example.test','123456');
    finish(response);
    await assert.rejects(pending,{code:'session'});
    assert.equal(account.email(),'reader@example.test');
  }
});

test('refresh fails closed when it returns a different identity or the token expired',async()=>{
  for (const response of [Response.json({access_token:'a',refresh_token:'r',expires_in:3600,
    user:{email:'other@example.test'}}),new Response(null,{status:400})]) {
    const records = storage();
    records.setItem('neon-account:'+config.url,JSON.stringify({
      email:'reader@example.test', refresh_token:'expired', expires_at:0
    }));
    const account = client(config,records,async url=>{
      assert.equal(new URL(url).pathname,'/auth/v1/token');
      return response;
    });
    await assert.rejects(account.readSync());
    assert.equal(account.email(), undefined);
    assert.equal(records.getItem('neon-account:'+config.url),null);
  }
});

test('corrupt or out-of-scope shelf pages cannot be saved on the device',async()=>{
  const {records,account} = fixture();
  await account.verify('reader@example.test','123456');
  const article = {id:'00000000-0000-0000-0000-000000000000',title:'Example',body:'Example.',url:'',language:'en'};
  for (const patch of [{id:'?bad'},{language:'tr'},{url:'javascript:bad()'},{title:null},{body:''}]) {
    const other = client(config,records,async ()=>Response.json([{...article,...patch}]));
    await assert.rejects(other.list('en'), /Invalid shelf article/);
  }
});
