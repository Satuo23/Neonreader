"""Install the reviewed Neon Reader build in an isolated cPanel subdirectory.

The FTP account starts in a shared parent. Never write to that parent, change
directory into arbitrary server-provided paths, or mirror/delete unrelated data.
"""
from ftplib import FTP_TLS, FTP, all_errors, error_perm
from hashlib import sha256
from http.client import HTTPSConnection, HTTPException
from io import BytesIO
from pathlib import Path, PurePosixPath
import os
import re
import secrets
import socket
import ssl
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DOMAIN = 'neon.23transfer.com'
MAIN = '23transfer.com'
FOLDERS = (DOMAIN, 'neon-reader-site')
IGNORED = {'.well-known', 'cgi-bin', '.ftpquota', 'error_log'}
PRIORITY = {'account.php': 1, 'collision.php': 1, 'cards/index.html': 2, 'welcome.html': 2,
            'help.html': 2, 'sw.js': 3, 'index.html': 4}


class Stop(Exception):
    """Only fixed, non-sensitive messages may be displayed in public CI."""


def require(condition, message):
    if not condition:
        raise Stop(message)


def package():
    files = {}
    for line in (HERE / 'site.sha256').read_text().splitlines():
        digest, name = line.split('  ', 1)
        parts = name.split('/')
        safe = name == '.htaccess' or all(re.fullmatch(r'[A-Za-z0-9_-][a-zA-Z0-9_.-]*', part) for part in parts)
        require(safe and name not in files, 'Invalid release path.')
        require(len(parts) == 1 or '/'.join(parts[:-1]) in
                ('cards', 'cards/assets', 'courses', 'vendor/readability'), 'Unexpected release folder.')
        require(name in ('.htaccess', 'account.php', 'collision.php', 'neon-reader-chrome.zip')
                or Path(name).suffix in ('.css', '.js', '.html', '.webmanifest', '.png',
                    '.woff2', '.webp', '.md', '.txt'), 'Unexpected release file.')
        path = ROOT / name
        require(path.resolve() == path and path.is_file(), 'Release file missing or linked.')
        files[name] = path.read_bytes()
        require(sha256(files[name]).hexdigest() == digest, 'Public file checksum mismatch.')
    required = set(PRIORITY) | {'originals-1.html', 'originals-1.webp', 'memory-ferry.html',
                                'ferry.webp', 'studio.css', 'studio.js', 'library.js',
                                'onboarding.js', 'help.js', 'app.js', 'account-api.js',
                                'collision.js', 'collision.css', 'collision-sources.js',
                                'invisible.js', 'invisible.css', 'annotations.js', 'reader.js', 'immersion.js',
                                'trail-stories.js', 'trail-data.js', 'trail-sources.js', 'trail.js', 'trail.css', 'portal.webp',
                                'galaxy.js', 'galaxy.css', 'cards/backup.js', 'cards/review.js'}
    require(len(files) == 102 and required <= files.keys(), 'Incomplete public package.')
    require(b'https://neon.23transfer.com' in files['account-config.js'], 'Wrong account host.')
    require(b"const cacheName = 'neon-reader-v9.3-investigations-2'" in files['sw.js'],
            'Wrong offline shell version.')
    scripts = re.findall(rb'<script defer src="([^"]+)">', files['index.html'])
    chain = [b'trail-stories.js', b'trail-data.js', b'trail-sources.js', b'trail.js',
             b'invisible.js', b'app.js']
    require([path for path in scripts if path in chain] == chain,
            'Investigation script order changed.')
    print('PASS 102 approved public files verified. No private service or database files included.')
    return files


class SecureFTP(FTP_TLS):
    # cPanel servers can require the protected data channel to re-use the
    # authenticated control connection's TLS session.
    def ntransfercmd(self, cmd, rest=None):
        require(self._prot_p and isinstance(self.sock, ssl.SSLSocket), 'Private FTP channel required.')
        raw, size = FTP.ntransfercmd(self, cmd, rest)
        try:
            return self.context.wrap_socket(raw, server_hostname=self.host, session=self.sock.session), size
        except Exception:
            raw.close()
            raise


