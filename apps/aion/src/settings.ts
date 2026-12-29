import { numberProperty, type HostProperties } from '@living-worlds/wallpaper-bridge';
import type { Quality } from '@living-worlds/core';
export interface Settings { speed: number; gravity: number; tilt: number; heat: number; emission: number; scale: number; position: number; quality: Quality; hud: boolean; fps: number; }
export const defaults: Settings = { speed: 70, gravity: 100, tilt: 16, heat: 0, emission: 100, scale: 100, position: 58, quality: 'balanced', hud: false, fps: 60 };
export function applyProperties(current: Settings, properties: HostProperties): Settings {
  const next = { ...current };
  const ranges = { speed: [0, 200], gravity: [65, 145], tilt: [10, 85], heat: [-100, 100], emission: [0, 250], scale: [60, 150], position: [25, 75] } as const;
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const [min, max] = ranges[key]; const value = numberProperty(properties, key, min, max);
    if (value !== undefined) next[key] = value;
  }
  const q = properties.quality?.value;
  if (q === 'eco' || q === 'balanced' || q === 'native') next.quality = q;
  if (typeof properties.hud?.value === 'boolean') next.hud = properties.hud.value;
  return next;
}
