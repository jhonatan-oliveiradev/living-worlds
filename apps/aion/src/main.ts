import * as T from 'three';
import { frameDue, viewport } from '@living-worlds/core';
import { bindWallpaperHost, numberProperty } from '@living-worlds/wallpaper-bridge';
import { grainTexture, geodesics } from './geodesics';
import { defaults, applyProperties, type Settings } from './settings';
import { cinematicPose, cosmicPulse } from './cinematic';
import { palettes } from './palette';
import fragmentShader from './shaders/singularity.frag?raw';
import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#sky')!;
const fallback = document.querySelector<HTMLElement>('#fallback')!;
const hud = document.querySelector<HTMLElement>('#hud')!;
const controls = document.querySelector<HTMLElement>('#controls')!;
const status = document.querySelector<HTMLOutputElement>('#status')!;
const preview = new URLSearchParams(location.search).has('preview') || import.meta.env.DEV;
controls.hidden = !preview;
let settings: Settings = { ...defaults };
let renderer: T.WebGLRenderer | undefined;
let resources: { scene: T.Scene; camera: T.Camera; geometry: T.PlaneGeometry; material: T.ShaderMaterial; grain: T.DataTexture; rays: T.DataTexture } | undefined;
let hostPaused = false, localPaused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let dirty = true, contextLost = false, shaderFailed = false, disposed = false, frame = 0, last = -Infinity, previous = 0, time = 0, activeTime = 0;
const mouse = new T.Vector2(), target = new T.Vector2(), velocity = new T.Vector2();
const baseCenter = new T.Vector2();
let baseRadius = 1;
const U = {
  grain: { value: null as T.DataTexture | null }, rays: { value: null as T.DataTexture | null },
  size: { value: new T.Vector2() }, center: { value: new T.Vector2() }, mouse: { value: mouse }, velocity: { value: velocity },
  radius: { value: 1 }, time: { value: 0 }, infall: { value: 0 }, heat: { value: 0 }, emission: { value: 1 },
  tilt: { value: .16 }, labMode: { value: 1 }, gravity: { value: 1 },
  roll: { value: 0 }, background: { value: .65 }, intensity: { value: 1 },
  primaryColor: { value: new T.Vector3() }, secondaryColor: { value: new T.Vector3() },
  highlightColor: { value: new T.Vector3() }, haloColor: { value: new T.Vector3() },
  dustColor: { value: new T.Vector3() }, baseColor: { value: new T.Vector3() }, nebulaTone: { value: new T.Vector3() },
};
function setSettings(next: Settings) {
  settings = next; hud.hidden = !settings.hud; dirty = true;
  if (renderer && !contextLost && !shaderFailed) resize();
  syncControls();
}
function syncControls() {
  for (const key of ['speed','gravity','tilt','heat','emission','scale','position','quality','preset','background','intensity'] as const) {
    const el = document.getElementById(key) as HTMLInputElement | HTMLSelectElement;
    el.value = String(settings[key]);
  }
  (document.getElementById('hud-toggle') as HTMLInputElement).checked = settings.hud;
  for (const key of ['cinematic','events'] as const) (document.getElementById(key) as HTMLInputElement).checked = settings[key];
  document.getElementById('pause')!.textContent = localPaused ? 'Play' : 'Pause';
}
const unbind = bindWallpaperHost({
  applyUserProperties(properties) { setSettings(applyProperties(settings, properties)); },
  applyGeneralProperties(properties) {
    const fps = numberProperty(properties, 'fps', 1, 120);
    if (fps !== undefined) setSettings({ ...settings, fps });
  },
  setPaused(paused) { hostPaused = paused; previous = 0; dirty = true; schedule(); },
});
function resize() {
  if (disposed || !renderer || contextLost) return;
  const v = viewport(innerWidth, innerHeight, devicePixelRatio, settings.quality, settings.position / 100, settings.scale / 100, renderer.capabilities.maxTextureSize);
  if (canvas.width !== v.width || canvas.height !== v.height) renderer.setSize(v.width, v.height, false);
  U.size.value.set(v.width, v.height);
  baseCenter.set(v.centerX, v.centerY);
  baseRadius = v.radius;
  status.value = v.width + ' × ' + v.height + ' · ' + settings.fps + ' FPS cap';
  dirty = true; schedule();
}
function schedule() {
  if (!frame && !disposed && !contextLost && !shaderFailed && !hostPaused && !document.hidden) frame = requestAnimationFrame(draw);
}
function draw(now: number) {
  frame = 0;
  if (disposed || !renderer || !resources || contextLost || shaderFailed || hostPaused || document.hidden) return;
  if (!frameDue(now, last, settings.fps)) { schedule(); return; }
  if (localPaused && !dirty) return;
  const dt = previous ? Math.min(.1, (now - previous) / 1000) : 0;
  last = now; previous = now;
  if (!localPaused) {
    time += dt * settings.speed / 100;
    activeTime += dt;
    velocity.copy(target).sub(mouse).multiplyScalar(.18);
    mouse.lerp(target, 1 - Math.exp(-dt * 5));
  } else velocity.set(0, 0);
  // Camera and environmental events use active time independent of plasma speed.
  const pose = cinematicPose(activeTime, settings.cinematic);
  U.center.value.set(baseCenter.x + pose.x * U.size.value.y, baseCenter.y + pose.y * U.size.value.y);
  U.radius.value = baseRadius * pose.zoom;
  U.roll.value = pose.roll;
  U.infall.value = cosmicPulse(activeTime, settings.events);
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
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); contextLost = true; cancelAnimationFrame(frame); frame = 0; fail('AION · Graphics context lost'); }, opts);
canvas.addEventListener('webglcontextrestored', () => { contextLost = false; shaderFailed = false; canvas.hidden = false; fallback.hidden = true; previous = 0; resize(); schedule(); }, opts);
window.addEventListener('resize', resize, opts);
document.addEventListener('visibilitychange', () => { previous = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else { dirty = true; schedule(); } }, opts);
window.addEventListener('pointermove', e => { if (!localPaused && !controls.contains(e.target as Node)) target.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, opts);
document.addEventListener('pointerleave', () => target.set(0, 0), opts);
for (const key of ['speed','gravity','tilt','heat','emission','scale','position','quality','preset','background','intensity'] as const) {
  const el = document.getElementById(key) as HTMLInputElement | HTMLSelectElement;
  el.addEventListener('input', () => setSettings(applyProperties(settings, { [key]: { value: (key === 'quality' || key === 'preset') ? el.value : Number(el.value) } })), opts);
}
for (const key of ['cinematic','events'] as const) {
  document.getElementById(key)!.addEventListener('change', e => setSettings(applyProperties(settings, { [key]: { value: (e.target as HTMLInputElement).checked } })), opts);
}
document.getElementById('hud-toggle')!.addEventListener('change', e => setSettings({ ...settings, hud: (e.target as HTMLInputElement).checked }), opts);
document.getElementById('pause')!.addEventListener('click', () => { localPaused = !localPaused; previous = 0; dirty = true; syncControls(); schedule(); }, opts);
document.getElementById('reset')!.addEventListener('click', () => { activeTime = 0; time = 0; setSettings({ ...defaults, fps: settings.fps }); }, opts);
function dispose() {
  disposed = true; cancelAnimationFrame(frame); events.abort(); unbind();
  resources?.material.dispose(); resources?.geometry.dispose(); resources?.grain.dispose(); resources?.rays.dispose(); renderer?.dispose();
}
window.addEventListener('pagehide', e => { if (!e.persisted) dispose(); }, opts);
syncControls(); init();
