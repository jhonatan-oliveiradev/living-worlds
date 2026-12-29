#version 300 es
precision highp float;
uniform sampler2D uPlate;
uniform sampler2D uIone;
uniform sampler2D uBlinkTexture;
uniform vec2 uSize;
uniform vec4 uPlacement;
uniform float uTime;
uniform float uMotion;
uniform float uStarlight;
uniform float uAudio;
uniform float uBlink;
uniform vec2 uPointer;
uniform float uWorldTime;
uniform float uEnvironment;
uniform float uMeteorProgress;
uniform float uMeteorOpacity;
uniform float uWind;
out vec4 outColor;
float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 q){
  vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float cloud(vec2 q){return .57*noise(q)+.28*noise(q*2.07)+.15*noise(q*4.21);}
float region(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.58,1.,length((p-c)/r));}
// The illustrated dome stays still. Only luminous, cool sky pixels are eligible for motion.
float skyMask(vec2 p,vec3 c){
  float color=smoothstep(.025,.15,c.b-c.r)*smoothstep(.035,.18,c.b-c.g)*smoothstep(.17,.38,c.b);
  return color*(1.-smoothstep(426.,465.,p.y));
}
float warmMask(vec3 c){return smoothstep(.015,.18,c.r-c.b)*smoothstep(.25,.6,c.r);}
vec2 rotate2(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c)*p;}
vec3 environment(vec2 p,vec3 bg){
  float t=uWorldTime;
  float strength=uEnvironment;
  if(strength<=0.)return bg;
  // Keep baked stars, moon and architecture stationary: moving raw painted pixels
  // would create double contours. Instead drift a soft animated nebula light field.
  if(p.y<465.){
    float sky=skyMask(p,bg);
    float safe=sky*(1.-region(p,vec2(1382.,48.),vec2(40.,39.)))
      *(1.-region(p,vec2(1651.,106.),vec2(92.,41.)));
    float gas=cloud(p/vec2(210.,130.)+vec2(t*.038,-t*.024));
    float wave=smoothstep(.32,.76,gas);
    bg*=1.-safe*(1.-wave)*.09*strength;
    bg+=vec3(.075,.025,.16)*safe*wave*strength*uStarlight;
    // A short shooting star behind the dome, with geometric window and colour occlusion.
    if(uMeteorOpacity>0.){
      vec2 head=mix(vec2(270.,105.),vec2(572.,226.),uMeteorProgress);
      vec2 dir=normalize(vec2(302.,121.));
      vec2 d=p-head;
      float along=dot(d,dir),cross=abs(dot(d,vec2(-dir.y,dir.x)));
      float tail=exp(-cross*cross*.55)*exp(min(0.,along)*.038)*step(along,0.)*smoothstep(-105.,-82.,along);
      float core=exp(-dot(d,d)*.13);
      bg+=vec3(.72,.77,1.)*(tail*.8+core)*uMeteorOpacity*sky*strength;
    }
  }
  // Armillary: a light travels over the real goldwork; the central celestial bead rotates.
  // Restrict the movement to the bead itself, not its brass cage.
  vec2 bead=p-vec2(1118.,96.);
  float beadMask=1.-smoothstep(10.,16.,length(bead));
  if(beadMask>0.){
    vec2 rotated=rotate2(bead,t*.24);
    bg=mix(bg,texture(uPlate,(vec2(1118.,96.)+rotated)/uSize).rgb,beadMask*.85);
  }
  float arm=region(p,vec2(1119.,91.),vec2(139.,101.));
  float orbit=atan((p.y-91.)/79.,(p.x-1119.)/115.);
  float sweep=pow(.5+.5*cos(orbit-t*.85),14.);
  bg+=vec3(.28,.15,.045)*warmMask(bg)*arm*sweep*strength*uStarlight;
  // Galaxy inside the glass orb rotates, leaving rim, support and reflections intact.
  vec2 orbCenter=vec2(1589.,612.);
  vec2 orb=p-orbCenter;
  float orbMask=1.-smoothstep(43.,65.,length(orb));
  if(orbMask>0.){
    vec2 swirl=rotate2(orb,t*.26);
    vec3 galaxy=texture(uPlate,(orbCenter+swirl)/uSize).rgb;
    bg=mix(bg,galaxy,orbMask*.88);
    bg+=vec3(.11,.045,.15)*orbMask*(.5+.5*sin(t*.9))*strength*uStarlight;
  }
  // Lantern glass and the pool of reflected warm light breathe at different frequencies.
  float flame=region(p,vec2(1699.,551.),vec2(37.,65.));
  float flicker=.5+.24*sin(t*3.1)+.15*sin(t*5.3+1.7)+.11*sin(t*8.1);
  bg+=vec3(.28,.14,.04)*flame*warmMask(bg)*flicker*strength*uStarlight;
  float reflection=region(p,vec2(1550.,767.),vec2(178.,38.));
  bg+=vec3(.065,.028,.008)*reflection*flicker*strength*uStarlight;
  return bg;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);
  vec2 sceneUv=p/uSize;
  vec3 bg=environment(p,texture(uPlate,sceneUv).rgb);
  vec2 uv=(p-uPlacement.xy)/uPlacement.zw;
  vec2 q=uv;
  float breath=sin(uTime*1.05)*uMotion;
  // Body sway is anchored at the seated pelvis and keeps the feet and book lower edge stable.
  float torso=region(q,vec2(.72,.35),vec2(.28,.26));
  q.y-=breath*.0022*torso;
  q.x-=breath*.0014*torso;
  // Independent local masses: airy fringe near temple, long back ponytail, and loose ends.
  float fringe=region(q,vec2(.60,.13),vec2(.13,.15));
  float pony=region(q,vec2(.90,.34),vec2(.13,.22));
  float hairTip=region(q,vec2(.92,.46),vec2(.12,.09));
  q.x-=uMotion*(sin(uTime*1.10+q.y*7.)*.0028*fringe + sin(uTime*.72+q.y*5.)*.006*pony + sin(uTime*.88-1.2)*.006*hairTip);
  q.y-=uMotion*sin(uTime*.81+q.x*3.)*.003*pony;
  q.x-=uMotion*uWind*(.004*pony+.002*fringe+.003*hairTip);
  // Flow only along skirt outskirts, avoid legs, book and planted boots.
  float cloth=region(q,vec2(.70,.78),vec2(.27,.20)) + region(q,vec2(.14,.77),vec2(.13,.18));
  q.x-=uMotion*cloth*sin(uTime*.66+q.y*8.)*.004;
  q.y-=uMotion*cloth*sin(uTime*.78+q.x*9.)*.003;
  q.x-=uMotion*uWind*cloth*.0025;
  bool inside=all(greaterThanEqual(q,vec2(0)))&&all(lessThanEqual(q,vec2(1)));
  vec4 ink=inside?texture(uIone,q):vec4(0);
  // Blink samples only registered eye area; the rest remains the approved base sprite.
  float eyes=region(q,vec2(.675,.112),vec2(.061,.027));
  if(inside)ink=mix(ink,texture(uBlinkTexture,q),smoothstep(.28,.82,uBlink)*eyes);
  // Cyan-violet moving light limited by garment colour and spatial mask. Keeps drawn outlines intact.
  float violet=smoothstep(.025,.16,ink.b-ink.g)*smoothstep(.22,.54,ink.b);
  float hem=clamp(region(q,vec2(.72,.82),vec2(.25,.16))+region(q,vec2(.14,.81),vec2(.13,.13))+region(q,vec2(.38,.89),vec2(.14,.07)),0.,1.);
  float gas=cloud(q*vec2(26.,18.)+vec2(sin(uTime*.3)*.7,-uTime*.13));
  float veil=smoothstep(.37,.78,gas)*hem*violet;
  vec3 nebula=mix(vec3(.50,.24,.85),vec3(.54,.74,1.),smoothstep(.45,.75,gas));
  ink.rgb+=nebula*veil*(.12+.17*uAudio)*uStarlight;
  // Stars on tights: enhance actual bright gold pixels rather than painting over skin.
  float legs=region(q,vec2(.35,.60),vec2(.18,.22));
  float gold=smoothstep(.025,.13,ink.r-ink.b)*smoothstep(.73,.94,ink.r)*smoothstep(.60,.83,ink.g);
  float twinkle=pow(.5+.5*sin(uTime*1.45+hash(floor(q*110.))*6.283),4.);
  ink.rgb+=vec3(.35,.23,.08)*gold*legs*twinkle*(.65+.35*uAudio)*uStarlight;
  // Feet stay in place; subtle broad contact shadow on floor, behind the sprite.
  float shadow=region(p,vec2(1050.,816.),vec2(225.,26.));
  bg*=1.-.16*shadow;
  vec3 result=mix(bg,ink.rgb,ink.a);
  // The table is physically in front. Use the clean plate to restore its near edge.
  float table= smoothstep(1267.,1275.,p.x)*smoothstep(793.-.205*(p.x-1270.),800.-.205*(p.x-1270.),p.y);
  result=mix(result,bg,table);
  outColor=vec4(clamp(result,0.,1.),1.);
}
