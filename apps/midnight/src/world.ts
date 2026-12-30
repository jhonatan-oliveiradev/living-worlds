// Midnight Protocol: deterministic simulation primitives, independent of rendering.
export type Point = Readonly<{x:number;y:number}>;
export type CatState = 'observe'|'settle'|'sleep'|'wake'|'stretch';
export interface CatMoment {state:CatState;progress:number;secondsRemaining:number}
const phases: ReadonlyArray<{state:CatState; min:number; max:number}> = [
  {state:'observe',min:35,max:95}, {state:'settle',min:3,max:5},
  {state:'sleep',min:120,max:300}, {state:'wake',min:3,max:5},
  {state:'stretch',min:4,max:7},
];
export function seededRandom(seed:number):()=>number {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
export class CatCycle {
  private index=0;
  private elapsed=0;
  private duration:number;
  private readonly random:()=>number;
  constructor(seed=3003) {this.random=seededRandom(seed);this.duration=this.nextDuration();}
  private nextDuration(){const p=phases[this.index];return p.min+(p.max-p.min)*this.random();}
  // A suspended host never skips poses or jumps across an idle cycle.
  advance(dt:number,paused=false):CatMoment {
    this.elapsed+=paused||!Number.isFinite(dt)?0:Math.max(0,Math.min(dt,.1));
    if(this.elapsed>=this.duration){
      this.elapsed-=this.duration;
      this.index=(this.index+1)%phases.length;
      this.duration=this.nextDuration();
    }
    return this.current();
  }
  current():CatMoment {return {state:phases[this.index].state,progress:this.elapsed/this.duration,secondsRemaining:this.duration-this.elapsed};}
}
export interface RouteSample extends Point {angle:number}
export function createRoute(points:readonly Point[]) {
  if(points.length<2||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw new Error('Invalid route');
  const segments=points.slice(1).map((b,i)=>{const a=points[i];const length=Math.hypot(b.x-a.x,b.y-a.y);return {a,b,length};}).filter(s=>s.length>0);
  const length=segments.reduce((a,s)=>a+s.length,0);
  if(!length||!Number.isFinite(length))throw new Error('Route must have finite positive length');
  function at(distance:number):RouteSample {
    let remaining=Number.isFinite(distance)?Math.max(0,Math.min(distance,length)):0;
    for(const [i,s] of segments.entries()){
      if(remaining<=s.length||i===segments.length-1){
        const t=remaining/s.length;
        return {x:s.a.x+(s.b.x-s.a.x)*t,y:s.a.y+(s.b.y-s.a.y)*t,angle:Math.atan2(s.b.y-s.a.y,s.b.x-s.a.x)};
      }
      remaining-=s.length;
    }
    throw new Error('Invalid route sample');
  }
  return {length,at};
}
// Each car has its own route distance, keeping wagons aligned on curves.
export function trainCars(route:ReturnType<typeof createRoute>,headDistance:number,count:number,spacing:number){
  if(!Number.isFinite(headDistance)||!Number.isFinite(spacing)||spacing<=0||!Number.isInteger(count)||count<1||count>32)return [];
  return Array.from({length:count},(_,i)=>{
    const distance=headDistance-i*spacing;
    return distance>=0&&distance<=route.length?{index:i,...route.at(distance)}:null;
  }).filter((v):v is NonNullable<typeof v>=>v!==null);
}
// The renderer will integrate this bounded dt with the shared FrameClock.
export function advanceDistance(distance:number,speed:number,dt:number,paused=false){
  if(!Number.isFinite(distance))return 0;
  if(paused||!Number.isFinite(speed)||!Number.isFinite(dt))return distance;
  return distance+Math.max(0,speed)*Math.max(0,Math.min(.1,dt));
}
