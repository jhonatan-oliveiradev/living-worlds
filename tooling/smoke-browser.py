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
    assert page.locator("#hud").is_visible()
    page.evaluate("wallpaperPropertyListener.applyGeneralProperties({fps:{value:30}})")
    assert "30 FPS" in page.locator("#status").text_content()
    page.evaluate("wallpaperPropertyListener.setPaused(true)")
    page.evaluate("wallpaperPropertyListener.setPaused(false)")
    page.goto(entry+"?preview")
    page.wait_for_selector("canvas[data-ready=true]", timeout=45000)
    assert page.locator("#controls").is_visible()
    page.locator("#hud-toggle").check()
    assert page.locator("#hud").is_visible()
    page.locator("#reset").click()
    assert page.locator("#hud").is_hidden()
    assert not errs, errs
    print("PASS: file:// rendering, shader compilation, resize, host properties and preview controls")
    page.screenshot(path=os.environ.get("AION_SCREENSHOT", str(Path(tempfile.gettempdir()) / "aion-preview.png")))
    browser.close()
