'use strict';
// Run with Node 18+ from any working directory. Only the pure selector runs.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const studio = readFileSync(resolve(__dirname,'../../studio.js'),'utf8');
const block = studio.match(/\/\/ START READING DEPTHS\n([\s\S]+?)\/\/ END READING DEPTHS/);
assert(block, 'Missing readingDepths in studio.js');
const annotations = readFileSync(resolve(__dirname,'../../annotations.js'),'utf8');
const code = annotations + '\n' + block[1] + '\nreadingDepths';

function audit(body,rows) {
  let end=0, paragraph=-1;
  for (const row of rows) {
    assert(row.start>=end && row.text.length && row.end<=body.length);
    const gap=body.slice(end,row.start);
    assert.equal(gap.trim(),'');
    if (paragraph===-1 || /[\n\r\u2028\u2029]/u.test(gap)) paragraph++;
    assert.equal(row.paragraph,paragraph);
    assert.equal(body.slice(row.start,row.end),row.text);
    assert.equal(row.text.trim(),row.text);
    assert(Number.isInteger(row.tier) && row.tier>=0 && row.tier<=4);
    end=row.end;
  }
  assert.equal(body.slice(end).trim(),'');
  for (const [tier,pct] of [10,25,50,75,100].entries()) {
    assert.equal(rows.filter(r=>r.tier<=tier).length,Math.ceil(rows.length*pct/100));
  }
}

for (const [name,context] of [['Intl',{}],['fallback',{Intl:{}}]]) {
  const read = vm.runInNewContext(code,context);
  const cases = [
    ['en','  Dr. J. Martin wrote “One?”  No!\r\n\r\n🧭 Costs £3.25.\t See example.org/test. ',
     ['Dr. J. Martin wrote “One?”','No!','🧭 Costs £3.25.','See example.org/test.']],
    ['tr-TR','Prof. Dr. Ayşe İzmir’de.\n“İyi misin?” Evet! 3. gün geldi.\u2029Son satır',
     ['Prof. Dr. Ayşe İzmir’de.','“İyi misin?”','Evet!','3. gün geldi.','Son satır']],
    ['tr','  Işık\u0301  ',['Işık\u0301']],
    ['en','\n \r\n',[]],
    ['en','<b>Markup & symbols</b>\n📕', ['<b>Markup & symbols</b>', '📕']]
  ];
  for (const [lang,body,expected] of cases) {
    const rows = read(body,lang);
    assert.deepEqual(Array.from(rows,r=>r.text),expected);
    audit(body,rows);
  }

  for (const n of [1,2,3,7,11,20,47,100,121]) {
    const body = Array.from({length:n},(_,i)=>'This reading explores memory '+i+'.').join(' ');
    const rows = read(body,'en');
    assert.equal(rows.length,n);
    assert.deepEqual(rows, read(body,'en'));
    audit(body,rows);
    if (n>=20) {
      const keys=Array.from(rows.keys()).filter(i=>rows[i].tier===0);
      assert(keys[0]<10 && keys.at(-1)>=n-10);
      assert(keys.slice(1).every((i,j)=>i-keys[j]<20));
    }
  }

  const sample = 'Read more. Memory recall improves with spaced practice. Spaced practice supports memory recall. Continue.';
  assert.equal(read(sample,'en').find(row=>row.tier===0).text,'Memory recall improves with spaced practice.');
  for (const body of ['Hi. '.repeat(20000),'.'.repeat(79999)+'x','Dr. '.repeat(20000)]) {
    audit(body,read(body,'en'));
  }
  console.log('PASS '+name+' sentence ranges, Unicode, lexical selection, depth counts, coverage and 80k inputs');
}

// A tab with the old annotations module must still be able to read the full source.
const transitional = vm.runInNewContext(block[1] + '\nreadingDepths',{Annotations:{}});
const original = '  This is still available. Here too. \r\n  \n İkinci satır.  ';
audit(original,transitional(original,'tr'));
