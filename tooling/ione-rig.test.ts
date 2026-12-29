import test from 'node:test';
import assert from 'node:assert/strict';
import {blinkEnvelope,clamp01} from '../apps/ione/src/behavior.ts';
test('blink has open rest pose and smooth closed peak',()=>{
assert.equal(blinkEnvelope(0),0);assert.ok(blinkEnvelope(2.8)>.999);assert.ok(blinkEnvelope(2.75)>0);assert.equal(blinkEnvelope(3),0);assert.ok(Math.abs(blinkEnvelope(10.6)-blinkEnvelope(2.8))<1e-10);
});
test('blink and normalized controls remain bounded',()=>{for(let i=0;i<3000;i++){let v=blinkEnvelope(i*.017);assert.ok(v>=0&&v<=1);}assert.equal(clamp01(-1),0);assert.equal(clamp01(4),1);});

import {advanceEnvironment,meteorAt,meteorDuration} from '../apps/ione/src/environment.ts';
test('world clock is independent, stops at zero and bounds long gaps',()=>{
  assert.equal(advanceEnvironment(3,.08,0),3);
  assert.equal(advanceEnvironment(3,0,.8),3);
  assert.ok(Math.abs(advanceEnvironment(3,.05,.8)-3.04)<1e-10);
  assert.ok(Math.abs(advanceEnvironment(3,15,1)-3.1)<1e-10);
});
test('meteor is rare, fades smoothly, and can be disabled or triggered',()=>{
  assert.equal(meteorAt(0).opacity,0);
  assert.equal(meteorAt(18).opacity,0);
  assert.ok(meteorAt(18.65).opacity>.8);
  assert.equal(meteorAt(18+meteorDuration+.01).opacity,0);
  assert.ok(meteorAt(91.65).opacity>.8);
  assert.equal(meteorAt(18.65,false).opacity,0);
  assert.ok(meteorAt(2.6,true,2).opacity>.8);
  assert.equal(meteorAt(4,true,2).opacity,0);
  for(let t=0;t<200;t+=.013){const m=meteorAt(t);assert.ok(m.progress>=0&&m.progress<=1&&m.opacity>=0&&m.opacity<=1);}
});

import {scenePointer,cursorField,breeze} from '../apps/ione/src/interaction.ts';
test('cursor maps scaled and offset art coordinates and excludes letterbox',()=>{
  const r={left:100,top:50,width:908.5,height:433};
  assert.deepEqual(scenePointer(554.25,266.5,r),{x:908.5,y:433,active:true});
  assert.equal(scenePointer(10,30,r).active,false);
  assert.equal(scenePointer(NaN,10,r).active,false);
  assert.equal(cursorField(0,1,1),1);assert.equal(cursorField(145,1,1),0);
  assert.equal(cursorField(5,0,1),0);assert.equal(cursorField(5,1,0),0);
  assert.ok(cursorField(50,1,1)>cursorField(100,1,1));
});
test('shared breeze is smooth and bounded',()=>{
  for(let t=0;t<200;t+=.037){assert.ok(Math.abs(breeze(t))<=1);assert.ok(Math.abs(breeze(t+.01)-breeze(t))<.01);}
});

import {readFileSync} from 'node:fs';
test('living observatory registers independent radiance and companion settings',()=>{
  const project=JSON.parse(readFileSync(new URL('../apps/ione/public/project.json',import.meta.url),'utf8'));
  const props=project.general.properties;
  for(const key of ['nebulaRadiance','skyRadiance']){
    assert.equal(props[key].type,'slider');assert.equal(props[key].min,0);assert.equal(props[key].max,100);
    assert.ok(props[key].value>=0&&props[key].value<=100);
  }
  assert.equal(props.companion.type,'bool');assert.equal(props.companion.value,true);
  const asset=readFileSync(new URL('../apps/ione/public/art/companion.webp',import.meta.url));
  assert.equal(asset.subarray(0,4).toString(),'RIFF');assert.equal(asset.subarray(8,12).toString(),'WEBP');
});

import {attentionAt,readingTransition} from '../apps/ione/src/behavior.ts';
test('attention cycles from observing to reading and smoothly returns',()=>{
  assert.equal(attentionAt(0).mode,'observing');
  assert.equal(attentionAt(5).reading,0);
  assert.ok(attentionAt(5+readingTransition/2).reading>.4&&attentionAt(5+readingTransition/2).reading<.6);
  assert.equal(attentionAt(8).reading,1);
  assert.ok(attentionAt(16.4).reading<1e-9);
  assert.equal(attentionAt(20).mode,'observing');
  assert.equal(attentionAt(45).reading,1);
  assert.equal(attentionAt(8,false).reading,0);
  assert.equal(attentionAt(NaN).reading,0);
});
test('manual reading and celestial interruption respect smooth bounded priority',()=>{
  assert.equal(attentionAt(26,true,24).reading,1);
  const look=attentionAt(26,true,24,25);
  assert.equal(look.mode,'celestial');assert.equal(look.celestial,1);assert.equal(look.reading,0);
  assert.equal(attentionAt(29.6,true,24,25).celestial,0);
  for(let i=0;i<2500;i++){
    const t=i*.021,a=attentionAt(t,true,20,25),b=attentionAt(t+.001,true,20,25);
    assert.ok(a.reading>=0&&a.reading<=1&&a.celestial>=0&&a.celestial<=1);
    assert.ok(Math.abs(a.reading-b.reading)<.01);
  }
});

