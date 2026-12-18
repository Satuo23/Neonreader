"""Rabbit Holes and the four main destinations in a disposable offline PWA.

Run CHROMIUM_PATH=/path/to/chromium python3 -B .github/ventraip/test_trails.py
with Playwright installed. Only loopback and fully intercepted account fixtures are used.
"""
from contextlib import contextmanager
import json
import os
from urllib.parse import urlencode, urlsplit

from playwright.sync_api import expect, sync_playwright

from test_collision import ROOT, fits, MockSite, ORIGIN
from test_episode_live import DRAFT, MARKER, isolated, offline, server
from test_personal import ARTICLE, ARTICLE_REF, FIRST, LINK, NOTE, NOTE_REF, SIGNATURE, WORD, seed


@contextmanager
def reader(browser, mobile=True, legacy=False):
    with server(ROOT) as srv, isolated(browser, srv, mobile=mobile) as ctx:
        page = ctx.new_page()
        paths = []
        page.on('request', lambda req: paths.append(urlsplit(req.url).path))
        if legacy:
            # Use old keys and populate an old cache before the new worker installs.
            # The help document doesn't register a service worker.
            page.goto(srv.origin + '/help.html')
            page.evaluate("""async () => {
                window.libraryKey = 'neon-reader-library';
                window.Words = {deckKey: 'neon-reader-cards-v1'};
                await caches.open('neon-reader-v8.4-galaxy-1');
                await caches.open('neon-originals-1');
            }""")
            _, cards = seed(page, stars=True)
            cards[-1]['studyType'] = 'insight'
            cards[-1]['origins'] = [ARTICLE_REF]
            page.evaluate('cards => localStorage.setItem(Words.deckKey, JSON.stringify(cards))', cards)
            snapshot = page.evaluate('() => [libraryKey, Words.deckKey].map(k=>localStorage.getItem(k))')
        page.goto(srv.origin + '/index.html')
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'", timeout=30000)
        if legacy:
            caches = page.evaluate('caches.keys()')
            assert 'neon-reader-v8.4-galaxy-1' not in caches and 'neon-originals-1' in caches
            assert snapshot == page.evaluate('() => [libraryKey, Words.deckKey].map(k=>localStorage.getItem(k))')
        offline(ctx, srv, True)
        assert page.reload().from_service_worker
        yield page
        if legacy:
            assert page.evaluate('key=>localStorage.getItem(key)', DRAFT) == MARKER
        assert not {'/account.php', '/collision.php', '/untrusted'} & set(paths + srv.requests)


def tab(page, view):
    item = page.locator(f'#nav [data-view="{view}"]')
    item.click()
    expect(item).to_have_attribute('aria-current', 'page')
    expect(page.locator('#nav [aria-current=page]')).to_have_count(1)
    fits(page)


def open_story(page, index):
    page.click('#rh-all')
    item = page.locator(f'[data-story="{index}"]')
    if index < 24 and not item.is_visible():
        page.click('#rh-all-classic')
    item.click()


def curated(browser):
    with reader(browser) as page:
        expect(page.locator('#nav [data-view]')).to_have_text(['Discover', 'Read', 'Remember', 'Galaxy'])
        for name in ('library', 'remember', 'galaxy', 'train'):
            tab(page, name)
        page.go_back()
        expect(page.locator('#nav [aria-current=page]')).to_have_attribute('data-view', 'galaxy')
        page.go_forward()
        expect(page.locator('#rh-start')).to_be_visible()

        data = page.evaluate('TrailData')
        assert len(data['en']) == len(data['tr']) == 44
        for lang in ('en', 'tr'):
            nodes = data[lang]
            seen, pending = set(), [0]
            while pending:
                i = pending.pop()
                if i in seen:
                    continue
                seen.add(i)
                node = nodes[i]
                assert node['title'] and node['body'] and node['topic']
                assert len(node['doors']) == len(set(node['doors'])) == 3
                assert all(0 <= n < len(nodes) and n != i for n in node['doors'])
                pending.extend(node['doors'])
            assert len(seen) == len(nodes), f'Unreachable {lang} trails'
            page.select_option('#language', lang)
            # Test the classic path by ID. The home page now features a new mystery.
            open_story(page, 0)
            title, body = page.locator('#rh-title'), page.locator('#rh-body')
            expect(title).to_have_text(nodes[0]['title'])
            expect(body).to_contain_text(nodes[0]['body'].splitlines()[0])
            for door, target in enumerate(nodes[0]['doors']):
                page.click(f'[data-door="{door}"]')
                expect(title).to_have_text(nodes[target]['title'])
                fits(page)
                page.click('#rh-back')
                expect(title).to_have_text(nodes[0]['title'])
            page.click('[data-door="1"]')
            page.click('#rh-exit')
            assert page.reload().from_service_worker
            page.click('#rh-resume')
            expect(title).to_have_text(nodes[nodes[0]['doors'][1]]['title'])
            page.click('#rh-history')
            expect(page.locator('[data-stop]')).to_have_count(2)
            page.click('[data-stop="0"]')
            expect(title).to_have_text(nodes[0]['title'])
            page.click('#rh-exit')
            page.click('#rh-clear')
            expect(page.locator('#rh-resume')).to_be_hidden()
        assert page.evaluate('deck()') == []
    print('PASS  Four destinations, browser history, bilingual graph, three doors, back and offline resume')


