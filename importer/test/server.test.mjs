import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { articleServer } from '../server.mjs';

const origin = 'https://neonreader.onrender.com';
const url = 'https://author.substack.com/p/reading';
const headers = {Origin:origin,'Content-Type':'application/json'};
const request = {method:'POST',headers,body:JSON.stringify({url})};

async function start(t, options) {
  const server = articleServer(options);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  return 'http://127.0.0.1:'+server.address().port;
}

test('only offers the exact public JSON route to the configured reader origin', async t => {
  let hits = 0;
  const host = await start(t,{load:()=>{ hits++; }});
  const path = host + '/v1/article';
  const health = await fetch(host+'/health');
  assert.deepEqual(await health.json(),{ok:true});
  const options = await fetch(path,{method:'OPTIONS',headers:{Origin:origin}});
  assert.equal(options.status,204);
  assert.equal(options.headers.get('access-control-allow-origin'),origin);
  assert.equal(options.headers.get('access-control-allow-methods'),'POST');
  assert.equal(options.headers.get('access-control-allow-credentials'),null);
  for (const [args,status] of [
    [{headers:{}},403],
    [{headers:{...headers,Origin:origin+'.other.example'}},403],
    [{method:'GET',body:undefined},405],
    [{headers:{Origin:origin}},415],
    [{body:'{'},400],
    [{body:JSON.stringify({url,secret:'ignored'})},400],
    [{body:'a'.repeat(4097)},413]
  ]) assert.equal((await fetch(path,{...request,...args})).status,status);
  assert.equal((await fetch(path+'?url=x',request)).status,404);
  assert.equal(hits,0);
});

test('actual parser worker returns only readable text, denies gates and hides errors', async t => {
  const paragraph = 'Understanding a passage takes more than recalling its words. A reader has to connect the point to the evidence in the story, then weigh it against other possible answers. ';
  const html = '<title>Learning through stories</title><article><p>'+paragraph.repeat(3)+'</p><script>throw 0</script></article>';
  let n = 0;
  const host = await start(t,{load:async value=>{
    assert.equal(value,url);
    if (++n === 3) throw Error('private network error');
    return {html: n === 1 ? html : html+'<div class="paywall">Subscribe</div>',url};
  }});
  const send = () => fetch(host+'/v1/article',request);
  const response = await send();
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.json(),{title:'Learning through stories',byline:'',body:paragraph.repeat(3).trim()});
  for (let i=0; i<2; i++) {
    const result = await send();
    assert.equal(result.status,422);
    assert.equal(await result.text(),'');
  }
});

test('limit on requests per minute also covers rejected pages', async t => {
  let attempts = 0;
  const host = await start(t,{load:()=>{ attempts++; throw Error(); }});
  const send = () => fetch(host+'/v1/article',request);
  for (let n=0; n<20; n++) assert.equal((await send()).status,422);
  assert.equal((await send()).status,429);
  assert.equal(attempts,20);
});
