'use strict';
// Run with Node 18+ from any directory. No connections, credentials or packages.
const assert = require('node:assert/strict');
const {webcrypto, createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const vm = require('node:vm');
const file = name => readFileSync(resolve(__dirname, '../..', name));
const scope = 'https://reader.invalid/';
const ferry = scope + 'memory-ferry.html';
const first = scope + 'originals-1.html';
const stories = new Map([first, ferry].map(url => [url, file(url.slice(scope.length))]));
const worker = file('sw.js').toString();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const html = bytes => new Response(bytes, {headers:{'Content-Type':'text/html; charset=utf-8'}});
const old = 'neon-reader-v9.4-connections-1';
const current = 'neon-reader-v9.5-home-1';
const bookCache = 'neon-originals-1';

function simulation() {
  const listeners = {};
  const stores = new Map([[old,new Map()],['unrelated',new Map()]]);
  const requests = [];
  const state = {offline:false, full:false, badResponse:false};
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async name => stores.delete(name),
    async open(name) {
      if (!stores.has(name)) stores.set(name,new Map());
      const cache = stores.get(name);
      return {
        async addAll(items) {
          if (items.some(item=>item.url===state.unavailable)) throw Error('missing dependency');
          for (const {url} of items) cache.set(url,new Response('shell'));
        },
        async match(url) {return cache.get(url)?.clone();},
        async put(url, value) {
          if (state.full) throw Error('quota');
          cache.set(url,value.clone());
        }
      };
    }
  };
  const self = {
    location:new URL(scope),registration:{scope},clients:{claim(){}},skipWaiting(){},
    addEventListener(name,handler){listeners[name]=handler;}
  };
  function start() {
    vm.runInNewContext(worker, {
      self, URL, Request, Response, caches, crypto:webcrypto,
      async fetch(url,init) {
        requests.push({url,init});
        if (state.offline) throw Error('offline');
        return html(state.badResponse ? 'Unexpected HTML' : stories.get(url));
      }
    });
  }
  start();
  function emit(name,event) {
    let result;
    const capture = promise => {result=promise;};
    listeners[name]({...event,waitUntil:capture,respondWith:capture});
    return result;
  }
  return {state, requests, stores, start,
    upgrade:async () => {await emit('install');await emit('activate');},
    visit:(url,overrides) => emit('fetch',{request:{method:'GET',mode:'navigate',url,...overrides}}),
    message:(url,data) => emit('message',{source:{url},data})
  };
}

async function verify(response,url) {
  const r=await response;
  assert.equal(r.status,200);
  assert.equal(hash(new Uint8Array(await r.arrayBuffer())),hash(stories.get(url)));
}

