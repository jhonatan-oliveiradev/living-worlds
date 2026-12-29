// Deterministic ambient clock: the wall clock never drives the character directly.
export function blinkEnvelope(time:number):number {
  const cycle=7.8;
  const p=((time%cycle)+cycle)%cycle;
  const envelope=(center:number)=>Math.max(0,1-Math.abs(p-center)/.115);
  return Math.max(envelope(2.8),envelope(6.85)*.9);
}
export function clamp01(n:number){return Math.max(0,Math.min(1,n));}

// Character attention has its own simulation clock. A celestial event temporarily
// interrupts the ambient reading cycle; smooth envelopes avoid snapping.
export type AttentionMode = 'observing'|'reading'|'returning'|'celestial';
export interface AttentionPose { reading:number; celestial:number; transitionBlink:number; mode:AttentionMode }
const smooth=(n:number)=>{const x=clamp01(n);return x*x*(3-2*x);};
const readingStart=5,readingHold=9,readingTransition=1.2,readingPeriod=37;
export function attentionAt(time:number, enabled=true, manualReading?:number, celestialStart?:number):AttentionPose {
  if(!enabled||!Number.isFinite(time))return {reading:0,celestial:0,transitionBlink:0,mode:'observing'};
  const phase=manualReading!==undefined&&time>=manualReading?time-manualReading+readingStart:time;
  const cycle=((phase%readingPeriod)+readingPeriod)%readingPeriod;
  const elapsed=cycle-readingStart;
  const duration=readingHold+readingTransition*2;
  let reading=0;
  let transitionBlink=0;
  if(elapsed>=0&&elapsed<duration){
    reading=smooth(elapsed/readingTransition)*smooth((duration-elapsed)/readingTransition);
    const blinkAt=(center:number)=>Math.max(0,1-Math.abs(elapsed-center)/.14);
    transitionBlink=Math.max(blinkAt(readingTransition*.48),blinkAt(duration-readingTransition*.48));
  }
  const since=celestialStart===undefined?Infinity:time-celestialStart;
  const celestial=since>=0&&since<4.6?smooth(since/.65)*smooth((4.6-since)/1.2):0;
  // An astronomical event briefly takes precedence over reading.
  reading*=1-celestial;
  const mode:AttentionMode=celestial>.05?'celestial':reading>.95?'reading':reading>.05?(elapsed>readingHold+readingTransition?'returning':'reading'):'observing';
  return {reading,celestial,transitionBlink:transitionBlink*(1-celestial),mode};
}
