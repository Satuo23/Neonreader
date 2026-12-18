"""Playwright regressions for connecting personal material in Galaxy.

Run python3 -B .github/ventraip/test_personal.py. Only a disposable loopback
PWA and a fully intercepted mock origin are used. No production AI calls.
"""
import json
import os
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

from test_collision import MockSite, ORIGIN, QUESTION, ROOT, fits
from test_episode_live import DRAFT, MARKER, isolated, offline, server


ARTICLE, OTHER, BOOKMARK, MARK, LINK, WORD, STAR, PEER, FOREIGN = [str(uuid4()) for _ in range(9)]
ARTICLE_REF = {'kind': 'article', 'id': ARTICLE}
NOTE_REF = {'kind': 'note', 'id': OTHER, 'part': MARK}
FIRST = 'Scarcity can increase prices when seats are limited.'
NOTE = 'Check the venue capacity before comparing prices.'
ANSWER = 'Smaller venues could explain the price change.'
SIGNATURE = 'must-never-leave-the-browser'


def seed(page, lang='en', stars=False):
    article = {'id': ARTICLE, 'language': lang, 'updated': 4,
               'title': 'Scarcity <img src="/untrusted">' if lang == 'en' else 'Kıtlık ve fiyatlar',
               'body': FIRST + ' Hidden ending. ' * 90 + ' Restricted seats in the gallery.',
               'url': 'https://example.test/?key=' + SIGNATURE}
    other = {'id': OTHER, 'language': lang, 'updated': 3, 'title': 'Venues' if lang == 'en' else 'Salonlar',
             'body': 'Local ticket prices changed after a move to a smaller venue.',
             'highlights': [{'id': MARK, 'start': 0, 'end': 19, 'note': NOTE}],
             'bookmarks': [{'id': BOOKMARK, 'position': 6, 'label': 'Ticket prices', 'updated': 1}]}
    articles = [article, other,
                {'id': LINK, 'language': lang, 'updated': 2, 'title': 'Link without article text',
                 'body': '', 'url': 'https://example.test/link?token=' + SIGNATURE},
                {'id': FOREIGN, 'language': 'tr' if lang == 'en' else 'en',
                 'title': 'Wrong language', 'body': 'Other-language-only marker', 'updated': 1}]
    base = {'language': lang, 'created': 1, 'updated': 7, 'due': 100, 'level': 1}
    cards = [{**base, 'id': WORD, 'term': 'Capacity', 'answer': 'How many can fit.'}]
    if stars:
        concept = {**base, 'kind': 'concept', 'depth': 2}
        cards.extend([{**concept, 'id': STAR, 'term': 'What limits supply?', 'answer': FIRST},
                      {**concept, 'id': PEER, 'term': 'What changed?', 'answer': 'The stage moved.'}])
    page.evaluate("""([articles,cards,key,draft])=>{
        localStorage.setItem(key,draft);
        localStorage.setItem(libraryKey,JSON.stringify(articles));
        localStorage.setItem(Words.deckKey,JSON.stringify(cards));
    }""", [articles, cards, DRAFT, MARKER])
    return articles, cards


def select(page, kind, title=None):
    page.select_option('#col-kind', kind)
    results = page.locator(f'#col-results button[data-kind="{kind}"]')
    if title:
        results = results.filter(has_text=title)
    expect(results).to_have_count(1)
    results.click()


def begin(page):
    expect(page.locator('#col-start')).to_be_enabled()
    page.click('#col-start')
    expect(page.locator('#col-question')).to_be_visible()
    assert 0 < len(page.inner_text('#col-question').strip()) <= 160
    fits(page)


def save_insight(page, reply):
    page.fill('#col-answer', reply)
    page.click('#col-reveal')
    expect(page.locator('#col-bridge')).not_to_be_empty()
    page.click('#col-save')
    expect(page.locator('#concept-answer')).to_have_value(reply)
    before = page.evaluate('deck()')
    page.click('#concept-submit')
    expect(page.locator('#concept-form')).to_be_hidden()
    after = page.evaluate('deck()')
    assert after[:-1] == before, 'Pairing changed existing cards or review dates'
    card = after[-1]
    assert card['studyType'] == 'insight' and card['answer'] == reply
    assert card['due'] - card['created'] == 86400000
    expect(page.locator('#gx-pick')).to_have_value(card['id'])
    expect(page.locator('#gx-detail .gx-origin')).to_have_count(2)
    return card


