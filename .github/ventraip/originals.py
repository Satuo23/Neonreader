"""Bounded upgrade from the verified Neon Reader 8.3 release to Galaxy 8.4."""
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

# Both private-service entry points are read-only. Install new dependencies
# before linking them, then update the worker last so its full shell is ready.
markers = ('account.php','collision.php')
prior = {
    'collision-sources.js': None,
    'collision.css': '2ef8d2ffb7cf64295ae2657cc07b9d7cde12ae6cc7db79267a6dbe7609335a5a',
    'galaxy.css': 'a1d4486b8ac797df4f31d52b423d543c3b578219cf6f936527c647217fce929b',
    'library.css': '43d3b5ca1c99d8f71b27c48722eb2d44e3cece5edf992110a7481b440ceb36c7',
    'find.css': '948d2dfd98b5522bf06f69c3f622cce5bdb86a34ce0b647d6b5d470b3d884683',
    'cards/backup.js': 'bfa428cffd6883749d7de4e6c3c86cfe1af93b971a7d2ce26a45f713d0d517fa',
    'cards/review.js': '7ee2a9d4e39f1624ce70e56cf27c73dc2cebd900781cb29cbaf4a80b18869106',
    'collision.js': '1d9663b4372e35f415d2055e985887fa265517a58776e959ef77ce3be1679cda',
    'concepts.js': '52b76688fb4fc45f94673907b74484810416a25fe60fac887b61d1b7f1586bb9',
    'article-study.js': 'cc58fd82546355b5b1093b744e7a97c3962bd1e52602d77d0cf1e57689d632d9',
    'library.js': '2a657dc319f5a464a03da08ac219d223fa830e6bf35467598484b477de8bad42',
    'annotations.js': '487dba4cfa60036e9c572a4618343f87526e342876798850f7ec6c8069bd4a60',
    'find.js': 'af11c796adad7271bb2a74b2a34818a2d9b7f5573833b72c3be836b12c4f5ebf',
    'universe.js': '82b8327e56701ae03af691305331c69505b0f6d06baf5ad4c21e796a56b561ae',
    'galaxy.js': '9ac8cfe9e892c921f0bd00bc010bfed2fbefa2e88c36491f7b320bbf8c0f3ebc',
    'neon-reader-chrome.zip': 'de130d9da5365abe4abdaf8e052798c2c522f98dc0a03d5a498dfba86b94b33c',
    'help.js': '745e3d5ca65225d363aac18ed72f98af9a5efe0b14a74ade335b52b2eb94d3a5',
    'onboarding.js': '39f16f6af6f43f62a8950eef8ab040b70870de3c00adb79d3323fba5e722630a',
    'help.html': '4d4b20d663e93d04f1e97dd60eb942fa7abf86a2f39119d34620942056618f7a',
    'welcome.html': '286cdaf1ea50f2126640464994b2f4b7639ac5c2e163ce626f65c4d568ec7f4c',
    'index.html': '457d18e6307575a7231bdc12b44549f62e91e68a5a555f5770c4220b7bc21952',
    'sw.js': 'a95736e0d4549a8332c4ed7411383d4626bebf02bc08c5e0b0ddcb34226886e0',
}

def check(ok):
    p.require(ok, 'Check failed')

def check_scope(files):
    # Anything outside the transfer list must be identical to release 8.3.
    # This prevents silently skipping a changed asset when upgrading the PWA.
    unchanged=''.join(sha256(files[n]).hexdigest()+'  '+n+'\n'
                      for n in sorted(files.keys()-prior.keys()))
    check(sha256(unchanged.encode('ascii')).hexdigest()==
          '9c4caa1e7e8a7650e887e58040d359bded9b98c32d25cac9e0a5003c2a44761c')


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
    check(name in prior or name in markers)
    entries=p.list_types(ftp)
    leaf=name
    if '/' in name:
        # Only the two reviewed card codecs may live below the site root.
        # Reject any directory alias or link before reading or replacing them.
        check(name in ('cards/backup.js','cards/review.js'))
        check(entries.get('cards')=='dir')
        check(all(n=='cards' or n.lower()!='cards' for n in entries))
        entries=p.list_types(ftp,'cards')
        leaf=name.split('/')[1]
    check(all(n==leaf or n.lower()!=leaf for n in entries))
    if leaf not in entries:
        return None
    check(entries[leaf]=='file')
    out=BytesIO()
    def consume(data):
        check(out.tell()+len(data)<=4*1024**2)
        out.write(data)
    ftp.retrbinary('RETR '+name,consume)
    return out.getvalue()

def stage(ftp,data):
    temp='.neon-galaxy-'+secrets.token_hex(18)+'.part'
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
        for marker in markers:
            check(current(ftp,marker)==files[marker])
        probe_gateway()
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
            web(name,files[name])
        web('',files['index.html'])
        print('PASS Galaxy, Collision and offline worker verified')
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

