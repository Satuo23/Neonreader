"""Neon Reader 9.5 offline investigation and migration tests.

Run python3 -B .github/ventraip/test_real_stories.py with Playwright and
Chromium. The PWA is disconnected after its loopback install. No reference
link is followed and no account or generation service is contacted.
"""
import json
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from test_collision import ROOT, fits
from test_episode_live import isolated, offline, server
from test_personal import ARTICLE, ARTICLE_REF, MARK, SIGNATURE
from test_trails import open_story, reader, tab


BOOKMARK = 'neon-investigation-v1-'
OLD = 'neon-rabbit-hole-v1-'
WORKER = 'neon-reader-v9.5-home-1'
RETIRED = ('neon-reader-v9.0-trails-1', 'neon-reader-v9.1-stories-1', 'neon-reader-v9.2-invisible-1', 'neon-reader-v9.3-investigations-2', 'neon-reader-v9.4-connections-1')


def saved(page, language='en'):
    return page.evaluate('k => JSON.parse(localStorage.getItem(k))', BOOKMARK + language)


def before_decision(page, story):
    expect(page.locator('#rh-title')).to_have_text(story['title'])
    for p in story['body'].split('\n\n'):
        expect(page.locator('#rh-body')).to_contain_text(p)
    expect(page.locator('#rh-decide [data-choice]')).to_have_count(2)
    expect(page.locator('[data-guess],#rh-skip,[data-door],.rh-lens')).to_have_count(0)
    expect(page.locator('#rh-payoff')).to_be_hidden()
    for i, choice in enumerate(story['choices']):
        expect(page.locator(f'#rh-decide [data-choice="{i}"]')).to_contain_text(choice['label'])
        expect(page.locator('#panel')).not_to_contain_text(choice['result'].splitlines()[0])
    fits(page)


def after_decision(page, story, choice):
    expect(page.locator('#rh-title')).to_have_text(story['title'])
    outcome = page.locator('#rh-payoff')
    expect(outcome).to_be_visible()
    for paragraph in story['choices'][choice]['result'].split('\n\n'):
        expect(outcome).to_contain_text(paragraph)
    expect(outcome).not_to_contain_text(story['choices'][1-choice]['result'])
    expect(page.locator('#rh-other')).to_be_visible()
    expect(page.locator('#rh-save')).to_be_visible()
    expect(page.locator('#rh-next' if story['part'] < story['total'] else '#rh-finish')).to_be_visible()
    fits(page)


def references(page, story):
    """The listed evidence must lead out safely, without opening an external page."""
    assert story['sources']
    expect(page.locator('#rh-source')).to_have_count(1)
    links = page.locator('#panel a[href^="https://"]').evaluate_all(
        """links => links.map(a=>({href:a.getAttribute('href'), target:a.target, rel:a.rel,
            policy:a.referrerPolicy, title:a.textContent.trim()}))""")
    for source in story['sources']:
        assert urlsplit(source['url']).scheme == 'https'
        matches = [a for a in links if a['href'] == source['url']]
        assert matches, (source['url'], story['title'])
        for a in matches:
            assert source['title'] in a['title']
            assert a['target'] == '_blank' and a['policy'] == 'no-referrer'
            assert {'noopener', 'noreferrer'} <= set(a['rel'].split())


