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
        assert len(data['en']) == len(data['tr']) == 20
        for lang in ('en', 'tr'):
            nodes = data[lang]
            page.select_option('#language', lang)
            open_story(page, 0)
            title, body = page.locator('#rh-title'), page.locator('#rh-body')
            expect(title).to_have_text(nodes[0]['title'])
            expect(body).to_contain_text(nodes[0]['body'].splitlines()[0])
            page.click('[data-choice="1"]')
            page.click('#rh-next')
            expect(title).to_have_text(nodes[1]['title'])
            fits(page)
            page.click('#rh-exit')
            assert page.reload().from_service_worker
            page.click('#rh-resume')
            expect(title).to_have_text(nodes[1]['title'])
            page.click('#rh-history')
            expect(page.locator('[data-stop]')).to_have_count(2)
            page.click('[data-stop="0"]')
            expect(title).to_have_text(nodes[0]['title'])
            expect(page.locator('#rh-payoff')).to_contain_text(nodes[0]['choices'][1]['result'].splitlines()[0])
            page.click('#rh-exit')
            page.click('#rh-clear')
            expect(page.locator('#rh-resume')).to_be_hidden()
        assert page.evaluate('deck()') == []
    print('PASS  Four destinations, browser history, bilingual chapter history and offline resume')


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
        page.click('#rh-next')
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
        # Reading a title must never download a page, even when opening the editor.
        expect(page.locator('#rh-read, #rh-next')).to_have_count(0)
        page.click('#rh-add-text')
        expect(page.locator('#paste')).to_be_visible()
        expect(page.locator('#title')).to_have_value('Link without article text')
        expect(page.locator('#body')).to_have_value('')
        page.click('#article-cancel')
        # A removed source must not survive as cached private prose in the trail.
        page.evaluate('id=>save(libraryKey, savedTexts().filter(a=>a.id!==id))', LINK)
        assert page.reload().from_service_worker
        expect(page.locator('#rh-resume')).to_be_hidden()
        expect(page.locator('body')).not_to_contain_text('Link without article text')
    print('PASS  Library entry, continuing long articles, title-only link, resume and source deletion')


def connections(browser):
    with reader(browser) as page:
        # The web share target is a second entry path into the same Library.
        chapter = page.evaluate('TrailData.en[0]')
        title = 'A radio interview'
        passage = 'Phrases from the recording include ' + ', '.join(chapter['terms']) + '.'
        shared = {'share_title': title, 'share_text': passage + ' https://example.test/?key=' + SIGNATURE + ' End.'}
        assert page.goto(page.url + '?' + urlencode(shared)).from_service_worker
        assert not urlsplit(page.url).query
        assert SIGNATURE in page.evaluate('savedTexts()[0].body'), 'The fixture needs an inline URL'
        expect(page.locator('#shelf')).to_contain_text(title)
        page.locator('.shelf-article [data-trail]').first.click()
        expect(page.locator('#rh-body')).to_contain_text(passage)
        expect(page.locator('#panel')).not_to_contain_text(SIGNATURE)
        target = page.locator('[data-chapter]').filter(has_text=chapter['title'])
        expect(target).to_have_count(1)
        assert any(term.lower() in target.text_content().lower() for term in chapter['terms'])
        target.click()
        expect(page.locator('#rh-title')).to_have_text(chapter['title'])
        page.click('#rh-back')
        expect(page.locator('#rh-body')).to_contain_text(passage)
        page.click('#rh-save')
        page.fill('#concept-question', 'Which part of the recording changed my interpretation?')
        page.fill('#concept-answer', 'The setting matters to the story.')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        card, = page.evaluate('deck()')
        assert {'id': page.evaluate('savedTexts()[0].id'), 'kind': 'article'} in card['origins']
        assert SIGNATURE not in json.dumps(card)
    print('PASS  Web share to authored chapter, match evidence, URL privacy and Galaxy source')


def no_forced_connection(browser):
    with reader(browser) as page:
        original = 'The azimuth reads ZQ421. Quartz refracts light.'
        item = {'id': ARTICLE, 'language': 'en', 'updated': 1, 'title': 'ZQ421', 'body': original}
        page.evaluate('article=>save(libraryKey,[article])', item)
        requests = []
        page.on('request', lambda r: requests.append(r.url))
        tab(page, 'library')
        page.click(f'#article-{ARTICLE} [data-trail]')
        expect(page.locator('#rh-body')).to_contain_text(original)
        expect(page.locator('[data-door],.rh-lens,[data-guess],[data-related],[data-chapter]')).to_have_count(0)
        expect(page.locator('#rh-next')).to_be_hidden()
        expect(page.locator('#rh-save')).to_be_visible()
        expect(page.locator('#rh-pick-another')).to_be_visible()
        assert not requests
        assert page.evaluate('savedTexts()') == [item]
    print('PASS  No random story, forced comparison or old lens for an unrelated passage')


