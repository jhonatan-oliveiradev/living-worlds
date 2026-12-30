import vertex from './shaders/rig.vert?raw';
import fragment from './shaders/rig.frag?raw';
import type {CinemaCue} from './cinema';
import type {RenderSize} from './quality';
import type {Bands,AudioZones} from './audio';
import {art} from './layout';
export const placement = { x:900, y:105, width:704, height:759 };
export interface RigFrame {time:number;motion:number;starlight:number;bands:Bands;pulse:number;zones:AudioZones;blink:number;breath:number;companionAttention:number;characterLight:number;cinematic:number;cinema:CinemaCue;pointerX:number;pointerY:number;worldTime:number;environment:number;meteorProgress:number;meteorOpacity:number;wind:number;nebulaRadiance:number;skyRadiance:number;companion:boolean;reading:number;celestial:number;pageProgress:number;pageGrip:number;catEar:number;catTail:number;cosmicKind:number;cosmicProgress:number;cosmicOpacity:number}
export interface Rig {render(frame:RigFrame):void;resize(size:RenderSize,extension?:number):void;maxDimension:number;dispose():void}
function loadImage(src:string):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Failed to load '+src));image.src=src;});
}
export async function createRig(canvas:HTMLCanvasElement):Promise<Rig>{
  const [plate,sprite,blink,cat,reading,west]=await Promise.all([loadImage('./art/observatory-clean.webp'),loadImage('./art/ione-seated.webp'),loadImage('./art/ione-blink.webp'),loadImage('./art/companion.webp'),loadImage('./art/ione-reading.webp'),loadImage('./art/observatory-west.webp')]);
  canvas.width=art.width;canvas.height=art.height;
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false});
  if(!gl)throw new Error('WebGL 2 unavailable');
  const textures:WebGLTexture[]=[];let program:WebGLProgram|null=null;let vao:WebGLVertexArrayObject|null=null;
  const dispose=()=>{for(const texture of textures)gl.deleteTexture(texture);if(program)gl.deleteProgram(program);if(vao)gl.deleteVertexArray(vao);};
  const compile=(type:number,source:string)=>{const shader=gl.createShader(type);if(!shader)throw new Error('Unable to allocate shader');gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(msg??'Shader compilation failed');}return shader;};
  try{
    const vs=compile(gl.VERTEX_SHADER,vertex);let fs:WebGLShader;
    try{fs=compile(gl.FRAGMENT_SHADER,fragment);}catch(e){gl.deleteShader(vs);throw e;}
    program=gl.createProgram();if(!program){gl.deleteShader(vs);gl.deleteShader(fs);throw new Error('Unable to create program');}
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)??'Link failed');
    gl.useProgram(program);vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const uniform=(name:string)=>gl.getUniformLocation(program!,name);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    const upload=(image:HTMLImageElement,unit:number,name:string)=>{const texture=gl.createTexture();if(!texture)throw new Error('Texture allocation failed');textures.push(texture);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1i(uniform(name),unit);};
    upload(plate,0,'uPlate');upload(sprite,1,'uIone');upload(blink,2,'uBlinkTexture');upload(cat,3,'uCat');upload(reading,4,'uReadTexture');upload(west,5,'uWest');
    gl.uniform2f(uniform('uSize'),art.width,art.height);gl.uniform4f(uniform('uPlacement'),placement.x,placement.y,placement.width,placement.height);
    const u={time:uniform('uTime'),motion:uniform('uMotion'),starlight:uniform('uStarlight'),bands:uniform('uAudioBands'),pulse:uniform('uAudioPulse'),zones:uniform('uAudioZones'),blink:uniform('uBlink'),breath:uniform('uBreath'),companionAttention:uniform('uCompanionAttention'),characterLight:uniform('uCharacterLight'),cinematic:uniform('uCinematic'),cinemaColor:uniform('uCinemaColor'),cinemaEvent:uniform('uCinemaEvent'),cinemaLantern:uniform('uCinemaLantern'),pointer:uniform('uPointer'),worldTime:uniform('uWorldTime'),environment:uniform('uEnvironment'),meteorProgress:uniform('uMeteorProgress'),meteorOpacity:uniform('uMeteorOpacity'),wind:uniform('uWind'),nebula:uniform('uNebulaRadiance'),sky:uniform('uSkyRadiance'),companion:uniform('uCompanion'),reading:uniform('uReading'),celestial:uniform('uCelestial'),pageProgress:uniform('uPageProgress'),pageGrip:uniform('uPageGrip'),catEar:uniform('uCatEar'),catTail:uniform('uCatTail'),cosmicKind:uniform('uCosmicKind'),cosmicProgress:uniform('uCosmicProgress'),cosmicOpacity:uniform('uCosmicOpacity')};
    const limits=gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    const maxDimension=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number,limits[0],limits[1],8192);
    const renderUniform=uniform('uRenderSize');
    const extensionUniform=uniform('uPanoramaLeft');
    const resize=(size:RenderSize,extension=0)=>{
      if(gl.isContextLost())return;
      const width=Math.max(1,Math.min(maxDimension,Math.floor(size.width))),height=Math.max(1,Math.min(maxDimension,Math.floor(size.height)));
      if(canvas.width!==width)canvas.width=width;
      if(canvas.height!==height)canvas.height=height;
      gl.useProgram(program);gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.uniform2f(renderUniform,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.uniform1f(extensionUniform,extension);
    };
    resize(art);
    return {resize,maxDimension,render(f){if(gl.isContextLost())return;gl.useProgram(program);gl.uniform1f(u.time,f.time);gl.uniform1f(u.motion,f.motion);gl.uniform1f(u.starlight,f.starlight);gl.uniform3f(u.bands,...f.bands);gl.uniform1f(u.pulse,f.pulse);gl.uniform4f(u.zones,...f.zones);gl.uniform1f(u.blink,f.blink);gl.uniform1f(u.breath,f.breath);gl.uniform1f(u.companionAttention,f.companionAttention);gl.uniform1f(u.characterLight,f.characterLight);gl.uniform1f(u.cinematic,f.cinematic);gl.uniform3f(u.cinemaColor,...f.cinema.color);gl.uniform1f(u.cinemaEvent,f.cinema.event);gl.uniform1f(u.cinemaLantern,f.cinema.lantern);gl.uniform2f(u.pointer,f.pointerX,f.pointerY);gl.uniform1f(u.worldTime,f.worldTime);gl.uniform1f(u.environment,f.environment);gl.uniform1f(u.meteorProgress,f.meteorProgress);gl.uniform1f(u.meteorOpacity,f.meteorOpacity);gl.uniform1f(u.wind,f.wind);gl.uniform1f(u.nebula,f.nebulaRadiance);gl.uniform1f(u.sky,f.skyRadiance);gl.uniform1f(u.companion,f.companion?1:0);gl.uniform1f(u.reading,f.reading);gl.uniform1f(u.celestial,f.celestial);gl.uniform1f(u.pageProgress,f.pageProgress);gl.uniform1f(u.pageGrip,f.pageGrip);gl.uniform1f(u.catEar,f.catEar);gl.uniform1f(u.catTail,f.catTail);gl.uniform1f(u.cosmicKind,f.cosmicKind);gl.uniform1f(u.cosmicProgress,f.cosmicProgress);gl.uniform1f(u.cosmicOpacity,f.cosmicOpacity);gl.drawArrays(gl.TRIANGLES,0,3);},dispose};
  }catch(e){dispose();throw e;}
}
