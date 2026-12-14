import dns from 'node:dns/promises';
import https from 'node:https';
import {isIP} from 'node:net';
import ipaddr from 'ipaddr.js';

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 4;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const GLOBAL_V6 = ipaddr.parseCIDR('2000::/3');

function articleURL(value, base) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048 ||
      /[\x00-\x1f\x7f\\]/.test(value) || (!base && !/^https:\/\//i.test(value))) throw Error();
  const url = new URL(value, base);
  const host = url.hostname;
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      url.href.length > 2048 || host.length > 253 || !host.includes('.') || isIP(host) ||
      host.split('.').some(label => !/^(?!-)[a-z0-9-]{1,63}(?<!-)$/.test(label)) ||
      /\.(localhost|localdomain|local|lan|internal|arpa|onion|test|example|invalid)$/.test(host)) {
    throw Error();
  }
  url.hash = '';
  return url;
}

function isPublic(address) {
  const ip = ipaddr.parse(address);
  // Also exclude IPv6 prefixes outside global unicast, including translation
  // and transition addresses that could route to a private IPv4 endpoint.
  return ip.range() === 'unicast' && (ip.kind() === 'ipv4' || ip.match(GLOBAL_V6));
}

async function resolvePublic(host, signal) {
  signal.throwIfAborted();
  const resolver = new dns.Resolver({timeout: 2500, tries: 2});
  const cancel = () => resolver.cancel();
  signal.addEventListener('abort', cancel, {once: true});
  const answers = async family => {
    try {
      return await resolver[family](host + '.');
    } catch (error) {
      if (error.code === 'ENODATA') return [];
      throw error;
    }
  };
  try {
    const [v4, v6] = await Promise.all([answers('resolve4'), answers('resolve6')]);
    const addresses = [...v4, ...v6];
    if (!addresses.length || !addresses.every(isPublic)) throw Error();
    return addresses[0];
  } finally {
    signal.removeEventListener('abort', cancel);
    resolver.cancel();
  }
}

function request(url, address, signal) {
  // Keep the original hostname for TLS certificate checks and Host. Never
  // resolve it again on connect or reuse another request's pooled socket.
  const family = isIP(address);
  return new Promise((resolve, reject) => {
    https.get(url, {
      agent: false, signal, family, rejectUnauthorized: true,
      lookup: (_host, _options, done) => done(null, address, family),
      headers: {
        Accept: 'text/html, application/xhtml+xml',
        'Accept-Encoding': 'identity',
        'User-Agent': 'NeonReader/1.0 (public article import)'
      }
    }, resolve).once('error', reject);
  });
}

async function readHTML(response) {
  const headers = response.headers;
  const type = headers['content-type'] || '';
  if (response.statusCode !== 200 || !/^(text\/html|application\/xhtml\+xml)\s*(;|$)/i.test(type) ||
      (headers['content-encoding'] || 'identity').toLowerCase() !== 'identity' ||
      Number(headers['content-length']) > MAX_BYTES) throw Error();

  const chunks = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > MAX_BYTES) throw Error();
    chunks.push(chunk);
  }
  if (!size || !response.complete) throw Error();
  const charset = type.match(/;\s*charset\s*=\s*["']?([^"';\s]+)/i)?.[1] || 'utf-8';
  return new TextDecoder(charset).decode(Buffer.concat(chunks, size));
}

export async function fetchArticle(value) {
  try {
    let url = articleURL(value);
    const signal = AbortSignal.timeout(12_000);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const address = await resolvePublic(url.hostname, signal);
      signal.throwIfAborted();
      const response = await request(url, address, signal);
      try {
        if (!REDIRECTS.has(response.statusCode)) {
          return {html: await readHTML(response), url: url.href};
        }
        url = articleURL(response.headers.location, url);
      } finally {
        response.destroy();
      }
    }
  } catch {
    // DNS, TLS and HTTP failures may contain private URLs or network details.
  }
  throw Error('Article unavailable');
}
