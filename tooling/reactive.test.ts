import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioEnvelope, spectrum } from '../apps/aion/src/audio.ts';
import { AdaptiveQuality, adaptiveBudgets, viewport } from '../packages/core/src/index.ts';
import { bindWallpaperAudio, type WallpaperWindow } from '../packages/wallpaper-bridge/src/index.ts';
import { defaults, applyProperties } from '../apps/aion/src/settings.ts';

test('stereo spectrum isolates bands and sanitizes invalid or excessive values', () => {
  const input = Array(128).fill(0);
  input.fill(1, 64, 72);
  assert.deepEqual(spectrum(input), [Math.sqrt(.5),0,0]);
  input.fill(3,8,32); input.fill(3,72,96);
  input[32] = NaN; input[33] = -1;
  assert.equal(spectrum(input)[1],1);
  assert.equal(spectrum(input)[2],0);
  assert.deepEqual(spectrum([1]),[0,0,0]);
});
test('audio envelope attacks gradually, releases on stale input, and resets when disabled', () => {
  const audio = new AudioEnvelope();
  audio.push(Array(128).fill(1),100);
  const peak = audio.update(110,.1,true)[0];
  assert.ok(peak > 0 && peak < 1);
  assert.ok(audio.update(600,.1,true)[0] < peak);
  assert.deepEqual(audio.update(610,.01,false),[0,0,0]);
  assert.deepEqual(audio.update(620,.1,true),[0,0,0]);
});
test('native audio listener is optional, called once, and ignores packets after disposal', () => {
  let callback: (samples: number[]) => void = () => {};
  let registrations = 0, packets = 0;
  const host = {wallpaperRegisterAudioListener(fn: typeof callback) { callback=fn; registrations++; }} as WallpaperWindow;
  const binding = bindWallpaperAudio(() => packets++,host);
  assert.equal(binding.available,true);
  callback([]); binding.dispose(); callback([]);
  assert.equal(registrations,1); assert.equal(packets,1);
  assert.equal(bindWallpaperAudio(()=>{},{} as WallpaperWindow).available,false);
});
test('adaptive quality degrades and recovers with hysteresis, never exceeds Balanced', () => {
  const adaptive = new AdaptiveQuality();
  for(let i=0;i<40;i++) adaptive.sample(40,60);
  assert.equal(adaptive.level,0);
  for(let i=0;i<800;i++) adaptive.sample(40,60);
  assert.equal(adaptive.level,3);
  adaptive.sample(5000,60);
  assert.equal(adaptive.level,3);
  for(let i=0;i<400;i++) adaptive.sample(16.67,60);
  assert.equal(adaptive.level,3);
  for(let i=0;i<3000;i++) adaptive.sample(16.67,60);
  assert.equal(adaptive.level,0);
  for(const budget of adaptiveBudgets) {
    const v = viewport(5120,2160,2,'adaptive',.58,1,16384,budget);
    assert.ok(v.width*v.height<=budget);
    assert.ok(Math.abs(v.width/v.height-5120/2160)<.01);
  }
});
test('adaptive FPS target honors 30 FPS and resets after settings changes', () => {
  const adaptive = new AdaptiveQuality();
  for(let i=0;i<1000;i++) adaptive.sample(33.3,30);
  assert.equal(adaptive.level,0);
  for(let i=0;i<200;i++) adaptive.sample(50,60);
  assert.ok(adaptive.level>0);
  adaptive.reset(true); assert.equal(adaptive.level,0);
});
test('new controls are opt-in and clamped', () => {
  assert.equal(defaults.audio,false); assert.equal(defaults.cursorField,0); assert.equal(defaults.quality,'balanced');
  const next=applyProperties(defaults,{audio:{value:true},quality:{value:'adaptive'},exposure:{value:500},cursorField:{value:-1},audioStrength:{value:99}});
  assert.equal(next.audio,true); assert.equal(next.quality,'adaptive'); assert.equal(next.exposure,150);
  assert.equal(next.cursorField,0); assert.equal(next.audioStrength,99);
});
