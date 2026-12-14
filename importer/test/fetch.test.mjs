import test from 'node:test';
import assert from 'node:assert/strict';
import dns from 'node:dns/promises';
import https from 'node:https';
import {EventEmitter} from 'node:events';
import {Readable} from 'node:stream';
import {fetchArticle} from '../fetch.mjs';

const link = 'https://writer.example.org/post';
const public4 = '93.184.216.34';
const public6 = '2606:4700:4700::1111';
const article = '<article>Yağmurdan sonra gökyüzü açıldı.</article>';
const fails = value => assert.rejects(fetchArticle(value), {message: 'Article unavailable'});

// Mock both resolver families and the HTTPS transport. No live DNS or sockets.
function internet(t, {v4 = () => [public4], v6 = () => [public6], pages = [{}]} = {}) {
  const calls = [];
  const dns4 = t.mock.method(dns.Resolver.prototype, 'resolve4', v4);
  const dns6 = t.mock.method(dns.Resolver.prototype, 'resolve6', v6);
  t.mock.method(https, 'get', (url, options, onResponse) => {
    const request = new EventEmitter();
    const page = pages[calls.length];
    calls.push({url, options});
    if (!page) throw Error('Unexpected request');
    if (page.error) {
      queueMicrotask(() => request.emit('error', page.error));
    } else {
      const response = Readable.from(page.chunks || [Buffer.from(article)]);
      response.headers = {'content-type': 'text/html; charset=utf-8', ...page.headers};
      response.statusCode = page.status || 200;
      response.complete = page.complete ?? true;
      calls.at(-1).response = response;
      queueMicrotask(() => onResponse(response));
    }
    return request;
  });
  return {calls, dns4, dns6};
}

function pinnedAddress({url, options}) {
  let answer;
  options.lookup(url.hostname, {family: options.family}, (error, address, family) => {
    assert.ifError(error);
    answer = {address, family};
  });
  return answer;
}

test('follows relative and cross-origin redirects with fresh DNS and a single deadline', async t => {
  const {calls, dns4, dns6} = internet(t, {
    v4: host => [host === 'publisher.example.org.' ? '1.1.1.1' : public4],
    pages: [
      {status: 301, headers: {location: '/redirect', 'set-cookie': 'private=1'}},
      {status: 307, headers: {location: '//publisher.example.org/post#heading'}},
      {headers: {'content-type': 'Application/XHTML+XML; charset="utf-8"'}}
    ]
  });
  const final = 'https://publisher.example.org/post';
  assert.deepEqual(await fetchArticle(link + '#share'), {html: article, url: final});
  assert.deepEqual(calls.map(c => c.url.href), [link, 'https://writer.example.org/redirect', final]);
  for (const mock of [dns4, dns6]) {
    assert.deepEqual(mock.mock.calls.map(c => c.arguments[0]),
      ['writer.example.org.', 'writer.example.org.', 'publisher.example.org.']);
  }
  assert.deepEqual(pinnedAddress(calls[0]), {address: public4, family: 4});
  assert.deepEqual(pinnedAddress(calls[2]), {address: '1.1.1.1', family: 4});
  for (const {options, response} of calls) {
    assert.equal(options.agent, false);
    assert.equal(options.rejectUnauthorized, true);
    assert.equal(options.signal, calls[0].options.signal);
    assert.deepEqual(Object.keys(options.headers).sort(), ['Accept', 'Accept-Encoding', 'User-Agent']);
    assert.equal(response.destroyed, true);
  }
});

test('allows IPv6-only publishers, including when no A record exists', async t => {
  const {calls} = internet(t, {
    v4: () => { throw Object.assign(Error(), {code: 'ENODATA'}); }
  });
  assert.equal((await fetchArticle(link)).html, article);
  assert.deepEqual(pinnedAddress(calls[0]), {address: public6, family: 6});
});

