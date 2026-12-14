"""Account opt-in, recovery and consent in an isolated app with mocked HTTP responses."""
import json
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlparse
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def check_account(browser, base):
    device = browser.new_context(service_workers='block', viewport={'width': 320, 'height': 690},
                                 is_mobile=True, has_touch=True)
    requests, errors, copies, uploads = [], [], [], []
    address = 'reader@example.test'
    configured = False
    failure = {}

    def mock(route):
        req = route.request
        path = urlparse(req.url).path
        if req.url.startswith(base):
            if path == '/account-config.js':
                config = {'url': 'https://test.supabase.co', 'key': 'sb_publishable_fake'} if configured else {}
                return route.fulfill(content_type='text/javascript', body='const neonAccountConfig=' + json.dumps(config))
            return route.continue_()
        if urlparse(req.url).hostname != 'test.supabase.co':
            errors.append('Unexpected external request ' + path)
            return route.abort()
        headers = {'access-control-allow-origin': '*',
                   'access-control-allow-headers': 'apikey,content-type,authorization,prefer',
                   'access-control-allow-methods': 'GET,POST,OPTIONS'}
        if req.method == 'OPTIONS':
            return route.fulfill(headers=headers, status=204)
        body = req.post_data_json
        requests.append((path, req.method, body))
        assert 'referer' not in req.headers and 'cookie' not in req.headers
        if path.startswith('/rest/'):
            assert req.headers.get('authorization') == 'Bearer mock'
        if path in failure:
            return route.fulfill(headers=headers, status=failure.pop(path), json={'message': 'private diagnostics'})
        if path == '/auth/v1/otp':
            result = {}
        elif path == '/auth/v1/verify':
            if body['token'] != '123456':
                return route.fulfill(headers=headers, status=403, json={'message': 'private diagnostics'})
            result = {'user': {'email': address}, 'access_token': 'mock',
                      'refresh_token': 'refresh', 'expires_in': 3600}
        elif path == '/rest/v1/read_later':
            if req.method == 'POST':
                copies.append(body)
            result = copies if 'language=eq.en' in req.url else []
        elif path == '/rest/v1/learning_sync':
            if req.method == 'POST':
                uploads.append(body)
            result = [{'revision': str(uuid4())}] if req.method == 'POST' else []
        else:
            errors.append(path)
            return route.abort()
        route.fulfill(headers=headers, json=result)

    device.route('**/*', mock)
    page = device.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror', lambda error: errors.append(str(error)))

    def click(label):
        page.get_by_role('button', name=label, exact=True).click()

    def offline(value):
        device.set_offline(value)
        page.wait_for_function('expected => navigator.onLine === expected', arg=not value)

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    # An unconfigured installation has no account UI or auth network traffic.
    page.goto(base + 'index.html#library')
    expect(page.locator('#account-tools')).to_be_hidden()
    page.click('#settings')
    expect(page.locator('#open-account')).to_have_count(0)
    configured = True
    page.reload()
    page.click('#settings')
    page.click('#open-account')
    expect(page.locator('#account-area')).to_be_visible()
    assert not requests
    email = page.locator('.account-form input[type=email]')
    code = page.locator('[autocomplete=one-time-code]')
    status = page.locator('#account-status')
    email.fill(address)
    offline(True)
    click('Email me a sign-in code')
    expect(status).to_contain_text('offline')
    assert not requests
    offline(False)
    failure['/auth/v1/otp'] = 429
    click('Email me a sign-in code')
    expect(status).to_contain_text('Too many requests')
    expect(email).to_have_value(address)
    assert requests[-1][2] == {'email': address, 'create_user': False}

    click('Create account')
    click('Email me a registration code')
    expect(code).to_be_focused()
    assert requests[-1][2] == {'email': address, 'create_user': True}
    click('Start over')
    expect(email).to_be_editable()
    expect(code).to_be_hidden()
    click('Email me a registration code')
    code.fill('000000')
    click('Verify email')
    expect(status).to_contain_text('incorrect or has expired')
    expect(status).not_to_contain_text('private diagnostics')
    expect(email).to_have_value(address)
    click('Send another code')
    expect(code).to_have_value('')
    fits()
    code.fill('123456')
    click('Verify email')
    expect(page.locator('.account-identity')).to_contain_text(address)
    expect(page.locator('#account-area')).to_contain_text('No account articles')
    assert not copies and not uploads
    assert address not in page.evaluate('JSON.stringify(localStorage)')
    assert '123456' not in page.evaluate('JSON.stringify(sessionStorage)')

    page.click('#save-article')
    page.fill('#title', 'Local notes')
    page.fill('#body', 'Words from the first device.')
    page.fill('#article-url', 'https://example.test/read')
    page.click('#paste .primary')
    page.click('.shelf-more summary')
    prompts = []

    def decline(dialog):
        prompts.append(dialog.message)
        dialog.dismiss()

    page.once('dialog', decline)
    click('Copy article to account')
    assert not copies and 'Local notes' in prompts[0] and address in prompts[0]
    # The view still refers to the old text when another tab changes the article.
    page.evaluate("""() => {
        const rows = savedTexts();
        rows[0].body = 'Changed on another tab.';
        rows[0].updated += 1;
        save(libraryKey, rows);
    }""")
    page.once('dialog', lambda dialog: dialog.accept())
    click('Copy article to account')
    expect(status).to_contain_text('article or account changed')
    assert not copies
    page.reload()
    page.click('[data-view=library]')
    expect(page.locator('#save-article')).to_be_visible()
    page.click('.shelf-more summary')
    page.once('dialog', lambda dialog: dialog.accept())
    click('Copy article to account')
    expect(page.locator('.shelf-more')).to_contain_text('In account')
    assert len(copies) == 1 and copies[0]['body'] == 'Changed on another tab.'
    assert set(copies[0]) == {'id', 'title', 'url', 'body', 'language'}
    page.click('#account-tools > summary')
    expect(page.locator('#account-area .tile')).to_contain_text('Local notes')

    # Preview is read-only and every failed or cancelled merge needs a fresh preview.
    page.click('.cloud-sync > summary')
    sync = page.locator('.cloud-sync')
    failure['/rest/v1/learning_sync'] = 429
    click('Preview sync')
    expect(sync).to_contain_text('Too many requests')
    page.evaluate("localStorage.setItem('neon-reader-draft-v1:en:sample', 'Private draft')")
    click('Preview sync')
    expect(sync.locator('table')).to_be_visible()
    fits()
    sync.get_by_role('button', name='Cancel').click()
    expect(sync.locator('table')).to_have_count(0)
    click('Preview sync')
    expect(sync.locator('table')).to_be_visible()
    page.evaluate("() => { const rows = savedTexts(); rows[0].updated++; save(libraryKey, rows); }")
    click('Merge with ' + address)
    expect(sync).to_contain_text('Data changed')
    click('Preview sync')
    expect(sync.locator('table')).to_be_visible()
    offline(True)
    click('Merge with ' + address)
    expect(sync).to_contain_text('offline')
    expect(sync.locator('table')).to_have_count(0)
    assert not uploads
    offline(False)
    click('Preview sync')
    click('Merge with ' + address)
    expect(sync).to_contain_text('Sync complete.')
    assert len(uploads) == 1
    assert all(secret not in json.dumps(uploads) for secret in ['Private draft', 'refresh', address])

    failure['/rest/v1/read_later'] = 401
    page.click('#account-refresh')
    expect(status).to_contain_text('session expired')
    expect(email).to_have_value('')
    expect(page.locator('.account-identity, .cloud-sync, #account-area .tile')).to_have_count(0)
    page.select_option('#language', 'tr')
    email.fill(address)
    click('Giriş kodu gönder')
    code.fill('000000')
    click('Giriş yap')
    expect(status).to_contain_text('süresi dolmuş')
    code.fill('123456')
    click('Giriş yap')
    expect(page.locator('#account-area')).to_contain_text('Bu dilde hesap makalesi yok')
    fits()
    offline(True)
    count = len(requests)
    click('Çıkış yap')
    expect(status).to_contain_text('Sunucudan çıkış onayı alınamadı')
    assert len(requests) == count and not errors, errors
    assert page.evaluate('savedTexts()[0].title') == 'Local notes'
    assert page.evaluate("localStorage.getItem('neon-reader-draft-v1:en:sample')") == 'Private draft'
    assert page.evaluate("Object.keys(sessionStorage).every(k => !k.startsWith('neon-account:'))")
    expect(page.locator('#account-area')).not_to_contain_text(address)
    device.close()


def main():
    root = Path(__file__).resolve().parents[1]
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_account(browser, f'http://127.0.0.1:{server.server_port}/')
        print('PASS: optional accounts, email code recovery, consent, stale data and offline sign-out')
        browser.close()
        server.shutdown()


if __name__ == '__main__':
    main()
