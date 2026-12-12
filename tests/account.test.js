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
  await account.sendCode('reader@example.test');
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
