import { AdaptiveQuality } from '../../../packages/core/src/adaptive';
import { FrameClock } from '../../../packages/core/src/frame-clock';
import { bindWallpaperHost, bindWallpaperAudio, numberProperty } from '../../../packages/wallpaper-bridge/src/index';
import { art, panorama, sceneFraming, ease, isFramingMode, type FramingMode } from './layout';
import { createRig, type Rig } from './rig';
import { attentionAt, pageTurnAt, companionPoseAt, livingCharacterAt } from './behavior';
import { advanceEnvironment, meteorAt, cosmicAt, cosmicKinds, type CosmicTrigger, type CosmicKind } from './environment';
import {scenePointer,cursorField,breeze} from './interaction';
import {cinemaAt,cinematicDefault} from './cinema';
import {renderSize,overlaySize,defaultQuality,isQualityMode,type QualityMode} from './quality';
import {AudioEnvelope,audioDefaults,audioControls,previewBands,zoneGains,bandStatus,type Bands,type AudioControls} from './audio';
import './style.css';
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const stage=el('art'),canvas=el<HTMLCanvasElement>('effects'),ctx=canvas.getContext('2d');
const panel=el('panel'),status=el<HTMLOutputElement>('status');
const preview=import.meta.env.DEV||new URLSearchParams(location.search).has('preview');
panel.hidden=!preview;
canvas.width=art.width; canvas.height=art.height;
const clock=new FrameClock(),adaptive=new AdaptiveQuality();
let quality:QualityMode=defaultQuality,framing:FramingMode='auto',diagnostics=false;
let renderDirty=true,actualFps=0,lastDiagnostics=-Infinity,lastDpr=0;
const runtime=el<HTMLOutputElement>('runtime');
let cursorStrength=.65,pointerActivity=0,pointerAt=-Infinity,clientX=0,clientY=0;
let cinematic=cinematicDefault;
let nebulaRadiance=.85,skyRadiance=.85,companion=true;
let pageTurnsEnabled=true,cosmicEnabled=true;
let manualCosmic:CosmicTrigger|undefined;
let attentionEnabled=true,manualReading:number|undefined,celestialStart:number|undefined,meteorWasActive=false;
let environment=.8,events=true,worldTime=0,manualMeteor:number|undefined;
let motion=.6,starlight=.6,audioEnabled=true,test=0,hostPaused=false,localPaused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const envelope=new AudioEnvelope(),audioSettings:AudioControls={...audioDefaults};
let testBand='all';
let rig:Rig|undefined,rigEnabled=true,rigStatus='loading';
const rigCanvas=el<HTMLCanvasElement>('rig');
const fallback=()=>{rigCanvas.hidden=true;el('plate').hidden=false;el('companion-fallback').hidden=!companion;};
function revealRig(){if(rig&&rigEnabled){rigCanvas.hidden=false;el('plate').hidden=true;el('companion-fallback').hidden=true;}else fallback();}
rigCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();rigStatus='context lost';fallback();});
rigCanvas.addEventListener('webglcontextrestored',()=>{rig?.dispose();rig=undefined;initRig();});
async function initRig(){try{rig=await createRig(rigCanvas);rigStatus='ready';renderDirty=true;clock.reset();adaptive.reset();schedule();}catch(e){rigStatus='fallback';console.warn('IONE rig unavailable',e);fallback();}}
let fps=30,t=0,frame=0,scale=1,px=0,py=0,x=0,y=0,packets=0;
let framingState=sceneFraming(innerWidth,innerHeight,framing);
function resize(){framingState=sceneFraming(innerWidth,innerHeight,framing);scale=framingState.scale;x=Math.max(-framingState.driftX,Math.min(framingState.driftX,x));y=Math.max(-framingState.driftY,Math.min(framingState.driftY,y));el('backdrop').hidden=!framingState.backdrop;stage.dataset.fitAxis=framingState.fitAxis;stage.dataset.panorama=String(framingState.extension>0);stage.style.setProperty('--wing-width',panorama.width+'px');stage.style.setProperty('--wing-overlap',panorama.overlap+'px');rigCanvas.style.left=-framingState.extension+'px';rigCanvas.style.width=(art.width+framingState.extension)+'px';canvas.style.left=rigCanvas.style.left;canvas.style.width=rigCanvas.style.width;el('panorama-wing').hidden=framingState.extension<=0;renderDirty=true;adaptive.reset();paintTransform();schedule();}
function paintTransform(){stage.style.transform=`translate(-50%,-50%) translate(${framingState.offsetX+x}px,${y}px) scale(${scale})`;}
function resizeTargets(){
  if(lastDpr!==devicePixelRatio){lastDpr=devicePixelRatio;renderDirty=true;adaptive.reset();}
  if(!renderDirty)return;
  renderDirty=false;
  if(rig&&rigEnabled&&rigStatus==='ready')rig.resize(renderSize(scale,devicePixelRatio,quality,adaptive.level,rig.maxDimension,art.width+framingState.extension),framingState.extension);
  const size=overlaySize(scale,devicePixelRatio,quality,adaptive.level,art.width+framingState.extension);
  if(canvas.width!==size.width)canvas.width=size.width;
  if(canvas.height!==size.height)canvas.height=size.height;
  const overlayScale=canvas.width/(art.width+framingState.extension);
  ctx?.setTransform(overlayScale,0,0,canvas.height/art.height,framingState.extension*overlayScale,0);
}
function setQuality(value:unknown){
  if(!isQualityMode(value)||value===quality)return;
  quality=value;el<HTMLSelectElement>('quality').value=quality;adaptive.reset(true);clock.reset();renderDirty=true;actualFps=0;schedule();
}
function setFraming(value:unknown){
  if(!isFramingMode(value)||value===framing)return;
  framing=value;el<HTMLSelectElement>('framing').value=framing;x=y=0;resize();
}
function schedule(){if(!frame&&!hostPaused&&!document.hidden)frame=requestAnimationFrame(draw);}
function reset(){cancelAnimationFrame(frame);frame=0;clock.reset();adaptive.reset();actualFps=0;envelope.reset();schedule();}
const audioBinding=bindWallpaperAudio(samples=>{
  if(hostPaused||localPaused||document.hidden||!audioEnabled)return;
  if(envelope.push(samples,performance.now()))packets++;
});
bindWallpaperHost({applyUserProperties(p){
  setQuality(p.quality?.value);setFraming(p.framing?.value);
  if(typeof p.diagnostics?.value==='boolean'){diagnostics=p.diagnostics.value;runtime.hidden=!diagnostics;lastDiagnostics=-Infinity;}
  const m=numberProperty(p,'motion',0,100); if(m!==undefined)motion=m/100;
  const c=numberProperty(p,'cursor',0,100);if(c!==undefined)cursorStrength=c/100;
  const cinemaValue=numberProperty(p,'cinematic',0,100);if(cinemaValue!==undefined){cinematic=cinemaValue/100;el<HTMLInputElement>('cinematic').value=String(cinemaValue);}
  const nebula=numberProperty(p,'nebulaRadiance',0,100);if(nebula!==undefined)nebulaRadiance=nebula/100;
  const skyRadianceValue=numberProperty(p,'skyRadiance',0,100);if(skyRadianceValue!==undefined)skyRadiance=skyRadianceValue/100;
  if(typeof p.attention?.value==='boolean')attentionEnabled=p.attention.value;
  if(typeof p.pageTurns?.value==='boolean')pageTurnsEnabled=p.pageTurns.value;
  if(typeof p.companion?.value==='boolean'){companion=p.companion.value;if(rigCanvas.hidden)fallback();}
  const env=numberProperty(p,'environment',0,100);if(env!==undefined)environment=env/100;
  if(typeof p.events?.value==='boolean')events=p.events.value;
  if(typeof p.cosmicEvents?.value==='boolean')cosmicEnabled=p.cosmicEvents.value;
  const s=numberProperty(p,'starlight',0,100); if(s!==undefined)starlight=s/100;
  if(typeof p.audio?.value==='boolean'){audioEnabled=p.audio.value;el<HTMLInputElement>('audio').checked=audioEnabled;if(!audioEnabled)envelope.reset();}
  for(const key of audioControls){const value=numberProperty(p,key,0,100);if(value!==undefined){audioSettings[key]=value;el<HTMLInputElement>(key).value=String(value);}}
  if(typeof p.rig?.value==='boolean'){rigEnabled=p.rig.value;renderDirty=true;el<HTMLInputElement>('rig-toggle').checked=rigEnabled;if(!rigEnabled)fallback();}
  schedule();
},applyGeneralProperties(p){fps=numberProperty(p,'fps',1,60)??fps;adaptive.reset(true);clock.reset();renderDirty=true;actualFps=0;schedule();},setPaused(p){if(hostPaused!==p){hostPaused=p;pointerActivity=0;pointerAt=-Infinity;reset();}}});
const onPointer=(e:MouseEvent)=>{if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;clientX=e.clientX;clientY=e.clientY;pointerAt=performance.now();px=Math.max(-1,Math.min(1,(e.clientX/innerWidth-.5)*2));py=Math.max(-1,Math.min(1,(e.clientY/innerHeight-.5)*2));};
addEventListener('pointermove',onPointer);addEventListener('mousemove',onPointer);
addEventListener('blur',()=>{px=py=0;pointerAt=-Infinity;clock.reset();});addEventListener('resize',resize);
document.addEventListener('visibilitychange',reset);
function range(id:string,fn:(v:number)=>void){el<HTMLInputElement>(id).addEventListener('input',e=>{fn(Number((e.target as HTMLInputElement).value)/100);schedule();});}
el<HTMLInputElement>('rig-toggle').addEventListener('change',e=>{rigEnabled=(e.target as HTMLInputElement).checked;renderDirty=true;if(!rigEnabled)fallback();schedule();});
el<HTMLSelectElement>('quality').addEventListener('change',e=>setQuality((e.target as HTMLSelectElement).value));
el<HTMLSelectElement>('framing').addEventListener('change',e=>setFraming((e.target as HTMLSelectElement).value));
range('cursor',v=>cursorStrength=v);
range('cinematic',v=>cinematic=v);
range('environment',v=>environment=v);
range('nebula-radiance',v=>nebulaRadiance=v);
range('sky-radiance',v=>skyRadiance=v);
el<HTMLInputElement>('companion').addEventListener('change',e=>{companion=(e.target as HTMLInputElement).checked;if(rigCanvas.hidden)fallback();schedule();});
el<HTMLInputElement>('events').addEventListener('change',e=>{events=(e.target as HTMLInputElement).checked;schedule();});
el<HTMLInputElement>('attention').addEventListener('change',e=>{attentionEnabled=(e.target as HTMLInputElement).checked;manualReading=undefined;celestialStart=undefined;schedule();});
el<HTMLInputElement>('page-turns').addEventListener('change',e=>{pageTurnsEnabled=(e.target as HTMLInputElement).checked;schedule();});
el<HTMLButtonElement>('reading').addEventListener('click',()=>{if(attentionEnabled&&motion>0&&!localPaused&&attentionAt(t,true,manualReading,celestialStart).mode==='observing'){manualReading=t;schedule();}});
el<HTMLInputElement>('cosmic-events').addEventListener('change',e=>{cosmicEnabled=(e.target as HTMLInputElement).checked;schedule();});
el<HTMLButtonElement>('cosmic-test').addEventListener('click',()=>{
  const kind=el<HTMLSelectElement>('cosmic-kind').value as CosmicKind;
  if(events&&cosmicEnabled&&environment>0&&cosmicKinds.includes(kind)){manualCosmic={kind,start:worldTime};schedule();}
});
el<HTMLButtonElement>('meteor').addEventListener('click',()=>{manualMeteor=worldTime;schedule();});
range('motion',v=>motion=v);range('starlight',v=>starlight=v);range('test',v=>test=v);
for(const key of audioControls)range(key,v=>audioSettings[key]=v*100);
el<HTMLSelectElement>('test-band').addEventListener('change',e=>{testBand=(e.target as HTMLSelectElement).value;schedule();});
el<HTMLInputElement>('audio').addEventListener('change',e=>{audioEnabled=(e.target as HTMLInputElement).checked;if(!audioEnabled)envelope.reset();schedule();});
el<HTMLButtonElement>('pause').addEventListener('click',()=>{localPaused=!localPaused;el('pause').textContent=localPaused?'Play':'Pause';reset();});
const random=(i:number)=>{const a=Math.sin(i*127.1+311.7)*43758.5453;return a-Math.floor(a)};
const sky=Array.from({length:50},(_,i)=>({x:45+random(i+1)*1710,y:12+random(i+71)*360,phase:random(i+170)*6.28}));
const hem=Array.from({length:26},(_,i)=>({x:880+random(i+201)*480,y:660+random(i+271)*155,phase:random(i+370)*6.28}));
// Hand-placed art-space points; only the glints in known visible tights regions.
const tights=[[1137,455],[1152,478],[1140,520],[1120,555],[1090,585],[1080,615],[1053,650],[1037,673],[1174,495],[1163,530],[1145,565],[1133,600],[1115,637],[1091,677]];
function glow(cx:number,cy:number,r:number,a:number,color:string){if(!ctx||a<=0)return;const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,`rgba(${color},${a})`);g.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,r*2,r*2);}
function draw(now:number){
  frame=0;if(hostPaused||document.hidden)return;
  const f=clock.tick(now,fps);if(!f){schedule();return;}
  if(!localPaused&&rigEnabled&&rigStatus==='ready'){
    if(f.interval>0&&f.interval<1000)actualFps=actualFps?actualFps*.88+1000/f.interval*.12:1000/f.interval;
    if(quality==='adaptive'&&adaptive.sample(f.interval,fps))renderDirty=true;
  }
  resizeTargets();
  const dt=localPaused?0:f.dt;t+=dt;worldTime=advanceEnvironment(worldTime,dt,environment);
  const cosmos=cosmicAt(worldTime,events&&cosmicEnabled,manualCosmic);
  const meteor=meteorAt(worldTime,events&&cosmos.kind!=='shower',manualMeteor);
  const meteorActive=environment>0&&(meteor.opacity>.045||cosmos.opacity>.08);
  if(meteorActive&&!meteorWasActive&&attentionEnabled&&motion>0)celestialStart=t;
  meteorWasActive=meteorActive;
  const attention=attentionAt(t,attentionEnabled&&motion>0,manualReading,celestialStart);
  const page=pageTurnAt(t,pageTurnsEnabled&&attentionEnabled&&motion>0,manualReading,celestialStart);
  const catPose=companionPoseAt(worldTime,environment,companion);
  const cinema=cinemaAt(worldTime,environment,cosmos.code,cosmos.opacity,meteor.opacity);
  const living=livingCharacterAt(t,worldTime,motion,environment,attention,companion,attentionEnabled,Math.max(cosmos.opacity,meteor.opacity*.45));
  pointerActivity=ease(pointerActivity,now-pointerAt<900?1:0,dt,5);
  const pointer=scenePointer(clientX,clientY,stage.getBoundingClientRect(),framingState.extension);
  const wind=breeze(worldTime)*environment;
  const nativeBands=envelope.update(now,dt,audioSettings.audioSensitivity/100,audioEnabled&&!localPaused);
  const sim=preview&&audioEnabled?previewBands(test,testBand):previewBands(0,'all');
  const bands=nativeBands.map((v,i)=>Math.max(v,sim[i])) as Bands;
  const pulse=Math.max(envelope.pulse,sim[0]*.6);
  const zones=zoneGains(audioSettings,audioEnabled);
  const dress=(bands[0]*.7+bands[1]*.3)*zones[0],treble=bands[2]*zones[2],ambient=(bands[0]*.65+bands[1]*.35)*zones[3];

  x=ease(x,localPaused?0:px*framingState.driftX*motion,dt);y=ease(y,localPaused?0:py*framingState.driftY*motion,dt);paintTransform();
  if(rig&&rigEnabled&&rigStatus==='ready'){rig.render({time:t,motion:motion,starlight,bands,pulse,zones,blink:living.blink,breath:living.breath,companionAttention:living.companionAttention,characterLight:living.light*starlight,cinematic,cinema,pointerX:px,pointerY:py,worldTime,environment,meteorProgress:meteor.progress,meteorOpacity:meteor.opacity,wind,nebulaRadiance,skyRadiance,companion,reading:attention.reading,celestial:attention.celestial,pageProgress:page.progress,pageGrip:page.grip,catEar:catPose.ear,catTail:catPose.tail,cosmicKind:cosmos.code,cosmicProgress:cosmos.progress,cosmicOpacity:cosmos.opacity});revealRig();}
  if(ctx){
    ctx.clearRect(-framingState.extension,0,art.width+framingState.extension,art.height);ctx.globalCompositeOperation='screen';
    // Atmospheric particles are an overlay, not a cloth rig or physical simulation.
    if(!rigEnabled||rigStatus!=='ready')for(const s of sky){const v=Math.pow(.5+.5*Math.sin(worldTime*.45+s.phase),6);glow(s.x,s.y,3+v*2,.45*v*starlight*environment,'203,192,255');}
    if(!rigEnabled||rigStatus!=='ready')for(const p of hem){const v=Math.pow(.5+.5*Math.sin(t*.75+p.phase),5);glow(p.x+Math.sin(t*.22+p.phase)*5*motion,p.y+Math.cos(t*.3+p.phase)*4*motion,4+v*4,(.45+.75*dress)*v*starlight,'218,160,255');}
    if(!rigEnabled||rigStatus!=='ready')for(let i=0;i<tights.length;i++){const [a,b]=tights[i];const v=Math.pow(.5+.5*Math.sin(t*1.15+i*1.7),12);glow(a,b,4+3*treble,v*(.5+.8*treble)*starlight,'255,220,158');}
    const polish=rigEnabled&&rigStatus==='ready'?cinematic:0;
    glow(1586,624,85,(.07+.055*Math.sin(worldTime*.8)+ambient*.35)*starlight*environment*(1-.45*polish),'234,167,255');
    glow(1708,533,105,(.04+.025*Math.sin(worldTime*2.2)+ambient*.16)*starlight*environment*(1-.45*polish),'255,185,105');
    // Sparse foreground motes drift through the room, not pinned to the sky painting.
    for(let i=0;i<19;i++){const phase=random(i+601)*6.28;
      const a=110+random(i+500)*530+Math.sin(worldTime*.18+phase)*18+wind*9;
      const b=470+random(i+550)*280+Math.cos(worldTime*.12+phase)*14;
      const v=Math.pow(.5+.5*Math.sin(worldTime*.37+phase),3);
      const field=pointer.active?cursorField(Math.hypot(a-pointer.x,b-pointer.y),cursorStrength,pointerActivity):0;
      glow(a+(pointer.x-a)*field*.16,b+(pointer.y-b)*field*.16,2+v*2+field*3,(.45*v+field*.55)*environment*starlight,'255,215,164');
    }
    // A handful of nearby dust motes catch the lantern. No extra canvas or
    // animation loop; their drift is subordinate to the existing room motes.
    if(polish>0)for(let i=0;i<8;i++){
      const phase=random(i+2010)*6.283;
      const a=1570+random(i+2040)*225+Math.sin(worldTime*.20+phase)*11;
      const b=470+random(i+2080)*265+Math.sin(worldTime*.14+phase)*15;
      const fade=Math.pow(.5+.5*Math.sin(worldTime*.44+phase),4);
      glow(a,b,2.5+random(i+2100)*2,fade*polish*environment*starlight*.22,'255,200,136');
    }
    // A small bounded constellation follows the cursor in scene coordinates, not CSS pixels.
    if(pointer.active&&pointerActivity>.002&&cursorStrength>0&&environment>0){
      for(let i=0;i<9;i++){
        const phase=worldTime*.45+i*2.399;
        const radius=22+random(i+990)*78;
        const fade=cursorStrength*pointerActivity*environment*starlight*(.13+.25*random(i+900));
        glow(pointer.x+Math.cos(phase)*radius,pointer.y+Math.sin(phase)*radius*.65,2+random(i+900)*2,fade,'214,185,255');
      }
    }
    ctx.globalCompositeOperation='source-over';
  }
  if(preview)el<HTMLButtonElement>('reading').disabled=!attentionEnabled||motion<=0||localPaused||attention.mode!=='observing';
  const audioSource=!audioEnabled?'off':preview&&test>0?'test':!audioBinding.available?'unavailable':now-envelope.received>350?'waiting':'native';
  const audioInfo=`Audio: ${audioSource} · ${packets} packets\nRaw B/M/T: ${bandStatus(envelope.raw)}%\nBands B/M/T: ${bandStatus(bands)}% · Pulse: ${Math.round(pulse*100)}%\nStrength: ${Math.round(audioSettings.audioStrength)}%`;
  if(preview)status.value=`${Math.round(fps)} FPS cap · ${localPaused?'paused':'running'}\nRig: ${rigEnabled?rigStatus:'off'} · Cinema: ${Math.round(cinematic*100)}%\nAttention: ${attentionEnabled&&motion>0?attention.mode:'off'} · Page: ${page.active?'turning':pageTurnsEnabled&&attentionEnabled&&motion>0?'waiting':'off'}\nWorld: ${Math.round(environment*100)}% · meteor ${meteor.opacity>0?'active':events?'waiting':'off'} · Cosmos: ${cosmos.kind??(events&&cosmicEnabled?'waiting':'off')}\n${audioInfo}`;
  const renderInfo=`${rigEnabled&&rigStatus==='ready'?rigCanvas.width+' × '+rigCanvas.height:'static'} · ${quality}${quality==='adaptive'?' '+(adaptive.level+1)+'/4':''}`;
  if(preview)status.value+=`\nRender: ${renderInfo} · ${framingState.extension>0?'panorama':framing}\nObserved: ${actualFps?Math.round(actualFps)+' FPS':'—'}`;
  if(diagnostics&&(now-lastDiagnostics>500)){
    runtime.value=`IONE · Runtime diagnostics\nRender: ${renderInfo}\nFrame rate: ${actualFps?Math.round(actualFps)+' / ':''}${fps} FPS cap\nFraming: ${framingState.extension>0?'panorama':framing}\n${audioInfo}`;
    lastDiagnostics=now;
  }
  if(!localPaused)schedule();
}
el('pause').textContent=localPaused?'Play':'Pause';
resize();
initRig();
