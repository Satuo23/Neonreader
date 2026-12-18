"""Real browser + local server. No public traffic, personal data or live credentials."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from test_episode_live import server, isolated, offline, DRAFT, MARKER

ROOT=Path(__file__).resolve().parents[2]


def read(browser, srv, tr):
    lang='tr' if tr else 'en'
    with isolated(browser,srv,mobile=tr) as ctx:
        p=ctx.new_page();p.set_default_timeout(4200)
        base=srv.origin+'/index.html'
        p.goto(base)
        p.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        p.select_option('#language',lang)
        assert '/memory-ferry.html' not in srv.requests
        p.evaluate("([k,v])=>localStorage.setItem(k,v)",[DRAFT,MARKER])
        p.click('#ferry-feature')
        expect(p.locator('html')).to_have_attribute('lang',lang)
        p.wait_for_function("async()=>!!(await caches.match('/memory-ferry.html'))")
        offline(ctx,srv,True)
        p.reload()
        p.click('[data-act=start]')
        p.locator('.sentence').first.press('Enter')
        p.click('[data-act=carry]')
        quote=p.locator('.slip div').text_content()
        for action in ['decide','choose','confirm']:
            p.locator(f'[data-act={action}]').first.click()
        question=p.locator('.ending .question').text_content()
        p.click('.reader-study')
        expect(p.locator('#concept-question')).to_have_value(question)
        assert p.url==base, p.url
        expect(p.locator('#concept-context blockquote')).to_contain_text(quote)
        assert not p.evaluate('deck().length')
        p.fill('#concept-answer','This is a deliberate private reflection.')
        p.click('#concept-submit')
        expect(p.locator('dialog')).not_to_be_visible()
        card=p.evaluate('deck()[0]')
        assert card['term']==question and card['language']==lang and card['studyType']=='insight'
        assert card['due']-card['created']==86400000 and card['context'].endswith(quote)
        assert p.evaluate('k=>localStorage.getItem(k)',DRAFT)==MARKER
        p.reload()
        expect(p.locator('#ferry-feature')).to_contain_text('5 sondan 1' if tr else '1 of 5')
        p.keyboard.press('Control+k')
        expect(p.locator('#quick-query')).to_be_visible()
        p.fill('#quick-query','Hatıra' if tr else 'memory')
        expect(p.locator('#quick-results a:visible')).to_have_count(1)
        p.keyboard.press('Escape')
        p.click('[data-view=library]')
        p.click('[data-switch=practice]')
        p.click('#depth-start')
        expect(p.locator('#depth-text')).to_be_visible()
        p.click('[data-tier="4"]')
        assert p.locator('#depth-text').text_content()==p.evaluate('bank()[selected][2]')
        p.click('#sheet-close')
        assert not p.evaluate('records.length')
        p.evaluate("""() => {
          const body=Array.from({length:16},(_,n)=>'Original '+n+' <img src=x> & text.').join('\\n');
          save(libraryKey,[{title:'Article <img src=bad>',language,id:crypto.randomUUID(),body,position:3,updated:Date.now()}]);
          navigate('library');
        }""")
        saved=p.evaluate("localStorage.getItem(libraryKey)")
        p.click('.article-depth')
        assert not p.locator('#dialog img').count()
        p.click('[data-tier="0"]')
        assert p.locator('[data-sentence]').count()==2
        p.locator('#depth-text [data-gap]').first.click()
        assert p.locator('[data-sentence]').count()>2
        p.click('[data-tier="4"]')
        assert p.locator('#depth-text').text_content()==p.evaluate('savedTexts()[0].body')
        p.locator('[data-sentence]').first.press('Space')
        p.click('#depth-idea')
        expect(p.locator('#concept-context blockquote')).to_have_text('Original 0 <img src=x> & text.')
        p.click('#concept-cancel')
        assert p.evaluate('localStorage.getItem(libraryKey)')==saved
        assert p.evaluate('deck().length')==1
        p.click('[data-view=train]')
        p.click('#quick-access')
        p.fill('#quick-query','Original 14')
        p.press('#quick-query','Enter')
        expect(p.locator('#find-query')).to_have_value('Original 14')
        p.fill('#find-query','')
        p.keyboard.press('Escape')
        for width in (320,360,412,640,840,922,960,1024,1130,1440):
            p.set_viewport_size(dict(width=width,height=850))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
        assert not any(x in srv.requests for x in ['/bad','/x'])
        print('PASS',lang,'online to offline, story, reflection, depth, no unwanted changes and quick access')


if __name__=='__main__':
    with sync_playwright() as pw,server(ROOT) as srv:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        try:
            for tr in [False,True]:read(browser,srv,tr)
        finally:browser.close()

