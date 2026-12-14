"""Responsive layout and control checks in Chromium with isolated local storage."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def check_layout(page, screen):
    page.evaluate('document.fonts.ready')
    overflow = page.evaluate("""() => {
        const root = document.documentElement;
        const dialog = document.querySelector('dialog[open]');
        return Math.max(root.scrollWidth - root.clientWidth,
                        dialog ? dialog.scrollWidth - dialog.clientWidth : 0);
    }""")
    assert page.locator('svg.glyph:empty').count() == 0, f'Missing icons on {screen}'
    assert overflow <= 1, f'{screen} at {page.viewport_size} overflows by {overflow}px'


def check_device(browser, url, width, height):
    mobile = width < 600
    context = browser.new_context(viewport={'width': width, 'height': height},
                                  is_mobile=mobile, has_touch=mobile, reduced_motion='reduce')
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    context.set_offline(True)
    for lang, theme in [('en', 'purple'), ('tr', 'paper')]:
        page.select_option('#language', lang)
        page.click('#settings')
        page.select_option('#theme', theme)
        check_layout(page, 'settings')
        page.click('#close')
        for view, marker in [('library', '#save-article'), ('galaxy', '#gx-new'),
                             ('map', '.network'), ('progress', '.recall-stats'),
                             ('train', '#today-go')]:
            tab = page.locator(f'#nav [data-view="{view}"]')
            tab.click()
            expect(tab).to_have_attribute('aria-current', 'page')
            expect(page.locator(marker)).to_be_visible()
            check_layout(page, f'{lang} {view}')
            if view == 'progress':
                for section in ('skills', 'week', 'overview'):
                    button = page.locator(f'[aria-controls="report-{section}"]')
                    button.click()
                    expect(button).to_have_attribute('aria-pressed', 'true')
                    expect(page.locator(f'#report-{section}')).to_be_visible()
                    expect(page.locator('.report-switch [aria-pressed=true]')).to_have_count(1)
                    check_layout(page, section)
            if view == 'library':
                page.click('#save-article')
                expect(page.locator('#paste')).to_be_visible()
                check_layout(page, 'save article')
                page.click('#article-cancel')

        for mode in ('classic', 'flow', 'pulse'):
            button = page.locator(f'[data-mode="{mode}"]')
            button.click()
            expect(button).to_have_attribute('aria-pressed', 'true')
            assert page.locator('#pace').is_visible() == (mode != 'classic')
            check_layout(page, f'{mode} controls')
            page.click('#today-go' if mode == 'classic' else '#start')
            expect(page.locator('#passage')).to_be_visible()
            check_layout(page, f'{mode} reader')
            if mode != 'classic':
                page.click('#pause')
                expect(page.locator('#reader-options')).to_be_visible()
                check_layout(page, 'paused')
                page.click('#resume')
            page.click('#cancel')

        # With an unfinished article and other reviews pending, Today must
        # still offer the bookmark as the primary action.
        page.evaluate('''() => {
            const item = {id:'sample', language, title:'Ö'.repeat(120), position:10,
                          updated:Date.now(), body:bank()[0][2]};
            save(libraryKey,[item]);
            save(Words.deckKey,[{id:'word', language, term:'example', due:0}]);
            navigate('train');
        }''')
        expect(page.locator('#today-title')).to_have_text('Ö' * 120)
        expect(page.locator('.today a')).to_be_visible()
        check_layout(page, 'long title and reviews due')
        page.click('[data-today=library]')
        expect(page.locator('.shelf-star')).to_have_attribute('aria-pressed', 'false')
        page.click('.shelf-star')
        expect(page.locator('.shelf-star')).to_have_attribute('aria-pressed', 'true')
        page.click('.shelf-more summary')
        check_layout(page, 'saved article')
        page.click('#nav .online')
        expect(page.locator('#new')).to_be_visible()
        check_layout(page, 'cards')
        page.click('#nav a[href$="#library"]')
        expect(page.locator('.shelf-star')).to_have_attribute('aria-pressed', 'true')
        page.click('#nav .online')
        page.click('#home')
        expect(page.locator('#today-go')).to_be_visible()
        expect(page.locator('html')).to_have_attribute('lang', lang)
        expect(page.locator('html')).to_have_attribute('data-theme', theme)
        assert page.evaluate('''async () => {
            const art = new Image();
            art.src = 'starlight.webp';
            await art.decode();
            const faces = await document.fonts.load('700 16px "Manrope Variable"', 'Eğitim');
            return art.naturalWidth > 900 && faces.length === 2 && faces.every(face => face.status === 'loaded');
        }''')
        page.evaluate('''() => { save(libraryKey, []); save(Words.deckKey, []); }''')
        assert not errors, errors
    context.close()
    print(f'PASS {width}×{height} bilingual offline navigation, layout and reading modes')


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        for size in [(320, 690), (390, 844), (768, 1024), (921, 740), (1366, 850)]:
            check_device(browser, f'http://127.0.0.1:{server.server_port}/', *size)
        browser.close()
        server.shutdown()
