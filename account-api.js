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
  function shelfItem(row,language) {
    if (!uuid(row?.id)||row.language!==language||!['en','tr'].includes(language)||
        typeof row.title!=='string'||!row.title.trim()||row.title.length>120||
        typeof row.body!=='string'||row.body.length>80000||(row.url&&!articleURL(row.url))||(!row.body.trim()&&!row.url))
      throw problem('invalid');
    return {id:row.id,language,title:row.title,body:row.body,url:row.url||''};
  }
  function client(config, storage, fetcher=fetch) {
    if (config?.origin!=='https://neon.23transfer.com' || globalThis.location?.origin!==config.origin) return null;
    const key='neon-reader-tab-v1';
    let session=null, version=0;
    function readSession() {
      try {
        const prior=JSON.parse(storage.getItem(key));
        if (valid(prior)) {
          if (!uuid(prior.tag)) {
            prior.tag=crypto.randomUUID();
            storage.setItem(key,JSON.stringify(prior));
          }
          return prior;
        }
        storage.removeItem(key);
      } catch {}
      return null;
    }
    session=readSession();
    // Back/forward navigation can revive JavaScript from before a sign-out.
    // Refresh the tab identity before the library or sync handlers run.
    globalThis.addEventListener?.('pageshow',event=>{
      if (!event.persisted) return;
      version++;
      session=readSession();
    });
    function clear() {
      version++;
      session=null;
      try { storage.removeItem(key); } catch {}
      globalThis.dispatchEvent?.(new Event('neon-account-clear'));
    }
    async function request(action,params,tab,collision=false,signal) {
      if (globalThis.navigator?.onLine===false) throw problem('offline');
      const headers={'Content-Type':'application/json','X-Neon-Request':'1'};
      if (tab) headers['X-Neon-Tab']=tab;
      const result=await fetcher(config.origin+(collision?'/collision.php':'/account.php'),{
        method:'POST',headers,credentials:'same-origin',cache:'no-store',redirect:'error',
        referrerPolicy:'no-referrer',signal:signal||AbortSignal.timeout(25000),
        body:JSON.stringify({...params,action})
      });
      let data;
      try {data=await result.json();} catch {throw problem(result.status===413?'large':'setup',result.status);}
      if (!result.ok) throw problem(data?.error||'failed',result.status);
      return data;
    }
    async function active(action,params={},collision=false,signal) {
      if (!valid(session)) {clear();throw problem('session',401);}
      const current=version;
      try {
        const result=await request(action,params,session.tab,collision,signal);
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
    async function accountInfo() {
      const info=await active('accountInfo',{email:session?.email});
      if (typeof info?.state!=='string'||!/^[0-9a-f]{64}$/.test(info.state)||
          !Number.isSafeInteger(info.count)||info.count<0||info.count>500||
          !Number.isSafeInteger(info.createdAt)||info.createdAt<0||
          (info.revision!==null&&!uuid(info.revision))) throw problem('invalid');
      return info;
    }
    async function exportData(backupOnly=false,keepGoing=()=>true) {
      const initial=version,email=session?.email;
      const current=()=>{
        if (version!==initial||!keepGoing()) throw problem('session');
      };
      const info=await accountInfo();
      current();
      const record=info.revision===null ? null : await sync('read');
      current();
      if ((record?.revision??null)!==info.revision) throw problem('conflict',409);
      if (record&&record.payload?.format!=='neon-reader-learning-backup') throw problem('invalid');
      const type='application/json';
      const learning=record?.payload??null;
      if (backupOnly) {
        if (!learning) throw problem('empty');
        return new Blob([JSON.stringify(learning)],{type});
      }
      const header={format:'neon-reader-account-export',version:1,exportedAt:Date.now(),
        email,createdAt:info.createdAt,learning};
      const chunks=[JSON.stringify(header).slice(0,-1),',"shelf":['];
      // Build the archive as small blobs so 500 articles never become one
      // huge JavaScript string. Each page must match the initial account state.
      const ids=new Set();
      while (ids.size<info.count) {
        const rows=await active('exportShelf',{email,state:info.state,offset:ids.size});
        current();
        if (!Array.isArray(rows)||rows.length!==Math.min(10,info.count-ids.size)) throw problem('invalid');
        const articles=rows.map(row=>{
          const item=shelfItem(row,row?.language);
          if (ids.has(item.id)||!Number.isSafeInteger(row.savedAt)||row.savedAt<0) throw problem('invalid');
          ids.add(item.id);
          return {...item,savedAt:row.savedAt};
        });
        chunks.push(new Blob([JSON.stringify(articles).slice(1,-1)]));
        if (ids.size<info.count) chunks.push(',');
      }
      chunks.push(']}');
      return new Blob(chunks,{type});
    }
    return {
      email:()=>session?.email, sessionVersion:()=>version,
      sessionTag:()=>valid(session)?session.tag:undefined,
      sendCode:(email,register=false)=>request('send',{email,register:register===true}),
      async verify(email,code,isCurrent=()=>true) {
        clear();
        const current=version;
        const next=await request('verify',{email,code});
        if (!valid(next)||current!==version||!isCurrent()||next.email!==email.trim().toLowerCase()) throw problem('session');
        // An HttpOnly cookie and this per-tab proof must both match on the server.
        session={email:next.email,tab:next.tab,expires:next.expires,tag:crypto.randomUUID()};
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
        return rows.map(row=>shelfItem(row,language));
      },
      collision:(action,params,signal)=>active(action,params,true,signal),
      accountInfo,exportData,
      async sendDeleteCode(state) {
        const result=await active('sendDeleteCode',{email:session?.email,state});
        if (result?.ok!==true) throw problem('invalid');
      },
      async deleteAccount(state,code,confirmed) {
        if (confirmed!==true||typeof code!=='string'||!/^[0-9]{8}$/.test(code)) throw problem('invalid');
        const current=version;
        const result=await active('deleteAccount',{email:session?.email,state,code,confirmed});
        if (current!==version||result?.deleted!==true) throw problem('invalid');
        clear();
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
