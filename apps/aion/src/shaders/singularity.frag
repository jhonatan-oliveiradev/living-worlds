uniform sampler2D rays,grain;
uniform vec2 size,center,mouse;
uniform float time,radius,infall,heat,emission,tilt,labMode,gravity;
uniform float roll,background,intensity,exposure,cursorField,audioPulse;
uniform vec3 audioBands;
uniform vec2 cursorPoint;
uniform vec4 phenomena;
uniform float phenomenonTime;
vec2 cursorWarp(vec2 p){
 vec2 delta=p-cursorPoint*.5*vec2(size.x/size.y,1.);
 return delta*cursorField*.65*exp(-dot(delta,delta)*12.);
}
uniform vec3 primaryColor,secondaryColor,highlightColor,haloColor,dustColor,baseColor,nebulaTone;
float noise2(vec2 v){return textureLod(grain,(v+.5)/512.,0.).r;}
float fb(vec2 v){
 float s=0.,w=.5;
 for(int i=0;i<6;i++){s+=w*noise2(v);v=v*2.07+7.31;w*=.55;}
 return s;
}
float dust(vec2 p,float n){
 vec2 a=p*n;vec2 id=floor(a);
 float t=noise2(id);return smoothstep(.966,1.,t)*exp(-160.*dot(fract(a)-.5,fract(a)-.5));
}
// Dual advected fields crossfade before differential rotation winds up.
float plasma(float a,float l,float phase,float speed){
 float angle=a+1.8*l-speed*phase;
 vec2 v=vec2(cos(angle),sin(angle));
 float eddy=fb(2.25*v+vec2(l*5.4,.034*time));
 float lane=l+.164*(eddy-.52)+.019*noise2(9.*v+l*15.);
 float f=fb(vec2(20.*lane,v.y*3.+v.x*2.+l*7.+.085*time));
 float fine=fb(vec2(74.*lane+1.6*f,4.*v.x-3.*v.y+.13*time));
 return 4.4*(f-.51)+2.7*(fine-.54)+1.7*(eddy-.53);
}
float layer(vec2 dir,float phi,float inc,float b,float side,float touch,vec2 bend){
 float u=textureLod(rays,vec2(b/7.,phi/6.2831853),0.).r;
 float r=2.5/max(u,.001);
 if(r>24.||r<2.95)return 0.;
 vec2 q=normalize(vec2(dir.x,dir.y/inc))*side;
 float l=log(r/3.);
 float a=atan(q.y,q.x);
 float speed=.74*exp(-1.5*l)+.085;
 float phase=mod(time,12.)-6.;
 float phase2=mod(time+6.,12.)-6.;
 float weight=.5+.5*cos(phase*.5235987756);
 // Modulate the turbulent material coordinates, not the geodesic lookup or shadow mask.
 float materialL=l+.12*bend.x+.16*bend.y+.045*touch*sin(3.*a+time*.65);
 float materialA=a+.55*bend.y+.24*bend.x;
 float field=1.18*mix(plasma(materialA,materialL,phase2,speed),plasma(materialA,materialL,phase,speed),weight);
 float ripple=sin(45.*l+time*1.5+2.*a+field*.8);
 float strands=sin(126.*l+3.*a+field*1.45);
 float wave=sin(22.*l-1.7*time+2.*a+field*.45);
 float energy=audioBands.y*.27*wave+audioPulse*.32*sin(34.*l-2.2*time+field*.55);
 float intensity=exp(field+.13*ripple+.045*strands+energy)*(1.+infall*.85+audioBands.x*.38+touch*.48);
 float beam=pow(1.-.48*q.x*sqrt(3./r),3.);
 return intensity*beam*smoothstep(3.,3.65,r)*exp(-2.38*l)*(1.-smoothstep(13.,24.,r));
}
uniform vec2 velocity;
float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.52;
    mat2 rotation = mat2(0.82, -0.57, 0.57, 0.82);

    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p = rotation * p * 2.03 + 9.7;
      amplitude *= 0.48;
    }

    return value;
  }

  vec3 nebula(vec2 velocityInput) {
    vec2 uv = gl_FragCoord.xy/size;
    float aspect = size.x / max(size.y, 1.0);
    float tick = time * 0.075;

    vec2 p = uv - 0.5;
    p.x *= aspect;

    vec2 pointer = (mouse*.5+.5) - 0.5;
    pointer.x *= aspect;
    float pointerDistance = length(p - pointer);
    float pointerField = exp(-pointerDistance * pointerDistance * 8.0);

    vec2 domain = p * 1.72;
    vec2 warpA = vec2(
      fbm(domain * 0.82 + vec2(tick * 0.72, -tick * 0.38)),
      fbm(domain * 0.86 + vec2(-tick * 0.31, tick * 0.64) + 4.1)
    );

    vec2 warpB = vec2(
      fbm(domain + warpA * 1.25 + vec2(1.7, -2.4)),
      fbm(domain + warpA * 1.12 + vec2(-3.2, 2.1))
    );

    vec2 velocity = velocityInput;
    velocity.x *= aspect;
    domain += (warpB - 0.5) * 1.18;
    domain -= cursorWarp(p)*1.72;
    domain -= velocity * pointerField * 1.8;

    float liquid = fbm(domain * 1.1 + warpA * 0.72 + tick * 0.55);
    float folds = fbm(domain * 1.85 - warpB * 0.66 - tick * 0.34);
    float energy = smoothstep(0.34, 0.78, liquid * 0.72 + folds * 0.48);

    float magentaField = smoothstep(0.36, 0.8, fbm(domain * 0.88 + vec2(2.8, -0.7)));
    float coralField = smoothstep(0.42, 0.84, fbm(domain * 0.92 + vec2(-1.8, 3.4)));

    vec3 color = mix(vec3(.15,.05,.26), vec3(.57,.026,.17), smoothstep(.08,.69,magentaField));
    color = mix(color, vec3(.72,.19,.10), smoothstep(.14,.82,coralField) * .75);

    float centerGlow = 1.0 - smoothstep(0.18, 1.02, length(vec2((uv.x - 0.58) * 0.84, (uv.y - 0.5) * 1.1)));
    float pointerGlow = pointerField * min(length(velocityInput) * 8.0, 0.75);
    vec2 delta=p-cursorPoint*.5*vec2(aspect,1.);
    float localField=cursorField*exp(-dot(delta,delta)*10.);
    float luminance = energy * (0.34 + centerGlow * 0.52) + pointerGlow * 0.22 + localField * (.12 + energy*.35);

    float edgeFadeX = smoothstep(0.0, 0.14, uv.x) * (1.-smoothstep(.82,1.,uv.x));
    float edgeFadeY = smoothstep(0.0, 0.1, uv.y) * (1.-smoothstep(.86,1.,uv.y));
    float alpha = clamp(luminance * edgeFadeX * edgeFadeY * 0.58, 0.0, 0.38);

    return color * (.72 + energy * .48) * alpha;
  }


