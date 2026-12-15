import { createServer } from 'node:http';
import { Worker } from 'node:worker_threads';
import { fetchArticle } from './fetch.mjs';

export function parsePage(page) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parse.mjs', import.meta.url), {
      workerData: page, resourceLimits: { maxOldGenerationSizeMb: 104, maxYoungGenerationSizeMb: 16 }
    });
    // Cold JSDOM startup counts against the free instance's CPU budget.
    const deadline = setTimeout(() => {
      console.warn('import: parser deadline');
      worker.terminate();
    }, 30000);
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', () => {
      clearTimeout(deadline);
      reject(new Error('Parser stopped')); // No effect after a successful message.
    });
  });
}

async function readLink(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) return null;
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (typeof data?.url !== 'string' || data.url.length > 2048 || Object.keys(data).length !== 1) return null;
    return data.url;
  } catch { return null; }
}

// No account, tokens, storage or URL logging. CORS limits browser access only.
// A service-wide ceiling also bounds work from clients that forge Origin.
const readerOrigins = ['https://neonreader.onrender.com', 'https://neon.23transfer.com'];

export function articleServer({origin = readerOrigins, load = fetchArticle, parse = parsePage,
  queueTimeout = 12000} = {}) {
  const allowed = new Set(Array.isArray(origin) ? origin : [origin]);
  let active = 0;
  const recent = [];
  const waiting = [];
  // Smooth a brief burst on a small instance without increasing worker count.
  // Reserve one rate-limit slot per waiter. Never fetch an abandoned job.
  function acquire(res) {
    const now = Date.now();
    while (recent[0] <= now - 60000) recent.shift();
    if (recent.length + waiting.length >= 20) {
      res.setHeader('Retry-After',Math.max(1,Math.ceil((recent[0]+60000-now)/1000)));
      return false;
    }
    if (active < 2) {
      active++;
      recent.push(now);
      return true;
    }
    if (waiting.length >= 4) return false;
    return new Promise(resolve => {
      const abandon = () => {
        const index = waiting.indexOf(start);
        if (index !== -1) waiting.splice(index,1);
        clearTimeout(timer);
        res.off('close',abandon);
        resolve(false);
      };
      const start = () => {
        clearTimeout(timer);
        res.off('close',abandon);
        recent.push(Date.now());
        active++;
        resolve(true);
      };
      const timer = setTimeout(abandon,queueTimeout);
      res.once('close',abandon);
      waiting.push(start);
    });
  }
  return createServer({requestTimeout:10000, headersTimeout:8000, maxHeaderSize:8192}, async (req, res) => {
    const reply = (status, value) => {
      if (res.destroyed) return;
      if (status === 429 && !res.hasHeader('Retry-After')) res.setHeader('Retry-After',10);
      res.writeHead(status);
      res.end(value ? JSON.stringify(value) : undefined);
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Vary', 'Origin');
    if (req.url === '/health' && req.method === 'GET') return reply(200, {ok:true});
    if (req.url !== '/v1/article') return reply(404);
    if (!req.headers.origin || !allowed.has(req.headers.origin)) return reply(403);
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
    res.setHeader('Access-Control-Expose-Headers','Retry-After');
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'POST');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      return reply(204);
    }
    if (req.method !== 'POST') return reply(405);
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '') ||
        req.headers['content-encoding']) return reply(415);
    if (Number(req.headers['content-length']) > 4096) return reply(413);
    try {
      const url = await readLink(req);
      if (!url) return reply(400);
      if (res.destroyed) return;
      if (!await acquire(res)) return reply(429);
      try {
        if (res.destroyed) return;
        let page;
        try { page = await load(url); } catch {
          console.warn('import: source unavailable');
          return reply(422);
        }
        if (res.destroyed) return;
        const article = await parse(page);
        if (!article) console.warn('import: no readable public text');
        return article ? reply(200, article) : reply(422);
      } finally {
        active--;
        waiting.shift()?.();
      }
    } catch { return reply(422); }
  });
}

if (import.meta.main) {
  articleServer().listen(Number(process.env.PORT || 10000), '0.0.0.0');
}
