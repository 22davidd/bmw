"""Optional end-to-end checks for the compiled site. Run from the project root."""
import functools
import http.server
import os
import pathlib
import tempfile
import threading
import time
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass
handler = functools.partial(Quiet, directory=str(root))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
prefix = f"http://127.0.0.1:{server.server_port}/dist/"
failures = []
def check(request):
    if not request.url.startswith(prefix) and not request.url.startswith(("data:", "blob:")):
        failures.append("Non-local resource " + request.url)
def capture(page, name):
    if os.getenv("CAPTURES"):
        page.wait_for_timeout(500)
        page.screenshot(path=str(pathlib.Path(os.getenv("CAPTURES")) / (name + ".png")))
def setup(browser, mobile):
    p = browser.new_page(viewport={"width":390 if mobile else 1200, "height":844 if mobile else 760},
                         is_mobile=mobile, has_touch=mobile, reduced_motion="reduce")
    p.set_default_timeout(120_000)
    p.on("pageerror", lambda e: failures.append(str(e)))
    p.on("console", lambda m: failures.append(m.text) if m.type=="error" else None)
    p.on("response", lambda r: failures.append(str(r.status) + " " + r.url) if r.status>=400 else None)
    p.on("request",check)
    p.goto(prefix)
    p.locator("#loading").wait_for(state="hidden")
    return p

def click(p,key):
    p.locator('[data-act="'+key+'"]').click()
def cfg(p):
    return p.evaluate("""()=>{const id=JSON.parse(localStorage['m-studio:1:last']);return JSON.parse(localStorage['m-studio:1:drafts'])[id]}""")
def choose(p,key,n):
    p.locator(f'[data-k="{key}"][data-v="{n}"]').click()
def check_group(p,k):
    obj=p.locator(f'[data-group="{k}"]')
    if obj.get_attribute("aria-expanded")!="true":
        obj.click()

def mobile(b):
    p=setup(b,True)
    capture(p,'mobile-final')
    assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
    p.locator('[data-act="models"]').tap()
    assert p.locator(".card").count()==6
    p.locator('[data-id="E46"]').tap()
    assert 'E46' in p.inner_text("#model")
    click(p,"parts")
    assert p.locator("[data-part]").count()==5
    p.locator('[data-part="all"]').tap()
    click(p,"parts")
    capture(p,'mobile-open')
    p.locator('[data-tab="1"]').tap()
    assert p.locator('[data-group="ambient"]').count()==0
    check_group(p,"cockpit")
    choose(p,"steering",1)
    assert cfg(p)["steering"]==1
    click(p,"expand")
    assert not p.locator('aside').is_visible()
    click(p,"expand")
    assert p.locator('aside').is_visible()
    p.close()
    print("Mobile touch, model selection, hinges, cabin and focus mode passed",flush=True)

def desktop(b):
    p=setup(b,False)
    print("Nested-path launch and first WebGL frame passed",flush=True)
    capture(p,'desktop-final')
    choose(p,'paint',7)
    assert cfg(p)['paint']==7
    click(p,'undo')
    assert cfg(p)['paint']==3
    click(p,'redo')
    assert cfg(p)['paint']==7
    choose(p,'finish',1)
    assert cfg(p)['finish']==1
    click(p,'save')
    p.locator('#build-name').fill('Track <A>')
    p.locator('#save-form button').click()
    assert p.evaluate("JSON.parse(localStorage['m-studio:1:saved'])[0].name")=="Track <A>"
    click(p,'reset')
    assert cfg(p)['finish']==0
    click(p,'garage')
    p.locator('[data-pair="0"]').click()
    assert p.locator('tr.diff').count()>=2
    p.locator('aside [data-side="1"]').click()
    assert p.locator('aside [data-side="1"]').get_attribute('aria-pressed')=='true'
    capture(p,"compare")
    click(p,'compare')
    click(p,'garage')
    p.locator('[data-load="0"]').click()
    assert cfg(p)['paint']==7
    print("Save, reset, undo, redo, compare and restore passed",flush=True)
    p.locator('[data-tab="2"]').click()
    choose(p,'stage',2)
    assert '622' in p.inner_text("#stats")
    check_group(p,"suspension")
    p.locator('#ride').press('Home')
    p.locator('#spring').press('End')
    assert cfg(p)['ride']==-35 and cfg(p)['spring']==160
    click(p,'bump')
    check_group(p,"move")
    p.locator('#camber').press('Home')
    p.locator('#track').press('End')
    assert cfg(p)['camber']==-5 and cfg(p)['track']==36
    print("Tuning, estimates, stance and suspension controls passed",flush=True)
    p.locator('[data-tab="0"]').click()
    check_group(p,'body')
    choose(p,'wing',3)
    choose(p,'diffuser',2)
    capture(p,'tail')
    check_group(p,'wheels')
    choose(p,'wheel',1)
    choose(p,'rim',2)
    check_group(p,'carbon')
    p.locator('[data-toggle="hood"]').click()
    click(p,'parts')
    assert p.locator('[data-part]').count()==7
    p.locator('[data-part="all"]').click()
    click(p,'parts')
    capture(p,"open")
    p.locator("canvas").focus()
    p.keyboard.press("ArrowRight")
    p.keyboard.press("+")
    with tempfile.TemporaryDirectory() as loc:
        with p.expect_download(timeout=120_000) as download:
            click(p,'camera')
        image = pathlib.Path(loc) / 'export.png'
        download.value.save_as(image)
        buf=image.read_bytes()
        assert buf[:8]==b'\x89PNG\r\n\x1a\n' and len(buf)>20000
        assert int.from_bytes(buf[16:20],'big')>1000
        print("PNG export passed",len(buf),"bytes",flush=True)
    p.reload()
    p.locator('#loading').wait_for(state='hidden')
    assert cfg(p)['hood'] and cfg(p)['wheel']==1 and cfg(p)['wing']==3
    click(p,'views')
    p.locator('[data-view="6"]').click()
    choose(p,'seats',1)
    choose(p,'leather',3)
    choose(p,'material',2)
    capture(p,"chairs")
    check_group(p,'ambient')
    choose(p,'ambient',1)
    capture(p,"cockpit")
    assert cfg(p)['ambient']==1
    click(p,'garage')
    p.locator('[data-remove="0"]').click()
    p.locator('[data-remove="0"]').click()
    assert p.locator('.empty').is_visible()
    print("Exterior, interior, parts, local persistence and deletion passed",flush=True)
    p.close()

if __name__=='__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,
                    args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
        try:
            if os.getenv("ONLY")!="mobile":desktop(browser)
            if os.getenv("ONLY")!="desktop":mobile(browser)
        finally:
            print("Console, request and runtime errors:", failures,flush=True)
            browser.close()
            server.shutdown()
    assert not failures