def inspect_and_compare(browser):
    with reader(browser, legacy=True) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        original = page.evaluate('[savedTexts(),deck()]')
        page.click('#rh-library')
        page.click('#rh-results [data-kind=note]')
        expect(page.locator('#rh-body')).to_contain_text(NOTE)
        first = page.locator('details.rh-finding').first
        first.locator('summary').click()
        line = first.locator('blockquote').text_content()
        assert line == 'Local ticket prices'
        first.locator('[data-trace]').click()
        expect(page.locator('#rh-body')).to_contain_text(line)
        expect(page.locator('.rh-compare blockquote')).to_contain_text(NOTE)
        page.click('#rh-back')
        expect(page.locator('#rh-body')).to_contain_text(NOTE)
        page.click('#rh-pick-another')
        page.click('#rh-results [data-kind=word]')
        expect(page.locator('#rh-title')).to_contain_text('Capacity')
        expect(page.locator('.rh-compare blockquote')).to_contain_text(NOTE)
        fits(page)
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        expect(page.locator('.rh-compare blockquote')).to_contain_text(NOTE)
        page.click('#rh-back')
        expect(page.locator('#rh-body')).to_contain_text(NOTE)
        assert page.evaluate('[savedTexts(),deck()]') == original
    print('PASS  Note to exact marked line, manual comparison, side-by-side resume and no mutation')


def personal_connections(browser):
    with reader(browser, legacy=True) as page:
        # Make the relationship precise enough to justify an actual comparison.
        page.evaluate("""id=>{
            const items=deck();
            items.find(c=>c.id===id).answer='Venue capacity can fall in a smaller room. Compare prices per seat.';
            localStorage.setItem(Words.deckKey, JSON.stringify(items));
        }""", WORD)
        page.set_viewport_size({'width': 320, 'height': 700})
        for kind in ('article', 'link', 'highlight', 'bookmark', 'concept', 'insight', 'word', 'note'):
            page.click('#rh-library')
            page.locator(f'#rh-results button[data-kind="{kind}"]').first.click()
            expect(page.locator('#rh-title')).not_to_be_empty()
            expect(page.locator('[data-guess],[data-door],.rh-lens')).to_have_count(0)
            expect(page.locator('#panel')).not_to_contain_text(SIGNATURE)
            expect(page.locator('#panel img[src="/untrusted"]')).to_have_count(0)
            expect(page.locator('#rh-save')).to_be_visible()
            if kind == 'link':
                expect(page.locator('#rh-add-text')).to_be_visible()
            else:
                expect(page.locator('#rh-body')).not_to_be_empty()
            if kind in ('article', 'highlight', 'bookmark', 'note'):
                expect(page.locator('#rh-read')).to_be_visible()
            if kind == 'article':
                expect(page.locator('#rh-invisible')).to_have_count(0)
                expect(page.locator('#rh-read')).to_be_visible()
            findings = page.locator('details.rh-finding')
            if kind in ('note', 'highlight'):
                expect(findings.first).to_be_visible()
            if kind == 'article':
                # A descriptive article without a supported cue should offer a
                # verifiable phrase search, not a made-up interpretation.
                search = page.locator('[data-search-phrase]')
                expect(search).to_be_visible()
                phrase = search.get_attribute('data-search-phrase')
                assert phrase and phrase in FIRST
                search.click()
                expect(page.locator('#rh-query')).to_have_value(phrase)
                expect(page.locator('#rh-results [data-kind=concept]')).to_be_visible()
                expect(page.locator('#rh-results [data-kind=article]')).to_have_count(0)
                page.keyboard.press('Escape')
            for f in findings.all():
                if not f.evaluate('node=>node.open'):
                    f.locator('summary').click()
                assert f.inner_text().strip() != f.locator('summary').inner_text().strip()
                fits(page)
            fits(page)
            if kind != 'note':
                page.click('#rh-exit')
        target = page.locator('[data-related]').filter(has_text='Capacity')
        expect(target).to_have_count(1)
        target.click()
        expect(page.locator('#rh-body')).to_contain_text('Venue capacity')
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


