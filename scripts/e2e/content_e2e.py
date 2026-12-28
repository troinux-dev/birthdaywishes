"""v0.18.0-dev.5: owners hide, show or delete photos, videos and wishes (with Undo)."""
import json, urllib.request
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; M="http://127.0.0.1:54321"; S="/home/claude/menu_shots/"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
NOPROMPT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now()));"
def rest(pg, method, path, body=None):
    return pg.evaluate("""async ([m,p,b]) => { const k=Object.keys(localStorage).find(k=>k.includes('auth-token')); const t=JSON.parse(localStorage.getItem(k)).access_token;
      const r=await fetch('http://127.0.0.1:54321'+p,{method:m,headers:{authorization:'Bearer '+t,apikey:'test-key','content-type':'application/json',prefer:'return=representation'},body:b?JSON.stringify(b):undefined}); return await r.json(); }""", [method, path, body])
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844}); ctx.add_init_script(NOPROMPT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    for i,(k,cap) in enumerate([("image","Cake time"),("image","Beach day"),("video","Surprise!")]):
        rest(pg,"POST","/rest/v1/media",{"birthday_id":"b4","kind":k,"path":f"b4/test-{i}.{'mp4' if k=='video' else 'jpg'}","caption":cap,"in_balloons":True})
    pg.goto(B+"/b/20001212tumi"); pg.wait_for_timeout(2500)
    balloons=lambda: pg.evaluate("document.querySelector('.balloons')?.innerHTML || ''")
    ok("before: photos float in the page's balloons", "b4/test-0" in balloons() or "b4/test-1" in balloons())
    pg.locator(".nm-tab", has_text="Customize").first.click(); pg.wait_for_selector(".nm-step")
    ok("Customize lists Wishes (hide or delete any wish)", pg.locator(".nm-step.manage", has_text="Wishes").count()==1)
    pg.locator(".nm-step", has_text="photos").first.click(); pg.wait_for_selector(".ps .media-list li")
    ok("Photos & videos: filter All 3 · Shown 3 · Hidden 0", "All 3" in pg.inner_text(".ps .sf") and "Hidden 0" in pg.inner_text(".ps .sf"))
    first=pg.locator(".ps .media-list li").first
    first.locator(".im-btn").click(); ok("⋯ menu: Hide from the page, then Delete for good", pg.locator(".im-menu button").nth(0).inner_text().strip()=="Hide from the page" and "Delete for good" in pg.inner_text(".im-menu"))
    ok("menu items are 44px tall", pg.locator(".im-menu button").first.bounding_box()["height"]>=44)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200); ok("Escape closes the menu but not the pop-up", pg.locator(".im-menu").count()==0 and pg.locator(".ps").count()==1)
    first.locator(".im-btn").click(); pg.click("text=Hide from the page"); pg.wait_for_selector(".undo-note")
    ok("Hide: tagged Hidden right away, with a note and Undo", first.locator(".hid-tag").count()==1 and "hidden from the page" in pg.inner_text(".undo-note"))
    pg.wait_for_timeout(500); row=[m for m in rest(pg,"GET","/rest/v1/media?birthday_id=eq.b4") if m["caption"]=="Cake time"][0]
    ok("…and saved as hidden", row.get("hidden") is True)
    ok("filter now shows Hidden 1", "Hidden 1" in pg.inner_text(".ps .sf"))
    pg.screenshot(path=S+"hide-media.png")
    pg.click(".undo-note button"); pg.wait_for_timeout(600); row=[m for m in rest(pg,"GET","/rest/v1/media?birthday_id=eq.b4") if m["caption"]=="Cake time"][0]
    ok("Undo shows it again", row.get("hidden") is False and first.locator(".hid-tag").count()==0)
    first.locator(".im-btn").click(); pg.click("text=Hide from the page"); pg.wait_for_timeout(500)
    pg.locator(".ps .sf button", has_text="Hidden").click(); ok("Hidden filter lists just the hidden one", pg.locator(".ps .media-list li").count()==1)
    pg.locator(".ps .sf button", has_text="All").click()
    second=pg.locator(".ps .media-list li", has=pg.locator("input[value='Beach day']")).first
    second.locator(".im-btn").click(); pg.click("text=Delete for good"); pg.wait_for_selector(".undo-note")
    ok("Delete: gone from the list at once, with Undo", pg.locator(".ps .media-list li").count()==2 and "deleted" in pg.inner_text(".undo-note"))
    pg.click(".undo-note button"); pg.wait_for_timeout(400); ok("Undo brings it back (nothing deleted)", pg.locator(".ps .media-list li").count()==3 and len(rest(pg,"GET","/rest/v1/media?birthday_id=eq.b4"))==3)
    pg.locator(".ps .media-list li", has=pg.locator("input[value='Beach day']")).first.locator(".im-btn").click(); pg.click("text=Delete for good")
    pg.wait_for_timeout(7000); ok("without Undo it's really deleted after a few seconds", len(rest(pg,"GET","/rest/v1/media?birthday_id=eq.b4"))==2)
    pg.click(".ps-cancel"); pg.wait_for_timeout(800)
    ok("a hidden photo leaves the page's balloons at once", "b4/test-0" not in balloons())
    # Wishes
    pg.locator(".nm-tab", has_text="Customize").first.click(); pg.wait_for_selector(".nm-step.manage")
    pg.click(".nm-step.manage"); pg.wait_for_selector(".wm-list li")
    n0=pg.locator(".wm-list li").count(); ok("Wishes pop-up lists every wish (sealed ones too) with a count", n0>=2 and "sealed for guests" in pg.inner_text(".ps-sub"))
    w1=pg.locator(".wm-list li").first; name=w1.locator("b").inner_text()
    w1.locator(".im-btn").click(); pg.click("text=Hide from the page"); pg.wait_for_timeout(500)
    ok("hide a wish: tagged Hidden and saved", w1.locator(".hid-tag").count()==1 and any(w.get("hidden") for w in rest(pg,"GET","/rest/v1/wishes?birthday_id=eq.b4")))
    pg.screenshot(path=S+"hide-wish.png")
    w1.locator(".im-btn").click(); ok("menu now offers Show on the page", "Show on the page" in pg.inner_text(".im-menu")); pg.click("text=Show on the page"); pg.wait_for_timeout(500)
    ok("show it again", not any(w.get("hidden") for w in rest(pg,"GET","/rest/v1/wishes?birthday_id=eq.b4")))
    before=len(rest(pg,"GET","/rest/v1/wishes?birthday_id=eq.b4"))
    pg.locator(".wm-list li").nth(1).locator(".im-btn").click(); pg.click("text=Delete for good"); pg.wait_for_timeout(300)
    ok("delete a wish: gone from the list at once", pg.locator(".wm-list li").count()==n0-1)
    pg.click(".ps-cancel"); pg.wait_for_timeout(800)
    ok("closing the pop-up finishes the delete straight away", len(rest(pg,"GET","/rest/v1/wishes?birthday_id=eq.b4"))==before-1)
    ok("no page errors", not errs)
    # desktop
    d=b.new_context(viewport={'width':1440,'height':900}); d.add_init_script(NOPROMPT); dp=d.new_page()
    dp.goto(B+"/"); dp.wait_for_selector(".email-btn"); dp.click(".email-btn"); dp.click(".auth-tabs >> text=Sign in")
    dp.fill(".auth-form input[type=email]","admin@test.dev"); dp.fill(".auth-form input[type=password]","x"); dp.click(".auth-form button[type=submit]"); dp.wait_for_selector(".ev-card")
    dp.goto(B+"/b/20001212tumi"); dp.wait_for_timeout(2500); dp.locator(".nm-tab", has_text="Customize").first.click(); dp.click(".nm-step.manage"); dp.wait_for_selector(".wm-list li")
    dp.locator(".wm-list li").first.locator(".im-btn").click(); dp.wait_for_timeout(300); dp.screenshot(path=S+"hide-wish-desktop.png")
    ok("desktop: menu fits inside the pop-up", dp.locator(".im-menu").bounding_box()["x"]+dp.locator(".im-menu").bounding_box()["width"] <= dp.locator(".ps").bounding_box()["x"]+dp.locator(".ps").bounding_box()["width"]+1)
    b.close()
print(f"PASS {sum(r for _,r in res)} / {len(res)}")
