/** Stateless cinematic path. Seconds refer to active playback, never wall time. */
export function cinematicPose(seconds: number, enabled: boolean) {
  if (!enabled) return { x: 0, y: 0, zoom: 1, roll: 0 };
  const t = ((Math.max(0, seconds) % 180) / 180) * Math.PI * 2;
  return {
    x: .025 * Math.sin(t),
    y: .017 * Math.sin(2 * t),
    zoom: 1 + .075 * (1 - Math.cos(t)) / 2,
    roll: .035 * Math.sin(t),
  };
}

/** A quiet, deterministic 24-second accretion pulse every six active minutes.
 *  A continuous envelope avoids flashes, cuts and dependency on system time. */
export function cosmicPulse(seconds: number, enabled: boolean) {
  if (!enabled) return 0;
  const phase = (Math.max(0, seconds) + 120) % 360;
  if (phase < 336) return 0;
  return .38 * Math.sin(Math.PI * (phase - 336) / 24) ** 2;
}
