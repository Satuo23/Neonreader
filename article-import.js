'use strict';

const ArticleImport = (() => {
  // Set only after verifying ownership of the separate Render service.
  // Empty means direct, CORS-enabled publisher requests only.
  const endpoint = 'https://neonreader-import.onrender.com/v1/article';
  const shares = typeof module === 'undefined' ? ShareContent : require('./share-content.js');
  const maxBytes = 2 * 1024 * 1024;

  function publicLink(value) {
    if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\s\\]/.test(value) || value.length > 2048) return '';
    let url;
    try { url = new URL(value); } catch { return ''; }
    const host = url.hostname;
    if (url.username || url.password || url.port || !host.includes('.') ||
        !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ||
        /\.(localhost|local|lan|internal|onion|arpa|localdomain)$/i.test(host)) return '';
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/(token|auth|signature|password|secret|session|(?:^|_)key$|^sig$|^code$|^email$)/i.test(key)) {
        return '';
      }
    }
    return shares.identity(url.href);
  }

  function preview(result) {
    if (typeof result?.title !== 'string' || result.title.length > 120 ||
        typeof result.byline !== 'string' || result.byline.length > 200 ||
        typeof result.body !== 'string' || result.body.trim().length < 240) throw Error();
    // Keep author attribution with the text in existing backups and study tools.
    const body = [result.byline.trim(),result.body.trim()].filter(Boolean).join('\n\n');
    if (body.length > 80000) throw Error();
    return {title:result.title.trim(),body};
  }

  function parseHTML(html) {
    // Detached document with no browsing context, so no scripts, frames or
    // image downloads. Never move a publisher's nodes into the live page.
    const doc = document.implementation.createHTMLDocument('');
    doc.documentElement.innerHTML = html;
    return preview(NeonExtract.extract(doc, Readability));
  }

  async function readFile(file) {
    if (!file || !file.size || file.size > maxBytes) throw Error();
    const content = await file.text();
    if (/\.html?$/i.test(file.name)) return parseHTML(content);
    const body = content.trim().replace(/\r\n?/g,'\n');
    if (!/\.txt$/i.test(file.name) || !body || body.length > 80000 || body.includes('\0')) throw Error();
    return {title:'',body};
  }

  async function readResponse(response, type) {
    const mime = response.headers.get('content-type') || '';
    if (response.status !== 200 || !type.test(mime) ||
        Number(response.headers.get('content-length')) > maxBytes) throw Error();
    const charset = mime.match(/;\s*charset\s*=\s*["']?([^"';\s]+)/i)?.[1] || 'utf-8';
    const decoder = new TextDecoder(charset);
    const reader = response.body.getReader();
    let size = 0, source = '';
    try {
      while (true) {
        const {done,value} = await reader.read();
        if (done) return source + decoder.decode();
        size += value.byteLength;
        if (size > maxBytes) throw Error();
        source += decoder.decode(value,{stream:true});
      }
    } finally { await reader.cancel(); }
  }

  class ImportError extends Error {
    constructor(code, status) {
      super(code);
      this.code = code;
      this.status = status;
    }
  }

  async function load(value, signal) {
    const url = publicLink(value);
    if (!url) throw new ImportError('invalid');
    const options = {mode:'cors', credentials:'omit', referrerPolicy:'no-referrer',
      redirect:'error', cache:'no-store', signal};
    let response;
    try {
      response = endpoint ? await fetch(endpoint, {...options, method:'POST',
        headers:{'Content-Type':'application/json'}, body:JSON.stringify({url})}) :
        await fetch(url,options);
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ImportError('connection');
    }
    if (response.status !== 200) {
      // Error responses can have empty bodies. Never surface remote error text.
      response.body?.cancel().catch(() => {});
      const status = response.status;
      const code = status === 429 ? (endpoint ? 'busy' : 'publisherBusy') :
        status >= 500 ? 'temporary' : endpoint && status !== 422 ? 'service' : 'unavailable';
      const error = new ImportError(code,status);
      if (code === 'busy') {
        const seconds = Number(response.headers.get('Retry-After'));
        if (Number.isInteger(seconds) && seconds >= 1 && seconds <= 60) error.retryAfter = seconds;
      }
      throw error;
    }
    try {
      if (endpoint) {
        const data = await readResponse(response,/^application\/json\s*(;|$)/i);
        return preview(JSON.parse(data));
      }
      const html = await readResponse(response,/^(text\/html|application\/xhtml\+xml)\s*(;|$)/i);
      return parseHTML(html);
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ImportError(endpoint ? 'response' : 'unavailable');
    }
  }

  return {load, publicLink, readFile, usesService:!!endpoint};
})();
if (typeof module === 'object' && module.exports) module.exports = ArticleImport;
