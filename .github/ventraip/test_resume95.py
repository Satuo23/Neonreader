"""Offline home article regressions. Run with CHROMIUM_PATH set to Chromium."""
import os
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

from test_invisible import fixture, offset
from test_personal import ARTICLE, MARK, SIGNATURE, seed
from test_trails import reader


RECENT = 'neon-reader-recent-v1-'


def legacy(browser):
    with reader(browser) as page:
        articles, _ = seed(page)
        assert page.evaluate('ReaderResume.recent()') == []
        before = 'First 🐣 sentence.\n\n'
        address = 'https://example.test/account?key=' + SIGNATURE
        after = 'Follow the original text. ' + 'Remaining words. ' * 202
        first = fixture(title='Private ' + address, body=before + address + ' ' + after,
                        position=offset(before), positionAt=22, updated=24,
                        highlights=[dict(id=MARK, start=0, end=5, note='hidden-note')])
        articles[0] = first
        articles[1].update(position=6, positionAt=10, updated=90)
        articles[3].update(position=6, positionAt=99, updated=99)
        page.evaluate('a=>save(libraryKey,a)', articles)
        snapshot = page.evaluate('localStorage.getItem(libraryKey)')
        found = page.evaluate('ReaderResume.recent()')
        assert [r['openedAt'] for r in found] == [22, 10]
        assert SIGNATURE not in str(found) and 'hidden-note' not in str(found)
        assert found[0]['title'] == 'Private' and found[0]['excerpt'].startswith('Follow')
        assert found[0]['minutes'] == 3 and found[0]['offset'] == offset(before)
        assert page.evaluate('localStorage.getItem(libraryKey)') == snapshot
        assert page.reload().from_service_worker
        page.evaluate('id=>ReaderResume.open(id)', ARTICLE)
        assert page.text_content('#passage') == address + ' ' + after
        expect(page.locator('#restart')).to_be_visible()
        page.click('#restart')
        assert page.text_content('#passage') == first['body']
        expect(page.locator('#passage mark')).to_have_text('First')
    print('PASS  Existing positions, masked addresses, UTF-16 jump, full article and notes')


def opened(browser):
    with reader(browser) as page:
        items = [fixture(id=str(uuid4()), title='Article '+str(i)) for i in range(4)]
        tr = fixture(lang='tr', id=str(uuid4()))
        page.evaluate('a=>save(libraryKey,a)', items + [tr])
        for i in (0, 1, 2, 3, 1):
            page.evaluate('id=>ReaderResume.open(id)', items[i]['id'])
            page.click('#save-exit')
            expect(page.locator('#passage')).to_have_count(0)
        assert page.reload().from_service_worker
        assert [i['title'] for i in page.evaluate('ReaderResume.recent()')] == [
            'Article 1', 'Article 3', 'Article 2']
        rows = page.evaluate('key=>Words.list(key)', RECENT + 'en')
        assert len(rows) == 3 and all(set(r) == {'id', 'at'} for r in rows)
        page.evaluate('id=>ReaderResume.open(id)', items[1]['id'])
        page.click('#done')
        expect(page.locator('#choose')).to_be_visible()
        latest = page.evaluate('ReaderResume.recent()[0]')
        assert latest['finished'] and latest['percent'] == 100 and not latest['minutes']
        page.click('#choose')
        rows = page.evaluate('key=>Words.list(key)', RECENT + 'en')
        page.select_option('#language', 'tr')
        assert page.evaluate('ReaderResume.recent()') == []
        page.evaluate('id=>ReaderResume.open(id)', tr['id'])
        assert page.text_content('#passage') == tr['body']
        page.go_back()
        assert page.evaluate('ReaderResume.recent().map(r=>r.id)') == [tr['id']]
        assert page.evaluate('key=>Words.list(key)', RECENT + 'en') == rows
    print('PASS  Actual opens, duplicates, completion and separate EN/TR recent lists')


def stale(browser):
    with reader(browser) as page:
        a = fixture(resume=True)
        page.evaluate('a=>save(libraryKey,[a])', a)
        page.evaluate("""key=>{
            localStorage.setItem(key, '[null,{"id":"bad","at":"x"}]');
            const write=Storage.prototype.setItem;
            Storage.prototype.setItem=function(k,v) {
                if (k===key) throw new DOMException('Full','QuotaExceededError');
                return write.call(this,k,v);
            };
        }""", RECENT + 'en')
        page.evaluate('id=>ReaderResume.open(id)', ARTICLE)
        expect(page.locator('#passage')).to_be_visible()
        page.click('#save-exit')
        assert page.evaluate('ReaderResume.recent()[0].id') == ARTICLE
        page.evaluate('save(libraryKey,[])')
        assert page.evaluate('ReaderResume.recent()') == []
        page.evaluate('id=>ReaderResume.open(id)', ARTICLE)
        expect(page.locator('#shelf')).to_be_visible()
        assert page.evaluate('savedTexts()') == []
    print('PASS  Corrupt or full storage and deletion in another tab')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            legacy(browser)
            opened(browser)
            stale(browser)
        finally:
            browser.close()
