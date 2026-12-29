import { numberProperty, type HostProperties } from '@living-worlds/wallpaper-bridge';
import type { Quality } from '@living-worlds/core';
import { isPhenomenaMode, type PhenomenaMode } from './phenomena.ts';
import { isPreset, type Preset } from './palette.ts';
export interface Settings { speed: number; gravity: number; tilt: number; heat: number; emission: number; scale: number; position: number; quality: Quality; hud: boolean; fps: number; preset: Preset; cinematic: boolean; background: number; events: boolean; intensity: number; cursor: number; diagnostics: boolean; audio: boolean; audioStrength: number; exposure: number; cursorField: number; phenomena: PhenomenaMode; phenomenaIntensity: number; }
export const defaults: Settings = { speed: 70, gravity: 100, tilt: 16, heat: 0, emission: 100, scale: 100, position: 58, quality: 'balanced', hud: false, fps: 60, preset: 'original', cinematic: true, background: 65, events: true, intensity: 100, cursor: 75, diagnostics: false, audio: false, audioStrength: 65, exposure: 100, cursorField: 0, phenomena: 'off', phenomenaIntensity: 65 };
export function applyProperties(current: Settings, properties: HostProperties): Settings {
  const next = { ...current };
  const ranges = { speed: [0, 200], gravity: [65, 145], tilt: [10, 85], heat: [-100, 100], emission: [0, 250], scale: [60, 150], position: [25, 75], background: [0, 100], intensity: [20, 150], cursor: [0, 100], audioStrength: [0, 100], exposure: [50, 150], cursorField: [0, 100], phenomenaIntensity: [0, 100] } as const;
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const [min, max] = ranges[key]; const value = numberProperty(properties, key, min, max);
    if (value !== undefined) next[key] = value;
  }
  if (isPhenomenaMode(properties.phenomena?.value)) next.phenomena = properties.phenomena.value;
  const q = properties.quality?.value;
  if (q === 'eco' || q === 'balanced' || q === 'native' || q === 'adaptive') next.quality = q;
  if (typeof properties.hud?.value === 'boolean') next.hud = properties.hud.value;
  if (isPreset(properties.preset?.value)) next.preset = properties.preset.value;
  for (const key of ['cinematic','events','diagnostics','audio'] as const) {
    if (typeof properties[key]?.value === 'boolean') next[key] = properties[key].value;
  }
  return next;
}
