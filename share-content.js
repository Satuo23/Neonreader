'use strict';

const ShareContent = (() => {
  const {articleURL} = typeof module === 'undefined' ? NeonAccount : require('./account-api.js');
  const clean = value => typeof value === 'string' ? value.trim().replace(/\r\n?/g,'\n') : '';
  const link = value => /^https?:\/\/[^\s\\]+$/i.test(value) ? articleURL(value) : '';

  // Android often appends the link to EXTRA_TEXT. Ignore surrounding punctuation,
  // but keep balanced parentheses in paths such as Wikipedia article titles.
  function unquote(raw) {
    if (raw.length > 2060) return raw;
    let value = raw.replace(/[.,;:!?…'’”»。]+$/u,'');
    for (const [open,close] of [['(',')'],['[',']'],['{','}']]) {
      let extra = value.split(close).length - value.split(open).length;
      while (extra-- > 0 && value.endsWith(close)) value = value.slice(0,-1);
    }
    return value;
  }

  function prepare(payload) {
    const subject = clean(payload?.title).replace(/\s+/g,' ');
    const explicit = clean(payload?.url);
    let body = clean(payload?.text);
    // Some senders supply the page address in the title and a selection in text.
    const addressTitle = /^https?:\/\/\S+$/i.test(subject);
    const subjectURL = link(subject);
    const explicitURL = link(explicit);
    let url = explicitURL || subjectURL;
    let warning = (!!explicit && !explicitURL) || (addressTitle && !subjectURL);
    for (const match of body.matchAll(/(?:^|[\s(<[{"'«‘“])(https?:\/\/[^\s<>"“”«»]*)/giu)) {
      // Punctuation can be part of a bare address, especially in signed queries.
      const candidate = link(match[1] === body ? body : unquote(match[1]));
      if (!candidate) {
        warning = true;
        continue;
      }
      if (url && candidate !== url) continue;
      url = candidate;
      // Remove a standalone link from either edge. Keep links in the middle
      // of an excerpt in place so the reader can still follow the sentence.
      const before = body.slice(0, match.index).trim();
      const after = body.slice(match.index + match[0].length).replace(/^[>"”».,;:!?…]+/u,'').trim();
      if (!before || !after) body = before || after;
      if (body === subject && body.length <= 120) body = '';
      break;
    }
    const heading = addressTitle ? '' : subject;
    const name = heading || body.split('\n',1)[0] || (url ? new URL(url).hostname : '');
    const title = name.slice(0,120).replace(/[\uD800-\uDBFF]$/,'').trim();
    return {title,body,url,...(warning ? {warning:true} : {})};
  }

  function identity(url) {
    const value = link(clean(url));
    if (!value) return '';
    const u = new URL(value);
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_.*|fbclid|gclid)$/i.test(key) ||
          (/(^|\.)substack\.com$/.test(u.hostname) && /^(r|triedRedirect|showWelcomeOnShare)$/i.test(key))) {
        u.searchParams.delete(key);
      }
    }
    return u.href;
  }

  function duplicate(items, draft) {
    const url = identity(draft.url);
    const body = clean(draft.body).normalize();
    if (url) return items.find(item => identity(item.url) === url && (!body || clean(item.body).normalize() === body));
    if (body) return items.find(item => clean(item.body).normalize() === body);
  }
  return {prepare,duplicate,identity};
})();
if (typeof module !== 'undefined') module.exports = ShareContent;