def link_to_article(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        page.select_option('#language', 'tr')
        article = {'id': ARTICLE, 'language': 'tr', 'title': 'Radyo yayınından bir kesit',
                   'updated': 1, 'body': '', 'url': 'https://example.test/?key=' + SIGNATURE}
        page.evaluate('item=>save(libraryKey,[item])', article)
        chapter = page.evaluate('TrailData.tr[0]')
        passage = 'Konuşmanın ana hatları. ' + ', '.join(chapter['terms']) + '.'
        # Turkish glyphs may trigger a lazy local font load, even offline.
        # Allow only that exact static GET and verify it was served by the worker.
        requests = []
        font = page.evaluate("new URL('cards/assets/latin-ext.woff2',location.href).href")
        page.on('request', lambda req: requests.append(req))
        tab(page,'library')
        page.click(f'#article-{ARTICLE} [data-trail]')
        expect(page.locator('#rh-add-text')).to_be_visible()
        expect(page.locator('#rh-read')).to_be_hidden()
        expect(page.locator('#panel')).not_to_contain_text(SIGNATURE)
        page.click('#rh-add-text')
        expect(page.locator('#article-url')).to_have_value(article['url'])
        page.fill('#body',passage)
        page.click('#paste .paste-submit .primary')
        expect(page.locator('#paste')).to_be_hidden()
        changed, = page.evaluate('savedTexts()')
        assert changed['id'] == ARTICLE and changed['url'] == article['url'] and changed['body'] == passage
        tab(page,'train')
        page.click('#rh-resume')
        expect(page.locator('#rh-read')).to_be_visible()
        expect(page.locator('#rh-add-text')).to_be_hidden()
        expect(page.locator('#rh-body')).to_contain_text(passage)
        page.locator('[data-chapter]').filter(has_text=chapter['title']).click()
        expect(page.locator('#rh-title')).to_have_text(chapter['title'])
        page.click('#rh-back')
        expect(page.locator('#rh-body')).to_contain_text(passage)
        page.evaluate('document.fonts.ready')
        for req in requests:
            assert (req.url, req.method, req.resource_type) == (font, 'GET', 'font')
            assert req.response().from_service_worker
        assert SIGNATURE not in page.evaluate("localStorage.getItem('neon-investigation-v1-tr')")
    print('PASS  Turkish link to full text, same record, offline authored connection and private URL')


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



def conceptual_discovery(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        ids = page.evaluate("""() => {
            const a={id:crypto.randomUUID(),language:'en',title:'School rewards',body:'Teaching to the test changes allocation of class time.'};
            const b={id:crypto.randomUUID(),language:'en',title:'Business rewards',body:'Background material. '.repeat(1500)+'Metric gaming occurs when rewards depend on an indicator.'};
            save(libraryKey,[a,b]);
            return [a.id,b.id];
        }""")
        page.click('#rh-library')
        page.locator('#rh-results button').filter(has_text='School rewards').click()
        expect(page.locator('.rh-deep h2')).to_have_text('Conceptual discoveries')
        expect(page.locator('.rh-lens h3')).to_have_text('When a measure becomes a target')
        bridge=page.locator('.rh-bridges button').filter(has_text='Business rewards')
        expect(bridge).to_contain_text('Metric gaming')
        fits(page)
        page.click('[data-save-lens]')
        assert 'indicator' in page.locator('#concept-answer').input_value()
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        card=page.evaluate('deck().at(-1)')
        assert {r['id'] for r in card['origins']} == set(ids)
        assert 'Possible connection' in card['answer']
        tab(page,'train')
        page.click('#rh-resume')
        bridge.click()
        expect(page.locator('#rh-title')).to_have_text('Business rewards')
        expect(page.locator('#rh-body')).to_contain_text('Metric gaming')
        page.click('#rh-back')
        expect(page.locator('#rh-title')).to_have_text('School rewards')
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        expect(page.locator('.rh-lens h3')).to_have_text('When a measure becomes a target')
        fits(page)
    print('PASS  Conceptual connection, deep offset, saved hypothesis with both origins and offline resume')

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
            no_forced_connection(browser)
            inspect_and_compare(browser)
            personal_connections(browser)
            conceptual_discovery(browser)
            new_material(browser)
            link_to_article(browser)
        finally:
            browser.close()
