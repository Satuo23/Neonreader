'use strict';
// node --test .github/ventraip/test_story_data.cjs (Node 18+, offline)
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const vm = require('node:vm');

// Saved trails use array indexes. Pin both languages independently of the data
// script so an accidental reorder in both the main and fallback paths fails.
const original = [
  ['Why do we protect beliefs that make us unhappy?', 'Bizi mutsuz eden inançlara neden tutunuruz?'],
  ['Can a whole room disagree in silence?', 'Bir odada herkes sessizce karşı çıkabilir mi?'],
  ['Which answer would change your mind?', 'Hangi cevap fikrini değiştirirdi?'],
  ['Why does a surprise feel obvious tomorrow?', 'Dün şaşırdığımız şey bugün neden apaçık gelir?'],
  ['How much does a free hour cost?', 'Boş bir saatin bedeli nedir?'],
  ['What disappears when you start counting?', 'Saymaya başlayınca gözünden ne kaçar?'],
  ['When did the clock stop ticking?', 'Saatin sesi ne zaman kesildi?'],
  ['Can you hear a missing beat?', 'Eksik bir vuruşu duyabilir misin?'],
  ['Why can an empty seat get more expensive?', 'Boş bir koltuğun fiyatı neden artar?'],
  ['When is it worth walking out?', 'Ne zaman kalkıp gitmeye değer?'],
  ['Why does everyone remember a crowded café?', 'Kafeyi neden herkes kalabalık hatırlıyor?'],
  ['What does an empty table earn?', 'Boş bir masa ne kazandırır?'],
  ['Why does a clear road suddenly stop?', 'Önü açık bir yol neden birden tıkanır?'],
  ['Why does the shower keep fooling you?', 'Duşun sıcaklığı neden bir türlü tutmaz?'],
  ['Who designed the shortcut?', 'Kestirme yolu kim çizdi?'],
  ['Can a distorted map tell the truth?', 'Çarpıtılmış bir harita doğruyu söyleyebilir mi?'],
  ['What colour is a shadow?', 'Gölge ne renktir?'],
  ['How can a mountain hide behind your thumb?', 'Bir dağ başparmağının arkasına nasıl sığar?'],
  ['Can one eye see how far away things are?', 'Tek gözle uzaklığı sezebilir misin?'],
  ['Where did the missing line go?', 'Eksik çizgi nereye gitti?'],
  ['How does a river remember?', 'Bir nehir nasıl hatırlar?'],
  ['What can a fallen tree still do?', 'Devrilmiş bir ağaç hâlâ ne işe yarar?'],
  ['Who gets the first patch of sunlight?', 'İlk güneş ışığı kime düşer?'],
  ['Where does the sea end?', 'Deniz nerede biter?'],
];
const storyKeys = [
  'parkes', 'pulsar', 'voyager', 'neptune', 'vulcan',
  'dream', 'jam', 'door', 'taxi', 'language',
  'fine', 'wallet', 'song', 'ticket', 'free',
  'cockatoos', 'bumblebees', 'crows', 'bats', 'reef'
];
const baseFields = ['title', 'topic', 'body', 'doors'];
const storyFields = [...baseFields, 'key', 'source', 'teaser', 'hook', 'choices', 'correct', 'payoff', 'bridges'];

function load(withStories) {
  // Run the actual classic scripts, in order, with no DOM, network or storage.
  const context = vm.createContext({});
  const scripts = withStories ? ['trail-stories.js', 'trail-data.js'] : ['trail-data.js'];
  for (const filename of scripts) {
    const code = readFileSync(resolve(__dirname, '../..', filename), 'utf8');
    vm.runInContext(code, context, {filename});
  }
  return structuredClone(vm.runInContext('TrailData', context));
}

function fields(row, expected, where) {
  assert.deepEqual(Object.keys(row).sort(), [...expected].sort(), where);
}

function line(value, where) {
  assert.equal(typeof value, 'string', where);
  assert.ok(value && value === value.trim() && !/[\r\n]/.test(value), where);
}

function distinct(values, size, where) {
  assert.ok(Array.isArray(values), where);
  assert.equal(values.length, size, where);
  assert.equal(new Set(values).size, size, where + ' duplicates');
}

