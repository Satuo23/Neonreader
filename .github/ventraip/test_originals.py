"""No network. Verify scoped updates, retry, conflict refusal and rollback."""
from hashlib import sha256
import contextlib
import io
import os
import ssl
import unittest
from unittest.mock import Mock, patch
import originals as release
import publish as p
from test_publish import Server

class GalaxyTests(unittest.TestCase):
    def setUp(self):
        s=self.s=Server()
        s.work=s.target
        s.secure=True
        self.files={name:(name+' updated').encode() for name in [*release.prior,*release.markers]}
        self.key=lambda name:s.target+'/'+name
        s.entries[self.key('memory-ferry.html')]=b'keep episode two'
        s.entries[self.key('.htaccess')]=b'preserve this'
        s.entries[self.key('originals-1.html')]=b'keep episode one'
        s.entries[self.key('cards')]=None
        for name in release.markers:
            s.entries[self.key(name)]=self.files[name]
        self.enterContext(patch.dict(release.prior,{}))
        for name,h in release.prior.items():
            if h is not None:
                old=(name+' before').encode()
                s.entries[self.key(name)]=old
                release.prior[name]=sha256(old).hexdigest()
        self.before=s.entries.copy()
        self.enterContext(patch.object(release,'connect',return_value=s))
        self.enterContext(patch.object(p,'web',side_effect=s.web))
        self.moves=[]
        def move(a,b):
            assert b in release.prior
            self.moves.append(b)
            s.entries[self.key(b)]=s.entries.pop(self.key(a))
        s.rename=move
        delete_temp=s.delete
        def remove(name):
            if name=='collision-sources.js':
                self.assertNotIn(self.key(name),self.before)
                self.assertEqual(s.entries.pop(self.key(name)),self.files[name])
            else: delete_temp(name)
        s.delete=remove
        self.probe=self.enterContext(patch.object(release,'probe_gateway'))
        self.web=self.enterContext(patch.object(release,'web',side_effect=self.checkWeb))
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))

    def checkWeb(self,name,data):
        self.assertEqual(self.s.web(p.DOMAIN,name),(200,data))

    def test_scoped_idempotent(self):
        release.deploy(self.files)
        expected=self.before.copy()
        expected.update({self.key(n):value for n,value in self.files.items()})
        self.assertEqual(self.s.entries,expected)
        self.assertEqual(self.moves, [
            'collision-sources.js','collision.css','galaxy.css','library.css','find.css',
            'cards/backup.js','cards/review.js','collision.js','concepts.js','article-study.js',
            'library.js','annotations.js','find.js','universe.js','galaxy.js','neon-reader-chrome.zip',
            'help.js','onboarding.js','help.html','welcome.html','index.html','sw.js'])
        self.probe.assert_called_once()
        self.assertNotIn('collision.php',[call.args[0] for call in self.web.call_args_list])
        self.assertEqual(self.web.call_args_list[-2].args[0],'sw.js')
        self.s.writes.clear()
        release.deploy(self.files)
        self.assertEqual(self.s.writes,[])

    def test_rollback_including_worker(self):
        def fail(name,data):
            if name=='sw.js': raise p.Stop()
        self.web.side_effect=fail
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertEqual(self.s.entries,self.before)
        # A new helper is removed. The earlier JS, nested card files and ZIP
        # are restored in the opposite order to installation.
        self.assertEqual(self.moves[len(release.prior):],
                         [name for name in reversed(release.prior) if release.prior[name]])

    def test_reject_changes_outside_scope(self):
        files=p.package()
        release.check_scope(files)
        files['app.js']+=b'// unplanned change'
        with self.assertRaises(p.Stop): release.check_scope(files)

    def test_reject_unexpected_private_service(self):
        for marker in release.markers:
            self.s.entries=self.before.copy()
            self.s.entries[self.key(marker)]=b'unexpected bridge'
            with self.assertRaises(p.Stop): release.deploy(self.files)
            self.assertFalse(self.s.writes)

    def test_cards_parent_and_exact_names(self):
        for path,entry in [('cards',b'not a folder'),('Cards',None),
                           ('cards/Backup.js',b'alias'),('cards/review.js',None)]:
            with self.subTest(path=path):
                self.s.entries=self.before.copy()
                self.s.entries[self.key(path)]=entry
                with self.assertRaises(p.Stop): release.deploy(self.files)
                self.assertFalse(self.s.writes)

    def test_unlisted_paths_are_never_read(self):
        for path in ['cards/index.html','cards/../account.php','config.php','.htaccess','cards']:
            with self.assertRaises(p.Stop): release.current(self.s,path)
        self.assertFalse(self.s.writes)

    def test_reject_open_gateway_before_assets(self):
        self.probe.side_effect=p.Stop()
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertFalse(self.moves)
        self.assertFalse(self.s.writes)
        self.assertEqual(self.s.entries,self.before)
        self.web.assert_not_called()


    def test_resume_preserves_a_verified_prior_step(self):
        self.s.entries[self.key('collision.css')]=self.files['collision.css']
        before=self.s.entries.copy()
        def fail(name,data):
            if name=='index.html': raise p.Stop()
        self.web.side_effect=fail
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertNotIn('collision.css',self.moves)
        self.assertNotIn('sw.js',self.moves)
        self.assertEqual(self.s.entries,before)

    def test_missing_or_conflicting_files(self):
        for name in release.prior:
            with self.subTest(name=name):
                self.s.entries=self.before.copy()
                if release.prior[name] is None:
                    self.s.entries[self.key(name)]=b'unrelated file'
                else:
                    del self.s.entries[self.key(name)]
                with self.assertRaises(p.Stop): release.deploy(self.files)
                self.assertFalse(self.s.writes)

    def test_change_during_rollback_is_preserved(self):
        def fail(name,data):
            if name=='index.html':
                self.s.entries[self.key('cards/review.js')]=b'external edit'
                raise p.Stop()
        self.web.side_effect=fail
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.before[self.key('cards/review.js')]=b'external edit'
        self.assertEqual(self.s.entries,self.before)

    def test_corrupt_transfer_does_not_activate(self):
        send=self.s.storbinary
        def corrupt(cmd,infile):
            send(cmd,infile)
            if cmd.endswith('.part'):
                self.s.entries[self.key(cmd[5:])]+=b'!'
        self.s.storbinary=corrupt
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertTrue(any(name.endswith('.part') for name in self.s.writes))
        self.assertFalse(self.moves)
        self.assertEqual(self.s.entries,self.before)

    def test_conflict(self):
        self.s.entries[self.key('cards/review.js')]=b'external edit'
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertFalse(self.s.writes)

    def test_wrong_site(self):
        self.s.shared=True
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertEqual(self.s.entries,self.before)


