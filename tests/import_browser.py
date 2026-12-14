"""Simulate manifest GET shares in mobile Chromium. No Android device or live publishers."""
import json
import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlencode, urljoin, urlparse

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


ROOT = Path(__file__).resolve().parents[1]
PUBLISHER = 'https://writer.substack.com'
LINK = PUBLISHER + '/p/example?utm_source=android'
SERVICE = 'https://import.example/v1/article'
HTML = """<!doctype html>
<html lang="en"><head><title>How we remember a story</title>
<meta name="author" content="Deniz Kaya"></head><body>
<nav>Menu links</nav>
<article><h1>How we remember a story</h1>
<div class="available-content"><div class="body markup">
<p>Years after school, the first lesson I remembered was the story our teacher told
about a glass of water. Almost everyone in the class could still tell it, too.
We disagreed on the colour of the table but agreed on how the story ended.</p>
<h2>A second question</h2>
<p>Our teacher had left a question unanswered. She asked us to think about it on
the walk home, and when we met again the next morning we each had an explanation.
Thinking through that puzzle brought us back to the story without another reading.</p>
<p>Later I learned that a few lines of text, like &lt;b&gt;this example&lt;/b&gt;,
can remind us of a whole conversation. The best clue was the question itself.</p>
<script>window.injected = true</script>
<img src="https://track.example/pixel" onerror="window.injected=true">
</div></div></article></body></html>"""


class ImportHandler(QuietHandler):
    # Supply both configurations to the actual service worker, without changing the checkout.
    def do_GET(self):
        path = urlparse(self.path).path
        if path == '/sw.js' and self.server.previous:
            worker = (ROOT / 'sw.js').read_text()
            script = re.sub(r'const cacheName = [^;]+;', "const cacheName = 'neon-reader-v3.2-share';", worker).encode()
        elif path == '/article-import.js':
            script = self.server.config
        else:
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', 'text/javascript')
        self.end_headers()
        self.wfile.write(script)


def check_update(browser, server, source):
    """Upgrade a cached shell with another reader window still open."""
    base = f'http://127.0.0.1:{server.server_port}/'
    context = browser.new_context()
    server.previous = True
    server.config = re.sub(r'const endpoint = [^;]+;', "const endpoint = '';", source).encode()
    reading = context.new_page()
    reading.goto(base + 'index.html?share_url=' + PUBLISHER + '/p/example')
    reading.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    original = reading.evaluate('savedTexts()')
    assert original and not reading.evaluate('ArticleImport.usesService')
    reading.click('[data-view=train]')
    reading.click('#start')
    passage = reading.locator('#passage').text_content()
    server.previous = False
    server.config = re.sub(r'const endpoint = [^;]+;', f"const endpoint = '{SERVICE}';", source).encode()
    reading.evaluate("""async () => {
        const reg = await navigator.serviceWorker.ready;
        navigator.serviceWorker.addEventListener('controllerchange', () => window.changed = true, {once:true});
        await reg.update();
    }""")
    reading.wait_for_function("window.changed && navigator.serviceWorker.controller?.state === 'activated'", timeout=8000)
    assert reading.locator('#passage').text_content() == passage
    assert 'neon-reader-v3.2-share' not in reading.evaluate('caches.keys()')
    context.set_offline(True)
    second = context.new_page()
    second.goto(base)
    assert second.evaluate('ArticleImport.usesService') and second.evaluate('savedTexts()') == original
    context.close()


