'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {checkedPlan} = require('../onboarding.js');
const {recommend} = require('../learning-metrics.js');

test('plans accept only local curriculum topics, a daily goal and a starting level', () => {
  const subjects = ['History','Law','Math','Arts'];
  const plan = {goal:1, level:3, topics:['Law','History','History','Arts','<tag>','Math'], note:'private'};
  assert.deepEqual(checkedPlan(plan,subjects), {goal:1,level:3,topics:subjects.slice(0,3)});
  assert.deepEqual(checkedPlan(plan,['Tarih']), {goal:1,level:3,topics:[]});
  for (const item of [null,'later',{...plan,level:6},{...plan,goal:2.5},{...plan,goal:'1'},
    {...plan,topics:undefined},{...plan,topics:'Math'}]) assert.equal(checkedPlan(item,subjects),null);
});

test('topics break ties without overriding level, unread status, skill practice or rotation', () => {
  const bank = [['One','A'],['Two','B'],['Three','C'],['Four','D']];
  const run = (title,miss=false)=>({title,wpm:200,score:miss?1:2,skills:[{skill:'I',correct:!miss}]});
  const pick = (history,...topics) => recommend(history,2,bank,[2,2,2,3],['DD','DI','IM','IV'],topics);
  assert.equal(pick([],'Four'),0);
  assert.equal(pick([],'Three'),2);
  assert.equal(pick([run('C')],'Three'),0);
  assert.equal(pick([run('D',true)],'One'),1);
  assert.equal(pick([run('D',true)],'Three'),2);
  assert.equal(pick([run('B'),run('A'),run('C')],'Three'),1);
});
