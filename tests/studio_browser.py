"""Exercise the 5.x features together from an offline installation."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from design_browser import check_layout
from immersion_browser import MOCK_SPEECH
from onboarding_browser import Site, offline

SOUND = """
window.audioGraphs=[];
window.AudioContext=class {
  constructor(){audioGraphs.push(this);this.sampleRate=8000}
  createGain(){return {gain:{},connect(b){return b}}}
  createOscillator(){return {frequency:{},start(){},connect(b){return b}}}
  createBufferSource(){return this.createOscillator()}
  createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}}
  async resume(){this.state='running'}
  async suspend(){this.state='suspended'}
  async close(){this.state='closed'}
};
"""

def check_sheet(page, label):
    check_layout(page, label)
    assert page.locator('.sheet-content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), label


def discovery(page):
    page.click('#discover')
    expect(page.locator('[data-journey]')).to_have_count(10)
    check_sheet(page, 'Discovery')
    page.click('[data-journey=attention]')
    expect(page.locator('[data-ds]')).to_have_count(30)
    page.click('#ds-next')
    expect(page.locator('#ds-content')).to_be_hidden()
    page.click('#ds-reveal')
    page.click('#ds-content summary')
    expect(page.locator('#ds-content [lang=tr]')).to_be_visible()
    check_sheet(page, 'paired lesson')
    page.click('#ds-save')
    page.click('#ds-state .nr-undo button')
    assert page.evaluate('deck().length') == 0
    page.locator('#ds-face').evaluate("""el=>{
      for(const [type,x] of [['touchstart',22],['touchend',155]]){
        const e=new Event(type,{bubbles:true});
        const pt={clientX:x,clientY:100};
        e.touches=type==='touchstart'?[pt]:[];
        e.changedTouches=[pt];
        el.dispatchEvent(e);
      }
    }""")
    page.wait_for_function('deck().length===1')
    page.click('#ds-save')
    expect(page.locator('#ds-state')).to_contain_text('Already saved')
    page.click('#ds-share')
    expect(page.locator('canvas.insight-image')).to_be_visible()
    with page.expect_download() as image:
        page.click('#ds-state button')
    assert image.value.path().read_bytes().startswith(b'\x89PNG')
    page.click('#ds-finish')
    expect(page.locator('#dialog')).to_contain_text('2/30')
    page.click('#sheet-close')
    page.reload()
    page.click('#discover')
    page.click('#ds-resume')
    expect(page.locator('#dialog')).to_contain_text('2/30')
    page.click('#sheet-close')
    page.click('#weekly-challenge')
    for i in range(5):
        page.click('#wk-open')
        page.click('#wk-repeat' if i == 3 else '#wk-good')
        if i == 1:
            page.click('#sheet-close')
            page.click('#weekly-challenge')
    expect(page.locator('#dialog')).to_contain_text('4/5')
    expect(page.locator('[data-review]')).to_have_count(5)
    page.click('#sheet-close')
    assert page.evaluate('[readRecords().length,reviews().length,deck().length]') == [0,0,1]
    page.select_option('#language','tr')
    page.click('#discover')
    expect(page.locator('#ds-resume')).to_have_count(0)
    page.click('[data-journey=attention]')
    page.click('#ds-next')
    page.click('#ds-reveal')
    check_sheet(page, 'Turkish lesson')
    page.click('#ds-back')
    page.click('[data-ds="9"]')
    page.click('#ds-reveal')
    expect(page.locator('.ds-case')).to_contain_text('Günlük hayatta')
    check_sheet(page,'case')
    expect(page.locator('#ds-content [lang=en]')).to_have_count(2)
    page.click('#sheet-close')
    page.click('#open-courses')
    page.click('[data-course=psychology]')
    page.click('#course-next')
    page.click('#start')
    check_layout(page,'Turkish toolbar')
    page.click('#pro-config')
    page.select_option('#pro-guide','line')
    page.select_option('#pro-paper','oled')
    page.select_option('#pro-sound','space')
    check_layout(page,'Turkish settings')
    page.click('#resume')
    expect(page.locator('.pro-guide')).to_be_visible()
    page.click('#pro-config')
    page.select_option('#pro-sound','off')
    page.click('#stop')
    page.wait_for_function("!history.state?.readerSession")
    page.select_option('#language','en')


def read(page):
    before=page.evaluate('selected')
    page.click('#surprise')
    assert page.evaluate('selected') != before
    page.click('#browse-readings')
    page.select_option('#browse-time','long')
    assert 0 < page.locator('[data-passage]').count() < 100
    page.click('#browse-close')
    page.click('#open-courses')
    page.click('[data-course=psychology]')
    page.locator('.syllabus [data-lesson]').last.click()
    page.click('#start')
    page.click('#reader-settings')
    for field,value in [('guide','ruler'),('margin','wide'),('paper','sepia'),('font','serif'),('sound','rain')]:
        page.select_option('#pro-'+field,value)
    check_layout(page,'settings')
    expect(page.locator('#pro-height')).to_be_enabled()
    page.click('#resume')
    expect(page.locator('.pro-guide.ruler')).to_be_visible()
    expect(page.locator('body')).to_have_attribute('data-page','sepia')
    page.wait_for_function("audioGraphs.at(-1).state==='running'")
    check_layout(page,'ruler')
    # A double tap at an actual word opens the local dictionary, without a network request.
    page.evaluate('''() => {
      const area=$('passage');
      const g=passageGeometry(area,area.textContent);
      const box=g.box(2,3);
      scrollBy(0,box.top-135);
    }''')
    point=page.evaluate('''() => {
      const area=$('passage');
      const b=passageGeometry(area,area.textContent).box(2,3);
      return [b.left+1,b.top+3];
    }''')
    page.mouse.dblclick(*point)
    expect(page.locator('#capture')).to_be_visible()
    assert page.input_value('#word')
    page.click('#close')
    page.evaluate('getSelection().removeAllRanges()')
    page.click('#pro-idea')
    page.click('#pro-status .nr-undo button')
    page.click('#pro-down')
    page.click('#pro-config')
    page.wait_for_function("audioGraphs.at(-1).state==='suspended'")
    page.select_option('#pro-guide','paragraph')
    page.select_option('#pro-sound','off')
    page.click('#resume')
    expect(page.locator('.pro-guide')).to_be_visible()
    page.click('#pro-config')
    page.click('#stop')
    page.wait_for_function("!history.state?.readerSession")
    page.wait_for_function("audioGraphs.every(a=>a.state==='closed')")
    marker=page.evaluate('Studio.object("nr-bookmark-en")')
    assert marker['position'] > 0
    page.reload()
    page.click('#resume-passage')
    expect(page.locator('#fresh-read')).to_be_visible()
    assert page.evaluate("""at=>{
      const area=$('passage'),g=passageGeometry(area,area.textContent);
      const rect=g.box(at,at+1);
      return rect.top>0 && rect.bottom<innerHeight;
    }""",marker['position'])
    page.click('#pro-idea')
    page.click('#pro-status .nr-undo button')
    page.click('#fresh-read')
    expect(page.locator('#fresh-read')).to_have_count(0)
    expect(page.locator('body')).to_have_attribute('data-font','serif')
    page.click('#pro-pair')
    page.click('#parallel-start')
    expect(page.locator('.parallel section[lang=en]')).to_have_count(15)
    expect(page.locator('.parallel section[lang=tr]')).to_have_count(15)
    expect(page.locator('.parallel section').nth(1)).to_have_attribute('lang','tr')
    check_sheet(page,'parallel')
    page.click('#sheet-close')
    page.click('#done')
    for i in range(2):
        page.check(f'input[name=answer{i}][value="0"]')
    page.click('#panel form button.primary')
    expect(page.locator('#unmeasured')).to_contain_text('Untimed practice')
    assert page.evaluate('readRecords().length') == 0
    page.click('#choose')
    page.wait_for_function("!history.state?.readerSession")
    page.evaluate("synth.change([localEN,localTR])")
    page.click('#start')
    page.click('#reader-listen')
    page.click('#listen-play')
    page.evaluate("spoken[0].onboundary({name:'word',charIndex:0})")
    expect(page.locator('#listen-text .spoken-word')).to_have_count(1)
    page.click('#listen-close')
    page.click('#cancel')
    page.wait_for_function("!history.state?.readerSession && document.body.classList.contains('train')")


def galaxy(page):
    page.evaluate("""() => {
      const cards=Array.from({length:11},(_,i)=>ConceptCards.prepare({
        term:'Attention '+i,answer:'Which evidence supports this model?',
        language,source:i%2?'Psychology':'Systems',depth:2
      },[]).card);
      save(Words.deckKey,cards);
      const now=Date.now();
      save(Words.logKey,[{...cards[0],rating:'again',at:now},
        {...cards[1],rating:'hard',at:now-3*86400000},
        {...cards[1],rating:'good',at:now-86400000,elapsedMs:2*86400000}]);
      navigate('galaxy');
    }""")
    page.click('#gx-universe')
    expect(page.locator('.uv-star')).to_have_count(11)
    check_sheet(page, 'universe')
    page.click('#uv-plus')
    page.select_option('#uv-show','hard')
    expect(page.locator('.uv-star')).to_have_count(1)
    page.select_option('#uv-show','all')
    page.fill('#uv-search','attention 10')
    page.click('.uv-star')
    page.locator('[data-match]').first.click()
    page.wait_for_function('deck().some(c=>c.links?.length)')
    page.click('body > .nr-undo button')
    page.wait_for_function('!deck().some(c=>c.links?.length)')
    page.click('#gx-recall')
    page.click('#sheet-close')
    assert page.evaluate('reviews().length') == 3
    page.evaluate("navigate('progress')")
    page.click('[aria-controls=report-month]')
    for index in ('5','6','4'):
        page.select_option('#month-stat',index)
        check_layout(page,'monthly chart '+index)
    expect(page.locator('[data-month]')).to_have_count(6)
    page.click('[data-month="0"]')
    page.click('[data-month="5"]')
    check_layout(page,'monthly')
    with page.expect_download() as report:
        page.click('#monthly-export')
    assert report.value.path().read_bytes().startswith(b'\x89PNG')
    # On the first of a month the recovery belongs to the previous period.
    if not page.locator('[data-recovered]').count():
        page.click('[data-month="4"]')
    page.click('#month-summary summary')
    page.click('[data-recovered]')
    expect(page.locator('#gx-detail h3')).to_contain_text('Attention 1')


def library(page):
    page.evaluate("""() => {
      const item={id:crypto.randomUUID(),language,title:'Offline article',position:0,
        updated:Date.now(),body:'An idea worth saving. '.repeat(26)};
      save(libraryKey,[item]);navigate('library');
    }""")
    page.click('.shelf-more summary')
    page.get_by_role('button',name='Collection',exact=True).click()
    page.fill('#folder-name','Study & <friends>')
    page.click('#collection-form button.primary')
    page.select_option('#collection-filter','Study & <friends>')
    expect(page.locator('.shelf-more')).to_have_count(1)
    page.select_option('#shelf-time','long')
    expect(page.locator('.shelf-more')).to_have_count(0)
    page.select_option('#shelf-time','all')
    page.click('body > .nr-undo button')
    expect(page.locator('#collection-filter option')).to_have_count(1)
    page.click('.shelf-star')
    page.evaluate("""() => {
      const a=savedTexts()[0];
      save(libraryKey,[{...a,title:'Edited in another tab',updated:a.updated+1}]);
    }""")
    page.click('body > .nr-undo button')
    assert page.evaluate('savedTexts()[0].title') == 'Edited in another tab'
    page.evaluate("navigate('library')")
    page.click('.shelf-more summary')
    page.once('dialog',lambda d:d.accept())
    page.get_by_role('button',name='Delete local copy').click()
    assert page.evaluate('savedTexts().length') == 0
    page.click('body > .nr-undo button')
    assert page.evaluate('savedTexts()[0].title') == 'Edited in another tab'
    page.evaluate('settingsDialog()')
    page.fill('#time','07:15')
    page.locator('#time').dispatch_event('change')
    page.keyboard.press('Escape')
    page.evaluate('settingsDialog()')
    expect(page.locator('#time')).to_have_value('07:15')
    assert not page.evaluate('Words.load("nr-notify")')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Site,directory=str(Path.cwd()))) as srv, sync_playwright() as pw:
        srv.unavailable=False
        Thread(target=srv.serve_forever,daemon=True).start()
        if os.environ.get('NEON_TEST_BROWSER')=='webkit':
            browser=pw.webkit.launch(executable_path=pw.webkit.executable_path,headless=True)
        else:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        url=f'http://127.0.0.1:{srv.server_port}/'
        context=browser.new_context(viewport={'width':320,'height':720},has_touch=True,is_mobile=True,
                                    timezone_id='Australia/Sydney',reduced_motion='reduce')
        page=context.new_page()
        page.set_default_timeout(6000)
        page.add_init_script(MOCK_SPEECH)
        page.add_init_script(SOUND)
        errors,external=[],[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:external.append(r.url) if r.url.startswith('http') and not r.url.startswith(url) else None)
        page.goto(url+'index.html')
        offline(page,srv)
        try:
            for check in (discovery,read,galaxy,library):
                check(page)
                print('PASS',check.__name__)
            assert not errors and not external,(errors,external)
        finally:
            if errors or external:
                print(errors,external)
            browser.close()
            srv.shutdown()
