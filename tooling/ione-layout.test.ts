import test from 'node:test';
import assert from 'node:assert/strict';
import {fitScene,ease,art,sceneFraming} from '../apps/ione/src/layout.ts';
test('covers every target display without stretching',()=>{for(const [w,h] of [[3840,2160],[3440,1440],[5120,1440]]){const s=fitScene(w,h);assert.ok(art.width*s>=w&&art.height*s>=h);}});
test('ease monotonic and frame-independent',()=>{assert.equal(ease(0,1,0),0);assert.ok(ease(0,1,.1)>0);assert.ok(Math.abs(ease(ease(0,1,.1),1,.1)-ease(0,1,.2))<1e-10);});

test("super ultrawide preserves full composition",()=>{const f=sceneFraming(5120,1440);assert.equal(f.wide,true);assert.ok(f.scale*art.height<1440);assert.ok(f.scale*art.width<5120);assert.equal(sceneFraming(3440,1440).wide,false);});
