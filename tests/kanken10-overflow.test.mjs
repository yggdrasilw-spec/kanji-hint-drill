import assert from 'node:assert/strict';
import test from 'node:test';
import {inkPoint, fitOverflowInk} from '../shared/ink-overflow.mjs';

test('outside the printed guide is usable; actual capture range stays bounded', () => {
  const rect = {left:20,top:30,width:149,height:149};
  assert.deepEqual(inkPoint({clientX:26,clientY:70},rect,1,20),{x:-14,y:20});
  assert.deepEqual(inkPoint({clientX:350,clientY:100},rect,1,20),{x:129,y:50});
  assert.equal(inkPoint({clientX:26,clientY:70},{...rect,width:0},1,20),null);
});

test('only overflowing ink is proportionally fit for recognition', () => {
  const regular = [[{x:5,y:6},{x:90,y:100}]];
  assert.equal(fitOverflowInk(regular),regular);
  const outside=[[{x:-15,y:4},{x:125,y:74}],[{x:35,y:5}]];
  const fitted=fitOverflowInk(outside);
  assert.deepEqual(fitted.map(s=>s.length),[2,1]);
  assert.ok(fitted.flat().every(p=>p.x>=3.99&&p.x<=105.01&&p.y>=3.99&&p.y<=105.01));
  assert.ok(Math.abs((fitted[0][1].x - fitted[0][0].x)/(fitted[0][1].y-fitted[0][0].y)-2)<1e-8);
  assert.equal(outside[0][0].x,-15);
});
