"""Article drafts in isolated browser storage. No live import or account calls."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def check_drafts(browser, base):
    device = browser.new_context(viewport={'width': 320, 'height': 690}, is_mobile=True, has_touch=True)
    traffic, errors = [], []

    def intercept(route):
        if route.request.url.startswith(base):
            return route.continue_()
        traffic.append(route.request.url)
        route.abort()

    device.route('**/*', intercept)

    def library_tab():
        page = device.new_page()
        page.set_default_timeout(5000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base + 'index.html#library')
        expect(page.locator('#save-article')).to_be_visible()
        return page

    page = library_tab()
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    device.set_offline(True)
    resume = page.locator('.resume-draft')
    dialog = page.locator('#dialog')
    title = 'Reading <b>notes</b>'
    link = 'https://writer.example/post?utm_source=reader'
    body = 'This is a private draft.\nKeep the new line. '
    page.click('#save-article')
    page.fill('#title', title)
    page.fill('#article-url', link)
    page.fill('#body', body)
    expect(page.locator('#draft-status')).to_contain_text('saved in this browser')
    page.keyboard.press('Escape')
    expect(dialog).to_be_hidden()
    expect(resume).to_contain_text(title)
    expect(resume.locator('b')).to_have_count(0)
    assert page.evaluate('savedTexts()') == []
    assert 'private draft' not in page.evaluate('LearningBackup.exportData(localStorage)')

    # Recovery is explicit. A fresh editor never contains somebody else's draft.
    page.click('#save-article')
    expect(page.locator('#body')).to_have_value('')
    page.click('#article-cancel')
    page.select_option('#language', 'tr')
    expect(resume).to_have_count(0)
    page.click('#save-article')
    page.set_input_files('#text-file', {'name': 'İzmir.txt', 'mimeType': 'text/plain',
                                         'buffer': 'Bir sabah.'.encode()})
    expect(page.locator('#body')).to_have_value('Bir sabah.')
    # Reload without first triggering blur or a dialog close event.
    page.reload()
    page.click('[data-view=library]')
    expect(resume).to_contain_text('Taslağa devam et')
    resume.click()
    expect(page.locator('#title')).to_have_value('İzmir.txt')
    expect(page.locator('#body')).to_have_value('Bir sabah.')
    assert page.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
    page.once('dialog', lambda d: d.dismiss())
    page.click('#draft-discard')
    expect(dialog).to_be_visible()
    page.once('dialog', lambda d: d.accept())
    page.click('#draft-discard')
    expect(resume).to_have_count(0)
    page.select_option('#language', 'en')
    resume.click()
    expect(page.locator('#title')).to_have_value(title)
    expect(page.locator('#article-url')).to_have_value(link)
    expect(page.locator('#body')).to_have_value(body)
    page.click('#fetch-text')
    expect(page.locator('#article-feedback')).to_contain_text('offline')
    expect(page.locator('#body')).to_have_value(body)

    # The first Escape stops a pending import and keeps the dialog open.
    # Simulate a slow response locally, even if the endpoint is configured.
    device.set_offline(False)
    page.evaluate("""() => {
        window.originalFetch = window.fetch;
        window.fetch = (_, {signal}) => new Promise((resolve,reject) => {
            signal.addEventListener('abort', () => reject(signal.reason), {once:true});
        });
    }""")
    page.once('dialog', lambda d: d.accept())
    page.click('#retry-import')
    expect(page.locator('#stop-import')).to_be_visible()
    page.keyboard.press('Escape')
    expect(dialog).to_be_visible()
    expect(page.locator('#import-status')).to_contain_text('cancelled')
    expect(page.locator('#body')).to_have_value(body)
    page.evaluate('() => { window.fetch = window.originalFetch; }')
    device.set_offline(True)

    # Two tabs can continue one draft without overwriting each other's work.
    other = library_tab()
    other.click('.resume-draft')
    other.fill('#body', 'Another version.')
    page.fill('#body', 'First version.')
    expect(page.locator('#draft-status')).to_contain_text('separate version')
    page.click('#paste .primary')
    expect(dialog).to_be_hidden()
    assert page.evaluate('savedTexts()[0].body') == 'First version.'
    resume.click()
    expect(page.locator('#body')).to_have_value('Another version.')
    other.fill('#body', 'Newer version.')
    page.once('dialog', lambda d: d.accept())
    page.click('#draft-discard')
    expect(dialog).to_be_hidden()
    resume.click()
    expect(page.locator('#body')).to_have_value('Newer version.')
    other.close()
    page.once('dialog', lambda d: d.accept())
    page.click('#draft-discard')
    expect(resume).to_have_count(0)

    # An unfinished addition to a saved link retains the link and its favourite.
    page.click('#save-article')
    page.fill('#title', 'Reading list')
    page.fill('#article-url', 'https://writer.example/second')
    page.click('#paste .primary')
    row = page.locator('.shelf-article', has_text='Reading list')
    row.locator('.shelf-star').click()
    original = page.evaluate('savedTexts()[0]')
    row.get_by_role('button', name='Add text').click()
    page.fill('#title', 'New title')
    page.fill('#body', body)
    page.click('#article-cancel')
    assert page.evaluate('savedTexts()[0]') == original
    resume.click()
    expect(page.locator('#body')).to_have_value(body)
    page.click('#paste .primary')
    expect(resume).to_have_count(0)
    saved = page.evaluate('savedTexts()')
    assert len(saved) == 2 and saved[0]['favorite']
    assert saved[0]['id'] == original['id'] and saved[0]['url'] == original['url']
    assert saved[0]['body'] == body.strip()

    # A quota failure keeps the last good draft, warns on dismissal and allows retry.
    page.click('#save-article')
    page.fill('#title', 'Storage')
    page.fill('#article-url', 'https://writer.example/?token=private-key')
    assert not page.evaluate("JSON.stringify(localStorage).includes('private-key')")
    page.fill('#article-url', 'https://writer.example/#access_token=private-key')
    assert not page.evaluate("JSON.stringify(localStorage).includes('private-key')")
    page.fill('#article-url', '')
    page.fill('#body', 'Earlier draft')
    page.evaluate("""() => {
        window.write = Storage.prototype.setItem;
        Storage.prototype.setItem = function() { throw new DOMException('Full','QuotaExceededError'); };
    }""")
    page.fill('#body', 'Retain this edit.')
    expect(page.locator('#draft-status')).to_contain_text('not saved')
    page.once('dialog', lambda d: d.dismiss())
    page.keyboard.press('Escape')
    expect(dialog).to_be_visible()
    page.once('dialog', lambda d: d.accept())
    page.click('#paste .primary')
    expect(dialog).to_be_visible()
    expect(page.locator('#body')).to_have_value('Retain this edit.')
    assert page.evaluate('savedTexts()') == saved
    assert page.evaluate("ArticleDrafts.list('en')[0].data.body") == 'Earlier draft'
    page.evaluate('() => { Storage.prototype.setItem = window.write; }')
    page.click('#paste .primary')
    expect(dialog).to_be_hidden()
    assert page.evaluate("ArticleDrafts.list('en')") == []
    assert page.evaluate('savedTexts()[0].body') == 'Retain this edit.'
    assert not traffic and not errors, (traffic, errors)
    device.close()


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_drafts(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
        print('PASS bilingual offline draft recovery, conflicts, storage failures and saved links')
