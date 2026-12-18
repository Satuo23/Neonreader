"""Run with python3 -B .github/ventraip/test_collision.py and Playwright Chromium.

Test the installed PWA offline on loopback. For account tests, intercept every
HTTPS request and supply local assets, a disposable tab and mock API responses.
"""
from contextlib import contextmanager
from mimetypes import guess_type
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from test_episode_live import DRAFT, MARKER, isolated, offline, server


ROOT = Path(__file__).resolve().parents[2]
ORIGIN = 'https://neon.23transfer.com'
API = ORIGIN + '/collision.php'
LEFT = 'A ticket sells for more after a small venue replaces a stadium.'
RIGHT = 'A fan treats the price change as evidence of a better performance.'
ANSWER = 'Fewer seats could explain a higher price for the same music.'
QUESTION = 'Which claim would you test first? <img src="/untrusted">'
BRIDGE = 'Consider a change in capacity. <b>First example</b>'
FEEDBACK = 'You identified an alternative explanation. <em>Well spotted.</em>'
FOLLOW = 'What could you compare next?'
GENERATE = {'action': 'generate', 'language': 'en', 'left': LEFT, 'right': RIGHT}


def fits(page):
    assert page.evaluate("""() => [document.documentElement, ...document.querySelectorAll('dialog[open], #col-room')]
        .every(el => el.scrollWidth <= el.clientWidth + 1)"""), 'Horizontal overflow'


def installed_guest(browser):
    with server(ROOT) as srv, isolated(browser, srv, mobile=True) as ctx:
        page = ctx.new_page()
        requests = []
        page.on('request', lambda req: requests.append(urlsplit(req.url).path))
        page.goto(srv.origin + '/index.html')
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        page.evaluate('([key, value]) => localStorage.setItem(key, value)', [DRAFT, MARKER])
        offline(ctx, srv, True)
        assert page.reload().from_service_worker
        questions = []
        for lang in ('en', 'tr'):
            page.select_option('#language', lang)
            page.click('#daily-collision')
            question = page.locator('#col-question')
            expect(page.locator('#sheet-title')).to_have_text('Collision Engine' if lang == 'en' else 'Fikir Çarpışması')
            # Exercise the complete rotation. Every question must fit the existing card editor.
            rotation = page.evaluate("""() => Array.from({length:24}, () => {
                const cue = document.querySelector('#col-question').textContent;
                document.querySelector('#col-next').click();
                return cue;
            })""")
            assert len(set(rotation)) == 24 and all(q.endswith('?') and len(q) <= 160 for q in rotation)
            expect(question).to_have_text(rotation[0])
            questions.append(question.inner_text())
            fits(page)
            page.click('#col-next')
            expect(question).not_to_have_text(questions[-1])
            if lang == 'en':
                page.keyboard.press('Escape')
                continue
            cue = question.inner_text()
            answer = 'Önce bu karardan kimin etkilendiğini anlamaya çalışırdım.'
            page.fill('#col-answer', answer)
            page.click('#col-reveal')
            expect(page.locator('#col-bridge p')).to_have_text(re.compile(r'\S'))
            page.click('#col-next')
            expect(page.locator('#col-answer')).to_have_value('')
            page.click('#col-prev')
            expect(page.locator('#col-answer')).to_have_value(answer)
            page.click('#col-save')
            expect(page.locator('#concept-question')).to_have_value(cue)
            expect(page.locator('#concept-answer')).to_have_value(answer)
            assert not page.evaluate('deck().length')
            page.click('#concept-submit')
            expect(page.locator('#concept-form')).to_be_hidden()
            assert page.reload().from_service_worker
            card, = page.evaluate('deck()')
            assert (card['term'], card['answer'], card['language']) == (cue, answer, 'tr')
            assert card['due'] - card['created'] == 86400000
        assert questions[0] != questions[1]
        assert page.evaluate('key => localStorage.getItem(key)', DRAFT) == MARKER
        assert '/collision.php' not in requests and '/account.php' not in requests
        print('PASS  Installed offline guest, English and Turkish, idea editor, saved card and draft')