def featured_stories(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        for lang in ('en', 'tr'):
            page.select_option('#language', lang)
            first = page.evaluate('l=>TrailData[l].filter(c=>c.part===1)', lang)
            assert len(first) == 3
            seen = set()
            for _ in range(3):
                seen.add(page.inner_text('#rh-hero-title').strip())
                expect(page.locator('#rh-teaser')).not_to_be_empty()
                fits(page)
                page.locator('#rh-shuffle').press('Enter')
            assert seen == {c['seriesTitle'] for c in first}
            expect(page.locator('#rh-hero-title')).to_have_text(first[0]['seriesTitle'])
            page.locator('#rh-start').press('Enter')
            before_decision(page, first[0])
            page.click('#rh-exit')
            expect(page.locator('#rh-resume')).to_be_visible()
    print('PASS  All three investigations in English and Turkish on a narrow offline phone')


def all_chapters(browser):
    """Both outcomes for every chapter and language. Check the complete path to each ending."""
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        assert page.evaluate("caches.match('/trail-stories.js').then(Boolean)")
        data = page.evaluate('TrailData')
        for lang in ('en', 'tr'):
            page.select_option('#language', lang)
            stories = data[lang]
            assert len(stories) == 20
            page.click('#rh-all')
            expect(page.locator('[data-story]')).to_have_count(len(stories))
            fits(page)
            page.keyboard.press('Escape')
            for i, story in enumerate(stories):
                if story['part'] == 1:
                    open_story(page, i)
                before_decision(page, story)
                pick = int(lang == 'tr')
                page.locator(f'#rh-decide [data-choice="{pick}"]').press('Enter')
                after_decision(page, story, pick)
                references(page, story)
                page.click('#rh-other')
                after_decision(page, story, 1-pick)
                assert saved(page, lang)[-1] == {'id': i, 'choice': 1-pick}
                if story['part'] < story['total']:
                    assert stories[i+1]['series'] == story['series']
                    page.click('#rh-next')
                    echo = story['choices'][1-pick]['echo']
                    assert echo != story['choices'][pick]['echo']
                    expect(page.locator('.rh-echo')).to_contain_text(echo)
                else:
                    page.click('#rh-ending summary')
                    timeline = page.locator('#rh-ending [data-return]')
                    expect(timeline).to_have_count(story['total'])
                    assert all(ch['choices'][1-pick]['label'] in record
                               for ch, record in zip(stories[i+1-story['total']:i+1], timeline.all_text_contents()))
                    page.click('#rh-finish')
                    expect(page.locator('#rh-start')).to_be_visible()
        assert page.evaluate('[deck(), reviews(), readRecords()]') == [[], [], []]
    print('PASS  20 bilingual chapters, 80 outcomes, 6 complete paths, source links and mobile layout')


def revisiting_an_ending(browser):
    with reader(browser) as page:
        stories = page.evaluate("TrailData.en.filter(c=>c.series==='identity')")
        first, second = stories[:2]
        # A deep jump offers a way to read the missing earlier chapters.
        open_story(page, 1)
        page.click('#rh-begin')
        before_decision(page, first)
        page.click('#rh-exit')
        open_story(page, 0)
        for chapter in stories:
            page.click('[data-choice="0"]')
            if chapter['part'] < chapter['total']:
                page.click('#rh-next')
        page.click('#rh-ending summary')
        page.locator('#rh-ending [data-return]').first.click()
        after_decision(page, first, 0)
        page.click('#rh-other')
        page.click('#rh-next')
        before_decision(page, second)
        expect(page.locator('.rh-echo')).to_contain_text(first['choices'][1]['echo'])
        assert saved(page) == [{'id': 0, 'choice': 1}, {'id': 1}]
    print('PASS  Direct chapter navigation, timeline revision, new consequence and no stale later decisions')


def privacy_and_resume(browser):
    with reader(browser, mobile=False) as page:
        first, second = page.evaluate('TrailData.en.slice(0,2)')
        open_story(page, 0)
        assert saved(page) == [{'id': 0}]
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        before_decision(page, first)
        page.click('[data-choice="0"]')
        after_decision(page, first, 0)
        page.click('#rh-next')
        before_decision(page, second)
        assert saved(page) == [{'id': 0, 'choice': 0}, {'id': 1}]
        page.click('#rh-back')
        after_decision(page, first, 0)
        page.click('#rh-other')
        assert saved(page) == [{'id': 0, 'choice': 1}]
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.select_option('#language', 'tr')
        expect(page.locator('#rh-resume')).to_be_hidden()
        page.select_option('#language', 'en')
        page.click('#rh-resume')
        after_decision(page, first, 1)
        page.click('#rh-save')
        expect(page.locator('#concept-form')).to_be_visible()
        page.click('#concept-cancel')
        assert page.evaluate('deck()') == []
        page.click('#rh-exit')
        page.click('#rh-clear')
        assert not saved(page)
        assert page.reload().from_service_worker
        expect(page.locator('#rh-resume')).to_be_hidden()
    print('PASS  Local path identifiers only, changed decisions, history, offline resume and clearing')


def personal_match(browser):
    with reader(browser) as page:
        # Deliberate multi-term match. No title, text or URL may enter the route.
        first = page.evaluate('TrailData.en[0]')
        marker = 'private-article-sentinel'
        article = {'id': ARTICLE, 'title': 'Archive of radio interviews', 'language': 'en', 'updated': 1,
                   'body': ', '.join(first['terms']) + f'. {marker}.',
                   'url': 'https://example.test/private?key=' + SIGNATURE}
        requests = []
        page.on('request', lambda request: requests.append((request.method, request.url)))
        page.evaluate('article=>save(libraryKey,[article])', article)
        page.click('#rh-start')
        page.click('[data-choice="0"]')
        hits = page.locator('[data-related]').filter(has_text=article['title'])
        expect(hits).to_have_count(1)
        assert not requests
        hits.first.click()
        expect(page.locator('#rh-body')).to_contain_text(marker)
        expect(page.locator('#panel')).not_to_contain_text(SIGNATURE)
        step, matched = saved(page)
        assert step == {'id': 0, 'choice': 0}
        assert set(matched) == {'key', 'offset'} and matched['key'] == f'article:{ARTICLE}:'
        assert 0 <= matched['offset'] < article['body'].index(marker)
        page.click('#rh-save')
        page.fill('#concept-question', 'Which detail changed my interpretation?')
        page.fill('#concept-answer', 'The transcript left out the end of the interview.')
        page.click('#concept-submit')
        expect(page.locator('#gx-pick')).to_be_visible()
        card, = page.evaluate('deck()')
        assert card['origins'] == [ARTICLE_REF]
        assert page.evaluate('savedTexts()') == [article]
        elsewhere = page.evaluate("""() => JSON.stringify([location.href, history.state, sessionStorage,
            Object.entries(localStorage).filter(([key]) => key !== libraryKey)])""")
        assert all(secret not in elsewhere for secret in (marker, SIGNATURE))
        assert not requests
        tab(page, 'train')
        page.click('#rh-resume')
        page.click('#rh-back')
        after_decision(page, first, 0)
    print('PASS  Authored evidence to personal article, safe Galaxy source, no requests or copied text')


def private_suggestion(browser):
    with reader(browser) as page:
        marker = 'note-visible-only-on-open'
        words = ', '.join(page.evaluate('TrailData.en[0].terms'))
        article = {'id': ARTICLE, 'title': 'Archive folder 85', 'language': 'en', 'updated': 1,
                   'body': 'The tape was labelled 85.',
                   'highlights': [{'id': MARK, 'start': 0, 'end': 8, 'note': words + '. ' + marker}]}
        page.evaluate('article=>save(libraryKey,[article])', article)
        page.click('#rh-start')
        page.click('[data-choice="0"]')
        annotation = page.locator('[data-related]').filter(has_text=article['title'])
        expect(annotation).to_have_count(1)
        expect(annotation).to_contain_text('Note')
        # Shared terms may label the match, but the note itself is private.
        expect(page.locator('#panel')).not_to_contain_text(marker)
        annotation.click()
        expect(page.locator('#rh-body')).to_contain_text(marker)
        assert marker not in json.dumps(saved(page))
        page.click('#rh-exit')
        expect(page.locator('main')).not_to_contain_text(marker)
    print('PASS  Private note evidence hidden until explicit selection')


def existing_install(browser):
    """Retired numeric IDs must never silently redirect to unrelated new chapters."""
    with server(ROOT) as srv, isolated(browser, srv, mobile=True) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/help.html')
        legacy = [{'id': 0}, {'id': 1}, {'id': 24, 'seen': True}]
        old_mark = 'neon-ink-v1-en-story-0'
        page.evaluate("""async ([key,route,ink,cachesToSeed]) => {
            for(const name of cachesToSeed) await caches.open(name);
            localStorage.setItem(key,JSON.stringify(route));
            localStorage.setItem(ink,'archived highlight');
        }""", [OLD+'en', legacy, old_mark, RETIRED])
        page.goto(srv.origin + '/index.html')
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'", timeout=30000)
        keys = page.evaluate('caches.keys()')
        assert set(RETIRED).isdisjoint(keys) and WORKER in keys
        for path in ('/trail-stories.js','/trail.js','/trail-sources.js','/trail-data.js','/invisible.js','/trail.css'):
            assert page.evaluate("path=>caches.match(path).then(Boolean)",path)
        offline(ctx, srv, True)
        assert page.reload().from_service_worker
        expect(page.locator('#rh-legacy')).to_be_visible()
        expect(page.locator('#rh-resume')).to_be_hidden()
        page.click('#rh-start')
        expect(page.locator('#rh-title')).to_have_text(page.evaluate('TrailData.en[0].title'))
        expect(page.locator('#rh-body mark')).to_have_count(0)
        assert page.evaluate('key=>localStorage.getItem(key)',old_mark) == 'archived highlight'
        assert page.evaluate('k=>JSON.parse(localStorage.getItem(k))', OLD+'en') == legacy
    with reader(browser, legacy=True) as page:
        key = f'article:{ARTICLE}:'
        at = page.evaluate("id=>savedTexts().find(x=>x.id===id).body.indexOf('Restricted seats')",ARTICLE)
        assert at > 640
        mixed = [{'id': 0}, {'key': key, 'offset': at, 'lens': 1}, {'id': 12}]
        page.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[OLD+'en',mixed])
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        expect(page.locator('#rh-body')).to_contain_text('Restricted seats')
        expect(page.locator('#rh-back')).to_be_disabled()
        assert saved(page) == [{'key': key, 'offset': at}]
        assert page.evaluate('k=>JSON.parse(localStorage.getItem(k))',OLD+'en') == mixed
        page.click('#rh-exit')
        page.click('#rh-clear')
        assert page.reload().from_service_worker
        expect(page.locator('#rh-resume')).to_be_hidden()
    print('PASS  Earlier cache retirement, old route isolation, mixed route recovery and deletion')


