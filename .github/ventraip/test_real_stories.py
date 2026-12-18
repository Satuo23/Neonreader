"""Neon Reader 9.2. Run with python3 -B .github/ventraip/test_real_stories.py.

Requires Playwright Chromium. A loopback PWA is disconnected after installation.
No publisher link is followed and no account, email or AI service is used.
"""
import json
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from test_collision import ROOT, fits
from test_episode_live import isolated, offline, server
from test_personal import ARTICLE, ARTICLE_REF, SIGNATURE
from test_trails import open_story, reader, tab


FIRST = 24
END = 44
BOOKMARK = 'neon-rabbit-hole-v1-'


def mystery(page, story):
    """No spoilers or personal suggestions until the reader chooses to continue."""
    expect(page.locator('#rh-title')).to_have_text(story['title'])
    expect(page.locator('#rh-body')).to_contain_text(story['hook'].splitlines()[0])
    expect(page.locator('.rh-guess')).to_have_count(2)
    for i, choice in enumerate(story['choices']):
        expect(page.locator(f'.rh-guess[data-guess="{i}"]')).to_contain_text(choice)
    expect(page.locator('#rh-skip')).to_be_visible()
    for selector in ['#rh-payoff', '#rh-source', '#rh-save', '#rh-match', '[data-door]']:
        expect(page.locator(selector).first).to_be_hidden()
    assert story['payoff'].splitlines()[0] not in page.inner_text('#panel')
    fits(page)


def revealed(page, story):
    expect(page.locator('#rh-title')).to_have_text(story['title'])
    payoff = page.locator('#rh-payoff')
    expect(payoff).to_be_visible()
    expect(payoff.locator('#rh-answer')).to_have_text(story['choices'][story['correct']])
    for paragraph in story['payoff'].splitlines():
        if paragraph:
            expect(payoff).to_contain_text(paragraph)
    references = [story['source']]
    if story['source'].get('extra'):
        references.append(story['source']['extra'])
    links = payoff.locator('a')
    expect(links).to_have_count(len(references))
    expect(links.first).to_have_attribute('id', 'rh-source')
    for i, ref in enumerate(references):
        source = links.nth(i)
        expect(source).to_be_visible()
        expect(source).to_contain_text(ref['label'])
        expect(source).to_have_attribute('target', '_blank')
        expect(source).to_have_attribute('referrerpolicy', 'no-referrer')
        assert {'noopener', 'noreferrer'} <= set(source.get_attribute('rel').split())
        href = source.get_attribute('href')
        assert href == ref['url'] and urlsplit(href).scheme == 'https'
    expect(page.locator('#rh-save')).to_be_visible()
    expect(page.locator('[data-door]:visible')).to_have_count(3)
    fits(page)


