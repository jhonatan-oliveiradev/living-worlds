import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AudioEnvelope,readSpectrum,audioDefaults,audioControls,zoneGains,previewBands} from '../apps/ione/src/audio.ts';
function samples(from:number,to:number,value:number,channel=0){
  const packet=Array(128).fill(0);
  for(let i=from;i<to;i++)packet[i+channel*64]=value;
  return packet;
}
test('IONE reads stereo 128-bin packets and isolates artistic bass, mid and treble',()=>{
  for(const [from,to,band] of [[0,8,0],[8,32,1],[32,64,2]]){
    for(const channel of [0,1]){
      const result=readSpectrum(samples(from,to,.5,channel))!;
      assert.ok(Math.abs(result[band]-.5/Math.sqrt(2))<1e-9);
      assert.equal(result[(band+1)%3],0);assert.equal(result[(band+2)%3],0);
    }
  }
  assert.equal(readSpectrum([1,2]),undefined);
  assert.equal(readSpectrum(Array(128).fill(NaN)),undefined);
  assert.deepEqual(readSpectrum(Array(128).fill(20)),[1,1,1]);
  assert.deepEqual(readSpectrum(Array(128).fill(-1)),[0,0,0]);
});
test('quiet native input is visible, bands remain independent, and stale packets release',()=>{
  const envelope=new AudioEnvelope();
  const bass=samples(0,8,.012);
  let maxPulse=0;
  for(let i=0;i<20;i++){
    assert.equal(envelope.push(bass,i*32),true);
    const band=envelope.update(i*32,.032,.7,true);
    assert.equal(band[1],0);assert.equal(band[2],0);
    maxPulse=Math.max(envelope.pulse,maxPulse);
  }
  assert.ok(envelope.current[0]>.35);
  assert.ok(maxPulse>.15&&maxPulse<=1);
  for(let i=0;i<100;i++)envelope.update(1100+i*32,.032,.7,true);
  assert.deepEqual(envelope.current,[0,0,0]);assert.equal(envelope.pulse,0);
  assert.deepEqual(envelope.raw,[0,0,0]);
  assert.equal(envelope.push([],5000),false);assert.equal(envelope.received,608);
});
test('sensitivity scales without amplifying silence; disabled resets instantaneously',()=>{
  const low=new AudioEnvelope(),high=new AudioEnvelope();
  for(let i=0;i<16;i++){
    for(const [env,sens] of [[low,.15],[high,.9]] as const){
      env.push(samples(8,32,.008),i*33);
      env.update(i*33,.033,sens,true);
    }
  }
  assert.ok(high.current[1]>low.current[1]*1.5);
  assert.deepEqual(high.update(1000,.033,1,false),[0,0,0]);
  assert.equal(high.received,-Infinity);assert.equal(high.pulse,0);
  high.push(Array(128).fill(.0001),1001);
  assert.deepEqual(high.update(1001,.033,1,true),[0,0,0]);
});
test('master and per-zone sliders independently gate audio; metadata matches preview defaults',()=>{
  const settings={...audioDefaults};
  const manifest=JSON.parse(readFileSync(new URL('../apps/ione/public/project.json',import.meta.url),'utf8'));
  const html=readFileSync(new URL('../apps/ione/index.html',import.meta.url),'utf8');
  assert.equal(Object.keys(manifest.general.properties).length,23);
  for(const key of audioControls){
    assert.equal(manifest.general.properties[key].value,settings[key]);
    assert.ok(html.includes('id="'+key+'"'));
  }
  assert.deepEqual(zoneGains({...settings,audioStrength:0},true),[0,0,0,0]);
  assert.deepEqual(zoneGains(settings,false),[0,0,0,0]);
  const z=zoneGains({...settings,audioStrength:100,dressAudio:0},true);
  assert.deepEqual(z,[0,.65,.85,.55]);
  assert.deepEqual(previewBands(1,'treble'),[0,0,1]);
  assert.deepEqual(previewBands(0,'all'),[0,0,0]);
});
