"""Optional Chromium smoke check: python -m pip install playwright pillow; python tooling/smoke-browser.py."""
from pathlib import Path
import os
import math
import tempfile
from io import BytesIO
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

def changed_fraction(before, after):
    """Compare actual central canvas pixels, excluding the diagnostics overlay."""
    a=Image.open(BytesIO(before)).convert("RGB")
    b=Image.open(BytesIO(after)).convert("RGB")
    w,h=a.size
    region=(int(w*.18),int(h*.12),int(w*.93),int(h*.72))
    diff=ImageChops.difference(a.crop(region),b.crop(region))
    r,g,blue=diff.split()
    max_channel=ImageChops.lighter(ImageChops.lighter(r,g),blue)
    hist=max_channel.histogram()
    return sum(hist[12:])/sum(hist)

entry = (Path(__file__).resolve().parents[1] / "apps/aion/dist/index.html").as_uri()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    page = browser.new_page(viewport={"width": 1280, "height": 720}, reduced_motion="reduce")
    errs = []
    page.on("pageerror", lambda err: errs.append(str(err)))
    page.on("console", lambda msg: errs.append(msg.text) if msg.type == "error" else None)
    page.goto(entry)
    page.wait_for_selector("canvas[data-ready=true]", timeout=45000)
    assert page.locator("#controls").is_hidden()
    assert page.locator("#fallback").is_hidden()
    assert page.evaluate("getComputedStyle(document.body).margin") == "0px"
    for w, h in [(3840,2160),(3440,1440),(5120,2160),(5120,1440)]:
        page.set_viewport_size({"width":w,"height":h})
        ratio = min(1, math.sqrt(2_100_000/(w*h)))
        expected = [math.floor(w*ratio), math.floor(h*ratio)]
        page.wait_for_function("(d) => {const c=document.querySelector('canvas');return c.width===d[0] && c.height===d[1]}",arg=expected,timeout=45000)
        print("balanced framing", w, h, page.locator("canvas").evaluate("(c)=>[c.width,c.height]"))
    page.set_viewport_size({"width":1280,"height":720})
    page.wait_for_function("document.querySelector('canvas').width === 1280")
    page.evaluate("wallpaperPropertyListener.applyUserProperties({hud:{value:true},quality:{value:'eco'},speed:{value:0}})")
    assert page.locator("#hud").evaluate("(el)=>!el.hidden")
    page.evaluate("wallpaperPropertyListener.applyGeneralProperties({fps:{value:30}})")
    assert "30 FPS" in page.locator("#status").text_content()
    page.evaluate("wallpaperPropertyListener.setPaused(true)")
    page.evaluate("wallpaperPropertyListener.setPaused(false)")
    page.goto(entry+"?preview")
    page.wait_for_selector("canvas[data-ready=true]", timeout=45000)
    assert page.locator("#controls").is_visible()
    before = page.locator("canvas").screenshot()
    page.locator("#preset").select_option("amber")
    page.wait_for_timeout(500)
    after = page.locator("canvas").screenshot()
    assert before != after, "Amber must change the visible render"
    page.locator("#preset").select_option("horizon")
    page.wait_for_timeout(500)
    assert after != page.locator("canvas").screenshot(), "Horizon must change the visible render"
    page.evaluate("wallpaperPropertyListener.applyUserProperties({preset:{value:'redshift'},cinematic:{value:false},events:{value:false},background:{value:35},intensity:{value:75}})")
    assert page.locator("#preset").input_value() == "redshift"
    assert not page.locator("#cinematic").is_checked()
    assert not page.locator("#events").is_checked()
    assert page.locator("#background").input_value() == "35"
    assert page.locator("#intensity").input_value() == "75"
    page.locator("#hud-toggle").check()
    assert page.locator("#hud").evaluate("(el)=>!el.hidden")
    page.locator("#reset").click()
    assert page.locator("#hud").is_hidden()
    assert page.locator("#preset").input_value() == "original"
    assert page.locator("#cinematic").is_checked()
    assert not errs, errs
    print("PASS: file:// rendering, shader compilation, resize, host properties, palette rendering and preview controls")
    page.screenshot(path=os.environ.get("AION_SCREENSHOT", str(Path(tempfile.gettempdir()) / "aion-preview.png")))
    # Preview each rare event at its peak with motion paused. Hide DOM overlays
    # so only shader pixels count in the comparisons.
    page.evaluate("wallpaperPropertyListener.applyUserProperties({phenomena:{value:'full'},phenomenaIntensity:{value:100},hud:{value:true},speed:{value:0},cinematic:{value:false}})")
    page.wait_for_timeout(350)
    hidden_style=page.add_style_tag(content="#controls,#hud { visibility:hidden !important; }")
    quiet=page.locator("canvas").screenshot()
    for event in ["Tidal stream","Bipolar outflow","Lensing echo"]:
        page.evaluate("document.querySelector('#preview-event').click()")
        page.wait_for_function("name=>document.querySelector('#hud-event').textContent===name",arg=event)
        fraction=changed_fraction(quiet,page.locator("canvas").screenshot())
        assert fraction > .001, f"{event} failed to change visible shader pixels: {fraction:.3%}"
        print(f"PASS: {event} actual shader pixels changed {fraction:.1%}")
    page.evaluate("wallpaperPropertyListener.applyUserProperties({phenomena:{value:'off'}})")
    page.wait_for_function("document.querySelector('#hud-event').textContent==='Quiescent'")
    assert changed_fraction(quiet,page.locator("canvas").screenshot()) < .001
    hidden_style.evaluate("(el)=>el.remove()")
    assert not errs, errs
    print("PASS: observatory telemetry and optional phenomena return to baseline")
    # A desktop host may forward only legacy MouseEvents. Instrument actual GL
    # draw calls before load to test a live loop, rather than only screenshots.
    live = browser.new_page(viewport={"width": 640, "height": 360}, reduced_motion="no-preference")
    live.on("pageerror", lambda err: errs.append(str(err)))
    live.on("console", lambda msg: errs.append(msg.text) if msg.type == "error" else None)
    live.add_init_script("""window.drawCalls=0;
      window.audioRegistrations=0;
      window.timeUniforms=[];
      const names=new WeakMap();
      const locate=WebGL2RenderingContext.prototype.getUniformLocation;
      WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){
        const location=locate.call(this,program,name);if(location) names.set(location,name);return location;
      };
      const uniform=WebGL2RenderingContext.prototype.uniform1f;
      WebGL2RenderingContext.prototype.uniform1f=function(location,value){
        if(names.get(location)==='time') window.timeUniforms.push(value);
        return uniform.call(this,location,value);
      };
      window.wallpaperRegisterAudioListener=fn=>{window.audioRegistrations++;window.injectAudio=fn;};
      for(const key of ['drawArrays','drawElements']) {
        const original=WebGL2RenderingContext.prototype[key];
        WebGL2RenderingContext.prototype[key]=function(...args){window.drawCalls++;return original.apply(this,args);};
      }""")
    live.goto(entry)
    live.wait_for_selector("canvas[data-ready=true]", timeout=45000)
    live.evaluate("""wallpaperPropertyListener.applyUserProperties({speed:{value:0},cinematic:{value:false},events:{value:false},diagnostics:{value:true}})""")
    # Keep diagnostics text available to assertions but exclude its changing pixels.
    live.add_style_tag(content="#diagnostics-panel { visibility: hidden !important; }")
    live.wait_for_timeout(400)
    before = live.locator("canvas").screenshot()
    live.evaluate("""document.querySelector('#sky').dispatchEvent(new MouseEvent('mousemove',{clientX:600,clientY:40,bubbles:true}))""")
    live.wait_for_timeout(900)
    assert "Mouse: 1" in live.locator("#diagnostics-panel").text_content()
    assert before != live.locator("canvas").screenshot(), "Legacy MouseEvent must change actual canvas rendering"
    live.evaluate("document.querySelector('#sky').dispatchEvent(new MouseEvent('mousemove',{clientX:385,clientY:185,bubbles:true}))")
    live.wait_for_timeout(1800)
    field_off = live.locator("canvas").screenshot()
    live.evaluate("wallpaperPropertyListener.applyUserProperties({cursorField:{value:100}})")
    live.wait_for_timeout(500)
    field_on = live.locator("canvas").screenshot()
    fraction=changed_fraction(field_off,field_on)
    assert fraction > .025, f"Cursor field affected too few pixels: {fraction:.3%}"
    print(f"PASS: cursor plasma field changed {fraction:.1%} of central pixels by >=12 levels")
    live.evaluate("wallpaperPropertyListener.applyUserProperties({cursor:{value:0},audio:{value:true},audioStrength:{value:100}})")
    live.evaluate("wallpaperPropertyListener.applyUserProperties({audioStrength:{value:65},exposure:{value:150},intensity:{value:150}})")
    live.wait_for_timeout(700)
    assert live.evaluate("window.audioRegistrations") == 1
    silent = live.locator("canvas").screenshot()
    live.evaluate("window.audioTimer=setInterval(()=>injectAudio(Array(128).fill(.012)),30)")
    live.wait_for_timeout(1800)
    assert "Audio: enabled" in live.locator("#diagnostics-panel").text_content()
    assert "Bands: 0 / 0 / 0" not in live.locator("#diagnostics-panel").text_content()
    reactive=live.locator("canvas").screenshot()
    fraction=changed_fraction(silent,reactive)
    assert fraction > .025, f"Low-level native audio affected too few pixels: {fraction:.3%}"
    print(f"PASS: low-level native audio changed {fraction:.1%} of central pixels by >=12 levels at high exposure/intensity")
    live.evaluate("clearInterval(window.audioTimer); wallpaperPropertyListener.applyUserProperties({audio:{value:false}})")
    live.wait_for_timeout(500)
    assert "Bands: 0 / 0 / 0" in live.locator("#diagnostics-panel").text_content()
    original = live.locator("canvas").screenshot()
    live.evaluate("wallpaperPropertyListener.applyUserProperties({exposure:{value:100}})")
    live.wait_for_timeout(500)
    assert original != live.locator("canvas").screenshot(), "Exposure must change actual canvas"
    live.evaluate("wallpaperPropertyListener.applyUserProperties({quality:{value:'adaptive'}})")
    live.wait_for_timeout(400)
    assert "adaptive" in live.locator("#diagnostics-panel").text_content()
    print("PASS: native audio callback, visual response, audio off, exposure, adaptive mode")
    live.evaluate("wallpaperPropertyListener.setPaused(true)")
    count = live.evaluate("window.drawCalls")
    live.set_viewport_size({"width":800,"height":450})
    live.wait_for_timeout(450)
    assert live.evaluate("window.drawCalls") == count, "Host pause must halt GL drawing"
    assert live.locator("canvas").evaluate("(c)=>c.width") == 640, "Paused resize must defer buffer allocation"
    live.evaluate("wallpaperPropertyListener.setPaused(false)")
    live.wait_for_function("n=>window.drawCalls>n",arg=count)
    assert live.locator("canvas").evaluate("(c)=>c.width") == 800
    assert "signals: 2" in live.locator("#diagnostics-panel").text_content()
    assert not errs, errs
    print("PASS: mouse-only desktop input, rendered parallax, host pause cancels GL draws, deferred resize and resume")
    # Exercise a compositor-like stall without actually moving the cursor.
    live.evaluate("wallpaperPropertyListener.applyUserProperties({speed:{value:100},quality:{value:'balanced'}})")
    live.wait_for_function("window.timeUniforms.length > 2")
    mark = live.evaluate("""() => {
      const mark=window.timeUniforms.length;
      window.dispatchEvent(new Event('blur'));
      const until=performance.now()+250; while(performance.now()<until){}
      window.dispatchEvent(new Event('focus'));
      return mark;
    }""")
    live.wait_for_function("n=>window.timeUniforms.length>n",arg=mark)
    step = live.evaluate("n=>window.timeUniforms[n]-window.timeUniforms[n-1]",mark)
    assert 0 < step <= .034, f"Simulation jumped after main-thread stall: {step}"
    live.wait_for_function("Number(document.querySelector('#diagnostics-panel').value.match(/Focus: (\\d+)/)?.[1]) >= 2")
    assert not errs, errs
    print("PASS: focus transition and 250 ms stall do not jump shader time")
    if os.environ.get("AION_RELEASE_PATH"):
        release=browser.new_page(viewport={"width":1280,"height":720},reduced_motion="reduce")
        release.on("pageerror",lambda err: errs.append(str(err)))
        release.on("console",lambda msg: errs.append(msg.text) if msg.type=="error" else None)
        release.goto((Path(os.environ["AION_RELEASE_PATH"])/"index.html").resolve().as_uri())
        release.wait_for_selector("canvas[data-ready=true]",timeout=45000)
        assert release.locator("#fallback").is_hidden()
        assert release.locator("#controls").is_hidden()
        assert not errs, errs
        print("PASS: clean release package renders offline")
    browser.close()