def offline_library(browser):
    with server(ROOT) as srv, isolated(browser, srv, mobile=True) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/index.html')
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        articles, _ = seed(page)
        offline(ctx, srv, True)
        assert page.reload().from_service_worker
        page.click('[data-view=galaxy]')
        page.click('#gx-collision')
        expect(page.locator('#col-picker')).to_be_visible()
        for kind, count in [('article', 2), ('bookmark', 1), ('highlight', 1),
                            ('note', 1), ('link', 1), ('word', 1)]:
            page.select_option('#col-kind', kind)
            expect(page.locator(f'#col-results button[data-kind="{kind}"]')).to_have_count(count)
            expect(page.locator('#col-picker')).not_to_contain_text(SIGNATURE)
        expect(page.locator('#col-picker img')).to_have_count(0)
        page.select_option('#col-kind', 'all')
        for needle in ('Wrong language', 'Kept on the device', SIGNATURE):
            page.fill('#col-search', needle)
            expect(page.locator('#col-results button[data-kind]')).to_have_count(0)
        page.fill('#col-search', 'Scarcity')
        select(page, 'article', 'Scarcity')
        page.fill('#col-search', '')
        select(page, 'note')
        begin(page)
        expect(page.locator('#col-room')).to_contain_text(NOTE)
        expect(page.locator('#col-room')).not_to_contain_text(SIGNATURE)
        card = save_insight(page, ANSWER)
        assert card['origins'] == [ARTICLE_REF, NOTE_REF]
        assert all(secret not in json.dumps(card) for secret in (FIRST, SIGNATURE, NOTE, 'Hidden ending.'))
        assert page.evaluate('savedTexts()') == articles
        page.select_option('#gx-filter', 'cross')
        expect(page.locator('#gx-pick')).to_have_value(card['id'])
        page.select_option('#gx-filter', 'paired')
        expect(page.locator('#gx-map .gx-source-star')).to_have_count(2)
        expect(page.locator('#gx-map path.gx-from')).to_have_count(2)
        page.locator('#gx-map .gx-source-star').filter(has_text='Check the venue').click()
        expect(page.locator('#gx-source p')).to_have_text(NOTE)
        page.click('#gx-source-pair')
        expect(page.locator('#cp-first')).to_contain_text('Check the venue')
        page.click('#sheet-close')
        assert page.reload().from_service_worker
        page.click('[data-view=galaxy]')
        expect(page.locator('#gx-pick')).to_have_value(card['id'])
        expect(page.locator('#gx-detail .gx-origin')).to_have_count(2)
        assert page.evaluate('key=>localStorage.getItem(key)', DRAFT) == MARKER
        # Removing one source must not discard the reader's own insight.
        page.evaluate("id=>save(libraryKey,savedTexts().filter(a=>a.id!==id))", OTHER)
        assert page.reload().from_service_worker
        page.click('[data-view=galaxy]')
        expect(page.locator('#gx-detail h3')).to_have_text(card['term'])
        expect(page.locator('#gx-detail .gx-origin.is-missing')).to_have_count(1)
        expect(page.locator('#gx-detail')).not_to_contain_text(NOTE)
        assert page.evaluate('deck().at(-1)') == card
        assert not set(srv.requests).intersection({'/collision.php', '/account.php', '/untrusted'})
    print('PASS  Offline Galaxy, private picker, notes, article origins, persistence and deletion')


def entry_points(browser):
    with server(ROOT) as srv, isolated(browser, srv, mobile=True) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/index.html')
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        seed(page, lang='tr')
        offline(ctx, srv, True)
        page.select_option('#language', 'tr')
        page.click('[data-view=library]')
        for group, kinds in [('highlights', ['highlight', 'note']), ('bookmarks', ['bookmark'])]:
            page.click(f'#article-{OTHER} .shelf-{group} summary')
            for kind in kinds:
                page.click(f'#article-{OTHER} [data-connect="{kind}"]')
                expect(page.locator('#col-picker')).to_be_visible()
                page.click('#sheet-close')
        page.click('#search-library')
        page.fill('#find-query', 'Capacity')
        page.click('#find-results [data-connect=word]')
        select(page, 'bookmark')
        begin(page)
        page.click('#sheet-close')
        assert len(page.evaluate('deck()')) == 1
        page.click(f'#article-{ARTICLE} .shelf-galaxy[data-connect=article]')
        fits(page)
        select(page, 'word')
        begin(page)
        card = save_insight(page, 'Kapasite azalınca bilet fiyatları yükselebilir.')
        assert card['language'] == 'tr'
        assert card['origins'] == [ARTICLE_REF, {'kind': 'word', 'id': WORD}]
        assert not card.get('links'), 'A vocabulary item cannot be a concept edge'
        assert page.evaluate('key=>localStorage.getItem(key)', DRAFT) == MARKER
    print('PASS  Turkish library, highlight, note, bookmark and search routes, word and article pairing')


