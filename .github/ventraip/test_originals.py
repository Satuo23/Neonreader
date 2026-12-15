"""No network. Verify scoped updates, retry, conflict refusal and rollback."""
from hashlib import sha256
import contextlib
import io
import unittest
from unittest.mock import patch
import originals as release
import publish as p
from test_publish import Server

class EpisodeTests(unittest.TestCase):
    def setUp(self):
        s=self.s=Server()
        s.work=s.target
        s.secure=True
        self.files={name:(name+' updated').encode() for name in [*release.prior,'index.html']}
        self.key=lambda name:s.target+'/'+name
        s.entries[self.key('index.html')]=self.files['index.html']
        s.entries[self.key('.htaccess')]=b'preserve this'
        self.enterContext(patch.dict(release.prior,{}))
        for name,h in release.prior.items():
            if h is not None:
                old=(name+' before').encode()
                s.entries[self.key(name)]=old
                release.prior[name]=sha256(old).hexdigest()
        self.before=s.entries.copy()
        self.enterContext(patch.object(release,'connect',return_value=s))
        self.enterContext(patch.object(p,'web',side_effect=s.web))
        def move(a,b):
            assert b in release.prior
            s.entries[self.key(b)]=s.entries.pop(self.key(a))
        s.rename=move
        delete_temp=s.delete
        def remove(name):
            if name in ('originals-1.html','originals-1.webp'):
                self.assertNotIn(self.key(name),self.before)
                self.assertEqual(s.entries.pop(self.key(name)),self.files[name])
            else: delete_temp(name)
        s.delete=remove
        self.web=self.enterContext(patch.object(release,'web',side_effect=self.checkWeb))
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))

    def checkWeb(self,name,data):
        self.assertEqual(self.s.web(p.DOMAIN,name),(200,data))

    def test_scoped_idempotent(self):
        release.deploy(self.files)
        expected=self.before.copy()
        expected.update({self.key(n):value for n,value in self.files.items()})
        self.assertEqual(self.s.entries,expected)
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

    def test_conflict(self):
        self.s.entries[self.key('studio.js')]=b'external edit'
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertFalse(self.s.writes)

    def test_wrong_site(self):
        self.s.shared=True
        with self.assertRaises(p.Stop): release.deploy(self.files)
        self.assertEqual(self.s.entries,self.before)

if __name__=='__main__': unittest.main()
