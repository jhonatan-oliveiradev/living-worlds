import test from 'node:test';
import assert from 'node:assert/strict';
import {art,sceneFraming} from '../apps/ione/src/layout.ts';
import {renderSize,overlaySize,qualityModes,qualityBudgets,isQualityMode,defaultQuality} from '../apps/ione/src/quality.ts';
import {adaptiveBudgets,AdaptiveQuality} from '../packages/core/src/adaptive.ts';
import {readFileSync} from 'node:fs';
const pixels=(size:{width:number;height:number})=>size.width*size.height;
test('quality budgets bound pixel count and preserve art aspect on 4K, ultrawide and super ultrawide',()=>{
 for(const [w,h] of [[1920,1080],[3840,2160],[3440,1440],[5120,1440],[7680,4320]]){
  const f=sceneFraming(w,h);
  for(const q of qualityModes){
   const s=renderSize(f.scale,2,q,0,8192);
   assert.ok(pixels(s)<=(q==='adaptive'?adaptiveBudgets[0]:qualityBudgets[q]));
   assert.ok(Math.abs(s.width/s.height-art.width/art.height)<.006);
  }
 }
});
test('Native matches effective physical stage density when within the budget; eco avoids unnecessary fill',()=>{
 const f=sceneFraming(3840,2160);
 const native=renderSize(f.scale,1,'native');
 assert.equal(native.width,Math.floor(art.width*f.scale));assert.equal(native.height,Math.floor(art.height*f.scale));
 assert.ok(pixels(renderSize(f.scale,1,'eco'))<pixels(renderSize(f.scale,1,'balanced'))*.37);
 assert.ok(pixels(overlaySize(f.scale,1,'native'))<=qualityBudgets.balanced);
 assert.ok(renderSize(4,2,'native',0,2048).width<=2048);
 const small=renderSize(.5,1,'native');assert.ok(small.width<=art.width*.5);
 assert.deepEqual(renderSize(.5,NaN,'native'),small);
});
test('Adaptive shares AION hysteresis and each lower tier reduces render work',()=>{
 const a=new AdaptiveQuality();
 for(let i=0;i<120;i++)a.sample(75,30);
 assert.ok(a.level>0);
 assert.ok(pixels(renderSize(3,1,'adaptive',a.level))<pixels(renderSize(3,1,'adaptive',0)));
 for(let i=0;i<1800;i++)a.sample(33.33,30);
 assert.equal(a.level,0);
});
test('Wallpaper Engine properties use validated combo values and diagnostics is opt-in',()=>{
 const props=JSON.parse(readFileSync(new URL('../apps/ione/public/project.json',import.meta.url),'utf8')).general.properties;
 assert.equal(props.quality.value,defaultQuality);
 assert.deepEqual(props.quality.options.map((o:{value:string})=>o.value),qualityModes);
 assert.ok(!isQualityMode('invalid'));
 assert.equal(props.framing.value,'auto');
 assert.deepEqual(props.diagnostics,{text:'Runtime diagnostics',type:'bool',value:false});
});

test('panorama uses the same pixel budget with a wider framebuffer',()=>{
  const size=renderSize(2,1,'balanced',0,8192,3079);
  assert.ok(size.width*size.height<=2100000);
  assert.ok(Math.abs(size.width/size.height-3079/866)<.01);
  assert.ok(size.width>size.height*3.5);
});
