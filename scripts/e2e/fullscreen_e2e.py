"""v0.20.0-dev.1: app look and feel on phones (board 30, issue #78)."""
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"
res=[]
def ok(n,c): res.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n)
NOPROMPT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now()));"
UA="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"
def signin(pg):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, user_agent=UA); c.add_init_script(NOPROMPT); c.add_init_script("""window.__fsOpts = []; const __o = Element.prototype.requestFullscreen; Element.prototype.requestFullscreen = function (opts) { window.__fsOpts.push(opts && opts.navigationUI); return __o.call(this, opts); };"""); pg=c.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    signin(pg)
    ok("phone: pointer is coarse (test setup)", pg.evaluate("matchMedia('(pointer: coarse)').matches"))
    pg.goto(B+"/"); pg.wait_for_selector(".ev-card")
    ok("hint shows: Tap anywhere for full screen", pg.locator(".fs-hint").count()==1 and "full screen" in pg.inner_text(".fs-hint"))
    pg.screenshot(path=S+"fs-1-hint.png")
    ok("not full screen before a touch", pg.evaluate("!document.fullscreenElement"))
    pg.locator(".app-kicker").tap(); pg.wait_for_timeout(500)
    ok("first touch turns on full screen", pg.evaluate("!!document.fullscreenElement"))
    ok("asks to keep the status bar (time, battery): navigationUI show", pg.evaluate("window.__fsOpts && window.__fsOpts[0]")=="show")
    ok("hint goes away once full screen", pg.locator(".fs-hint").count()==0)
    # the first touch still does what it was for
    pg.evaluate("document.exitFullscreen()"); pg.wait_for_timeout(300)
    pg.locator(".ev-card .ev-main").first.tap(); pg.wait_for_url("**/b/**", timeout=8000); pg.wait_for_timeout(600)
    ok("a tap on a card still opens it (and goes full screen)", "/b/" in pg.url and pg.evaluate("!!document.fullscreenElement"))
    # leaving it ourselves is respected
    pg.wait_for_selector(".nm-tab"); pg.locator(".nm-tab", has_text="More").first.tap(); pg.locator(".nm-sub-item", has_text="Fullscreen").tap(); pg.wait_for_timeout(400)
    ok("More › Fullscreen turns it off", pg.evaluate("!document.fullscreenElement") and pg.evaluate("localStorage.getItem('ww:fs-off')")=="1")
    pg.mouse.click(10,400); pg.locator("body").tap(position={"x":200,"y":300}); pg.wait_for_timeout(400)
    ok("…and it stays off on the next touch", pg.evaluate("!document.fullscreenElement"))
    pg.keyboard.press("Escape"); pg.locator(".nm-tab", has_text="More").first.tap(); pg.locator(".nm-sub-item", has_text="Fullscreen").tap(); pg.wait_for_timeout(400)
    ok("turning it back on clears the choice", pg.evaluate("!!document.fullscreenElement") and pg.evaluate("localStorage.getItem('ww:fs-off')") is None)
    # page scrolling on app screens
    pg.goto(B+"/"); pg.wait_for_selector(".ev-card"); pg.wait_for_timeout(800)  # Home scrolls; Calendar now folds to fit (#98)
    top0=pg.evaluate("document.querySelector('.app-head').getBoundingClientRect().top")
    pg.evaluate("window.scrollTo(0, 400)"); pg.evaluate("document.querySelector('.app-sheet').scrollTop = 300"); pg.wait_for_timeout(300)
    ok("fixed app frame: the page itself doesn't scroll", pg.evaluate("scrollY")==0)
    ok("only the content area scrolls", pg.evaluate("document.querySelector('.app-sheet').scrollTop")>0)
    ok("the blue header stays put while content scrolls", pg.evaluate("document.querySelector('.app-head').getBoundingClientRect().top")==top0)
    ok("the bottom menu stays on screen", pg.evaluate("(() => { const r = document.querySelector('.nm-dash, .nm').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top > innerHeight / 2; })()"))
    ok("browser colour matches the blue header", pg.evaluate("document.querySelector('meta[name=theme-color]').content")=="#1A86D9")
    ok("edge to edge: viewport-fit=cover", "viewport-fit=cover" in pg.evaluate("document.querySelector('meta[name=viewport]').content"))
    ok("no sideways scroll", pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    pg.screenshot(path=S+"fs-2-calendar.png")
    # sheet open: nothing scrolls behind
    pg.goto(B+"/b/20001212tumi"); pg.wait_for_selector(".nm-tab"); pg.locator(".nm-tab", has_text="Invite").first.tap(); pg.wait_for_timeout(700)
    pg.goto(B+"/"); pg.wait_for_selector(".ev-card"); pg.locator(".ev-card .ev-more-btn").first.tap(); pg.wait_for_timeout(300)
    pg.goto(B+"/b/20001212tumi"); pg.wait_for_timeout(500)
    ok("leaving app screens restores the page's own colour", pg.evaluate("document.querySelector('meta[name=theme-color]').content")!="#1A86D9")
    ok("no page errors (phone)", not errs)
    c.close()
    # guests get it too (no account)
    g=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, user_agent=UA); g.add_init_script(NOPROMPT); gp=g.new_page()
    gp.goto(B+"/b/20001212tumi"); gp.wait_for_selector(".dock"); gp.locator("body").tap(position={"x":200,"y":200}); gp.wait_for_timeout(400)
    ok("guest on a shared link: first touch goes full screen", gp.evaluate("!!document.fullscreenElement")); g.close()
    # computers: unchanged
    d=b.new_context(viewport={'width':1280,'height':800}); d.add_init_script(NOPROMPT); dp=d.new_page(); signin(dp)
    dp.goto(B+"/"); dp.wait_for_selector(".ev-card"); dp.mouse.click(600,120); dp.wait_for_timeout(400)
    ok("computer: no hint, no automatic full screen", dp.locator(".fs-hint").count()==0 and dp.evaluate("!document.fullscreenElement"))
    b.close()
print(sum(1 for _,c in res if c),"/",len(res))
