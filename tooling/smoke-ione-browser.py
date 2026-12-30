"""Optional production Chromium smoke check (Playwright + Pillow + Chromium).
Run after npm run build:ione; serves only the local build on loopback.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from io import BytesIO
import os
import shutil
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/'apps/ione/dist'
assert (root/'index.html').is_file(), 'Build IONE first'
class LocalBuildHandler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path=='/favicon.ico':
   self.send_response(204)
   self.end_headers()
   return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(LocalBuildHandler,directory=root))
thread=Thread(target=server.serve_forever,daemon=True)
thread.start()
entry=f'http://127.0.0.1:{server.server_port}/'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),
      args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
  page=browser.new_page(viewport={'width':1280,'height':720},reduced_motion='reduce')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(entry)
  page.wait_for_selector('#rig:visible',timeout=45000)
  assert page.locator('#panel').is_hidden()
  page.goto(entry+'?preview')
  page.wait_for_selector('#rig:visible',timeout=45000)
  assert page.locator('#panel').is_visible()
  assert page.locator('#cinematic').input_value()=='65'
  def set_light(value):
   page.evaluate('(v)=>wallpaperPropertyListener.applyUserProperties({cinematic:{value:v}})',value)
   page.wait_for_function('(v)=>document.querySelector("#status").value.includes("Cinema: "+v+"%")',arg=value)
   assert page.locator('#cinematic').input_value()==str(value)
  set_light(0)
  before=page.screenshot()
  set_light(100)
  after=page.screenshot()
  def crop(data):
   return Image.open(BytesIO(data)).convert('RGB').crop((450,25,1270,710))
  assert ImageChops.difference(crop(before),crop(after)).getbbox(), 'lighting must alter actual visible pixels'
  set_light(0)
  assert not ImageChops.difference(crop(before),crop(page.screenshot())).getbbox(), 'zero restores the paused render'
  page.locator('#cinematic').evaluate("(el)=>{el.value=65;el.dispatchEvent(new Event('input'))}")
  page.wait_for_function('document.querySelector("#status").value.includes("Cinema: 65%")')
  # Preview-only spectrum slider exercises the same WebGL/audio-zone uniforms.
  page.evaluate("wallpaperPropertyListener.applyUserProperties({audioStrength:{value:100},dressAudio:{value:100},skyAudio:{value:0},starAudio:{value:0},ambientAudio:{value:0}})")
  assert page.locator('#audioStrength').input_value()=='100'
  assert page.locator('#skyAudio').input_value()=='0'
  silent=page.screenshot()
  page.locator('#test-band').select_option('bass')
  page.locator('#test').evaluate("(el)=>{el.value=100;el.dispatchEvent(new Event('input'))}")
  page.wait_for_function('document.querySelector("#status").value.includes("Bands B/M/T: 100.0 / 0.0 / 0.0")')
  assert ImageChops.difference(crop(silent),crop(page.screenshot())).getbbox(), 'bass must visibly affect the dress'
  page.evaluate("wallpaperPropertyListener.applyUserProperties({audioStrength:{value:0}})")
  page.wait_for_function('document.querySelector("#status").value.includes("Strength: 0%")')
  assert not ImageChops.difference(crop(silent),crop(page.screenshot())).getbbox(), 'master zero restores silent frame'
  page.locator('#test').evaluate("(el)=>{el.value=0;el.dispatchEvent(new Event('input'))}")
  page.set_viewport_size({'width':3840,'height':2160})
  page.evaluate("wallpaperPropertyListener.applyUserProperties({quality:{value:'native'}})")
  page.wait_for_function("document.querySelector('#rig').width>4500 && document.querySelector('#status').value.includes('native')")
  assert page.locator('#quality').input_value()=='native'
  page.evaluate("wallpaperPropertyListener.applyUserProperties({quality:{value:'eco'}})")
  page.wait_for_function("document.querySelector('#rig').width*document.querySelector('#rig').height<=756000")
  page.set_viewport_size({'width':3440,'height':1440})
  page.wait_for_function("document.querySelector('#art').dataset.panorama==='true'")
  assert page.locator('#backdrop').is_hidden()
  assert page.locator('#panorama-wing').is_visible()
  for width,height in [(3440,1440),(5120,1440),(5120,2160)]:
   page.set_viewport_size({'width':width,'height':height})
   page.wait_for_function("Math.abs(document.querySelector('#rig').getBoundingClientRect().width-innerWidth)<1 && Math.abs(document.querySelector('#art').getBoundingClientRect().bottom-innerHeight)<1")
   assert page.evaluate("Math.abs(document.querySelector('#rig').getBoundingClientRect().left)<1")
   assert page.evaluate("Math.abs(document.querySelector('#art').getBoundingClientRect().bottom-innerHeight)<1")
   assert page.locator('#backdrop').is_hidden()
  page.set_viewport_size({'width':3440,'height':1440})
  page.evaluate("wallpaperPropertyListener.applyUserProperties({framing:{value:'fill'}})")
  page.wait_for_function("document.querySelector('#art').dataset.panorama==='false'")
  assert page.locator('#backdrop').is_hidden()
  page.evaluate("wallpaperPropertyListener.applyUserProperties({framing:{value:'auto'},diagnostics:{value:true}})")
  page.wait_for_selector('#runtime:visible')
  assert page.locator('#rig').is_visible()
  page.evaluate('wallpaperPropertyListener.applyUserProperties({rig:{value:false}})')
  assert page.locator('#plate').is_visible()
  page.evaluate('wallpaperPropertyListener.applyUserProperties({rig:{value:true}})')
  page.wait_for_selector('#rig:visible',timeout=45000)
  assert not errors, errors
  browser.close()
  print('Chromium: production render, hidden panel, cinematic slider and host roundtrip, zero identity, quality budgets, framing, diagnostics and fallback passed.')
finally:
 server.shutdown()
 server.server_close()
