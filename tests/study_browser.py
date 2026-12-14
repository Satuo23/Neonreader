"""End-to-end tests with local content and intercepted authentication requests only."""
import json
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlparse
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

from backup_browser import QuietHandler


def check_mobile(browser, url):
    device = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = device.new_page()
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    device.set_offline(True)
    page.reload()
    expect(page.locator('#today-title')).to_be_visible()
    page.click('#today-alternate')
    page.fill('#title', 'Economics <b>today</b>')
    page.fill('#article-url', 'https://example.test/reading')
    line = 'A budget makes tradeoffs visible.'
    article = 'My first line.\n' + line + '\n' + 'More evidence. ' * 60
    page.fill('#body', article)
    page.click('#paste .primary')
    expect(page.locator('.shelf-head h3 b')).to_have_count(0)
    page.click('.shelf-star')
    page.get_by_role('button', name='Read here').click()
    # Selecting a passage should save the exact original indices.
    page.locator('#passage').evaluate("""area => {
      const sel = window.getSelection(), r = document.createRange();
      r.selectNodeContents(area.children[1]);
      sel.removeAllRanges(); sel.addRange(r);
    }""")
    expect(page.locator('#reader-status')).to_have_text('Text selected')
    page.click('#mark-text')
    expect(page.locator('#passage mark')).to_have_text(line)
    page.click('#bookmark')
    page.click('#idea-from-text')
    expect(page.locator('#concept-form blockquote')).to_have_text(line)
    page.select_option('#concept-depth', '4')
    page.fill('#concept-question', 'How can a budget reveal opportunity costs?')
    page.fill('#concept-answer', 'Choosing one option rules out another.')
    page.click('#concept-submit')
    expect(page.locator('#dialog')).not_to_be_visible()
    page.click('#save-exit')
    page.click('.shelf-highlights summary')
    page.get_by_text('Add note', exact=True).click()
    page.fill('#shelf-note textarea', 'A personal note')
    page.click('#shelf-note .primary')
    page.fill('#shelf-search', 'personal note')
    expect(page.locator('.shelf-article')).to_have_count(1)
    page.click('[data-view=train]')
    expect(page.locator('#today-go')).to_have_text('Resume →')
    page.click('#today-go')
    assert page.locator('#passage').text_content().startswith(line)
    page.click('#restart')
    assert page.locator('#passage').text_content() == article.strip()
    assert page.evaluate('savedTexts()[0].position') == 0
    page.click('#done')
    page.click('#idea-after')
    assert page.locator('#concept-depth option').count() == 5
    page.fill('#concept-question', 'How would you explain a tradeoff?')
    page.fill('#concept-answer', 'One benefit comes at the expense of another.')
    page.select_option('#concept-link', index=1)
    page.click('#concept-submit')
    page.click('#choose')
    page.click('[data-view=galaxy]')
    expect(page.locator('#gx-map button')).to_have_count(2)
    expect(page.locator('#gx-related')).to_contain_text('?')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # Move only the device clock beyond the first 24-hour review.
    page.add_init_script('''const clock = Date.now.bind(Date);
       Date.now = () => clock()+86500000;''')
    page.reload()
    expect(page.locator('[data-today=concept] strong')).to_have_text('2')
    page.click('[data-view=galaxy]')
    page.click('.gx-review')
    page.fill('#recall-draft', 'My ungraded draft')
    page.get_by_role('button', name='Show answer').click()
    page.get_by_role('button', name='Good · 1 d').click()
    page.wait_for_function('Words.list(Words.logKey).length === 1')
    page.click('#home')
    expect(page.locator('#today-go')).to_be_visible()
    page.click('[data-view=progress]')
    expect(page.locator('.recall-stats')).to_contain_text('1 / 1')
    data = json.loads(page.evaluate('LearningBackup.exportData(localStorage)'))
    assert data['library'][0]['highlights'][0]['note'] == 'A personal note'
    assert data['library'][0]['favorite'] and data['library'][0]['finished']
    assert data['readings'][0]['articleId'] == data['library'][0]['id']
    assert data['reviews'][0]['elapsedMs'] >= 86400000
    assert 'My ungraded draft' not in json.dumps(data)
    page.select_option('#language', 'tr')
    page.click('[data-view=galaxy]')
    expect(page.locator('#gx-map')).to_have_count(0)
    page.click('[data-view=train]')
    page.click('#start')
    page.click('#done')
    for i in range(2):
        page.locator(f'input[name=answer{i}][value="0"]').check()
    page.click('#panel form button.primary')
    page.click('#idea-after')
    questions = set()
    for i in range(1,6):
        page.select_option('#concept-depth',str(i))
        questions.add(page.input_value('#concept-question'))
    assert len(questions) == 5
    assert not errors, errors
    device.close()


