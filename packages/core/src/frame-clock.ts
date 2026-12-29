/**
 * Render against a phase-aligned deadline rather than the most recent RAF.
 * No catch-up draws; simulation time does not jump across a long interruption.
 */
export class FrameClock {
  private deadline: number | undefined;
  private previous: number | undefined;
  reset() { this.deadline = this.previous = undefined; }
  tick(now: number, fps: number) {
    const period = 1000 / Math.max(1, Math.min(120, fps));
    if (this.deadline !== undefined && now < this.deadline - .8) return;
    const interval = this.previous === undefined ? 0 : Math.max(0, now - this.previous);
    const gap = interval > Math.max(45, period * 2.5);
    const dt = Math.min(100, gap ? period : Math.min(interval, period * 2)) / 1000;
    // Preserve fractional refresh-rate phase. Missed deadlines are skipped.
    if (this.deadline === undefined) this.deadline = now + period;
    else this.deadline += (Math.max(0, Math.floor((now - this.deadline) / period)) + 1) * period;
    this.previous = now;
    return { interval, dt, gap };
  }
}
