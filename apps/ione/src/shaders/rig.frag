#version 300 es
precision highp float;
uniform sampler2D uPlate;
uniform sampler2D uWest;
uniform float uPanoramaLeft; // additional visible art-space width, zero in classic mode
uniform sampler2D uIone;
uniform sampler2D uBlinkTexture;
uniform vec2 uSize; // invariant artwork coordinates
uniform vec2 uRenderSize; // actual framebuffer pixels
uniform vec4 uPlacement;
uniform float uTime;
uniform float uMotion;
uniform float uStarlight;
uniform vec3 uAudioBands; // bass, mid, treble (smoothed, normalized)
uniform float uAudioPulse;
uniform vec4 uAudioZones; // dress, sky, stars, ambient (includes master strength)
uniform float uBlink;
uniform vec2 uPointer;
uniform float uWorldTime;
uniform float uEnvironment;
uniform float uMeteorProgress;
uniform float uMeteorOpacity;
uniform float uWind;
uniform float uNebulaRadiance;
uniform float uSkyRadiance;
uniform float uCompanion;
uniform sampler2D uCat;
uniform sampler2D uReadTexture;
uniform float uReading;
uniform float uCelestial;
uniform float uPageProgress;
uniform float uPageGrip;
uniform float uCatEar;
uniform float uCatTail;
uniform float uCosmicKind;
uniform float uCosmicProgress;
uniform float uCosmicOpacity;
uniform float uBreath;
uniform float uCompanionAttention;
uniform float uCharacterLight;
uniform float uCinematic;
uniform vec3 uCinemaColor;
uniform float uCinemaEvent;
uniform float uCinemaLantern;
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
// Bounded inverse warps on the painted material, with chroma gates to keep the dome
// and dark furniture from moving with foliage. No extra full-screen render passes.
float foliageColor(vec3 c){
  return smoothstep(-.07,.10,c.r-c.b)*smoothstep(.24,.55,c.r);
}
vec3 animatePlate(vec2 p,vec3 base){
  if(uEnvironment<=0.)return base;
  float t=uWorldTime;
  float sway=uEnvironment*(.64*sin(t*.66)+.36*sin(t*1.13+1.0));
  // Three vine strands; taper movement toward each fixed root.
  float leftTop=region(p,vec2(61.,37.),vec2(49.,74.));
  float leftHanging=region(p,vec2(178.-p.y*.22,113.),vec2(51.,132.));
  float leftLong=region(p,vec2(83.,283.),vec2(36.,160.));
  float rightVine=region(p,vec2(1800.,111.),vec2(37.,132.));
  float lilies=region(p,vec2(1765.,356.),vec2(77.,88.));
  float vines=clamp(leftTop*clamp(p.y/75.,0.,1.)+leftHanging*clamp(p.y/190.,0.,1.)
    +leftLong*clamp((p.y-120.)/260.,0.,1.)+rightVine*clamp(p.y/210.,0.,1.),0.,1.);
  float tips=lilies*clamp((445.-p.y)/135.,0.,1.);
  if(vines+tips>0.){
    vec2 delta=vec2((vines*(sway*5.+uWind*3.)+tips*(sin(t*.79+1.4)*5.+uWind*2.)),vines*sin(t*.7+p.y*.025)*1.5)*uEnvironment;
    vec3 sampleColor=texture(uPlate,(p-delta)/uSize).rgb;
    float leaf=max(foliageColor(base),foliageColor(sampleColor));
    base=mix(base,sampleColor,leaf*clamp((vines+tips)*1.8,0.,1.));
  }
  // Armillary swings from the top attachment; the bead moves with the entire cage.
  float cage=region(p,vec2(1117.,97.),vec2(150.,145.));
  if(cage>0.){
    vec2 pivot=vec2(1115.,-8.);
    float angle=.044*sin(t*.46)*uEnvironment;
    vec2 samplePos=pivot+rotate2(p-pivot,-angle);
    vec3 shifted=texture(uPlate,samplePos/uSize).rgb;
    float metal=max(smoothstep(-.06,.10,base.r-base.b),smoothstep(-.06,.10,shifted.r-shifted.b));
    float bead=region(p,vec2(1118.,96.),vec2(23.,23.));
    base=mix(base,shifted,clamp(max(metal,bead)*cage*1.7,0.,1.));
  }
  // Far ringed world moves as a coherent object, without moving the entire sky.
  vec2 planetCenter=vec2(1651.,106.);
  float planet=region(p,planetCenter,vec2(85.,36.));
  if(planet>0.){
    vec2 orbit=vec2(sin(t*.22)*6.,sin(t*.17+.8)*2.5)*uEnvironment;
    vec2 samplePos=planetCenter+rotate2(p-planetCenter-orbit,sin(t*.31)*.045*uEnvironment);
    base=mix(base,texture(uPlate,samplePos/uSize).rgb,planet);
    float halo=exp(-dot((p-planetCenter-orbit)/vec2(47.,16.),(p-planetCenter-orbit)/vec2(47.,16.)));
    base+=vec3(.075,.026,.16)*halo*(.58+.42*sin(t*.72))*uEnvironment*uStarlight;
  }
  return base;
}
float segmentDistance(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
vec3 cosmicSky(vec2 p,vec3 bg,float sky){
  float k=uCosmicKind,pr=uCosmicProgress,amount=uCosmicOpacity*uEnvironment;
  if(amount<=0.||sky<=.001)return bg;
  if(k<1.5){
    // An irregular shower of separate trajectories, with small offset lifetimes.
    for(int i=0;i<7;i++){
      float f=float(i),seed=hash(vec2(f,8.));
      float t=(pr-.08*f)*2.9;
      if(t<=0.||t>=1.)continue;
      vec2 start=vec2(160.+f*208.+seed*90.,18.+hash(vec2(f,19.))*112.);
      vec2 d=vec2(276.+seed*96.,106.+seed*32.);
      vec2 head=start+d*t;vec2 rel=p-head;vec2 dir=normalize(d);
      float along=dot(rel,dir),cross=dot(rel,vec2(-dir.y,dir.x));
      float trail=exp(-cross*cross*.7)*exp(min(0.,along)*.045)*step(along,0.)*smoothstep(-85.,-60.,along);
      float spark=exp(-dot(rel,rel)*.17);
      float fade=smoothstep(0.,.12,t)*(1.-smoothstep(.8,1.,t));
      bg+=vec3(.70,.73,1.)*(trail*.64+spark*.88)*fade*amount*sky;
    }
  }else if(k<2.5){
    // Slowly folded, translucent auroral curtains. Vary colour across a single
    // wave rather than overlaying a uniform wash on the entire observatory.
    float ridge=137.+42.*sin(p.x*.006+pr*5.4)+18.*sin(p.x*.016-pr*3.);
    float dy=p.y-ridge;
    float vertical=exp(-max(0.,dy)*.13)*exp(-max(0.,-dy)*.020);
    float rim=exp(-pow(dy/10.,2.));
    float fold2=exp(-pow((dy+28.+9.*sin(p.x*.014+pr*8.))/17.,2.));
    float strands=.23+.77*cloud(vec2(p.x*.075,p.y*.005+pr*2.));
    float span=smoothstep(55.,220.,p.x)*(1.-smoothstep(1440.,1700.,p.x));
    vec3 hue=mix(vec3(.10,.69,.67),vec3(.48,.20,.80),.5+.5*sin(p.x*.004+pr*4.));
    float mask=span*amount*sky;
    bg=mix(bg,bg*.65+hue*.62,vertical*strands*mask*.75);
    bg+=hue*(vertical*strands*.54+rim*.23+fold2*strands*.18)*mask;
  }else if(k<3.5){
    // A hand-authored constellation in the open left dome. Lines reveal in order.
    vec2 stars[6]=vec2[6](vec2(265.,187.),vec2(323.,143.),vec2(385.,174.),vec2(446.,117.),vec2(500.,155.),vec2(540.,106.));
    for(int i=0;i<6;i++){
      float reveal=smoothstep(float(i)*.09,float(i)*.09+.15,pr);
      vec2 d=p-stars[i];float glow=exp(-dot(d,d)*.15)+.23*exp(-dot(d,d)*.025);
      bg+=vec3(.75,.78,1.)*glow*reveal*amount*sky*.85;
      if(i<5){
        float q=smoothstep(float(i)*.09+.08,float(i)*.09+.24,pr);
        float line=segmentDistance(p,stars[i],mix(stars[i],stars[i+1],max(q,.001)));
        bg+=vec3(.55,.54,.9)*exp(-line*line*1.8)*q*amount*sky*.58;
      }
    }
  }else{
    // The existing distant ringed object becomes the story's AION signature.
    // No second black hole or full-screen flare: the red-violet disk reveals
    // only within its original sky region and remains behind the dome.
    vec2 d=rotate2(p-vec2(1651.,106.),-.28);
    float ell=length(d/vec2(39.,10.));
    float disk=exp(-pow((ell-1.)*5.,2.));
    float inner=exp(-pow((length(d/vec2(15.,12.))-1.)*6.,2.));
    float halo=exp(-dot(d/vec2(64.,31.),d/vec2(64.,31.)));
    float breathe=.72+.28*sin(pr*16.);
    bg+=vec3(.65,.095,.24)*(disk*.78+inner*.44+halo*.15)*amount*sky*breathe;
  }
  return bg;
}
vec3 environment(vec2 p,vec3 bg){
  float t=uWorldTime;
  float strength=uEnvironment;
  bg=animatePlate(p,bg);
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
    // The painted galactic belt defines the luminous mask; two flowing noise scales
    // reveal its structure instead of applying a uniform purple wash.
    float core=smoothstep(.33,.77,max(bg.r,bg.b*.78))*smoothstep(.035,.22,bg.b-bg.g);
    float ribbon=exp(-pow((p.y-(.32*p.x-25.))/145.,2.));
    float stream=cloud(p/vec2(116.,64.)+vec2(-t*.074,t*.036));
    float rise=smoothstep(.24,.76,stream);
    bg+=vec3(.075,.025,.16)*safe*wave*strength*uStarlight;
    bg+=mix(vec3(.16,.055,.37),vec3(.29,.16,.43),rise)*safe*core*ribbon*(.22+.78*rise)*uSkyRadiance*strength;
    // Sparse bright points shimmer in the same sky-only belt.
    vec2 cell=floor(p/17.);vec2 pos=fract(p/17.)-vec2(hash(cell+3.),hash(cell+21.));
    float star=exp(-dot(pos,pos)*760.)*step(.87,hash(cell))*pow(.5+.5*sin(t*1.25+hash(cell+8.)*6.283),3.);
    bg+=vec3(.52,.42,.86)*star*safe*ribbon*uSkyRadiance*strength;
    // Respond to music in the existing luminosity mask, not the dome or mountains.
    float response=uAudioZones.y*(.65*uAudioBands.x+.35*uAudioBands.y);
    bg+=vec3(.22,.10,.38)*response*safe*core*(.35+.65*rise)*uSkyRadiance*strength;
    bg+=vec3(.40,.31,.64)*star*safe*ribbon*uAudioBands.z*uAudioZones.y*uStarlight*strength;
    bg=cosmicSky(p,bg,safe+(sky-safe)*step(3.5,uCosmicKind));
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
  // Aurora light is visible in the polished floor, not painted over Ione.
  if(uCosmicKind>1.5&&uCosmicKind<2.5&&uCosmicOpacity>0.){
    float reflected=region(p,vec2(620.,742.),vec2(520.,75.));
    bg+=mix(vec3(.045,.037,.085),uCinemaColor*.10,uCinematic)*reflected*uCosmicOpacity*strength;
  }
  // Highlights continue to travel on the now-swaying armillary.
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
    bg+=vec3(.33,.14,.44)*orbMask*(.7*uAudioBands.x+.3*uAudioBands.y)*uAudioZones.w*strength*uStarlight;
  }
  // Lantern glass and the pool of reflected warm light breathe at different frequencies.
  float flame=region(p,vec2(1699.,551.),vec2(37.,65.));
  float flicker=mix(.5+.24*sin(t*3.1)+.15*sin(t*5.3+1.7)+.11*sin(t*8.1),uCinemaLantern,uCinematic);
  bg+=vec3(.28,.14,.04)*flame*warmMask(bg)*flicker*strength*uStarlight;
  bg+=vec3(.22,.10,.025)*flame*warmMask(bg)*uAudioBands.y*uAudioZones.w*strength*uStarlight;
  float reflection=region(p,vec2(1550.,767.),vec2(178.,38.));
  bg+=vec3(.065,.028,.008)*reflection*flicker*strength*uStarlight;
  return bg;
}
// Direction of photography: local, source-coloured bounce and restrained
// highlight roll-off. All light is applied before the appropriate alpha
// composite, so the background never washes across the character silhouette.
vec3 softLight(vec3 c,vec3 light){
  // Keep cel-shaded ink and painted shadows legible, with highlight headroom.
  float value=max(c.r,max(c.g,c.b));
  float inkGate=smoothstep(.055,.31,value);
  return c+max(vec3(0.),1.-c)*light*inkGate;
}
vec3 cinemaPlate(vec2 p,vec3 bg){
  if(uCinematic<=0.)return bg;
  float strength=uCinematic;
  float luma=dot(bg,vec3(.2126,.7152,.0722));
  // Broad, gently darkened perimeter instead of a heavy photographic vignette.
  vec2 n=(p/uSize-.5)*vec2(1.0,.80);
  float edge=smoothstep(.33,.64,length(n));
  bg*=1.-edge*.085*strength;
  // An atmospheric diagonal from the upper dome: soft, confined to the
  // empty room and glazed panes, behind Ione, not a hard spotlight.
  float ray=exp(-pow((p.x-(360.+.75*p.y))/270.,2.));
  float air=smoothstep(210.,360.,p.y)*(1.-smoothstep(575.,690.,p.y));
  float haze=ray*air*(.66+.34*sin(uWorldTime*.13))*uEnvironment;
  bg=softLight(bg,vec3(.075,.068,.14)*haze*strength*uStarlight);
  // Elliptical pools lie in the floor plane, separate from the inked furniture.
  float floorMask=smoothstep(651.,705.,p.y);
  float dress=region(p,vec2(1230.,798.),vec2(310.,83.));
  float lamp=region(p,vec2(1630.,760.),vec2(220.,64.));
  float sky=region(p,vec2(670.,736.),vec2(600.,74.));
  float polish=smoothstep(.055,.36,luma);
  vec3 bounce=vec3(.17,.052,.29)*dress*uNebulaRadiance*(.76+.24*uAudioBands.x*uAudioZones.x)
    +vec3(.24,.13,.04)*lamp*uCinemaLantern
    +uCinemaColor*sky*uCinemaEvent*.28;
  bg=softLight(bg,bounce*floorMask*polish*strength);
  // The glass globe and surrounding brass share the lantern's amber glints.
  float brass=region(p,vec2(1620.,580.),vec2(155.,150.))*warmMask(bg);
  bg=softLight(bg,vec3(.17,.09,.025)*brass*uCinemaLantern*strength);
  return bg;
}
vec3 cinemaSubject(vec2 p,vec3 c){
  if(uCinematic<=0.)return c;
  // Blue-violet skylight from above left, amber lantern from below right.
  // Local diffuse masks follow the painted light-facing sections; no UV warp.
  float rim=region(p,vec2(1340.,189.),vec2(155.,142.))
    +.58*region(p,vec2(1451.,336.),vec2(115.,147.));
  float warm=region(p,vec2(1510.,426.),vec2(155.,226.));
  float lower=region(p,vec2(1271.,715.),vec2(202.,137.));
  vec3 skyTint=mix(vec3(.11,.09,.22),uCinemaColor*.30,uCinemaEvent);
  vec3 lighting=skyTint*clamp(rim,0.,1.)*uStarlight
    +vec3(.19,.085,.024)*warm*uCinemaLantern
    +vec3(.095,.038,.14)*lower*uNebulaRadiance*(.76+.24*uAudioBands.x*uAudioZones.x);
  return softLight(c,lighting*uCinematic);
}
// Landmark mesh authored on the two approved head cels (art-space crop
// origin 1230,60). XY is observation, ZW is reading. Triangulate the
// interpolated pose; only the observation-to-reading eye mapping is sampled.
// All triangles retain winding across the transition.
const vec4 headLandmarks[49]=vec4[49](
  vec4(169.,64.,135.,64.), // top
  vec4(120.,75.,88.,79.), // crown-left
  vec4(220.,90.,175.,80.), // crown-right
  vec4(160.,91.,104.,124.), // forehead
  vec4(94.,111.,50.,146.), // left-hair-outer
  vec4(79.,123.,40.,170.), // fringe-tip
  vec4(82.,162.,57.,196.), // left-hair-bend
  vec4(81.,202.,60.,214.), // left-lock-tip
  vec4(103.,235.,103.,235.), // left-lock-bottom
  vec4(117.,130.,85.,171.), // left-eye-outer
  vec4(130.,129.,99.,176.), // left-eye-inner
  vec4(162.,111.,120.,149.), // right-brow
  vec4(149.,130.,116.,168.), // right-eye-inner
  vec4(162.,127.,127.,164.), // right-eye-mid
  vec4(181.,127.,145.,159.), // right-eye-outer
  vec4(115.,145.,96.,186.), // nose
  vec4(130.,157.,119.,200.), // mouth
  vec4(114.,166.,106.,200.), // cheek
  vec4(145.,183.,127.,217.), // chin
  vec4(167.,181.,151.,205.), // jaw
  vec4(186.,146.,155.,179.), // temple
  vec4(211.,149.,180.,141.), // ear-top
  vec4(204.,162.,175.,154.), // ear-center
  vec4(194.,174.,170.,168.), // ear-bottom
  vec4(174.,196.,166.,208.), // front-lock
  vec4(194.,228.,190.,230.), // front-lock-tip
  vec4(229.,111.,187.,101.), // braid-top
  vec4(247.,151.,209.,125.), // braid-end
  vec4(246.,182.,230.,159.), // back-hair
  vec4(219.,212.,233.,190.), // back-hair-tip
  vec4(269.,132.,222.,80.), // ornament-top
  vec4(261.,156.,217.,112.), // ornament-center
  vec4(289.,145.,244.,107.), // ornament-right
  vec4(265.,176.,230.,133.), // ornament-base
  vec4(271.,207.,235.,165.), // pendant
  vec4(153.,211.,148.,225.), // neck-center
  vec4(151.,240.,151.,240.), // neck-bottom
  vec4(213.,242.,213.,242.), // collar-right
  vec4(280.,238.,280.,238.), // hair-bottom-right
  vec4(0.,10.,0.,10.), // boundary-nw
  vec4(180.,10.,180.,10.), // boundary-n
  vec4(350.,10.,350.,10.), // boundary-ne
  vec4(0.,135.,0.,135.), // boundary-w
  vec4(350.,135.,350.,135.), // boundary-e
  vec4(0.,260.,0.,260.), // boundary-sw
  vec4(175.,260.,175.,260.), // boundary-s
  vec4(350.,260.,350.,260.), // boundary-se
  vec4(60.,245.,60.,245.), // boundary-lower-left
  vec4(310.,220.,310.,220.) // boundary-lower-right
);
const ivec3 headTriangles[88]=ivec3[88](
  ivec3(40,1,39),
  ivec3(43,32,41),
  ivec3(30,40,41),
  ivec3(32,30,41),
  ivec3(45,38,46),
  ivec3(42,4,5),
  ivec3(4,42,39),
  ivec3(1,4,39),
  ivec3(3,4,1),
  ivec3(42,7,44),
  ivec3(43,48,32),
  ivec3(48,43,46),
  ivec3(38,48,46),
  ivec3(30,2,40),
  ivec3(35,8,18),
  ivec3(31,30,32),
  ivec3(4,9,5),
  ivec3(3,9,4),
  ivec3(6,42,5),
  ivec3(6,7,42),
  ivec3(9,6,5),
  ivec3(6,9,15),
  ivec3(8,17,18),
  ivec3(17,8,7),
  ivec3(6,17,7),
  ivec3(17,6,15),
  ivec3(0,1,40),
  ivec3(2,0,40),
  ivec3(0,3,1),
  ivec3(0,2,3),
  ivec3(26,2,30),
  ivec3(31,26,30),
  ivec3(26,31,27),
  ivec3(21,26,27),
  ivec3(2,26,14),
  ivec3(26,21,14),
  ivec3(8,36,45),
  ivec3(36,8,35),
  ivec3(36,25,45),
  ivec3(25,36,35),
  ivec3(7,47,44),
  ivec3(8,47,7),
  ivec3(47,45,44),
  ivec3(47,8,45),
  ivec3(28,21,27),
  ivec3(24,25,35),
  ivec3(37,38,45),
  ivec3(25,37,45),
  ivec3(34,48,38),
  ivec3(48,34,32),
  ivec3(10,9,3),
  ivec3(9,10,15),
  ivec3(17,16,18),
  ivec3(13,16,12),
  ivec3(16,10,12),
  ivec3(16,17,15),
  ivec3(10,16,15),
  ivec3(19,35,18),
  ivec3(19,24,35),
  ivec3(19,23,24),
  ivec3(16,19,18),
  ivec3(34,33,32),
  ivec3(33,34,28),
  ivec3(33,31,32),
  ivec3(31,33,27),
  ivec3(33,28,27),
  ivec3(11,10,3),
  ivec3(10,11,12),
  ivec3(11,13,12),
  ivec3(13,11,14),
  ivec3(11,2,14),
  ivec3(2,11,3),
  ivec3(28,22,21),
  ivec3(21,22,14),
  ivec3(34,29,28),
  ivec3(24,29,25),
  ivec3(23,29,24),
  ivec3(29,22,28),
  ivec3(22,29,23),
  ivec3(29,37,25),
  ivec3(37,29,38),
  ivec3(29,34,38),
  ivec3(19,20,23),
  ivec3(20,13,14),
  ivec3(20,16,13),
  ivec3(20,19,16),
  ivec3(22,20,14),
  ivec3(20,22,23)
);
vec2 readingFlow(vec2 p,float r){
  for(int i=0;i<88;i++){
    ivec3 ids=headTriangles[i];
    vec4 l0=headLandmarks[ids.x],l1=headLandmarks[ids.y],l2=headLandmarks[ids.z];
    vec2 a=mix(l0.xy,l0.zw,r),b=mix(l1.xy,l1.zw,r),c=mix(l2.xy,l2.zw,r);
    if(any(lessThan(p,min(a,min(b,c))-.001))||any(greaterThan(p,max(a,max(b,c))+.001)))continue;
    vec2 v=b-a,w=c-a,d=p-a;
    float det=v.x*w.y-v.y*w.x;
    if(abs(det)<.001)continue;
    float j=(d.x*w.y-d.y*w.x)/det,k=(v.x*d.y-v.y*d.x)/det;
    float u=1.-j-k;
    if(min(u,min(j,k))>=-.0001)return (l0.zw-l0.xy)*u+(l1.zw-l1.xy)*j+(l2.zw-l2.xy)*k;
  }
  return vec2(0.);
}
vec4 blendCel(vec4 a,vec4 b,float f){
  // Premultiplied interpolation avoids a second dark outline at the silhouette.
  float alpha=mix(a.a,b.a,f);
  return vec4(mix(a.rgb*a.a,b.rgb*b.a,f)/max(alpha,.00001),alpha);
}
// Book-local projected leaf: the spine never moves. The fold rolls from the
// right stack to the left, visible only above the illustrated front covers.
// Project a curved rectangular paper surface, rather than stretching a
// triangular silhouette. Twelve cross-section strips share a fixed spine.
vec3 pageTriangle(vec2 p,vec2 a,vec2 b,vec2 c){
  vec2 v=b-a,w=c-a,d=p-a;
  float det=v.x*w.y-v.y*w.x;
  if(abs(det)<.001)return vec3(-1.);
  float j=(d.x*w.y-d.y*w.x)/det;
  float k=(v.x*d.y-v.y*d.x)/det;
  return vec3(1.-j-k,j,k);
}
vec4 turningLeaf(vec2 p,vec3 under){
  float progress=uPageProgress;
  if(progress<=0.||progress>=1.||p.x<1052.||p.x>1283.||p.y<302.||p.y>384.)return vec4(0.);
  float theta=progress*3.14159265;
  float lift=sin(theta);
  float dx=p.x-1167.;
  // The original cover's sloping rim occludes the lower part of the moving sheet.
  float cover=378.-(dx<0.?(-dx)*.215:dx*.20);
  if(p.y>cover+.6)return vec4(0.);
  vec2 top=vec2(1167.,378.);
  vec2 bottom=top+vec2(23.,76.);
  vec2 uv=vec2(-1.);
  float shade=0.,bestDepth=-1.;
  const int strips=16;
  for(int i=0;i<strips;i++){
    float f0=float(i)/float(strips),f1=float(i+1)/float(strips);
    float s=(f0+f1)*.5;
    // A traveling bend makes the free corner lag behind the root. Integration
    // preserves sheet length and lets it fold back instead of scaling to zero.
    float bend=1.12*lift*(1.-2.*s);
    float angle=theta+bend;
    vec2 nextTop=top+vec2(103.*cos(angle),-28.-39.*sin(angle))/float(strips);
    vec2 nextBottom=nextTop+vec2(23.+7.*f1*cos(angle),76.-8.*f1+8.*lift*f1);
    vec3 w=pageTriangle(p,top,nextTop,bottom);
    vec2 candidate=vec2(-1.);
    if(min(w.x,min(w.y,w.z))>=-.0001)candidate=vec2(mix(f0,f1,w.y),w.z);
    else{
      w=pageTriangle(p,nextTop,nextBottom,bottom);
      if(min(w.x,min(w.y,w.z))>=-.0001)candidate=vec2(mix(f0,f1,w.x+w.y),w.y+w.z);
    }
    float depth=sin(angle)*s;
    if(candidate.x>=0.&&depth>=bestDepth){uv=candidate;shade=angle;bestDepth=depth;}
    top=nextTop;bottom=nextBottom;
  }
  if(uv.x<0.)return vec4(0.);
  // UV-following diffuse light, fine fibers and a subdued printed star chart.
  // Front/back are shaded differently; the warm rim takes reflected lantern light.
  float face=.5+.5*cos(shade);
  float fold=pow(abs(cos(shade)),.8);
  vec3 paper=mix(vec3(.64,.47,.37),vec3(.99,.90,.76),.48+.37*fold+.08*face);
  paper+=vec3(.035,.023,.018)*(noise(uv*vec2(100.,140.))-.5);
  float gutter=exp(-uv.x*15.);
  float edge=1.-smoothstep(.008,.021,min(min(uv.x,1.-uv.x),uv.y));
  float margin=smoothstep(.08,.13,uv.x)*(1.-smoothstep(.87,.91,uv.x))*smoothstep(.07,.12,uv.y);
  float rows=(1.-smoothstep(.035,.085,abs(fract(uv.y*13.)-.5)))*margin;
  vec2 chart=(uv-vec2(.58,.40))*vec2(1.,.95);
  float ring=(1.-smoothstep(.006,.013,abs(length(chart)-.20)))*margin;
  paper=mix(paper,vec3(.46,.32,.27),.19*rows+.18*ring+.28*gutter+.22*edge);
  paper+=vec3(.07,.05,.025)*edge*fold;
  // A small seam blend is restricted to the already painted page stack.
  float opacity=smoothstep(0.,.045,progress)*(1.-smoothstep(.955,1.,progress));
  float occlusion=1.-smoothstep(cover-.7,cover+.6,p.y);
  // Avoid covering the dark cover itself along its irregular painted border.
  float darkCover=smoothstep(.10,.27,under.b-under.g)*smoothstep(.14,.27,.46-under.r);
  float nearRim=smoothstep(cover-4.,cover,p.y);
  return vec4(paper,opacity*occlusion*(1.-darkCover*nearRim));
}
// Animate only the cool luminous pixels of the painted western gallery;
// avoid shifting the architecture or running the expensive character rig.
vec3 westGallery(vec2 p){
  vec2 uv=(p+vec2(1280.,0.))/vec2(1350.,866.);
  vec3 base=texture(uWest,uv).rgb;
  float sky=skyMask(p,base);
  float t=uWorldTime;
  float gas=cloud(p/vec2(180.,115.)+vec2(t*.04,-t*.025));
  float belt=smoothstep(.24,.74,base.b)*smoothstep(.055,.2,base.b-base.g);
  base+=vec3(.12,.05,.24)*sky*belt*gas*uEnvironment*uStarlight*uSkyRadiance;
  vec2 cell=floor(p/19.);
  vec2 d=fract(p/19.)-vec2(hash(cell+3.),hash(cell+21.));
  float star=exp(-dot(d,d)*650.)*step(.90,hash(cell))*pow(.5+.5*sin(t*1.17+hash(cell+8.)*6.283),4.);
  base+=vec3(.48,.36,.70)*star*sky*uEnvironment*uStarlight;
  base+=vec3(.22,.10,.38)*sky*belt*(.4+.6*gas)*(.65*uAudioBands.x+.35*uAudioBands.y)*uAudioZones.y*uSkyRadiance*uEnvironment;
  base+=vec3(.40,.31,.64)*star*sky*uAudioBands.z*uAudioZones.y*uStarlight*uEnvironment;
  // Maintain the same cinematic palette and floor reflections as the main room.
  if(uCinematic>0.){
    float floorMask=smoothstep(651.,705.,p.y);
    base=softLight(base,uCinemaColor*floorMask*uCinemaEvent*.13*uCinematic);
    base*=1.-.06*uCinematic*smoothstep(.3,1.,abs(p.x)/1280.);
  }
  return base;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRenderSize.y-gl_FragCoord.y)*(vec2(uSize.x+uPanoramaLeft,uSize.y)/uRenderSize)-vec2(uPanoramaLeft,0.);
  if(uPanoramaLeft>0.&&p.x<0.){outColor=vec4(clamp(westGallery(p),0.,1.),1.);return;}
  vec2 sceneUv=p/uSize;
  vec3 bg=cinemaPlate(p,environment(p,texture(uPlate,sceneUv).rgb));
  if(uPanoramaLeft>0.&&p.x<70.)bg=mix(westGallery(p),bg,clamp(p.x/70.,0.,1.));
  vec2 uv=(p-uPlacement.xy)/uPlacement.zw;
  vec2 q=uv;
  // Breathing is confined to the upper garment, below the cervical anchor.
  // The book, shoulder clasp, neck and skull are not dragged by the chest.
  float torso=region(q,vec2(.75,.34),vec2(.18,.13))*smoothstep(.25,.31,q.y);
  q.y-=uBreath*.0028*torso;
  q.x-=uBreath*.0012*torso;
  // Long hair moves in secondary waves from fixed roots. Fringe motion is
  // handled in skull coordinates below, rather than dragging the eyes.
  float pony=region(q,vec2(.91,.36),vec2(.12,.22))*smoothstep(.20,.34,q.y);
  float hairTip=region(q,vec2(.91,.46),vec2(.12,.09));
  q.x-=uMotion*(sin(uTime*.68+q.y*9.)*.0065*pony+sin(uTime*.83-1.2)*.0055*hairTip);
  q.y-=uMotion*sin(uTime*.75+q.x*3.)*.0025*pony;
  q.x-=uMotion*uWind*(.004*pony+.003*hairTip);
  // Flow only along skirt outskirts, avoid legs, book and planted boots.
  float cloth=clamp(region(q,vec2(.70,.78),vec2(.31,.24)) + region(q,vec2(.14,.77),vec2(.15,.19)),0.,1.);
  q.x-=uMotion*cloth*sin(uTime*.66+q.y*8.)*.008;
  q.y-=uMotion*cloth*sin(uTime*.78+q.x*9.)*.005;
  q.x-=uMotion*uWind*cloth*.004;
  // A small, skin-gated grip adjustment rather than warping the whole book.
  // The two wrist anchors stay fixed; the right fingers anticipate the curl.
  if(uPageGrip>0.&&p.x>1065.&&p.x<1333.&&p.y>403.&&p.y<463.){
    vec3 original=texture(uIone,q).rgb;
    float skin=smoothstep(.10,.24,original.r-original.b)*smoothstep(.48,.72,original.r);
    float left=region(p,vec2(1096.,423.),vec2(25.,21.));
    float right=region(p,vec2(1294.,432.),vec2(32.,23.));
    // Launch hand moves first; receiving hand settles after the leaf crosses.
    float launch=1.-smoothstep(.30,.76,uPageProgress);
    float receive=smoothstep(.35,.76,uPageProgress);
    vec2 delta=vec2(-left*2.3*receive+right*3.5*launch,left*1.6*receive+right*2.5*launch);
    q+=delta*skin*uPageGrip*uMotion/uPlacement.zw;
  }
  bool inside=all(greaterThanEqual(q,vec2(0)))&&all(lessThanEqual(q,vec2(1)));
  vec4 ink=inside?texture(uIone,q):vec4(0);
  // Perform the head pose transition within a registered head/neck patch only.
  // The approved body, book, shoulder clasp and nebula skirt remain unchanged.
  vec2 spritePx=q*vec2(1208.,1302.);
  float headMask=(1.-smoothstep(302.,350.,spritePx.y))*smoothstep(550.,605.,spritePx.x);
  if(inside&&headMask>0.){
    float r=clamp(max(uReading,uCompanionAttention*.83),0.,1.);
    float c=clamp(uCelestial,0.,1.);
    // The pose uses a single source silhouette, with a neck-local weight.
    vec2 cropScale=vec2(704./1208.,759./1302.);
    vec2 crop=spritePx*cropScale-vec2(330.,-45.);
    // Flexion pivots at the upper cervical joint, just behind the jaw,
    // not at the center of the skull. No scaling or large head translation.
    // Keep the lower neck/collar planted; move the mandible towards the chest.
    vec2 pivot=vec2(177.,192.);
    vec2 destination=pivot+vec2(-2.,4.)*r;
    float theta=.40*r-.035*c;
    float cs=cos(theta),sn=sin(theta);
    vec2 relative=crop-destination;
    vec2 rotated=vec2(cs*relative.x-sn*relative.y,sn*relative.x+cs*relative.y)+pivot;
    float neck=1.-smoothstep(192.,239.,crop.y);
    neck*=1.-smoothstep(226.,290.,crop.x)*smoothstep(177.,218.,crop.y);
    vec2 baseCrop=mix(crop,rotated,neck);
    // Only outer loose locks move, with roots and facial features fixed.
    float freeLock=region(baseCrop,vec2(91.,186.),vec2(21.,41.))*smoothstep(146.,183.,baseCrop.y);
    baseCrop.x-=uMotion*(sin(uTime*.94+baseCrop.y*.045)*1.8+uWind*1.3)*freeLock;
    baseCrop.y-=uMotion*sin(uTime*.82+1.2)*.8*freeLock;
    vec2 basePx=(baseCrop+vec2(330.,-45.))/cropScale;
    vec2 baseUV=basePx/vec2(1208.,1302.);
    vec4 baseInk=texture(uIone,baseUV);
    float eyes=region(baseUV,vec2(.675,.112),vec2(.061,.027));
    float poseBlink=1.-smoothstep(.035,.14,abs(r-.5));
    float blink=smoothstep(.06,.88,max(uBlink,poseBlink));
    vec4 closed=texture(uBlinkTexture,baseUV);
    baseInk=blendCel(baseInk,closed,blink*eyes);
    // Register only the eye expression from the second artwork, in the
    // source coordinate system of the single moving head group.
    float gaze=smoothstep(.44,.56,r)*(1.-blink);
    vec4 blend=baseInk;
    if(eyes*gaze>.001){
      vec2 readCrop=baseCrop+readingFlow(baseCrop,0.);
      vec2 readPx=(readCrop+vec2(330.,-45.))/cropScale;
      vec2 readUV=(readPx+vec2(-65.,32.))/vec2(1112.,1414.);
      if(all(greaterThanEqual(readUV,vec2(0)))&&all(lessThanEqual(readUV,vec2(1.)))){
        vec4 readInk=texture(uReadTexture,readUV);
        blend=blendCel(baseInk,readInk,eyes*gaze);
      }
    }
    ink=blendCel(ink,blend,headMask);
  }
  if(ink.a>0.){
  // Soft reflected light follows the illustrated highlights, never a
  // screen-wide flash. Preserve ink lines and painted shadows.
  float lightPatch=region(p,vec2(1420.,242.),vec2(190.,145.))
    +.48*region(p,vec2(1430.,365.),vec2(115.,66.));
  float highlight=smoothstep(.27,.72,max(ink.r,max(ink.g,ink.b)));
  float light=clamp(lightPatch,0.,1.)*highlight*uCharacterLight;
  ink.rgb+=mix(vec3(.09,.046,.12),uCinemaColor*.13,uCinematic*uCinemaEvent)*light;
  // Two moving fields, restricted to violet cloth below the waist and away from skin.
  // Preserve painted folds while bringing out the gold-white star filaments.
  float violet=smoothstep(.02,.15,ink.b-ink.g)*smoothstep(.035,.16,ink.b-ink.r)*smoothstep(.2,.48,ink.b);
  float hem=clamp(region(q,vec2(.72,.76),vec2(.30,.26))+region(q,vec2(.14,.79),vec2(.16,.19))+region(q,vec2(.38,.89),vec2(.18,.11)),0.,1.);
  if(hem*violet*uNebulaRadiance>0.){
  float gas=cloud(q*vec2(19.,13.)+vec2(sin(uTime*.38)*.75,-uTime*.23));
  float bass=uAudioBands.x*uAudioZones.x;
  float mid=uAudioBands.y*uAudioZones.x;
  float pulse=uAudioPulse*uAudioZones.x;
  // Smooth mid-band phase displacement widens and moves luminous filaments;
  // no geometry deformation or changes to the character's silhouette.
  float stream=cloud(q*vec2(41.,27.)+vec2(uTime*.31+mid*.38,-uTime*.17-mid*.24));
  float veil=smoothstep(.25,.75,gas)*hem*violet;
  float filament=pow(max(0.,1.-abs(stream-.54)*(5.1-mid*1.7)),3.)*veil;
  vec3 nebula=mix(vec3(.60,.20,1.),vec3(.38,.70,1.),smoothstep(.38,.76,gas));
  float radiance=uNebulaRadiance*(.50+.50*uStarlight);
  ink.rgb+=nebula*veil*.34*radiance;
  // A broad, soft violet radiance expands on bass peaks. Headroom preserves ink.
  float glowMask=hem*violet*smoothstep(.13,.65,gas);
  ink.rgb=softLight(ink.rgb,nebula*glowMask*(.68*bass+.40*pulse)*radiance);
  ink.rgb+=vec3(.44,.25,.65)*filament*.40*radiance;
  ink.rgb=softLight(ink.rgb,vec3(.62,.36,.86)*filament*(.82*mid+.30*pulse)*radiance);
  float existingStar=smoothstep(.78,.99,max(ink.r,ink.b))*smoothstep(.44,.78,ink.g)*hem*violet;
  ink.rgb+=vec3(.26,.17,.36)*existingStar*pow(.5+.5*sin(uTime*1.9+hash(floor(q*100.))*6.283),3.)*radiance*(1.+1.1*uAudioBands.z*uAudioZones.x);
  }
  // Stars on tights: enhance actual bright gold pixels rather than painting over skin.
  float legs=region(q,vec2(.35,.60),vec2(.18,.22));
  float gold=smoothstep(.025,.13,ink.r-ink.b)*smoothstep(.73,.94,ink.r)*smoothstep(.60,.83,ink.g);
  float twinkle=pow(.5+.5*sin(uTime*1.45+hash(floor(q*110.))*6.283),4.);
  ink.rgb+=vec3(.35,.23,.08)*gold*legs*twinkle*.65*uStarlight;
  ink.rgb+=vec3(.8,.50,.18)*gold*legs*(.20+.80*twinkle)*uAudioBands.z*uAudioZones.z*uStarlight;
  ink.rgb=cinemaSubject(p,ink.rgb);
  }
  // Feet stay in place; subtle broad contact shadow on floor, behind the sprite.
  float shadow=region(p,vec2(1050.,816.),vec2(225.,26.));
  bg*=1.-.16*shadow;
  vec3 result=mix(bg,ink.rgb,ink.a);
  // Contact shadow on the existing paper stack, never the covers or skin.
  if(uPageProgress>0.&&uPageProgress<1.&&p.x>1055.&&p.x<1280.&&p.y>336.&&p.y<384.){
    float dx=p.x-1167.;
    float cover=378.-(dx<0.?(-dx)*.215:dx*.20);
    float warmPaper=smoothstep(.08,.22,result.r-result.b)*smoothstep(.52,.72,result.r)*smoothstep(.4,.63,result.g);
    float contact=exp(-pow((p.y-(cover-3.))/5.,2.))*sin(uPageProgress*3.14159265);
    result*=1.-warmPaper*contact*.15;
  }
  vec4 leaf=turningLeaf(p,result);
  result=mix(result,leaf.rgb,leaf.a);
  // The table follows its actual rear edge, not a diagonal crossing the hem.
  // The near skirt panel is foreground cloth, draped in front of the corner;
  // preserve its continuous silhouette rather than cutting a straight line through it.
  float tableEdge=768.-.175*(p.x-1285.);
  float table=smoothstep(1270.,1285.,p.x)*smoothstep(tableEdge-1.,tableEdge+1.,p.y);
  float drape=region(p,vec2(1400.,754.),vec2(155.,98.))*smoothstep(.48,.76,uv.y);
  table*=1.-smoothstep(.12,.52,drape);
  result=mix(result,bg,table);
  // Companion drawn as an independent alpha sprite after the scenery and character.
  // Breathing deformation is anchored to the rug, keeping the paws planted.
  if(uCompanion>.5&&p.x>=810.&&p.x<=1005.&&p.y>=735.&&p.y<=855.){
    vec2 catPos=vec2(817.,751.),catSize=vec2(180.,90.);
    vec2 catUV=(p-catPos)/catSize;
    float breathe=sin(uWorldTime*1.35)*.018*uEnvironment*region(catUV,vec2(.62,.44),vec2(.45,.45));
    catUV.y+=breathe*(1.-catUV.y);
    // Local ear-tip and curled tail motion, not whole-cat sliding.
    // Keep the eye, nose, paws and contact with the rug anchored.
    float earLeft=region(catUV,vec2(.18,.50),vec2(.094,.17));
    float earRight=region(catUV,vec2(.47,.30),vec2(.075,.13));
    float ear=uCatEar*(earLeft+.65*earRight)*(1.-smoothstep(.55,.67,catUV.y));
    catUV.x-=ear*.023;
    catUV.y+=ear*.015;
    float tailTip=region(catUV,vec2(.59,.83),vec2(.17,.14))*smoothstep(.47,.53,catUV.x);
    catUV.x-=uCatTail*.011*tailTip;
    catUV.y+=uCatTail*.035*tailTip;
    float catShadow=region(p,vec2(907.,836.),vec2(89.,16.));
    result*=1.-catShadow*.22;
    if(all(greaterThanEqual(catUV,vec2(0.)))&&all(lessThanEqual(catUV,vec2(1.)))){
      vec4 cat=texture(uCat,catUV);
      if(uCinematic>0.){
        vec3 tint=vec3(.13,.055,.23)*uNebulaRadiance+uCinemaColor*uCinemaEvent*.10;
        cat.rgb=softLight(cat.rgb,tint*uCinematic);
      }
      result=mix(result,cat.rgb,cat.a);
    }
  }
  outColor=vec4(clamp(result,0.,1.),1.);
}
