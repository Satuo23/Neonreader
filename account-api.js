'use strict';
const NeonAccount = (() => {
  function articleURL(value) {
    if (typeof value !== 'string' || value.length > 2048) return '';
    try {
      const u = new URL(value);
      return ['http:','https:'].includes(u.protocol) && !u.username && !u.password && u.href.length <= 2048 ? u.href : '';
    } catch { return ''; }
  }
  function client(config, storage, fetcher = fetch) {
    let origin;
    try { origin = new URL(config.url); } catch { return null; }
    if (origin.protocol !== 'https:' || origin.port || origin.username || origin.password ||
        !/^[a-z0-9-]+\.supabase\.co$/.test(origin.hostname) ||
        origin.href !== origin.origin + '/' || !/^sb_publishable_[\w-]+$/.test(config.key)) return null;
    const key = 'neon-account:' + origin.origin;
    let session = null;
    try { session = JSON.parse(storage.getItem(key)); } catch {}
    if (typeof session?.email !== 'string' || !session.email ||
        !(session.access_token || session.refresh_token)) session = null;
    let refresh;
    let generation = 0;
    function invalidate() {
      ++generation;
      session = refresh = null;
      try { storage.removeItem(key); } catch {}
    }
    function check(current) {
      if (current !== generation) throw Object.assign(Error('Session changed'), {code:'session'});
    }
    function save(data, expectedEmail) {
      const expires = data?.expires_at ?? Math.floor(Date.now()/1000) + data?.expires_in;
      if (!data?.access_token || !data?.refresh_token || !Number.isFinite(expires) ||
          typeof data.user?.email !== 'string' || data.user.email.toLowerCase() !== expectedEmail.toLowerCase()) {
        invalidate();
        throw Object.assign(Error('Unexpected session'), {code:'session'});
      }
      session = {access_token:data.access_token, refresh_token:data.refresh_token,
        email:data.user.email, expires_at:expires};
      try { storage.setItem(key, JSON.stringify(session)); } catch {}
    }
    async function request(path, {method='GET', body, token, prefer} = {}) {
      if (globalThis.navigator?.onLine === false) {
        throw Object.assign(Error('Offline'), {code:'offline'});
      }
      const headers = {apikey:config.key};
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (token) headers.Authorization = 'Bearer ' + token;
      if (prefer) headers.Prefer = prefer;
      const response = await fetcher(origin.origin + path, {method, headers,
        body:body === undefined ? undefined : JSON.stringify(body), cache:'no-store',
        credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Object.assign(new Error('Account request failed'), {status:response.status});
      const payload = await response.text();
      return payload ? JSON.parse(payload) : null;
    }
    async function access() {
      if (!session) throw Error('Not signed in');
      if (session.access_token && session.expires_at > Date.now()/1000 + 60) return session.access_token;
      if (!session.refresh_token) {
        invalidate();
        throw Object.assign(Error('Session expired'),{code:'session'});
      }
      if (!refresh) {
        const current = generation;
        const {email,refresh_token} = session;
        refresh = request('/auth/v1/token?grant_type=refresh_token',
          {method:'POST',body:{refresh_token}}).then(data=>{
          check(current);
          save(data,email);
          return session.access_token;
        }).catch(error=>{
          if (current === generation && [400,401,403].includes(error.status)) invalidate();
          throw error;
        }).finally(()=>{ if (current === generation) refresh = null; });
      }
      return refresh;
    }
    // Discard old results even when the same reader signs in again while a
    // shelf or sync operation is still in flight.
    async function authorised(path, options) {
      const current = generation;
      const token = await access();
      check(current);
      try {
        const data = await request(path,{...options,token});
        check(current);
        return data;
      } catch (error) {
        check(current);
        if (error.status === 401) invalidate();
        throw error;
      }
    }
    // A first upload inserts a single owner-scoped row. All later writes target
    // exactly the revision shown in the preview. PostgREST returns [] if another
    // device got there first. A concurrent initial insert returns HTTP 409.
    const isUUID = v => typeof v === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
    async function syncRequest(method, query, body) {
      const rows = await authorised('/rest/v1/learning_sync?' + query, {
        method, body, prefer: method === 'GET' ? undefined : 'return=representation'
      });
      if (!Array.isArray(rows) || rows.length > 1 || (rows.length && !isUUID(rows[0]?.revision))) {
        throw Error('Unexpected sync response');
      }
      if (!rows.length && method !== 'GET') throw Object.assign(Error('Sync conflict'), {status:409});
      return rows[0] ?? null;
    }
    return {
      email:()=>session?.email,
      sessionVersion:()=>generation,
      readSync:(revisionOnly = false)=>syncRequest('GET',revisionOnly ? 'select=revision' : 'select=revision,payload'),
      async writeSync(revision, payload) {
        if (revision === null) return syncRequest('POST','select=revision',{payload});
        if (!isUUID(revision)) throw Error('Invalid revision');
        return syncRequest('PATCH','select=revision&revision=eq.' + revision,{payload});
      },
      async clearSync(revision) {
        if (!isUUID(revision)) throw Error('Invalid revision');
        return syncRequest('DELETE','select=revision&revision=eq.' + revision);
      },
      sendCode:(email,register=false)=>request('/auth/v1/otp',{method:'POST',body:{email, create_user:register === true}}),
      async verify(email, token, isCurrent = () => true) {
        invalidate();
        const current = generation;
        const data = await request('/auth/v1/verify',{method:'POST',body:{email,token,type:'email'}});
        check(current);
        if (!isCurrent()) throw Object.assign(Error('Account view changed'), {code:'session'});
        save(data,email);
      },
      async signOut() {
        const token = session?.access_token;
        invalidate();
        if (token) await request('/auth/v1/logout?scope=local',{method:'POST',token});
      },
      async list(language, offset = 0) {
        if (!['en','tr'].includes(language) || !Number.isSafeInteger(offset) || offset < 0) throw Error('Invalid page');
        const rows = await authorised('/rest/v1/read_later?select=id,title,body,url,language&language=eq.'+language+'&order=created_at.desc,id.desc&limit=20&offset='+offset);
        if (!Array.isArray(rows) || rows.length > 20) throw Error('Unexpected shelf response');
        return rows.map(row => {
          if (!isUUID(row?.id) || row.language !== language ||
              typeof row.title !== 'string' || !row.title.trim() || row.title.length > 120 ||
              typeof row.body !== 'string' || row.body.length > 80000 ||
              (row.url && !articleURL(row.url)) || (!row.body.trim() && !row.url)) throw Error('Invalid shelf article');
          return {id:row.id, title:row.title, body:row.body, url:row.url || '', language};
        });
      },
      async add({id,title,body,url,language}) {
        return authorised('/rest/v1/read_later?on_conflict=owner_id,id',
          {method:'POST',body:{id,title,body,url,language},prefer:'resolution=ignore-duplicates,return=minimal'});
      },
      async remove(id) {
        if (!isUUID(id)) throw Error('Invalid article ID');
        return authorised('/rest/v1/read_later?id=eq.'+id,{method:'DELETE'});
      }
    };
  }
  return {articleURL, client};
})();
if (typeof module !== 'undefined') module.exports = NeonAccount;