void main(){
 vec2 screen=(gl_FragCoord.xy-size*.5)/size.y;
 vec2 cursorDelta=screen-cursorPoint*.5*vec2(size.x/size.y,1.);
 float touch=cursorField*exp(-dot(cursorDelta,cursorDelta)*8.);
 vec2 bend=cursorWarp(screen)*5.;
 vec2 p=(gl_FragCoord.xy-center)/radius;
 float angle=.32+mouse.x*.045+roll;
 p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
 float dist=length(p);vec2 d=dist>.00001 ? p/dist : vec2(0.,-1.);
 float b=dist+dist*(1.-gravity)*.45/(dist*dist+.35);
 float inc=clamp(tilt+mouse.y*.055,.045,.94);
 float phi=atan(inc,-d.y*sqrt(1.-inc*inc));
 float h=b-1.;
 vec2 star=p*(1.-gravity*.84/max(b*b,.3))+mouse*.025;
 float stars=dust(star,18.)+.5*dust(star,34.);
 float spark=0.;
 for(int i=0;i<8;i++){float j=float(i);if(j>=3.*emission)break;float rad=mod(b*0.+time*(.071+j*.016)+j*.35,1.);float rr=4.6-3.63*rad;float a=j*8.2-3.2*log(rr)+time*.28;vec2 pos=vec2(cos(a),sin(a))*rr;float dd=length(p-pos);spark+=(exp(-dd*140.)+.16*exp(-dd*18.))*smoothstep(0.,.18,rad)*(1.-smoothstep(.9,1.,rad));}
 // First intersection may lie between the observer and the shadow.
 float nearDisk=layer(d,phi,inc,b,1.,touch,bend);
 float farDisk=.43*layer(d,phi+3.14159265,inc,b,-1.,touch,bend);
 float beam=pow(1.-.55*d.x-.28*d.y,2.);
 float light=2.*emission*spark*(1.+audioBands.z*1.5+audioPulse*.5)+farDisk*.69+beam*(.064*exp(-abs(h)*5.)+(.79+infall*.65)*exp(-abs(h)*89.)+.24*exp(-abs(h-.055)*42.));
 float veil=1.-exp(-nearDisk*4.);
 light=light*smoothstep(.95,1.008,b)*(1.-veil)+nearDisk*(.69+.63*(1.-smoothstep(.85,1.85,b)));
 light*=intensity*(1.+audioBands.x*.42+audioBands.y*.20);
 // Energy in the outer rim and local plasma remains visible even when disk highlights saturate.
 float pulseRim=(audioBands.x*.14+audioPulse*.30)*exp(-abs(h-.10-audioPulse*.08)*9.)*smoothstep(1.,1.1,b);
 float touchPlasma=touch*.16*(1.-exp(-nearDisk*2.))*smoothstep(1.,1.15,b);
 vec3 col=primaryColor*(1.-exp(-light*1.9))+secondaryColor*(1.-exp(-light*light*.42))+highlightColor*smoothstep(1.6,5.,light);
 col+=haloColor*exp(-abs(h)*1.4)*smoothstep(.78,1.,b)+stars*.55*smoothstep(1.,2.,b);
 col+=primaryColor*pulseRim+secondaryColor*touchPlasma;
 col*=1.-smoothstep(4.7,6.9,b);
 col*=vec3(1.+heat*.15,1.+heat*.48,1.-heat*.55);
 if(labMode<.5 && size.x>size.y) col*=mix(.05+.95*smoothstep(.563,.723,gl_FragCoord.x/size.x),1.,smoothstep(.11,.23,radius/size.x));
 // An aspect-correct sky extends beyond the accretion disk; it is occluded by the
 // shadow and gently warped near the lens. No external assets or extra draw calls.
 vec2 sky=screen+mouse*.018;
 sky-=cursorWarp(screen);
 sky-=p*radius/size.y*.38*gravity/max(dist*dist,.4);
 float distant=dust(sky,145.)*.38+dust(sky,290.)*.23;
 float occlusion=smoothstep(1.05,1.35,b);
 if(background>0.001){
   col+=dustColor*distant*background*occlusion*(1.+touch*.85);
   col+=nebula(velocity)*nebulaTone*.35*background*smoothstep(1.18,2.85,b)*(1.-infall*.55);
 }
 // Optional artistic transients, composited outside the shadow. No additional render pass.
 if(phenomena.x>0.001){
   float rr=max(1.,b);
   float trailAngle=atan(p.y,p.x)+2.8*log(rr)+phenomenonTime*.095;
   float stream=pow(max(0.,cos(trailAngle)),24.)+.25*pow(max(0.,cos(trailAngle+2.4)),15.);
   float taper=smoothstep(1.18,1.75,b)*(1.-smoothstep(4.3,5.5,b));
   col+=phenomena.x*stream*taper*(primaryColor*.33+highlightColor*.075);
 }
 if(phenomena.y>0.001){
   float axial=abs(p.y), width=.032+.032*axial;
   float beamCore=exp(-pow(p.x/max(width,.001),2.));
   float sheath=exp(-pow(p.x/max(width*4.5,.001),2.));
   float extent=smoothstep(1.22,1.8,axial)*(1.-smoothstep(3.9,6.0,axial))*occlusion;
   float flow=.88+.12*sin(axial*8.-phenomenonTime*2.2);
   col+=phenomena.y*extent*(beamCore*flow*highlightColor*.55+sheath*primaryColor*.19);
 }
 if(phenomena.z>0.001){
   float front=1.30+phenomena.w*3.0;
   float echo=exp(-abs(b-front)*12.)+.36*exp(-abs(b-front+.22)*8.);
   col+=phenomena.z*echo*occlusion*(1.-smoothstep(4.1,5.2,b))*haloColor*.65;
 }
 vec3 result=baseColor+col;
 // Identity at 100%, bounded highlight compression for other exposures.
 if(abs(exposure-1.)>.001) result=1.-pow(1.-clamp(result,0.,1.),vec3(exposure));
 gl_FragColor=vec4(result,1.);
}

