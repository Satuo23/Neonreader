'use strict';

// The caller supplies a disposable, inert HTML document. Readability modifies it.
(() => {
  const clean = value => (value || '').replace(/\s+/g,' ').trim();
  const blockedTitle = /^(?:just a moment|access denied|attention required|security check|verify (?:that )?you are human|sign in|log in|giriş yap|erişim engellendi)\b/i;
  function accessNotice(text) {
    return /(?:subscribe|sign in|log in|upgrade|register)(?: now)? to (?:continue|keep reading|read (?:the (?:rest|full)|this (?:post|article))|unlock)/i.test(text)
      || /(?:this (?:post|article)|remaining content) is (?:only )?(?:for|available to) (?:(?:paid|paying) )?(?:subscribers|members)/i.test(text)
      || /(?:devamını okumak|okumaya devam etmek) için (?:giriş yap|abone ol|üye ol)|sadece (?:ücretli )?abonelere özel/.test(text.toLocaleLowerCase('tr'));
  }

  // Test before Readability has a chance to drop an access notice from a preview.
  function restricted(doc) {
    if (blockedTitle.test(clean(doc.title)) || doc.querySelector(
      '[itemprop="isAccessibleForFree" i][content="false" i], #paywall, .paywall, .paywall-cta, .paywall-jump, .paywall-wrapper, [data-testid="paywall"]'
    )) return true;
    for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
      if (/"isAccessibleForFree"\s*:\s*"?false/i.test(script.textContent)) return true;
    }
    for (const el of doc.body.querySelectorAll('script:not([type="application/ld+json"]), style, noscript, template, svg, iframe, object')) el.remove();
    return accessNotice(clean(doc.body.textContent));
  }

  // Keep text node boundaries inside words intact. Only block boundaries introduce
  // blank lines. No publisher nodes or HTML strings pass back to the reader.
  function plainText(root) {
    const paragraphs = [];
    let line = '';
    function flush() {
      const value = clean(line);
      if (value) paragraphs.push(value);
      line = '';
    }
    function visit(node, marker = '') {
      if (node.nodeType === 3) { line += node.data; return; }
      if (node.nodeType !== 1) return;
      const tag = node.tagName;
      const block = /^(?:P|DIV|SECTION|ARTICLE|H[1-6]|BLOCKQUOTE|PRE|BR|UL|OL|LI|DT|DD|FIGCAPTION|TR)$/.test(tag);
      if (block) flush();
      const firstLine = paragraphs.length;
      let index = node.start || 1;
      for (const child of node.childNodes) {
        if (child.tagName === 'LI') {
          visit(child, tag === 'OL' ? (index++) + '. ' : '• ');
        } else {
          visit(child);
        }
      }
      if (tag === 'TD' || tag === 'TH') line += ' ';
      if (block) flush();
      if (marker && paragraphs.length > firstLine) paragraphs[firstLine] = marker + paragraphs[firstLine];
    }
    visit(root);
    flush();
    return paragraphs.join('\n\n');
  }

  function extract(doc, Readability) {
    if (!doc?.body || doc === globalThis.document || doc.getElementsByTagName('*').length > 18000) return null;
    try {
      if (restricted(doc)) return null;
      const headline = clean(doc.querySelector('h1')?.textContent);
      const author = clean(doc.querySelector('[rel="author"], .byline-names')?.textContent);
      for (const el of doc.querySelectorAll(
        'nav, footer, form, button, dialog, [role="navigation"], [role="dialog"], .post-footer, .post-meta, .post-header, .comments, .subscription-widget-wrap, .subscription-widget-wrap-editor, .share-dialog'
      )) el.remove();
      if (!doc.title && headline) doc.title = headline;
      const result = new Readability(doc, {serializer:plainText, charThreshold:240}).parse();
      if (!result) return null;
      const title = clean(result.title || headline).slice(0,120);
      const byline = clean(result.byline || author).slice(0,200);
      const body = result.content;
      if (blockedTitle.test(title) || body.length < 240 || body.length > 80000 ||
          accessNotice(clean(body)) || (body.match(/\p{L}+/gu) || []).length < 30) return null;
      return {title, byline, body};
    } catch {
      return null;
    }
  }

  if (typeof module === 'object' && module.exports) module.exports = {extract};
  else window.NeonExtract = {extract};
})();
