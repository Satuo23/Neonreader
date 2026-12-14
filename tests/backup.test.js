'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const Backup = require('../cards/backup');

class Storage {
  data = new Map();
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, value); }
  removeItem(key) { this.data.delete(key); }
}
const put = (s, k, v) => s.setItem(Backup.keys[k], k === 'language' ? v : JSON.stringify(v));
const get = (s, k) => JSON.parse(s.getItem(Backup.keys[k]));
function fixture() {
  const s = new Storage();
  const card = {id:randomUUID(), term:'İpucu', answer:'clue', language:'tr', created:2,
    updated:3, due:8000, level:2, rating:'hard', context:'İlk ipucu kapıdaydı.', source:'Kütüphane'};
  put(s, 'cards', [card]);
  put(s, 'readings', [
    {domain:'Business', wpm:140, correct:false},
    {id:randomUUID(), language:'tr', title:'Orman', domain:'Doğa', mode:'flow', words:100,
      seconds:24, target:250, wpm:250, level:2, score:1, correct:false, xp:30, baseline:true, at:10,
      skills:[{skill:'I',correct:true},{skill:'V',correct:false}]},
    {id:randomUUID(), language:'en', title:'Private passage', mode:'classic', wpm:300, words:10, seconds:2, practice:true, xp:0, baseline:false, at:11}
  ]);
  put(s, 'reviews', [{id:card.id,eventId:randomUUID(),language:'tr',at:3,rating:'hard'}]);
  put(s, 'library', [{id:randomUUID(),title:'Kendi metnim', body:'Bugün hava güzel.',language:'tr'}]);
  put(s, 'language', 'tr');
  put(s, 'theme', 'paper');
  put(s, 'typography', {size:2, spacing:0});
  put(s, 'reminders', false);
  s.setItem('nr-reminded', '"Sat Dec 12 2026"');
  return s;
}
const load = (s, kind) => Backup.parse(Backup.exportData(s, kind));

test('portable round trip retains bilingual data and derived-stat inputs but not device state', () => {
  const source = fixture();
  const dest = new Storage();
  const backup = load(source);
  const plan = Backup.preview(dest, backup);
  assert.equal(plan.summary.readings.added, 3);
  assert.equal(plan.changes.reminders.after, false);
  assert.equal(dest.data.size, 0);
  assert.equal(Backup.restore(dest, plan), true);
  assert.deepEqual(load(dest), backup);
  assert.equal(dest.getItem('nr-reminded'), null);
  assert.deepEqual(Backup.preview(dest, backup).writes, {});
});

test('validates every section and rejects unsupported formats before restore', () => {
  const source = JSON.parse(Backup.exportData(fixture()));
  for (const mutate of [
    d => d.version++, d => delete d.library, d => d.cards[0].due = 'soon',
    d => d.cards[0].level = 7, d => d.readings[1].language = 'de',
    d => d.readings[1].skills[0].skill = 'not a skill', d => d.readings[1].score = 3,
    d => d.reviews[0].rating = 'easy', d => d.library[0].body = [],
    d => d.preferences.typography.size = 10, d => d.preferences.reminders = 'false'
  ]) {
    const invalid = structuredClone(source);
    mutate(invalid);
    assert.throws(() => Backup.parse(JSON.stringify(invalid)));
  }
  assert.throws(() => Backup.parse('{'));
  assert.throws(() => Backup.parse(' '.repeat(Backup.maxBytes + 1)));
  assert.throws(() => Backup.parse('{"format":"other"}'));
});

test('legacy deck is previewed, newest matching card wins, and unrelated data stays put', () => {
  const source = fixture();
  const dest = fixture();
  const [card] = get(source, 'cards');
  const readings = get(dest, 'readings');
  put(dest, 'cards', [{...card, updated:2, term:'Old term'}]);
  const plan = Backup.preview(dest, load(source, 'deck'));
  assert.deepEqual(plan.summary, {cards:{added:0,updated:1,skipped:0}});
  assert.equal(get(dest, 'cards')[0].term, 'Old term');
  assert.equal(Backup.restore(dest, plan), true);
  assert.deepEqual(get(dest, 'cards'), [card]);
  assert.deepEqual(get(dest, 'readings'), readings);
  put(dest, 'cards', [{...card, updated:4}]);
  assert.equal(Backup.preview(dest, load(source, 'deck')).summary.cards.skipped, 1);
});