def pasted_text(browser):
    with server(ROOT) as srv, isolated(browser, srv, mobile=True) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/index.html')
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        seed(page)
        offline(ctx, srv, True)
        page.click('#daily-collision')
        page.fill('#col-answer', ANSWER)
        page.click('#col-mine')
        page.click('#cp-back')
        expect(page.locator('#col-answer')).to_have_value(ANSWER)
        page.click('#col-mine')
        select(page, 'link')
        page.click('#cp-write')
        page.fill('#cp-edit', 'Link without article text')
        expect(page.locator('#col-start')).to_be_disabled()
        pasted = 'Never persisted by selection alone <img src="/untrusted">'
        page.fill('#cp-edit', pasted)
        fits(page)
        begin(page)
        expect(page.locator('#col-room')).to_contain_text(pasted)
        expect(page.locator('#col-room img')).to_have_count(0)
        expect(page.locator('#col-room')).not_to_contain_text(SIGNATURE)
        page.fill('#col-answer', ANSWER)
        cue = page.inner_text('#col-question')
        page.click('#col-next')
        expect(page.locator('#col-question')).not_to_have_text(cue)
        page.click('#col-prev')
        expect(page.locator('#col-answer')).to_have_value(ANSWER)
        page.click('#col-save')
        page.click('#concept-cancel')
        expect(page.locator('#col-answer')).to_have_value(ANSWER)
        page.click('#sheet-close')
        assert pasted not in page.evaluate('JSON.stringify([localStorage,sessionStorage])')
        assert len(page.evaluate('deck()')) == 1
    print('PASS  Today, title-only link, duplicate prevention, paste privacy and unsaved answer recovery')


def stars(browser):
    with server(ROOT) as srv, isolated(browser, srv, mobile=False) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/index.html')
        _, cards = seed(page, stars=True)
        page.click('[data-view=galaxy]')
        page.select_option('#gx-pick', STAR)
        page.click('#gx-pair-star')
        select(page, 'article', 'Venues')
        begin(page)
        expect(page.locator('#col-room')).to_contain_text(cards[1]['term'])
        page.click('#sheet-close')
        page.select_option('#gx-other', PEER)
        page.click('#gx-preview')
        page.click('#gx-collide-both')
        card = save_insight(page, ANSWER)
        assert set(card['links']) == {STAR, PEER}
        assert card['origins'] == [{'kind': 'concept', 'id': i} for i in (STAR, PEER)]
        expect(page.locator('#gx-map button')).to_have_count(3)
        expect(page.locator('#gx-map path.gx-direct')).to_have_count(2)
        assert page.evaluate('deck()') == [*cards, card]
    print('PASS  Galaxy star selection, comparison and two real, non-destructive links')


def stale_source(browser):
    with server(ROOT) as srv, isolated(browser, srv, mobile=False) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/index.html')
        seed(page)
        page.click('[data-view=galaxy]')
        page.click('#gx-collision')
        select(page, 'article', 'Venues')
        select(page, 'word')
        # Simulate another tab editing a source after the first selection.
        page.evaluate("id=>save(libraryKey,savedTexts().map(a=>a.id===id?{...a,body:a.body+' More text.'}:a))", OTHER)
        page.click('#col-start')
        expect(page.locator('#col-picker-status')).not_to_be_empty()
        expect(page.locator('#col-room')).to_have_count(0)
        page.click('#sheet-close')
        page.click('#gx-collision')
        select(page, 'article', 'Venues')
        select(page, 'word')
        begin(page)
        page.fill('#col-answer', ANSWER)
        page.click('#col-save')
        page.evaluate("id=>save(libraryKey,savedTexts().filter(a=>a.id!==id))", OTHER)
        page.click('#concept-submit')
        expect(page.locator('#concept-feedback')).not_to_be_empty()
        expect(page.locator('#concept-answer')).to_have_value(ANSWER)
        assert len(page.evaluate('deck()')) == 1
        page.uncheck('#concept-origins')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        _, card = page.evaluate('deck()')
        assert card['answer'] == ANSWER and 'origins' not in card and not card.get('links')
    print('PASS  Stale selections, changed source at commit and explicit detached save')


