import * as T from 'three';

// Adapted from portfolio-2025/src/components/singularity.js (see docs).
export function grainTexture() {
  const data = new Uint8Array(512 * 512);
  let seed = 117;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const tex = new T.DataTexture(data, 512, 512, T.RedFormat, T.UnsignedByteType);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
// Integrate Schwarzschild null geodesics in units of Rs. This is a visual lookup,
// not a relativistic simulation of the entire scene.
export function geodesics() {
  const W = 4096, H = 768, data = new Uint16Array(W * H), step = 2 * Math.PI / H;
  const saturated = T.DataUtils.toHalfFloat(1);
  for (let i = 0; i < W; i++) {
    let u = 0, v = 1 / (2.598076211 * (i + .5) * 7 / W);
    for (let j = 0; j < H; j++) {
      data[j * W + i] = T.DataUtils.toHalfFloat(Math.min(1, Math.max(0, u + step * v * .5) * 2.5));
      v += step * u * (1.5 * u - 1); u += step * v;
      if (u > 1) { for (let k = j + 1; k < H; k++) data[k * W + i] = saturated; break; }
      if (u < 0) break;
    }
  }
  const tex = new T.DataTexture(data, W, H, T.RedFormat, T.HalfFloatType);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
