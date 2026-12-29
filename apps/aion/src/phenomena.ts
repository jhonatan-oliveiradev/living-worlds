export type PhenomenaMode = 'off' | 'ambient' | 'full';
export const phenomenaModes = ['off','ambient','full'] as const;
export function isPhenomenaMode(value: unknown): value is PhenomenaMode {
  return phenomenaModes.some(mode => mode === value);
}
export type Phenomenon = 'Quiescent' | 'Tidal stream' | 'Bipolar outflow' | 'Lensing echo';
export interface PhenomenaState { stream: number; jet: number; echo: number; echoProgress: number; name: Phenomenon; }
const quiet = (): PhenomenaState => ({stream:0,jet:0,echo:0,echoProgress:0,name:'Quiescent'});
/** Artistic event schedule. All windows have zero slope at the boundaries. */
export function cosmicPhenomena(seconds: number, mode: PhenomenaMode, intensity: number): PhenomenaState {
  const state=quiet();
  if (mode==='off' || !Number.isFinite(seconds) || !Number.isFinite(intensity)) return state;
  const amount=Math.max(0,Math.min(1,intensity));
  if (!amount) return state;
  const phase=Math.max(0,seconds)%300;
  const envelope=(start:number,end:number) => phase>start && phase<end ? Math.sin(Math.PI*(phase-start)/(end-start))**2*amount : 0;
  state.stream=envelope(8,36);
  state.jet=mode==='full' ? envelope(78,106) : 0;
  state.echo=envelope(160,181);
  state.echoProgress=state.echo ? (phase-160)/21 : 0;
  if(state.stream>0) state.name='Tidal stream';
  else if(state.jet>0) state.name='Bipolar outflow';
  else if(state.echo>0) state.name='Lensing echo';
  return state;
}
export function previewPhenomenonTime(mode: PhenomenaMode, current: number) {
  const phase=Math.max(0,current)%300;
  const peaks=mode==='full' ? [22,92,170.5] : [22,170.5];
  return peaks.find(peak=>peak>phase+.1) ?? peaks[0];
}
