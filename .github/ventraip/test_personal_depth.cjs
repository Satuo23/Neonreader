'use strict';
// Run with node --test .github/ventraip/test_personal_depth.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
global.CollisionSources = require('../../collision-sources');
global.LibraryFind = require('../../find');
global.Annotations = require('../../annotations');
const TrailSources = require('../../trail-sources');
const I = TrailSources.InquirySources;
const article=(title,body,extra={})=>({id:randomUUID(),language:'en',title,body,...extra});
const card=(term,answer,extra={})=>({id:randomUUID(),language:'en',term,answer,...extra});
const stories=[
  {title:'Three friends',body:'The theatre and the oven.',terms:['memory distortion','attention','focus']},
  {title:'Street map',body:'Attention',terms:['crowding','feedback loop','incentives']}
];
function setup(articles,cards=[],lang='en'){
  global.language=lang;
  global.savedTexts=()=>articles;
  global.deck=()=>cards;
  return TrailSources.build();
}
function inspect(source,row,offset=0,lang='en',books=stories){
  return I.inspect({row,snippet:source.passage(row,offset),source,stories:books,lang});
}
const byKind=(source,kind)=>[...source.rows.values()].find(r=>r.insight?kind==='insight':r.kind===kind);

test('Each library type yields evidence from a real record and preserves the original',()=>{
  const quote='Attention can narrow.';
  const note='Check the venue capacity before comparing prices.';
  const a=article('Looking twice','Two things happened. '+quote+' But some observers noticed every change.',{
    highlights:[{id:randomUUID(),start:21,end:21+quote.length,note}],
    bookmarks:[{id:randomUUID(),position:21,label:'The experiment'}]
  });
  const cards=[card('Capacity','Venue capacity can fall in a smaller room. Compare prices per seat.'),
    card('Why limit supply?','To hold inventory.',{kind:'concept'}),
    card('Attention and memory','I looked right past the observer.',{kind:'concept',studyType:'insight'})];
  const articles=[a,article('Missing evidence','')];
  const before=JSON.stringify([articles,cards]);
  const source=setup(articles,cards);
  assert.equal(source.rows.size,8);
  for(const kind of ['word','article','note','highlight','bookmark','link','concept','insight']){
    const row=byKind(source,kind);
    const {focus,findings,related}=inspect(source,row);
    assert.ok(source.passage(row).text.includes(focus));
    assert.ok(findings.length && findings.length<=3);
    assert.equal(related.some(h=>h.row.ref.id===row.ref.id),false);
    for(const f of findings){
      assert.ok(f.detail && f.label);
      const record=f.target?.row||row;
      if(f.target)assert.equal(source.rows.get(record.key),record);
      if(f.quote)assert.ok(record.body.replace(/\s+/gu,' ').includes(f.quote),kind+' '+f.quote);
    }
    if(kind==='note'){
      assert.equal(findings[0].quote,quote);
      assert.equal(related[0].row.kind,'word');
      assert.ok(related[0].words.includes('Venue capacity'));
    }
    if(kind==='highlight')assert.equal(findings[0].quote,note);
    if(kind==='bookmark')assert.ok(findings[0].quote.includes('Two things happened.'));
    if(kind==='link')assert.equal(findings[0].action,'add');
    if(['word','concept','insight'].includes(kind))assert.equal(findings[0].quote,cards.find(c=>c.id===row.ref.id).answer);
  }
  assert.equal(JSON.stringify([articles,cards]),before);
});

test('A written contrast, causal marker, condition, quantity or hedge changes the reading',()=>{
  for(const [line,marker] of [
    ['One model fits. However the second sample behaves differently.','However'],
    ['The panel might be too narrow.','might'],
    ['The costs fell because inventory expired.','because'],
    ['The bridge opens only if the river drops.','only if'],
    ['The share reached 45% last quarter.','45%']]){
    const source=setup([article('Results',line)]);
    const x=inspect(source,byKind(source,'article'));
    assert.ok(x.findings.some(f=>f.detail.includes(marker)),line);
    if(marker==='However'){
      assert.equal(x.focus,'One model fits.');
      assert.equal(x.findings[0].quote,'However the second sample behaves differently.');
    }
    assert.equal(x.chapters.length,0);
  }
});

