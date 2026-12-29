export const art = { width:1817, height:866 };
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
export interface SceneFraming {scale:number;wide:boolean;backdrop:boolean;fitAxis:'x'|'y'|'none';offsetX:number;driftX:number;driftY:number}
// Auto protects the head, boots and cat. 16:9 crops preferentially from the
// empty left side; wide/portrait screens preserve the artwork with extension.
export function sceneFraming(w:number,h:number,mode:FramingMode='auto'):SceneFraming{
  const width=positive(w),height=positive(h),ratio=width/height,artRatio=art.width/art.height;
  const wide=ratio>artRatio;
  const fit=mode==='fit'||(mode==='auto'&&(wide||ratio<1.5));
  const scale=fit?Math.min(width/art.width,height/art.height):fitScene(width,height,mode==='auto'?1.02:1.035);
  const extraX=Math.max(0,art.width*scale-width);
  const extraY=Math.max(0,art.height*scale-height);
  const fitAxis=fit?(ratio>artRatio?'x':ratio<artRatio?'y':'none'):'none';
  const offsetX=fit?0:-extraX*.35;
  return {scale,wide,backdrop:fit&&fitAxis!=='none',fitAxis,offsetX,
    driftX:fit?0:Math.min(8,extraX*.15),
    driftY:fit?0:Math.min(5,extraY*.5)};
}
