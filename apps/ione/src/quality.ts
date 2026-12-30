import {art} from './layout.ts';
import {adaptiveBudgets} from '../../../packages/core/src/adaptive.ts';
export const qualityModes=['eco','balanced','adaptive','native'] as const;
export type QualityMode=typeof qualityModes[number];
export const defaultQuality:QualityMode='balanced';
export const qualityBudgets={eco:756_000,balanced:2_100_000,native:10_500_000} as const;
export const isQualityMode=(v:unknown):v is QualityMode=>qualityModes.includes(v as QualityMode);
export interface RenderSize {width:number;height:number}
const positive=(v:number,fallback=1)=>Number.isFinite(v)&&v>0?v:fallback;
// Physical pixel density is independent from the art-space coordinates. The
// entire artwork is rendered (including any cropped margins) within a cap.
export function renderSize(scale:number,dpr:number,quality:QualityMode,adaptiveLevel=0,maxDimension=8192,sceneWidth=art.width):RenderSize{
  const level=Number.isFinite(adaptiveLevel)?Math.max(0,Math.min(adaptiveBudgets.length-1,Math.floor(adaptiveLevel))):0;
  const budget=quality==='adaptive'?adaptiveBudgets[level]:qualityBudgets[quality];
  const requested=positive(scale)*Math.min(2,positive(dpr));
  const width=positive(sceneWidth,art.width);
  const factor=Math.min(requested,Math.sqrt(budget/(width*art.height)),positive(maxDimension)/Math.max(width,art.height));
  return {width:Math.max(1,Math.floor(width*factor)),height:Math.max(1,Math.floor(art.height*factor))};
}
// Canvas dust/glow is deliberately soft: even Native does not need an
// additional full-resolution 4K RGBA framebuffer for these sparse effects.
export function overlaySize(scale:number,dpr:number,quality:QualityMode,level=0,sceneWidth=art.width):RenderSize{
  return renderSize(scale,dpr,quality==='native'?'balanced':quality,level,8192,sceneWidth);
}
