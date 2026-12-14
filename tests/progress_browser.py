"""Timing, unsaved history, restore files, and matched results in mobile Chromium."""
import json
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def submit(page, score=2):
    for number in range(2):
        value = int(number >= score)
        page.locator(f'input[name=answer{number}][value="{value}"]').check()
    page.locator('#panel form button.primary').click()


def check_writes(browser, url):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.install()
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    context.set_offline(True)
    page.click('#start')
    page.click('#done')
    expect(page.locator('#restart-timer')).to_be_visible()
    submit(page)
    expect(page.locator('#unmeasured')).to_contain_text('Practice only')
    expect(page.locator('#panel')).not_to_contain_text('+50 XP')
    expect(page.locator('.metric')).to_have_count(0)
    assert page.evaluate('readRecords()') == []
    page.click('#next')
    page.click('#done')
    page.click('#restart-timer')
    page.clock.fast_forward(32000)
    page.click('#done')
    page.evaluate("""() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function(k,v) {
        if (k === key) throw new DOMException('Full', 'QuotaExceededError');
        return set.call(this,k,v);
      };
      window.unblock = () => { Storage.prototype.setItem = set; };
    }""")
    submit(page)
    expect(page.locator('#retry-session')).to_be_visible()
    expect(page.locator('#panel')).not_to_contain_text('+50 XP')
    assert page.evaluate('[records.length, rankInfo().xp]') == [0, 0]
    page.click('#retry-session')
    expect(page.locator('#session-save-status')).to_contain_text('Still unable')
    with page.expect_download() as event:
        page.click('#export-session')
    backup = Path(event.value.path()).read_text()
    data = json.loads(backup)
    assert len(data['readings']) == 1 and not any(data[k] for k in ['cards','library','reviews'])
    identifier = data['readings'][0]['id']
    assert page.evaluate('file => LearningBackup.parse(file).data.readings[0].id', backup) == identifier
    page.evaluate('unblock()')
    page.click('#retry-session')
    expect(page.locator('#panel-title')).to_have_text('Your starting point')
    expect(page.locator('#panel')).to_contain_text('+50 XP')
    assert page.evaluate('[records.length,records[0].id,rankInfo().xp]') == [1, identifier, 50]
    assert page.evaluate('file => LearningBackup.preview(localStorage,LearningBackup.parse(file)).summary.readings.added', backup) == 0
    page.click('#choose')
    expect(page.locator('#mode-baseline')).to_contain_text('Classic baseline')
    page.click('[data-mode="flow"]')
    expect(page.locator('#mode-baseline')).to_be_hidden()
    # Broken JSON must never be replaced by a brand new history.
    page.evaluate("localStorage.setItem(key,'broken')")
    page.click('[data-mode="classic"]')
    page.click('#start')
    page.clock.fast_forward(32000)
    page.click('#done')
    submit(page, 1)
    expect(page.locator('#retry-session')).to_be_visible()
    assert page.evaluate("localStorage.getItem(key)") == 'broken'
    assert not errors, errors
    context.close()


def check_metrics(browser, url):
    context = browser.new_context(viewport={'width': 320, 'height': 740}, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    for lang in ['en', 'tr']:
        page.select_option('#language',lang)
        # First attempts, a quick reread, a paced run and a legacy accidental finish.
        page.evaluate("""() => {
          const levelOne = bank().filter((_, i)=>difficulty[language][i]===1);
          const sample = (i, wpm, score) => ({language, title:levelOne[i][1], domain:levelOne[i][0],
            level:1, at:Date.now(), mode:'classic', wpm, score, correct:score===2});
          save(key,[sample(0,5640,2), sample(0,180,2), sample(0,490,2), sample(0,440,2),
            {...sample(2,300,2),mode:'flow',target:300}, sample(1,210,1)]);
          navigate('progress');
        }""")
        assert page.evaluate('speedEstimate()') == 180
        report = page.locator('#reading-metrics')
        expect(report.locator('.reading-split strong')).to_have_text(['75%', '100%'])
        expect(report.locator('.read-pair b').first).to_contain_text('180')
        expect(report.locator('.read-pair b').last).to_have_text('50%')
        expect(report.locator('.matched-reads')).to_contain_text('210')
        expect(page.locator('#report-overview')).not_to_contain_text('5640')
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.select_option('#compare-mode','flow')
        expect(report.locator('.read-pair')).to_have_count(0)
        expect(report.locator('.reading-split strong')).to_have_text(['100%', '—'])
        page.click('[data-view=map]')
        assert page.evaluate("""() => {
          const i=domains().indexOf(records[1].domain);
          return document.querySelectorAll('.node progress')[i].value;
        }""") == 1
    assert not errors, errors
    context.close()


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        url = f'http://127.0.0.1:{server.server_port}/'
        check_writes(browser, url)
        print('PASS accidental finish, restart, quota, retry, export, merge, damaged history')
        check_metrics(browser, url)
        print('PASS bilingual matched speed and accuracy, first reads, rereads and distinct texts')
        browser.close()
        server.shutdown()
