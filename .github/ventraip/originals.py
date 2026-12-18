"""Bounded upgrade from the verified Neon Reader 8.4 release to Rabbit Holes 9.0."""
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
    'portal.webp': None,
    'trail.css': None,
    'trail-sources.js': None,
    'trail-data.js': None,
    'trail.js': None,
    'cards/interface.css': '5252c7c3aadc74a525e896f4c8722149009db11b2f9ffc30c5de1ae8c4329c47',
    'cards/interface.js': '93506172a22cbf1fa22ba124dfae7295af45bc547052ebdf394996f8ebc17c46',
    'collision.js': 'b73c741968483787b10a957f07ab8e441f4ec4e330a4ae23553471664d945674',
    'concepts.js': 'be4a69273e2ce16438d0748a24ba2c9c7e4e2b17048d4cb24fc90ac108d36fc0',
    'help.html': '968f2771673a5258dc17d09b0486517d9126c6b981e6f5587d166309d0338061',
    'help.js': 'fa4feb377ee12d451f37b4e0ed24ba703430517fec1534e75554bea3664fd130',
    'library.js': 'cf181e32c774d5dba89976063bdfd90f2bf92795db1ff95b33a5bf8ca435f3e5',
    'neon-reader-chrome.zip': '53b01c9b4aad1d20b4a2de30afdcbac178d874a8781bf709a76e9bb3c31786ea',
    'onboarding.js': '1344c34e602c0bcbe2690a7f1a83e95fbb7de6774283133b7fbf93579e63bbdd',
    'read-later.js': '582b1f1f8cb0f167f66fbe75c944f7625932782adcad3a4c4292594e27d70187',
    'reader.js': '111cd6f03cb59252237efa3321402b16fcd162bdfce992088226daad39423840',
    'studio.js': '316ebbe360561dcc01018a7468286913092ad97478b2a42d79b4fd9552f8e88d',
    'welcome.html': '8e96c3adf5ff137469a12d72a25c4ad72c734c9df28b910e880996c3b9ec8bc5',
    'app.js': '00254934759ce103b06d299ff4e28dfd3f3c7995a12d78d2ca1d9f322a039c82',
    'index.html': '68249a9832d4c8d4f019255107bd1f47f29ecabdab241d7560840f23db0b70c6',
    'sw.js': '33fa75e11577d952076e7c03679d1e9cf19fc804388ec75ef3e562fce9924879',
}

def check(ok):
    p.require(ok, 'Check failed')

def check_scope(files):
    # Anything outside the transfer list must be identical to release 8.4.
    # This prevents silently skipping a changed asset when upgrading the PWA.
    unchanged=''.join(sha256(files[n]).hexdigest()+'  '+n+'\n'
                      for n in sorted(files.keys()-prior.keys()))
    check(sha256(unchanged.encode('ascii')).hexdigest()==
          '333216ef45814e6f21213f39b31d0dcc693ccea3fc074efa5749dfb10151a466')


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
        print('PASS Rabbit Holes, navigation and offline worker verified')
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

