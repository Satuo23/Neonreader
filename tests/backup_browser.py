"""Two isolated devices, running against the real static app and service worker."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    root = Path(__file__).resolve().parents[1]
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        source = browser.new_context()
        a = source.new_page()
        a.set_default_timeout(5000)
        a.clock.install()
        a.goto(url)
        a.locator('#start').click()
        a.clock.fast_forward(30000)
        a.locator('#done').click()
        for i in range(2):
            a.locator(f'input[name=answer{i}][value="0"]').check()
        a.locator('#panel button[type=submit], #panel form button.primary').click()
        expect(a.locator('#panel-title')).to_have_text('Your starting point')
        a.locator('#choose').click()
        a.locator('#language').select_option('tr')
        a.locator('#start').click()
        a.locator('#reader-settings').click()
        a.locator('[data-setting=size]').select_option('2')
        a.locator('#resume').click()
        a.clock.fast_forward(30000)
        a.locator('#done').click()
        for i in range(2):
            a.locator(f'input[name=answer{i}][value="0"]').check()
        a.locator('#panel form button.primary').click()
        a.locator('#choose').click()
        a.locator('#settings').click()
        a.locator('#theme').select_option('paper')
        a.get_by_role('link', name='Öğrenme verilerini dışa aktar veya geri yükle').click()
        expect(a.locator('#transfer')).to_have_attribute('open', '')
        a.locator('#new').click()
        # A word card can also store a phrase.
        a.locator('#term').fill('ilk ipucu')
        a.locator('#answer').fill('first clue')
        a.locator('#editor .primary').click()
        a.get_by_role('button', name='Yanıtı göster').click()
        a.get_by_role('button', name='İyi · 1 gün').click()
        a.wait_for_function("Words.list(Words.logKey).length === 1")

        def export(page, selector):
            with page.expect_download() as event:
                page.locator(selector).click()
            return Path(event.value.path()).read_bytes()

        full = export(a, '#backup-export')
        deck = export(a, '#export')
        data = json.loads(full)
        assert [r['language'] for r in data['readings']] == ['en', 'tr']
        assert all(r['score'] == 2 and r['id'] and len(r['skills']) == 2 for r in data['readings'])
        assert len(data['reviews']) == 1 and data['reviews'][0]['eventId']
        assert data['preferences']['typography']['size'] == 2

        target = browser.new_context()
        b = target.new_page()
        b.set_default_timeout(5000)
        errors = []
        b.on('pageerror', lambda error: errors.append(str(error)))
        b.goto(url + '/cards/index.html#transfer')
        b.evaluate('navigator.serviceWorker.ready')
        b.wait_for_function('navigator.serviceWorker.controller !== null')
        target.set_offline(True)
        b.reload()
        expect(b.locator('#backup-export')).to_have_text('Export learning backup')

        def select(contents):
            b.locator('#file').set_input_files(
                {'name': 'transfer.json', 'mimeType': 'application/json', 'buffer': contents}
            )

        select(b'{"format":"unknown"}')
        expect(b.locator('#notice')).to_contain_text('not a supported')
        expect(b.locator('#backup-preview')).not_to_be_visible()
        select(deck)
        expect(b.locator('#backup-summary')).to_contain_text('Flashcards — 1 added')
        expect(b.locator('#backup-prefs')).not_to_be_visible()
        b.locator('#backup-cancel').click()
        assert b.evaluate('localStorage.getItem(Words.deckKey)') is None

        select(full)
        expect(b.locator('#backup-summary')).to_contain_text('Readings and comprehension — 2 added')
        expect(b.locator('#backup-summary')).to_contain_text('Review history — 1 added')
        b.locator('#backup-prefs').uncheck()
        expect(b.locator('#backup-summary')).not_to_contain_text('English → Türkçe')
        b.locator('#backup-prefs').check()
        # A concurrent change must invalidate the original preview.
        b.evaluate("localStorage.setItem(Words.themeKey, JSON.stringify('matrix'))")
        b.locator('#backup-apply').click()
        expect(b.locator('#backup-status')).to_contain_text('Local data changed')
        assert b.evaluate('localStorage.getItem(Words.deckKey)') is None
        b.locator('#backup-apply').click()
        expect(b.locator('#notice')).to_have_text('Geri yükleme tamamlandı.')
        expect(b.locator('html')).to_have_attribute('data-theme', 'paper')

        select(full)
        expect(b.locator('#backup-apply')).to_be_disabled()
        expect(b.locator('#backup-status')).to_have_text('Geri yüklenecek değişiklik yok.')
        b.locator('#backup-cancel').click()
        restored = json.loads(export(b, '#backup-export'))
        data.pop('exportedAt')
        restored.pop('exportedAt')
        assert restored == data
        b.locator('#home').click()
        b.locator('[data-view=progress]').click()
        b.click('[aria-controls="report-skills"]')
        expect(b.locator('#report-skills')).to_be_visible()
        expect(b.locator('#panel')).to_contain_text('Test başarısı · 100%')
        expect(b.locator('#panel')).to_contain_text('Kart hatırlama · 100%')
        assert not errors, errors
        browser.close()
        server.shutdown()
    print('PASS: bilingual quiz and card review, offline transfer, validation, preview and restored statistics')


if __name__ == '__main__':
    main()
