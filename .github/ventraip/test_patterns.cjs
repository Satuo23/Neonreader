'use strict';
// Run with node --test .github/ventraip/test_patterns.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {randomUUID}=require('node:crypto');
const vm=require('node:vm');
global.CollisionSources=require('../../collision-sources');
global.LibraryFind=require('../../find');
global.Annotations=require('../../annotations');
const TrailSources=require('../../trail-sources');
const I=TrailSources.InquirySources;
const pairs=vm.runInNewContext(readFileSync(resolve(__dirname,'../../trail-stories.js'),'utf8')+'\n;PatternPairs');
const text=(body,language='en',extra={})=>({id:randomUUID(),title:'Local reading',body,language,...extra});
function setup(items,lang='en',cards=[]){
  global.language=lang;
  global.savedTexts=()=>items;
  global.deck=()=>cards;
  return TrailSources.build();
}
const rowFor=(source,item)=>source.rows.get(CollisionSources.key({kind:'article',id:item.id}));

// Independent examples exercise the public API without depending on the
// exact order in which terms are stored in the editorial dictionary.
const examples={
  feedback:['virtuous cycle','kısır döngü'],
  proxy:['teaching to the test','performans göstergesi'],
  selection:['sampling bias','örneklem yanlılığı'],
  attention:['selective attention','seçici dikkat'],
  tradeoff:['opportunity cost','fırsat maliyeti'],
  prior:['confirmation bias','doğrulama yanlılığı'],
  adaptation:['hedonic adaptation','hedonik adaptasyon'],
  agency:['agency problem','bilgi asimetrisi'],
  threshold:['tipping point','kritik kütle'],
  confounding:['reverse causality','ters nedensellik'],
  sunk:['sunk costs','batık maliyet'],
  social:['social proof','sosyal kanıt'],
  bottleneck:['rate-limiting step','kapasite darboğazı'],
  loss:['loss aversion','kayıptan kaçınma'],
  defaults:['default option','varsayılan seçenek'],
  retrieval:['active recall','aktif hatırlama'],
  anchoring:['anchoring bias','çapalama etkisi'],
  commonpool:['common-pool resource','ortak mera'],
  lag:['bullwhip effect','kamçı etkisi'],
  framing:['framing effect','çerçeveleme etkisi']
};

test('All twenty bilingual scene pairs have a unique reveal and a matching explanation with a limit',()=>{
  const ids=Object.keys(examples).sort();
  assert.deepEqual(Object.keys(pairs).sort(),ids);
  assert.ok(Object.hasOwn(pairs,'proxy')); // Default opening pair.
  const seen=new Set();
  for(const lang of ['en','tr']){
    const patterns=I.patterns(lang);
    assert.deepEqual(patterns.map(p=>p.id).sort(),ids);
    for(const p of patterns){
      assert.ok(p.title.trim() && p.detail.trim() && p.caution.trim(),p.id);
      assert.notEqual(p.detail,p.caution);
      const trio=pairs[p.id][lang];
      assert.equal(trio.length,3,p.id);
      for(const line of trio){
        assert.equal(typeof line,'string');
        assert.ok(line.trim() && !seen.has(line),p.id+' / '+lang);
        seen.add(line);
      }
      assert.notEqual(trio[2],p.detail);
    }
  }
  assert.equal(seen.size,120);
  assert.deepEqual(I.patterns('en').map(p=>p.id),I.patterns('tr').map(p=>p.id));
});

test('Find in my articles and the passage reader recognise every pattern in both languages',()=>{
  for(const [column,lang] of ['en','tr'].entries()){
    for(const [id,words] of Object.entries(examples)){
      const term=words[column];
      const item=text('“'+term+'”.',lang);
      const source=setup([item],lang);
      const hits=I.examples({source,lang,id});
      assert.equal(hits.length,1,id+' / '+lang);
      const [hit]=hits;
      assert.equal(hit.row,rowFor(source,item));
      assert.ok(hit.words.includes(term),term);
      const snippet=source.passage(hit.row,hit.offset);
      assert.equal(hit.quote,snippet.text);
      const found=I.discoveries({row:hit.row,snippet,source,lang}).find(x=>x.id===id);
      assert.ok(found,term);
      assert.equal(found.title,I.patterns(lang).find(p=>p.id===id).title);
      assert.deepEqual(found.peers,[]);
    }
  }
});

test('Decomposed Turkish, emoji and line breaks preserve the original deep source offsets',()=>{
  const intro='I\u0307zmir 🦉. '.repeat(5000);
  const line='AKTİF HATIRLAMA ile başladık.';
  const another='Kamçı etkisi talebi değiştirdi.';
  const item=text(intro+line+'\n'+intro+another,'tr');
  const source=setup([item],'tr'), row=rowFor(source,item);
  const snippet=source.passage(row);
  const later=I.deeper({row,snippet,source,lang:'tr'});
  assert.deepEqual(later.map(x=>x.id),['retrieval','lag']);
  for(const [index,phrase] of [line,another].entries()){
    const jump=later[index];
    assert.equal(jump.offset,item.body.indexOf(phrase));
    assert.ok(jump.quote.startsWith(phrase));
    assert.equal(source.passage(row,jump.offset).text,jump.quote);
    const [hit]=I.examples({id:jump.id,source,lang:'tr'});
    assert.equal(hit.offset,jump.offset);
    assert.equal(hit.quote,jump.quote);
    assert.ok(hit.words.every(w=>hit.quote.includes(w)));
  }
  assert.deepEqual(I.deeper({row,snippet,source,lang:'tr'}),later);
});

test('Examples stay in article bodies and skip private notes, titles, links, cards, URLs, other languages and near misses',()=>{
  const marker='active recall';
  const items=[
    text('A plain line.', 'en',{title:marker,highlights:[{id:randomUUID(),start:0,end:5,note:marker}]}),
    text('','en',{title:marker,url:'https://example.test//active-recall'}),
    text('Read https://example.test/active-recall?token=hidden elsewhere.'),
    text('Inactive recall and active recalled examples.'),
    text('Active use of a map can help with recall.'),
    text(marker,'tr')
  ];
  const cards=[{id:randomUUID(),term:marker,answer:marker,language:'en',kind:'concept'}];
  const source=setup(items,'en',cards);
  for(const id of ['retrieval','unavailable','__proto__','constructor']){
    assert.deepEqual(I.examples({id,source,lang:'en'}),[]);
  }
});

test('Different expressions lead to real, distinct articles. Exclusions and catalog refresh remove stale hits',()=>{
  const first=text('We use active recall during rehearsals.');
  const copy=text(first.body);
  const peer=text('Every Friday we run a closed-book practice session.');
  const items=[first,copy,peer];
  const before=JSON.stringify(items);
  const source=setup(items),row=rowFor(source,first);
  assert.equal(I.examples({source,lang:"en",id:"retrieval"}).length,2);
  const [result]=I.discoveries({row,snippet:source.passage(row),source,lang:'en'});
  assert.equal(result.id,'retrieval');
  assert.deepEqual(result.peers.map(p=>p.row.ref.id),[peer.id]);
  assert.equal(result.peers[0].novel,true);
  assert.equal(result.peers[0].quote,peer.body);
  const hits=I.examples({source,lang:'en',id:'retrieval',exclude:new Set([first.id,rowFor(source,copy).key])});
  assert.deepEqual(hits.map(p=>p.row.ref.id),[peer.id]);
  assert.equal(JSON.stringify(items),before);
  const fresh=setup([{...first,body:'The lesson was cancelled.'}]);
  assert.deepEqual(I.examples({source:fresh,lang:'en',id:'retrieval'}),[]);
});
