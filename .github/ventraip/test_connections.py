"""Exercise 9.4 in a real offline service-worker context with fictional local articles."""
import os
from test_trails import reader, tab, fits, sync_playwright, expect


def seed_articles(page, records):
    return page.evaluate("""rows=>{
      const articles=rows.map(([title,body])=>({id:crypto.randomUUID(),language,title,body}));
      save(libraryKey,articles);
      return articles.map(a=>a.id);
    }""", records)


def patterns(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width':320,'height':700})
        page.click('#rh-patterns')
        expect(page.locator('#rh-insight')).to_be_hidden()
        page.click('#rh-prev-pair')
        expect(page.locator('.rh-pager')).to_contain_text('20 / 20')
        page.click('#rh-next-pair')
        page.click('#rh-reveal')
        expect(page.locator('#rh-pattern-name')).to_have_text('When a measure becomes a target')
        page.click('#rh-search-pattern')
        page.click('#rh-manual-pair')
        expect(page.locator('#rh-count')).to_contain_text('0 available')
        page.click('#sheet-close')
        page.click('#rh-patterns')
        page.click('#rh-next-pair')
        page.click('#sheet-close')
        assert page.reload().from_service_worker
        page.click('#rh-patterns')
        expect(page.locator('.rh-pager')).to_contain_text('2 / 20')
        page.click('#sheet-close')
        page.select_option('#language','tr')
        page.click('#rh-patterns')
        expect(page.locator('.rh-pager')).to_contain_text('1 / 20')
        page.click('#rh-reveal')
        page.click('#rh-insight summary')
        fits(page)
        scenes=page.locator('#rh-pattern .rh-couplet > div').all_inner_texts()
        page.click('#rh-save-pattern')
        assert not page.evaluate('deck().length')
        assert len(scenes)==2 and all(s in page.input_value('#concept-answer') for s in scenes)
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        card=page.evaluate('deck()[0]')
        assert card['language']=='tr' and card['studyType']=='insight' and not card.get('origins')
    print('PASS  Bilingual pattern paging, no forced match, private position and editable Galaxy save')


def library_patterns(browser):
    with reader(browser) as page:
        ids=seed_articles(page,[
            ['Classroom', 'Background. '*1800+'Teaching to the test displaced music lessons.'],
            ['Warehouse', 'Metric gaming happened at the warehouse.'],
            ['Warehouse B', 'A performance indicator decided the daily bonus.']
        ])
        page.click('#rh-patterns')
        page.click('#rh-reveal')
        page.click('#rh-search-pattern')
        page.locator('[data-match-pair]').filter(has_text='Classroom').click()
        expect(page.locator('#rh-body')).to_contain_text('Teaching to the test')
        page.locator('[data-scene-pair]').first.click()
        page.click('#rh-reveal')
        expect(page.locator('#rh-pattern-name')).to_have_text('When a measure becomes a target')
        page.click('#sheet-close')
        page.select_option('#rh-peer-0','1')
        chosen=page.locator('#rh-peer-0 option:checked').inner_text()
        peer=ids[1] if chosen=='Warehouse' else ids[2]
        page.click('[data-save-lens="0"]')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        assert {r['id'] for r in page.evaluate('deck()[0].origins')}=={ids[0],peer}
        fits(page)
    print('PASS  Pattern to deep article offset, examples and explicit choice of second origin')


def comparisons(browser):
    with reader(browser) as page:
        page.set_viewport_size({'width':320,'height':700})
        first='Urban tree cover increased in the wet season.'
        second='Urban tree cover decreased in the drought.'
        ids=seed_articles(page,[['River',first],['Drought','Unrelated. '*2700+second]])
        page.click('#rh-library')
        page.locator('#rh-results button').filter(has_text='River').click()
        comparison=page.locator('.rh-tension')
        expect(comparison).to_contain_text(first)
        expect(comparison).to_contain_text(second)
        fits(page)
        page.click('[data-compare-jump]')
        expect(page.locator('#rh-title')).to_have_text('Drought')
        expect(page.locator('#rh-body')).to_contain_text(second)
        page.click('#rh-exit')
        assert page.reload().from_service_worker
        page.click('#rh-resume')
        expect(page.locator('#rh-body')).to_contain_text(second)
        page.click('#rh-back')
        page.click('[data-compare-save]')
        assert first not in page.input_value('#concept-answer') and second not in page.input_value('#concept-answer')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        assert {r['id'] for r in page.evaluate('deck()[0].origins')}==set(ids)
        tab(page,'train')
        page.click('#rh-resume')
        page.click('[data-compare-save]')
        page.evaluate('save(libraryKey, savedTexts().filter(a=>a.title==="River"))')
        page.click('#concept-submit')
        expect(page.locator('#concept-feedback')).to_contain_text('changed or was removed')
        page.click('#concept-cancel')
        page.click('[data-compare-jump]')
        expect(comparison).to_have_count(0)
        assert page.evaluate('deck().length')==1
    print('PASS  Full quotes, jump, offline resume, Galaxy origins and deletion before saving or jumping')


def alternative_paths(browser):
    with reader(browser) as page:
        page.select_option('#language','tr')
        page.click('#rh-start')
        page.click('[data-choice="0"]')
        story=page.evaluate('TrailData.tr[0]')
        payoff=page.locator('#rh-payoff')
        page.click('#rh-compare-paths')
        for choice in story['choices']:
            expect(page.locator('#rh-outcomes')).to_contain_text(choice['label'])
        page.click('#rh-keep-choice')
        expect(payoff).to_contain_text(story['choices'][0]['result'].splitlines()[0])
        page.click('#rh-compare-paths')
        page.click('#rh-switch-choice')
        chosen=story['choices'][1]['result'].splitlines()[0]
        expect(payoff).to_contain_text(chosen)
        page.click('#rh-cross summary')
        link=page.evaluate('ChapterBridges[0]')
        expect(page.locator('#rh-cross')).to_contain_text(link['tr']['limit'])
        page.click('#rh-leap')
        expect(page.locator('#rh-title')).to_have_text(page.evaluate('TrailData.tr[ChapterBridges[0].to].title'))
        page.click('#rh-back')
        expect(payoff).to_contain_text(chosen)
        page.click('#rh-cross summary')
        page.click('#rh-keep-bridge')
        assert link['tr']['limit'] in page.input_value('#concept-answer')
        page.click('#concept-submit')
        expect(page.locator('#concept-form')).to_be_hidden()
        assert page.evaluate('deck()[0].term')==link['tr']['title']
        fits(page)
    print('PASS  Keeping and changing a choice, cross-story jump, Back and saving the comparison')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            patterns(browser)
            library_patterns(browser)
            comparisons(browser)
            alternative_paths(browser)
        finally:
            browser.close()
