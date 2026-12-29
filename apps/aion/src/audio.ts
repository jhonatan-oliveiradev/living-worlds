export type Bands = [number, number, number];
const silence = (): Bands => [0, 0, 0];

/** Wallpaper Engine supplies 64 bins per stereo channel. Broad artistic bands, not calibrated Hz. */
export function spectrum(samples: unknown): Bands {
  if (!Array.isArray(samples) || samples.length !== 128) return silence();
  const band = (from: number, to: number) => {
    let sum = 0;
    for (let i = from; i < to; i++) {
      for (const n of [samples[i], samples[i + 64]]) {
        if (typeof n === 'number' && Number.isFinite(n)) sum += Math.min(1, Math.max(0, n)) ** 2;
      }
    }
    return Math.min(1, Math.sqrt(sum / ((to - from) * 2)));
  };
  return [band(0, 8), band(8, 32), band(32, 64)];
}
export class AudioEnvelope {
  private target: Bands = silence();
  private current: Bands = silence();
  private received = -Infinity;
  push(samples: unknown, now: number) { this.target = spectrum(samples).map(value => Math.sqrt(value)) as Bands; this.received = now; }
  reset() { this.target = silence(); this.current = silence(); this.received = -Infinity; }
  update(now: number, dt: number, enabled: boolean): Bands {
    if (!enabled) { this.reset(); return this.current; }
    const target = now - this.received > 350 ? silence() : this.target;
    for (let i = 0; i < 3; i++) {
      const tau = target[i] > this.current[i] ? .14 : .65;
      this.current[i] += (target[i] - this.current[i]) * (1 - Math.exp(-Math.max(0, dt) / tau));
    }
    return this.current;
  }
}
