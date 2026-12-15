"""Search and complete new English and Turkish readings on an offline phone layout."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from backup_browser import QuietHandler


def check_readings(browser, base):
    device = browser.new_context(viewport={'width': 320, 'height': 690}, is_mobile=True, has_touch=True)
    page = device.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(base+'index.html#readings')
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    expect(page.locator('#browse-results .reading-item')).to_have_count(100)
    page.keyboard.press('Escape')
    device.set_offline(True)

    for lang, added, topic, title in [('en', 60, 'Computer Science', 'The last seat on the coach'),
                                      ('tr', 60, 'PSİKOLOJİ', 'Emin olmanın ölçüsü')]:
        page.select_option('#language', lang)
        page.click('#browse-readings')
        results = page.locator('.reading-item')
        expect(results).to_have_count(100)
        assert page.evaluate("""() => {
          const d=document.getElementById('dialog');
          return d.scrollWidth <= d.clientWidth + 1 &&
            [...d.querySelectorAll('.reading-item b')].every(b=>b.offsetHeight < 27);
        }""")
        page.click('[data-browse=new]')
        expect(results).to_have_count(added)
        page.click('[data-browse=all]')
        for level in range(1, 6):
            page.select_option('#browse-level', str(level))
            expect(results).to_have_count(20)
        page.fill('#browse-query', 'not-a-title')
        expect(results).to_have_count(0)
        expect(page.locator('#browse-results .hint')).to_be_visible()
        page.fill('#browse-query', topic)
        expect(results.filter(has_text=title)).to_have_count(1)
        page.fill('#browse-query', title)
        expect(results).to_have_count(1)
        expect(results).to_contain_text(title)
        results.click()
        expect(page.locator('#text option:checked')).to_have_text(title)
        assert page.evaluate('bank()[selected][1]') == title
        body, prompt = page.evaluate("""() => [bank()[selected][2],
          ConceptCards.stages(language,bank()[selected][1],true)[4][1]]""")
        page.click('#start')
        assert page.locator('#passage').text_content() == body
        page.clock.fast_forward(75000)
        page.click('#done')
        page.check('input[name=answer0][value="0"]')
        page.check('input[name=answer1][value="0"]')
        page.click('#panel form button.primary')
        expect(page.locator('.answer-review .good')).to_have_count(2)
        page.click('#idea-after')
        page.select_option('#concept-depth', '5')
        expect(page.locator('#concept-question')).to_have_value(prompt)
        page.click('#concept-cancel')
        page.click('#choose')
        page.click('#browse-readings')
        page.click('[data-browse=unread]')
        expect(results).to_have_count(99)
        page.fill('#browse-query', title)
        expect(results).to_have_count(0)
        page.click('[data-browse=all]')
        expect(results).to_have_count(1)
        page.click('#browse-close')

    page.reload()
    assert len(page.evaluate('readRecords()')) == 2
    # Share targets always open the local Library even with a catalogue fragment.
    page.goto(base+'index.html?share_url=https%3A%2F%2Fexample.org%2Fread#readings')
    expect(page.locator('.share-notice')).to_be_visible()
    expect(page.locator('#dialog')).not_to_be_visible()
    assert not errors, errors
    device.close()
    print('PASS 200 readings, offline search, difficulty, unread history, quiz, idea cards and shares')


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_readings(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
