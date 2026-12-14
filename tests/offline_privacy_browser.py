"""Offline installation failures and opt-in dictionary requests in Chromium."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import unquote, urlparse
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


ROOT = Path(__file__).resolve().parents[1]


class AssetHandler(QuietHandler):
    def do_GET(self):
        path = urlparse(self.path).path
        self.server.requests.append(path)
        if path in self.server.missing:
            return self.send_error(404)
        try:
            return super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            # A required 404 makes cache.addAll cancel the other downloads.
            pass


def check_setup(browser, base, server):
    device = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = device.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    # A registration failure and a later mandatory cache failure both need a
    # working retry, even if Settings was closed at the time of the failure.
    server.missing = {'/sw.js', '/icon-512.png', '/neon-reader-chrome.zip'}
    page.goto(base)
    page.click('#settings')
    status, retry = page.locator('#offline'), page.locator('#retry-offline')
    expect(status).to_contain_text('Offline setup failed')
    expect(retry).to_be_visible()
    page.click('#privacy summary')
    expect(page.locator('#privacy')).to_contain_text('Free Dictionary')
    expect(page.locator('#privacy')).to_contain_text('excluded from backups')
    page.click('#close')
    page.select_option('#language', 'tr')
    page.click('#settings')
    expect(status).to_contain_text('başarısız')
    page.click('#privacy summary')
    expect(page.locator('#privacy')).to_contain_text('yedeğe alınmaz')
    page.click('#privacy summary')
    server.missing.remove('/sw.js')
    retry.click()
    expect(status).to_contain_text('başarısız')
    assert '/icon-512.png' in server.requests
    server.missing.remove('/icon-512.png')
    retry.click()
    expect(status).to_contain_text('çevrimdışı kullanıma hazır')
    expect(retry).to_be_hidden()
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    assert '/neon-reader-chrome.zip' not in server.requests
    device.set_offline(True)
    page.reload()
    page.click('#settings')
    expect(status).to_contain_text('çevrimdışı kullanıma hazır')
    page.click('#close')
    page.goto(base + 'cards/index.html')
    page.click('#new')
    page.fill('#term', 'DİKKAT')
    expect(page.locator('.suggestion')).to_contain_text('özen')
    page.fill('#term', 'örnek')
    page.click('.lookup')
    expect(page.locator('.suggestion')).to_contain_text('Çevrimdışısın')
    assert not errors, errors
    device.close()


def check_dictionary(browser, base):
    context = browser.new_context(service_workers='block')
    requests, errors = [], []

    def intercept(route):
        req = route.request
        if req.url.startswith(base):
            return route.continue_()
        requests.append(unquote(req.url))
        assert not {'cookie', 'authorization', 'referer'} & req.all_headers().keys()
        headers = {'Access-Control-Allow-Origin': '*'}
        if req.url.startswith('https://sozluk.gov.tr/gts?ara='):
            return route.fulfill(headers=headers, json=[{'anlamlarListe': [{'anlam': 'Türkçe tanım'}]}])
        if req.url.startswith('https://api.dictionaryapi.dev/api/v2/entries/en/'):
            return route.fulfill(headers=headers, json=[{'meanings': [{'definitions': [{'definition': 'English definition'}]}]}])
        return route.abort()

    context.route('**/*', intercept)
    page = context.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base)
    page.clock.install()
    page.evaluate("cardDialog('confidential','Private sentence','Private source')")
    expect(page.locator('.provider')).to_contain_text('Free Dictionary')
    page.clock.fast_forward(1000)
    assert requests == []
    page.fill('#word', 'sensitive')
    page.clock.fast_forward(1500)
    assert requests == []
    page.fill('#word', 'attention')
    expect(page.locator('.suggestion')).to_contain_text('Neon Reader')
    page.click('.lookup')
    assert requests == []
    page.fill('#word', 'Example')
    page.click('.lookup')
    expect(page.locator('.suggestion')).to_contain_text('English definition')
    assert requests == ['https://api.dictionaryapi.dev/api/v2/entries/en/example']
    page.click('#close')
    page.goto(base + 'cards/index.html')
    page.click('#new')
    page.select_option('#card-language', 'tr')
    page.fill('#term', 'ÖRNEK')
    page.clock.fast_forward(1500)
    assert len(requests) == 1
    page.click('.lookup')
    expect(page.locator('.suggestion')).to_contain_text('Türkçe tanım')
    page.click('.suggestion button')
    expect(page.locator('#answer')).to_have_value('Türkçe tanım')
    assert requests[1:] == ['https://sozluk.gov.tr/gts?ara=örnek']
    assert not errors, errors
    context.close()


def main():
    handler = partial(AssetHandler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        server.requests = []
        Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_setup(browser, base, server)
        print('PASS: bilingual offline setup, retry and offline restart without extension ZIP')
        check_dictionary(browser, base)
        print('PASS: local glossary and opt-in dictionary requests in both languages')
        browser.close()
        server.shutdown()
    with ZipFile(ROOT / 'neon-reader-chrome.zip') as extension:
        for name in ('words.js', 'manifest.json'):
            assert extension.read(name) == (ROOT / 'cards' / name).read_bytes()
    print('PASS: bundled extension includes updated dictionary and manifest')


if __name__ == '__main__':
    main()