def web(host, path):
    # Direct connections only. Do not follow a redirect to another domain.
    conn = HTTPSConnection(host, timeout=18, context=ssl.create_default_context())
    try:
        conn.request('GET', '/' + path, headers={"User-Agent":"NeonReader-Deployment/1.0 (+https://github.com/Satuo23/Neonreader)", "Accept":"text/html, */*", 'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity'})
        response = conn.getresponse()
        return response.status, response.read(512 * 1024)
    finally:
        conn.close()


def list_types(ftp, path=''):
    return {name: facts.get('type', '').lower() for name, facts in ftp.mlsd(path)
            if name not in ('.', '..')}


def select_folder(ftp):
    # Resolve only literal, direct children. A symlink cannot be a candidate.
    roots = list_types(ftp)
    matches = [d for d in FOLDERS if roots.get(d) == 'dir']
    if roots.get('public_html') == 'dir':
        inside = list_types(ftp, 'public_html')
        matches.extend('public_html/' + d for d in FOLDERS if inside.get(d) == 'dir')
    require(len(matches) == 1, 'Expected exactly one Neon subfolder under the FTP home or public_html. Check cPanel Domains and FTP Accounts.')
    before = ftp.pwd()
    ftp.cwd(matches[0])
    require(ftp.pwd().rstrip('/') == before.rstrip('/') + '/' + matches[0],
            'The FTP working directory differs from the expected Neon subfolder.')


def check_existing(ftp, files):
    directories = {str(parent) for name in files for parent in PurePosixPath(name).parents
                   if str(parent) != '.'}
    pending = set(files)
    missing = set(directories)

    def visit(prefix=''):
        entries = list_types(ftp, prefix)
        for name, kind in entries.items():
            if not prefix and name in IGNORED:
                continue
            path = prefix + '/' + name if prefix else name
            # Preserve cPanel-managed directives and any unrelated files.
            # Never read their contents or include them in the public build.
            if path == '.htaccess':
                require(kind == 'file', 'Unexpected configuration link.')
                pending.discard(path)
                print('PASS Preserving existing cPanel web configuration.')
                continue
            if path not in directories and path not in files:
                require(not (name.lower().startswith(('index.', 'default.', 'wp-'))
                             or name.lower() in {'.git', 'neon-reader-private', 'config.php'}
                             or path.lower() in files or path.lower() in directories),
                        'Unexpected content in destination. Review the web root.')
                continue
            if path in directories and kind == 'dir':
                missing.remove(path)
                visit(path)
            else:
                require(kind == 'file' and path in files, 'Unexpected content in destination. Check the subdomain document root before publishing.')
                verify_remote(ftp, path, files[path], 'An existing file differs. Back up and review the destination. No files have been replaced.')
                pending.remove(path)
    visit()
    # Some FTP servers omit dotfiles from directory listings.
    if '.htaccess' in pending:
        ftp.voidcmd('TYPE I')
        try:
            ftp.size('.htaccess')
        except error_perm as error:
            require(str(error).startswith('550'), 'Unable to check server configuration.')
        else:
            print('PASS Preserving existing hidden web configuration.')
            pending.remove('.htaccess')
    return pending, missing


def verify_remote(ftp, path, expected, reason):
    offset = 0
    def compare(chunk):
        nonlocal offset
        require(chunk == expected[offset:offset + len(chunk)], reason)
        offset += len(chunk)
    ftp.retrbinary('RETR ' + path, compare)
    require(offset == len(expected), reason)


def verify_mapping(ftp):
    # This short-lived text file contains random bytes only. No website files
    # are sent until HTTPS proves that the address serves this exact directory.
    name = 'neon-check-' + secrets.token_hex(16) + '.txt'
    nonce = secrets.token_hex(32).encode('ascii')
    ftp.storbinary('STOR ' + name, BytesIO(nonce))
    try:
        require(web(DOMAIN, name) == (200, nonce), 'The subdomain did not serve the test file. Verify the document root, DNS and HTTPS.')
        status, body = web(MAIN, name)
        require(status < 500 and nonce not in body, 'Unable to rule out a shared main website root.')
    finally:
        ftp.delete(name)
    print('PASS The subdomain serves the temporary file and the main website does not. Test file removed.')


