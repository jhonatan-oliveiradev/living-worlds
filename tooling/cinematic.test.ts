import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cinematicPose, cosmicPulse } from '../apps/aion/src/cinematic.ts';
import { palettes, isPreset } from '../apps/aion/src/palette.ts';
import { defaults, applyProperties } from '../apps/aion/src/settings.ts';

test('cinematic drift is continuous, periodic, bounded and optional', () => {
  assert.deepEqual(cinematicPose(0,true),cinematicPose(180,true));
  assert.deepEqual(cinematicPose(43,false),{x:0,y:0,zoom:1,roll:0});
  for(let t=0;t<360;t+=.25){
    const p=cinematicPose(t,true);
    assert.ok(Math.abs(p.x)<=.025 && Math.abs(p.y)<=.017 && p.zoom>=1 && p.zoom<=1.075 && Math.abs(p.roll)<=.035);
  }
});
test('rare accretion pulse is quiet by default in time, gradual, bounded and optional', () => {
  assert.equal(cosmicPulse(0,true),0);
  assert.equal(cosmicPulse(216,true),0);
  assert.ok(Math.abs(cosmicPulse(228,true)-.38)<1e-9);
  assert.ok(cosmicPulse(239.99,true)<.00001);
  assert.equal(cosmicPulse(240,true),0);
  assert.equal(cosmicPulse(228,false),0);
  assert.equal(cosmicPulse(588,true),cosmicPulse(228,true));
});
test('palette registry and settings reject unknown and prototype keys', () => {
  for(const key of ['original','horizon','redshift','amber']) assert.ok(isPreset(key));
  for(const key of ['__proto__','constructor','toString','unknown',null,1]) assert.equal(isPreset(key),false);
  assert.notDeepEqual(palettes.original.primary,palettes.amber.primary);
  const next=applyProperties(defaults,{preset:{value:'amber'},cinematic:{value:false},events:{value:false},background:{value:200},intensity:{value:0}});
  assert.equal(next.preset,'amber'); assert.equal(next.cinematic,false); assert.equal(next.events,false);
  assert.equal(next.background,100); assert.equal(next.intensity,20);
  assert.deepEqual(applyProperties(next,{preset:{value:'bad'}}),next);
});
