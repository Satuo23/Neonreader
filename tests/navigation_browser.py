"""Exercise mobile history, interrupted sessions and large type on a local PWA."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def check_navigation(browser, url):
    device = browser.new_context(viewport={'width': 320, 'height': 690}, is_mobile=True, has_touch=True)
    page = device.new_page()
    page.set_default_timeout(5000)
    errors, prompts = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def respond(dialog):
        prompts.append(dialog.message)
        if accept:
            dialog.accept()
        else:
            dialog.dismiss()

    accept = False
    page.on('dialog', respond)
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    device.set_offline(True)
    page.select_option('#language', 'tr')

    def check_large_type():
        for size in ('150%', '200%'):
            page.evaluate('size => document.documentElement.style.fontSize = size', size)
            page.evaluate('document.fonts.ready')
            assert page.evaluate("""() => {
                const nav = document.getElementById('nav');
                return nav.getBoundingClientRect().right <= innerWidth &&
                    parseFloat(getComputedStyle(document.body).paddingBottom) >= nav.offsetHeight &&
                    Array.from(nav.children).every(tab => tab.scrollWidth <= tab.clientWidth + 1 &&
                        tab.querySelector('span').scrollWidth <= tab.clientWidth + 1);
            }"""), size
        page.evaluate("document.documentElement.style.fontSize = ''")

    check_large_type()
    page.click('[data-view=library]')
    page.click('[data-view=progress]')
    page.click('[data-view=progress]')  # Re-selecting a tab should not add history.
    page.go_back()
    expect(page.locator('#save-article')).to_be_visible()
    page.go_back()
    expect(page.locator('#today-go')).to_be_visible()
    page.go_forward()
    expect(page.locator('#save-article')).to_be_visible()
    page.click('#nav .online')
    expect(page.locator('#new')).to_be_visible()
    check_large_type()
    page.go_back()
    expect(page.locator('#save-article')).to_be_visible()
    expect(page.locator('#language')).to_have_value('tr')
    page.click('#settings')
    page.go_back()
    expect(page.locator('#dialog')).to_be_hidden()
    expect(page.locator('#save-article')).to_be_visible()
    page.go_back()
    expect(page.locator('#today-go')).to_be_visible()

    # Back must keep the running reader and the selected quiz answer on refusal.
    page.click('[data-mode=flow]')
    page.click('#start')
    page.go_back()
    expect(page.locator('#passage')).to_be_visible()
    assert 'okuma' in prompts[-1]
    page.click('#done')
    answer = page.locator('input[name=answer0]').first
    answer.check()
    page.go_back()
    expect(answer).to_be_checked()
    assert 'Testten' in prompts[-1]
    accept = True
    page.go_back()
    expect(page.locator('#today-go')).to_be_visible()
    assert not page.evaluate('readRecords().length')

    # An explicit exit and Back should each stop at the correct destination.
    page.select_option('#language', 'en')
    page.click('[data-view=map]')
    page.locator('.network .node').first.click()
    page.click('[data-mode=classic]')
    page.click('#start')
    page.click('#cancel')
    page.wait_for_function("!history.state.readerSession")
    page.go_back()
    expect(page.locator('.network')).to_be_visible()

    # Use a real saved article, with storage errors confined to this context.
    page.click('[data-view=library]')
    page.click('#save-article')
    page.fill('#title', 'Private title')
    page.fill('#body', 'Opening line.\n' + 'My reading notes. ' * 500)
    page.click('#paste .primary')
    page.get_by_role('button', name='Read here').click()
    assert 'Private title' not in page.evaluate('JSON.stringify(history.state) + location.href')
    page.evaluate("""() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function(name, value) {
            if (name === window.blockKey) throw new DOMException('Full', 'QuotaExceededError');
            return original.call(this, name, value);
        };
        window.blockKey = libraryKey;
        window.scrollTo(0, 1000);
    }""")
    accept = False
    page.go_back()
    expect(page.locator('#passage')).to_be_visible()
    assert 'without saving' in prompts[-1]
    page.evaluate('window.blockKey = null')
    page.go_back()
    expect(page.locator('#save-article')).to_be_visible()
    assert page.evaluate('savedTexts()[0].position > 0 && !savedTexts()[0].finished')
    page.get_by_role('button', name='Study article').click()
    page.go_back()
    expect(page.locator('#save-article')).to_be_visible()
    page.get_by_role('button', name='Continue', exact=True).click()
    page.evaluate('window.blockKey = key')
    page.click('#done')
    expect(page.locator('#retry-session')).to_be_visible()
    page.go_back()
    expect(page.locator('#retry-session')).to_be_visible()
    assert 'unsaved' in prompts[-1]
    page.evaluate('window.blockKey = null')
    page.click('#retry-session')
    expect(page.locator('#choose')).to_be_visible()
    page.go_back()
    expect(page.locator('#save-article')).to_be_visible()
    assert page.evaluate('readRecords().length') == 1
    assert not errors, errors
    device.close()


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_navigation(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
        print('PASS mobile Back and Forward, large type, quiz, bookmarks and unsaved session recovery')