class MockSite:
    def __init__(self, role):
        self.role = role
        self.calls = []
        self.errors = []
        self.failure = None
        self.hold = False
        self.pending = None
        self.status = {'role': role, 'ready': True, 'expires': 0, 'remaining': 10}

    def route(self, route):
        req = route.request
        path = urlsplit(req.url).path
        if req.url == API:
            assert self.role and req.method == 'POST'
            assert req.headers['x-neon-tab'] == '1' * 64
            assert req.headers['x-neon-request'] == '1' and 'referer' not in req.headers
            data = req.post_data_json
            self.calls.append(data)
            if self.hold:
                # Keep this request in flight until the user cancels it.
                self.pending = route
                return
            if self.failure:
                status, code = self.failure
                self.failure = None
                return route.fulfill(status=status, json={'error': code, 'detail': 'private diagnostics'})
            if data['action'] == 'status':
                return route.fulfill(json=self.status)
            assert self.role in ('paid', 'owner')
            if data['action'] == 'grant':
                assert self.role == 'owner'
                return route.fulfill(json={'expires': 2000000000 if data['days'] else 0})
            if data['action'] == 'generate':
                return route.fulfill(json={'question': QUESTION, 'bridge': BRIDGE,
                                           'follow': FOLLOW, 'remaining': 9})
            if data['action'] == 'review':
                return route.fulfill(json={'feedback': FEEDBACK, 'follow': FOLLOW, 'remaining': 8})
        elif req.url == ORIGIN + '/account.php':
            if req.post_data_json['action'] == 'list':
                return route.fulfill(json=[])
            if req.post_data_json == {'action': 'logout'}:
                return route.fulfill(json={'ok': True})
        elif req.url.startswith(ORIGIN + '/') and req.method == 'GET':
            asset = (ROOT / path.lstrip('/')).resolve()
            if (asset.is_relative_to(ROOT) and asset.suffix in
                    ('.html', '.js', '.css', '.woff2', '.png', '.webmanifest', '.webp') and asset.is_file()):
                return route.fulfill(path=asset, content_type=guess_type(path)[0] or 'application/octet-stream')
        self.errors.append('Unexpected request ' + path)
        route.abort()


@contextmanager
def session(browser, role, **status):
    mock = MockSite(role)
    mock.status.update(status)
    ctx = browser.new_context(service_workers='block', viewport={'width': 320, 'height': 700},
                              reduced_motion='reduce', is_mobile=True, has_touch=True)
    ctx.route('**/*', mock.route)
    page = ctx.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror', lambda error: mock.errors.append(str(error)))
    if role:
        page.add_init_script("""sessionStorage.setItem('neon-reader-tab-v1', JSON.stringify({
            email:'reader@example.test', tab:'1'.repeat(64), tag:crypto.randomUUID(),
            expires:Math.ceil(Date.now()/1000)+3600
        }))""")
    try:
        page.goto(ORIGIN + '/index.html')
        library = page.evaluate("""() => {
            save(libraryKey, [
                {body:'Private beginning. '.repeat(60)+'Private tail.', title:'One <img src="/untrusted">',
                 url:'https://example.test/private', id:crypto.randomUUID(), language, updated:2},
                {body:'Another unpublished passage.', title:'Two', id:crypto.randomUUID(), language, updated:1}
            ]);
            return localStorage.getItem(libraryKey);
        }""")
        page.click('#daily-collision')
        expect(page.locator('#col-question')).to_be_visible()
        assert not mock.calls
        page.click('#col-ai')
        yield page, mock
        assert page.evaluate('localStorage.getItem(libraryKey)') == library
        assert not mock.errors, mock.errors
    finally:
        ctx.close()


