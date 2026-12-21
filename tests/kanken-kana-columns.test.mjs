import assert from 'node:assert/strict';
import test from 'node:test';
import {joinKanaColumns, splitKanaColumns} from '../kanken/shared/modules/kana-columns.mjs';

test('overshooting the edge into the adjacent column survives a saved draft', () => {
  const a = [{x:6,y:443},{x:5,y:448}];
  const b = [{x:7,y:-11},{x:12,y:22}];
  const original=[[a],[b]];
  const stored=JSON.parse(JSON.stringify(joinKanaColumns(original)));
  assert.equal(stored[0][0].column,0);
  assert.equal(stored[1][0].column,1);
  assert.deepEqual(splitKanaColumns(stored),original);
});

test('continues to open old drafts without column tags', () => {
  const a=[{x:0,y:108}];
  const b=[{x:20,y:436+108}];
  assert.deepEqual(splitKanaColumns([a,b]),[[a],[[{x:20,y:108}]]]);
});
