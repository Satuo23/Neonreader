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
  const limited = await send();
  assert.equal(limited.status,429);
  assert.equal(limited.headers.get('access-control-expose-headers'),'Retry-After');
  assert.ok(Number(limited.headers.get('retry-after')) > 0 && Number(limited.headers.get('retry-after')) <= 60);
  assert.equal(attempts,20);
});

test('a burst uses two workers and four waiting slots, with no extra work on overload', async t => {
  const ready = Promise.withResolvers(), release = Promise.withResolvers();
  let running = 0, max = 0, loads = 0;
  const host = await start(t,{load:async () => {
    loads++;
    max = Math.max(max, ++running);
    if (loads === 2) ready.resolve();
    await release.promise;
    running--;
    return {};
  },parse:()=>({title:'Sample'})});
  const send = () => fetch(host+'/v1/article',request);
  const jobs = [send(),send()];
  await ready.promise;
  for (let i=0;i<5;i++) jobs.push(send());
  try {
    const excess = await Promise.race(jobs);
    assert.equal(excess.status,429);
    assert.equal(excess.headers.get('retry-after'),'10');
    assert.equal(loads,2);
  } finally { release.resolve(); }
  const results = await Promise.all(jobs);
  assert.equal(results.filter(r=>r.status === 200).length,6);
  assert.equal(loads,6);
  assert.equal(max,2);
});

test('a timed-out waiter never reaches the publisher and the next job can run',async t => {
  const ready = Promise.withResolvers(), release = Promise.withResolvers();
  let count = 0;
  const host = await start(t,{queueTimeout:40,load:async () => {
    if (++count === 2) ready.resolve();
    await release.promise;
    return {};
  },parse:()=>({title:'Example'})});
  const send = () => fetch(host+'/v1/article',request);
  const running = [send(),send()];
  await ready.promise;
  try {
    assert.equal((await send()).status,429);
    assert.equal(count,2);
  } finally { release.resolve(); }
  await Promise.all(running);
  assert.equal((await send()).status,200);
  assert.equal(count,3);
});

test('abandoning a queued import removes it before a worker becomes available',async t => {
  const ready = Promise.withResolvers(), release = Promise.withResolvers();
  const received = Promise.withResolvers(), gone = Promise.withResolvers();
  let count = 0;
  const server = articleServer({load:async () => {
    if (++count === 2) ready.resolve();
    await release.promise;
    return {};
  },parse:()=>({title:'Sample'})});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const endpoint = 'http://127.0.0.1:'+server.address().port+'/v1/article';
  const jobs = [fetch(endpoint,request),fetch(endpoint,request)];
  await ready.promise;
  const controller = new AbortController();
  server.once('request',(req,res)=>{
    res.once('close',gone.resolve);
    req.once('end',()=>setImmediate(received.resolve));
  });
  try {
    const waiter = fetch(endpoint,{...request,signal:controller.signal});
    await received.promise;
    controller.abort();
    await assert.rejects(waiter,{name:'AbortError'});
    await gone.promise;
  } finally { release.resolve(); }
  await Promise.all(jobs);
  assert.equal(count,2);
});

test('accepts exactly the two public reader origins during migration', async t=>{
  const next='https://neon.23transfer.com';
  let loads=0;
  const path=await start(t,{load:async()=>{loads++;throw Error('offline fixture');}})+'/v1/article';
  for (const domain of [origin,next]) {
    for (const method of ['OPTIONS','POST']) {
      const res=await fetch(path,{...request,method,headers:{...headers,Origin:domain},
        body:method==='POST'?request.body:undefined});
      assert.equal(res.status,method==='POST'?422:204);
      assert.equal(res.headers.get('access-control-allow-origin'),domain);
      assert.equal(res.headers.get('vary'),'Origin');
      assert.equal(res.headers.get('access-control-allow-credentials'),null);
    }
  }
  for(const domain of ['null','https://23transfer.com','http://neon.23transfer.com',next+'.example.org',next+':8443']) {
    const res=await fetch(path,{...request,headers:{...headers,Origin:domain}});
    assert.equal(res.status,403);
    assert.equal(res.headers.get('access-control-allow-origin'),null);
  }
  assert.equal(loads,2);
  const custom=await start(t,{origin:next});
  assert.equal((await fetch(custom+'/v1/article',{method:'OPTIONS',headers})).status,403);
});
