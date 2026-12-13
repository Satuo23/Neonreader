'use strict';

// The same codec runs on the static site, in the extension and in Node tests.
const LearningBackup = (() => {
  const format = 'neon-reader-learning-backup';
  const maxBytes = 32 * 1024 * 1024;
  const keys = {
    cards: 'neon-reader-cards-v1', readings: 'neon-reader-history-v1',
    reviews: 'neon-reader-reviews-v1', library: 'neon-reader-library',
    language: 'neon-reader-language', theme: 'neon-reader-theme',
    typography: 'neon-reader-typography-v1', reminders: 'nr-notify'
  };
  const collections = ['cards', 'readings', 'reviews', 'library'];
  const preferences = ['language', 'theme', 'typography', 'reminders'];
  const parts = [...collections, ...preferences];
  const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const oneOf = (...values) => v => values.includes(v);
  const str = (max, nonempty = false) => v => typeof v === 'string' && v.length <= max && (!nonempty || !!v.trim());
  const int = (min, max) => v => Number.isSafeInteger(v) && v >= min && v <= max;
  const num = v => Number.isFinite(v) && v > 0;
  const time = int(0, 8639999999999999);
  const bool = v => typeof v === 'boolean';
  const id = v => typeof v === 'string' && /^[a-f0-9-]{36}$/.test(v);
  const uuid = v => typeof v === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(v);
  const lang = oneOf('en', 'tr');
  const rating = oneOf('again', 'hard', 'good');
  const fail = () => { throw new Error('Invalid Neon Reader backup'); };
  function record(value, required, optional = {}) {
    if (!isObject(value)) fail();
    const result = {};
    for (const [name, check] of Object.entries({...required, ...optional})) {
      if (!Object.hasOwn(value, name)) {
        if (Object.hasOwn(required, name)) fail();
        continue;
      }
      result[name] = check(value[name]);
    }
    return result;
  }
  function checked(checks) {
    return Object.fromEntries(Object.entries(checks).map(([name, check]) => [name, value => {
      if (!check(value)) fail();
      return value;
    }]));
  }
  const card = v => {
    const item = record(v, checked({id, term:str(160, true), answer:str(1500, true),
      due:time, updated:time, level:int(0, 6)}),
      checked({language:lang, created:time, context:str(maxBytes), source:str(maxBytes), sourceURL:articleURL,
        rating, articleId:uuid, kind:oneOf('concept'), depth:int(1,5), studyType:oneOf('insight'),
        links:ids => Array.isArray(ids) && ids.length <= 12 && ids.every(uuid)
          && new Set(ids).size === ids.length && !ids.includes(v.id)}));
    if (item.kind === 'concept') {
      if (!item.depth || !item.language) fail();
    } else if (item.depth || item.links || item.studyType) fail();
    return item;
  };
  const skill = v => record(v, checked({skill:oneOf('V','I','M','D'), correct:bool}));
  const reading = v => record(v, checked({wpm:int(0, Number.MAX_SAFE_INTEGER)}), {
    ...checked({id, articleId:uuid, language:lang, mode:oneOf('classic','flow','pulse'), words:int(1, Number.MAX_SAFE_INTEGER),
      seconds:num, target:int(80,600), practice:bool, domain:str(512), title:str(512),
      level:int(1,5), score:int(0,2), correct:bool, at:time, baseline:bool, xp:oneOf(0,10,30,50)}),
    skills: value => {
      if (!Array.isArray(value) || value.length !== 2) fail();
      return value.map(skill);
    }
  });
  const review = v => record(v, checked({at:time, id, rating, language:lang}),
    checked({eventId:id, kind:oneOf('concept'), elapsedMs:time}));
  const articleURL = v => {
    if (!str(2048,true)(v)) return false;
    try {
      const u = new URL(v);
      return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password;
    } catch { return false; }
  };
  const passage = v => {
    const item = record(v, checked({id, title:str(120,true), body:str(80000), language:lang}), {
      ...checked({url:articleURL, updated:time, favorite:bool, position:int(0,80000), finished:bool}),
      highlights:list(h => record(h, checked({id:uuid, start:int(0,79999), end:int(1,80000)}), checked({note:str(500)})))
    });
    if (!item.body.trim() && !item.url) fail();
    if (item.position > item.body.length) fail();
    const seen = new Set();
    for (const h of item.highlights || []) {
      if (h.start >= h.end || h.end > item.body.length || seen.has(h.id)) fail();
      seen.add(h.id);
    }
    return item;
  };
  const list = check => v => {
    if (!Array.isArray(v)) fail();
    return v.map(check);
  };
  const validators = {
    cards:list(card), readings:list(reading), reviews:list(review), library:list(passage),
    ...checked({language:lang, theme:oneOf('purple','arctic','matrix','black','paper'), reminders:bool}),
    typography:v => record(v, checked({size:int(0,2), spacing:int(0,2)}))
  };
  const optionalPref = name => v => v === null ? null : validators[name](v);
  const prefFields = Object.fromEntries(preferences.map(name => [name, optionalPref(name)]));
  function parse(source) {
    if (typeof source !== 'string' || source.length > maxBytes) fail();
    const raw = JSON.parse(source);
    if (raw?.format === keys.cards) return {kind:'deck', data:record(raw, {cards:validators.cards})};
    if (raw?.format !== format || raw.version !== 1 || !time(raw.exportedAt)) fail();
    return {kind:'full', data:{
      ...record(raw, Object.fromEntries(collections.map(name => [name, validators[name]]))),
      preferences:record(raw.preferences, prefFields)
    }};
  }
  function snapshot(storage, names = parts) {
    return Object.fromEntries(names.map(name => [name, storage.getItem(keys[name])]));
  }
  function decode(raw, name) {
    if (raw === null) return collections.includes(name) ? [] : null;
    return validators[name](name === 'language' ? raw : JSON.parse(raw));
  }
  const encode = (name, value) => name === 'language' ? value : JSON.stringify(value);
  function exportData(storage, kind = 'full') {
    const raw = snapshot(storage, kind === 'deck' ? ['cards'] : parts);
    const data = Object.fromEntries(Object.entries(raw).map(([name, value]) => [name, decode(value, name)]));
    if (kind === 'deck') return JSON.stringify({format:keys.cards, cards:data.cards});
    const prefs = Object.fromEntries(preferences.map(name => [name, data[name]]));
    return JSON.stringify({format, version:1, exportedAt:Date.now(),
      ...Object.fromEntries(collections.map(name => [name, data[name]])), preferences:prefs});
  }

  function merge(name, local, incoming) {
    const result = [...local];
    const counts = {added:0, updated:0, skipped:0};
    const event = name === 'readings' || name === 'reviews';
    const identity = item => event && name === 'reviews' ? item.eventId : item.id;
    const indexes = new Map();
    const legacy = new Map();
    result.forEach((item, index) => {
      const key = identity(item);
      if (key !== undefined) indexes.set(key, index);
      else {
        const signature = JSON.stringify(item);
        legacy.set(signature, (legacy.get(signature) || 0) + 1);
      }
    });
    for (const item of incoming) {
      const key = identity(item);
      if (key === undefined) {
        // Older sessions did not have IDs. Preserve the maximum number of
        // identical occurrences in either copy, including untimed runs.
        const signature = JSON.stringify(item);
        const remaining = legacy.get(signature) || 0;
        if (remaining) {
          legacy.set(signature, remaining - 1);
          counts.skipped++;
          continue;
        }
      } else if (indexes.has(key)) {
        const index = indexes.get(key);
        if ((name === 'cards' || name === 'library') && item.updated > (result[index].updated ?? -1)) {
          result[index] = item;
          counts.updated++;
        } else counts.skipped++;
        continue;
      } else indexes.set(key, result.length);
      result.push(item);
      counts.added++;
    }
    if (event && counts.added) result.sort((a,b) => (a.at ?? -1) - (b.at ?? -1));
    return {result, counts};
  }

  function preview(storage, backup, includePreferences = true) {
    const full = backup.kind === 'full';
    const names = full ? collections : ['cards'];
    const expected = snapshot(storage, full && includePreferences ? parts : names);
    const writes = {};
    const summary = {};
    for (const name of names) {
      const {result, counts} = merge(name, decode(expected[name], name), backup.data[name]);
      summary[name] = counts;
      if (counts.added || counts.updated) writes[name] = JSON.stringify(result);
    }
    const changes = {};
    if (full && includePreferences) {
      for (const name of preferences) {
        const value = backup.data.preferences[name];
        if (value === null) continue;
        const before = decode(expected[name], name);
        if (JSON.stringify(before) === JSON.stringify(value)) continue;
        changes[name] = {before, after:value};
        writes[name] = encode(name, value);
      }
    }
    return {expected, writes, summary, changes};
  }

  function restore(storage, plan) {
    for (const [name, value] of Object.entries(plan.expected)) {
      if (storage.getItem(keys[name]) !== value) return false;
    }
    const written = [];
    try {
      for (const [name, value] of Object.entries(plan.writes)) {
        storage.setItem(keys[name], value);
        written.push(name);
      }
    } catch (error) {
      let rolledBack = true;
      for (const name of written.reverse()) {
        try {
          if (plan.expected[name] === null) storage.removeItem(keys[name]);
          else storage.setItem(keys[name], plan.expected[name]);
        } catch { rolledBack = false; }
      }
      if (!rolledBack) throw Object.assign(new Error('Backup rollback incomplete'), {code:'rollback'});
      throw error;
    }
    return true;
  }
  return {keys, maxBytes, parse, exportData, preview, restore};
})();

if (typeof module !== 'undefined') module.exports = LearningBackup;