import {pageTurnAt,pageTiming} from '../apps/ione/src/behavior.ts';
test('one page turns within a reading hold, with anticipation and settle',()=>{
  const start=5+pageTiming.start;
  assert.deepEqual(pageTurnAt(start-.01),{progress:0,grip:0,active:false});
  const anticipation=pageTurnAt(start+.2);
  assert.equal(anticipation.progress,0);assert.ok(anticipation.grip>0&&anticipation.grip<1);
  const mid=pageTurnAt(start+pageTiming.anticipation+pageTiming.flip/2);
  assert.ok(Math.abs(mid.progress-.5)<1e-10);assert.equal(mid.grip,1);
  const settle=pageTurnAt(start+pageTiming.anticipation+pageTiming.flip+.2);
  assert.equal(settle.progress,1);assert.ok(settle.grip>0&&settle.grip<1);
  assert.equal(pageTurnAt(start+2.71).active,false);
  assert.equal(pageTurnAt(46.9).active,true);
  assert.equal(pageTurnAt(9.9,false).active,false);
});
test('page gesture follows manual reading clock and handles celestial interruptions',()=>{
  assert.equal(pageTurnAt(24.9,true,20).active,true);
  assert.equal(pageTurnAt(24.9,true,20,23).active,false);
  assert.equal(pageTurnAt(24.9,true,20,24.5).active,true);
  for(let t=0;t<180;t+=.019){
    const p=pageTurnAt(t);
    assert.ok(p.progress>=0&&p.progress<=1&&p.grip>=0&&p.grip<=1);
    if(p.active)assert.ok(attentionAt(t).reading>.999);
  }
  const project=JSON.parse(readFileSync(new URL('../apps/ione/public/project.json',import.meta.url),'utf8'));
  assert.deepEqual(project.general.properties.pageTurns,{text:'Page turns',type:'bool',value:true});
});

import {companionPoseAt} from '../apps/ione/src/behavior.ts';
test('sleeping companion makes infrequent bounded gestures on the world clock',()=>{
  assert.deepEqual(companionPoseAt(0,1),{ear:0,tail:0});
  assert.ok(companionPoseAt(3.925,1).ear>.99);
  assert.ok(companionPoseAt(4.27,1).ear<-.6);
  assert.ok(companionPoseAt(10.9,1).tail>.99);
  assert.deepEqual(companionPoseAt(10.9,0),{ear:0,tail:0});
  assert.deepEqual(companionPoseAt(10.9,1,false),{ear:0,tail:0});
  assert.equal(companionPoseAt(27.9,1).ear,0);
  for(let t=0;t<200;t+=.013){
    const p=companionPoseAt(t,.8);
    assert.ok(Math.abs(p.ear)<=.8&&p.tail>=0&&p.tail<=.8);
  }
});

import {cosmicAt,cosmicSchedule} from '../apps/ione/src/environment.ts';
test('cosmic calendar is sparse, deterministic, and repeats only on the world clock',()=>{
  assert.equal(cosmicAt(0).kind,null);
  assert.equal(cosmicAt(90).kind,null);
  for(const event of cosmicSchedule){
    const middle=event.start+event.duration/2;
    assert.equal(cosmicAt(middle).kind,event.kind);
    assert.equal(cosmicAt(middle).opacity,1);
    assert.equal(cosmicAt(event.start).opacity,0);
    assert.equal(cosmicAt(event.start+event.duration).kind,null);
    assert.deepEqual(cosmicAt(middle+600),cosmicAt(middle));
    assert.equal(cosmicAt(middle,false).code,0);
  }
  for(let t=0;t<1400;t+=.09){const p=cosmicAt(t);assert.ok(p.code>=0&&p.code<=4&&p.opacity>=0&&p.opacity<=1);}
});
test('manual cosmic event takes precedence and releases the natural calendar after ending',()=>{
  const manual={kind:'aion',start:48} as const;
  assert.equal(cosmicAt(53,true,manual).kind,'aion');
  assert.equal(cosmicAt(64,true,manual).kind,null);
  assert.equal(cosmicAt(653,true,manual).kind,'shower');
  assert.equal(cosmicAt(53,false,manual).code,0);
  const project=JSON.parse(readFileSync(new URL('../apps/ione/public/project.json',import.meta.url),'utf8'));
  assert.deepEqual(project.general.properties.cosmicEvents,{text:'Rare cosmic events',type:'bool',value:true});
});

