"""One bounded, idempotent public update from the verified Neon Reader 6.5 build."""
from hashlib import sha256
from http.client import HTTPSConnection
from io import BytesIO
import os
import re
import secrets
import ssl
import sys
import time
import publish as p

# Order matters. The reader cannot link to an incomplete episode and the
# replacement service worker can install only after its dependencies exist.
prior = {
    'originals-1.html': None, 'originals-1.webp': None,
    'studio.css': 'f530daee674706192625c40465b34eb8168871b59aa837661a4cf36f646277ce',
    'studio.js': '156d3ebfa373be9edb7f4c8b5b939c88d0ca68ffa42564bc8fddb625b0cc2240',
    'sw.js': '33f5484ff81903b4297833227ad8f18a14f813b653b24212416708c62f9ee1d0'
}

def check(ok):
    p.require(ok, 'Check failed')

def connect():
    host = os.environ['FTP_SERVER'].strip()
    check(re.fullmatch(r'[a-zA-Z0-9.-]+',host))
    ftp = p.SecureFTP(context=ssl.create_default_context(), timeout=45)
    try:
        ftp.connect(host,21)
        ftp.auth()
        ftp.login(os.environ['FTP_USERNAME'],os.environ['FTP_PASSWORD'])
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
    check(name in prior or name=='index.html')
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
    temp='.neon-originals-'+secrets.token_hex(18)+'.part'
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
        except OSError:
            pass
        finally:
            conn.close()
        if attempt<2: time.sleep(2)
    raise p.Stop('HTTPS verification failed')

def deploy(files):
    original,temps,attempted={},{},[]
    print('Checking verified FTPS and isolated Neon Reader directory')
    ftp=connect()
    try:
        check(current(ftp,'index.html')==files['index.html'])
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
        print('PASS Episode 1, Today and offline reader verified')
    except Exception:
        if attempted:
            print('Restoring the verified pre-release files')
            ftp.close()
            ftp=connect()
            failed=0
            for name in attempted:
                try:
                    now=current(ftp,name)
                    if now==original[name]: continue
                    check(now==files[name])
                    if original[name] is None: ftp.delete(name)
                    else:
                        temps[name]=stage(ftp,original[name])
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
        deploy(p.package())
    except Exception as exc:
        # Do not print FTP server replies, connection details or credentials.
        tb=exc.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename==__file__: print('Step',tb.tb_lineno)
            tb=tb.tb_next
        print('Release stopped',type(exc).__name__)
        sys.exit(1)

