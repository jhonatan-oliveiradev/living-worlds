// Wallpaper Engine Web supplies 64 frequency bins per channel (left, right).
// Broad artistic bass/mid/treble bands; no microphone or audio playback.
export type Bands = [number,number,number];
export type AudioZones = [number,number,number,number];
const zero=():Bands=>[0,0,0];
const clamp=(value:number)=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;
export const audioDefaults={audioSensitivity:70,audioStrength:85,dressAudio:100,skyAudio:65,starAudio:85,ambientAudio:55} as const;
export type AudioControl=keyof typeof audioDefaults;
export type AudioControls=Record<AudioControl,number>;
export const audioControls=Object.keys(audioDefaults) as AudioControl[];
export function readSpectrum(samples:unknown):Bands|undefined{
  if(!Array.isArray(samples)||samples.length!==128||!samples.some(v=>typeof v==='number'&&Number.isFinite(v)))return undefined;
  const band=(from:number,to:number)=>{
    let sum=0;
    for(let i=from;i<to;i++)for(const v of [samples[i],samples[i+64]])sum+=clamp(typeof v==='number'?v:0)**2;
    return Math.sqrt(sum/((to-from)*2));
  };
  return [band(0,8),band(8,32),band(32,64)];
}
export class AudioEnvelope{
  raw:Bands=zero();
  current:Bands=zero();
  pulse=0;
  received=-Infinity;
  private reference=.025;
  private baseline=0;
  push(samples:unknown,now:number){
    const bands=readSpectrum(samples);
    if(!bands||!Number.isFinite(now))return false;
    const dt=Math.max(0,Math.min(8,(now-this.received)/1000));
    this.reference=Math.max(.025,...bands,this.reference*Math.exp(-dt/5));
    this.raw=bands;this.received=now;
    return true;
  }
  reset(){this.raw=zero();this.current=zero();this.pulse=0;this.baseline=0;this.received=-Infinity;this.reference=.025;}
  update(now:number,dt:number,sensitivity:number,enabled:boolean){
    if(!enabled){this.reset();return this.current;}
    const stale=now-this.received>350;
    if(stale)this.raw=zero();
    const gain=clamp(sensitivity)*2.4;
    const weights=[1,1.35,1.85];
    const step=Math.max(0,Math.min(.12,Number.isFinite(dt)?dt:0));
    for(let i=0;i<3;i++){
      const target=stale?0:Math.pow(clamp((this.raw[i]-.0015)/this.reference*gain*weights[i]),.62);
      const tau=target>this.current[i]?[.075,.12,.10][i]:[.26,.33,.23][i];
      this.current[i]+=(target-this.current[i])*(1-Math.exp(-step/tau));
      if(this.current[i]<.0001)this.current[i]=0;
    }
    this.baseline+=(this.current[0]-this.baseline)*(1-Math.exp(-step/.65));
    const attack=clamp((this.current[0]-this.baseline)*2.3);
    this.pulse+=(attack-this.pulse)*(1-Math.exp(-step/(attack>this.pulse?.055:.20)));
    if(this.pulse<.0001)this.pulse=0;
    return this.current;
  }
}
export function previewBands(level:number,mode:string):Bands{
  const v=clamp(level);
  return mode==='bass'?[v,0,0]:mode==='mid'?[0,v,0]:mode==='treble'?[0,0,v]:[v,v*.76,v*.60];
}
export function zoneGains(controls:AudioControls,enabled:boolean):AudioZones{
  const master=enabled?clamp(controls.audioStrength/100):0;
  return [controls.dressAudio,controls.skyAudio,controls.starAudio,controls.ambientAudio].map(v=>master*clamp(v/100)) as AudioZones;
}
export function bandStatus(bands:Bands){return bands.map(v=>(v*100).toFixed(1)).join(' / ');}
