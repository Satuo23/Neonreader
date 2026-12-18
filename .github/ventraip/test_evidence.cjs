'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
global.CollisionSources=require('../../collision-sources');
global.LibraryFind=require('../../find');
global.Annotations=require('../../annotations');
const Trails=require('../../trail-sources');
const {PassageEvidence}=Trails;
function catalog(bodies,lang='en'){
  const items=bodies.map((b,i)=>({language:lang,id:randomUUID(),title:'Article '+i,...(typeof b==='string'?{body:b}:b)}));
  global.language=lang;
  global.savedTexts=()=>items;
  global.deck=()=>[];
  const source=Trails.build(),row=[...source.rows.values()][0];
  const scan=(offset=0,start=row)=>PassageEvidence.scan({row:start,snippet:source.passage(start,offset),source,lang});
  return {source,row,scan};
}

test('The link points to complete passages far inside a second document, preserving exact UTF-16 spelling',()=>{
  const claim='Urban tree cover increased during the wet season.';
  const other='Urban tree cover decreased during the drought.';
  const middle='👩🏽‍🔬 I\u0307nformation about geology was collected. '.repeat(2500);
  const {scan,source}=catalog(['Intro.\n  '+claim,middle+other]);
  const [result]=scan();
  assert.equal(result.kind,'direction');
  assert.ok(result.right.offset>100000);
  assert.equal(result.left.offset,9);
  for(const p of [result.left,result.right]){
    assert.equal(p.quote,p.row.body.slice(p.offset,p.offset+p.quote.length));
    assert.ok(source.passage(p.row,p.offset).text.startsWith(p.quote));
  }
  assert.equal(result.right.quote,other);
  assert.deepEqual(result.words,["Urban tree cover"]);
  assert.match(result.insight,/increased/);
  assert.match(result.insight,/decreased/);
  assert.ok(result.words.every(w=>claim.includes(w)&&other.includes(w)));
  assert.ok(result.title&&result.limit);
});

test('Negation never flips the direction of a claim or upgrades a lack of evidence',()=>{
  const a='Longer breaks increased memory retention.';
  const b='Longer breaks did not increase memory retention.';
  const [hit]=catalog([a,b]).scan();
  assert.equal(hit.kind,'negation');
  assert.match(hit.insight,/did not/);
  assert.deepEqual(catalog([b,'Longer breaks did not reduce memory retention.']).scan(),[]);
  assert.deepEqual(catalog([a,'Longer breaks not only increased memory retention, they also improved alertness.']).scan(),[]);
});

test('A repeated phrase with different claims supports a qualified interpretation in either order',()=>{
  for(const [kind,a,b] of [
    ['scope','Coastal wetlands always slow erosion.','Coastal wetlands slow erosion only when waves are small.'],
    ['certainty','Winter rainfall might delay flowering.','Winter rainfall always delays flowering.'],
    ['quantity','Solar panels supplied 18% of output.','Solar panels supplied 25% of output.'],
    ['causation','Road traffic caused local noise pollution.','Road traffic correlated with local noise pollution.']
  ]){
    for(const pair of [[a,b],[b,a]]){
      const [link]=catalog(pair).scan();
      assert.equal(link?.kind,kind);
      assert.equal(link.left.quote,pair[0]);
      assert.equal(link.right.quote,pair[1]);
    }
  }
  assert.deepEqual(catalog(['Solar panels supplied 18% of output.','Solar panels supplied 18 percent of output.']).scan(),[]);
});

test('A distant passage within the same article can lead back to the opening, with no self-jumps',()=>{
  const left='Orchard yields increased after the irrigation upgrade.';
  const right='Orchard yields fell during the following winter.';
  const {scan,row}=catalog([left+' '+'Clouds crossed the valley. '.repeat(3200)+right]);
  const [first]=scan();
  assert.equal(first.right.offset,row.body.indexOf(right));
  assert.equal(first.right.row,row);
  const [reverse]=scan(first.right.offset);
  assert.equal(reverse.right.offset,0);
  assert.deepEqual(catalog([left+' '+right]).scan(),[]);
});

test('Turkish wording preserves original casing and keyboard variants in direct quotations',()=>{
  const a='Kent ormanları yaz aylarında büyüdü.';
  const b='Kent ormanları kuraklık döneminde küçüldü.';
  const [hit]=catalog([a,b],'tr').scan();
  assert.equal(hit.kind,'direction');
  assert.match(hit.insight,/büyüdü/);
  assert.match(hit.insight,/küçüldü/);
  assert.match(hit.title,/Yön/);
  const [negative]=catalog(['GÜNEŞ ENERJİSİ üretimi arttı.','Güneş enerjisi üretimi artmadı.'],'tr').scan();
  assert.equal(negative.kind,'negation');
  assert.match(negative.insight,/artmadı/);
});

test('No speculation from titles, address tokens, notes, other languages or unrelated observations',()=>{
  const a='Urban tree cover increased during summer.';
  const hidden='Urban tree cover decreased during winter.';
  const danger='https://private.test/path?secret=urban-tree-cover';
  const {source,scan}=catalog([
    {body:a+' '+danger, highlights:[{id:randomUUID(),start:0,end:8,note:hidden}]},
    {title:hidden,body:''},
    {title:hidden,body:'Demand fell sharply.'},
    {body:hidden,language:'tr'},
    'Tree cover? Urban unemployment fell in winter.',
    'Losses decreased during winter. '+danger,
    'Did urban tree cover decrease?'
  ]);
  assert.deepEqual(scan(),[]);
  for(const r of source.rows.values())if(r.kind!=='article')assert.deepEqual(scan(0,r),[]);
  assert.deepEqual(catalog(['The new study reported higher results this year.','The new study reported lower results this year.']).scan(),[]);
  assert.deepEqual(catalog(['The blue door opened and the temperature rose.','The blue door closed and the temperature fell.']).scan(),[]);
});

test('Duplicate imports, no longer available articles and repeated claims do not fill the shortlist',()=>{
  const a='Coastal rainfall increased during winter.';
  const b='Coastal rainfall decreased in summer.';
  const {scan,row,source}=catalog([a,b,b,b,b]);
  assert.equal(scan().length,1);
  source.rows.delete(row.key);
  assert.deepEqual(scan(),[]);
});

test('A search inside a sentence cannot turn a qualification into an independent assertion',()=>{
  const opening='It is misleading to suggest urban tree cover increased during the drought.';
  const {scan}=catalog([opening,'Urban tree cover decreased during the drought.']);
  assert.deepEqual(scan(opening.indexOf('urban')),[]);
  assert.deepEqual(catalog(['Coastal rainfall in May was mild.','Coastal rainfall always returns.']).scan(),[]);
  assert.deepEqual(catalog(['Coastal rainfall accounted for 20–30% of the total.','Coastal rainfall accounted for 28% of the total.']).scan(),[]);
});
