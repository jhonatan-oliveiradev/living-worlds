/** CSS viewport coordinates, not GPU buffer dimensions. CEF may send mouse-only events. */
export function pointerTarget(x: number, y: number, width: number, height: number): { x: number; y: number } | undefined {
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return;
  if (x < 0 || x > width || y < 0 || y > height) return;
  return { x: x / width * 2 - 1, y: 1 - y / height * 2 };
}

/** Bounded parallax in viewport-height units, independent of render quality/aspect. */
export function cursorOffset(x: number, y: number, amount: number) {
  const strength = Math.max(0, Math.min(1, amount / 100));
  return { x: x * .065 * strength, y: y * .045 * strength };
}