def navigation(browser):
    with reader(browser, legacy=True) as page:
        tab(page, 'library')
        page.click('[data-switch=practice]')
        expect(page.locator('#start')).to_be_visible()
        page.select_option('#level', '1')
        page.click('[data-switch=library]')
        expect(page.locator('#shelf')).to_be_visible()
        tab(page, 'remember')
        for destination in ('map', 'progress', 'remember'):
            page.click(f'[data-switch={destination}]')
            expect(page.locator(f'[data-switch={destination}]')).to_have_attribute('aria-current', 'page')
            expect(page.locator('#nav [data-view=remember]')).to_have_attribute('aria-current', 'page')
            fits(page)
        page.click('.rh-recall a')
        expect(page.locator('#review-language')).to_have_value('en')
        expect(page.locator('#nav [aria-current=page]')).to_have_text('Remember')
        page.click('#nav a[href$="#library"]')
        expect(page.locator('#shelf')).to_be_visible()
    print('PASS  Practice filters, progress and skills, due cards and offline return to Read')


def personal(browser):
    with reader(browser, legacy=True) as page:
        articles, cards = page.evaluate('[savedTexts(),deck()]')
        page.click('#rh-library')
        results = page.locator('#rh-results')
        for kind, count in [('article', 2), ('link', 1), ('highlight', 1), ('note', 1),
                            ('bookmark', 1), ('word', 1), ('concept', 2), ('insight', 1)]:
            page.select_option('#rh-kind', kind)
            expect(results.locator('button[data-kind]')).to_have_count(count)
            expect(results).not_to_contain_text(SIGNATURE)
            expect(results.locator('img[src="/untrusted"]')).to_have_count(0)
        page.select_option('#rh-kind', 'all')
        for query in ('Wrong language', 'Kept on the device', SIGNATURE):
            page.fill('#rh-query', query)
            expect(results.locator('button[data-kind]')).to_have_count(0)
        page.fill('#rh-query', 'Restricted seats')
        results.locator('button[data-kind=article]').click()
        expect(page.locator('#rh-body')).to_contain_text('Restricted seats')
        expect(page.locator('#rh-body')).not_to_contain_text(FIRST)
        expect(page.locator('#rh-title')).to_contain_text('Scarcity')
        expect(page.locator('#panel img[src="/untrusted"]')).to_have_count(0)
        fits(page)
        page.click('#rh-save')
        page.click('#concept-cancel')
        assert page.evaluate('deck()') == cards
        page.click('#rh-save')
        page.fill('#concept-question', 'How could room size influence prices?')
        page.fill('#concept-answer', 'A small room restricts supply.')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        after = page.evaluate('deck()')
        assert after[:-1] == cards
        card = after[-1]
        assert card['answer'] == 'A small room restricts supply.' and card['origins'] == [ARTICLE_REF]
        assert card['due'] - card['created'] == 86400000
        assert all(x not in json.dumps(card) for x in (FIRST, 'Hidden ending.', SIGNATURE))
        expect(page.locator('#gx-pick')).to_have_value(card['id'])
        assert page.evaluate('savedTexts()') == articles
        tab(page, 'train')
        page.click('#rh-library')
        page.select_option('#rh-kind', 'note')
        page.click('#rh-results button[data-kind=note]')
        expect(page.locator('#rh-body')).to_contain_text(NOTE)
        assert NOTE not in page.url and NOTE not in page.evaluate('JSON.stringify(history.state)')
        assert NOTE not in page.evaluate("""() => JSON.stringify([sessionStorage,
            Object.entries(localStorage).filter(([k]) => k !== libraryKey)])""")
    print('PASS  8.4 storage, eight personal source types, deep search, escaping, private notes and Galaxy save')


