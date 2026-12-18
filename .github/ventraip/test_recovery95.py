"""Offline Recently Deleted regressions. Run with CHROMIUM_PATH and Python Playwright."""
import os
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

from test_collision import fits
from test_invisible import fixture
from test_personal import ARTICLE, BOOKMARK, MARK, NOTE, SIGNATURE
from test_trails import reader, tab


def saved(page):
    return page.evaluate('savedTexts()')


def copies(page, lang='en'):
    return page.evaluate('lang=>DeletedArticles.list(lang).entries.map(e=>e.item)', lang)


def seed(page, lang='en'):
    article = fixture(lang=lang, resume=True, favorite=True, positionAt=1, detailsAt=1,
                      highlights=[dict(id=MARK, start=0, end=5, note=NOTE)],
                      bookmarks=[dict(id=BOOKMARK, position=6, updated=1, label='Remember me')])
    other = dict(id=str(uuid4()), body='A different article.', title='Other', updated=3,
                 language='tr' if lang == 'en' else 'en')
    page.select_option('#language', lang)
    page.evaluate('a => save(libraryKey,a)', [article, other])
    tab(page, 'library')
    return article, other


def remove(page, yes=True):
    row = page.locator('#article-' + ARTICLE)
    if not row.locator('.shelf-more[open]').count():
        row.locator('.shelf-more summary').click()
    notices = []

    def handle(dialog):
        notices.append(dialog.message)
        if yes:
            dialog.accept()
        else:
            dialog.dismiss()

    page.on('dialog', handle)
    row.locator('.shelf-more button').last.click()
    page.remove_listener('dialog', handle)
    assert '30' in notices[0]
    return notices


def recovery(browser):
    with reader(browser) as page:
        page.set_viewport_size(dict(width=320, height=710))
        article, other = seed(page)
        remove(page, False)
        assert saved(page) == [article, other] and not copies(page)
        remove(page)
        assert saved(page) == [other] and copies(page) == [article]
        assert NOTE not in page.evaluate('LearningBackup.exportData(localStorage)')
        page.click('.nr-undo button')
        assert saved(page) == [article, other] and not copies(page)
        remove(page)
        assert page.reload().from_service_worker
        tab(page, 'library')
        page.select_option('#language', 'tr')
        page.click('#recently-deleted')
        expect(page.locator('#bin-items')).to_have_text('Son silinenlerde makale yok.')
        page.click('#sheet-close')
        page.select_option('#language', 'en')
        page.click('#recently-deleted')
        expect(page.locator('#bin-items h3')).to_have_text(article['title'])
        assert not page.locator('#bin-items img').count()
        for text in (SIGNATURE, NOTE, article['body']):
            assert text not in page.inner_text('#dialog')
        fits(page)
        page.click('#bin-items .primary')
        expect(page.locator('#article-' + ARTICLE)).to_be_visible()
        assert saved(page) == [article, other] and not copies(page)
        assert page.evaluate('JSON.parse(LearningBackup.exportData(localStorage)).library') == [article, other]
    print('PASS  Cancel, Undo, reload, offline restore, notes and positions, private local copies, language isolation')


def conflicts(browser):
    with reader(browser) as page:
        article, other = seed(page, 'tr')
        newer = dict(article, updated=7, title='Updated in another tab')
        page.evaluate('a=>save(libraryKey,a)', [newer, other])
        assert len(remove(page)) == 2
        assert saved(page) == [newer, other] and not copies(page, 'tr')
        remove(page)
        page.click('#recently-deleted')
        page.evaluate('a=>save(libraryKey,a)', [article, other])
        page.click('#bin-items .primary')
        expect(page.locator('#bin-status')).to_contain_text('İki kopya')
        assert saved(page) == [article, other] and copies(page, 'tr') == [newer]
        page.once('dialog', lambda d: d.dismiss())
        page.click('#bin-items .shelf-actions button:last-child')
        assert copies(page, 'tr') == [newer]
        page.once('dialog', lambda d: d.accept())
        page.click('#bin-items .shelf-actions button:last-child')
        assert saved(page) == [article, other] and not copies(page, 'tr')
        expect(page.locator('.nr-undo')).to_have_count(0)
    print('PASS  Stale deletion and restore conflict preserve both versions, Turkish confirmed permanent deletion')


def storage_failures(browser):
    with reader(browser) as page:
        article, other = seed(page)
        page.evaluate("""()=>{
          const write=Storage.prototype.setItem;
          window.fail='archive';
          Storage.prototype.setItem=function(k,v) {
            if ((fail==='archive' && k.startsWith('neon-reader-deleted-v1:')) ||
                (fail==='shelf' && k===libraryKey)) throw new DOMException('Full','QuotaExceededError');
            return write.call(this,k,v);
          };
        }""")
        for phase in ('archive', 'shelf'):
            page.evaluate('value=>window.fail=value', phase)
            assert len(remove(page)) == 2
            assert saved(page) == [article, other] and not copies(page)
        page.evaluate("window.fail=''")
        remove(page)
        page.click('#recently-deleted')
        page.evaluate("window.fail='shelf'")
        page.click('#bin-items .primary')
        expect(page.locator('#bin-status')).to_contain_text('storage')
        assert saved(page) == [other] and copies(page) == [article]
        page.evaluate("window.fail='';localStorage.setItem(libraryKey, 'bad data')")
        page.click('#bin-items .primary')
        assert page.evaluate('localStorage.getItem(libraryKey)') == 'bad data' and copies(page) == [article]
        page.evaluate('other=>save(libraryKey,[other])', other)
        page.click('#bin-items .primary')
        assert saved(page) == [article, other] and not copies(page)
    print('PASS  Archive, delete and restore quota failures and malformed storage leave recoverable data')


def matching_copy(browser):
    with reader(browser) as page:
        article, other = seed(page, 'tr')
        remove(page)
        newer = dict(article, id=str(uuid4()), title='Another copy', highlights=[], position=0)
        page.evaluate('a=>save(libraryKey,a)', [newer, other])
        page.click('#recently-deleted')
        page.once('dialog', lambda d: d.dismiss())
        page.click('#bin-items .primary')
        assert saved(page) == [newer, other] and copies(page, 'tr') == [article]
        page.once('dialog', lambda d: d.accept())
        page.click('#bin-items .primary')
        assert saved(page) == [article, newer, other] and not copies(page, 'tr')
        expect(page.locator('.nr-undo')).to_have_count(0)
    print('PASS  Matching reimport can coexist only with confirmation, preserving both notes and progress')


def expiry(browser):
    with reader(browser) as page:
        article, other = seed(page, 'tr')
        remove(page)
        page.evaluate("""()=>{
            const e=DeletedArticles.list('tr').entries[0];
            window.key=e.key;
            window.expiry=e.expires;
            Date.now=()=>expiry-1;
        }""")
        page.click('#recently-deleted')
        expect(page.locator('#bin-items .primary')).to_have_text('Geri yükle')
        assert copies(page, 'tr') == [article]
        page.evaluate('Date.now=()=>expiry')
        page.click('#bin-items .primary')
        expect(page.locator('#bin-items .primary')).to_have_count(0)
        assert saved(page) == [other] and page.evaluate('localStorage.getItem(window.key)') is None
    print('PASS  30-day boundary is enforced even while a recovery sheet is open')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            recovery(browser)
            conflicts(browser)
            storage_failures(browser)
            matching_copy(browser)
            expiry(browser)
        finally:
            browser.close()
