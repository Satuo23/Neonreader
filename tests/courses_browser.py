"""Complete a bilingual course on a narrow phone using only the installed offline app."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from backup_browser import QuietHandler


def check_width(page):
    overflow = page.evaluate("""() => [
        document.documentElement, ...document.querySelectorAll(
          '#dialog[open], #course-body, #browse-results, #lesson-goal, #resume-course, .course-report')
        ].filter(el => el.scrollWidth > el.clientWidth + 1)
         .map(el => [el.id || el.tagName, el.scrollWidth, el.clientWidth])""")
    assert not overflow, overflow


def finish_quiz(page, *, timed=True, long_read=False):
    page.click('#start')
    if long_read:
        assert '\n\n' in page.locator('#passage').text_content()
    if timed:
        page.clock.fast_forward(180_000 if long_read else 30_000)
    page.click('#done')
    for i in range(2):
        page.check(f'input[name=answer{i}][value="0"]')
    page.click('#panel form button.primary')
    expect(page.locator('.answer-review .good')).to_have_count(2)


def check_course(page, base, lang):
    english = lang == 'en'
    page.select_option('#language', lang)
    expect(page.locator('#resume-course')).to_have_count(0)
    page.goto(base + 'index.html#courses')
    expect(page.locator('#course-title')).to_have_text('Courses' if english else 'Kurslar')
    expect(page.locator('[data-course]')).to_have_count(5)
    check_width(page)
    page.click('[data-course=psychology]')
    expect(page.locator('#course-title')).to_have_text('Psychology' if english else 'Psikoloji')
    rows = page.locator('.syllabus [data-lesson]')
    expect(rows).to_have_count(12)
    titles = rows.locator('strong').all_text_contents()
    expect(rows.first).to_have_attribute('aria-current', 'step')
    expect(rows.last).to_contain_text('Long read' if english else 'Uzun metin')
    check_width(page)

    # Browsing ahead must not count as progress or force the reader into a mode.
    rows.last.click()
    expect(page.locator('#text option:checked')).to_have_text(titles[-1])
    expect(page.locator('#lesson-goal')).to_contain_text('12/12')
    page.click('#lesson-goal button')
    expect(page.locator('#course-next')).to_contain_text(titles[0])
    page.click('#all-courses')
    page.click('#course-long')
    expect(page.locator('[data-browse=long]')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.reading-item')).to_have_count(5)
    check_width(page)
    page.click('#browse-close')
    page.click('#open-courses')
    page.click('[data-course=psychology]')
    page.click('#course-next')

    # Even a perfect quiz immediately after starting is unmeasured practice.
    finish_quiz(page, timed=False)
    expect(page.locator('#unmeasured')).to_be_visible()
    expect(page.locator('#course-outline')).to_have_count(0)
    page.click('#choose')
    expect(page.locator('#resume-course')).to_have_count(0)

    for step, title in enumerate(titles, 1):
        expect(page.locator('#text option:checked')).to_have_text(title)
        expect(page.locator('#lesson-goal')).to_contain_text(f'{step}/12')
        check_width(page)
        finish_quiz(page, long_read=(step == 12))
        expect(page.locator('#course-outline')).to_contain_text(f'{step} / 12')
        expect(page.locator('.course-report .finished')).to_have_count(step)
        check_width(page)
        if step == 1:
            page.click('#course-outline')
            expect(page.locator('.syllabus [aria-current=step]')).to_contain_text(titles[1])
            page.click('#course-close')
        if step < 12:
            expect(page.locator('#next')).to_contain_text(titles[step])
            page.click('#next')
        if step == 1:
            page.reload()
            expect(page.locator('#resume-course')).to_contain_text(titles[1])
            check_width(page)
            page.click('#resume-course')
        if step == 11:
            page.goto(base + '#longreads')
            expect(page.locator('[data-browse=long]')).to_have_attribute('aria-pressed', 'true')
            expect(page.locator('.reading-item')).to_have_count(5)
            page.fill('#browse-query', titles[-1])
            page.locator('.reading-item').click()

    page.click('#next')
    expect(page.locator('[data-course=psychology]')).to_contain_text('12 / 12')
    page.click('[data-course=psychology]')
    expect(page.locator('#course-next')).to_have_count(0)
    expect(page.locator('.course-summary .good')).to_have_text(
        'Course complete' if english else 'Kurs tamamlandı')
    page.click('#course-close')
    page.click('#choose')
    page.reload()
    expect(page.locator('#resume-course')).to_have_count(0)
    assert page.evaluate('qualifiedRuns().map(r => r.title)') == titles


def check_courses(browser, base):
    device = browser.new_context(viewport={'width': 320, 'height': 690}, is_mobile=True, has_touch=True)
    page = device.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(base)
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    device.set_offline(True)
    for lang in ('en', 'tr'):
        check_course(page, base, lang)

    # Android shares take priority over either course shortcut without fetching the publisher.
    requests = []
    page.on('request', lambda request: requests.append(request.url))
    for fragment in ('courses', 'longreads'):
        page.goto(base + f'index.html?share_url=https%3A%2F%2Fexample.org%2F{fragment}#{fragment}')
        expect(page.locator('body.library .share-notice')).to_be_visible()
        expect(page.locator('#dialog')).not_to_be_visible()
        assert page.url == base + 'index.html'
    assert not any(url.startswith('https://example.org/') for url in requests)
    assert not errors, errors
    device.close()
    print('PASS offline courses, timed completion, resume, long reads and share priority in both languages')


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_courses(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
