"""Bounded upgrade from the verified Neon Reader 7 release to Collision 8.3."""
from hashlib import sha256
from http.client import HTTPSConnection, HTTPException
from io import BytesIO
import os
import re
import secrets
import ssl
import sys
import time
import publish as p

# Publish the signed-in API and its client before linking to them. Replace
# the worker last, after all assets it will cache have been verified.
marker = 'account.php'  # This existing bridge is only read, never written.
prior = {
    'collision.php': None,
    'collision.css': None,
    'collision.js': None,
    'account-api.js': 'a27870287299cb59d556203dde26b1df2d187db56fba361694f0a6d9990bcee7',
    'studio.js': 'bc868336aeb48466ab85b9b2d964271b4802b06f98159b7c830da32e7c9e9454',
    'help.js': '98fab4e663c26473f0a30d164fd9872d24312f4bc092b7a19beff79c67ab8d6d',
    'onboarding.js': 'e9d5d86ad3b44abc12b261bd0ff87195b8c0ada7f1741c8320c699067dee9f4a',
    'help.html': 'cf55355e13fdb1ead53801bec3b47cb78ae33b467e4937177e39799967d061a3',
    'welcome.html': '0363e7b1f6af3e340fb2a6be74f76b3da54853f33046e743939a71744cc05a84',
    'index.html': 'f099517b83dd1a0775f5fcc9e751b956e8868e0eb7fb2f7d7e8addf1e21c8091',
    'sw.js': '2c75a147f9273a8d4b8c5cad7406c0fdbbd989df993193bb64181b0a00e18f8a',
}

def check(ok):
    p.require(ok, 'Check failed')

def check_scope(files):
    # Anything outside the transfer list must be identical to release 7.
    # This prevents silently skipping a changed asset when upgrading the PWA.
    unchanged=''.join(sha256(files[n]).hexdigest()+'  '+n+'\n'
                      for n in sorted(files.keys()-prior.keys()))
    check(sha256(unchanged.encode('ascii')).hexdigest()==
          '2d8fa91468c0e4e8a7a673738f89691bf8718bc1d77b745549b12901b8de80db')


def connect():
    host = os.environ['FTP_SERVER'].strip()
    user, password = os.environ['FTP_USERNAME'], os.environ['FTP_PASSWORD']
    check(re.fullmatch(r'[a-zA-Z0-9.-]+',host))
    check(user and password and not any(c in user+password for c in '\r\n'))
    ftp = p.SecureFTP(context=ssl.create_default_context(), timeout=45)
    try:
        ftp.connect(host,21)
        ftp.auth()
        ftp.login(user,password)
        ftp.prot_p()
        check(p.list_types(ftp).get(p.DOMAIN)=='dir')
        home=ftp.pwd()
        ftp.cwd(p.DOMAIN)
        check(ftp.pwd().rstrip('/')==home.rstrip('/')+'/'+p.DOMAIN)
        return ftp
    except Exception:
        ftp.close()
        raise

def current(ftp,name):
    check(name in prior or name==marker)
    entries=p.list_types(ftp)
    check(all(n==name or n.lower()!=name for n in entries))
    if name not in entries:
        return None
    check(entries[name]=='file')
    out=BytesIO()
    def consume(data):
        check(out.tell()+len(data)<=4*1024**2)
        out.write(data)
    ftp.retrbinary('RETR '+name,consume)
    return out.getvalue()

def stage(ftp,data):
    temp='.neon-collision-'+secrets.token_hex(18)+'.part'
    try:
        ftp.storbinary('STOR '+temp,BytesIO(data))
        p.verify_remote(ftp,temp,data,'Invalid transfer')
        return temp
    except Exception:
        try: ftp.delete(temp)
        except Exception: pass
        raise

