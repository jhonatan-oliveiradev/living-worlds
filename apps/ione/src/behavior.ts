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
export const readingTransition=1.55;
const readingStart=5,readingHold=8.3,readingPeriod=37;
const poseEase=(n:number)=>{const x=clamp01(n);return x*x*x*(x*(x*6-15)+10);};
function readingElapsed(time:number,manualReading?:number):number {
  const phase=manualReading!==undefined&&time>=manualReading?time-manualReading+readingStart:time;
  const cycle=((phase%readingPeriod)+readingPeriod)%readingPeriod;
  return cycle-readingStart;
}
export function attentionAt(time:number, enabled=true, manualReading?:number, celestialStart?:number):AttentionPose {
  if(!enabled||!Number.isFinite(time))return {reading:0,celestial:0,transitionBlink:0,mode:'observing'};
  const elapsed=readingElapsed(time,manualReading);
  const duration=readingHold+readingTransition*2;
  let reading=0;
  let transitionBlink=0;
  if(elapsed>=0&&elapsed<duration){
    reading=poseEase(elapsed/readingTransition)*poseEase((duration-elapsed)/readingTransition);
    const blinkAt=(center:number)=>1-smooth((Math.abs(elapsed-center)-.035)/.135);
    transitionBlink=Math.max(blinkAt(readingTransition*.50),blinkAt(duration-readingTransition*.50));
  }
  const since=celestialStart===undefined?Infinity:time-celestialStart;
  const celestial=since>=0&&since<4.6?poseEase(since/1.0)*poseEase((4.6-since)/1.4):0;
  // An astronomical event briefly takes precedence over reading.
  reading*=1-celestial;
  const mode:AttentionMode=celestial>.05?'celestial':reading>.95?'reading':reading>.05?(elapsed>readingHold+readingTransition?'returning':'reading'):'observing';
  return {reading,celestial,transitionBlink:transitionBlink*(1-celestial),mode};
}


// A single leaf turns during the stable reading hold, with grip anticipation
// and settling. A meteor that begins before the gesture may suppress it;
// one that arrives after the gesture begins cannot strand the leaf in mid-air.
export interface PagePose {progress:number;grip:number;active:boolean}
const pageIdle:PagePose={progress:0,grip:0,active:false};
export const pageTiming={start:4,anticipation:.45,flip:1.65,settle:.60} as const;
export function pageTurnAt(time:number,enabled=true,manualReading?:number,celestialStart?:number):PagePose {
  if(!enabled||!Number.isFinite(time))return pageIdle;
  const elapsed=readingElapsed(time,manualReading)-pageTiming.start;
  const total=pageTiming.anticipation+pageTiming.flip+pageTiming.settle;
  if(elapsed<0||elapsed>=total)return pageIdle;
  const start=time-elapsed;
  if(celestialStart!==undefined&&celestialStart<=start&&start-celestialStart<4.6)return pageIdle;
  return {
    progress:smooth((elapsed-pageTiming.anticipation)/pageTiming.flip),
    grip:smooth(elapsed/pageTiming.anticipation)*smooth((total-elapsed)/pageTiming.settle),
    active:true
  };
}

// Sleeping companion: infrequent, independent dream gestures. The shared world
// clock pauses these along with the rest of the observatory.
export interface CompanionPose {ear:number;tail:number}
function pulse(time:number,period:number,offset:number,duration:number):number {
  const phase=((time%period)+period)%period-offset;
  if(phase<=0||phase>=duration)return 0;
  return Math.sin(Math.PI*phase/duration);
}
export function companionPoseAt(worldTime:number,environment:number,enabled=true):CompanionPose {
  if(!enabled||!Number.isFinite(worldTime)||!Number.isFinite(environment)||environment<=0)return {ear:0,tail:0};
  const strength=clamp01(environment);
  // Two short ear flicks, one slower tail-tip movement.
  return {
    ear:strength*(pulse(worldTime,17,3.8,.25)-.65*pulse(worldTime,17,4.13,.29)),
    tail:strength*pulse(worldTime,29,10,1.8)
  };
}

// Slow, character-specific secondary motion. All channels use existing
// simulation clocks and preserve the reading/page/celestial choreography.
export interface LivingCharacterPose {breath:number;companionAttention:number;blink:number;light:number}
export function livingCharacterAt(time:number,worldTime:number,motion:number,environment:number,attention:AttentionPose,companion:boolean,attentionEnabled:boolean,cosmicOpacity:number):LivingCharacterPose {
  if(!Number.isFinite(time)||!Number.isFinite(worldTime))return {breath:0,companionAttention:0,blink:0,light:0};
  const m=clamp01(motion), e=clamp01(environment);
  // A slow inhale/exhale with a tiny offset in its rhythm; no body translation.
  const breath=m*(.82*Math.sin(time*.99)+.18*Math.sin(time*1.98-.8));
  // The tail's dream twitch occasionally draws her attention to the rug.
  // Fade out if a book or astronomical event already owns her attention.
  const phase=((worldTime%58)+58)%58-10.45;
  const notice=phase>0&&phase<3.6?poseEase(phase/1.1)*poseEase((3.6-phase)/1.25):0;
  const companionAttention=companion&&attentionEnabled&&m>0&&e>0?notice*(1-attention.reading)*(1-attention.celestial):0;
  // Infrequent longer restful eyelid closure, rather than a new facial cel.
  const blinkPhase=((time%43)+43)%43-22;
  const slowBlink=blinkPhase>0&&blinkPhase<.68?poseEase(blinkPhase/.20)*poseEase((.68-blinkPhase)/.28):0;
  const blink=m>0?Math.max(blinkEnvelope(time),attention.transitionBlink,slowBlink):0;
  // Low-amplitude violet bounce from the scene; never coupled to microphone input.
  const light=e*clamp01(.13+.08*Math.sin(worldTime*.83)+.65*clamp01(cosmicOpacity));
  return {breath,companionAttention,blink,light};
}
