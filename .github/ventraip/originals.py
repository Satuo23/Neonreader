"""Bounded upgrade from the verified Neon Reader 9.4 release to Neon Reader 9.5."""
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
    'help.html': 'd721159a13ac174d1957c3dbd87064d32663550ea1166090d8bc5eb9fc375577',
    'help.js': '59acf78783adb8054e7a29cb31aa7bf69bc248acafb91aeb5658e1c68e346c70',
    'library.css': '89aa4091738a1432096a0f0fa7f8af68b470195dc929738ac3c09d18c5946385',
    'library.js': '372d9598e223cb7127e1172fd0f42ed2035b4e0febff7e11af6c9eb479272817',
    'annotations.js': 'dc65dc4470d50bdf151ff320596152897f8241824933367c4f4d7cefd33fba6c',
    'onboarding.js': 'b45421d549186da40825810f8b64e2b85be0e04ee486e04c00d6c9a3f0d2c039',
    'trail.css': '069ca59fa53f4619cd692b0d9ddb7d3c5ed8141cb329e10b3063fe3efb57ff8e',
    'welcome.html': 'ab3f8632ee09af1e52185ecae8230c9c1bf820afc75b1a2c66d57045d7755114',
    'reader.js': 'd958f8306efc8f363b62cb1ee6b17268b6b125d62e0fdf0f71d104c3670c9b1c',
    'focus.js': '5217931624f97066bee6cf4afb95461b57adc79d4d871b3273cb5032b06d1cc0',
    'invisible.css': '1b65547f59a80e2e573cc9bf4885db96dfd9c69a6d26613e1c476f72ffff83bb',
    'invisible.js': 'be43ac54c91b66d61c12c63c0315c4d80963a207e6eb44fe858ec531da21b017',
    'trail.js': 'd725357908471110c5b17769690bed842a1a2aa8f93913f6969fc3c28100256e',
    'index.html': 'dec9216cdfd786b6dca7acd9c449a76e8ed95d490609cc8a3b610d5e011af429',
    'sw.js': '058cf14c26dc2bf2025c94b9f34217d27b1ad9fa15f6f5986db4745160ec3858',
}

def check(ok):
    p.require(ok, 'Check failed')

def check_scope(files):
    # Anything outside the transfer list must be identical to release 9.4.
    # This prevents silently skipping a changed asset when upgrading the PWA.
    unchanged=''.join(sha256(files[n]).hexdigest()+'  '+n+'\n'
                      for n in sorted(files.keys()-prior.keys()))
    check(sha256(unchanged.encode('ascii')).hexdigest()==
          '33c1ffd811026aea5912e2011aabf24b2d448b9d6c1a6ff64cef4ef67a1b0a46')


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

