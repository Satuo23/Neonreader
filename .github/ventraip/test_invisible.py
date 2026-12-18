"""Sentence tools and retired Invisible button regressions. Run python3 -B .github/ventraip/test_invisible.py.

Requires Python Playwright and Chromium. Each test installs a disposable loopback
PWA, disconnects it, and uses sample data. No accounts, network speech or AI.
"""
import os

from playwright.sync_api import expect, sync_playwright

from test_collision import fits
from test_episode_live import DRAFT, MARKER
from test_personal import ARTICLE, MARK, SIGNATURE
from test_trails import reader, tab


FIRST = 'A bird flew over the roof 🪽.'
LINE = 'Dr. Ada heard three pulses because the telescope faced Parkes.'
LAST = 'Would the sky keep calling?'
BODIES = {
    'en': (FIRST, LINE, LAST),
    'tr': ('Bir kuş çatının üzerinden uçtu 🪽.', 'Dr. Ada Parkes yönünde üç sinyal duydu.', 'Ses tekrarlanır mı?')
}


def offset(text):
    """Library offsets count UTF-16 units rather than Python code points."""
    return len(text.encode('utf-16-le')) // 2


def fixture(lang='en', resume=False, **fields):
    first, sentence, last = BODIES[lang]
    prefix = first + ('\n\n' if resume else '  ')
    article = {'id': ARTICLE, 'language': lang, 'updated': 1,
               'title': 'Test <img src="/untrusted">', 'url': 'https://example.test/?key=' + SIGNATURE,
               'body': prefix + sentence + ' ' + last, **fields}
    if resume:
        # Start *inside* the second sentence. Its start is before the visible text.
        article['position'] = offset(prefix + 'Dr. ')
    return article


def open_saved(page, item):
    page.select_option('#language', item['language'])
    page.evaluate('([a,k,v])=>{localStorage.setItem(k,v);save(libraryKey,[a])}', [item, DRAFT, MARKER])
    tab(page, 'library')
    page.locator('.shelf-article .shelf-actions button').first.click()
    expect(page.locator('#passage')).to_be_visible()
    no_hidden_mode(page)


def no_hidden_mode(page):
    expect(page.locator('#reader-invisible, #rh-invisible, .iv-entry, .invisible-reader')).to_have_count(0)
    if page.locator('#passage').count():
        expect(page.locator('.reader-heading')).to_be_visible()
        if page.locator('#save-exit').count():
            expect(page.locator('.reading-tools')).to_be_visible()
    else:
        expect(page.locator('#rh-exit')).to_be_visible()
    fits(page)


def tap_word(page, word, selector='#passage', mobile=True, tools=True):
    """Tap a glyph. A single annotation run can contain several sentences."""
    point = page.locator(selector).evaluate("""(area, word) => {
        const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
        for (let node; node = walker.nextNode();) {
            const at = node.data.indexOf(word);
            if (at < 0) continue;
            const range = document.createRange();
            range.setStart(node,at); range.setEnd(node,at+1);
            const rect = range.getBoundingClientRect();
            if (rect.top < 90 || rect.bottom > innerHeight - 100)
                window.scrollBy({top:rect.top-innerHeight/2,behavior:'instant'});
            const r = range.getBoundingClientRect();
            const x = r.left+r.width/2, y = r.top+r.height/2;
            if (!area.contains(document.elementFromPoint(x,y))) throw Error('Covered text');
            return [x,y];
        }
        throw Error('Missing test word');
    }""", word)
    (page.touchscreen.tap if mobile else page.mouse.click)(*point)
    no_hidden_mode(page)
    if tools:
        page.click('#iv-orb')
        expect(page.locator('#iv-wheel')).to_be_visible()



def wheel(page, sentence=None):
    expect(page.locator('#dialog #iv-wheel')).to_be_visible()
    if sentence is not None:
        expect(page.locator('#iv-quote')).to_have_text(sentence)
    for action in ('save', 'explore', 'explain', 'listen', 'galaxy', 'highlight'):
        expect(page.locator('#iv-' + action)).to_be_visible()
    assert not page.locator('#dialog img').count()
    assert SIGNATURE not in page.inner_text('#dialog')
    fits(page)