async function test() {
  for(const missing of ['reader.js','focus.js','library.js','library.css','annotations.js','invisible.js','invisible.css','trail-stories.js','trail-data.js','trail-sources.js','trail.js','trail.css']) {
    const interrupted=simulation();
    const previous=interrupted.stores.get(old);
    previous.set(scope+'index.html',html('9.4 offline homepage'));
    previous.set(scope+'trail-data.js',html('9.4 catalogue'));
    interrupted.state.unavailable=scope+missing;
    await assert.rejects(interrupted.upgrade(),/missing dependency/);
    assert(interrupted.stores.has(old));
    assert.equal(await interrupted.stores.get(old).get(scope+'index.html').clone().text(),'9.4 offline homepage');
    assert.equal(await previous.get(scope+'trail-data.js').clone().text(),'9.4 catalogue');
    assert.equal(interrupted.stores.get(current).size,0);
    interrupted.state.unavailable=null;
    await interrupted.upgrade();
    assert(!interrupted.stores.has(old));
    interrupted.state.offline=true;
    assert.equal(await (await interrupted.visit(scope+missing,{mode:'no-cors'})).text(),'shell');
    assert.equal(interrupted.requests.length,0);
  }
  console.log('PASS interrupted Rabbit Holes install keeps 9.4 available until a complete retry');

  const sim=simulation();
  sim.stores.set(bookCache,new Map([[first,html(stories.get(first))]]));
  await sim.upgrade();
  assert(!sim.stores.has(old));
  assert(sim.stores.has('unrelated'));
  const shell=sim.stores.get(current);
  assert.equal(shell.size,92);
  for (const name of ['invisible.js','invisible.css','reader.js','annotations.js','trail.js','trail.css','trail-stories.js','trail-data.js','trail-sources.js','portal.webp']) {
    assert(shell.has(scope+name));
    const res=await sim.visit(scope+name,{mode:'no-cors'});
    assert.equal(await res.text(),'shell');
  }
  assert(shell.has(scope+'collision-sources.js') && shell.has(scope+'galaxy.js'));
  assert(shell.has(scope+'collision.js') && shell.has(scope+'collision.css'));
  assert(shell.has(scope+'ferry.webp') && shell.has(scope+'originals-1.webp'));
  for (const key of shell.keys()) {
    assert.equal(new URL(key).origin,new URL(scope).origin);
    assert(!stories.has(key) && !key.includes('?') && !key.includes('.php'));
  }
  assert.equal(sim.requests.length,0);
  sim.state.offline=true;
  await verify(sim.visit(first+'?lang=tr'),first);
  assert.equal(sim.requests.length,0);
  for (const lang of ['en','tr']) {
    const res=await sim.visit(ferry+'?lang='+lang);
    assert.equal(res.status,503);
    assert.equal(res.headers.get('Cache-Control'),'no-store');
    const body=await res.text();
    assert(body.includes('lang="'+lang+'"') && body.includes('./index.html'));
  }
  assert(!sim.stores.get(bookCache).has(ferry));
  console.log('PASS shell upgrade retains episode one and offers a bilingual offline return');

  const {state,stores,requests,visit,message,start}=simulation();
  for (const url of [scope+'account.php?session=private',scope+'collision.php',scope+'collision.php?action=status',
                     scope+'private.json','https://publisher.invalid/trail-stories.js','https://publisher.invalid/source',ferry+'?lang=tr&share_text=private',
                     ferry+'?lang=en&lang=tr',ferry+'?lang=de','https://other.invalid/memory-ferry.html']) {
    assert.equal(visit(url),undefined);
    assert.equal(message(url,'cache-memory-ferry'),undefined);
  }
  assert.equal(message(first,'cache-memory-ferry'),undefined);
  assert.equal(message(ferry,'cache-originals-1'),undefined);
  assert.equal(visit(scope+'collision.php',{method:'POST'}),undefined);
  assert.equal(visit(ferry,{method:'POST'}),undefined);
  assert.equal(visit(ferry,{mode:'cors'}),undefined);
  assert.equal(requests.length,0);
  assert(!stores.has(bookCache));
  await Promise.all([
    message(ferry+'?lang=tr','cache-memory-ferry'),
    verify(visit(ferry+'?lang=en'),ferry),
    verify(visit(first),first),
    verify(visit(ferry+'?lang=tr'),ferry)
  ]);
  assert.deepEqual(requests.map(item=>item.url).sort(),[ferry,first].sort());
  for (const {init} of requests) {
    assert.equal(init.credentials,'omit');
    assert.equal(init.referrerPolicy,'no-referrer');
    assert.equal(init.redirect,'error');
  }
  const books=stores.get(bookCache);
  assert.deepEqual([...books.keys()].sort(),[ferry,first].sort());
  start(); // The worker may be disposed and recreated between two offline visits.
  state.offline=true;
  await verify(visit(ferry+'?lang=tr'),ferry);
  await verify(visit(first+'?lang=en'),first);
  assert.equal(requests.length,2);
  console.log('PASS isolated requests, concurrent readers, direct launch and offline language switching');

  books.set(ferry,html('Stale file'));
  assert.equal((await visit(ferry)).status,503);
  books.delete(ferry);
  state.offline=false;
  state.badResponse=true;
  await visit(ferry);
  assert(!books.has(ferry));
  state.badResponse=false;
  state.full=true;
  await verify(visit(ferry),ferry);
  assert(!books.has(ferry));
  state.full=false;
  await message(ferry,'cache-memory-ferry');
  assert(books.has(ferry));
  console.log('PASS stale and unexpected editions excluded, quota fallback and direct retry');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
