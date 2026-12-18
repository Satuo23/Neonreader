"""Bounded upgrade from the verified Neon Reader 9.3 release to Rabbit Holes 9.4."""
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
    'help.js': '4a2dc3132144da21addcee95bd6ef57280e54f237d3867a54b631a3abdfa46b3',
    'library.js': '372d9598e223cb7127e1172fd0f42ed2035b4e0febff7e11af6c9eb479272817',
    'onboarding.js': 'b45421d549186da40825810f8b64e2b85be0e04ee486e04c00d6c9a3f0d2c039',
    'trail.css': 'b451370ed91e9d0785f635d4ab366813cf60f15ec9ac0a2f6b49276a8fb9811d',
    'welcome.html': 'ab3f8632ee09af1e52185ecae8230c9c1bf820afc75b1a2c66d57045d7755114',
    'trail-stories.js': '641d76c48b3709a38b57448515154723a46785bee5ba02e4d81e708a12378b5b',
    'trail-sources.js': '04fecf65d3bae14ca2591a5ede465738ded046fff401ebe9b1182fc24cf29e3c',
    'trail.js': '562afe0a113aa54c389edf7504407075101e681795f7e37aa550df864c30ab34',
    'trail-data.js': '33b17e19ac5b1aa9c162bccb357ea9c9989f1ccd35e7f302ecd511e8b567f68d',
    'invisible.js': 'be43ac54c91b66d61c12c63c0315c4d80963a207e6eb44fe858ec531da21b017',
    'index.html': 'dec9216cdfd786b6dca7acd9c449a76e8ed95d490609cc8a3b610d5e011af429',
    'sw.js': '187dc71ac69606cecbabb9903cbd3449a2cf64136e67d109f8b7f10fdb175d29',
}

def check(ok):
    p.require(ok, 'Check failed')

def check_scope(files):
    # Anything outside the transfer list must be identical to release 9.3.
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