test('legacy occurrences and stable events merge idempotently in chronological order', () => {
  const source = fixture();
  const dest = new Storage();
  const [old, reading, practice] = get(source, 'readings');
  put(source, 'readings', [old, old, reading, reading, practice]);
  const [review] = get(source, 'reviews');
  const legacyReview = {...review};
  delete legacyReview.eventId;
  put(source, 'reviews', [review, review, legacyReview]);
  put(dest, 'readings', [old, {...practice, id:randomUUID(), at:12}]);
  const backup = load(source);
  const plan = Backup.preview(dest, backup);
  assert.deepEqual(plan.summary.readings, {added:3,updated:0,skipped:2});
  assert.equal(Backup.restore(dest, plan), true);
  assert.deepEqual(get(dest, 'readings').map(r => r.at), [undefined,undefined,10,11,12]);
  assert.deepEqual(get(dest, 'reviews'), [review,legacyReview]);
  assert.deepEqual(Backup.preview(dest, backup).writes, {});
});

test('preferences are opt-in at plan time and unset values do not erase local settings', () => {
  const source = fixture();
  const dest = new Storage();
  put(dest, 'language', 'en');
  const plan = Backup.preview(dest, load(source), false);
  assert.deepEqual(plan.changes, {});
  assert.equal(Backup.restore(dest, plan), true);
  assert.equal(dest.getItem(Backup.keys.language), 'en');
  source.removeItem(Backup.keys.language);
  assert.equal(Backup.preview(dest, load(source)).changes.language, undefined);
});

test('stale plans do not write and failed storage writes roll back earlier changes', () => {
  const source = fixture();
  const dest = new Storage();
  const backup = load(source);
  let plan = Backup.preview(dest, backup);
  put(dest, 'theme', 'matrix');
  assert.equal(Backup.restore(dest, plan), false);
  plan = Backup.preview(dest, backup);
  const before = new Map(dest.data);
  const set = dest.setItem.bind(dest);
  dest.setItem = (key, value) => {
    if (key === Backup.keys.reviews) throw Error('QuotaExceededError');
    set(key, value);
  };
  assert.throws(() => Backup.restore(dest, plan), /QuotaExceededError/);
  assert.deepEqual(dest.data, before);
});

test('offline precache includes the cards page and every script it needs for transfer', () => {
  const {readFileSync} = require('node:fs');
  const {resolve} = require('node:path');
  const {runInNewContext} = require('node:vm');
  const root = resolve(__dirname, '..');
  const handlers = {};
  let cached, activated = false, failDownload = false;
  const base = 'https://example.test/neon/';
  runInNewContext(readFileSync(resolve(root, 'sw.js'), 'utf8'), {
    URL, Request, self:{registration:{scope:base}, addEventListener:(name, fn) => handlers[name] = fn,
      skipWaiting:()=>{ assert.ok(cached); activated = true; }},
    caches:{open:async () => ({addAll:async requests => {
      if (failDownload) throw Error('offline');
      cached = requests.map(r => r.url);
    }})}
  });
  let installed;
  handlers.install({waitUntil:promise => installed = promise});
  return installed.then(async () => {
    assert.equal(activated,true);
    const cards = readFileSync(resolve(root, 'cards/index.html'), 'utf8');
    assert.ok(cached.includes(base + 'cards/index.html'));
    for (const [, src] of cards.matchAll(/<script defer src="([^"]+)"/g)) {
      assert.ok(cached.includes(base + 'cards/' + src), src + ' must be available offline');
    }
    assert.ok(cached.includes(base + 'install.js'));
    activated = false;
    failDownload = true;
    handlers.install({waitUntil:promise => installed = promise});
    await assert.rejects(installed,/offline/);
    assert.equal(activated,false);
  });
});