def library(browser):
    with reader(browser, mobile=False, legacy=True) as page:
        tab(page, 'library')
        page.click(f'#article-{ARTICLE} [data-trail]')
        body = page.locator('#rh-body')
        expect(body).to_contain_text(FIRST)
        page.click('[data-door="0"]')
        expect(body).not_to_contain_text(FIRST)
        expect(body).to_contain_text('Hidden ending.')
        page.click('#rh-back')
        expect(body).to_contain_text(FIRST)
        page.click('#rh-read')
        expect(page.locator('#save-exit')).to_be_visible()
        page.click('#save-exit')
        expect(body).to_contain_text(FIRST)
        page.click('#rh-pair')
        expect(page.locator('#cp-first')).to_contain_text('Scarcity')
        page.click('#sheet-close')
        page.click('#rh-exit')
        tab(page, 'library')
        page.click(f'#article-{LINK} [data-trail]')
        expect(page.locator('#panel')).to_contain_text('Link without article text')
        expect(page.locator('#panel')).not_to_contain_text(SIGNATURE)
        page.click('#rh-exit')
        tab(page, 'train')
        page.click('#rh-resume')
        expect(page.locator('#panel')).to_contain_text('Link without article text')
        # A removed source must not survive as cached private prose in the trail.
        page.evaluate('id=>save(libraryKey, savedTexts().filter(a=>a.id!==id))', LINK)
        assert page.reload().from_service_worker
        expect(page.locator('#rh-resume')).to_be_hidden()
        expect(page.locator('body')).not_to_contain_text('Link without article text')
    print('PASS  Library entry, continuing long articles, title-only link, resume and source deletion')


def connections(browser):
    with reader(browser) as page:
        # The web share target is a second entry path into the same Library.
        title = 'The theatre on Fridays'
        passage = 'My friends saved a ticket for the theatre where I first met the old director.'
        shared = {'share_title': title, 'share_text': passage + ' https://example.test/?key=' + SIGNATURE + ' End.'}
        assert page.goto(page.url + '?' + urlencode(shared)).from_service_worker
        assert not urlsplit(page.url).query
        assert SIGNATURE in page.evaluate('savedTexts()[0].body'), 'The fixture needs an inline URL'
        expect(page.locator('#shelf')).to_contain_text(title)
        tab(page, 'train')
        open_story(page, 0)
        expect(page.locator('#rh-match')).to_contain_text(title)
        page.click('#rh-match')
        expect(page.locator('#rh-body')).to_contain_text(passage)
        expect(page.locator('#panel')).not_to_contain_text(SIGNATURE)
        page.click('#rh-save')
        page.fill('#concept-question', 'Why do I still go?')
        page.fill('#concept-answer', 'I want to see my friends.')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        card, = page.evaluate('deck()')
        assert {'id': page.evaluate('savedTexts()[0].id'), 'kind': 'article'} in card['origins']
        assert SIGNATURE not in json.dumps(card)
    print('PASS  Offline web share, automatic match from a curated trail, URL privacy and source link')


def personal_connections(browser):
    with reader(browser, legacy=True) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        for kind in ('article', 'link', 'highlight', 'bookmark', 'concept', 'insight', 'word', 'note'):
            page.click('#rh-library')
            page.locator(f'#rh-results button[data-kind="{kind}"]').first.click()
            title = page.inner_text('#rh-title')
            fits(page)
            for door in range(3):
                page.click(f'[data-door="{door}"]')
                expect(page.locator('#rh-back')).to_be_enabled()
                fits(page)
                page.click('#rh-back')
                expect(page.locator('#rh-title')).to_have_text(title)
            if kind != 'note':
                page.click('#rh-exit')
        expect(page.locator('#rh-match')).to_contain_text('Capacity')
        page.click('#rh-match')
        page.click('#rh-save')
        page.fill('#concept-answer', 'Capacity affects the number of available seats.')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        card = page.evaluate('deck().at(-1)')
        assert len(card['origins']) == 2 and NOTE_REF in card['origins']
        assert {'kind': 'word', 'id': WORD} in card['origins']
        assert NOTE not in json.dumps(card)
        tab(page, 'train')
        page.click('#rh-library')
        page.click('#rh-results button[data-kind=note]')
        page.click('#rh-save')
        page.fill('#concept-answer', 'Local copy')
        # A second tab edits this note after the editor opens.
        page.evaluate("""id => {
            const library = savedTexts();
            library.find(item => item.id === id).highlights[0].note = 'Changed note';
            save(libraryKey, library);
        }""", NOTE_REF['id'])
        page.click('#concept-submit')
        expect(page.locator('#concept-feedback')).not_to_be_empty()
        assert page.evaluate('deck().at(-1)') == card
        page.uncheck('#concept-origins')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        detached = page.evaluate('deck().at(-1)')
        assert detached['answer'] == 'Local copy' and 'origins' not in detached
    print('PASS  All personal branches, two linked sources, stale source check and detached save')


