// Deterministic ambient clock: the wall clock never drives the character directly.
export function blinkEnvelope(time:number):number {
  const cycle=7.8;
  const p=((time%cycle)+cycle)%cycle;
  const envelope=(center:number)=>Math.max(0,1-Math.abs(p-center)/.115);
  return Math.max(envelope(2.8),envelope(6.85)*.9);
}
export function clamp01(n:number){return Math.max(0,Math.min(1,n));}