def source_neighbours(browser):
    with server(ROOT) as srv, isolated(browser, srv, mobile=True) as ctx:
        page = ctx.new_page()
        page.goto(srv.origin + '/index.html')
        seed(page)
        page.click('[data-view=galaxy]')
        page.click('#gx-collision')
        select(page, 'article', 'Scarcity')
        select(page, 'word')
        begin(page)
        first = save_insight(page, ANSWER)
        page.click('#gx-collision')
        select(page, 'article', 'Scarcity')
        select(page, 'bookmark')
        begin(page)
        second = save_insight(page, 'The second source offers more background.')
        assert second['id'] != first['id']
        page.locator('#gx-origins .gx-origin').first.click()
        expect(page.locator('[data-source-idea]')).to_have_count(1)
        page.locator('[data-source-idea]').click()
        expect(page.locator('#gx-pick')).to_have_value(first['id'])
        page.click('#gx-pair-star')
        select(page, 'article', 'Venues')
        begin(page)
        page.fill('#col-answer', 'Private unsaved answer')
        page.click('#col-save')
        expect(page.locator('#concept-answer')).to_have_value('Private unsaved answer')
        page.evaluate("window.dispatchEvent(new Event('neon-account-clear'))")
        expect(page.locator('#concept-form')).to_have_count(0)
        assert page.evaluate('deck().length') == 3
        assert 'Private unsaved answer' not in page.evaluate('JSON.stringify([localStorage,sessionStorage])')
    print('PASS  Navigate between insights through the same source and discard private editor on sign-out')


def mock_ai(browser):
    mock = MockSite('paid')
    ctx = browser.new_context(service_workers='block', viewport={'width': 320, 'height': 700},
                              is_mobile=True, has_touch=True, reduced_motion='reduce')
    ctx.route('**/*', mock.route)
    page = ctx.new_page()
    page.on('pageerror', lambda e: mock.errors.append(str(e)))
    page.set_default_timeout(6000)
    page.add_init_script("""sessionStorage.setItem('neon-reader-tab-v1',JSON.stringify({
        email:'reader@example.test',tab:'1'.repeat(64),tag:crypto.randomUUID(),
        expires:Math.ceil(Date.now()/1000)+3600
    }))""")
    try:
        page.goto(ORIGIN + '/index.html')
        seed(page)
        page.click('[data-view=galaxy]')
        page.click('#gx-collision')
        page.fill('#col-search', 'Restricted seats')
        select(page, 'article', 'Scarcity')
        page.fill('#col-search', '')
        select(page, 'note')
        begin(page)
        assert mock.calls == []
        page.click('#col-ai')
        expect(page.locator('#col-left')).to_be_editable()
        excerpt = page.input_value('#col-left')
        assert len(excerpt) <= 800 and 'Restricted seats' in excerpt and FIRST not in excerpt
        expect(page.locator('#col-right')).to_have_value(NOTE)
        assert mock.calls == [{'action': 'status'}]
        page.fill('#col-left', FIRST)
        page.click('#col-generate')
        expect(page.locator('#col-question')).to_have_text(QUESTION)
        assert mock.calls[1] == {'action': 'generate', 'left': FIRST, 'right': NOTE, 'language': 'en'}
        page.fill('#col-answer', ANSWER)
        page.click('#col-coach')
        expect(page.locator('#col-review')).to_be_visible()
        assert len(mock.calls) == 2
        page.evaluate('articleAccount.signOut()')
        expect(page.locator('#col-review')).to_be_hidden()
        expect(page.locator('#dialog')).not_to_contain_text(QUESTION)
        assert not mock.errors and len(mock.calls) == 2
        assert page.evaluate('key=>localStorage.getItem(key)', DRAFT) == MARKER
    finally:
        ctx.close()
    print('PASS  Personal sources only sent after confirmation, edited excerpts, sign-out and draft safety')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            offline_library(browser)
            entry_points(browser)
            pasted_text(browser)
            stars(browser)
            stale_source(browser)
            source_neighbours(browser)
            mock_ai(browser)
        finally:
            browser.close()
