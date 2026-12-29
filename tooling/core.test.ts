import { test } from 'node:test';
import assert from 'node:assert/strict';
import { viewport, frameDue } from '../packages/core/src/index.ts';
import { bindWallpaperHost, numberProperty, type WallpaperWindow } from '../packages/wallpaper-bridge/src/index.ts';
test('native display targets preserve aspect and round dimensions', () => {
  for (const [w,h] of [[3840,2160],[3440,1440],[5120,2160],[5120,1440]]) {
    const v = viewport(w,h,1,'native',.58,1);
    assert.equal(v.width,w); assert.equal(v.height,h); assert.equal(v.centerY,h/2);
    assert.equal(v.radius,h*.155);
  }
});
test('balanced, eco and GPU texture dimensions are bounded', () => {
  const v = viewport(5120,2160,2,'balanced',.58,1);
  assert.ok(v.width*v.height <= 2_100_000);
  assert.ok(Math.abs(v.width/v.height - 5120/2160) < .01);
  assert.ok(viewport(3840,2160,2,'eco',.58,1).width * viewport(3840,2160,2,'eco',.58,1).height <= 900_000);
  assert.ok(viewport(5120,2160,2,'native',.58,1,4096).width <= 4096);
});
test('frame pacing respects target caps', () => {
  assert.equal(frameDue(16,0,30),false); assert.equal(frameDue(34,0,30),true);
  assert.equal(frameDue(17,0,60),true);
});
test('host listener registration, dispatch, cleanup', () => {
  const host = {} as WallpaperWindow; let paused = false;
  const cleanup = bindWallpaperHost({applyUserProperties(){},applyGeneralProperties(){},setPaused(p){paused=p;}},host);
  host.wallpaperPropertyListener!.setPaused(true); assert.equal(paused,true);
  cleanup(); assert.equal(host.wallpaperPropertyListener,undefined);
});
test('invalid properties ignored and numbers clamped', () => {
  assert.equal(numberProperty({speed:{value:Infinity}},'speed',0,200),undefined);
  assert.equal(numberProperty({speed:{value:'20'}},'speed',0,200),undefined);
  assert.equal(numberProperty({speed:{value:300}},'speed',0,200),200);
  assert.equal(numberProperty({},'speed',0,200),undefined);
});
test('AION settings merge changed fields without losing existing values', async () => {
  const { defaults, applyProperties } = await import('../apps/aion/src/settings.ts');
  const next = applyProperties({ ...defaults, hud: true }, { speed: {value: 300}, quality:{value:'native'}, heat:{value:'bad'} });
  assert.equal(next.speed, 200); assert.equal(next.quality, 'native');
  assert.equal(next.heat, defaults.heat); assert.equal(next.hud, true);
  assert.equal(defaults.speed, 70);
});

test('phase-aligned deadline avoids refresh-rate division and caps average draws', async () => {
  const { FrameClock } = await import('../packages/core/src/index.ts');
  for (const refresh of [60, 75, 90, 120, 144, 165, 240]) {
    for (const fps of [30, 60, 120]) {
      const clock = new FrameClock();
      let draws = 0;
      for (let i = 0; i < refresh * 10; i++) if (clock.tick(i * 1000 / refresh, fps)) draws++;
      assert.ok(Math.abs(draws - Math.min(refresh, fps) * 10) <= 2, refresh + ' Hz / ' + fps + ' FPS: ' + draws);
    }
  }
});
test('clock limits simulation jumps after compositor stalls and never catches up in bursts', async () => {
  const { FrameClock } = await import('../packages/core/src/index.ts');
  const clock = new FrameClock();
  assert.deepEqual(clock.tick(0,60),{interval:0,dt:0,gap:false});
  assert.equal(clock.tick(8,60),undefined);
  assert.ok(Math.abs(clock.tick(1000/60,60)!.dt - 1/60) < 1e-8);
  const gap=clock.tick(320,60)!;
  assert.equal(gap.gap,true); assert.ok(gap.interval>300); assert.ok(gap.dt <= 1/60 + 1e-8);
  assert.equal(clock.tick(320,60),undefined);
  clock.reset();
  assert.deepEqual(clock.tick(5000,60),{interval:0,dt:0,gap:false});
});
