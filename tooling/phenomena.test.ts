import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cosmicPhenomena, previewPhenomenonTime } from '../apps/aion/src/phenomena.ts';
import { defaults, applyProperties } from '../apps/aion/src/settings.ts';
import { readFileSync } from 'node:fs';
// @ts-expect-error executable JS helper has no TS declarations
import { releaseManifest } from './package-wallpaper.mjs';

test('optional phenomena have smooth finite envelopes, repeat and respect intensity',()=>{
  const quiet=cosmicPhenomena(0,'off',1);
  for (const t of [0,8,36,78,106,160,181,300]) assert.deepEqual(cosmicPhenomena(t,'full',1),quiet);
  assert.equal(cosmicPhenomena(22,'full',.65).stream,.65);
  assert.equal(cosmicPhenomena(92,'full',1).jet,1);
  assert.deepEqual(cosmicPhenomena(92,'ambient',1),quiet);
  assert.equal(cosmicPhenomena(170.5,'full',1).echo,1);
  assert.equal(cosmicPhenomena(170.5,'full',1).echoProgress,.5);
  assert.deepEqual(cosmicPhenomena(322,'full',1),cosmicPhenomena(22,'full',1));
  assert.deepEqual(cosmicPhenomena(22,'off',1),quiet);
  assert.deepEqual(cosmicPhenomena(22,'ambient',0),quiet);
  assert.ok(cosmicPhenomena(8.001,'full',1).stream<.00001);
  for(let t=0;t<300;t+=.2) {
    const state=cosmicPhenomena(t,'full',2);
    assert.ok([state.stream,state.jet,state.echo,state.echoProgress].every(x=>x>=0&&x<=1));
    assert.ok([state.stream,state.jet,state.echo].filter(x=>x>0).length<=1);
  }
});
test('preview seeks the next event peak, and settings preserve safe opt-in defaults',()=>{
  assert.equal(previewPhenomenonTime('full',0),22);
  assert.equal(previewPhenomenonTime('full',22),92);
  assert.equal(previewPhenomenonTime('full',170.5),22);
  assert.equal(previewPhenomenonTime('ambient',22),170.5);
  assert.equal(defaults.phenomena,'off');
  const next=applyProperties(defaults,{phenomena:{value:'full'},phenomenaIntensity:{value:300}});
  assert.equal(next.phenomena,'full');assert.equal(next.phenomenaIntensity,100);
  assert.equal(applyProperties(next,{phenomena:{value:'unknown'}}).phenomena,'full');
});
test('release project is clean and declares native audio with all configurable properties',()=>{
  const props=JSON.parse(readFileSync(new URL('../apps/aion/public/wallpaper-properties.json',import.meta.url),'utf8'));
  const p=releaseManifest(props);
  assert.equal(p.type,'web'); assert.equal(p.file,'index.html'); assert.equal(p.preview,'aion-preview.jpg');
  assert.equal(p.general.supportsaudioprocessing,true); assert.equal(p.general.properties.phenomena.value,'off');
  assert.equal(Object.keys(p.general.properties).length,22); assert.equal(p.workshopid,undefined);
  assert.equal(p.general.properties.audio.value,false);
});