class TransportTests(unittest.TestCase):
    def setUp(self):
        self.server=Server()
        self.enterContext(patch.dict(os.environ,FTP_SERVER='ftp.example.test',
                                     FTP_USERNAME='fixture',FTP_PASSWORD='dummy'))
        self.ftp=self.enterContext(patch.object(p,'SecureFTP',return_value=self.server))

    def test_no_shared_root_or_nested_fallback(self):
        with self.assertRaises(p.Stop): release.connect()
        self.assertEqual(self.server.work,'')
        self.assertFalse(self.server.writes)
        self.assertTrue(self.server.closed)

    def test_ftps_directory(self):
        self.server.entries[p.DOMAIN]=None
        self.assertIs(release.connect(),self.server)
        self.assertTrue(self.server.secure)
        self.assertEqual(self.server.work,p.DOMAIN)
        ctx=self.ftp.call_args.kwargs['context']
        self.assertEqual(ctx.verify_mode,ssl.CERT_REQUIRED)
        self.assertTrue(ctx.check_hostname)

    def test_invalid_certificate(self):
        self.server.bad_cert=True
        with self.assertRaises(ssl.SSLCertVerificationError): release.connect()
        self.assertFalse(self.server.logged_in)
        self.assertFalse(self.server.writes)

    @patch.object(release,'HTTPSConnection')
    def test_gateway_no_private_data(self,https):
        def response(status,body,cache='private, no-store'):
            r=Mock(status=status)
            r.getheader.side_effect={'Cache-Control':cache,'Content-Type':'application/json; charset=utf-8'}.get
            r.read.return_value=body
            return r
        method=response(405,b'{"error":"method"}')
        denied=response(401,b'{"error":"session"}')
        conn=https.return_value
        conn.getresponse.side_effect=[method,denied]
        release.probe_gateway()
        self.assertEqual(https.call_count,2)
        self.assertEqual(https.call_args.args[0],p.DOMAIN)
        get,post=conn.request.call_args_list
        self.assertEqual(get.args,('GET','/collision.php'))
        self.assertEqual(post.args,('POST','/collision.php'))
        self.assertEqual(post.kwargs['body'],b'{"action":"status"}')
        self.assertEqual(post.kwargs['headers']['Origin'],'https://'+p.DOMAIN)
        self.assertFalse(set(post.kwargs['headers']) & {'Cookie','X-Neon-Tab','Authorization'})
        for fail in [response(200,b'{}'),response(301,b''),response(401,b'{}'),
                     response(401,b'{"error":"session"}','public')]:
            conn.getresponse.side_effect=[method,fail]
            with self.assertRaises(p.Stop): release.probe_gateway()

    @patch.object(release.time,'sleep')
    @patch.object(release,'HTTPSConnection')
    def test_exact_https_response(self,https,sleep):
        response=Mock(status=200)
        response.read.return_value=b'expected!'
        https.return_value.getresponse.return_value=response
        with self.assertRaises(p.Stop): release.web('app.js',b'expected')
        self.assertEqual(https.call_count,3)
        self.assertEqual(https.call_args.args[0],p.DOMAIN)
        response.read.return_value=b'expected'
        response.status=302
        with self.assertRaises(p.Stop): release.web('app.js',b'expected')
        response.status=200
        release.web('app.js',b'expected')

if __name__=='__main__': unittest.main()
