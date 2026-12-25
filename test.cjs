'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {parse,train,classify,gini,audit}=require('./engine.js');
const rows=parse('0,2,A\n1,2,A\n9,2,B\n10,2,B');
test('pure and mixed impurity',()=>{assert.equal(gini(2,4),.5);assert.equal(gini(4,4),0);});
test('learns the exact best split',()=>{
  const tree=train(rows);
  assert.equal(tree.limit,5);
  assert.equal(tree.gain,.5);
  assert.equal(classify(tree,[5,2]).label,'A');
  assert.equal(classify(tree,[5.1,2]).label,'B');
});
test('minimum size and depth stop recursion',()=>{
  assert.equal(train(rows,3,3).left,undefined);
  assert.equal(train(rows,0,1).left,undefined);
});
test('conflicting identical readings stay together',()=>{
  const tree=train(parse('0,1,B\n0,1,A\n0,1,B'),3,1);
  assert.equal(tree.label,'B'); assert.equal(tree.left,undefined);
});
test('held out data is excluded',()=>{
  assert.equal(audit(rows,3,1).accuracy,1);
  assert.equal(audit(rows,3,2).accuracy,0);
});
test('learns second feature and keeps original ordering',()=>{
  const other=rows.map(r=>({...r,values:r.values.slice().reverse()})).reverse();
  assert.equal(train(other).axis,1);
  assert.equal(other[0].label,'B');
});
test('rejects invalid data',()=>{
  for(const t of ['','1,2,A','0,xx,B','10,1,C','120,1,A'])assert.throws(()=>parse(t));
});