def access(browser):
    for role in (None, 'free'):
        with session(browser, role) as (page, mock):
            expect(page.locator('#col-error')).to_contain_text('active paid' if role else 'Sign in')
            expect(page.locator('#col-generate')).to_be_hidden()
            expect(page.locator('#col-manage')).to_be_hidden()
            expect(page.locator('#col-review')).to_be_hidden()
            fits(page)
            assert mock.calls == ([{'action': 'status'}] if role else [])
    for status, notice in [({'ready': False}, 'unavailable'), ({'remaining': 0}, 'Daily limit')]:
        with session(browser, 'paid', **status) as (page, mock):
            expect(page.locator('#col-tools')).to_contain_text(notice)
            expect(page.locator('#col-generate')).to_be_hidden()
            assert mock.calls == [{'action': 'status'}]
    print('PASS  Signed out, free, provider unavailable and exhausted access')


def paid(browser):
    with session(browser, 'paid') as (page, mock):
        expect(page.locator('#col-manage')).to_be_hidden()
        expect(page.locator('#col-tools')).to_contain_text('OpenAI')
        for side, prefix in [('left', 'Private beginning.'), ('right', 'Another unpublished passage.')]:
            field = page.locator('#col-' + side)
            expect(field).to_be_editable()
            expect(field).to_have_attribute('maxlength', '800')
            page.select_option('#col-' + side + '-pick', index=1 if side == 'left' else 2)
            assert field.input_value().startswith(prefix) and len(field.input_value()) <= 800
            field.fill(GENERATE[side])
        fits(page)
        assert mock.calls == [{'action': 'status'}], 'Previewing text sent a request'
        page.click('#col-generate')
        expect(page.locator('#col-question')).to_have_text(QUESTION)
        expect(page.locator('#dialog')).not_to_contain_text(BRIDGE)
        page.fill('#col-answer', ANSWER)
        page.click('#col-reveal')
        expect(page.locator('#dialog')).to_contain_text(BRIDGE)
        page.click('#col-coach')
        expect(page.locator('#col-review')).to_be_visible()
        expect(page.locator('.col-preview p')).to_have_text([LEFT, RIGHT, QUESTION, ANSWER])
        assert mock.calls == [{'action': 'status'}, GENERATE], 'Answer went out before confirmation'
        page.fill('#col-answer', 'A changed answer must invalidate the preview.')
        expect(page.locator('#col-review')).to_be_hidden()
        page.fill('#col-answer', ANSWER)
        page.click('#col-coach')
        page.click('#col-review')
        expect(page.locator('#dialog')).to_contain_text(FEEDBACK)
        expect(page.locator('#dialog')).to_contain_text(FOLLOW)
        expect(page.locator('#dialog img')).to_have_count(0)
        expect(page.locator('#col-answer')).to_have_value(ANSWER)
        assert mock.calls == [{'action': 'status'}, GENERATE,
                              {**GENERATE, 'action': 'review', 'question': QUESTION, 'answer': ANSWER}]
        fits(page)
        assert not page.evaluate('deck().length')
        page.click('#col-save')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        card, = page.evaluate('deck()')
        assert (card['term'], card['answer']) == (QUESTION, ANSWER)
        storage = page.evaluate('JSON.stringify([localStorage, sessionStorage])')
        assert all(text not in storage for text in (LEFT, RIGHT, FEEDBACK, BRIDGE))
    print('PASS  Paid preview, explicit generation and review, exact payloads, inert HTML and narrow screen')