test('rejects malformed URLs, credentials, private names, ports and IP literals before DNS', async t => {
  const {calls, dns4, dns6} = internet(t);
  for (const input of [
    null, {}, '', 'file:///a', 'http://writer.example.org/', 'https:writer.example.org',
    'https://user:pass@writer.example.org/', 'https://writer.example.org:8443/',
    'https://127.1/', 'https://0x7f000001/', 'https://[::ffff:127.0.0.1]/',
    'https://localhost/', 'https://host.local/', 'https://metadata.google.internal/',
    'https://example.org\\path', link + '\r\nother', link + 'a'.repeat(2048)
  ]) await fails(input);
  assert.equal(calls.length, 0);
  assert.equal(dns4.mock.callCount() + dns6.mock.callCount(), 0);
});

test('rejects mixed public and special-use records in either family', async t => {
  let bad;
  const {calls} = internet(t, {
    v4: () => bad.includes(':') ? [public4] : [public4, bad],
    v6: () => bad.includes(':') ? [public6, bad] : [public6]
  });
  for (bad of [
    '0.0.0.0', '10.0.0.1', '127.0.0.1', '169.254.169.254', '172.16.1.1', '192.168.1.1',
    '100.64.0.1', '192.0.2.1', '198.18.0.1', '224.1.1.1', '255.255.255.255',
    '::1', '::ffff:127.0.0.1', 'fe80::1', 'fc00::1', '64:ff9b::a00:1', '2002:7f00:1::1',
    '2001:db8::1', '3fff::1', '4000::1'
  ]) await fails(link);
  assert.equal(calls.length, 0);
});

test('an incomplete lookup never falls back to the other family', async t => {
  const {calls} = internet(t, {v6: () => { throw Error('DNS failure on private hostname'); }});
  await fails(link);
  assert.equal(calls.length, 0);
});

test('cancels pending DNS at the deadline', async t => {
  const timeout = new AbortController();
  t.mock.method(AbortSignal, 'timeout', () => timeout.signal);
  let stop;
  const {calls} = internet(t, {v4: () => new Promise((_, reject) => { stop = reject; })});
  t.mock.method(dns.Resolver.prototype, 'cancel', () => stop(Error('Cancelled')));
  const pending = fails(link);
  timeout.abort();
  await pending;
  assert.equal(calls.length, 0);
});

test('rechecks DNS for same-host redirects and refuses a changed private answer', async t => {
  let count = 0;
  const {calls} = internet(t, {
    v4: () => [count++ === 0 ? public4 : '127.0.0.1'],
    pages: [{status: 302, headers: {location: '/second'}}]
  });
  await fails(link);
  assert.equal(calls.length, 1);
  assert.deepEqual(pinnedAddress(calls[0]), {address: public4, family: 4});
  assert.equal(count, 2);
});

test('refuses unsafe redirects and limits redirect chains', async t => {
  const locations = [undefined, 'http://writer.example.org', 'https://127.0.0.1', '//a:b@site.org', '//site.org:444'];
  const {calls} = internet(t, {pages: [...locations, ...Array(5).fill('/post')].map(location =>
    ({status: 308, headers: {location}}))});
  for (let i = 0; i < locations.length; i++) {
    await fails(link);
    assert.equal(calls.length, i + 1);
  }
  await fails(link);
  assert.equal(calls.length, locations.length + 5);
});

test('refuses non-HTML, compressed, oversized, incomplete, unavailable or empty pages', async t => {
  const pages = [
    {headers: {'content-type': 'text/htmlfake'}}, {headers: {'content-type': 'application/pdf'}},
    {headers: {'content-encoding': 'gzip'}}, {headers: {'content-length': '2097153'}},
    {chunks: [Buffer.alloc(2097152), Buffer.from('a')]}, {chunks: []}, {complete: false},
    {status: 206}, {status: 401}, {status: 403}, {status: 429}, {status: 500},
    {error: Error('TLS failure on private hostname')}
  ];
  const {calls} = internet(t, {pages});
  for (let i = 0; i < pages.length; i++) await fails(link);
  assert.equal(calls.length, pages.length);
  assert.ok(calls.every(call => !call.response || call.response.destroyed));
});
