export type HostProperties = Record<string, { value: unknown } | undefined>;
export interface WallpaperListener {
  applyUserProperties(properties: HostProperties): void;
  applyGeneralProperties(properties: HostProperties): void;
  setPaused(paused: boolean): void;
}
export type WallpaperWindow = Window & { wallpaperPropertyListener?: WallpaperListener; wallpaperRegisterAudioListener?: (listener: (samples: number[]) => void) => void };
export function bindWallpaperHost(handler: WallpaperListener, host: WallpaperWindow = window) {
  host.wallpaperPropertyListener = handler;
  return () => { if (host.wallpaperPropertyListener === handler) delete host.wallpaperPropertyListener; };
}
export function numberProperty(properties: HostProperties, key: string, min: number, max: number) {
  const value = properties[key]?.value;
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : undefined;
}

/** Native host only: no microphone permission, playback or browser fallback. */
export function bindWallpaperAudio(listener: (samples: number[]) => void, host: WallpaperWindow = window) {
  let active = true;
  const available = typeof host.wallpaperRegisterAudioListener === 'function';
  if (available) host.wallpaperRegisterAudioListener!(samples => { if (active) listener(samples); });
  return { available, dispose: () => { active = false; } };
}
