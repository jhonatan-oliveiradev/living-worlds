import * as T from 'three';
import { FrameClock, viewport, AdaptiveQuality, adaptiveBudgets } from '@living-worlds/core';
import { bindWallpaperHost, bindWallpaperAudio, numberProperty } from '@living-worlds/wallpaper-bridge';
import { AudioEnvelope } from './audio';
import { grainTexture, geodesics } from './geodesics';
import { defaults, applyProperties, type Settings } from './settings';
import { cinematicPose, cosmicPulse } from './cinematic';
import { cosmicPhenomena, previewPhenomenonTime } from './phenomena';
import { palettes } from './palette';
import { pointerTarget, cursorOffset } from './interaction';
import fragmentShader from './shaders/singularity.frag?raw';
import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#sky')!;
const fallback = document.querySelector<HTMLElement>('#fallback')!;
const hud = document.querySelector<HTMLElement>('#hud')!;
const controls = document.querySelector<HTMLElement>('#controls')!;
const status = document.querySelector<HTMLOutputElement>('#status')!;
const diagnostics = document.querySelector<HTMLOutputElement>('#diagnostics-panel')!;
let mouseEvents = 0, pointerEvents = 0, hostPauseSignals = 0;
const preview = new URLSearchParams(location.search).has('preview') || import.meta.env.DEV;
controls.hidden = !preview;
let settings: Settings = { ...defaults };
let renderer: T.WebGLRenderer | undefined;
let resources: { scene: T.Scene; camera: T.Camera; geometry: T.PlaneGeometry; material: T.ShaderMaterial; grain: T.DataTexture; rays: T.DataTexture } | undefined;
let hostPaused = false, localPaused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let dirty = true, contextLost = false, shaderFailed = false, disposed = false, frame = 0, time = 0, activeTime = 0;
const clock = new FrameClock();
let phenomenaTime = 0;
let phenomenon = cosmicPhenomena(0, defaults.phenomena, 0);
let frameInterval = 0, peakInterval = 0, frameGaps = 0, focusSignals = 0, visibilitySignals = 0;
const mouse = new T.Vector2(), target = new T.Vector2(), velocity = new T.Vector2(), shaderMouse = new T.Vector2();
const audio = new AudioEnvelope(), adaptive = new AdaptiveQuality();
let audioCallbacks = 0, lastDiagnostics = -Infinity;
const audioBinding = bindWallpaperAudio(samples => {
  if (!disposed && !hostPaused && !localPaused && !document.hidden && settings.audio) {
    audioCallbacks++; audio.push(samples, performance.now());
  }
});
const baseCenter = new T.Vector2();
let baseRadius = 1;
const U = {
  grain: { value: null as T.DataTexture | null }, rays: { value: null as T.DataTexture | null },
  size: { value: new T.Vector2() }, center: { value: new T.Vector2() }, mouse: { value: shaderMouse }, velocity: { value: velocity },
  phenomena: { value: new T.Vector4() }, phenomenonTime: { value: 0 },
  audioBands: { value: new T.Vector3() }, audioPulse: { value: 0 }, exposure: { value: 1 }, cursorField: { value: 0 }, cursorPoint: { value: mouse },
  radius: { value: 1 }, time: { value: 0 }, infall: { value: 0 }, heat: { value: 0 }, emission: { value: 1 },
  tilt: { value: .16 }, labMode: { value: 1 }, gravity: { value: 1 },
  roll: { value: 0 }, background: { value: .65 }, intensity: { value: 1 },
  primaryColor: { value: new T.Vector3() }, secondaryColor: { value: new T.Vector3() },
  highlightColor: { value: new T.Vector3() }, haloColor: { value: new T.Vector3() },
  dustColor: { value: new T.Vector3() }, baseColor: { value: new T.Vector3() }, nebulaTone: { value: new T.Vector3() },
};
function setSettings(next: Settings) {
  const layoutChanged = next.quality !== settings.quality || next.scale !== settings.scale || next.position !== settings.position || next.fps !== settings.fps;
  if (next.quality !== settings.quality || next.fps !== settings.fps) { adaptive.reset(true); clock.reset(); }
  if (!next.audio || !settings.audio) audio.reset();
  if (next.phenomena !== settings.phenomena) phenomenaTime = 0;
  settings = next; hud.hidden = !settings.hud; diagnostics.hidden = !settings.diagnostics; updateDiagnostics(); dirty = true;
  if (renderer && !contextLost && !shaderFailed && layoutChanged) resize();
  else schedule();
  syncControls();
}
function syncControls() {
  for (const key of ['speed','gravity','tilt','heat','emission','scale','position','quality','preset','background','intensity','cursor','exposure','audioStrength','cursorField','phenomena','phenomenaIntensity'] as const) {
    const el = document.getElementById(key) as HTMLInputElement | HTMLSelectElement;
    el.value = String(settings[key]);
  }
  (document.getElementById('hud-toggle') as HTMLInputElement).checked = settings.hud;
  for (const key of ['cinematic','events','diagnostics','audio'] as const) (document.getElementById(key) as HTMLInputElement).checked = settings[key];
  (document.getElementById('preview-event') as HTMLButtonElement).disabled = settings.phenomena === 'off';
  document.getElementById('pause')!.textContent = localPaused ? 'Play' : 'Pause';
}
const unbind = bindWallpaperHost({
  applyUserProperties(properties) { setSettings(applyProperties(settings, properties)); },
  applyGeneralProperties(properties) {
    const fps = numberProperty(properties, 'fps', 1, 120);
    if (fps !== undefined) setSettings({ ...settings, fps });
  },
  setPaused(paused) {
    hostPauseSignals++;
    if (hostPaused === paused) { updateDiagnostics(); return; }
    hostPaused = paused; clock.reset(); audio.reset(); adaptive.reset(); dirty = true;
    if (paused) { cancelAnimationFrame(frame); frame = 0; }
    else { resize(); schedule(); }
    updateDiagnostics();
  },
});
function resize() {
  if (disposed || !renderer || contextLost || hostPaused || document.hidden) { dirty = true; return; }
  const v = viewport(innerWidth, innerHeight, devicePixelRatio, settings.quality, settings.position / 100, settings.scale / 100, renderer.capabilities.maxTextureSize, adaptiveBudgets[adaptive.level]);
  if (canvas.width !== v.width || canvas.height !== v.height) renderer.setSize(v.width, v.height, false);
  U.size.value.set(v.width, v.height);
  baseCenter.set(v.centerX, v.centerY);
  baseRadius = v.radius;
  status.value = v.width + ' × ' + v.height + ' · ' + settings.fps + ' FPS cap' + (settings.quality === 'adaptive' ? ' · Adaptive ' + (adaptive.level + 1) + '/4' : '');
  dirty = true; schedule();
}
function updateDiagnostics() {
  if (settings.hud) {
    document.getElementById('hud-event')!.textContent = phenomenon.name;
    document.getElementById('hud-energy')!.textContent = U.infall.value > .15 ? 'Elevated' : 'Nominal';
    document.getElementById('hud-audio')!.textContent = !settings.audio ? 'Off' : audioBinding.available ? (U.audioBands.value.length() > .05 ? 'Active' : 'Standby') : 'Unavailable';
    document.getElementById('hud-time')!.textContent = String(Math.floor(activeTime/60)).padStart(2,'0') + ':' + String(Math.floor(activeTime%60)).padStart(2,'0');
  }
  if (!settings.diagnostics) return;
  diagnostics.value = 'AION · Runtime diagnostics\n' + 
    'Mouse: ' + mouseEvents + ' · Pointer: ' + pointerEvents + '\n' +
    'Host: ' + (hostPaused ? 'paused' : 'running') + ' · signals: ' + hostPauseSignals + '\n' +
    'Timing: ' + frameInterval.toFixed(1) + ' ms · peak: ' + peakInterval.toFixed(1) + ' ms · gaps: ' + frameGaps + '\n' +
    'Focus: ' + focusSignals + ' · Visibility: ' + visibilitySignals + '\n' +
    'Local: ' + (localPaused ? 'paused' : 'running') + ' · Cursor: ' + settings.cursor + '%' + '\n' +
    'Audio: ' + (audioBinding.available ? (settings.audio ? 'enabled' : 'off') : 'host unavailable') +
    ' · packets: ' + audioCallbacks + '\n' +
    'Bands: ' + U.audioBands.value.toArray().map(v => Math.round(v * 100)).join(' / ') + ' · pulse: ' + Math.round(U.audioPulse.value * 100) + '\n' +
    'Raw RMS ×1000: ' + audio.raw.map(v => Math.round(v * 1000)).join(' / ') + '\n' +
    'Cursor field: ' + Math.round(U.cursorField.value * 100) + '%' + '\n' +
    'Render: ' + canvas.width + ' × ' + canvas.height + ' · ' + settings.quality +
    (settings.quality === 'adaptive' ? ' ' + (adaptive.level + 1) + '/4' : '');
}
function schedule() {
  if (!frame && !disposed && !contextLost && !shaderFailed && !hostPaused && !document.hidden) frame = requestAnimationFrame(draw);
}
function draw(now: number) {
  frame = 0;
  if (disposed || !renderer || !resources || contextLost || shaderFailed || hostPaused || document.hidden) return;
  if (localPaused && !dirty) return;
  const timing = clock.tick(now, settings.fps);
  if (!timing) { schedule(); return; }
  const { dt, interval, gap } = timing;
  if (!localPaused && interval > 0) {
    frameInterval = interval; peakInterval = Math.max(peakInterval, interval);
    if (gap) frameGaps++;
    if (settings.quality === 'adaptive' && adaptive.sample(interval, settings.fps)) resize();
  }
  if (!localPaused) {
    time += dt * settings.speed / 100;
    activeTime += dt;
    if (settings.phenomena !== 'off') phenomenaTime += dt;
    velocity.copy(target).sub(mouse).multiplyScalar(.18 * settings.cursor / 100);
    mouse.lerp(target, 1 - Math.exp(-dt * 5));
  } else velocity.set(0, 0);
  phenomenon = cosmicPhenomena(phenomenaTime, settings.phenomena, settings.phenomenaIntensity/100);
  U.phenomena.value.set(phenomenon.stream, phenomenon.jet, phenomenon.echo, phenomenon.echoProgress);
  U.phenomenonTime.value = phenomenaTime % 300;
  // Camera and environmental events use active time independent of plasma speed.
  const pose = cinematicPose(activeTime, settings.cinematic);
  const parallax = cursorOffset(mouse.x, mouse.y, settings.cursor);
  shaderMouse.copy(mouse).multiplyScalar(settings.cursor / 100);
  U.center.value.set(baseCenter.x + (pose.x + parallax.x) * U.size.value.y, baseCenter.y + (pose.y + parallax.y) * U.size.value.y);

  U.roll.value = pose.roll;
  if (!localPaused) {
    U.audioBands.value.fromArray(audio.update(now, dt, settings.audio)).multiplyScalar(settings.audioStrength / 100);
    U.audioPulse.value = audio.pulse * settings.audioStrength / 100;
  }
  if (!settings.audio || settings.audioStrength === 0) {
    U.audioBands.value.set(0, 0, 0); U.audioPulse.value = 0;
  }
  U.radius.value = baseRadius * pose.zoom * (1 + U.audioBands.value.x * .035 + U.audioPulse.value * .045);
  U.exposure.value = settings.exposure / 100;
  U.cursorField.value = settings.cursorField / 100 * settings.cursor / 100;
  U.infall.value = Math.min(1, cosmicPulse(activeTime, settings.events) + U.audioBands.value.x * .30 + U.audioPulse.value * .18);
  U.background.value = settings.background / 100;
  U.intensity.value = settings.intensity / 100;
  const palette = palettes[settings.preset];
  U.primaryColor.value.fromArray(palette.primary);
  U.secondaryColor.value.fromArray(palette.secondary);
  U.highlightColor.value.fromArray(palette.highlights);
  U.haloColor.value.fromArray(palette.halo);
  U.dustColor.value.fromArray(palette.dust);
  U.baseColor.value.fromArray(palette.base);
  U.nebulaTone.value.fromArray(palette.nebula);
  U.time.value = time;
  U.heat.value = settings.heat / 100;
  U.gravity.value = settings.gravity / 100;
  U.tilt.value = settings.tilt / 100;
  U.emission.value = settings.emission / 100;
  renderer.render(resources.scene, resources.camera);
  if (!shaderFailed) canvas.dataset.ready = 'true';
  dirty = false;
  if (now - lastDiagnostics >= 250) { updateDiagnostics(); lastDiagnostics = now; }
  if (!localPaused) schedule();
}
function fail(message: string) {
  canvas.hidden = true; fallback.hidden = false; fallback.textContent = message; status.value = message;
  delete canvas.dataset.ready;
}
function init() {
  try {
    renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false });
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      console.error('AION shader failed', gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));
      shaderFailed = true; fail('AION · Shader initialization failed');
    };
    const grain = grainTexture(), rays = geodesics();
    U.grain.value = grain; U.rays.value = rays;
    const geometry = new T.PlaneGeometry(2, 2);
    const material = new T.ShaderMaterial({ uniforms: U, fragmentShader, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false });
    const scene = new T.Scene(), camera = new T.Camera();
    const mesh = new T.Mesh(geometry, material); mesh.frustumCulled = false; scene.add(mesh);
    resources = { grain, rays, geometry, material, scene, camera };
    resize(); schedule();
  } catch (e) { console.error(e); fail('AION · WebGL 2 unavailable'); renderer?.dispose(); renderer = undefined; }
}
const events = new AbortController(); const opts = { signal: events.signal };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); contextLost = true; audio.reset(); adaptive.reset(); cancelAnimationFrame(frame); frame = 0; fail('AION · Graphics context lost'); }, opts);
canvas.addEventListener('webglcontextrestored', () => { contextLost = false; shaderFailed = false; canvas.hidden = false; fallback.hidden = true; clock.reset(); resize(); schedule(); }, opts);
window.addEventListener('resize', () => { adaptive.reset(); resize(); }, opts);
window.addEventListener('focus', () => { focusSignals++; }, opts);
window.addEventListener('blur', () => { focusSignals++; }, opts);
document.addEventListener('visibilitychange', () => { visibilitySignals++; clock.reset(); audio.reset(); adaptive.reset(); if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else { dirty = true; resize(); schedule(); } }, opts);
// CEF desktop injection is documented as mouse movement. Handle legacy mousemove
// as well as Pointer Events, without relying on pointerenter/leave or focus.
function onCursor(e: MouseEvent) {
  if (e.type === 'mousemove') mouseEvents++;
  else pointerEvents++;
  if (localPaused || hostPaused || document.hidden || (!controls.hidden && e.target instanceof Node && controls.contains(e.target))) return;
  const point = pointerTarget(e.clientX, e.clientY, innerWidth, innerHeight);
  if (point) target.set(point.x, point.y);
}
window.addEventListener('mousemove', onCursor, { ...opts, capture: true, passive: true });
window.addEventListener('pointermove', onCursor, { ...opts, capture: true, passive: true });
for (const key of ['speed','gravity','tilt','heat','emission','scale','position','quality','preset','background','intensity','cursor','exposure','audioStrength','cursorField','phenomena','phenomenaIntensity'] as const) {
  const el = document.getElementById(key) as HTMLInputElement | HTMLSelectElement;
  el.addEventListener('input', () => setSettings(applyProperties(settings, { [key]: { value: (key === 'quality' || key === 'preset' || key === 'phenomena') ? el.value : Number(el.value) } })), opts);
}
for (const key of ['cinematic','events','diagnostics','audio'] as const) {
  document.getElementById(key)!.addEventListener('change', e => setSettings(applyProperties(settings, { [key]: { value: (e.target as HTMLInputElement).checked } })), opts);
}
document.getElementById('hud-toggle')!.addEventListener('change', e => setSettings({ ...settings, hud: (e.target as HTMLInputElement).checked }), opts);
document.getElementById('pause')!.addEventListener('click', () => { localPaused = !localPaused; clock.reset(); audio.reset(); adaptive.reset(); dirty = true; syncControls(); updateDiagnostics(); schedule(); }, opts);
document.getElementById('preview-event')!.addEventListener('click', () => {
  if (!preview || settings.phenomena === 'off') return;
  phenomenaTime = previewPhenomenonTime(settings.phenomena, phenomenaTime); dirty = true; schedule();
}, opts);
document.getElementById('reset')!.addEventListener('click', () => { activeTime = 0; time = 0; phenomenaTime = 0; audio.reset(); adaptive.reset(true); mouse.set(0,0); target.set(0,0); setSettings({ ...defaults, fps: settings.fps }); }, opts);
function dispose() {
  disposed = true; cancelAnimationFrame(frame); events.abort(); unbind(); audioBinding.dispose();
  resources?.material.dispose(); resources?.geometry.dispose(); resources?.grain.dispose(); resources?.rays.dispose(); renderer?.dispose();
}
window.addEventListener('pagehide', e => { if (!e.persisted) dispose(); }, opts);
syncControls(); init();
