"""Offline reading and device-only speech, with no OS voices or network required."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler
from design_browser import check_layout


MOCK_SPEECH = """
window.localEN = {lang:'en-GB', localService:true, name:'English'};
window.localTR = {lang:'tr-TR', localService:true, name:'Türkçe'};
window.remoteEN = {lang:'en-US', localService:false, default:true, name:'Remote'};
window.spoken = [];
window.cancelled = 0;
window.synth = Object.assign(new EventTarget(),{
  voices:[remoteEN, localTR],
  getVoices(){ return this.voices; },
  change(voices){ this.voices = voices; this.dispatchEvent(new Event('voiceschanged')); },
  speak(utterance){ spoken.push(utterance); },
  cancel(){ cancelled++; }
});
Object.defineProperty(window,'speechSynthesis',{value:synth,configurable:true});
window.SpeechSynthesisUtterance = class { constructor(text){ this.text = text; } };
window.hidePage = hidden=>{
  Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
};
"""


def quiz(page):
    page.click('#done')
    for i in range(2):
        page.check(f'input[name=answer{i}][value="0"]')
    page.click('#panel form button.primary')
    expect(page.locator('.answer-review .good')).to_have_count(2)


def check_immersion(browser, url):
    device = browser.new_context(viewport={'width': 320, 'height': 690}, is_mobile=True, has_touch=True)
    page = device.new_page()
    page.set_default_timeout(5000)
    page.clock.install()
    page.add_init_script(MOCK_SPEECH)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    device.set_offline(True)
    page.reload()
    page.on('request', lambda r: requests.append(r.url) if not r.url.startswith(url) else None)

    # Opening the dialog pauses the timer and hides the passage. A missing
    # local voice or changing your mind must not invalidate a timed reading.
    page.click('#start')
    page.click('#reader-focus')
    expect(page.locator('#panel-title')).to_be_hidden()
    expect(page.locator('#missions')).to_be_hidden()
    page.click('#reader-listen')
    expect(page.locator('#listen-play')).to_be_disabled()
    expect(page.locator('#listen-words')).to_be_disabled()
    expect(page.locator('#listen-status')).to_contain_text('No local English voice')
    expect(page.locator('#passage')).to_be_hidden()
    assert not page.evaluate('spoken.length')
    check_layout(page, 'no matching voice')
    page.clock.fast_forward(80000)
    page.keyboard.press('Escape')
    expect(page.locator('#listen-title')).to_have_count(0)
    expect(page.locator('#reader-focus')).to_have_attribute('aria-pressed', 'true')
    page.keyboard.press('Escape')
    expect(page.locator('#panel-title')).to_be_visible()
    page.clock.fast_forward(50000)
    quiz(page)
    history = page.evaluate('readRecords()')
    assert len(history) == 1 and 50 <= history[0]['seconds'] < 65 and history[0]['xp'] == 50
    page.click('#choose')

    # An installed voice can appear asynchronously. Stale callbacks after
    # pause, stop, visibility changes and a Back traversal must not advance.
    page.click('#start')
    passage = page.locator('#passage').text_content()
    page.click('#reader-listen')
    page.evaluate("synth.change([remoteEN, localEN, {...localEN,name:'Other'}, localTR])")
    expect(page.locator('#listen-voice option')).to_have_count(2)
    page.select_option('#listen-voice', index=1)
    page.select_option('#listen-rate', '0.75')
    page.click('#listen-play')
    check_layout(page, 'English narration')
    assert page.evaluate("spoken[0].voice.name === 'Other' && spoken[0].rate === .75")
    assert passage.startswith(page.evaluate('spoken[0].text'))
    page.click('#listen-play')
    page.evaluate('spoken[0].onend()')
    assert page.evaluate('spoken.length === 1 && cancelled === 1')
    expect(page.locator('#listen-play')).to_have_text('Resume')
    page.click('#listen-play')
    assert page.evaluate('spoken[1].text === spoken[0].text')
    page.evaluate('spoken[1].onend()')
    assert page.evaluate('spoken.length === 3 && spoken[2].text !== spoken[1].text')
    expect(page.locator('#listen-progress')).to_have_js_property('value', 1)
    page.evaluate('hidePage(true); hidePage(false)')
    expect(page.locator('#listen-play')).to_have_text('Resume')
    page.click('#listen-play')
    page.evaluate('spoken.at(-1).onerror()')
    expect(page.locator('#listen-status')).to_contain_text('Playback failed')
    page.click('#listen-play')
    page.click('#listen-stop')
    expect(page.locator('#listen-play')).to_have_text('Play')
    page.evaluate('spoken.at(-1).onend()')
    assert page.evaluate('spoken.length === 5')
    page.click('#listen-play')
    page.evaluate('synth.voices=[remoteEN]; spoken.at(-1).onend()')
    expect(page.locator('#listen-play')).to_be_disabled()
    assert page.evaluate('spoken.length === 6')
    page.evaluate('synth.change([localEN])')
    page.click('#listen-play')
    previous = page.evaluate('cancelled')
    page.go_back()
    expect(page.locator('#listen-title')).to_have_count(0)
    page.evaluate('spoken.at(-1).onend()')
    assert page.evaluate('spoken.length') == 7 and page.evaluate('cancelled') > previous
    expect(page.locator('#listening-note')).to_be_visible()
    assert page.locator('#passage').text_content() == passage
    page.clock.fast_forward(60000)
    quiz(page)
    expect(page.locator('#unmeasured')).to_contain_text('Listening practice')
    expect(page.locator('#panel .metric')).to_have_count(0)
    assert page.evaluate('readRecords()') == history
    page.click('#choose')

    # Personal text stays on device. Resume offsets, literal markup and
    # annotations survive toggling focus and practicing individual words.
    page.select_option('#language', 'tr')
    page.evaluate("""() => {
      const first = 'Giriş.\\n', line = 'İzmir’de buluştuk.';
      const item = {id:crypto.randomUUID(),language,title:'Özel',updated:Date.now(),position:first.length,
        body:first+line+'\\nİkinci bölüm <img src=x>.\\nSon cümle.',
        highlights:[{id:crypto.randomUUID(),start:first.length,end:first.length+line.length}]};
      save(libraryKey,[item]);
      read(['Özel',item.title,item.body],null,null,item.id);
    }""")
    page.click('#reader-focus')
    expect(page.locator('.reading-tools')).to_be_hidden()
    page.click('#reader-listen')
    expect(page.locator('#listen-status')).to_contain_text('Türkçe ses bulunamadı')
    page.evaluate('synth.change([localTR,remoteEN])')
    page.click('#listen-words')
    expect(page.locator('#listen-text')).to_have_text('İzmir’de buluştuk.')
    page.locator('#listen-text button').first.click()
    assert page.evaluate("spoken.at(-1).voice === localTR && spoken.at(-1).text === 'İzmir’de'")
    page.click('#listen-next')
    expect(page.locator('#listen-text img')).to_have_count(0)
    expect(page.locator('#listen-text')).to_contain_text('<img src=x>')
    page.click('#listen-prev')
    page.click('#listen-play')
    check_layout(page, 'Turkish article')
    page.evaluate('spoken.at(-1).onend()')
    expect(page.locator('#listen-number')).to_have_text('Bölüm 2 / 3')
    page.evaluate('spoken.at(-1).onend(); spoken.at(-1).onend()')
    expect(page.locator('#listen-play')).to_have_text('Tekrarla')
    expect(page.locator('#listen-progress')).to_have_js_property('position', 1)
    page.click('#listen-close')
    page.click('#reader-focus')
    expect(page.locator('#passage mark')).to_have_text('İzmir’de buluştuk.')
    page.clock.fast_forward(35000)
    page.click('#done')
    expect(page.locator('#unmeasured')).to_contain_text('Dinleme alıştırması')
    assert page.evaluate('savedTexts()[0].finished && savedTexts()[0].highlights.length === 1')
    assert page.evaluate('readRecords()') == history
    assert page.evaluate('spoken.every(u=>u.voice.localService && u.lang === u.voice.lang)')
    page.click('#choose')

    page.evaluate("Object.defineProperty(window,'speechSynthesis',{value:undefined}); navigate('train')")
    page.click('#start')
    page.click('#reader-listen')
    expect(page.locator('#listen-status')).to_contain_text('desteklemiyor')
    page.click('#listen-close')
    expect(page.locator('#passage')).to_be_visible()
    page.click('#cancel')
    page.wait_for_function("!history.state.readerSession")
    page.set_viewport_size({'width': 1200, 'height': 850})
    page.evaluate("read(['Özel','Uzun metin','Uzun bir yolun başındayız. '.repeat(1200)],null)")
    page.click('#reader-focus')
    expect(page.locator('#missions')).to_be_hidden()
    page.evaluate('scrollTo(0,3000)')
    position = page.locator('#passage').bounding_box()['y']
    page.evaluate('hidePage(true); hidePage(false)')
    expect(page.locator('#reader-options')).to_be_visible()
    page.click('#resume')
    expect(page.locator('#reader-focus')).to_have_attribute('aria-pressed', 'true')
    page.click('#reader-focus')
    assert abs(page.locator('#passage').bounding_box()['y'] - position) <= 1
    assert not requests, requests
    assert not errors, errors
    device.close()
    print('PASS offline focus, local speech, practice-only quizzes, private articles and unavailable voices')


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_immersion(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