def stored(page):
    # The existing strict portable backup must accept every saved annotation.
    return page.evaluate("""() => {
        const data = LearningBackup.parse(LearningBackup.exportData(localStorage));
        return data.data.library[0];
    }""")


def mobile_highlights(browser):
    for lang in ('en', 'tr'):
        with reader(browser) as page:
            page.set_viewport_size({'width': 320, 'height': 680})
            first, sentence, last = BODIES[lang]
            item = fixture(lang)
            original = item['body']
            open_saved(page, item)
            requests = []
            page.on('request', lambda req: requests.append(req.url))
            no_hidden_mode(page)
            tap_word(page, 'Parkes')
            wheel(page, sentence)
            expect(page.locator('#iv-highlight')).to_have_attribute('aria-pressed', 'false')
            page.click('#iv-prev')
            expect(page.locator('#iv-quote')).to_have_text(first)
            page.click('#iv-next')
            page.click('#iv-next')
            expect(page.locator('#iv-quote')).to_have_text(last)
            page.click('#iv-prev')
            page.click('#iv-highlight')
            expect(page.locator('#dialog')).to_be_hidden()
            assert page.text_content('#passage') == original
            saved = stored(page)
            mark, = saved['highlights']
            start = offset(first + '  ')
            assert (mark['start'], mark['end']) == (start, start + offset(sentence))
            assert saved['body'] == original and saved['url'] == item['url']
            expect(page.locator('#passage mark')).to_have_text(sentence)
            no_hidden_mode(page)
            expect(page.locator('.reading-tools')).to_be_visible()
            page.click('#reader-places')
            expect(page.locator('.place-jump')).to_have_text(sentence)
            page.keyboard.press('Escape')
            assert not requests, requests
            assert page.reload().from_service_worker
            if not page.locator('.shelf-article').count():
                tab(page, 'library')
            page.locator('.shelf-article .shelf-actions button').first.click()
            expect(page.locator('#passage mark')).to_have_text(sentence)
            no_hidden_mode(page)
            tap_word(page, 'Parkes')
            wheel(page, sentence)
            expect(page.locator('#iv-highlight')).to_have_attribute('aria-pressed', 'true')
            page.click('#iv-highlight')
            expect(page.locator('#passage mark')).to_have_count(0)
            assert not stored(page).get('highlights')
            assert page.evaluate('k => localStorage.getItem(k)', DRAFT) == MARKER
            assert page.evaluate('[deck(), readRecords(), reviews()]') == [[], [], []]
    print('PASS  English and Turkish touch, sentence stepping, exact UTF-16 marks, backup, reload and removal')


def resume_and_save(browser):
    with reader(browser) as page:
        item = fixture(resume=True)
        open_saved(page, item)
        expect(page.locator('#passage')).to_have_text(LINE[4:] + ' ' + LAST)
        no_hidden_mode(page)
        tap_word(page, 'Parkes')
        wheel(page, LINE)
        page.click('#iv-highlight')
        mark, = stored(page)['highlights']
        assert mark['start'] == offset(FIRST + '\n\n') and mark['end'] == offset(FIRST + '\n\n' + LINE)
        assert page.text_content('#passage') == LINE[4:] + ' ' + LAST
        tap_word(page, 'sky')
        wheel(page, LAST)
        page.click('#iv-save')
        bookmark, = stored(page)['bookmarks']
        assert bookmark['position'] == offset(FIRST + '\n\n' + LINE + ' ')
        expect(page.locator('#dialog')).to_be_hidden()
        page.go_back()
        expect(page.locator('.shelf-article')).to_be_visible()
        expect(page.locator('#iv-orb')).to_be_hidden()
        page.locator('.shelf-article .shelf-actions button').first.click()
        expect(page.locator('#passage')).to_have_text(LAST)
    print('PASS  Partial sentence on resume, exact original offsets, bookmark and browser Back')