test('Trace an actual repeated phrase deep in an article and in a separate record',()=>{
  const start='A data audit found a feedback loop in admissions.';
  const ending='The feedback loop stopped once the rule changed.';
  const middle='Something else was observed. '.repeat(2400);
  const a=article('Audit',start+' '+middle+ending);
  const b=article('Independent account',middle+ending);
  const source=setup([a,b]);
  const row=source.rows.get('article:'+a.id+':');
  const {findings,related,chapters}=inspect(source,row);
  const repeat=findings.find(f=>f.offset>65000);
  assert.ok(repeat);
  assert.equal(repeat.quote,ending);
  assert.equal(source.passage(row,repeat.offset).text,ending);
  assert.equal(related[0].row.ref.id,b.id);
  assert.equal(related[0].quote,ending);
  assert.equal(chapters[0].id,1);
  assert.deepEqual(chapters[0].words,['feedback loop']);
  const matches=I.connections({story:stories[1],source,lang:'en'});
  assert.equal(matches.length,2);
  assert.equal(matches.find(h=>h.row.ref.id===b.id).quote,ending);
  assert.equal(inspect(source,row,a.body.indexOf(ending)).findings.find(f=>f.offset===0).quote.includes(start),true);
});

test('No broad fallback, weak coincidence, substring, duplicate, distant pair or stale jump',()=>{
  const source=setup([
    article('The door','Theatre seats and a door.'),
    article('Separated','Distinctive '+'different '.repeat(110)+'examples.'),
    article('Other','Inattention and unfamiliar words.'),
    article('Foreign','Attention matters.',{language:'tr'})]);
  assert.deepEqual(I.related({source,lang:'en',text:'Distinctive examples of memory.'}),[]);
  assert.deepEqual(I.recommend({stories,lang:'en',text:'Focus and theatre seats in the oven.'}),[]);
  assert.deepEqual(I.connections({source,lang:'en',story:stories[0]}),[]);
  const a=article('Door','Feedback loop.',{highlights:[{id:randomUUID(),start:0,end:13}]});
  const opts={source:setup([a]),lang:'en',text:'This feedback loop remains open.'};
  assert.equal(I.related(opts).length,1);
  assert.equal(I.related({...opts,exclude:new Set([a.id])}).length,0);
  assert.equal(I.connections({story:stories[1],...opts,exclude:new Set([a.id])}).length,0);
  assert.equal(I.related({...opts,source:setup([])}).length,0);
});

test('Offline annotations ignore URL tokens, empty addresses and unavailable private data',()=>{
  const url='https://example.test/?q=attention&private=confidential';
  const src=setup([article(url,'',{url}),article('Another','See '+url+' for more.',{url})]);
  const saved=global.fetch;
  global.fetch=()=>assert.fail('No network requests');
  try{
    for(const row of src.rows.values()){
      const output=inspect(src,row);
      assert.doesNotMatch(JSON.stringify(output),/example\.test|confidential|attention/);
      assert.equal(output.chapters.length,0);
      if(row.kind==='link'){
        assert.equal(output.focus,'');
        assert.equal(output.findings[0].action,'add');
      }
    }
    assert.deepEqual(I.recommend({stories,lang:'en',text:url}),[]);
    assert.deepEqual(I.related({source:src,lang:'en',text:url}),[]);
  }finally{global.fetch=saved}
});

test('Turkish markers, inflections, keyboard variants, long documents and original UTF-16 offsets',()=>{
  const series=[{terms:['kişilik','dikkat','geri bildirim']}];
  const last='IŞIK kişiliğini anlamaya çalıştı. Ancak dikkati dağıldı.';
  const a=article('Bir sonuç','I\u0307ki kişi otobüste 🦉 oturdu. '.repeat(2400)+last,{language:'tr'});
  const source=setup([a],[],'tr');
  const [result]=I.connections({story:series[0],source,lang:'tr'});
  assert.equal(result.offset,a.body.indexOf(last));
  assert.equal(result.quote,last);
  assert.deepEqual(result.words,['kişiliğini','dikkati']);
  const info=inspect(source,result.row,result.offset,'tr',series);
  assert.match(info.findings[0].label,/Ancak/);
  assert.equal(info.chapters[0].id,0);
  assert.ok(I.recommend({stories:series,text:'GERI BILDIRIMLERİ',lang:'tr'}).length);
});

