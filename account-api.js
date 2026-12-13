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
    let refresh;
    let generation = 0;
    function save(data) {
      session = data?.access_token && data?.refresh_token && data?.user?.email ?
        {access_token:data.access_token, refresh_token:data.refresh_token, email:data.user.email,
          expires_at:data.expires_at ?? Math.floor(Date.now()/1000) + data.expires_in} : null;
      try {
        if (session) storage.setItem(key, JSON.stringify(session));
        else storage.removeItem(key);
      } catch {}
    }
    async function request(path, {method='GET', body, token, prefer} = {}) {
      const headers = {apikey:config.key};
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (token) headers.Authorization = 'Bearer ' + token;
      if (prefer) headers.Prefer = prefer;
      const response = await fetcher(origin.origin + path, {method, headers,
        body:body === undefined ? undefined : JSON.stringify(body), cache:'no-store',
        redirect:'error', signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Object.assign(new Error('Account request failed'), {status:response.status});
      const payload = await response.text();
      return payload ? JSON.parse(payload) : null;
    }
    async function access() {
      if (!session) throw Error('Not signed in');
      if (session.expires_at > Date.now()/1000 + 60) return session.access_token;
      if (!refresh) {
        const current = generation;
        refresh = request('/auth/v1/token?grant_type=refresh_token',
          {method:'POST',body:{refresh_token:session.refresh_token}}).then(data=>{
          if (current !== generation) throw Error('Session changed');
          save(data);
          if (!session) throw Error('No session');
          return session.access_token;
        }).catch(error=>{
          if (current === generation && [400,401,403].includes(error.status)) save(null);
          throw error;
        }).finally(()=>{ refresh = null; });
      }
      return refresh;
    }
    // A first upload inserts a single owner-scoped row. All later writes target
    // exactly the revision shown in the preview. PostgREST returns [] if another
    // device got there first. A concurrent initial insert returns HTTP 409.
    const isRevision = v => typeof v === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
    async function syncRequest(method, query, body) {
      const current = generation;
      const token = await access();
      if (current !== generation) throw Error('Session changed');
      const rows = await request('/rest/v1/learning_sync?' + query, {
        method, body, token, prefer: method === 'GET' ? undefined : 'return=representation'
      });
      if (current !== generation) throw Error('Session changed');
      if (!Array.isArray(rows) || rows.length > 1 || (rows.length && !isRevision(rows[0]?.revision))) {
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
        if (!isRevision(revision)) throw Error('Invalid revision');
        return syncRequest('PATCH','select=revision&revision=eq.' + revision,{payload});
      },
      async clearSync(revision) {
        if (!isRevision(revision)) throw Error('Invalid revision');
        return syncRequest('DELETE','select=revision&revision=eq.' + revision);
      },
      sendCode:email=>request('/auth/v1/otp',{method:'POST',body:{email, create_user:true}}),
      async verify(email, token) {
        const current = ++generation;
        const data = await request('/auth/v1/verify',{method:'POST',body:{email,token,type:'email'}});
        if (current !== generation) return;
        save(data);
        if (!session) throw Error('No session');
      },
      async signOut() {
        const token = session?.access_token;
        ++generation;
        save(null);
        if (token) await request('/auth/v1/logout?scope=local',{method:'POST',token});
      },
      async list(language, offset = 0) {
        if (!['en','tr'].includes(language) || !Number.isSafeInteger(offset) || offset < 0) throw Error('Invalid page');
        return request('/rest/v1/read_later?select=id,title,body,url,language&language=eq.'+language+'&order=created_at.desc,id.desc&limit=20&offset='+offset,
          {token:await access()});
      },
      async add({id,title,body,url,language}) {
        return request('/rest/v1/read_later?on_conflict=owner_id,id',
          {method:'POST',token:await access(),body:{id,title,body,url,language},prefer:'resolution=ignore-duplicates,return=minimal'});
      },
      async remove(id) {
        if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid article ID');
        return request('/rest/v1/read_later?id=eq.'+id,{method:'DELETE',token:await access()});
      }
    };
  }
  return {articleURL, client};
})();
if (typeof module !== 'undefined') module.exports = NeonAccount;
