import {art} from './layout.ts';
export interface ScenePointer {x:number;y:number;active:boolean}
export function scenePointer(clientX:number,clientY:number,rect:{left:number;top:number;width:number;height:number},extension=0):ScenePointer {
  if(![clientX,clientY,rect.left,rect.top,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return {x:0,y:0,active:false};
  const x=(clientX-rect.left)/rect.width,y=(clientY-rect.top)/rect.height;
  return {x:x*art.width,y:y*art.height,active:x>=-Math.max(0,extension)/art.width&&x<=1&&y>=0&&y<=1};
}
export function cursorField(distance:number,strength:number,activity:number):number {
  if(![distance,strength,activity].every(Number.isFinite)||distance<0)return 0;
  const f=Math.max(0,1-distance/145);
  return f*f*(3-2*f)*Math.max(0,Math.min(1,strength))*Math.max(0,Math.min(1,activity));
}
// Wind is deliberately low frequency; its shared phase connects cloth and room motes.
export function breeze(t:number):number {return .62*Math.sin(t*.43)+.38*Math.sin(t*.91+1.2);}
