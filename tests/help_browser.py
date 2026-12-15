"""Check the public guide, private feedback and offline navigation in Chromium."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler
from design_browser import check_layout


def check_guide(browser, origin):
    context = browser.new_context(viewport={'width': 1200, 'height': 800})
    page = context.new_page()
    page.set_default_timeout(5000)
    errors, unexpected = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def local_only(route):
        request = route.request
        if (request.url.startswith(origin + '/') and request.method == 'GET' and
                request.resource_type in ('document', 'stylesheet', 'script', 'font', 'image')):
            route.continue_()
        else:
            unexpected.append(request.url)
            route.abort()

    page.route('**/*', local_only)
    page.add_init_script("""(() => {
        localStorage.setItem('neon-reader-language', 'tr');
        localStorage.setItem('neon-reader-theme', '"paper"');
        localStorage.setItem('neon-reader-library', 'private-article');
        sessionStorage.setItem('test-account', 'private-email');
        window.notes = [];
        Object.defineProperty(navigator, 'clipboard', {value: {
          writeText: async text => window.notes.push(text)
        }});
    })()""")
    page.goto(origin + '/help.html#privacy')
    expect(page.locator('html')).to_have_attribute('lang', 'tr')
    expect(page.locator('html')).to_have_attribute('data-theme', 'paper')
    expect(page.locator('nav [aria-current]')).to_have_text('Gizlilik')
    expect(page.locator('#privacy-title')).to_be_visible()
    expect(page.locator('#privacy')).to_contain_text('Eşitleme kopyasını sil')
    expect(page.locator('#privacy')).to_contain_text('TDK')
    expect(page.locator('a.reader-link')).to_have_attribute('href', './index.html')
    expect(page.locator('footer a').first).to_have_attribute('href', './welcome.html')
    expect(page.locator('.backup')).to_have_attribute('href', './cards/index.html#transfer')
    check_layout(page, 'Turkish privacy')

    page.locator('nav a[href="#faq"]').press('Enter')
    expect(page.locator('#faq-title')).to_be_focused()
    page.locator('#faq summary').nth(1).press('Space')
    page.locator('#language').select_option('en')
    expect(page.locator('#faq details').nth(1)).to_have_attribute('open', '')
    expect(page.locator('#faq details').nth(1)).to_contain_text('Retry offline setup')
    expect(page.locator('#faq')).to_contain_text('Resume draft')
    expect(page.locator('#faq')).to_contain_text('Preview backup restore')
    check_layout(page, 'English FAQ')
    page.go_back()
    expect(page.locator('#privacy')).to_be_visible()
    expect(page.locator('#privacy')).to_contain_text('Delete sync copy')
    page.go_forward()
    expect(page.locator('#faq')).to_be_visible()
    page.locator('nav a[href="#feedback"]').click()
    expect(page.locator('#feedback')).to_be_visible()
    check_layout(page, 'English feedback')

    copy = page.locator('button[value="copy"]')
    note = page.locator('#message')
    note.fill('   ')
    copy.click()
    assert page.evaluate('window.notes.length') == 0
    expect(note).to_be_focused()
    page.select_option('#kind', 'idea')
    page.select_option('#area', 'library')
    content = 'Test <b>offline</b>\nİçe aktarma'
    note.fill(content)
    page.locator('#preview summary').click()
    report = 'Neon Reader · 4.6 beta\nSuggestion · Library and imports\n\n' + content
    expect(page.locator('#report')).to_have_value(report)
    assert page.evaluate('window.notes.length') == 0
    copy.click()
    expect(page.locator('#status')).to_have_text('Note copied.')
    assert page.evaluate('window.notes') == [report]
    assert page.url == origin + '/help.html#feedback'

    # Navigation and language changes retain the form without writing it to storage.
    page.locator('nav a[href="#terms"]').click()
    expect(page.locator('#terms')).to_contain_text('Respect authors')
    page.locator('#language').select_option('tr')
    expect(page.locator('#terms-title')).to_have_text('Beta kullanım koşulları')
    page.locator('footer a[href="#feedback"]').click()
    expect(note).to_have_value(content)
    report = 'Neon Reader · 4.6 beta\nÖneri · Kitaplık ve içe aktarma\n\n' + content
    expect(page.locator('#report')).to_have_value(report)
    page.locator('#preview summary').click()
    page.evaluate("() => {navigator.clipboard.writeText = async () => {throw Error('denied')}}")
    copy.click()
    expect(page.locator('#status')).to_contain_text('elle kopyala')
    expect(page.locator('#report')).to_be_focused()
    assert page.locator('#report').evaluate('r => r.selectionStart === 0 && r.selectionEnd === r.value.length')
    with page.expect_download() as event:
        page.locator('button[value="download"]').click()
    assert event.value.suggested_filename == 'neon-reader-feedback.txt'
    assert Path(event.value.path()).read_text(encoding='utf8') == report
    assert page.evaluate('Object.values(localStorage).sort()') == ['"paper"', 'private-article', 'tr']
    assert page.evaluate('Object.values(sessionStorage)') == ['private-email']
    assert not unexpected, unexpected
    assert not errors, errors
    context.close()


def check_mobile(browser, origin):
    context = browser.new_context(viewport={'width': 320, 'height': 680}, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.set_default_timeout(5000)
    page.add_init_script("""(() => {
        Object.defineProperty(window, 'localStorage', {get: () => {throw Error('blocked')}});
    })()""")
    page.goto(origin + '/help.html?lang=tr#unknown')
    expect(page.locator('nav [aria-current]')).to_have_text('Sorular')
    page.goto(origin + '/help.html?lang=tr#privacy')
    expect(page.locator('#privacy-title')).to_be_in_viewport()
    expect(page.locator('nav')).to_be_in_viewport()
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    for language in ['tr', 'en']:
        page.select_option('#language', language)
        expect(page.locator('html')).to_have_attribute('lang', language)
        for topic in ['faq', 'privacy', 'terms', 'feedback']:
            page.locator(f'nav a[href="#{topic}"]').click()
            expect(page.locator('section:visible')).to_have_attribute('id', topic)
            check_layout(page, language + ' mobile ' + topic)
    context.close()


def check_offline(browser, origin):
    context = browser.new_context()
    page = context.new_page()
    page.set_default_timeout(8000)
    page.goto(origin + '/index.html')
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    context.set_offline(True)
    page.goto(origin + '/help.html#feedback')
    expect(page.locator('nav [aria-current]')).to_have_text('Feedback')
    page.locator('#message').fill('Offline note')
    with page.expect_download() as event:
        page.locator('button[value="download"]').click()
    assert Path(event.value.path()).read_text(encoding='utf8').endswith('Offline note')
    page.locator('nav a[href="#faq"]').click()
    page.locator('.backup').click()
    expect(page.locator('#transfer')).to_have_attribute('open', '')
    context.close()


def main():
    root = Path(__file__).resolve().parents[1]
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_guide(browser, origin)
        check_mobile(browser, origin)
        check_offline(browser, origin)
        browser.close()
        server.shutdown()
    print('Help, privacy, local feedback and offline navigation passed.')


if __name__ == '__main__':
    main()
