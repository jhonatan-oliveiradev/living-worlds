import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// @ts-expect-error executable JavaScript helper has no TS declarations
import { mergeProject } from './sync-wallpaper.mjs';
const props = JSON.parse(readFileSync(new URL('../apps/aion/public/wallpaper-properties.json', import.meta.url),'utf8'));
test('manifest sync retains unrelated metadata and valid user values', () => {
  const input = {type:'web',file:'index.html',title:'AION — The Living Singularity',workshopid:'123',general:{other:true,properties:{schemecolor:{type:'color',value:'1 0 0'},cursor:{value:30},preset:{value:'amber'},speed:{value:999}}}};
  const next=mergeProject(input,props);
  assert.equal(next.workshopid,'123'); assert.equal(next.general.other,true);
  assert.deepEqual(next.general.properties.schemecolor,input.general.properties.schemecolor);
  assert.equal(next.general.properties.cursor.value,30); assert.equal(next.general.properties.preset.value,'amber');
  assert.equal(next.general.properties.speed.value,70); assert.equal(next.general.properties.diagnostics.value,false);
  assert.equal(next.preview,'aion-preview.jpg');
  assert.equal(next.general.supportsaudioprocessing,true);
  assert.equal(Object.keys(next.general.properties).length,Object.keys(props).length+1);
  assert.equal(input.general.properties.speed.value,999);
  assert.throws(()=>mergeProject({...input,title:'Other wallpaper'},props));
  assert.throws(()=>mergeProject({...input,type:'scene'},props));
});

test('desktop audio processing is enabled independently of the visual audio toggle', () => {
  const project = {type:'web',file:'index.html',title:'AION',general:{supportsaudioprocessing:false,properties:{audio:{value:false}}}};
  const next = mergeProject(project,props);
  assert.equal(next.general.supportsaudioprocessing,true);
  assert.equal(next.general.properties.audio.value,false);
  assert.equal(project.general.supportsaudioprocessing,false);
  assert.equal(mergeProject(next,props).general.supportsaudioprocessing,true);
});