test('registered head mesh retains triangle winding through the entire transition',()=>{
  const shader=readFileSync(new URL('../apps/ione/src/shaders/rig.frag',import.meta.url),'utf8');
  const points=shader.split('const vec4 headLandmarks')[1].split(');')[0];
  const triangles=shader.split('const ivec3 headTriangles')[1].split(');')[0];
  const landmarks=[...points.matchAll(/vec4\((\d+)\.,(\d+)\.,(\d+)\.,(\d+)\.\)/g)].map(m=>m.slice(1).map(Number));
  const faces=[...triangles.matchAll(/ivec3\((\d+),(\d+),(\d+)\)/g)].map(m=>m.slice(1).map(Number));
  assert.equal(landmarks.length,49);assert.equal(faces.length,88);
  for(const indices of faces){
    let direction=0;
    for(let i=0;i<=100;i++){
      const r=i/100;
      const [a,b,c]=indices.map(n=>{const l=landmarks[n];return [l[0]+(l[2]-l[0])*r,l[1]+(l[3]-l[1])*r];});
      const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      assert.ok(Math.abs(cross)>.01);
      if(!i)direction=Math.sign(cross);
      assert.equal(Math.sign(cross),direction);
    }
  }
});
test('head easing has stationary endpoints and blink closes smoothly during turn',()=>{
  const start=5,dt=.001,turn=readingTransition;
  assert.ok(attentionAt(start+dt).reading<1e-7);
  assert.ok(1-attentionAt(start+turn-dt).reading<1e-7);
  assert.ok(attentionAt(start+turn*.50).transitionBlink>.99);
  assert.equal(attentionAt(start+turn*.50-.2).transitionBlink,0);
});

import {livingCharacterAt} from '../apps/ione/src/behavior.ts';
test('living character has bounded breath, soft blink and companion-aware attention',()=>{
  const rest=attentionAt(20);
  const at=(time:number,world:number,motion=1,env=1,cat=true,enabled=true,opacity=0)=>livingCharacterAt(time,world,motion,env,rest,cat,enabled,opacity);
  assert.ok(at(22.25,0).blink>.99);
  assert.ok(at(20,11.9).companionAttention>.99);
  assert.equal(at(20,11.9,1,1,false).companionAttention,0);
  assert.equal(at(20,11.9,1,1,true,false).companionAttention,0);
  assert.equal(at(20,11.9,0).breath,0);
  assert.equal(at(22.25,11.9,0).blink,0);
  assert.equal(at(20,11.9,1,0).light,0);
  assert.ok(at(20,11.9,1,1,true,true,1).light>at(20,11.9).light);
  assert.equal(livingCharacterAt(8,11.9,1,1,attentionAt(8),true,true,0).companionAttention,0);
  for(let t=0;t<120;t+=.019){
    const p=at(t,t),n=at(t+.001,t+.001);
    assert.ok(Math.abs(p.breath)<=1&&p.blink>=0&&p.blink<=1&&p.light>=0&&p.light<=1);
    assert.ok(Math.abs(p.companionAttention-n.companionAttention)<.01);
  }
});

import {cinemaAt,cinematicDefault} from '../apps/ione/src/cinema.ts';
test('cinema cues give celestial events distinct bounded colours and smooth lantern light',()=>{
  const idle=cinemaAt(0,1,0,0,0);
  assert.equal(idle.event,0);
  const aurora=cinemaAt(0,1,2,1,0),aion=cinemaAt(0,1,4,1,0);
  assert.ok(aurora.color[1]>aurora.color[0]);assert.ok(aion.color[0]>aion.color[1]);
  assert.equal(aurora.event,1);assert.equal(cinemaAt(5,0,2,1,1).event,0);
  assert.deepEqual(cinemaAt(5,0,0,0,0),cinemaAt(50,0,0,0,0));
  for(let t=0;t<100;t+=.03){
    const c=cinemaAt(t,.8,2,Math.sin(t)**2,.2),n=cinemaAt(t+.001,.8,2,Math.sin(t)**2,.2);
    assert.ok(c.lantern>=0&&c.lantern<=1&&c.event>=0&&c.event<=1);
    assert.ok(c.color.every(v=>v>=0&&v<=1));
    assert.ok(Math.abs(c.lantern-n.lantern)<.002);
  }
  assert.equal(cinemaAt(NaN,NaN,99,NaN,NaN).event,0);
  const project=JSON.parse(readFileSync(new URL('../apps/ione/public/project.json',import.meta.url),'utf8'));
  assert.deepEqual(project.general.properties.cinematic,{text:'Cinematic lighting',type:'slider',value:cinematicDefault*100,min:0,max:100});
});