def owner(browser):
    with session(browser, 'owner') as (page, mock):
        expect(page.locator('#col-manage')).to_be_visible()
        page.fill('#col-left', LEFT)
        page.fill('#col-right', RIGHT)
        original = page.inner_text('#col-question')
        mock.hold = True
        with page.expect_request(API):
            page.click('#col-generate')
        expect(page.locator('#col-room')).to_have_attribute('aria-busy', 'true')
        expect(page.locator('#col-generate')).to_be_disabled()
        with page.expect_event('requestfailed', predicate=lambda req: req.url == API):
            page.click('#col-cancel')
        mock.pending.abort()
        mock.hold = False
        expect(page.locator('#col-question')).to_have_text(original)
        expect(page.locator('#col-left')).to_have_value(LEFT)
        expect(page.locator('#col-right')).to_have_value(RIGHT)
        error = page.locator('#col-error')
        expect(error).to_contain_text('Cancelled')
        for status, code, notice in [(503, 'provider', 'unavailable'), (503, 'credits', 'API billing'), (503, 'busy', 'Wait a minute'),
                                     (429, 'cooldown', 'five seconds'), (429, 'limit', 'Daily limit')]:
            mock.failure = (status, code)
            page.click('#col-generate')
            expect(error).to_contain_text(notice)
            expect(error).not_to_contain_text('private diagnostics')
            expect(page.locator('#col-question')).to_have_text(original)
            expect(page.locator('#col-left')).to_have_value(LEFT)
            expect(page.locator('#col-right')).to_have_value(RIGHT)
        assert mock.calls == [{'action': 'status'}] + [GENERATE] * 6
        page.click('#col-manage')
        page.fill('#col-email', 'member@example.test')
        page.check('#col-confirm')
        page.select_option('#col-days', '90')
        expect(page.locator('#col-confirm')).not_to_be_checked()
        page.click('#col-grant button')
        assert len(mock.calls) == 7
        page.check('#col-confirm')
        page.click('#col-grant button')
        expect(error).to_contain_text('Access granted')
        assert mock.calls[-1] == {'action': 'grant', 'email': 'member@example.test', 'days': 90}
        fits(page)
    print('PASS  Owner confirmation, cancellation, provider and rate limits, original question and edits preserved')


def lost_access(browser):
    with session(browser, 'paid') as (page, mock):
        original = page.inner_text('#col-question')
        page.fill('#col-left', LEFT)
        page.fill('#col-right', RIGHT)
        mock.failure = (403, 'paid')
        page.click('#col-generate')
        expect(page.locator('#col-error')).to_contain_text('active paid')
        expect(page.locator('#col-generate')).to_be_hidden()
        expect(page.locator('#col-question')).to_have_text(original)
        mock.status.update(role='free', remaining=0)
        with page.expect_response(API):
            page.click('#col-ai')
        expect(page.locator('#col-error')).to_contain_text('active paid')
        expect(page.locator('#col-generate')).to_be_hidden()
        assert mock.calls == [{'action': 'status'}, GENERATE, {'action': 'status'}]
    with session(browser, 'paid') as (page, mock):
        original = page.inner_text('#col-question')
        page.fill('#col-left', LEFT)
        page.fill('#col-right', RIGHT)
        page.click('#col-generate')
        expect(page.locator('#col-question')).to_have_text(QUESTION)
        page.fill('#col-answer', ANSWER)
        page.click('#col-coach')
        mock.hold = True
        with page.expect_request(API):
            page.click('#col-review')
        with page.expect_event('requestfailed', predicate=lambda req: req.url == API):
            page.evaluate('articleAccount.signOut()')
        mock.pending.abort()
        expect(page.locator('#col-question')).to_have_text(original)
        expect(page.locator('#col-review')).to_be_hidden()
        expect(page.locator('#col-answer')).to_have_value('')
        for value in (LEFT, RIGHT, QUESTION, ANSWER):
            expect(page.locator('#col-room')).not_to_contain_text(value)
        page.click('#col-ai')
        expect(page.locator('#col-error')).to_contain_text('Sign in')
        assert [call['action'] for call in mock.calls] == ['status', 'generate', 'review']
    print('PASS  Subscription revoked, sign-out during feedback, private content cleared')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            installed_guest(browser)
            access(browser)
            paid(browser)
            owner(browser)
            lost_access(browser)
        finally:
            browser.close()
