/** Pixel budgets, not DPR multipliers. Never exceed Balanced. */
export const adaptiveBudgets = [2_100_000, 1_575_000, 1_050_000, 756_000] as const;
export class AdaptiveQuality {
  level = 0;
  private bad = 0;
  private good = 0;
  private warmup = 2000;
  reset(restore = false) {
    this.bad = this.good = 0; this.warmup = 2000;
    if (restore) this.level = 0;
  }
  sample(interval: number, fps: number): boolean {
    if (!Number.isFinite(interval) || interval <= 0) return false;
    // Treat long suspension as a discontinuity, not GPU pressure.
    if (interval > 1000) { this.reset(); return false; }
    if (this.warmup > 0) { this.warmup -= interval; return false; }
    const target = 1000 / Math.min(60, Math.max(1, fps));
    if (interval > target * 1.45) { this.bad += interval; this.good = 0; }
    else if (interval <= target * 1.18) { this.good += interval; this.bad = 0; }
    else { this.bad = Math.max(0, this.bad - interval); this.good = 0; }
    if (this.bad >= 3000 && this.level < adaptiveBudgets.length - 1) {
      this.level++; this.reset(); return true;
    }
    if (this.good >= 12000 && this.level > 0) {
      this.level--; this.reset(); return true;
    }
    return false;
  }
}
