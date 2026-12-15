"""Local progress dashboard with real title IDs, language isolation and weekly export."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler
from design_browser import check_layout

SEED = """() => {
  const today = startDay(0);
  const tests = [];
  const subjects = Courses.all.filter(c=>['economics','philosophy'].includes(c.id));
  for (const [which,course] of subjects.entries()) {
    course[language].filter((_,i)=>course.levels[i]===4).forEach(({title},i)=>{
      const score=which?1:2;
      tests.push({title,domain:course.name[language],language,mode:'classic',score,level:4,
        at: startDay(-6+which*3+i),wpm:175+i*5+which*30,correct:score===2,xp:10+20*score,
        skills:[{skill:'D',correct:true},{skill:'I',correct:!which}]});
    });
  }
  const words = [0,1,2,8,9,10,11,24,64].map((ago,i)=>({
    term:'Private word '+i,language,created:startDay(-ago),due:today+86400000
  }));
  const log = ['again','good','hard','good'].map((rating,i)=>({
    rating,kind:'concept',language,at:startDay(-2*i),elapsedMs:86400000
  }));
  save(key,tests);
  save(Words.deckKey,[...words,{...words[0],term:words[0].term.toLocaleUpperCase(language)},
    {...words[0],term:'Separate',language:'fr'},{...words[0],term:'Private idea',kind:'concept'}]);
  save(Words.logKey,log);
  navigate('progress');
  return subjects.map(c=>c.name[language]);
}"""


def check_dashboard(browser, url):
    device = browser.new_context(viewport={'width': 320, 'height': 720}, is_mobile=True,
                                 has_touch=True, timezone_id='Australia/Sydney')
    page = device.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url+'index.html#progress')
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    device.set_offline(True)
    expect(page.locator('.history-empty')).to_be_visible()
    expect(page.locator('#word-total')).to_have_text('0')
    for lang in ['en', 'tr']:
        page.select_option('#language',lang)
        high, low = page.evaluate(SEED)
        baseline = page.evaluate('JSON.stringify([records,deck(),reviews()])')
        expect(page.locator('#word-total')).to_have_text('9')
        expect(page.locator('#history-chart button')).to_have_count(4)
        expect(page.locator('#history-point')).to_contain_text('3 ')
        expect(page.locator('.pair-legend')).to_contain_text('+30')
        expect(page.locator('.pair-legend')).to_contain_text('-50')
        expect(page.locator('#report-overview')).not_to_contain_text('Private word')
        page.select_option('#history-range','84')
        expect(page.locator('#history-chart button')).to_have_count(12)
        page.locator('#history-chart button').first.click()
        expect(page.locator('#history-point')).to_contain_text('0 ')
        page.click('[data-series=ideas]')
        expect(page.locator('#history-point')).to_contain_text('2/4')
        page.select_option('#history-range','7')
        expect(page.locator('#history-chart button')).to_have_count(7)
        expect(page.locator('#history-point')).to_contain_text('0/1')
        check_layout(page,'Learning dashboard')
        page.click('[aria-controls=report-skills]')
        expect(page.locator('.subject-scores strong')).to_have_text([high,low])
        check_layout(page,'Subjects')
        page.click('[aria-controls=report-week]')
        expect(page.locator('.week-days .studied')).to_have_count(7)
        expect(page.locator('.personal-week tbody td:last-child')).to_have_text(
            ['7/7','6','9/12','3','2/4'])
        check_layout(page,'Weekly summary')
        with page.expect_download() as download:
            page.click('#download')
        assert Path(download.value.path()).read_bytes().startswith(b'\x89PNG')
        assert page.evaluate('JSON.stringify([records,deck(),reviews()])') == baseline
        page.click('#report-week [data-study-next]')
        expect(page.locator('#domain option:checked')).to_have_text(low)
        page.evaluate("""() => {
          save(Words.deckKey,[...deck(),{kind:'concept',language,term:'Secret',due:Date.now()-1}]);
          navigate('progress');
        }""")
        expect(page.locator('#report-overview .progress-action a')).to_have_attribute(
            'href',f'./cards/index.html?lang={lang}&kind=concept')
    assert not errors, errors
    device.close()
    print('PASS bilingual dashboard, history, subject comparisons, weekly PNG and study actions')


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_dashboard(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
