import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pointerTarget, cursorOffset } from '../apps/aion/src/interaction.ts';
import { defaults, applyProperties } from '../apps/aion/src/settings.ts';

test('CSS pointer normalization works at different resolutions and excludes invalid coordinates', () => {
  assert.deepEqual(pointerTarget(1280,540,2560,1080),{x:0,y:0});
  assert.deepEqual(pointerTarget(3440,0,3440,1440),{x:1,y:1});
  assert.deepEqual(pointerTarget(0,1440,3440,1440),{x:-1,y:-1});
  assert.equal(pointerTarget(-1,10,3440,1440),undefined);
  assert.equal(pointerTarget(NaN,10,3440,1440),undefined);
  assert.equal(pointerTarget(0,0,0,0),undefined);
});
test('cursor parallax is bounded and disableable', () => {
  assert.deepEqual(cursorOffset(1,1,100),{x:.065,y:.045});
  assert.deepEqual(cursorOffset(1,1,0),{x:0,y:0});
  assert.deepEqual(cursorOffset(1,1,200),cursorOffset(1,1,100));
  assert.equal(applyProperties(defaults,{cursor:{value:200},diagnostics:{value:true}}).cursor,100);
  assert.equal(applyProperties(defaults,{diagnostics:{value:true}}).diagnostics,true);
});
