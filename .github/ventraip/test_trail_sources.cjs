'use strict';
// node --test .github/ventraip/test_trail_sources.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
global.CollisionSources = require('../../collision-sources');
global.LibraryFind = require('../../find');
const TrailSources = require('../../trail-sources');
const article = (title,body,extra={})=>({id:randomUUID(),language:'en',title,body,...extra});
function snapshot(articles=[],cards=[],lang='en') {
  global.language=lang;
  global.savedTexts=()=>articles;
  global.deck=()=>cards;
  return TrailSources.build();
}

test('the language-scoped snapshot includes independent notes, quotes, bookmarks, saved links and deck items',()=>{
  const a = article('Inside a theatre','Stage doors open. Rehearsal starts at noon.',{
    updated:200,
    highlights:[{id:randomUUID(),start:0,end:11,note:'Check whether the route is accessible.'}],
    bookmarks:[{id:randomUUID(),position:18,label:'Call time',updated:750}]
  });
  const link = article('Weekend event','',{url:'https://example.test/?secret=1'});
  const other = article('Başka dil','Bambaşka bir metin.',{language:'tr'});
  const idea = {id:randomUUID(),kind:'concept',term:'Why theatre?',answer:'Community.',language:'en'};
  const cards = [
    idea, {...idea,id:randomUUID(),term:'Timing',studyType:'insight'},
    {id:randomUUID(),term:'Understudy',answer:'A substitute.'},
    {id:randomUUID(),language:'tr',term:'Sahne',answer:'Oyun alanı.'}
  ];
  const articles = [a,link,other], before=JSON.stringify({articles,cards});
  const {rows,search}=snapshot(articles,cards);
  assert.equal(rows.size,8);
  assert.equal(search()[0].row.kind,'bookmark');
  assert.equal(search('call time','bookmark')[0].row.body,'Rehearsal starts at noon.');
  assert.equal(search('accessible','note')[0].row.body,a.highlights[0].note);
  assert.equal(search('stage','highlight')[0].row.body,'Stage doors');
  assert.equal(search('accessible','article').length,0);
  assert.equal(search('weekend','link')[0].row.body,'Weekend event');
  assert.equal(search('','concept').length,2);
  assert.equal(search('','insight')[0].row.name,'Timing');
  assert.equal(search('substitute','word')[0].row.name,'Understudy');
  assert.equal(search('Başka').length,0);
  assert.equal(search('Sahne').length,0);
  for (const row of rows.values()) assert.equal(rows.get(CollisionSources.key(row.ref)),row);
  assert.equal(JSON.stringify({articles,cards}),before);
  assert.equal(snapshot([link],[]).rows.size,1);
  assert.equal(snapshot(articles,cards,'tr').search('baska','article').length,1);
});

test('only local records are read. No address, query string, draft or account-only item enters search or suggestions',()=>{
  const url='https://example.test/offer?access=confidential';
  const sources=[
    article('Theatre '+url,'',{url}),
    article(url,'',{url}),
    article('www.example.test/?access=confidential','',{url}),
    article('example.test/offer?access=confidential','',{url}),
    article('Public words','Never forward '+url+' to anyone.',{url})
  ];
  const prior=global.fetch;
  try {
    global.fetch=()=>assert.fail('No network calls allowed');
    const data=snapshot(sources);
    assert.equal(data.rows.size,sources.length);
    assert.doesNotMatch(JSON.stringify([...data.rows]),/confidential|example\.test/);
    assert.equal(data.search('confidential').length,0);
    assert.equal(data.match('confidential').length,0);
    assert.equal(data.search('theatre')[0].row.body,'Theatre');
    assert.deepEqual(data.match('theatre').map(r=>r.words),[['theatre']]);
    const row=data.search('public')[0].row;
    assert.equal(data.passage(row).text,'Never forward to anyone.');
    assert.equal(row.body.indexOf('anyone'),sources[4].body.indexOf('anyone'));
  } finally {global.fetch=prior;}
});

test('search and suggestions reach the end of long text with decomposed letters and Turkish case',()=>{
  const body='I\u0307ki kişi otobüste kırmızı bir çizgi çizdi. '.repeat(1700)+
    'Son cümlede IŞIK ve gölge yer alır.';
  const item=article('Kalabalık',body,{language:'tr'});
  const data=snapshot([item],[],'tr');
  assert.ok(body.length>70000 && body.length<=80000);
  for (const query of ['ISIK ve golge','ışık','kalabalik gölge']) {
    const [{row,offset}]=data.search(query);
    assert.equal(offset,body.indexOf('Son cümlede'));
    assert.match(data.passage(row,offset).text,/IŞIK ve gölge/);
  }
  const [related]=data.match('Işık ve gölge arasında');
  assert.equal(related.offset,body.indexOf('Son cümlede'));
  assert.deepEqual(related.words,['ışık','gölge']);
  assert.deepEqual(TrailSources.overlap('IŞIK, DİKKAT','ışık dikkat','tr'),['ışık','dikkat']);
  assert.deepEqual(TrailSources.overlap('Sadece neden gibi','Neden sadece gibi','tr'),[]);
});

test('every passage advances strictly and covers all original content, even across emoji and unbroken text',()=>{
  const inputs=[
    '  A quiet question. '.repeat(60)+'\n\nThe answer.',
    'x'.repeat(639)+'😀'+'🎭'.repeat(39679),
    'A single sentence across many pages '.repeat(2200),
    'Wait. '+' '.repeat(6000)+'Until the next line.',
    'z'.repeat(80000)
  ];
  for (const body of inputs) {
    const data=snapshot([article('Read me',body)]);
    const [{row}]=data.search();
    const parts=[];
    let offset=0;
    while (offset!==null) {
      const p=data.passage(row,offset);
      assert.ok(p.text.length>0 && p.text.length<=640);
      assert.doesNotMatch(p.text,/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/);
      assert.ok(p.start>=offset && (p.next===null || p.next>p.start));
      parts.push(p.text);
      offset=p.next;
    }
    assert.equal(parts.join('').replace(/\s+/g,''),body.replace(/\s+/g,''));
  }
});

test('ranked matches explain only visible whole words, suppress duplicates and respect excluded paths',()=>{
  const item=article('Abundance','A wider definition of growth. '.repeat(120)+'Scarcity and attention.',{
    highlights:[{id:randomUUID(),start:0,end:7,note:'Attention'}]
  });
  const other=article('Scarcity','Scarcity affects attention.');
  const data=snapshot([item,other,article('Unrelated','Inattention and abundance.')]);
  const [first,second]=data.match('What does scarcity have to do with attention?');
  assert.equal(first.row.ref.id,other.id);
  assert.equal(second.row.ref.id,item.id);
  assert.ok(second.offset>1500);
  for (const hit of [first,second]) {
    const visible=(hit.row.name+' '+data.passage(hit.row,hit.offset).text).toLowerCase();
    assert.deepEqual(hit.words,['scarcity','attention']);
    for (const word of hit.words) assert.ok(visible.includes(word));
  }
  assert.equal(data.match('attention').length,2);
  assert.equal(data.match('attention',new Set([first.row.key,item.id])).length,0);
  assert.equal(data.match('this is the same idea').length,0);
  assert.equal(data.match('attentive').length,0);
  assert.deepEqual(TrailSources.overlap('Attention to theatre','attention and rehearsal','en'),['attention']);
  const many = snapshot(Array.from({length:30},(_,i)=>article('Item '+i,'Attention.',{updated:i})));
  assert.equal(many.match('Attention').length,6);
  assert.equal(many.match('Attention')[0].row.at,29);
});