def featured_stories(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        for lang in ('en','tr'):
            page.select_option('#language',lang)
            stories = page.evaluate('l=>TrailData[l].slice(24)',lang)
            for i in range(len(stories)):
                story = stories[(7*i)%len(stories)]
                expect(page.locator('#rh-hero-title')).to_have_text(story['title'])
                expect(page.locator('#rh-teaser')).to_have_text(story['teaser'])
                fits(page)
                page.locator('#rh-shuffle').press('Enter')
            page.click('#rh-start')
            page.click('#rh-skip')
            page.click('#rh-exit')
            expect(page.locator('#rh-hero-title')).not_to_have_text(stories[0]['title'])
            expect(page.locator('#rh-resume')).to_contain_text(stories[0]['title'])
    print('PASS  Offline featured teasers, both languages, fresh recommendations, saved resume')


def all_mysteries(browser):
    """Cover every English/Turkish reveal, its reference and its three destinations."""
    with reader(browser) as page:
        page.set_viewport_size({'width': 320, 'height': 700})
        assert page.evaluate("caches.match('/trail-stories.js').then(Boolean)")
        data = page.evaluate('TrailData')
        for lang in ('en', 'tr'):
            page.select_option('#language', lang)
            stories = data[lang]
            for i in range(FIRST, END):
                story = stories[i]
                if i == FIRST:
                    expect(page.locator('#rh-hero-title')).to_have_text(story['title'])
                    page.locator('#rh-start').press('Enter')
                else:
                    open_story(page, i)
                mystery(page, story)
                # Every story is tried once each way, including incorrect predictions.
                pick = story['correct'] if lang == 'en' else 1 - story['correct']
                page.locator(f'.rh-guess[data-guess="{pick}"]').press('Enter')
                revealed(page, story)
                for j, dest in enumerate(story['doors']):
                    expect(page.locator(f'[data-door="{j}"]')).to_contain_text(stories[dest]['title'])
                page.click('#rh-exit')
        assert page.evaluate('[deck(), reviews(), readRecords()]') == [[], [], []]
    print('PASS  20 bilingual true stories, 40 reveals, 120 routes, reference links and mobile fit')


def privacy_and_resume(browser):
    with reader(browser, mobile=False) as page:
        stories = page.evaluate('TrailData.en')
        first = stories[FIRST]
        snapshots = []
        for action in ['[data-guess="0"]', '[data-guess="1"]', '#rh-skip']:
            open_story(page, FIRST)
            mystery(page, first)
            page.click(action)
            revealed(page, first)
            snapshots.append(page.evaluate('key => localStorage.getItem(key)', BOOKMARK+'en'))
            page.click('#rh-exit')
            page.click('#rh-clear')
        assert snapshots[0] and len(set(snapshots)) == 1, 'Guess or skip leaked into the saved trail'
        assert json.loads(snapshots[0]) == [{'id': FIRST, 'seen': True}]
        open_story(page, FIRST)
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        mystery(page, first)
        page.click('#rh-skip')
        for j, dest in enumerate(first['doors']):
            page.click(f'[data-door="{j}"]')
            expect(page.locator('#rh-title')).to_have_text(stories[dest]['title'])
            page.click('#rh-back')
            revealed(page, first)
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.select_option('#language', 'tr')
        expect(page.locator('#rh-resume')).to_be_hidden()
        page.select_option('#language', 'en')
        page.click('#rh-resume')
        revealed(page, first)
        page.click('#rh-save')
        expect(page.locator('#concept-question')).to_have_value(first['title'])
        page.click('#concept-cancel')
        assert page.evaluate('deck()') == []
    print('PASS  Guess privacy, skip, backtracking, unrevealed and revealed resume, language isolation')


def personal_match(browser):
    with reader(browser) as page:
        # Personal text is created offline. A unique marker must stay out of links,
        # unrelated storage, route history and the Galaxy card.
        marker = 'personal-Parkes-fixture'
        article = {'id': ARTICLE, 'title': 'My visit to Parkes', 'language': 'en', 'updated': 1,
                   'body': f'The Parkes radio telescope in Australia heard signals at lunchtime. {marker}',
                   'url': 'https://example.test/private?key=' + SIGNATURE}
        requests = []
        page.on('request', lambda request: requests.append((request.method, request.url)))
        page.evaluate('article=>save(libraryKey,[article])', article)
        page.click('#rh-start')
        expect(page.locator('#rh-match')).to_be_hidden()
        page.click('#rh-skip')
        expect(page.locator('#rh-match')).to_contain_text(article['title'])
        expect(page.locator('#rh-source')).to_have_attribute(
            'href', page.evaluate('i=>TrailData.en[i].source.url', FIRST))
        assert not requests, 'Revealing a source or connecting a local article initiated a request'
        page.click('#rh-match')
        expect(page.locator('#rh-body')).to_contain_text(marker)
        expect(page.locator('#panel')).not_to_contain_text(SIGNATURE)
        page.click('#rh-save')
        page.fill('#concept-question', 'Which detail changed my interpretation?')
        page.fill('#concept-answer', 'The timing suggested looking nearby.')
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
        revealed(page, page.evaluate('i=>TrailData.en[i]', FIRST))
    print('PASS  Offline Library connection, no background request, explicit Galaxy save, private source')


def existing_install(browser):
    """Restore a 9.0 route by its old numeric IDs after the offline cache changes."""
    with server(ROOT) as srv, isolated(browser, srv, mobile=True) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/help.html')
        page.evaluate("""async key => {
            await caches.open('neon-reader-v9.0-trails-1');
            await caches.open('neon-reader-v9.1-stories-1');
            localStorage.setItem(key, JSON.stringify([{id:0},{id:1}]));
        }""", BOOKMARK+'en')
        page.goto(srv.origin + '/index.html')
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'", timeout=30000)
        keys = page.evaluate('caches.keys()')
        assert {'neon-reader-v9.0-trails-1','neon-reader-v9.1-stories-1'}.isdisjoint(keys)
        assert 'neon-reader-v9.2-invisible-1' in keys
        for path in ['/invisible.js', '/invisible.css']:
            assert page.evaluate("path=>caches.match(path).then(Boolean)",path)
        offline(ctx, srv, True)
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        expect(page.locator('#rh-title')).to_have_text('Can a whole room disagree in silence?')
        page.click('#rh-back')
        expect(page.locator('#rh-title')).to_have_text('Why do we protect beliefs that make us unhappy?')
        expect(page.locator('[data-door]:visible')).to_have_count(3)
        expect(page.locator('#rh-skip')).to_be_hidden()
    print('PASS  9.0 and 9.1 cache retirement and offline resumption of the original library of questions')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            existing_install(browser)
            privacy_and_resume(browser)
            personal_match(browser)
            featured_stories(browser)
            all_mysteries(browser)
        finally:
            browser.close()
