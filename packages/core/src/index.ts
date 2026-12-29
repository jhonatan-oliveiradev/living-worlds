export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export type Quality = 'eco' | 'balanced' | 'native' | 'adaptive';
const pixelBudget: Record<Quality, number> = { eco: 900_000, balanced: 2_100_000, native: Infinity, adaptive: 2_100_000 };
export function viewport(width: number, height: number, dpr: number, quality: Quality, position: number, scale: number, maxSize = 16384, adaptiveBudget = 2_100_000) {
  const w = Math.max(1, width), h = Math.max(1, height);
  const ratio = Math.min(Math.max(1, dpr), Math.sqrt((quality === 'adaptive' ? clamp(adaptiveBudget, 756_000, 2_100_000) : pixelBudget[quality]) / (w * h)), maxSize / w, maxSize / h);
  const renderWidth = Math.max(1, Math.floor(w * ratio));
  const renderHeight = Math.max(1, Math.floor(h * ratio));
  return { width: renderWidth, height: renderHeight, centerX: renderWidth * position, centerY: renderHeight * .5,
    radius: Math.min(renderWidth * .19, renderHeight * .155) * scale };
}

export function frameDue(now: number, last: number, fps: number) {
  return now - last >= 1000 / clamp(fps, 1, 120) - .8;
}
export { AdaptiveQuality, adaptiveBudgets } from './adaptive.ts';
export { FrameClock } from './frame-clock.ts';