def check_shares(browser, base, endpoint):
    target = json.loads((ROOT / 'manifest.webmanifest').read_text())['share_target']
    assert target['method'] == 'GET'
    device = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    requests, errors, stalled = [], [], []
    failure = None

    def intercept(route):
        req = route.request
        if req.url.startswith(base):
            return route.continue_()
        headers = {'Access-Control-Allow-Origin': '*'}
        service = endpoint and req.url == endpoint
        if service and req.method == 'OPTIONS':
            return route.fulfill(status=204, headers={**headers, 'Access-Control-Allow-Methods': 'POST',
                                                      'Access-Control-Allow-Headers': 'Content-Type'})
        requests.append(req.url)
        assert not {'cookie', 'authorization', 'referer'} & req.all_headers().keys()
        if service:
            assert req.method == 'POST' and set(req.post_data_json) == {'url'}
            if failure == 'stall':
                stalled.append(route)
                return
            if failure == 'network':
                return route.abort('connectionfailed')
            if isinstance(failure, int):
                if failure == 429:
                    headers.update({'Retry-After': '12', 'Access-Control-Expose-Headers': 'Retry-After'})
                return route.fulfill(status=failure, headers=headers, body='')
            if failure == 'bad-json':
                return route.fulfill(status=200, headers=headers, content_type='application/json', body='{')
            ok = req.post_data_json['url'] == PUBLISHER + '/p/example'
            return route.fulfill(status=200 if ok else 422, headers=headers, json=article if ok else {})
        if endpoint or not req.url.startswith(PUBLISHER + '/p/'):
            return route.abort()
        assert req.method == 'GET'
        ok = req.url == PUBLISHER + '/p/example'
        route.fulfill(status=200 if ok else 403, headers=headers,
                      content_type='text/html; charset=utf-8', body=HTML if ok else 'Access denied')

    device.route('**/*', intercept)
    device.add_cookies([{'name': 'subscriber', 'value': 'mock', 'url': PUBLISHER}])
    page = device.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base)
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    assert page.evaluate('ArticleImport.usesService') == bool(endpoint)
    # Simulate the optional service response with the same extractor and inert fixture.
    article = page.evaluate("""html => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return NeonExtract.extract(doc, Readability);
    }""", HTML)

    def share(**payload):
        query = urlencode({target['params'][k]: v for k, v in payload.items()})
        page.goto(urljoin(base, target['action']) + '?' + query)
        expect(page.locator('#shelf')).to_be_visible()
        assert not urlparse(page.url).query

    # The share URL can be opened by any website. Never fetch it on navigation.
    share(text=LINK)
    original, = page.evaluate('savedTexts()')
    assert not original['body'] and original['url'].startswith(PUBLISHER + '/p/example')
    page.click('.shelf-star')
    assert not requests
    page.locator('.shelf-article .import-text').first.click()
    page.wait_for_function("document.getElementById('body')?.value.includes('the question itself')")
    assert 'How we remember a story' in page.input_value('#title')
    body = page.input_value('#body')
    assert 'Deniz Kaya' in body and 'A second question' in body and '<b>this example</b>' in body
    assert 'Menu links' not in body and 'window.injected' not in body
    assert not page.evaluate('savedTexts()[0].body')
    page.fill('#title', 'A story <b>revisited</b>')
    page.fill('#body', body + '\n\nMy note.')
    page.click('#paste .primary')
    expect(page.locator('#dialog')).not_to_be_visible()
    saved, = page.evaluate('savedTexts()')
    assert saved['id'] == original['id'] and saved['favorite']
    assert saved['url'] == original['url'] and saved['body'] == body + '\n\nMy note.'
    expect(page.locator('.shelf-head h3 b')).to_have_count(0)
    assert not page.evaluate('window.injected') and len(requests) == 1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    # Re-share through the separate URL field while offline. The stored text must survive.
    device.set_offline(True)
    share(title='Same article', url=PUBLISHER + '/p/example?r=another-reader')
    assert page.evaluate('savedTexts()') == [saved]
    page.get_by_role('button', name='Read here', exact=True).click()
    assert page.locator('#passage').text_content() == saved['body']
    expect(page.locator('#passage b, #passage img')).to_have_count(0)
    assert page.evaluate('LearningBackup.parse(LearningBackup.exportData(localStorage)).data.library') == [saved]
    page.click('#save-exit')
    page.click('#save-article')
    page.set_input_files('#text-file', {'name': 'offline.html', 'mimeType': 'text/html', 'buffer': HTML.encode()})
    expect(page.locator('#body')).to_have_value(body)
    page.click('#article-cancel')
    assert len(requests) == 1
    device.set_offline(False)
    page.goto(base)
    page.select_option('#language', 'tr')

    snippet = 'Hatırlamak için bir soru yeter.'
    share(title='Bir öykü', text=snippet + '\n' + LINK)
    expect(page.locator('.shelf-article')).to_have_count(1)
    expect(page.locator('.shelf-article .import-text')).to_have_text('Tam metni al')
    before = page.evaluate('savedTexts()')
    assert {a['language'] for a in before} == {'tr', 'en'}
    assert any(a['body'] == snippet for a in before)
    page.locator('.shelf-article .import-text').first.click()
    page.wait_for_function("document.getElementById('body')?.value.includes('the question itself')")
    page.click('#article-cancel')
    assert page.evaluate('savedTexts()') == before

    # Failed retrieval leaves the link usable and still permits manual paste.
    share(title='Üyelik gerekli', url=PUBLISHER + '/p/blocked')
    row = page.locator('.shelf-article', has_text='Üyelik gerekli')
    expect(row.get_by_role('link')).to_have_attribute('href', PUBLISHER + '/p/blocked')
    row.locator('.import-text').click()
    expect(page.locator('#article-feedback')).to_be_visible()
    assert not page.input_value('#body')
    page.fill('#body', 'Kendi okuma notlarım.')
    page.click('#paste .primary')
    expect(row.get_by_role('button', name='Burada oku')).to_be_visible()
    assert len(requests) == 3 and not errors, (requests, errors)
    if endpoint:
        feedback = page.locator('#article-feedback')
        status = page.locator('#import-status')
        retry = page.locator('#retry-import')
        stop = page.locator('#stop-import')
        draft = 'Bu taslak yerinde kalmalı.'
        saved_before = page.evaluate('savedTexts()')
        page.click('#save-article')
        page.fill('#article-url', LINK)
        page.fill('#title', 'Taslak')
        page.fill('#body', draft)
        page.on('dialog', lambda dialog: dialog.accept())

        def preserved():
            expect(page.locator('#body')).to_have_value(draft)
            expect(page.locator('#title')).to_have_value('Taslak')
            expect(page.locator('#article-url')).to_have_value(LINK)
            assert page.evaluate('savedTexts()') == saved_before

        def request_import():
            (retry if retry.is_visible() else page.locator('#fetch-text')).click()

        for failure, message, can_retry in [
            (429, '12 saniye sonra', True),
            (422, 'okunabilir metin alınamadı', False),
            (503, 'geçici olarak ulaşılamıyor', True),
            ('network', 'bağlanılamadı', True),
            ('bad-json', 'okunamayan bir yanıt', True),
        ]:
            request_import()
            expect(feedback).to_contain_text(message)
            expect(feedback.get_by_role('link')).to_have_attribute('href', PUBLISHER + '/p/example')
            if can_retry:
                expect(retry).to_be_visible()
            else:
                expect(retry).to_be_hidden()
            expect(stop).to_be_hidden()
            preserved()

        device.set_offline(True)
        request_count = len(requests)
        request_import()
        expect(feedback).to_contain_text('Çevrimdışısın')
        expect(retry).to_be_visible()
        assert len(requests) == request_count
        preserved()
        device.set_offline(False)

        failure = 'stall'
        page.clock.install()
        with page.expect_request(lambda req: req.url == endpoint and req.method == 'POST'):
            retry.click()
        expect(status).to_have_text('Makale metni aranıyor…')
        expect(stop).to_be_visible()
        expect(page.locator('#paste .primary')).to_be_disabled()
        page.clock.fast_forward(9100)
        expect(status).to_contain_text('yaklaşık bir dakika')
        stop.click()
        expect(status).to_contain_text('iptal edildi')
        expect(retry).to_be_focused()
        preserved()

        with page.expect_request(lambda req: req.url == endpoint and req.method == 'POST'):
            retry.click()
        page.clock.fast_forward(105100)
        expect(feedback).to_contain_text('çok uzun sürdü')
        expect(retry).to_be_visible()
        preserved()

        failure = None
        retry.click()
        expect(page.locator('#body')).to_have_value(body)
        # Aborted responses cannot overwrite a later successful preview.
        for route in stalled:
            route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'},
                          json={**article, 'body': 'Late response. ' * 40})
        stalled.clear()
        expect(status).to_contain_text('kaydetmeden önce')
        expect(page.locator('#body')).to_have_value(body)
        assert page.evaluate('savedTexts()') == saved_before
        assert not errors, errors
        page.click('#article-cancel')

        # Exercise the English capacity copy on a separate dialog session.
        page.select_option('#language', 'en')
        page.click('#save-article')
        page.fill('#article-url', LINK)
        failure = 429
        page.click('#fetch-text')
        expect(feedback).to_contain_text('at capacity')
        expect(feedback).to_contain_text('12 seconds')
        expect(retry).to_have_text('Retry import')
        failure = 'stall'
        with page.expect_request(lambda req: req.url == endpoint and req.method == 'POST'):
            retry.click()
        page.click('#article-cancel')
        expect(page.locator('#dialog')).not_to_be_visible()
        page.click('#save-article')
        expect(feedback).to_have_text('')
        expect(page.locator('#body')).to_have_value('')
        assert page.evaluate('savedTexts()') == saved_before
        assert not errors, errors
        assert len(stalled) == 1
        stalled.pop().abort()

    device.unroute_all(behavior='wait')
    device.close()


def main():
    handler = partial(ImportHandler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        source = (ROOT / 'article-import.js').read_text()
        check_update(browser, server, source)
        print('PASS simulated update with an open reading and offline relaunch')
        for endpoint in ('', SERVICE):
            script, changes = re.subn(r'const endpoint = [^;]+;', f'const endpoint = "{endpoint}";', source)
            assert changes == 1
            server.config = script.encode()
            check_shares(browser, f'http://127.0.0.1:{server.server_port}/', endpoint)
            print('PASS simulated mobile shares, preview, blocked publisher, offline HTML and backup',
                  '(mock service, including failure recovery)' if endpoint else '(mock publisher)')
        browser.close()
        server.shutdown()


if __name__ == '__main__':
    main()
