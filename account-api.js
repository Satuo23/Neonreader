'use strict';
const NeonAccount = (() => {
  function articleURL(value) {
    if (typeof value !== 'string' || value.length > 2048) return '';
    try {
      const u = new URL(value);
      return ['http:','https:'].includes(u.protocol) && !u.username && !u.password && u.href.length <= 2048 ? u.href : '';
    } catch { return ''; }
  }
  const uuid=value=>typeof value==='string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
  const problem=(code,status=0)=>Object.assign(Error('Account request failed'),{code,status});
  const valid=s=>typeof s?.email==='string' && s.email.length>0 && typeof s.tab==='string' &&
    /^[a-f0-9]{64}$/.test(s.tab) && Number.isSafeInteger(s.expires) && s.expires>Date.now()/1000;
  function client(config, storage, fetcher=fetch) {
    if (config?.origin!=='https://neon.23transfer.com' || globalThis.location?.origin!==config.origin) return null;
    const key='neon-reader-tab-v1';
    let session=null, version=0;
    try {
      const prior=JSON.parse(storage.getItem(key));
      if (valid(prior)) session=prior;
      else storage.removeItem(key);
    } catch {}
    function clear() {
      version++;
      session=null;
      try { storage.removeItem(key); } catch {}
    }
    async function request(action,params,tab) {
      if (globalThis.navigator?.onLine===false) throw problem('offline');
      const headers={'Content-Type':'application/json','X-Neon-Request':'1'};
      if (tab) headers['X-Neon-Tab']=tab;
      const result=await fetcher(config.origin+'/account.php',{
        method:'POST',headers,credentials:'same-origin',cache:'no-store',redirect:'error',
        referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000),
        body:JSON.stringify({...params,action})
      });
      let data;
      try {data=await result.json();} catch {throw problem(result.status===413?'large':'setup',result.status);}
      if (!result.ok) throw problem(data?.error||'failed',result.status);
      return data;
    }
    async function active(action,params={}) {
      if (!valid(session)) {clear();throw problem('session',401);}
      const current=version;
      try {
        const result=await request(action,params,session.tab);
        if (current!==version) throw problem('session');
        return result;
      } catch(err) {
        if (current!==version) throw problem('session');
        if (err.status===401) clear();
        throw err;
      }
    }
    async function sync(action,params) {
      const row=await active(action,params);
      if (action==='read' && row===null) return null;
      if (!uuid(row?.revision)) throw problem('invalid');
      return row;
    }
    return {
      email:()=>session?.email, sessionVersion:()=>version,
      sendCode:(email,register=false)=>request('send',{email,register:register===true}),
      async verify(email,code,isCurrent=()=>true) {
        clear();
        const current=version;
        const next=await request('verify',{email,code});
        if (!valid(next)||current!==version||!isCurrent()||next.email!==email.trim().toLowerCase()) throw problem('session');
        // An HttpOnly cookie and this per-tab proof must both match on the server.
        session={email:next.email,tab:next.tab,expires:next.expires};
        try {storage.setItem(key,JSON.stringify(session));} catch {}
      },
      async signOut() {
        const tab=session?.tab;
        clear();
        if (tab) await request('logout',{},tab);
      },
      async list(language,offset=0) {
        const rows=await active('list',{language,offset});
        if (!Array.isArray(rows)||rows.length>20) throw problem('invalid');
        return rows.map(row=>{
          if (!uuid(row?.id)||row.language!==language||typeof row.title!=='string'||!row.title.trim()||row.title.length>120||
              typeof row.body!=='string'||row.body.length>80000||(row.url&&!articleURL(row.url))||(!row.body.trim()&&!row.url))
            throw problem('invalid');
          return {id:row.id,language,title:row.title,body:row.body,url:row.url||''};
        });
      },
      add:({id,language,title,body,url})=>active('add',{article:{id,language,title,body,url:url||''}}),
      remove:id=>active('remove',{id}),
      readSync:(revisionOnly=false)=>sync('read',{revisionOnly}),
      writeSync:(revision,payload)=>sync('write',{revision,payload}),
      clearSync:revision=>sync('clear',{revision})
    };
  }
  return {articleURL,client};
})();
if(typeof module!=='undefined') module.exports=NeonAccount;
