"""Headless native GLES3 shader compile + draw. Not a browser/Wallpaper Engine acceptance test."""
import ctypes as C, os, sys
from pathlib import Path
from PIL import Image
os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
I=C.c_int;U=C.c_uint;P=C.c_void_p;F=C.c_float;S=C.c_char_p
def bind(lib,name,typ,args):
 f=getattr(lib,name); f.restype=typ;f.argtypes=args;return f
def egl(name,typ,args):return bind(E,name,typ,args)
def gl(name,typ,args):return bind(G,name,typ,args)
get=egl('eglGetDisplay',P,[P]);d=get(None);ma=I();mi=I()
assert egl('eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)])(d,C.byref(ma),C.byref(mi))
assert egl('eglBindAPI',U,[U])(0x30A0)
attrs=(I*13)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038)
conf=P();count=I()
assert egl('eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)])(d,attrs,C.byref(conf),1,C.byref(count)) and count.value
w,h=1817,866
surf=egl('eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(d,conf,(I*5)(0x3057,w,0x3056,h,0x3038))
ctx=egl('eglCreateContext',P,[P,P,P,C.POINTER(I)])(d,conf,None,(I*3)(0x3098,3,0x3038))
assert surf and ctx and egl('eglMakeCurrent',U,[P,P,P,P])(d,surf,surf,ctx)
root=Path(__file__).resolve().parents[1]/'apps/ione'
def compile(kind,path):
 sh=gl('glCreateShader',U,[U])(kind);src=S(path.read_bytes())
 gl('glShaderSource',None,[U,I,C.POINTER(S),P])(sh,1,C.byref(src),None)
 gl('glCompileShader',None,[U])(sh);ok=I()
 gl('glGetShaderiv',None,[U,U,C.POINTER(I)])(sh,0x8B81,C.byref(ok))
 if not ok.value:
  buf=C.create_string_buffer(8192);gl('glGetShaderInfoLog',None,[U,I,P,P])(sh,8192,None,buf);raise RuntimeError(buf.value)
 return sh
vs=compile(0x8B31,root/'src/shaders/rig.vert');fs=compile(0x8B30,root/'src/shaders/rig.frag')
prog=gl('glCreateProgram',U,[])()
for sh in (vs,fs):gl('glAttachShader',None,[U,U])(prog,sh)
gl('glLinkProgram',None,[U])(prog);ok=I();gl('glGetProgramiv',None,[U,U,C.POINTER(I)])(prog,0x8B82,C.byref(ok));assert ok.value
gl('glUseProgram',None,[U])(prog)
loc=lambda n:gl('glGetUniformLocation',I,[U,S])(prog,n.encode())
def u1(n,v):gl('glUniform1f',None,[I,F])(loc(n),v)
def u2(n,a,b):gl('glUniform2f',None,[I,F,F])(loc(n),a,b)
def audio(bands,zones,pulse=0.):
 gl('glUniform3f',None,[I,F,F,F])(loc('uAudioBands'),*bands)
 gl('glUniform4f',None,[I,F,F,F,F])(loc('uAudioZones'),*zones)
 u1('uAudioPulse',pulse)
for unit,(name,path) in enumerate([('uPlate','observatory-clean.webp'),('uIone','ione-seated.webp'),('uBlinkTexture','ione-blink.webp'),('uCat','companion.webp'),('uReadTexture','ione-reading.webp'),('uWest','observatory-west.webp')]):
 img=Image.open(root/'public/art'/path).convert('RGBA');data=img.tobytes();tex=U()
 gl('glGenTextures',None,[I,C.POINTER(U)])(1,C.byref(tex));gl('glActiveTexture',None,[U])(0x84C0+unit);gl('glBindTexture',None,[U,U])(0x0DE1,tex)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:gl('glTexParameteri',None,[U,U,I])(0x0DE1,k,v)
 gl('glTexImage2D',None,[U,I,I,I,I,I,U,U,P])(0x0DE1,0,0x1908,img.width,img.height,0,0x1908,0x1401,C.cast(C.c_char_p(data),P))
 gl('glUniform1i',None,[I,I])(loc(name),unit)
u2('uSize',w,h);u2('uRenderSize',w,h);gl('glUniform4f',None,[I,F,F,F,F])(loc('uPlacement'),900,105,704,759)
u1('uMotion',.9);u1('uStarlight',.8);u1('uNebulaRadiance',.85);u1('uSkyRadiance',.85);u1('uCompanion',1.)
vao=U();gl('glGenVertexArrays',None,[I,C.POINTER(U)])(1,C.byref(vao));gl('glBindVertexArray',None,[U])(vao)
gl('glViewport',None,[I,I,I,I])(0,0,w,h)
if len(sys.argv)>1 and sys.argv[1]=='--panorama':
 from PIL import ImageChops, ImageStat
 u1('uTime',.2);u1('uWorldTime',7.);u1('uEnvironment',.8);u1('uCinematic',.65)
 u1('uCinemaLantern',.52)
 reference=None
 for width in (1817,2069,3079):
  extension=width-w
  surface=egl('eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(d,conf,(I*5)(0x3057,width,0x3056,h,0x3038))
  assert surface and egl('eglMakeCurrent',U,[P,P,P,P])(d,surface,surface,ctx)
  gl('glViewport',None,[I,I,I,I])(0,0,width,h);u2('uRenderSize',width,h);u1('uPanoramaLeft',extension)
  gl('glDrawArrays',None,[U,I,I])(4,0,3)
  data=C.create_string_buffer(width*h*4)
  gl('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,width,h,0x1908,0x1401,data)
  assert gl('glGetError',U,[])()==0
  image=Image.frombytes('RGBA',(width,h),data.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB')
  central=image.crop((extension+100,0,width,h))
  if reference is None:reference=central
  delta=sum(ImageStat.Stat(ImageChops.difference(reference,central)).mean)/3
  assert delta < .5,(width,delta)
  if extension:
   assert sum(ImageStat.Stat(image.crop((0,0,extension,h))).stddev)>30
   audio((.85,.65,.5),(0.,1.,0.,0.))
   gl('glDrawArrays',None,[U,I,I])(4,0,3)
   gl('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,width,h,0x1908,0x1401,data)
   audible=Image.frombytes('RGBA',(width,h),data.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB')
   wing_delta=sum(ImageStat.Stat(ImageChops.difference(image.crop((0,0,extension,400)),audible.crop((0,0,extension,400)))).mean)/3
   assert wing_delta>1.,(width,wing_delta)
   print(f'{width} × {h}: west wing audio mean RGB delta {wing_delta:.3f}')
   audio((0.,0.,0.),(0.,0.,0.,0.))
  print(f'{width} × {h}: original registered area mean RGB delta {delta:.4f}')
  if len(sys.argv)>2:image.save(Path(sys.argv[2])/f'panorama-{width}.png')
  assert egl('eglMakeCurrent',U,[P,P,P,P])(d,surf,surf,ctx)
  egl('eglDestroySurface',U,[P,P])(d,surface)
 print('GLES3: both panoramic widths maintain the original character and room coordinates.')
 sys.exit(0)
if len(sys.argv)>1 and sys.argv[1]=='--resolutions':
 from PIL import ImageChops, ImageStat
 import time
 u1('uTime',.2);u1('uWorldTime',7.);u1('uEnvironment',.8);u1('uCinematic',.65)
 u1('uReading',1.);u1('uCinemaLantern',.52)
 u1('uCosmicKind',2.);u1('uCosmicProgress',.5);u1('uCosmicOpacity',.7)
 u1('uCinemaEvent',.56);gl('glUniform3f',None,[I,F,F,F])(loc('uCinemaColor'),.2,.83,.66)
 reference=None
 # Exact art, Eco, Balanced, Native for 4K 16:9, 5K ultrawide, and 32:9 fit.
 for width,height in [(1817,866),(1259,600),(2099,1000),(4622,2203),(4531,2160),(3021,1440)]:
  surface=egl('eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(d,conf,(I*5)(0x3057,width,0x3056,height,0x3038))
  assert surface and egl('eglMakeCurrent',U,[P,P,P,P])(d,surface,surface,ctx)
  gl('glViewport',None,[I,I,I,I])(0,0,width,height);u2('uRenderSize',width,height)
  start=time.perf_counter()
  gl('glDrawArrays',None,[U,I,I])(4,0,3)
  data=C.create_string_buffer(width*height*4)
  gl('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,width,height,0x1908,0x1401,data)
  assert gl('glGetError',U,[])()==0
  elapsed=(time.perf_counter()-start)*1000
  image=Image.frombytes('RGBA',(width,height),data.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB')
  thumb=image.resize((454,216),Image.Resampling.LANCZOS)
  if reference is None:reference=thumb
  delta=sum(ImageStat.Stat(ImageChops.difference(reference,thumb)).mean)/3
  assert delta<3.,(width,height,delta)
  print(f'{width} × {height}: normalized mean channel delta {delta:.3f}; software render/read {elapsed:.0f} ms')
  if len(sys.argv)>2: image.save(Path(sys.argv[2])/f'resolution-{width}x{height}.png')
  assert egl('eglMakeCurrent',U,[P,P,P,P])(d,surf,surf,ctx)
  egl('eglDestroySurface',U,[P,P])(d,surface)
 print('GLES3: all six render sizes preserve the registered composition.')
 sys.exit(0)
if len(sys.argv)>2 and sys.argv[1]=='--video':
 import subprocess, math
 cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',f'{w}x{h}','-framerate','15','-i','-','-vf','vflip,scale=1280:-2','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-an',sys.argv[2]]
 with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
  for i in range(90):
   t=i/15
   u1('uTime',t);u1('uWorldTime',t*.8);u1('uEnvironment',.8)
   u1('uBlink',max(0.,1-abs(t-2.8)/.115))
   p=(t-2.)/1.8
   opacity=max(0.,min(1.,p*8,(1-p)*5))
   u1('uMeteorProgress',max(0.,min(1.,p)));u1('uMeteorOpacity',opacity*opacity*(3-2*opacity))
   gl('glDrawArrays',None,[U,I,I])(4,0,3)
   data=C.create_string_buffer(w*h*4);gl('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,w,h,0x1908,0x1401,data)
   assert gl('glGetError',U,[])()==0
   enc.stdin.write(data.raw)
  enc.stdin.close()
  assert enc.wait()==0
 print('GLES3: six-second silent animation preview encoded.')
 sys.exit(0)
frames=[]
for t,blink,world,meteor,environment in [(.2,0.,0.,0.,.8),(2.8,1.,0.,0.,.8),(.2,0.,7.,0.,.8),(.2,0.,19.,.55,.8),(.2,0.,0.,0.,0.),(.2,0.,40.,0.,0.),(.2,0.,19.,0.,.8)]:
 u1('uTime',t);u1('uBlink',blink);u1('uWorldTime',world);u1('uEnvironment',environment);u1('uMeteorProgress',meteor);u1('uMeteorOpacity',1. if meteor else 0.);gl('glDrawArrays',None,[U,I,I])(4,0,3)
 data=C.create_string_buffer(w*h*4);gl('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,w,h,0x1908,0x1401,data)
 assert gl('glGetError',U,[])()==0
 frames.append(data.raw)
 if len(sys.argv)>1:Image.frombytes('RGBA',(w,h),data.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(Path(sys.argv[1])/f'rig-{len(frames)}.png')
# Render matched baseline and independently disabled controls at the exact same clocks.
def render_controls(nebula,sky,cat,reading=0.,celestial=0.,blink=0.,page=0.,grip=0.,ear=0.,tail=0.,cosmic=0.,cosmic_progress=0.,cosmic_opacity=0.,breath=0.,notice=0.,light=0.,cinema=0.,cue=(.4,.32,.92),event=0.,lantern=.52):
 u1('uTime',.2);u1('uWorldTime',7.);u1('uEnvironment',.8);u1('uMeteorOpacity',0.);u1('uBlink',0.)
 u1('uNebulaRadiance',nebula);u1('uSkyRadiance',sky);u1('uCompanion',cat);u1('uReading',reading);u1('uCelestial',celestial);u1('uBlink',blink);u1('uPageProgress',page);u1('uPageGrip',grip);u1('uCatEar',ear);u1('uCatTail',tail);u1('uCosmicKind',cosmic);u1('uCosmicProgress',cosmic_progress);u1('uCosmicOpacity',cosmic_opacity);u1('uBreath',breath);u1('uCompanionAttention',notice);u1('uCharacterLight',light);u1('uCinematic',cinema);u1('uCinemaEvent',event);u1('uCinemaLantern',lantern);gl('glUniform3f',None,[I,F,F,F])(loc('uCinemaColor'),*cue)
 gl('glDrawArrays',None,[U,I,I])(4,0,3)
 data=C.create_string_buffer(w*h*4);gl('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,w,h,0x1908,0x1401,data)
 assert gl('glGetError',U,[])()==0
 return data.raw
no_nebula=render_controls(0.,.85,1.)
no_sky=render_controls(.85,0.,1.)
no_cat=render_controls(.85,.85,0.)
reading=render_controls(.85,.85,1.,1.)
transition=render_controls(.85,.85,1.,.5,0.,1.)
celestial=render_controls(.85,.85,1.,0.,1.)
head_poses=[(f'head-{round(r*1000):04}-{round(blink*100):03}',render_controls(.85,.85,1.,r,0.,blink)) for r,blink in [(0.,0.),(.15,0.),(.30,.7),(.45,1.),(.499,0.),(.501,0.),(.60,.4),(.75,0.),(.90,0.),(1.,0.),(1.,1.)]]
pages=[(f'page-{i}',render_controls(.85,.85,1.,1.,0.,0.,v,1.)) for i,v in enumerate([.12,.25,.5,.75,.88])]
settled=render_controls(.85,.85,1.,1.,0.,0.,1.,0.)
ears=render_controls(.85,.85,1.,1.,0.,0.,0.,0.,1.,0.)
tail=render_controls(.85,.85,1.,1.,0.,0.,0.,0.,0.,1.)
cosmic=[(name,render_controls(.85,.85,1.,1.,cosmic=code,cosmic_progress=.5,cosmic_opacity=1.)) for code,name in enumerate(['shower','aurora','constellation','aion'],1)]
cosmic_off=render_controls(.85,.85,1.,1.,cosmic=2.,cosmic_progress=.5,cosmic_opacity=0.)
living_rest=render_controls(.85,.85,1.)
living_breath=render_controls(.85,.85,1.,breath=1.)
living_notice=render_controls(.85,.85,1.,notice=1.)
living_light=render_controls(.85,.85,1.,light=.8)
cinema_rest=render_controls(.85,.85,1.,1.,cinema=.65)
cinema_aurora=render_controls(.85,.85,1.,1.,cinema=.65,cue=(.2,.83,.66),event=.8,cosmic=2.,cosmic_progress=.5,cosmic_opacity=1.)
cinema_aion=render_controls(.85,.85,1.,1.,cinema=.65,cue=(1.,.17,.30),event=.8,cosmic=4.,cosmic_progress=.5,cosmic_opacity=1.)
cinema_zero=render_controls(.85,.85,1.,1.,cinema=0.,cue=(1.,.17,.30),event=.8,lantern=.9)
cinema_max=render_controls(.85,.85,1.,1.,cinema=1.,cue=(1.,.17,.30),event=1.,lantern=.74,cosmic=4.,cosmic_progress=.5,cosmic_opacity=1.)
cinema_mint=render_controls(.85,.85,1.,1.,cinema=.65,cue=(.2,.83,.66),event=.8)
cinema_crimson=render_controls(.85,.85,1.,1.,cinema=.65,cue=(1.,.17,.30),event=.8)
if len(sys.argv)>1:
 for name,data in [('reading',reading),('transition',transition),('celestial',celestial),('cat-ears',ears),('cat-tail',tail),('cinema-rest',cinema_rest),('cinema-aurora',cinema_aurora),('cinema-aion',cinema_aion),('cinema-maximum',cinema_max)]+pages+cosmic+head_poses:
  Image.frombytes('RGBA',(w,h),data).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(Path(sys.argv[1])/f'{name}.png')
assert frames[0]!=frames[1] and frames[0]!=frames[2]
assert frames[4]==frames[5], 'disabled environment must be invariant under world time'
def changed(a,b,rect):
 x1,y1,x2,y2=rect
 return sum(a[(h-1-y)*w*4+x*4:(h-1-y)*w*4+x*4+3]!=b[(h-1-y)*w*4+x*4:(h-1-y)*w*4+x*4+3] for y in range(y1,y2) for x in range(x1,x2))
for name,rect in [('sky',(300,90,450,210)),('orb',(1535,560,1644,663)),('lantern',(1663,492,1736,610)),('armillary',(1000,15,1234,186)),('left foliage',(55,180,115,410)),('right foliage',(1690,292,1810,415)),('planet',(1590,78,1710,135)),('cat breathing',(850,750,980,840))]:
 n=changed(frames[0],frames[2],rect);assert n>40,(name,n);print(name, n, 'changed pixels')
# Character and foreground architecture outside localized regions remain pixel-identical.
assert changed(frames[0],frames[2],(1210,480,1240,500))==0
assert changed(frames[0],frames[2],(70,490,100,620))==0
assert changed(frames[6],frames[3],(320,125,500,225))>40
assert changed(frames[2],no_nebula,(1210,570,1480,800))>1000
assert changed(frames[2],no_nebula,(288,50,590,155))==0
assert changed(frames[2],no_sky,(288,50,590,155))>1000
assert changed(frames[2],no_sky,(1210,570,1480,800))==0
assert changed(frames[2],no_cat,(830,750,990,850))>2000
assert changed(frames[2],no_cat,(1210,570,1480,800))==0
for name,data in [('reading',reading),('transition',transition),('celestial',celestial)]:
 assert changed(frames[2],data,(1285,115,1535,305))>100,(name,'head')
 assert changed(frames[2],data,(1050,350,1290,463))==0,(name,'book')
 assert changed(frames[2],data,(1210,570,1480,800))==0,(name,'skirt')
# Leaf and grip change locally and the complete gesture returns to the exact original cel.
assert settled==reading
for name,data in pages:
 assert changed(reading,data,(1053,285,1283,383))>25,(name,'leaf')
 assert changed(reading,data,(1065,403,1333,463))>25,(name,'grip')
 assert changed(reading,data,(1285,115,1535,285))==0,(name,'head')
 assert changed(reading,data,(1210,570,1480,800))==0,(name,'dress')
 assert changed(reading,data,(830,750,990,850))==0,(name,'companion')
assert changed(reading,ears,(827,760,919,815))>50
assert changed(reading,tail,(900,815,968,844))>50
for gesture in [ears,tail]:
 assert changed(reading,gesture,(856,813,898,831))==0,'paws remain planted'
 assert changed(reading,gesture,(1020,330,1330,470))==0,'book unchanged'
 assert changed(reading,gesture,(1210,570,1480,800))==0,'skirt unchanged'
assert cosmic_off==reading
for name,data in cosmic:
 assert changed(reading,data,(150,10,1740,330))>50,(name,'sky')
 assert changed(reading,data,(1350,233,1360,245))==0,(name,'opaque face')
 assert changed(reading,data,(1210,570,1480,800))==0,(name,'skirt')
 print(name,changed(reading,data,(150,10,1740,330)),'sky pixels changed')
# The same head silhouette follows the turn. Adjacent midpoint frames must
# stay close even when the caller supplies no transition blink.
head=dict(head_poses)
for name,data in head_poses:
 assert changed(reading,data,(1050,350,1290,463))==0,(name,'book')
 assert changed(reading,data,(1210,570,1480,800))==0,(name,'skirt')
 assert changed(reading,data,(830,750,990,850))==0,(name,'cat')
assert changed(head['head-1000-000'],head['head-1000-100'],(1320,200,1400,280))>40,'reading blink'
def mean_delta(a,b,rect):
 x1,y1,x2,y2=rect
 total=0
 for y in range(y1,y2):
  for x in range(x1,x2):
   k=(h-1-y)*w*4+x*4
   total+=sum(abs(a[k+j]-b[k+j]) for j in range(3))
 return total/((x2-x1)*(y2-y1)*3)
delta=mean_delta(head['head-0499-000'],head['head-0501-000'],(1280,115,1540,305))
print('head midpoint mean channel delta',round(delta,3))
assert delta<2.0,'head transition must not contain a hard pose cut'
# Chest breath must not affect the head, the book or the seated skirt.
assert changed(living_rest,living_breath,(1360,325,1510,403))>100,'breathing garment'
for name,data in [('breath',living_breath),('notice',living_notice),('light',living_light)]:
 for rect in [(1050,350,1290,463),(1210,570,1480,800),(830,750,990,850)]:
  assert changed(living_rest,data,rect)==0,(name,rect)
assert changed(living_rest,living_breath,(1285,115,1535,290))==0,'neck and face anchored during breathing'
assert changed(living_rest,living_notice,(1285,115,1535,290))>100,'companion glance'
assert changed(living_rest,living_light,(1285,115,1535,290))>100,'reflected light'
# Fixed cervical base remains pixel-identical at each tested head pose.
# Restrict to visible skin below the moving jaw, above the garment.
for name,data in head_poses:
 assert changed(head['head-0000-000'],data,(1374,300,1390,304))==0,(name,'fixed cervical base')
print('GLES3: cervical base, isolated breathing, companion glance and prior regression checks passed.')

# Off is exact, even if other cinematic uniforms contain active cues.
assert cinema_zero==reading,'zero cinematic lighting must preserve the prior render'
for name,rect in [('floor',(350,700,800,775)),('face',(1320,160,1440,280)),('cat',(850,780,955,830)),('dress bounce',(1030,776,1250,845))]:
 n=changed(cinema_rest,reading,rect)
 print('cinema',name,n,'changed pixels')
 assert n>50,(name,n)
# Equal-intensity cue colours must differ on the floor and character rim,
# independent of their sky animations.
assert changed(cinema_mint,cinema_crimson,(350,700,800,775))>100
assert changed(cinema_mint,cinema_crimson,(1320,160,1440,280))>100
# Keep changes gentle, under 15/255 average per channel even at full intensity.
assert mean_delta(cinema_max,dict(cosmic)['aion'],(1280,115,1540,305))<15
assert mean_delta(cinema_rest,reading,(0,0,w,h))<8
print('GLES3: forty-eight total frames; cinematic zero identity, local colour transfer, floor and subject lighting, highlight restraint.')
# One frozen scene, independently isolated frequency and response zones.
def audio_frame(bands,zones,pulse=0.):
 audio(bands,zones,pulse)
 return render_controls(.85,.85,1.,reading=1.,cinema=0.)
silent=audio_frame((0.,0.,0.),(1.,1.,1.,1.))
off=audio_frame((1.,1.,1.),(0.,0.,0.,0.),1.)
assert silent==off,'zero strength must retain the exact silent frame'
dress_bass=audio_frame((1.,0.,0.),(1.,0.,0.,0.),.6)
dress_mid=audio_frame((0.,1.,0.),(1.,0.,0.,0.))
sky_only=audio_frame((1.,1.,.8),(0.,1.,0.,0.))
star_only=audio_frame((0.,0.,1.),(0.,0.,1.,0.))
ambient_only=audio_frame((1.,1.,0.),(0.,0.,0.,1.))
for name,frame,rect,min_pixels in [
 ('dress bass',dress_bass,(1210,570,1480,800),2000),
 ('dress mid',dress_mid,(1210,570,1480,800),500),
 ('sky bands',sky_only,(280,50,650,300),1000),
 ('tights treble',star_only,(1030,450,1250,700),15),
 ('ambient',ambient_only,(1530,540,1650,670),500)]:
 n=changed(silent,frame,rect); print(name,n,'changed pixels'); assert n>min_pixels,(name,n)
 assert mean_delta(silent,frame,(1360,235,1377,255))<.2,(name,'face protected')
 assert changed(silent,frame,(856,813,898,831))==0,(name,'cat paws protected')
assert changed(silent,dress_bass,(280,50,650,300))==0
assert changed(silent,sky_only,(1210,570,1480,800))==0
assert changed(silent,star_only,(280,50,650,300))==0
assert changed(silent,ambient_only,(1210,570,1480,800))==0
assert mean_delta(silent,dress_bass,(1210,570,1480,800))>3
audio_output=os.environ.get('IONE_AUDIO_QA') or (sys.argv[1] if len(sys.argv)>1 else None)
if audio_output:
 for name,frame in [('audio-silent',silent),('audio-dress-bass',dress_bass),('audio-dress-mid',dress_mid),('audio-sky',sky_only),('audio-treble',star_only),('audio-ambient',ambient_only)]:
  Image.frombytes('RGBA',(w,h),frame).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(Path(audio_output)/f'{name}.png')
print('GLES3: independent audio zones, zero-strength identity and protected face/companion passed.')