def web(name,data):
    for attempt in range(3):
        conn=HTTPSConnection(p.DOMAIN,timeout=35)
        try:
            conn.request('GET','/'+name+'?nr='+secrets.token_hex(6),
                headers={'Accept-Encoding':'identity','Cache-Control':'no-cache',
                         'User-Agent':'NeonReader-Deployment/1.0 (+https://github.com/Satuo23/Neonreader)'})
            res=conn.getresponse()
            if res.status==200 and res.read(len(data)+1)==data:
                print('PASS HTTPS',name or 'home',len(data),'bytes')
                return
        except (OSError,HTTPException):
            pass
        finally:
            conn.close()
        if attempt<2: time.sleep(2)
    raise p.Stop('HTTPS verification failed')

def probe_gateway():
    # PHP source is verified over protected FTPS. HTTPS must return only a
    # non-cacheable error. No sessions, personal text or paid requests.
    for method, status, reason in [('GET',405,'method'), ('POST',401,'session')]:
        conn=HTTPSConnection(p.DOMAIN,timeout=35)
        try:
            headers={'User-Agent':'NeonReader-Deployment/1.0 (+https://github.com/Satuo23/Neonreader)',
                     'Cache-Control':'no-cache','Accept-Encoding':'identity','Accept':'application/json'}
            payload=None
            if method=='POST':
                headers.update({'Origin':'https://'+p.DOMAIN,'Content-Type':'application/json','X-Neon-Request':'1'})
                payload=b'{"action":"status"}'
            conn.request(method,'/collision.php',body=payload,headers=headers)
            res=conn.getresponse()
            check(res.status==status)
            check(res.getheader('Content-Type','').split(';')[0].strip().lower()=='application/json')
            check('no-store' in [x.strip().lower() for x in res.getheader('Cache-Control','').split(',')])
            check(res.read(128)==('{"error":"'+reason+'"}').encode('ascii'))
        finally:
            conn.close()
    print('PASS Collision endpoint requires a verified session and disallows caching')


def deploy(files):
    # The same bound is enforced by current() during recovery.
    check(all(0<len(files[n])<=4*1024**2 for n in prior))
    original,temps,attempted={},{},[]
    print('Checking verified FTPS and isolated Neon Reader directory')
    ftp=connect()
    try:
        check(current(ftp,marker)==files[marker])
        for name,base in prior.items():
            data=current(ftp,name)
            if data==files[name]: continue
            check((base is None and data is None) or
                  (base and data is not None and sha256(data).hexdigest()==base))
            original[name]=data
        if original:
            p.verify_mapping(ftp)
            print('Staging and verifying',len(original),'files')
            for name in original:
                temps[name]=stage(ftp,files[name])
            for name in original:
                check(current(ftp,name)==original[name])
        for name in prior:
            if name in original:
                check(current(ftp,name)==original[name])
                attempted.append(name)
                ftp.rename(temps[name],name)
                del temps[name]
            if name=='collision.php':
                check(current(ftp,name)==files[name])
                probe_gateway()
            else:
                web(name,files[name])
        web('',files['index.html'])
        print('PASS Collision, reader and offline worker verified')
    except Exception:
        if attempted:
            print('Restoring the verified pre-release files')
            ftp.close()
            ftp=connect()
            failed=0
            # Remove new links before removing the files they reference.
            for name in reversed(attempted):
                try:
                    now=current(ftp,name)
                    if now==original[name]: continue
                    check(now==files[name])
                    if original[name] is None: ftp.delete(name)
                    else:
                        temps[name]=stage(ftp,original[name])
                        check(current(ftp,name)==files[name])
                        ftp.rename(temps[name],name)
                        del temps[name]
                    check(current(ftp,name)==original[name])
                except Exception: failed+=1
            print('Rollback failures',failed)
        raise
    finally:
        for temp in temps.values():
            try: ftp.delete(temp)
            except Exception: pass
        ftp.close()

if __name__=='__main__':
    try:
        files=p.package()
        check_scope(files)
        deploy(files)
    except Exception as exc:
        # Do not print FTP server replies, connection details or credentials.
        tb=exc.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename==__file__: print('Step',tb.tb_lineno)
            tb=tb.tb_next
        print('Release stopped',type(exc).__name__)
        sys.exit(1)

