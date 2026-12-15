'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {localVoices,sections} = require('../immersion.js');

test('only explicitly local voices for the requested language can read passages',()=>{
  const en = {lang:'en-GB',localService:true}, tr = {lang:'TR_tr',localService:true};
  const synth = {getVoices:()=>[en,tr,{lang:'en'}, {lang:'en-GB',localService:false,default:true},
    {lang:'tr',localService:'true'},{lang:'eng',localService:true},{localService:true}]};
  assert.deepEqual(localVoices(synth,'en'),[en]);
  assert.deepEqual(localVoices(synth,'tr'),[tr]);
  assert.deepEqual(localVoices(null,'tr'),[]);
  assert.deepEqual(localVoices({getVoices(){ throw Error('denied'); }},'en'),[]);
});

test('section stepping respects line breaks, Turkish punctuation and sentence boundaries',()=>{
  const body = ' “Geldin mi?” İzmir’deyim.\r\n\n First line!  Next.\n  ';
  assert.deepEqual(sections(body),[['“Geldin mi?” ','İzmir’deyim.'],['First line!  ','Next.']]);
});

test('large pasted paragraphs are bounded and keep all words in order',()=>{
  const line = ('Şu anda ıkınmadan gülüyor. '.repeat(2800)+'🙂'.repeat(230)).trim();
  const pages = sections(line);
  assert.ok(pages.length > 100);
  assert.ok(pages.every(parts=>Array.from(parts.join('')).length < 700));
  assert.ok(pages.flat().every(part=>Array.from(part.trim()).length <= 150 &&
    !/[\ud800-\udfff]/u.test(part)));
  assert.equal(pages.flat().join(''),line);
});
