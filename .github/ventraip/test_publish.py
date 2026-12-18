"""No real hosts, servers or secrets are used by these deployment tests."""
import contextlib
import ftplib
import io
import os
from pathlib import PurePosixPath
import ssl
import unittest
from unittest.mock import patch

import publish as p


class Server:
    def __init__(self):
        self.entries = {'index.php': b'main site', 'public_html': None,
                        'public_html/index.php': b'main site', 'public_html/' + p.DOMAIN: None}
        self.target = 'public_html/' + p.DOMAIN
        self.work = ''
        self.writes = []
        self.closed = self.secure = self.logged_in = self.tls = False
        self.bad_cert = self.shared = self.wrong = self.damage = False

    def connect(self, host, port):
        assert port == 21 and host == 'ftp.example.test'

    def auth(self):
        if self.bad_cert:
            raise ssl.SSLCertVerificationError('fixture')
        self.tls = True

    def login(self, user, password):
        assert self.tls
        self.logged_in = True

    def prot_p(self):
        assert self.logged_in
        self.secure = True

    def close(self):
        self.closed = True

    def pwd(self):
        return '/' + self.work

    def cwd(self, path):
        assert self.secure and self.entries[path] is None
        self.work = path

    def path(self, name):
        return str(PurePosixPath(self.work) / name)

    def mlsd(self, path):
        assert self.secure
        for key, data in self.entries.items():
            if str(PurePosixPath(key).parent) == self.path(path):
                yield PurePosixPath(key).name, {'type': 'dir' if data is None else 'file'}

    def voidcmd(self, cmd):
        assert cmd == 'TYPE I'

    def size(self, name):
        if self.path(name) not in self.entries:
            raise ftplib.error_perm('550 missing')
        return len(self.entries[self.path(name)])

    def write(self, name, data):
        assert self.secure and self.work == self.target
        assert self.path(name) not in self.entries
        self.entries[self.path(name)] = data
        self.writes.append(name)

    def mkd(self, name):
        self.write(name, None)

    def storbinary(self, cmd, infile):
        assert cmd.startswith('STOR ')
        self.write(cmd[5:], infile.read())

    def retrbinary(self, cmd, consume):
        assert cmd.startswith('RETR ')
        body = self.entries[self.path(cmd[5:])]
        consume(body[:3])
        consume(body[3:] + (b'!' if self.damage else b''))

    def rename(self, before, after):
        self.write(after, self.entries.pop(self.path(before)))

    def delete(self, name):
        assert name.startswith('neon-check-') or name.endswith('.part')
        del self.entries[self.path(name)]

    def web(self, host, url):
        assert host in (p.MAIN, p.DOMAIN)
        name = url.split('?')[0] or 'index.html'
        if self.wrong or (host == p.MAIN and not self.shared):
            return 404, b''
        if name in ('account.php', 'collision.php'):
            return 405, b'{"error":"method"}'
        data = self.entries.get(self.target + '/' + name)
        return (200, data) if data else (403, b'')


