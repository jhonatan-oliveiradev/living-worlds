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
/** Low-level capture is common. A shared slow reference preserves relative band energy
 * while avoiding division by silence or over-amplifying the noise floor. */
export class AudioEnvelope {
  private target: Bands = silence();
  private current: Bands = silence();
  private received = -Infinity;
  private reference = .035;
  private baseline = 0;
  private transient = 0;
  raw: Bands = silence();
  get pulse() { return this.transient; }
  push(samples: unknown, now: number) {
    this.raw = spectrum(samples);
    const elapsed = Math.max(0, Math.min(8, (now - this.received) / 1000));
    this.reference = Math.max(.035, ...this.raw, this.reference * Math.exp(-elapsed / 6));
    this.target = this.raw.map(value => Math.pow(Math.min(1, Math.max(0, value - .0015) / this.reference), .60)) as Bands;
    this.received = now;
  }
  reset() {
    this.target = silence(); this.current = silence(); this.raw = silence();
    this.received = -Infinity; this.reference = .035; this.baseline = this.transient = 0;
  }
  update(now: number, dt: number, enabled: boolean): Bands {
    if (!enabled) { this.reset(); return this.current; }
    const stale = now - this.received > 350;
    if (stale) this.raw = silence();
    const target = stale ? silence() : this.target;
    for (let i = 0; i < 3; i++) {
      const tau = target[i] > this.current[i] ? .075 : .28;
      this.current[i] += (target[i] - this.current[i]) * (1 - Math.exp(-Math.max(0, dt) / tau));
    }
    this.baseline += (this.current[0] - this.baseline) * (1 - Math.exp(-Math.max(0, dt) / .65));
    const attack = Math.min(1, Math.max(0, (this.current[0] - this.baseline) * 2.4));
    this.transient += (attack - this.transient) * (1 - Math.exp(-Math.max(0, dt) / (attack > this.transient ? .05 : .20)));
    return this.current;
  }
}
