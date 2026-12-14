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
export function articleServer({origin = 'https://neonreader.onrender.com', load = fetchArticle, parse = parsePage} = {}) {
  let active = 0;
  const recent = [];
  return createServer({requestTimeout:10000, headersTimeout:8000, maxHeaderSize:8192}, async (req, res) => {
    const reply = (status, value) => {
      res.writeHead(status);
      res.end(value ? JSON.stringify(value) : undefined);
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Vary', 'Origin');
    if (req.url === '/health' && req.method === 'GET') return reply(200, {ok:true});
    if (req.url !== '/v1/article') return reply(404);
    if (req.headers.origin !== origin) return reply(403);
    res.setHeader('Access-Control-Allow-Origin', origin);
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
      const now = Date.now();
      while (recent[0] <= now - 60000) recent.shift();
      if (active >= 2 || recent.length >= 20) return reply(429);
      active++;
      recent.push(now);
      try {
        let page;
        try { page = await load(url); } catch {
          console.warn('import: source unavailable');
          return reply(422);
        }
        if (res.destroyed) return;
        const article = await parse(page);
        if (!article) console.warn('import: no readable public text');
        return article ? reply(200, article) : reply(422);
      } finally { active--; }
    } catch { return reply(422); }
  });
}

if (import.meta.main) {
  articleServer().listen(Number(process.env.PORT || 10000), '0.0.0.0');
}
