import test from 'node:test';
import assert from 'node:assert/strict';
import {scenePointer} from '../apps/ione/src/interaction.ts';
import {fitScene,ease,art,sceneFraming,panorama} from '../apps/ione/src/layout.ts';
test('covers every target display without stretching',()=>{for(const [w,h] of [[3840,2160],[3440,1440],[5120,1440]]){const s=fitScene(w,h);assert.ok(art.width*s>=w&&art.height*s>=h);}});
test('ease monotonic and frame-independent',()=>{assert.equal(ease(0,1,0),0);assert.ok(ease(0,1,.1)>0);assert.ok(Math.abs(ease(ease(0,1,.1),1,.1)-ease(0,1,.2))<1e-10);});


test('auto and full artwork reveal the west wing and protect all original art on ultrawide',()=>{
  for(const mode of ['auto','fit'] as const)for(const [w,h] of [[3440,1440],[5120,2160],[5120,1440],[7680,2160],[2560,1080]]){
    const f=sceneFraming(w,h,mode),left=(w-art.width*f.scale)/2+f.offsetX;
    assert.ok(f.wide&&!f.backdrop);assert.equal(f.fitAxis,'none');
    assert.ok(f.extension>0&&f.extension<=panorama.width);
    assert.ok(Math.abs(art.height*f.scale-h)<1e-8);
    assert.ok(Math.abs(left-f.extension*f.scale)<1e-8);
    assert.ok(Math.abs(left+art.width*f.scale-w)<1e-8);
    assert.equal(f.driftX,0);assert.equal(f.driftY,0);
    assert.ok(left+817*f.scale>0&&left+1604*f.scale<w);
    assert.ok(855*f.scale<h);
  }
});
test('beyond the painted width retains a safe fallback',()=>{
  const f=sceneFraming(8000,1440);
  assert.equal(f.extension,0);assert.equal(f.backdrop,true);
});
test('auto 16:9 protects the subject and shoes, without exposing borders at full drift',()=>{
  for(const [w,h] of [[1920,1080],[2560,1440],[3840,2160]]){
    const f=sceneFraming(w,h),left=(w-art.width*f.scale)/2+f.offsetX,top=(h-art.height*f.scale)/2;
    assert.equal(f.backdrop,false);
    assert.ok(left+f.driftX<=0&&left+art.width*f.scale-f.driftX>=w);
    assert.ok(top+f.driftY<=0&&top+art.height*f.scale-f.driftY>=h);
    assert.ok(left+1604*f.scale+f.driftX<=w);
    assert.ok(top+850*f.scale+f.driftY<=h);
  }
});
test('framing overrides preserve ratio and invalid dimensions are safe',()=>{
  assert.equal(sceneFraming(5120,1440,'fill').backdrop,false);
  assert.equal(sceneFraming(1920,1080,'fit').fitAxis,'y');
  assert.equal(sceneFraming(1080,1920).fitAxis,'y');
  assert.ok(Number.isFinite(sceneFraming(NaN,0).scale));
});

test('cursor remains active across the panoramic wing in original coordinates',()=>{
  const rect={left:252,top:0,width:1817,height:866};
  const pointer=scenePointer(0,100,rect,252);assert.ok(Math.abs(pointer.x+252)<1e-9);assert.equal(pointer.y,100);assert.equal(pointer.active,true);
  assert.equal(scenePointer(-1,100,rect,252).active,false);
  assert.equal(scenePointer(0,100,rect).active,false);
});
