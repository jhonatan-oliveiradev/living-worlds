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
