"""Exercise real offline Discover controls with disposable EN/TR data."""
import os
from uuid import uuid4
from playwright.sync_api import expect, sync_playwright
from test_trails import reader, fits, tab
from test_invisible import fixture
from test_personal import NOTE, SIGNATURE
from test_recovery95 import seed, remove, saved


def layout(browser):
    for language in ('en', 'tr'):
        with reader(browser) as page:
            page.select_option('#language',language)
            expect(page.locator('#rh-start')).to_be_visible()
            expect(page.locator('[data-recent],#home-daily,#home-continue')).to_have_count(0)
            page.click('#home-add')
            expect(page.locator('#title')).to_be_visible()
            page.click('#article-cancel')
            tab(page,'train')
            page.click('#home-library')
            expect(page.locator('#recently-deleted')).to_be_visible()
            tab(page,'train')
            page.click('#home-holes')
            expect(page.locator('[data-story]')).to_have_count(20)
            page.click('[data-story="1"]')
            chapter=page.inner_text('#rh-title')
            page.click('#rh-exit')
            assert page.reload().from_service_worker
            expect(page.locator('#rh-hero-title')).to_have_text(chapter)
            expect(page.locator('#rh-hero #rh-resume')).to_be_visible()
            page.click('#rh-resume')
            expect(page.locator('#rh-title')).to_have_text(chapter)
            page.click('#rh-exit')
            page.click('#rh-clear')
            expect(page.locator('#rh-hero #rh-start')).to_be_visible()
            items=[fixture(lang=language,id=str(uuid4()),resume=True,positionAt=30-i,
                           title=('L'*115+str(i))) for i in range(3)]
            page.evaluate('a=>save(libraryKey,a)',items)
            assert page.reload().from_service_worker
            expect(page.locator('[data-recent]')).to_have_count(2)
            for width in (320,390,720,1280):
                page.set_viewport_size(dict(width=width,height=820))
                fits(page)
                assert page.locator('#home-all').bounding_box()['width']<140
                assert page.locator('.home-main').bounding_box()['height']>=44
            page.click('[data-recent="1"]')
            expect(page.locator('#passage')).to_contain_text('Parkes')
            page.click('#save-exit')
            tab(page,'train')
            expect(page.locator('#rh-hero-title')).to_have_text(items[2]['title'])
    print('PASS  Both languages, first visit, shortcuts, long titles, phone and desktop, actual recent opens')


def activity(browser):
    with reader(browser) as page:
        article,_=seed(page)
        tab(page,'train')
        expect(page.locator('#home-continue')).to_be_visible()
        assert page.locator('#rh-hero img').count()==0
        assert SIGNATURE not in page.inner_text('#overview') and NOTE not in page.inner_text('#overview')
        page.click('#home-daily')
        expect(page.locator('#daily-passage mark')).to_have_text(article['body'][:5])
        page.click('#sheet-close')
        assert saved(page)[0]==article
        page.click('#home-holes')
        page.click('[data-story="1"]')
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        expect(page.locator('#rh-hero #rh-resume')).to_be_visible()
        page.click('[data-recent="0"]')
        expect(page.locator('#restart')).to_be_visible()
        assert page.text_content('#passage').startswith('Ada')
        page.click('#save-exit')
        tab(page,'train')
        assert page.reload().from_service_worker
        expect(page.locator('#rh-hero #home-continue')).to_be_visible()
        expect(page.locator('.rh-resume-bar #rh-resume')).to_be_visible()
        page.click('#rh-library')
        page.select_option('#rh-kind','note')
        page.click('[data-kind="note"]')
        page.click('#rh-exit')
        expect(page.locator('#rh-hero[data-resume="library"]')).to_be_visible()
        assert NOTE not in page.inner_text('#overview')
        page.click('#rh-clear')
        expect(page.locator('#home-continue')).to_be_visible()
        page.click('#home-library')
        previous=saved(page)
        remove(page)
        tab(page,'train')
        assert page.reload().from_service_worker
        expect(page.locator('#home-continue,#home-daily,[data-recent]')).to_have_count(0)
        page.click('#home-library')
        page.click('#recently-deleted')
        page.click('#bin-items .primary')
        assert saved(page)==previous
        tab(page,'train')
        expect(page.locator('#home-continue')).to_be_visible()
        page.click('#home-continue')
        expect(page.locator('#reader-invisible')).to_have_count(0)
        page.click('#restart')
        assert page.text_content('#passage')==article['body']
    print('PASS  Trail and article priority, private notes, read-only daily quote, full deletion and restoration cycle')


if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        activity(browser)
        layout(browser)
        browser.close()