def install(ftp, files, pending, missing):
    for directory in sorted(missing, key=lambda p: (p.count('/'), p)):
        ftp.mkd(directory)
    # Allow interrupted first installs to resume. Existing matching files are
    # skipped. Do not replace changed files or remove old server content.
    for name in sorted(pending, key=lambda p: (PRIORITY.get(p, 0), p)):
        parent = str(PurePosixPath(name).parent)
        temp = str(PurePosixPath(parent) / ('.neon-' + secrets.token_hex(16) + '.part'))
        ftp.storbinary('STOR ' + temp, BytesIO(files[name]))
        try:
            verify_remote(ftp, temp, files[name], 'Upload integrity check failed.')
            ftp.rename(temp, name)
        except Exception:
            ftp.delete(temp)
            raise
    print('PASS Upload checks completed. Uploaded', len(pending), 'and preserved', len(files)-len(pending), 'existing files.')


def smoke(files):
    for path, expected in (('', 'index.html'), ('sw.js', 'sw.js'), ('account-config.js', 'account-config.js')):
        status, data = web(DOMAIN, path + '?nr=' + secrets.token_hex(6))
        require(status == 200 and data == files[expected], 'Upload finished but HTTPS content did not match. Check the document root and any caches.')
    for endpoint in ('account.php', 'collision.php'):
        status, body = web(DOMAIN, endpoint)
        require(status == 405 and body == b'{"error":"method"}',
                'Site uploaded. Verify PHP support on the subdomain before configuring sign-in.')
    print('PASS Live reader, service worker, account host and PHP response verified. Configure the private service separately.')


def run(mode):
    require(mode in ('check', 'publish'), 'Choose check or publish.')
    files = package()
    host = os.getenv('FTP_SERVER', '').strip()
    user = os.getenv('FTP_USERNAME', '')
    password = os.getenv('FTP_PASSWORD', '')
    require(host and user and password, 'Set FTP_SERVER, FTP_USERNAME and FTP_PASSWORD in GitHub Actions secrets.')
    require(re.fullmatch(r'[a-zA-Z0-9.-]+', host) and not any(c in user+password for c in '\r\n'),
            'Use the secure FTP hostname only. Check secrets for line breaks.')
    ftp = SecureFTP(context=ssl.create_default_context(), timeout=30)
    stage = 'FTP connection'
    try:
        ftp.connect(host, 21)
        stage = 'FTP certificate check'
        ftp.auth()
        stage = 'FTP login'
        ftp.login(user, password)
        stage = 'encrypted directory check'
        ftp.prot_p()
        select_folder(ftp)
        stage = 'read-only destination review'
        pending, missing = check_existing(ftp, files)
        stage = 'subdomain HTTPS check'
        status, _ = web(DOMAIN, '')
        require(status in (200, 403, 404), 'The subdomain must serve HTTPS directly without a redirect or server error.')
        print('PASS Encrypted login, isolated directory and HTTPS checks.')
        if mode == 'check':
            print('Read-only check complete. No server files changed.')
            return
        stage = 'temporary subdomain mapping check'
        verify_mapping(ftp)
        stage = 'public file installation'
        install(ftp, files, pending, missing)
        stage = 'live website verification'
        smoke(files)
    except ssl.SSLCertVerificationError:
        if stage == 'FTP certificate check':
            raise Stop('FTP certificate validation failed. Use the FTP Hostname from VIPcontrol in FTP_SERVER.')
        raise Stop('Certificate verification failed during ' + stage + '. Check TLS settings.')
    except socket.gaierror:
        raise Stop('DNS lookup failed during ' + stage + '.')
    except all_errors + (HTTPException,):
        raise Stop('Connection or server error during ' + stage + '. Check cPanel settings and retry.')
    finally:
        ftp.close()


if __name__ == '__main__':
    try:
        run(sys.argv[1] if len(sys.argv) == 2 else '')
    except Stop as error:
        sys.exit('STOP ' + str(error))
    except Exception:
        # This repository is public. Never log server replies or credentials.
        sys.exit('STOP Unexpected failure. Check the release files and server settings.')
