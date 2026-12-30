export const art = { width:1817, height:866 };
// The new west wing is registered in the original art coordinate system.
// Its rightmost pixels overlap the original left column for a narrow join.
export const panorama = { width:1280, overlap:70 };
const positive=(v:number)=>Number.isFinite(v)&&v>0?v:1;
export function fitScene(w:number,h:number,overscan=1.035) {
  return Math.max(positive(w)/art.width,positive(h)/art.height)*overscan;
}
export function ease(current:number,target:number,dt:number,speed=5) {
  return current+(target-current)*(1-Math.exp(-Math.max(0,dt)*speed));
}
export const framingModes=['auto','fit','fill'] as const;
export type FramingMode=typeof framingModes[number];
export const isFramingMode=(v:unknown):v is FramingMode=>framingModes.includes(v as FramingMode);
export interface SceneFraming {scale:number;wide:boolean;backdrop:boolean;fitAxis:'x'|'y'|'none';offsetX:number;driftX:number;driftY:number;extension:number}
// Wide displays reveal real painted architecture, not a zoom or a blurred
// copy. Allocate the extra view to the left, preserving Ione and the cat.
export function sceneFraming(w:number,h:number,mode:FramingMode='auto'):SceneFraming{
  const width=positive(w),height=positive(h),ratio=width/height,artRatio=art.width/art.height;
  const wide=ratio>artRatio;
  const needed=Math.max(0,ratio*art.height-art.width);
  if(mode!=='fill'&&wide&&needed<=panorama.width){
    const scale=height/art.height;
    return {scale,wide,backdrop:false,fitAxis:'none',offsetX:needed*scale/2,driftX:0,driftY:0,extension:needed};
  }
  // Portrait or beyond the supported panorama: retain the conservative fit
  // option. Explicit Fill is still available as a deliberate cropped view.
  const fit=mode==='fit'||(mode==='auto'&&(wide||ratio<1.5));
  const scale=fit?Math.min(width/art.width,height/art.height):fitScene(width,height,mode==='auto'?1.02:1.035);
  const extraX=Math.max(0,art.width*scale-width);
  const extraY=Math.max(0,art.height*scale-height);
  const fitAxis=fit?(ratio>artRatio?'x':ratio<artRatio?'y':'none'):'none';
  const offsetX=fit?0:-extraX*.35;
  return {scale,wide,backdrop:fit&&fitAxis!=='none',fitAxis,offsetX,extension:0,
    driftX:fit?0:Math.min(8,extraX*.15),
    driftY:fit?0:Math.min(5,extraY*.5)};
}
