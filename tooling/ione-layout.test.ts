import test from 'node:test';
import assert from 'node:assert/strict';
import {fitScene,ease,art,sceneFraming} from '../apps/ione/src/layout.ts';
test('covers every target display without stretching',()=>{for(const [w,h] of [[3840,2160],[3440,1440],[5120,1440]]){const s=fitScene(w,h);assert.ok(art.width*s>=w&&art.height*s>=h);}});
test('ease monotonic and frame-independent',()=>{assert.equal(ease(0,1,0),0);assert.ok(ease(0,1,.1)>0);assert.ok(Math.abs(ease(ease(0,1,.1),1,.1)-ease(0,1,.2))<1e-10);});


test('auto retains full artwork on ultrawide and super ultrawide',()=>{
  for(const [w,h] of [[3440,1440],[5120,2160],[5120,1440],[7680,2160]]){
    const f=sceneFraming(w,h);
    assert.ok(f.wide&&f.backdrop);assert.equal(f.fitAxis,'x');
    assert.ok(f.scale*art.height<=h+1e-8&&f.scale*art.width<=w+1e-8);
    assert.equal(f.offsetX,0);assert.equal(f.driftX,0);assert.equal(f.driftY,0);
  }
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
