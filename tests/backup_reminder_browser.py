"""Offline reminders must respect both languages and only defer for full exports."""
import json
import os
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def main():
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        context = browser.new_context(viewport={'width': 320, 'height': 680}, is_mobile=True, has_touch=True)
        page = context.new_page()
        page.set_default_timeout(6000)
        errors, downloads = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('download', lambda file: downloads.append(file.suggested_filename))
        start = datetime(2026, 12, 14, tzinfo=timezone.utc)
        page.clock.set_fixed_time(start)
        page.goto(url)
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        context.set_offline(True)
        reminder = page.locator('#backup-reminder')
        expect(reminder).to_have_count(0)
        page.evaluate("""() => {
            save(libraryKey, [{id:crypto.randomUUID(), title:'Private link', language:'en',
                              body:'', url:'https://example.org/story'}]);
            localStorage.setItem('nr-backup-after', 'invalid');
            navigate('train');
        }""")
        expect(reminder).to_contain_text('Back up your progress')
        expect(reminder).not_to_contain_text('Private link')
        reminder.locator('button').click()
        expect(reminder).to_have_count(0)
        page.select_option('#language', 'tr')
        page.clock.set_fixed_time(start + timedelta(days=13))
        page.reload()
        expect(reminder).to_have_count(0)
        page.clock.set_fixed_time(start + timedelta(days=14))
        page.reload()
        expect(reminder).to_contain_text('İlerlemeni yedekle')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        reminder.locator('a').click()
        expect(page.locator('#transfer')).to_have_attribute('open', '')
        assert downloads == []

        # An unreadable collection must not postpone the prompt either.
        page.evaluate("localStorage.setItem(LearningBackup.keys.readings, 'broken')")
        page.click('#backup-export')
        expect(page.locator('#notice')).to_contain_text('okunamadı')
        page.evaluate("localStorage.removeItem(LearningBackup.keys.readings)")
        with page.expect_download():
            page.click('#export')
        page.goto(url)
        expect(reminder).to_be_visible()
        reminder.locator('a').click()
        with page.expect_download() as event:
            page.click('#backup-export')
        raw = Path(event.value.path()).read_text()
        assert 'nr-backup-after' not in raw
        assert json.loads(raw)['library'][0]['title'] == 'Private link'
        page.clock.set_fixed_time(start + timedelta(days=43))
        page.goto(url)
        expect(reminder).to_have_count(0)
        page.clock.set_fixed_time(start + timedelta(days=44))
        page.reload()
        expect(reminder).to_be_visible()

        # Even a quota error should leave reading available and avoid claiming
        # a durable snooze or serializing the deadline with the learning data.
        page.evaluate("""() => {
            const write = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === 'nr-backup-after') throw new DOMException('Full', 'QuotaExceededError');
                return write.call(this, key, value);
            };
        }""")
        reminder.locator('button').click()
        expect(reminder).to_contain_text('kaydedilemedi')
        expect(page.locator('#today-go')).to_be_enabled()
        page.reload()
        expect(reminder).to_be_visible()
        assert len(downloads) == 2
        assert not errors, errors
        browser.close()
        server.shutdown()
    print('PASS: offline bilingual backup prompts, snooze, full vs deck export and quota failures')


if __name__ == '__main__':
    main()
