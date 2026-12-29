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
for unit,(name,path) in enumerate([('uPlate','observatory-clean.webp'),('uIone','ione-seated.webp'),('uBlinkTexture','ione-blink.webp')]):
 img=Image.open(root/'public/art'/path).convert('RGBA');data=img.tobytes();tex=U()
 gl('glGenTextures',None,[I,C.POINTER(U)])(1,C.byref(tex));gl('glActiveTexture',None,[U])(0x84C0+unit);gl('glBindTexture',None,[U,U])(0x0DE1,tex)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:gl('glTexParameteri',None,[U,U,I])(0x0DE1,k,v)
 gl('glTexImage2D',None,[U,I,I,I,I,I,U,U,P])(0x0DE1,0,0x1908,img.width,img.height,0,0x1908,0x1401,C.cast(C.c_char_p(data),P))
 gl('glUniform1i',None,[I,I])(loc(name),unit)
u2('uSize',w,h);gl('glUniform4f',None,[I,F,F,F,F])(loc('uPlacement'),900,105,704,759)
u1('uMotion',.9);u1('uStarlight',.8);u1('uAudio',.65)
vao=U();gl('glGenVertexArrays',None,[I,C.POINTER(U)])(1,C.byref(vao));gl('glBindVertexArray',None,[U])(vao)
gl('glViewport',None,[I,I,I,I])(0,0,w,h)
if len(sys.argv)>2 and sys.argv[1]=='--video':
 import subprocess, math
 cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',f'{w}x{h}','-framerate','15','-i','-','-vf','vflip,scale=1280:-2','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-an',sys.argv[2]]
 with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
  for i in range(90):
   t=i/15
   u1('uTime',t);u1('uWorldTime',t*.8);u1('uEnvironment',.8)
   u1('uAudio',0.);u1('uBlink',max(0.,1-abs(t-2.8)/.115))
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
assert frames[0]!=frames[1] and frames[0]!=frames[2]
assert frames[4]==frames[5], 'disabled environment must be invariant under world time'
def changed(a,b,rect):
 x1,y1,x2,y2=rect
 return sum(a[(h-1-y)*w*4+x*4:(h-1-y)*w*4+x*4+3]!=b[(h-1-y)*w*4+x*4:(h-1-y)*w*4+x*4+3] for y in range(y1,y2) for x in range(x1,x2))
for name,rect in [('sky',(300,90,450,210)),('orb',(1535,560,1644,663)),('lantern',(1663,492,1736,610)),('armillary',(1000,15,1234,186))]:
 n=changed(frames[0],frames[2],rect);assert n>40,(name,n);print(name, n, 'changed pixels')
# Character and foreground architecture outside localized regions remain pixel-identical.
assert changed(frames[0],frames[2],(1210,480,1240,500))==0
assert changed(frames[0],frames[2],(70,490,100,620))==0
assert changed(frames[6],frames[3],(320,125,500,225))>40
print('GLES3: shader compiled and linked; seven frames rendered, independent environmental changes and off-state invariance verified; no GL errors.')
