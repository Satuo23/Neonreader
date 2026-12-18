'use strict';

// The same codec runs on the static site, in the extension and in Node tests.
const LearningBackup = (() => {
  const format = 'neon-reader-learning-backup';
  const maxBytes = 32 * 1024 * 1024;
  const keys = {
    cards: 'neon-reader-cards-v1', readings: 'neon-reader-history-v1',
    reviews: 'neon-reader-reviews-v1', library: 'neon-reader-library', organizer: 'neon-reader-organizer-v1',
    language: 'neon-reader-language', theme: 'neon-reader-theme',
    typography: 'neon-reader-typography-v1', reminders: 'nr-notify'
  };
  const collections = ['cards', 'readings', 'reviews', 'library', 'organizer'];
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
  const annotation = oneOf('highlight','note','bookmark');
  const cardOrigin = oneOf('concept','word');
  // Keep pointers, never copies of personal material. A deck-only import
  // can legitimately arrive before the articles or cards it references.
  function origins(value, owner) {
    if (!Array.isArray(value) || !value.length || value.length > 2) fail();
    const seen = new Set();
    return value.map(ref => {
      if (!isObject(ref) || !uuid(ref.id) || ref.id.toLowerCase() === owner.toLowerCase()) fail();
      const {kind,id,part} = ref;
      const nested = annotation(kind);
      if (kind !== 'article' && !nested && !cardOrigin(kind)) fail();
      if (Object.keys(ref).length !== (nested ? 3 : 2) || (nested && !uuid(part))) fail();
      const key = [cardOrigin(kind) ? 'card' : kind,id,part].join(':').toLowerCase();
      if (seen.has(key)) fail();
      seen.add(key);
      return nested ? {kind,id,part} : {kind,id};
    });
  }
  function fromArticle(card, articleId) {
    return !!articleId && (card.articleId === articleId ||
      (Array.isArray(card.origins) && card.origins.some(ref =>
        ref?.id === articleId && (ref.kind === 'article' || annotation(ref.kind)))));
  }
  const card = v => {
    const item = record(v, checked({id, term:str(160, true), answer:str(1500, true),
      due:time, updated:time, level:int(0, 6)}),
      checked({language:lang, created:time, context:str(maxBytes), source:str(maxBytes), sourceURL:articleURL,
        rating, articleId:uuid, kind:oneOf('concept'), depth:int(1,5), studyType:oneOf('insight'),
        links:ids => Array.isArray(ids) && ids.length <= 12 && ids.every(uuid)
          && new Set(ids).size === ids.length && !ids.includes(v.id)}));
    if (Object.hasOwn(v,'relations')) {
      if (!isObject(v.relations) || !item.links || Object.keys(v.relations).some(k=>
        !item.links.includes(k) || !oneOf('related','supports','contrasts','applies','explains')(v.relations[k]))) fail();
      item.relations=Object.fromEntries(Object.entries(v.relations).sort(([a],[b])=>a.localeCompare(b)));
    }
    if (item.kind === 'concept') {
      if (!item.depth || !item.language) fail();
    } else if (item.depth || item.links || item.studyType) fail();
    if (Object.hasOwn(v,'origins')) {
      if (item.studyType !== 'insight') fail();
      item.origins = origins(v.origins,item.id);
    }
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
      ...checked({url:articleURL, updated:time, favorite:bool, position:int(0,80000), finished:bool,positionAt:time,detailsAt:time}),
      bookmarks:list(b=>record(b,checked({id:uuid,position:int(0,79999),label:str(90,true),updated:time}))),
      highlights:list(h => record(h, checked({id:uuid, start:int(0,79999), end:int(1,80000)}), checked({note:str(500)})))
    });
    if (!item.body.trim() && !item.url) fail();
    if (item.position > item.body.length) fail();
    if ((item.positionAt??0)>(item.updated??0) || (item.detailsAt??0)>(item.updated??0)) fail();
    if (item.bookmarks) {
      const list=item.bookmarks;
      if (list.length>100 || list.some(b=>b.position>=item.body.length) ||
          ['id','position'].some(key=>new Set(list.map(b=>b[key])).size!==list.length)) fail();
    }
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
    organizer:value=>{
      const rows = list(organizerItem)(value);
      if (new Set(rows.map(item=>item.id)).size!==rows.length) fail();
      return rows;
    },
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
    if (!Object.hasOwn(raw,'organizer')) raw.organizer=[];
    return {kind:'full', data:{
      ...record(raw, Object.fromEntries(collections.map(name => [name, validators[name]]))),
      preferences:record(raw.preferences, prefFields)
    }};
  }
  function snapshot(storage, names = parts) {
    if (names.includes('organizer')) names=[...names,...Object.keys(mirrors)];
    return Object.fromEntries(names.map(name => [name, storage.getItem(keys[name])]));
  }
  function decode(raw, name) {
    if (raw === null) return collections.includes(name) ? [] : null;
    return validators[name](name === 'language' ? raw : JSON.parse(raw));
  }
  const encode = (name, value) => name === 'language' ? value : JSON.stringify(value);
  function exportData(storage, kind = 'full') {
    const raw = snapshot(storage, kind === 'deck' ? ['cards'] : parts);
    const data = Object.fromEntries(Object.keys(raw).filter(name=>!Object.hasOwn(mirrors,name))
      .map(name=>[name,name==='organizer' ? readOrganizer(raw) : decode(raw[name],name)]));
    if (kind === 'deck') return JSON.stringify({format:keys.cards, cards:data.cards});
    const prefs = Object.fromEntries(preferences.map(name => [name, data[name]]));
    return JSON.stringify({format, version:1, exportedAt:Date.now(),
      ...Object.fromEntries(collections.map(name => [name, data[name]])), preferences:prefs});
  }

  // The organizer uses a record for each independent assignment, rather than
  // one timestamp for a whole language. Null values are intentional removals.
  const prefixes = {plan:'neon-reader-plan-v1-',folder:'nr-collections-',bookmark:'nr-bookmark-',queue:'nr-queue-'};
  const mirrors = {};
  for (const language of ['en','tr']) {
    for (const [kind,prefix] of Object.entries(prefixes)) {
      const name = kind+'-'+language;
      keys[name] = prefix + language;
      mirrors[name] = {kind,language};
    }
  }
  function organizerItem(row) {
    if (!isObject(row) || !lang(row.language) || !time(row.updated) || typeof row.id!=='string') fail();
    const {id,language,updated,value} = row;
    const [kind] = id.split('-');
    if (!Object.hasOwn(prefixes,kind)) fail();
    const base = kind+'-'+language;
    if (kind === 'folder' ? !id.startsWith(base+'-') || !uuid(id.slice(base.length+1)) : id !== base) fail();
    let safe = value;
    if (value !== null) {
      if (kind === 'plan') safe = record(value,checked({goal:int(1,3),level:int(1,5),
        topics:topics=>Array.isArray(topics) && topics.length<=3 && topics.every(str(120,true))}));
      if (kind === 'bookmark') safe = record(value,checked({title:str(512,true),position:int(1,80000)}));
      if (kind === 'queue') safe = record(value,checked({name:str(48,true),goal:int(1,20),
        items:items=>Array.isArray(items) && items.length<=500 && items.every(uuid) && new Set(items).size===items.length}));
      if (kind === 'folder' && !str(48,true)(value)) fail();
    }
    return {id,language,updated,value:safe};
  }

  function readOrganizer(raw) {
    const entries = decode(raw.organizer,'organizer');
    const known = new Set(entries.map(e=>e.id));
    // Legacy data may predate sync. Import without changing storage or
    // assigning a fresh timestamp which could displace a newer remote plan.
    for (const [name,{kind,language}] of Object.entries(mirrors)) {
      if (!raw[name]) continue;
      const source = JSON.parse(raw[name]);
      if (source === null || source === 'later' || (kind === 'bookmark' && !source.title)) continue;
      const candidates = kind === 'folder' ? Object.entries(source).map(([key,val])=>[name+'-'+key,val]) : [[name,source]];
      for (const [id,value] of candidates) {
        if (!known.has(id)) entries.push(organizerItem({id,language,value,updated:0}));
      }
    }
    return entries;
  }

  function stageOrganizer(expected, writes, entries) {
    writes.organizer = JSON.stringify(entries);
    const folders = {en:{},tr:{}};
    for (const {id,value,language} of entries) {
      if (id.startsWith('folder-')) {
        if (value !== null) folders[language][id.slice(10)] = value;
      } else {
        if (id.startsWith('plan-') && value === null && expected[id] === '"later"') continue;
        const next = value === null ? null : JSON.stringify(value);
        if (next !== expected[id]) writes[id] = next;
      }
    }
    for (const [language, map] of Object.entries(folders)) {
      const name = 'folder-'+language;
      if (expected[name] !== null || Object.keys(map).length) {
        const next = JSON.stringify(map);
        if (next !== expected[name]) writes[name] = next;
      }
    }
  }

  function saveOrganizer(storage, key, value) {
    try {
      const name = Object.keys(mirrors).find(k=>keys[k]===key);
      if (!name) fail();
      const {kind,language} = mirrors[name];
      const expected = snapshot(storage, ['organizer']);
      const writes = {};
      const map = new Map(readOrganizer(expected).map(item=>[item.id,item]));
      const change = (id,v) => {
        const before = map.get(id);
        if (JSON.stringify(before?.value) === JSON.stringify(v)) return;
        const updated = Math.max(Date.now(), (before?.updated||0)+1);
        map.set(id,organizerItem({id,language,updated,value:v}));
      };
      if (kind === 'folder') {
        if (!isObject(value)) fail();
        for (const id of map.keys()) {
          if (id.startsWith(name+'-') && !Object.hasOwn(value,id.slice(name.length+1))) change(id,null);
        }
        for (const [id,folder] of Object.entries(value)) change(name+'-'+id,folder);
      } else change(name,value);
      stageOrganizer(expected,writes,[...map.values()]);
      return restore(storage,{expected,writes});
    } catch { return false; }
  }
  function mergeArticle(a,b,preferIncoming) {
    // Read position and annotations can change independently on two devices.
    // Never carry offsets across a changed body.
    const same = a.body === b.body;
    const details = x => (same ? x.detailsAt : null) ?? x.updated ?? 0;
    const progress = x => x.positionAt ?? x.updated ?? 0;
    const newer = clock => clock(b)>clock(a) || (preferIncoming && clock(a)===clock(b)) ? b : a;
    const meta = x => {
      const {position,finished,positionAt,updated,detailsAt,...data}=x;
      return JSON.stringify(data);
    };
    const conflict = (details(a) === details(b) && meta(a)!==meta(b)) ||
      (same && progress(a) === progress(b) && ((a.position||0)!==(b.position||0) || !!a.finished!==!!b.finished));
    const result = {...newer(details)};
    if(same) {
      const reading = newer(progress);
      for(const k of ['position','finished','positionAt']) {
        if(Object.hasOwn(reading,k)) result[k]=reading[k];
        else delete result[k];
      }
      const latest = Math.max(a.updated??-1,b.updated??-1);
      if(latest>=0) result.updated=latest;
      if(details(result)!==details(newer(details))) result.detailsAt=details(newer(details));
      if(progress(result)!==progress(reading)) result.positionAt=progress(reading);
    }
    return {result:passage(result),conflict};
  }

  function merge(name, local, incoming, preferIncoming) {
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
        const prior=result[index];
        if (event) { counts.skipped++; continue; }
        const {result:next,conflict} = name === 'library' ? mergeArticle(prior,item,preferIncoming) :
          {result:item.updated > prior.updated || (preferIncoming && item.updated===prior.updated) ? item : prior,
           conflict:item.updated===prior.updated && JSON.stringify(prior)!==JSON.stringify(item)};
        if (conflict) counts.conflicts=(counts.conflicts||0)+1;
        if (JSON.stringify(next)!==JSON.stringify(prior)) {
          result[index]=next;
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

  function preview(storage, backup, includePreferences = true, preferIncoming = false) {
    const full = backup.kind === 'full';
    const names = full ? collections : ['cards'];
    const expected = snapshot(storage, full && includePreferences ? parts : names);
    const writes = {};
    const summary = {};
    for (const name of names) {
      const {result, counts} = merge(name, name==='organizer' ? readOrganizer(expected) : decode(expected[name], name), backup.data[name], preferIncoming);
      summary[name] = counts;
      if (counts.added || counts.updated) {
        if (name==='organizer') stageOrganizer(expected,writes,result);
        else writes[name] = JSON.stringify(result);
      }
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
        if (value===null) storage.removeItem(keys[name]);
        else storage.setItem(keys[name], value);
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
  return {keys, maxBytes, parse, exportData, preview, restore, saveOrganizer, fromArticle};
})();

if (typeof module !== 'undefined') module.exports = LearningBackup;
