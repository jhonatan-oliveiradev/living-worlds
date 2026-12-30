// Scene events use simulation time, not wall time; they freeze alongside the wallpaper.
export const meteorDuration = 1.8;
const meteorInterval = 73;
const firstMeteor = 18;
export interface Meteor { progress: number; opacity: number }
export function meteorAt(time: number, enabled = true, manualStart?: number): Meteor {
  if (!enabled || !Number.isFinite(time)) return {progress:0,opacity:0};
  const elapsed = manualStart !== undefined && time >= manualStart && time < manualStart + meteorDuration
    ? time - manualStart
    : time >= firstMeteor ? (time-firstMeteor)%meteorInterval : -1;
  if (elapsed < 0 || elapsed >= meteorDuration) return {progress:0,opacity:0};
  const p=elapsed/meteorDuration;
  const envelope=Math.min(1,p*8,(1-p)*5);
  return {progress:p,opacity:envelope*envelope*(3-2*envelope)};
}
export function advanceEnvironment(time:number, dt:number, speed:number):number {
  return time+Math.max(0,Math.min(.1,dt))*Math.max(0,Math.min(1,speed));
}

// A repeatable observatory calendar, deliberately sparse. The numeric codes are
// also the shader's event selector; only one large event may own the sky at once.
export const cosmicKinds = ['shower','aurora','constellation','aion'] as const;
export type CosmicKind=typeof cosmicKinds[number];
export type CosmicTrigger={kind:CosmicKind;start:number};
export type CosmicPose={kind:CosmicKind|null;code:number;progress:number;opacity:number};
export const cosmicSchedule:ReadonlyArray<{kind:CosmicKind;start:number;duration:number}>=[
  {kind:'shower',start:48,duration:11},
  {kind:'aurora',start:145,duration:25},
  {kind:'constellation',start:260,duration:18},
  {kind:'aion',start:420,duration:16}
];
const idle:CosmicPose={kind:null,code:0,progress:0,opacity:0};
const smooth01=(n:number)=>{const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x);};
export function cosmicAt(time:number,enabled=true,manual?:CosmicTrigger):CosmicPose {
  if(!enabled||!Number.isFinite(time)||time<0)return idle;
  const phase=time%600;
  const requested=manual&&cosmicSchedule.find(e=>e.kind===manual.kind);
  const event=requested&&manual&&time>=manual.start&&time<manual.start+requested.duration
    ? {...requested,elapsed:time-manual.start}
    : cosmicSchedule.map(e=>({...e,elapsed:phase-e.start})).find(e=>e.elapsed>=0&&e.elapsed<e.duration);
  if(!event)return idle;
  const p=event.elapsed/event.duration;
  const opacity=smooth01(p/.18)*smooth01((1-p)/.25);
  return {kind:event.kind,code:cosmicKinds.indexOf(event.kind)+1,progress:p,opacity};
}