def editor_and_tools(browser):
    with reader(browser, mobile=False) as page:
        open_saved(page, fixture())
        requests = []
        page.on('request', lambda req: requests.append(req.url))
        no_hidden_mode(page)
        page.locator('#passage').press('Enter')
        wheel(page)
        page.keyboard.press('Escape')
        expect(page.locator('#dialog')).to_be_hidden()
        no_hidden_mode(page)
        tap_word(page, 'Parkes', mobile=False)
        for action in ('explore', 'explain'):
            wheel(page, LINE)
            page.click('#iv-' + action)
            expect(page.locator('#iv-back')).to_be_visible()
            if action == 'explore':
                # No arbitrary story when this sentence has no supporting link.
                expect(page.locator('.iv-aside')).to_contain_text('No close connection yet')
                expect(page.locator('[data-iv-result]')).to_have_count(0)
            else:
                expect(page.locator('.iv-aside mark')).to_have_text('because')
                page.click('#iv-context summary')
                for adjacent in (FIRST, LAST):
                    expect(page.locator('#iv-context')).to_contain_text(adjacent)
            fits(page)
            page.click('#iv-back')
        wheel(page, LINE)
        page.click('#iv-galaxy')
        expect(page.locator('#concept-context blockquote')).to_have_text(LINE)
        page.click('#concept-cancel')
        assert page.evaluate('deck()') == []
        tap_word(page, 'Parkes', mobile=False)
        page.click('#iv-listen')
        expect(page.locator('#listen-close')).to_be_visible()
        # Both controls are hit before Chromium dispatches the old close event.
        # The next wheel must retain its own listener and be able to pause.
        page.evaluate("() => {$('listen-close').click(); $('iv-orb').click()}")
        wheel(page)
        page.click('#iv-settings')
        expect(page.locator('#reader-options')).to_be_visible()
        expect(page.locator('#iv-orb')).to_be_hidden()
        page.click('#resume')
        no_hidden_mode(page)
        page.keyboard.press('Escape')
        no_hidden_mode(page)
        expect(page.locator('#pro-dock')).to_be_visible()
        assert not requests, requests
        assert page.evaluate('[deck(), reviews(), readRecords()]') == [[], [], []]
        assert page.evaluate('k => localStorage.getItem(k)', DRAFT) == MARKER
    print('PASS  Keyboard opening, Escape, Explore, Explain, Galaxy, Listen, settings and offline privacy')


def annotation_conflicts(browser):
    with reader(browser) as page:
        # A highlighted sentence with a note cannot be silently unmarked.
        mark = {'id': MARK, 'start': 0, 'end': offset(FIRST), 'note': 'Keep this observation.'}
        open_saved(page, fixture(highlights=[mark]))
        no_hidden_mode(page)
        tap_word(page, 'bird')
        wheel(page, FIRST)
        page.click('#iv-highlight')
        expect(page.locator('#iv-wheel')).to_be_visible()
        expect(page.locator('#iv-status')).to_contain_text('note')
        assert stored(page)['highlights'] == [mark]
        page.click('#iv-close')

        # A second tab can edit the same note without changing the visible article.
        tap_word(page, 'Parkes')
        wheel(page, LINE)
        other = page.evaluate("""() => {
            const list=savedTexts();
            list[0].highlights[0].note='Revised elsewhere.';
            save(libraryKey, list);
            return list[0];
        }""")
        page.click('#iv-highlight')
        expect(page.locator('#iv-wheel')).to_be_visible()
        expect(page.locator('#iv-status')).to_contain_text('changed')
        assert stored(page) == other
        expect(page.locator('#passage mark')).to_have_text(FIRST)
    with reader(browser) as page:
        open_saved(page, fixture())
        page.on('dialog', lambda d: d.accept())
        no_hidden_mode(page)
        tap_word(page, 'Parkes')
        page.evaluate("""() => {
            const write=Storage.prototype.setItem;
            Storage.prototype.setItem=function(k,v) {
                if (k===libraryKey) throw new DOMException('test', 'QuotaExceededError');
                return write.call(this,k,v);
            };
        }""")
        page.click('#iv-highlight')
        expect(page.locator('#iv-wheel')).to_be_visible()
        expect(page.locator('#passage mark')).to_have_count(0)
        expect(page.locator('#iv-status')).to_contain_text('storage')
        assert not stored(page).get('highlights')
    print('PASS  Existing notes, a competing edit and full device storage preserve prior data')