def new_material(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        page.select_option('#language', 'tr')
        tab(page, 'library')
        page.click('#save-article')
        title = 'İstanbul <img src="/untrusted"> ' + 'A' * 85
        body = 'İstanbul’da ilk vapura binince şehrin sesini denizden dinledim.'
        page.fill('#title', title)
        page.fill('#body', body)
        page.click('#paste .paste-submit .primary')
        expect(page.locator('#shelf [data-trail]')).to_be_visible()
        tab(page, 'train')
        page.click('#rh-library')
        page.fill('#rh-query', 'istanbul')
        expect(page.locator('#rh-results button[data-kind=article]')).to_have_count(1)
        fits(page)
        page.click('#rh-results button[data-kind=article]')
        expect(page.locator('#rh-body')).to_contain_text(body)
        expect(page.locator('#panel img[src="/untrusted"]')).to_have_count(0)
        fits(page)
        page.click('#rh-exit')
        tab(page, 'train')
        page.select_option('#language', 'en')
        expect(page.locator('#rh-resume')).to_be_hidden()
        expect(page.locator('main')).not_to_contain_text(body)
        page.select_option('#language', 'tr')
        page.click('#rh-resume')
        expect(page.locator('#rh-body')).to_contain_text(body)
    print('PASS  Turkish save flow, immediate discovery, small viewport, language isolation and resume')



def account_shelf(browser):
    # Load an account-only article via intercepted list responses. The feature
    # must not copy the article until the reader chooses to keep it offline.
    mock = MockSite('free')
    row = dict(id=ARTICLE, language='en', title='My private theatre', body=FIRST)
    with browser.new_context(service_workers='block', viewport={'width': 360, 'height': 740}) as ctx:
        ctx.route('**/*', mock.route)
        page = ctx.new_page()
        page.on('pageerror', lambda e: mock.errors.append(str(e)))
        page.set_default_timeout(4500)
        page.add_init_script('''sessionStorage.setItem('neon-reader-tab-v1', JSON.stringify({
            email:'reader@example.test', tab:'1'.repeat(64), tag:crypto.randomUUID(),
            expires:Math.ceil(Date.now()/1000)+3600
        }))''')
        def shelf(route):
            assert route.request.post_data_json['action'] == 'list'
            route.fulfill(json=[row])
        page.route(ORIGIN+'/account.php', shelf)
        page.goto(ORIGIN+'/index.html')
        tab(page, 'library')
        page.click('#account-tools > summary')
        action = page.get_by_role('button', name='Save offline & explore')
        expect(action).to_be_visible()
        assert not page.evaluate('savedTexts().length')
        action.click()
        expect(page.locator('#rh-body')).to_contain_text(FIRST)
        page.click('#rh-exit')
        if not page.locator('#account-tools').evaluate('el=>el.open'):
            page.click('#account-tools > summary')
        page.evaluate('save(libraryKey,[{...savedTexts()[0],body:"Local edits"}])')
        action.click()
        expect(page.locator('#account-status')).to_contain_text('offline copy differs')
        assert page.evaluate('savedTexts().map(r=>r.body)') == ['Local edits']
        assert not mock.errors and not mock.calls
    print('PASS  Account-only opt-in and conflict protection with a mocked shelf')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            account_shelf(browser)
            curated(browser)
            navigation(browser)
            personal(browser)
            library(browser)
            connections(browser)
            personal_connections(browser)
            new_material(browser)
        finally:
            browser.close()
