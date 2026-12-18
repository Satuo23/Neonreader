'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const file=name=>readFileSync(resolve(__dirname,'../..',name),'utf8');
const build=(withData=true)=>vm.runInNewContext((withData?file('trail-stories.js'):'')+'\n'+file('trail-data.js')+'\nTrailData');
const data=build();
test('Both editions have the same complete 8 / 6 / 6 structure and no answer keys',()=>{
 const sequence=['identity','attention','systems'],counts=[8,6,6];
 for(const lang of ['en','tr']){
   assert.equal(data[lang].length,20);
   let i=0;
   sequence.forEach((series,k)=>{
     for(let part=1;part<=counts[k];part++,i++){
       const s=data[lang][i];
       assert.equal(s.series,series);
       assert.equal(s.part,part);
       assert.equal(s.total,counts[k]);
       assert.equal(s.correct,undefined);
       assert.equal(s.hook,undefined);
       assert.ok(s.title&&s.seriesTitle&&s.topic&&s.teaser&&s.next&&s.exercise.length>50);
       assert.ok(s.terms.length>=4);
       assert.ok(s.body.split(/\n\n/).length>=3);
       assert.ok(s.body.split(/\s+/).length>=(lang==='en'?125:80),s.title);
       assert.equal(s.choices.length,2);
       assert.notEqual(s.choices[0].label,s.choices[1].label);
       assert.notEqual(s.choices[0].result,s.choices[1].result);
       for(const choice of s.choices){
         assert.ok(choice.label.trim());
         assert.ok(choice.result.split(/\s+/).length>=(lang==='en'?45:26),s.title);
         if(part<counts[k])assert.ok(choice.echo?.trim(),s.title);
       }
       if(part<counts[k])assert.notEqual(s.choices[0].echo,s.choices[1].echo);
     }
   });
   assert.equal(new Set(data[lang].map(s=>s.exercise)).size,20);
   assert.equal(new Set(data[lang].flatMap(s=>s.choices.map(c=>c.result))).size,40);
 }
});
test('No missing source, non-HTTPS source or mistranslated book/choice index',()=>{
 for(const [i,s] of data.en.entries()){
   assert.ok(s.sources.length);
   assert.equal(s.series,data.tr[i].series);
   assert.notEqual(s.body,data.tr[i].body);
   for(const ref of s.sources){
     assert.equal(new URL(ref.url).protocol,'https:');
     assert.ok(ref.title.trim());
     assert.ok(file('.github/ventraip/STORIES.md').includes(ref.url));
   }
 }
});
test('The retired catalogue and the prompt rotation never return on a mixed install',()=>{
 assert.equal(build(false).en.length,0);
 assert.equal(build(false).tr.length,0);
 for(const name of ['trail.js','trail-stories.js','trail-data.js','invisible.js']){
   assert.doesNotMatch(file(name),/excerpt\.text\.length%2|query\.length%other\.length|rh-guess|What did the universe|Why did the universe keep calling|Which answer would change your mind|What would have to be true\?/);
 }
});