class PublishTests(unittest.TestCase):
    def setUp(self):
        self.srv = Server()
        self.before = self.srv.entries.copy()
        self.enterContext(patch.dict(os.environ, FTP_SERVER='ftp.example.test',
                                     FTP_USERNAME='fixture', FTP_PASSWORD='dummy'))
        self.enterContext(patch.object(p, 'SecureFTP', return_value=self.srv))
        self.enterContext(patch.object(p, 'web', side_effect=self.srv.web))
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))

    def test_no_secrets(self):
        del os.environ['FTP_PASSWORD']
        with self.assertRaises(p.Stop):
            p.run('publish')
        self.assertFalse(self.srv.tls)

    def test_tls_fails_before_authentication(self):
        self.srv.bad_cert = True
        with self.assertRaisesRegex(p.Stop, 'certificate'):
            p.run('publish')
        self.assertFalse(self.srv.logged_in)
        self.assertTrue(self.srv.closed)

    def test_no_root_fallback(self):
        self.srv.entries.pop(self.srv.target)
        with self.assertRaisesRegex(p.Stop, 'exactly one'):
            p.run('publish')
        self.assertFalse(self.srv.writes)

    def test_ambiguous_folders(self):
        self.srv.entries['neon-reader-site'] = None
        with self.assertRaisesRegex(p.Stop, 'exactly one'):
            p.run('publish')
        self.assertFalse(self.srv.writes)

    def test_unknown_remote_content(self):
        self.srv.entries[self.srv.target + '/index.php'] = b'other site'
        with self.assertRaisesRegex(p.Stop, 'Unexpected content'):
            p.run('publish')
        self.assertFalse(self.srv.writes)

    def test_existing_modified_file(self):
        self.srv.entries[self.srv.target + '/index.html'] = b'custom'
        with self.assertRaisesRegex(p.Stop, 'differs'):
            p.run('publish')
        self.assertFalse(self.srv.writes)

    def test_read_only(self):
        p.run('check')
        self.assertTrue(self.srv.secure and self.srv.closed)
        self.assertFalse(self.srv.writes)

    def test_same_website_as_main_domain(self):
        self.srv.shared = True
        with self.assertRaisesRegex(p.Stop, 'shared main'):
            p.run('publish')
        self.assertEqual(self.srv.entries, self.before)

    def test_wrong_website(self):
        self.srv.wrong = True
        with self.assertRaisesRegex(p.Stop, 'subdomain did not serve'):
            p.run('publish')
        self.assertEqual(self.srv.entries, self.before)

    def test_reject_damage(self):
        self.srv.damage = True
        with self.assertRaisesRegex(p.Stop, 'integrity'):
            p.run('publish')
        self.assertFalse(any(data is not None and path.startswith(self.srv.target+'/')
                             for path, data in self.srv.entries.items()))

    def test_catalogue_loaded_before_reading_and_app(self):
        files = p.package()
        scripts = [b'trail-stories.js', b'trail-data.js', b'trail-sources.js', b'trail.js',
                   b'invisible.js', b'app.js']
        positions = [files['index.html'].index(b'src="' + script + b'"') for script in scripts]
        self.assertEqual(positions, sorted(positions))
        self.assertIn(b'neon-reader-v9.3-investigations-2', files['sw.js'])

    def test_complete_deploy_and_resume(self):
        p.run('publish')
        self.assertEqual(self.srv.writes[-1], 'index.html')
        for dependency in ('collision-sources.js', 'galaxy.js', 'cards/review.js', 'cards/backup.js',
                           'invisible.js', 'invisible.css', 'annotations.js', 'reader.js', 'immersion.js',
                           'trail-stories.js', 'trail-data.js', 'trail-sources.js', 'trail.js', 'trail.css', 'portal.webp'):
            self.assertLess(self.srv.writes.index(dependency), self.srv.writes.index('sw.js'))
        for name, data in p.package().items():
            self.assertEqual(self.srv.entries[self.srv.target+'/'+name], data)
        for key, value in self.before.items():
            self.assertEqual(self.srv.entries[key], value)
        self.srv.work = ''
        self.srv.writes = []
        p.run('publish')
        self.assertEqual(len(self.srv.writes), 1)  # Only a temporary mapping check
        self.assertTrue(self.srv.writes[0].startswith('neon-check-'))

    def test_preserve_hosting_configuration(self):
        self.srv.entries[self.srv.target + '/.htaccess'] = b'hosting rules'
        self.srv.entries[self.srv.target + '/other.txt'] = b'keep'
        before = self.srv.entries.copy()
        p.run('publish')
        for key, value in before.items():
            self.assertEqual(self.srv.entries[key], value)
        self.assertNotIn('.htaccess', self.srv.writes)

    def test_direct_child(self):
        self.srv.entries.pop(self.srv.target)
        self.srv.target = p.DOMAIN
        self.srv.entries[p.DOMAIN] = None
        p.run('publish')
        self.assertEqual(self.srv.writes[-1], 'index.html')


if __name__ == '__main__':
    unittest.main()
