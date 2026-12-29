"""Optional Chromium smoke check: python -m pip install playwright; python tooling/smoke-browser.py."""
from pathlib import Path
import os
import math
import tempfile
from playwright.sync_api import sync_playwright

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
    # A desktop host may forward only legacy MouseEvents. Instrument actual GL
    # draw calls before load to test a live loop, rather than only screenshots.
    live = browser.new_page(viewport={"width": 640, "height": 360}, reduced_motion="no-preference")
    live.on("pageerror", lambda err: errs.append(str(err)))
    live.on("console", lambda msg: errs.append(msg.text) if msg.type == "error" else None)
    live.add_init_script("""window.drawCalls=0;
      for(const key of ['drawArrays','drawElements']) {
        const original=WebGL2RenderingContext.prototype[key];
        WebGL2RenderingContext.prototype[key]=function(...args){window.drawCalls++;return original.apply(this,args);};
      }""")
    live.goto(entry)
    live.wait_for_selector("canvas[data-ready=true]", timeout=45000)
    live.evaluate("""wallpaperPropertyListener.applyUserProperties({speed:{value:0},cinematic:{value:false},events:{value:false},diagnostics:{value:true}})""")
    live.wait_for_timeout(400)
    before = live.locator("canvas").screenshot()
    live.evaluate("""document.querySelector('#sky').dispatchEvent(new MouseEvent('mousemove',{clientX:600,clientY:40,bubbles:true}))""")
    live.wait_for_timeout(900)
    assert "Mouse: 1" in live.locator("#diagnostics-panel").text_content()
    assert before != live.locator("canvas").screenshot(), "Legacy MouseEvent must change actual canvas rendering"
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
    browser.close()