test('Short, unbroken or empty-context snippets never open arbitrary chapters',()=>{
  for(const value of ['Q','🎯','x'.repeat(80000),'Boron','A relic of a red giant.']){
    const source=setup([article('Entry',value)]);
    const x=inspect(source,byKind(source,'article'));
    assert.equal(x.chapters.length,0);
    assert.ok(x.findings.length);
    const search=x.findings.find(f=>f.action==='search');
    assert.ok(search?.query && value.includes(search.query));
    assert.ok(search.query.length<=52);
    assert.doesNotMatch(search.label,/missing|compare|restore/iu);
    assert.ok(x.findings.every(f=>!f.quote||value.includes(f.quote)));
  }
});

test('Short fragments suggest an editable exact phrase, never a fill-in-the-blank task',()=>{
  const source=setup([article('Quartz','The azimuth reads ZQ421. Quartz refracts light.')]);
  const x=inspect(source,byKind(source,'article'));
  assert.equal(x.findings[0].action,'search');
  assert.ok(x.focus.includes(x.findings[0].query));
  assert.equal(x.chapters.length,0);
  const tr=setup([article('İz','Çakıl taşları sahilde.',{language:'tr'})],[],'tr');
  const y=inspect(tr,byKind(tr,'article'),0,'tr');
  assert.equal(y.findings[0].action,'search');
  assert.match(y.findings[0].label,/ara/);
});

test('Topic evidence is explicit, grouped and prioritised over loose associations',()=>{
  const series=[
    {topic:'Personality',terms:['attention','Jung']},
    {topic:'Attention',terms:['attention','change blindness']},
    {topic:'Attention',terms:['attention','selective attention']}
  ];
  assert.deepEqual(I.recommend({stories:series,text:'Attention shifts.',lang:'en'}).map(x=>x.id),[1]);
  assert.equal(I.recommend({stories:series,text:'Carl Jung and modern psychotherapy',lang:'en'})[0].id,0);
  assert.equal(I.recommend({stories:series,text:'Studying selective attention.',lang:'en'})[0].id,2);
});