def check_article_study(browser, url):
    device = browser.new_context(viewport={'width':390,'height':844})
    page = device.new_page()
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    device.set_offline(True)
    page.reload()
    page.click('[data-view=library]')
    page.click('#save-article')
    page.fill('#title','Bakery tradeoffs')
    page.fill('#body','A repair can cost the bakery a busy day.')
    page.click('#paste .primary')
    page.get_by_role('button',name='Read here').click()
    page.click('#done')
    page.click('#study-after')
    page.click('.article-prompt summary')
    assert 'A repair can cost' not in page.input_value('#article-ai-prompt')
    page.check('#article-ai-source')
    assert 'A repair can cost' in page.input_value('#article-ai-prompt')
    for button, cue, answer in [
        ('article-question','Why wait for Monday?','Monday is quieter.'),
        ('article-insight','What is the hidden cost?','Lost sales are part of repair costs.')
    ]:
        page.click('#'+button)
        page.fill('#concept-question',cue)
        page.fill('#concept-answer',answer)
        page.click('#concept-submit')
        expect(page.locator('#dialog')).not_to_be_visible()
    question = page.locator('.article-recall').first
    expect(question.locator('p')).to_be_hidden()
    question.locator('summary').click()
    expect(question.locator('p')).to_be_visible()
    assert page.evaluate('reviews().length') == 0
    assert page.evaluate('readRecords()[0].score') is None
    page.add_init_script('const realNow = Date.now.bind(Date); Date.now = () => realNow()+86500000;')
    page.reload()
    expect(page.locator('[data-today=concept] strong')).to_have_text('2')
    page.click('[data-view=library]')
    page.get_by_role('button',name='Study article').click()
    page.get_by_role('link',name='Review due cards').click()
    expect(page.locator('#clear-article')).to_be_visible()
    expect(page.locator('#counts')).to_contain_text('2 due')
    page.get_by_role('button',name='Show answer').click()
    page.get_by_role('button',name='Good · 1 d').click()
    expect(page.locator('#counts')).to_contain_text('1 due')
    page.click('#clear-article')
    expect(page.locator('#clear-article')).to_be_hidden()
    page.click('#home')
    # Wait for deferred reader scripts on the new page before inspecting storage.
    expect(page.locator('#today-go')).to_be_visible()
    backup = page.evaluate('LearningBackup.parse(LearningBackup.exportData(localStorage)).data')
    assert backup['cards'][1]['studyType'] == 'insight'
    assert len(backup['reviews']) == 1
    page.select_option('#language','tr')
    page.click('[data-view=library]')
    page.click('#save-article')
    page.fill('#title','Fırsat maliyeti')
    page.fill('#body','Bir seçimin başka bir seçenekten vazgeçme maliyeti vardır.')
    page.click('#paste .primary')
    page.get_by_role('button',name='Makale çalış',exact=True).click()
    expect(page.locator('h3',has_text='Anlama soruları')).to_be_visible()
    expect(page.locator('.article-recall')).to_have_count(0)
    page.click('.article-prompt summary')
    assert 'Türkçe yanıt ver.' in page.input_value('#article-ai-prompt')
    assert not errors, errors
    device.close()


def check_account(browser, url):
    # Block service workers for the account test so intercepted configuration
    # and a fake Auth endpoint can never escape the test context.
    cloud = {}
    errors = []

    def mock(route):
        request = route.request
        path = urlparse(request.url).path
        if request.url.startswith(url):
            if path == '/account-config.js':
                route.fulfill(content_type='text/javascript',body=(
                    "const neonAccountConfig = {url:'https://test.supabase.co',key:'sb_publishable_fake'};"))
            else:
                route.continue_()
            return
        if urlparse(request.url).hostname != 'test.supabase.co':
            route.abort()
            return
        headers = {'access-control-allow-origin':'*','access-control-allow-headers':'*',
                   'access-control-allow-methods':'OPTIONS,GET,POST,PATCH,DELETE'}
        result = {}
        if request.method == 'OPTIONS':
            pass
        elif path == '/auth/v1/verify':
            assert request.post_data_json['token'] == '123456'
            result = {'user':{'email':'reader@example.test'},'access_token':'mock',
                      'refresh_token':'refresh','expires_in':3600}
        elif path == '/auth/v1/otp':
            assert request.post_data_json['email'] == 'reader@example.test'
        elif path.startswith('/rest/v1/'):
            assert request.headers.get('authorization') == 'Bearer mock'
            result = []
            if path.endswith('/learning_sync'):
                if request.method == 'POST':
                    assert not cloud
                    cloud.update(payload=request.post_data_json['payload'],revision=str(uuid4()))
                if cloud:
                    result = [cloud]
        else:
            raise AssertionError(path)
        route.fulfill(headers=headers,json=result)

    def signed_in():
        context = browser.new_context(service_workers='block')
        context.route('**/*',mock)
        page = context.new_page()
        page.set_default_timeout(4500)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        page.click('[data-view=library]')
        page.click('#account-tools > summary')
        page.fill('input[type=email]','reader@example.test')
        page.get_by_role('button',name='Email me a sign-in code').click()
        page.fill('[autocomplete=one-time-code]','123456')
        page.get_by_role('button',name='Sign in',exact=True).click()
        page.click('.cloud-sync > summary')
        return page

    a = signed_in()
    a.click('#save-article')
    a.fill('#title','Private notes')
    a.fill('#body','From the first device.')
    a.click('#paste .primary')
    a.get_by_role('button',name='Preview sync').click()
    expect(a.locator('.cloud-sync table')).to_be_visible()
    assert not cloud
    a.get_by_role('button',name='Merge with').click()
    expect(a.locator('.cloud-sync')).to_contain_text('Sync complete.')
    b = signed_in()
    b.get_by_role('button',name='Preview sync').click()
    b.get_by_role('button',name='Merge with').click()
    expect(b.locator('.cloud-sync')).to_contain_text('Sync complete.')
    b.get_by_role('button',name='Preview sync').click()
    expect(b.locator('.cloud-sync')).to_contain_text('No changes to sync.')
    assert b.evaluate('savedTexts()[0].title') == 'Private notes'
    assert not errors, errors
    a.context.close()
    b.context.close()


def main():
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(root))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        check_mobile(browser,url)
        print('PASS: mobile offline article to idea, bookmark, related ideas, review and statistics')
        check_article_study(browser,url)
        print('PASS: bilingual article questions, insights, offline prompt, queue and backup')
        check_account(browser,url)
        print('PASS: mocked sign-in, consent and two-device sync')
        browser.close()
        server.shutdown()


if __name__ == '__main__':
    main()
