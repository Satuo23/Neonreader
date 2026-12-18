"""Bounded upgrade from the verified Neon Reader 9.2 release to Rabbit Holes 9.3."""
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
    'help.html': '334e489ed601d61f457bc21048b84a77e41617ea2095303ff75fa93b15039812',
    'help.js': 'f134a3ea3a87deff08b4d359055a3a0d1344763ebeff22de47912980c06c3ab9',
    'library.js': '708d9aa1abff90af3e53f7ba046b7534e02b39ff6846b4e94d6748948351ca71',
    'onboarding.js': '63247c602f28120f1814d2ff22ad7b43d3a12cf9ad225343e0a8ae844c95c9b0',
    'trail.css': 'a1552a67a7e4d1a9b91aa3b05868b4355d4e28f3d8f643c63c5a64411c53f879',
    'welcome.html': '3cc106efceef0284599fdff9fe162d100e28a5447a388fec56ad4eebc8b1020b',
    'trail-stories.js': '1d2f1aa5931f22966c91b3ff14d432b85407279e25fc6a29473dad01bfb3fbd0',
    'trail-sources.js': '1fda5e8612778f5ba5d85d59426c47b2cc292f5a393f04eba53258840fcc8bf8',
    'trail.js': 'f9242719168b8e88942279c2df729a87c9706e69caf2459de46c4f393f147bea',
    'trail-data.js': '8fcda32c0e37279d5474af058c9e0c8bfd037f8658add9e0801608c90f310d05',
    'invisible.js': '58637db4d6bf0a87b88be24d3f53d779b97b1688011dd9534ab7847cef78f583',
    'index.html': '3729d0bead1df800ff7d26066c40c4abb342b0dd4bd4baa252c26987c080df78',
    'sw.js': 'b64e7be1b4c371e5582e3633a3f1b8460a6ef9b741c6bef865bfeb62e348dfb2',
}

def check(ok):
    p.require(ok, 'Check failed')

def check_scope(files):
    # Anything outside the transfer list must be identical to release 9.2.
    # This prevents silently skipping a changed asset when upgrading the PWA.
    unchanged=''.join(sha256(files[n]).hexdigest()+'  '+n+'\n'
                      for n in sorted(files.keys()-prior.keys()))
    check(sha256(unchanged.encode('ascii')).hexdigest()==
          '24a39608f5e785e20a46acdd4af93659ad44941407fc9f95543922ba157ce4fd')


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
        # Only reviewed card assets may live below the site root.
        # Reject any directory alias or link before reading or replacing them.
        check(name in ('cards/interface.js','cards/interface.css','cards/cards.js',
                       'cards/index.html','cards/cards.css','cards/theme.css',
                       'cards/backup.js','cards/review.js','cards/words.js'))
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
        print('PASS Rabbit Holes, personal investigations and offline worker verified')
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