def classic_selection(browser):
    with reader(browser, mobile=False) as page:
        open_saved(page, fixture())
        tap_word(page, 'Parkes', mobile=False, tools=False)
        page.click('#mark-text')
        expect(page.locator('#passage mark')).to_have_text(LINE)

        # Native drag selection should still save exactly the selected fragment.
        page.evaluate("""word=>{
            const walker=document.createTreeWalker($('passage'),NodeFilter.SHOW_TEXT);
            for(let n;n=walker.nextNode();){
                const at=n.data.indexOf(word);
                if (at>=0) {
                    getSelection().setBaseAndExtent(n,at,n,at+word.length);
                    return;
                }
            }
            throw Error('Missing selection');
        }""", 'bird')
        expect(page.locator('#reader-status')).to_have_text('Text selected')
        page.click('#mark-text')
        expect(page.locator('#passage mark')).to_have_text(['bird', LINE])
        no_hidden_mode(page)
        tap_word(page, 'roof', mobile=False)
        wheel(page, FIRST)
        page.click('#iv-highlight')
        assert len(stored(page)['highlights']) == 3
        tap_word(page, 'roof', mobile=False)
        page.click('#iv-highlight')
        expect(page.locator('#passage mark')).to_have_text(['bird', LINE])
    for mode in ('flow', 'pulse'):
        with reader(browser) as page:
            page.evaluate('name => {mode=name}', mode)
            page.evaluate('a=>{save(libraryKey,[a]);openArticle(a)}', fixture())
            expect(page.locator('#pause')).to_be_visible()
            expect(page.locator('#reader-invisible')).to_have_count(0)
            expect(page.locator('#iv-orb')).to_have_count(0)
            expect(page.locator('#mark-text')).to_have_count(0)
            page.click('#pause')
            expect(page.locator('#reader-options')).to_be_visible()
    print('PASS  Classic tap and native selection, overlapping marks, unchanged Flow and Pulse')


def draft_reading(browser):
    with reader(browser) as page:
        body = 'PrivateDraftMarker <img src="/untrusted"> remains plain text. A second line.'
        page.evaluate("s=>practice('Draft',s)", body)
        before = page.evaluate('JSON.stringify(localStorage)')
        no_hidden_mode(page)
        tap_word(page, 'PrivateDraftMarker')
        wheel(page, body.split('. ')[0] + '.')
        page.click('#iv-highlight')
        expect(page.locator('#passage mark')).to_contain_text('PrivateDraftMarker')
        assert not page.locator('#passage img').count()
        assert page.evaluate('JSON.stringify(localStorage)') == before
        assert page.reload().from_service_worker
        page.evaluate("s=>practice('Draft',s)", body)
        expect(page.locator('#passage mark')).to_have_count(0)
    print('PASS  Unsaved practice uses session-only marks and treats markup as plain text')


