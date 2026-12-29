type RGB = readonly [number, number, number];
interface Palette {
  primary: RGB;
  secondary: RGB;
  highlights: RGB;
  halo: RGB;
  dust: RGB;
  base: RGB;
  nebula: RGB;
}
export const palettes = {
  original: {primary:[.93,.038,.244],secondary:[.65,.56,.27],highlights:[.3,.55,.65],halo:[.16,.004,.034],dust:[.48,.35,.56],base:[.023,.012,.027],nebula:[1,1,1]},
  horizon: {primary:[.58,.63,.73],secondary:[.55,.55,.58],highlights:[.62,.65,.72],halo:[.074,.083,.1],dust:[.48,.52,.65],base:[.009,.012,.018],nebula:[.42,.48,.62]},
  redshift: {primary:[1,.048,.015],secondary:[.78,.24,.07],highlights:[.65,.38,.24],halo:[.21,.009,.003],dust:[.62,.31,.28],base:[.021,.008,.009],nebula:[1.18,.36,.24]},
  amber: {primary:[.99,.37,.045],secondary:[.72,.65,.35],highlights:[.44,.58,.72],halo:[.17,.062,.008],dust:[.62,.5,.33],base:[.018,.011,.008],nebula:[1.08,.61,.33]},
} as const satisfies Record<string, Palette>;
export type Preset = keyof typeof palettes;
export function isPreset(value: unknown): value is Preset {
  return typeof value === 'string' && Object.hasOwn(palettes, value);
}