def practise_with_a_passage(browser):
    with reader(browser) as page:
        item = {'id': ARTICLE, 'language': 'en', 'title': 'Quayside', 'updated': 1,
                'body': 'The ferry leaves our island at dawn. Rain covers the decks.'}
        other = dict(item,id=MARK,title='Cove',body='The crossing takes twelve minutes.')
        page.evaluate('items=>save(libraryKey,items)',[item,other])
        page.click('#rh-start')
        page.click('[data-choice="1"]')
        exercise = page.evaluate('TrailData.en[0].exercise')
        page.click('#rh-apply summary')
        expect(page.locator('#rh-apply')).to_contain_text(exercise)
        page.click('#rh-use')
        page.locator('[data-item]').filter(has_text=item['title']).first.click()
        expect(page.locator('#rh-apply')).to_contain_text(exercise)
        expect(page.locator('#rh-body')).to_have_text(item['body'])
        page.click('#rh-use')
        page.locator('[data-item]').filter(has_text=other['title']).first.click()
        expect(page.locator('#rh-body')).to_have_text(other['body'])
        expect(page.locator('#rh-apply')).to_contain_text(exercise)
        assert len(saved(page)) == 2
        page.click('#rh-back')
        expect(page.locator('#rh-payoff')).to_contain_text(page.evaluate('TrailData.en[0].choices[1].label'))
        assert page.evaluate('savedTexts()') == [item,other]
    print('PASS  Apply a specific chapter to two chosen passages and resume at the same decision')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            existing_install(browser)
            privacy_and_resume(browser)
            practise_with_a_passage(browser)
            personal_match(browser)
            private_suggestion(browser)
            featured_stories(browser)
            revisiting_an_ending(browser)
            all_chapters(browser)
        finally:
            browser.close()
