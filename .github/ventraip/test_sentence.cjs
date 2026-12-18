'use strict';
// Run with node --test .github/ventraip/test_sentence.cjs. No network or session.
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {randomUUID} = require('node:crypto');
const vm = require('node:vm');
const ArticleShelf = require('../../library.js');
const Annotations = require('../../annotations.js');
const code = readFileSync(resolve(__dirname,'../../annotations.js'),'utf8');

for (const [kind,env] of [['Intl',{}],['fallback',{Intl:{}}]]) {
  test(kind+' offsets preserve punctuation, initials, prices, emoji and Turkish text',()=>{
    const api=vm.runInNewContext(code+'\nAnnotations',env);
    const cases=[
      ['en','  👩🏽‍🏫 Dr. J. Martin spent $2.40. “Hello there!”  Did he?\nOne\r\nTwo\t',
        ['👩🏽‍🏫 Dr. J. Martin spent $2.40.','“Hello there!”','Did he?','One','Two']],
      ['tr-TR','  Prof. Dr. Ayşe İzmir’de.\n“İyi misin?” Evet! 3. gün geldi.\u2029Son satır ',
        ['Prof. Dr. Ayşe İzmir’de.','“İyi misin?”','Evet!','3. gün geldi.','Son satır']],
      ['en',' See https://example.org/a?b=1. Price £2.99.  Two! Two! ',
        ['See https://example.org/a?b=1.','Price £2.99.','Two!','Two!']],
      ['tr','İyi\u0301 günler! 😊', ['İyi\u0301 günler!','😊']],
      ['tr','\r\n  ',[]]
    ];
    for(const [lang,body,expected] of cases){
      const ranges=api.sentences(body,lang);
      assert.deepEqual(Array.from(ranges,r=>body.slice(r.start,r.end)),expected);
      let at=0;
      for(const r of ranges){
        assert.equal(body.slice(at,r.start).trim(),'');
        assert.equal(api.rangeAt(ranges,r.start),r);
        assert.equal(api.rangeAt(ranges,r.end-1),r);
        at=r.end;
      }
      assert.equal(body.slice(at).trim(),'');
      assert.equal(api.rangeAt(ranges,0),ranges[0]||null);
      assert.equal(api.rangeAt(ranges,-1),null);
      assert.equal(api.rangeAt(ranges,NaN),null);
    }
    const many=api.sentences('Hi. '.repeat(20000),'en');
    assert.equal(many.length,20000);
    assert.equal(api.rangeAt(many,79999).start,79996);
    assert.equal(api.rangeAt(many,3).start,0);
    assert.equal(api.rangeAt(many,4).start,4);
    assert.equal(api.sentences('a'.repeat(80000),'tr')[0].end,80000);
  });
}

// Exercise the real article update and actual click handlers with an in-memory
// shelf. Deliberately omit CSS Highlights to exercise the span fallback.
function reader(body,{marks=[],start=0,lang='en',bookmarks=[]}={}){
  let active=false, storage=true, selected=null;
  let article={id:'fixture',title:'Test',language:lang,body,updated:1,position:start,
    highlights:marks,bookmarks};
  const controls={};
  const eventTarget=()=>({addEventListener(type,listener){this[type]=listener;}});
  const area={...eventTarget(),replaceChildren(...nodes){this.children=nodes;},
    querySelectorAll(){return this.children?.filter(n=>n.picked)||[];},
    contains(){return true;}, closest(){return false;}};
  const doc={...eventTarget(),body:{classList:{contains:c=>active && c==='invisible-reader'}},
    createElement(tag){return {tag,dataset:{},closest(){return this;},
      classList:{remove(){},add(){}}};},
    createRange(){return {selectNodeContents(){},setEnd(){},toString(){return selected.prefix;}};}};
  const context={document:doc,window:{...eventTarget(),getSelection:()=>selected},
    scrollY:0,language:lang,crypto:{randomUUID},AbortController,clearTimeout,ArticleShelf,
    text:(a,b)=>lang==='en'?a:b,$:id=>controls[id]??={setAttribute(){}},libraryKey:'fixture',
    savedTexts:()=>[structuredClone(article)],
    save(key,list){assert.equal(key,'fixture'); if(storage)article=structuredClone(list[0]);return storage;},
    passageGeometry:()=>({locate:x=>x})};
  const track=vm.runInNewContext(code+'\ntrackArticle',context);
  const actions=track(area,structuredClone(article),start,null,null,null);
  return {
    actions, controls,
    read:()=>article,
    conflict:()=>{article.title='New version';}, // Same updated time, different payload.
    rejectWrites:()=>{storage=false;},
    invisible:()=>{active=true;},
    tap(at){area.click({clientX:at-start,target:area.children.find(n=>Number(n.dataset.at)<=at &&
        at<Number(n.dataset.at)+n.textContent.length)});},
    select(from,to){
      selected={prefix:body.slice(start,from),rangeCount:1,isCollapsed:false,
        getRangeAt:()=>({toString:()=>body.slice(from,to)}),
        removeAllRanges:()=>{selected=null;}};
      doc.selectionchange();
    },
    visible:()=>area.children.map(n=>n.textContent).join(''),
    marked:()=>area.children.filter(n=>n.tag==='mark').map(n=>n.textContent).join('')
  };
}