function graph(rows, lang) {
  for (const [id, row] of rows.entries()) {
    const at = lang + '[' + id + ']';
    line(row.topic, at + ' topic');
    line(row.title, at + ' title');
    assert.ok(row.title.endsWith('?') && row.title.length < 63, at + ' question');
    distinct(row.doors, 3, at + ' doors');
    for (const dest of row.doors) {
      assert.ok(Number.isInteger(dest) && dest !== id && dest >= 0 && dest < rows.length,
        at + ' invalid door to ' + dest);
    }
    const paragraphs = row.body.split('\n\n');
    assert.equal(paragraphs.length, 3, at + ' paragraphs');
    for (const text of paragraphs) line(text, at + ' paragraph');
  }
  distinct(rows.map(row => row.title.normalize().toLocaleLowerCase(lang)), rows.length, lang + ' titles');
  distinct(rows.map(row => row.body), rows.length, lang + ' bodies');

  // A returning reader can resume on any node, including a terminal cycle
  // that an ordinary search starting at the first node would fail to detect.
  for (const start of rows.keys()) {
    const seen = new Set([start]);
    for (const id of seen) {
      for (const dest of rows[id].doors) seen.add(dest);
    }
    const missing = [...rows.keys()].filter(id => !seen.has(id));
    assert.deepEqual(missing, [], lang + ' unreachable from ' + start);
  }
}

function citation(source, at, allowExtra = true) {
  const extra = allowExtra && Object.hasOwn(source, 'extra');
  fields(source, extra ? ['label', 'url', 'extra'] : ['label', 'url'], at);
  line(source.label, at + ' attribution');
  line(source.url, at + ' URL');
  const url = new URL(source.url);
  assert.equal(url.protocol, 'https:', at + ' protocol');
  assert.ok(url.hostname && !url.username && !url.password, at + ' public source');
  if (extra) {
    citation(source.extra, at + ' second source', false);
    assert.notEqual(source.url, source.extra.url, at + ' repeated source');
  }
}

function story(row, at) {
  fields(row, storyFields, at);
  assert.match(row.key, /^[a-z][a-z0-9-]*$/, at + ' key');
  line(row.teaser, at + ' teaser');
  assert.ok(row.teaser.length <= 125 && !row.hook.includes(row.teaser), at + ' short teaser');
  line(row.hook, at + ' hook');
  assert.ok(row.hook.endsWith('?'), at + ' prediction');
  assert.equal(row.payoff.split('\n\n').length, 2, at + ' payoff paragraphs');
  assert.equal(row.body, row.hook + '\n\n' + row.payoff, at + ' reading text');
  assert.ok(!row.hook.includes(row.payoff.split('\n\n')[0]), at + ' premature reveal');
  distinct(row.choices, 2, at + ' choices');
  distinct(row.bridges, 3, at + ' door descriptions');
  for (const value of [...row.choices, ...row.bridges]) line(value, at + ' option');
  assert.ok(row.correct === 0 || row.correct === 1, at + ' answer index');
  citation(row.source, at + ' source');
}

function verify(data, size) {
  fields(data, ['en', 'tr'], 'bilingual catalogue');
  for (const lang of ['en', 'tr']) {
    const rows = data[lang];
    assert.ok(Array.isArray(rows));
    assert.equal(rows.length, size, lang);
    graph(rows, lang);
    for (const [id, row] of rows.entries()) {
      const at = lang + '[' + id + ']';
      if (id < original.length) {
        fields(row, baseFields, at);
        assert.equal(row.title, original[id][lang === 'en' ? 0 : 1], at + ' saved ID');
      } else {
        story(row, at);
      }
    }
  }
  for (const [id, en] of data.en.entries()) {
    const tr = data.tr[id];
    assert.deepEqual(en.doors, tr.doors, 'translated destinations at ' + id);
    if (id < original.length) continue;
    for (const field of ['key', 'correct', 'source']) {
      assert.deepEqual(en[field], tr[field], 'same ' + field + ' at ' + id);
    }
    for (const field of ['title', 'teaser', 'hook', 'payoff', 'choices', 'bridges']) {
      assert.notDeepEqual(en[field], tr[field], 'translated ' + field + ' at ' + id);
    }
  }
}

test('without the story script all 24 saved IDs and their routes still work', () => {
  verify(load(false), 24);
});

test('44 bilingual nodes are mutually reachable with 20 complete sourced predictions', () => {
  const data = load(true);
  verify(data, 44);
  const stories = data.en.slice(original.length);
  assert.deepEqual(stories.map(row => row.key), storyKeys, 'saved story IDs');
  distinct(stories.map(row => row.source.url), 20, 'source URLs');
  const fallback = load(false);
  for (const lang of ['en', 'tr']) {
    for (const [id, old] of fallback[lang].entries()) {
      const row = data[lang][id];
      assert.equal(row.body, old.body, lang + ' original passage ' + id);
      assert.equal(row.topic, old.topic, lang + ' original topic ' + id);
    }
  }
});
