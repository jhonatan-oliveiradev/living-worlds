// Lighting cues share the existing world clock. Each source has its own
// restrained colour and intensity; no random exposure changes or beat flashes.
export const cinematicDefault=.65;
export type CinemaColor=readonly [number,number,number];
const hues:ReadonlyArray<CinemaColor>=[
  [.40,.32,.92], // ambient / violet
  [.55,.66,1.], // shower / blue-white
  [.20,.83,.66], // aurora / mint
  [.66,.56,1.], // constellation / lavender
  [1.,.17,.30] // AION / crimson
];
const finite01=(value:number)=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;
export interface CinemaCue {color:CinemaColor;event:number;lantern:number}
export function cinemaAt(worldTime:number,environment:number,cosmicKind:number,cosmicOpacity:number,meteorOpacity:number):CinemaCue{
  const t=Number.isFinite(worldTime)?worldTime:0;
  const e=finite01(environment);
  const kind=Number.isInteger(cosmicKind)&&cosmicKind>=1&&cosmicKind<=4?cosmicKind:0;
  const event=kind?finite01(cosmicOpacity):0;
  const meteor=finite01(meteorOpacity)*.32;
  // Priority belongs to the dominant sky event, with continuous colour blending
  // when a short meteor overlaps the beginning or end of a larger event.
  const blend=event/(event+meteor+1e-6);
  const base=meteor>0?hues[1]:hues[0],hue=hues[kind];
  const color:CinemaColor=[base[0]+(hue[0]-base[0])*blend,base[1]+(hue[1]-base[1])*blend,base[2]+(hue[2]-base[2])*blend];
  const lantern=.52+e*(.12*Math.sin(t*1.43)+.06*Math.sin(t*2.81+1.2)+.04*Math.sin(t*4.23));
  return {color,event:e*Math.max(event,meteor),lantern};
}