test('Selections and bookmarks beginning inside a URL, including auto labels, cannot recover a token',()=>{
  const secret='venue-capacity-confidential';
  const url='https://example.test/comments?key='+secret+'#attention';
  const body='An opening sentence. '+url+' Closing sentence.';
  const offset=body.indexOf(secret),end=offset+secret.length;
  const a=article('My article '+url,body,{
    highlights:[{id:randomUUID(),start:offset,end,note:'My note '+url},
      {id:randomUUID(),start:offset,end:body.length}],
    bookmarks:[{id:randomUUID(),position:offset,label:Annotations.bookmarkLabel(body,offset)}]
  });
  const privateLink=article('example.test/offer?key='+secret,'');
  const source=setup([a,privateLink]);
  const rows=[...source.rows.values()];
  assert.equal(rows.length,6);
  assert.doesNotMatch(JSON.stringify(rows),/confidential|venue-capacity|#attention|example\.test/);
  assert.equal(byKind(source,'article').body.indexOf('Closing'),body.indexOf('Closing'));
  assert.equal(byKind(source,'bookmark').body.trim(),'Closing sentence.');
  assert.ok(byKind(source,'highlight').redacted);
  assert.equal(I.related({text:'venue capacity',source,lang:'en'}).length,0);
  assert.equal(source.search(secret).length,0);
  assert.equal(I.connections({source,story:stories[0],lang:'en'}).length,0);
  for(const row of rows){
    assert.doesNotMatch(JSON.stringify(inspect(source,row)),/confidential|venue-capacity|#attention|example\.test/);
  }
  assert.equal(a.body,body);
});

test('Family expectations do not lead to an unrelated mystery about visual expectations',()=>{
  const books=[{terms:['expectation','visual attention']},{terms:['family expectations','childhood']}];
  assert.deepEqual(I.recommend({stories:books,lang:'en',text:'What are my family expectations?'}).map(c=>c.id),[1]);
  assert.deepEqual(I.recommend({stories:books,lang:'en',text:'Expectations alone.'}),[]);
  assert.deepEqual(I.recommend({stories:[{terms:['beklenti','görsel dikkat']}],lang:'tr',text:'Ailemin beklentileri.'}),[]);
});

test('Conceptual discovery connects distinct vocabulary across imported articles with exact evidence',()=>{
  const a=article('School','Teaching to the test changes how teachers allocate class time.');
  const end='Metric gaming occurs when rewards depend on an indicator rather than the result.';
  const b=article('Business','Unrelated background. '.repeat(1500)+end);
  const c=article('Decorations','A target on a wall is painted blue.');
  const source=setup([a,b,c]);
  const row=source.rows.get('article:'+a.id+':');
  const [lens]=I.discoveries({row,snippet:source.passage(row),source,lang:'en'});
  assert.equal(lens.id,'proxy');
  assert.deepEqual(lens.words,['Teaching to the test']);
  assert.equal(lens.peers.length,1);
  assert.equal(lens.peers[0].row.ref.id,b.id);
  assert.ok(lens.peers[0].novel);
  assert.ok(lens.peers[0].quote.includes(end));
  assert.equal(source.passage(lens.peers[0].row,lens.peers[0].offset).text,lens.peers[0].quote);
  assert.match(lens.caution,/not evidence/);
});

test('Conceptual analysis works in Turkish and ignores private links and generic unrelated text',()=>{
  const a=article('Dikkat','Seçici dikkat bir sinyali öne çıkarır.',{language:'tr'});
  const b=article('Algı','Değişim körlüğü bazı değişimlerin fark edilmemesidir.',{language:'tr'});
  const c=article('Bağlantı','',{language:'tr'});
  const src=setup([a,b,c],[],'tr');
  const row=src.rows.get('article:'+a.id+':');
  const [lens]=I.discoveries({row,snippet:src.passage(row),source:src,lang:'tr'});
  assert.equal(lens.id,'attention');
  assert.equal(lens.peers[0].row.ref.id,b.id);
  assert.ok(lens.peers[0].novel);
  const link=byKind(src,'link');
  assert.deepEqual(I.discoveries({row:link,snippet:src.passage(link),source:src,lang:'tr'}),[]);
  const generic=setup([article('A door','The blue door opens slowly.')]);
  const gr=byKind(generic,'article');
  assert.deepEqual(I.discoveries({row:gr,snippet:generic.passage(gr),source:generic,lang:'en'}),[]);
});

test('A long article exposes a later conceptual passage without pretending its introduction is the argument',()=>{
  const a=article('A report','Background material. '.repeat(3000)+'A tipping point can change the system.');
  const src=setup([a]);
  const row=byKind(src,'article'), snippet=src.passage(row);
  assert.deepEqual(I.discoveries({row,snippet,source:src,lang:'en'}),[]);
  const [result]=I.deeper({row,snippet,source:src,lang:'en'});
  assert.equal(result.id,'threshold');
  assert.ok(result.offset>60000);
  assert.ok(result.quote.includes('A tipping point'));
  assert.equal(src.passage(row,result.offset).text,result.quote);
});

test('The proposed cause is identified on either side of a connector and idioms stay literal',()=>{
  for(const [text,cause,effect] of [
    ['Orders fell because the harbour froze.', 'the harbour froze','Orders fell'],
    ['The power failed. Therefore, the lift stopped.', 'The power failed','the lift stopped'],
    ['İskele kapandı çünkü dalgalar yükseldi.', 'dalgalar yükseldi','İskele kapandı']
  ]){
    const language=text.includes('çünkü')?'tr':'en';
    const source=setup([article('Record',text,{language})],[],language);
    const {detail}=inspect(source,byKind(source,'article'),0,language).findings[0];
    assert.ok(detail.includes(cause)&&detail.indexOf(cause)<detail.indexOf(effect),detail);
  }
  for(const text of ['After all, the tide turned.','I wondered if the train had left.','He was anything but quiet.','It opens every morning.','Did the cost fall because demand fell?']){
    const source=setup([article('Record',text)]);
    assert.equal(inspect(source,byKind(source,'article')).findings[0].action,'search',text);
  }
});
