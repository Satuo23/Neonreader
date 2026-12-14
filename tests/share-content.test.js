'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {prepare,duplicate} = require('../share-content.js');

test('link-only shares work in both the Android text field and the URL field', () => {
  const expected = {title:'example.org',body:'',url:'https://example.org/'};
  assert.deepEqual(prepare({text:'  HTTPS://EXAMPLE.ORG  '}),expected);
  assert.deepEqual(prepare({url:'https://example.org',title:'https://example.org/'}),expected);
  assert.deepEqual(prepare({title:'News',text:'News\nhttps://example.org'}),{...expected,title:'News'});
  assert.deepEqual(prepare({title:'News',url:expected.url,text:expected.url}),{...expected,title:'News'});
});

test('a URL in the subject supplies the source for a selected excerpt or bookmark', () => {
  const url = 'https://haber.example/istanbul?query=oku!';
  assert.deepEqual(prepare({title:url}),{title:'haber.example',body:'',url});
  const body = 'Önemli bir fikir.\nİkinci paragraf.';
  assert.deepEqual(prepare({title:url,text:body}),{title:'Önemli bir fikir.',body,url});
  assert.deepEqual(prepare({title:url,text:url}),{title:'haber.example',body:'',url});
  assert.deepEqual(prepare({title:'https://user:password@example.org/'}),{title:'',body:'',url:'',warning:true});
});

test('raw shared addresses preserve trailing path and query punctuation', () => {
  for (const url of ['https://example.org/hello!', 'https://example.org/?a=b,;!', 'https://example.org/?']) {
    assert.deepEqual(prepare({text:'  '+url+'  '}),{title:'example.org',body:'',url});
  }
});

test('handles Turkish excerpts, quotations and balanced URL punctuation', () => {
  const url = 'https://tr.example.org/kitap_(eser)?a=1&b=2#metin';
  const body = 'İlk satır burada.\n\nİkinci satır.';
  for (const text of [body+'\n('+url+').','“'+url+'”\n'+body,body+'\n<'+url+'>']) {
    assert.deepEqual(prepare({title:'Türkçe',text}),{title:'Türkçe',url,body});
  }
  const sentence = 'Bakınız https://example.org ve diğer kaynaklar.';
  assert.equal(prepare({text:sentence}).body,sentence);
  assert.equal(prepare({text:body+'\nhttps://example.org/ışık.'}).url,new URL('https://example.org/ışık').href);
});

test('a supplied URL wins over links in the selected passage', () => {
  const body = 'A related reading\nhttps://friend.example/1';
  const url = 'https://article.example/2';
  assert.deepEqual(prepare({url,text:body}),{title:'A related reading',body,url});
  assert.deepEqual(prepare({url,text:body+'\n'+url}),{title:'A related reading',body,url});
});

test('shared text stays editable at its original length, even beyond the storage limit', () => {
  const body = 's'.repeat(119)+'🌍'+'a'.repeat(81000);
  assert.deepEqual(prepare({text:body}),{title:'s'.repeat(119),body,url:''});
  assert.deepEqual(prepare({text:'Şiir\r\nGüneş'}),{title:'Şiir',body:'Şiir\nGüneş',url:''});
  assert.deepEqual(prepare(null),{title:'',body:'',url:''});
});

test('invalid or oversized links cannot become clickable and valid excerpts survive', () => {
  const body = '<script>Plain text.</script>';
  for (const url of ['javascript:alert(1)','data:text/html,123','https://user:pass@example.org',
    'file:///abc','//other.example','https://example.org/\nfoo','https://example.org/'+'x'.repeat(2048)]) {
    assert.deepEqual(prepare({url,text:body}),{title:body,body,url:'',warning:true});
  }
  const text = 'A related reading\nhttps://user:pass@example.org';
  assert.deepEqual(prepare({text}),{title:'A related reading',body:text,url:'',warning:true});
});

test('duplicates use canonical URL or full text, not titles or short prefixes', () => {
  const link = {title:'News',url:'https://EXAMPLE.org:443',body:''};
  const excerpt = {title:'News',body:'İzmir\r\nGüzel'};
  const items = [link,excerpt];
  assert.equal(duplicate(items,prepare({text:'https://example.org/'})),link);
  assert.equal(duplicate(items,prepare({text:'I\u0307zmir\nGüzel'})),excerpt);
  assert.equal(duplicate(items,{url:'https://example.org/?id=2',title:'News'}),undefined);
  assert.equal(duplicate(items,{title:'News',body:'İzmir'}),undefined);
  assert.equal(duplicate(items,{url:'javascript:alert(1)',body:''}),undefined);
});
