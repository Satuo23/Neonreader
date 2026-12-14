"""First visits, per-language plans, measured practice and Android share priority."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def layout(page):
    page.evaluate('document.fonts.ready')
    assert page.evaluate("""() => [document.documentElement,document.querySelector('dialog[open]')]
        .every(el => !el || el.scrollWidth <= el.clientWidth + 1)"""), page.viewport_size


class Site(QuietHandler):
    def do_GET(self):
        if self.server.unavailable:
            return self.send_error(503)
        return super().do_GET()


def offline(page, server):
    # ready can resolve before the first document has a controller.
    page.evaluate("""async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
        }
    }""")
    # WebKit's Playwright offline emulation can reject a navigation before
    # consulting its worker. Make the actual local origin unavailable instead.
    server.unavailable = True
    if page.context.browser.browser_type.name == 'chromium':
        page.context.set_offline(True)


def check_welcome(browser, url, server):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = context.new_page()
    errors, outside = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda req: outside.append(req.url) if not req.url.startswith(url) else None)
    page.set_default_timeout(7000)
    page.goto(url+'welcome.html')
    offline(page, server)
    page.reload()
    page.click('a[href="#sample"]')
    page.click('#answers button:first-child')
    expect(page.locator('#explanation')).to_contain_text('pier')
    page.click('#right')
    expect(page.locator('#explanation')).to_contain_text('Exactly')
    assert page.evaluate('localStorage.length') == 0
    page.select_option('#language', 'tr')
    expect(page.locator('#explanation')).to_be_empty()
    page.click('#right')
    expect(page.locator('#explanation')).to_contain_text('Doğru')
    assert page.evaluate('Object.keys(localStorage)') == ['neon-reader-language']
    for width in (320, 390, 768, 1280):
        page.set_viewport_size({'width': width, 'height': 844})
        layout(page)
    page.set_viewport_size({'width': 320, 'height': 720})
    page.click('#setup')
    expect(page.locator('#plan-title')).to_have_text('Okuma planı')
    assert page.url == url+'index.html'
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    layout(page)
    page.keyboard.press('Escape')
    expect(page.locator('#dialog')).not_to_be_visible()
    assert page.evaluate('readingPlan()') is None
    page.evaluate("document.documentElement.style.fontSize = ''")
    page.click('#plan-later')
    page.reload()
    expect(page.locator('#make-plan')).to_have_count(0)
    page.click('#settings')
    page.click('#open-plan')
    page.select_option('#plan-goal', '1')
    page.click('#plan-continue')
    page.click('#plan-save')
    expect(page.locator('.goal').first).to_contain_text('Bir okuma tamamla')
    assert page.evaluate('readRecords()') == []
    page.goto(url+'welcome.html')
    page.click('a[href="./index.html#install"]')
    expect(page.locator('#install')).to_be_visible()
    expect(page.locator('#offline')).to_contain_text('hazır')
    assert not errors and not outside, (errors, outside)
    context.close()


def check_plan(browser, url, server):
    device = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = device.new_page()
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(url)
    offline(page, server)
    page.click('[data-mode=flow]')
    page.click('#make-plan')
    page.select_option('#plan-goal', '3')
    page.select_option('#plan-level', '3')
    topics = page.locator('.plan-topics input')
    for i in (1, 2, 5):
        topics.nth(i).check()
    expect(topics.nth(0)).to_be_disabled()
    for i in (1, 5):
        topics.nth(i).uncheck()
    expect(topics.nth(0)).to_be_enabled()
    page.click('#plan-continue')
    expect(page.locator('.plan-preview')).to_contain_text('The midnight bakery')
    page.click('#plan-back')
    expect(page.locator('#plan-goal')).to_have_value('3')
    expect(topics.nth(2)).to_be_checked()
    page.click('#plan-continue')
    assert page.evaluate('readingPlan()') is None
    page.click('#plan-check')
    expect(page.locator('#panel-title')).to_have_text('The midnight bakery')
    expect(page.locator('.player')).to_have_count(0)
    page.clock.fast_forward(45000)
    page.click('#done')
    expect(page.locator('footer .beta-links')).not_to_be_visible()
    page.check('input[name=answer0][value="1"]')
    page.check('input[name=answer1][value="0"]')
    page.click('#panel form button.primary')
    expect(page.locator('#plan-feedback')).to_contain_text('unfamiliar word')
    history = page.evaluate('readRecords()')
    assert len(history) == 1 and history[0]['score'] == 1 and history[0]['mode'] == 'classic'
    assert page.evaluate('readingPlan()') == {'goal': 3, 'level': 3, 'topics': ['Economics']}
    assert 'Economics' not in page.evaluate("JSON.stringify(history.state)")
    page.click('#choose')
    expect(page.locator('.goal').first).to_contain_text('1 / 3')
    expect(page.locator('#make-plan')).to_have_count(0)
    page.reload()
    page.select_option('#language', 'tr')
    expect(page.locator('#make-plan')).to_be_visible()
    page.click('#make-plan')
    page.select_option('#plan-goal', '1')
    page.click('#plan-continue')
    page.click('#plan-save')
    expect(page.locator('.goal').first).to_contain_text('0 / 1')
    assert 'neon-reader-plan' not in page.evaluate('LearningBackup.exportData(localStorage)')
    page.select_option('#language', 'en')
    page.click('#settings')
    page.click('#open-plan')
    expect(page.locator('#plan-level')).to_have_count(0)
    expect(page.locator('#plan-goal')).to_have_value('3')
    page.once('dialog', lambda dialog: dialog.accept())
    page.click('#plan-reset')
    expect(page.locator('.goal').first).to_contain_text('1 / 2')
    assert page.evaluate('readRecords()') == history
    assert page.evaluate('readingPlan()') is None
    page.select_option('#language', 'tr')
    assert page.evaluate('readingPlan().goal') == 1
    # GET shares take priority over a setup link, even on first visit.
    page.goto(url+'index.html?share_url=https%3A%2F%2Fexample.org%2Fstory#setup')
    expect(page.locator('.share-notice')).to_be_visible()
    expect(page.locator('#dialog')).not_to_be_visible()
    assert page.url == url+'index.html' and page.evaluate('savedTexts()[0].url') == 'https://example.org/story'
    assert not errors, errors
    device.close()


def check_blocked(browser, url):
    device = browser.new_context()
    page = device.new_page()
    page.set_default_timeout(5000)
    prompts = []
    page.on('dialog', lambda dialog: (prompts.append(dialog.message), dialog.accept()))
    page.goto(url+'index.html#setup')
    page.evaluate("""() => {
        Storage.prototype.setItem = () => { throw new DOMException('Full','QuotaExceededError'); };
    }""")
    page.click('#plan-continue')
    page.click('#plan-check')
    expect(page.locator('#dialog')).to_be_visible()
    assert prompts and page.evaluate('readingPlan()') is None
    page.click('#plan-close')
    page.click('#today-go')
    expect(page.locator('#passage')).to_be_visible()
    device.close()


def main():
    handler = partial(Site, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        if os.environ.get('NEON_TEST_BROWSER') == 'webkit':
            browser = pw.webkit.launch(executable_path=pw.webkit.executable_path, headless=True)
        else:
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        for check in (check_welcome, check_plan):
            server.unavailable = False
            check(browser, url, server)
        server.unavailable = False
        check_blocked(browser, url)
        browser.close()
        print('PASS welcome, demo privacy, offline setup, bilingual plans, quiz, reset, storage failure and shares')


if __name__ == '__main__':
    main()
