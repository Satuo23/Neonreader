'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const importer = createRequire(require.resolve('../importer/package.json'));
const {JSDOM} = importer('jsdom');
const {Readability} = importer('@mozilla/readability');
const {extract} = require('../article-extract.js');

const first = 'Brief passages are sometimes harder to understand than longer ones. A reader uses context to figure out unfamiliar words, and context takes space.';
const last = 'We gave two groups the same story in different lengths. The readers of the longer version did better when asked to use the new words a week later.';
const prose = `<p>${first}</p><h2>How we tested it</h2><p>${last}</p>`;
function read(html, parse = extract) {
  const {window} = new JSDOM(html,{url:'https://example.org/p/sample'});
  try { return parse(window.document,Readability); }
  finally { window.close(); }
}

test('public newsletter preserves title, author, paragraphs, headings and list items as plain text', () => {
  const result = read(`<title>A newsletter</title><meta property="og:title" content="Reading &amp; memory">
    <nav>Back to newsletter</nav><article>
      <div class="post-header"><h1>Reading &amp; memory</h1><a rel="author">Ada Writer</a></div>
      <div class="available-content"><div class="body markup">
        ${prose}
        <ol><li>Read a <strong>new</strong> story.</li><li>Recall the <a href="/vocabulary">words</a>.</li></ol>
        <ul><li><p>Try again tomorrow.</p></li></ul>
        <div class="subscription-widget-wrap-editor"><p>Subscribe for free to receive new posts.</p></div>
      </div></div><div class="post-footer">Share this post</div>
    </article><div class="comments">${prose}</div>`);
  assert.deepEqual(result, {
    title:'Reading & memory', byline:'Ada Writer',
    body:[first,'How we tested it',last,'1. Read a new story.','2. Recall the words.','• Try again tomorrow.'].join('\n\n')
  });
});

test('browser export preserves Turkish characters and avoids scripts, styles and hidden markup', () => {
  const context = {window:{}};
  vm.runInNewContext(readFileSync(require.resolve('../article-extract.js'),'utf8'),context);
  const result = read(`<html lang="tr"><head><meta name="author" content="Işıl Güneş"></head>
    <body><article><h1>İzmir’de öğleden sonra</h1>
    <p>Gün ışığı, öğle vakti ağaçların yaprakları arasından geçerken duvarın üzerinde parlıyordu. İki küçük çocuk, düşen gölgeleri saymaya çalışıyordu.</p>
    <script>throw new Error('unsafe')</script><style>body { color: red }</style>
    <p hidden>secret</p><img src="/tracker" onerror="unsafe()">
    <p>Bu gölgelerin hepsi, akşam rüzgârı ile birlikte ağır ağır uzaklaşırken eski sokağın başında bekleyen bir grup insan yeniden yürümeye başladı.</p>
    </article></body></html>`,context.window.NeonExtract.extract);
  assert.equal(result.title,'İzmir’de öğleden sonra');
  assert.equal(result.byline,'Işıl Güneş');
  assert.match(result.body,/İki küçük çocuk/);
  assert.doesNotMatch(result.body,/unsafe|secret|tracker|color: red|<img/);
});

test('rejects long teasers with access notices, including notices outside the main article', () => {
  for (const notice of [
    '<div class="paywall-cta">Join to continue</div>',
    '<p>This post is for paid subscribers</p>',
    '<footer>Subscribe to keep reading</footer>',
    '<button>Devamını okumak için abone ol</button>',
    '<meta itemprop="isAccessibleForFree" content="False">',
    '<script type="application/ld+json">{"@graph":[{"isAccessibleForFree":false}]}</script>'
  ]) assert.equal(read(`<article>${prose}</article>${notice}`), null, notice);
});

test('rejects anti-bot pages, empty or short HTML and overly long articles without truncation', () => {
  assert.equal(read(`<title>Just a moment...</title>${prose}`),null);
  assert.equal(read('<div id="app"></div>'),null);
  assert.equal(read('<article><p>Teaser.</p></article>'),null);
  assert.equal(read(`<article><p>${'long text '.repeat(8001)}</p></article>`),null);
  assert.equal(read(`<article><p>${'word '.repeat(15000)}</p></article>`).body.length,74999);
});
