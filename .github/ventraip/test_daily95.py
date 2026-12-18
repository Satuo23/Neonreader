"""Run with CHROMIUM_PATH=/path/to/chromium python3 -B .github/ventraip/test_daily95.py."""
import os
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

from test_collision import fits
from test_invisible import offset
from test_personal import ARTICLE, FOREIGN, MARK, NOTE, SIGNATURE
from test_trails import reader


def highlight(body, phrase, key=None):
    start = offset(body[:body.index(phrase)])
    return {'id': key or str(uuid4()), 'start': start, 'end': start + offset(phrase), 'note': NOTE}


def passage(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 680})
        assert page.evaluate('Annotations.daily()') is None
        link = 'https://example.test/?token=' + SIGNATURE
        phrase = 'Pay attention 🌓 <img src="/untrusted">.'
        body = ('Early context. ' * 80 + link + ' Just before 🪽. ' + phrase +
                ' Next sentence. ' + 'Later context. ' * 80)
        article = {'id': ARTICLE, 'language': 'en', 'position': 12, 'updated': 123,
                   'title': 'Test title ' + link, 'body': body,
                   'highlights': [highlight(body, phrase, MARK), highlight(body, SIGNATURE),
                                  {'id': str(uuid4()), 'start': -5, 'end': 4}]}
        foreign = {'id': FOREIGN, 'language': 'tr', 'title': 'Vurgular', 'body': 'İkinci bölüm.',
                   'highlights': [highlight('İkinci bölüm.', 'bölüm')]}
        page.evaluate('rows => save(libraryKey,rows)', [article, foreign])
        assert page.reload().from_service_worker
        requests = []
        page.on('request', lambda req: requests.append(req.url))
        before = page.evaluate('JSON.stringify([localStorage, sessionStorage, history.state, location.href])')
        for _ in range(3):
            mark = page.evaluate('() => {window.pick=Annotations.daily(); return JSON.parse(JSON.stringify(pick))}')
            assert mark == {'title': 'Test title', 'excerpt': phrase}
        page.evaluate('pick.open()')
        expect(page.locator('#daily-passage mark')).to_have_text(phrase)
        expect(page.locator('#daily-passage')).to_contain_text('Just before 🪽.')
        expect(page.locator('#daily-passage')).to_contain_text('Next sentence.')
        expect(page.locator('#dialog img')).to_have_count(0)
        assert all(private not in page.inner_text('#dialog') for private in (NOTE, SIGNATURE))
        fits(page)
        page.click('#sheet-close')
        expect(page.locator('#daily-passage')).to_have_count(0)
        assert before == page.evaluate('JSON.stringify([localStorage, sessionStorage, history.state, location.href])')
        assert not requests
        page.evaluate('row=>save(libraryKey,[row])', foreign)
        assert page.evaluate('Annotations.daily()') is None
        page.evaluate('pick.open()')
        expect(page.locator('#dialog')).not_to_contain_text(phrase)
        expect(page.locator('#dialog')).to_contain_text('removed')
        page.click('#sheet-close')
        page.select_option('#language', 'tr')
        page.evaluate('Annotations.daily().open()')
        expect(page.locator('#sheet-title')).to_have_text('Vurgun')
        expect(page.locator('#daily-passage mark')).to_have_text('bölüm')
        fits(page)
    print('PASS  Offline daily excerpt, precise context, private notes, URL masking, unchanged position, deletion and language')


def rotation(browser):
    with reader(browser) as page:
        body = 'One. Two. Three.'
        article = {'id': ARTICLE, 'language': 'en', 'title': 'Rotation', 'body': body,
                   'highlights': [highlight(body, phrase) for phrase in body.split()]}
        results = page.evaluate("""row=>{
            const RealDate = Date;
            try {
                return [[30,0],[30,23],[31,0],[32,0],[33,0]].map(([day,hour])=>{
                    window.Date = class extends RealDate {
                        constructor() {super(2026,11,day,hour,5)}
                    };
                    row.highlights.reverse();
                    save(libraryKey,[row]);
                    return Annotations.daily().excerpt;
                });
            } finally {window.Date = RealDate}
        }""", article)
        assert results[0] == results[1] == results[-1]
        assert sorted(results[1:4]) == sorted(body.split())
    print('PASS  Stable rotation at local midnight across input reorder and year change')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            passage(browser)
            rotation(browser)
        finally:
            browser.close()