test('resuming mid-sentence preserves absolute offsets across runs, overlapping marks and notes',()=>{
  const body='First. 📕 '+'Several more words '.repeat(15)+'remain here. Last!';
  const start=body.indexOf('words');
  const old={id:randomUUID(),start:start+2,end:start+22,note:'Keep me.'};
  const r=reader(body,{marks:[old],start});
  const range=Annotations.sentences(body,'en')[1];
  assert.equal(r.actions.sentenceState(range),'none');
  assert.equal(r.actions.toggleSentence(range).ok,true);
  const [prior,mark]=r.read().highlights;
  assert.deepEqual(prior,old);
  assert.equal(mark.start,range.start);
  assert.equal(mark.end,range.end);
  assert.equal(r.actions.sentenceState(range),'marked');
  assert.equal(r.marked(),body.slice(start,range.end));
  assert.equal(r.visible(),body.slice(start));
  assert.equal(r.read().position,start);
  assert.equal(r.actions.toggleSentence(range).ok,true);
  assert.deepEqual(r.read().highlights,[old]);
  assert.equal(r.marked(),body.slice(old.start,old.end));
  assert.equal(r.visible(),body.slice(start));
  assert.equal(r.actions.toggleSentence({start,end:start+1}).ok,false);
  assert.equal(r.actions.toggleSentence({start:0,end:6}).ok,false);
  assert.equal(r.actions.toggleSentence(null).ok,false);
});

test('Classic tap picks only one sentence, manual selection still wins, invisible taps leave no stale selection',()=>{
  const body='A short opening. Two words. A longer ending.';
  const r=reader(body);
  r.tap(body.indexOf('words'));
  r.controls['mark-text'].onclick();
  assert.equal(r.marked(),'Two words.');
  r.controls['mark-text'].onclick();
  assert.equal(r.read().highlights.length,1);
  r.select(1,8);
  r.controls['mark-text'].onclick();
  const partial=r.read().highlights[1];
  assert.equal(body.slice(partial.start,partial.end),'short');
  r.actions.clearSelection();
  r.invisible();
  r.tap(body.indexOf('longer'));
  r.controls['mark-text'].onclick();
  assert.equal(r.read().highlights.length,2);
});

test('notes and duplicate imported ranges require review, conflicting or rejected writes never repaint',()=>{
  const body='Cümleyi seç. Başka bir cümle.';
  const range=Annotations.sentences(body,'tr')[0];
  const mark={id:randomUUID(),...range,note:'Önemli'};
  const r=reader(body,{lang:'tr',marks:[mark]});
  assert.equal(r.actions.sentenceState(range),'noted');
  assert.equal(r.actions.toggleSentence(range).ok,false);
  assert.deepEqual(r.read().highlights,[mark]);
  const duplicate=reader(body,{marks:[{id:randomUUID(),...range},{id:randomUUID(),...range}]});
  assert.equal(duplicate.actions.toggleSentence(range).ok,false);
  assert.equal(duplicate.read().highlights.length,2);
  for(const failure of ['conflict','rejectWrites']){
    const session=reader(body,{lang:'tr'});
    session[failure]();
    const result=session.actions.toggleSentence(range);
    assert.equal(result.ok,false);
    assert.equal(result.message,session.controls['reader-status'].textContent);
    assert.match(result.message,/Makale değişti|Kaydedilemedi/u);
    assert.deepEqual(session.read().highlights,[]);
    assert.equal(session.marked(),'');
    assert.equal(session.actions.bookmarkAt(6).ok,false);
    assert.deepEqual(session.read().bookmarks,[]);
  }
});

test('bookmarking pins the original word, deduplicates positions and enforces the existing limit',()=>{
  const body='One word. Next word.';
  const r=reader(body);
  assert.equal(r.actions.bookmarkAt(11).ok,true);
  assert.equal(r.actions.currentPosition(),10);
  assert.equal(r.actions.bookmarkAt(12).ok,true);
  assert.equal(r.read().bookmarks.length,1);
  assert.equal(r.read().bookmarks[0].position,10);
  assert.equal(r.read().position,10);
  assert.equal(r.actions.bookmarkAt(-1).ok,false);
  const full=reader('a '.repeat(101),{bookmarks:Array.from({length:100},(_,i)=>({position:i*2}))});
  assert.equal(full.actions.bookmarkAt(200).ok,false);
  assert.equal(full.actions.bookmarkAt(22).ok,true);
  assert.equal(full.read().bookmarks.length,100);
});