def practice_and_stories(browser):
    with reader(browser) as page:
        page.evaluate('read(bank()[0],0)')
        no_hidden_mode(page)
        tap_word(page, 'pianist')
        wheel(page)
        quote = page.text_content('#iv-quote')
        assert 'pianist' in quote
        page.click('#iv-highlight')
        expect(page.locator('#passage mark')).to_have_text(quote)
        assert page.reload().from_service_worker
        page.evaluate('read(bank()[0],0)')
        expect(page.locator('#passage mark')).to_have_text(quote)
        assert not page.evaluate('savedTexts().length || deck().length || readRecords().length')
        no_hidden_mode(page)
        tap_word(page, 'pianist')
        page.click('#iv-save')
        page.wait_for_function('deck().length === 1')
        card, = page.evaluate('deck()')
        assert card['answer'] == quote and card['studyType'] == 'insight'
    with reader(browser) as page:
        page.click('#rh-start')
        no_hidden_mode(page)
        tap_word(page, 'pear', '#rh-body')
        wheel(page)
        quote = page.text_content('#iv-quote')
        assert 'pear' in quote
        page.click('#iv-highlight')
        expect(page.locator('#rh-body mark')).to_have_text(quote)
        expect(page.locator('#rh-payoff')).to_be_hidden()
        page.click('[data-choice="0"]')
        expect(page.locator('#rh-payoff')).to_be_visible()
        expect(page.locator('#rh-body mark')).to_have_text(quote)
        no_hidden_mode(page)
        tap_word(page, 'piano', '#rh-payoff p:first-of-type')
        wheel(page)
        second = page.text_content('#iv-quote')
        assert 'piano' in second
        page.click('#iv-highlight')
        expect(page.locator('#rh-payoff mark')).to_have_text(second)
        page.click('#rh-other')
        expect(page.locator('#rh-payoff mark')).to_have_count(0)
        expect(page.locator('#rh-body mark')).to_have_text(quote)
        tap_word(page, 'cable', '#rh-payoff p:first-of-type')
        wheel(page)
        assert 'cable' in page.text_content('#iv-quote')
        page.click('#iv-highlight')
        expect(page.locator('#rh-payoff mark')).to_contain_text('cable')
        page.click('#rh-other')
        expect(page.locator('#rh-payoff mark')).to_have_text(second)
        no_hidden_mode(page)
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        expect(page.locator('#rh-body mark')).to_have_text(quote)
        expect(page.locator('#rh-payoff mark')).to_have_text(second)
        page.click('#rh-exit')
        page.select_option('#language','tr')
        page.click('#rh-start')
        expect(page.locator('#rh-body mark')).to_have_count(0)
        assert not page.evaluate('savedTexts().length || deck().length || readRecords().length')
    print('PASS  Built-in practice and Rabbit Holes, reveal, offline resume and language separation')


def full_article(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width':320,'height':700})
        mark={'id': MARK,'start':0,'end':offset(FIRST),'note':'Keep this note'}
        a=fixture(highlights=[mark])
        a['body']+=' Unrelated material in the middle. '*80+'Unique closing passage with more words.'
        page.evaluate('a=>save(libraryKey,[a])',a)
        page.click('#rh-library')
        page.fill('#rh-query','Unique closing passage')
        page.click('#rh-results button')
        no_hidden_mode(page)
        expect(page.locator('#rh-read')).to_be_visible()
        assert page.evaluate('savedTexts()[0]')==a
        page.click('#rh-read')
        no_hidden_mode(page)
        expect(page.locator('#restart')).to_be_visible()
        expect(page.locator('#passage')).to_contain_text('Unique closing passage')
        tap_word(page,'closing')
        page.click('#iv-close')
        no_hidden_mode(page)
        expect(page.locator('#restart')).to_be_visible()
        page.click('#restart')
        assert page.text_content('#passage')==a['body']
        expect(page.locator('#passage mark')).to_have_text(FIRST)
        assert stored(page)['highlights']==[mark] and stored(page)['body']==a['body']
        page.click('#save-exit')
        expect(page.locator('#rh-read')).to_be_visible()
        assert page.reload().from_service_worker
        assert stored(page)['body']==a['body'] and stored(page)['highlights']==[mark]
    print('PASS  Opening a deep Rabbit Hole keeps Start over, all text and marks through offline reload')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            full_article(browser)
            mobile_highlights(browser)
            resume_and_save(browser)
            editor_and_tools(browser)
            annotation_conflicts(browser)
            classic_selection(browser)
            draft_reading(browser)
            practice_and_stories(browser)
        finally:
            browser.close()
