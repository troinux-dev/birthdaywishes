"""v0.17.0-dev.9: guest views per page, unique per device (private browsing = same device)."""
import json, urllib.request
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"; M="http://127.0.0.1:54321"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
views=lambda: json.load(urllib.request.urlopen(M+"/__views"))
IPH="Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1"
AND="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"
def visit(b, ua, ip, slug="20001212tumi", vp=(390,844)):
    ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]}, user_agent=ua, extra_http_headers={"x-forwarded-for": ip})
    pg=ctx.new_page(); pg.goto(B+"/b/"+slug); pg.wait_for_timeout(2500); ctx.close()
def signin(pg):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
with sync_playwright() as p:
    b=p.chromium.launch()
    visit(b, IPH, "41.1.1.1"); ok("a guest's first visit is counted", len([v for v in views() if v["birthday_id"]=="b4"])==1)
    visit(b, IPH, "41.1.1.1"); ok("same device again, new private window (fresh storage): still one", len([v for v in views() if v["birthday_id"]=="b4"])==1)
    # same browser profile: normal window, then on mobile data (new network) -> matched by the browser's own id
    ctx=b.new_context(viewport={'width':390,'height':844}, user_agent=AND, extra_http_headers={"x-forwarded-for":"41.2.2.2"}); pg=ctx.new_page()
    pg.goto(B+"/b/20001212tumi"); pg.wait_for_timeout(2500)
    ok("a second device counts", len([v for v in views() if v["birthday_id"]=="b4"])==2)
    ctx.set_extra_http_headers({"x-forwarded-for":"105.9.9.9"}); pg.evaluate("sessionStorage.clear()"); pg.reload(); pg.wait_for_timeout(2500)
    ok("same phone on another network: still one", len([v for v in views() if v["birthday_id"]=="b4"])==2)
    pg.reload(); pg.wait_for_timeout(1500); ok("refreshing doesn't count again", len([v for v in views() if v["birthday_id"]=="b4"])==2)
    ctx.close()
    visit(b, IPH, "41.3.3.3", slug="20101212zola"); ok("views are per page", len([v for v in views() if v["birthday_id"]=="b5"])==1)
    ok("only one-way digests are stored", all(len(v["device"])==64 and (v["local_key"] is None or len(v["local_key"])==64) for v in views()))
    # owner
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    signin(pg)
    n=len(views()); pg.goto(B+"/b/20001212tumi"); pg.wait_for_timeout(2500); ok("the owner's own visits don't count", len(views())==n)
    pg.goto(B+"/"); pg.wait_for_selector(".ev-views")
    tumi=pg.locator(".ev-card", has_text="Tumi").first
    ok("Home card: '2 guests have seen it' with +2 today", "2 guests have seen it" in tumi.inner_text() and "+2 today" in tumi.inner_text())
    zola=pg.locator(".ev-card", has_text="Zola").first
    ok("one guest reads '1 guest has seen it'", "1 guest has seen it" in zola.inner_text())
    amara=pg.locator(".ev-card", has_text="Amara").first
    ok("a page with no guests says so and offers Invite", "No guests yet" in amara.inner_text() and amara.locator(".ev-views.none button").count()==1)
    ok("views row is a 44px+ button with a spoken label", tumi.locator("button.ev-views").bounding_box()["height"]>=44 and "Open views" in tumi.locator("button.ev-views").get_attribute("aria-label"))
    pg.screenshot(path=S+"views-home.png")
    ok("empty row says your own visits don't count", "own visits don’t count" in amara.inner_text())
    visit(b, AND, "41.9.9.9", slug="20101212zola")
    pg.wait_for_function("() => [...document.querySelectorAll('.ev-card')].some(c => c.innerText.includes('Zola') && c.innerText.includes('2 guests have seen it'))", timeout=40000)
    ok("Home updates the count by itself while open (no reload)", "2 guests have seen it" in zola.inner_text())
    tumi.locator("button.ev-views").click(); pg.wait_for_selector(".ps .vw-stats")
    t=pg.inner_text(".ps")
    ok("sheet: guests, new today, wishes", "2" in pg.inner_text(".vw-stats div >> nth=0") and "+2" in pg.inner_text(".vw-stats .hl"))
    ok("sheet: grouped bars (guests + wishes) for 7 days, today last", pg.locator(".wb-col").count()==7 and pg.locator(".wb-bar.g").count()==7 and pg.locator(".wb-bar.w").count()==7 and "Today" in pg.inner_text(".wb-x .today"))
    ok("sheet: legend names both series", "Guests" in pg.inner_text(".wb-legend") and "Wishes" in pg.inner_text(".wb-legend"))
    ok("sheet: totals and busiest day in words", "2 guests" in t and "this week" in t and "Busiest day: today" in t)
    ok("sheet: numbers only on each series' busiest day (not every bar)", pg.locator(".wb-bar em").count() <= 2)
    pg.locator(".wb-col").nth(6).click(); pg.wait_for_selector(".wb-tip"); tip=pg.inner_text(".wb-tip")
    ok("tap a day: tooltip with both numbers and the date", "2guests" in "".join(tip.split()) and "wish" in tip and "Today" in tip)
    ok("each day is a labelled button with both numbers", pg.locator(".wb-col").nth(0).get_attribute("aria-label").endswith(": 0 guests, 0 wishes"))
    ok("privacy note removed from the pop-up", "even in private browsing" not in t and pg.locator(".vw-note").count()==0)
    pg.wait_for_timeout(700); pg.locator(".wb-col").nth(6).hover(); pg.wait_for_timeout(200); pg.screenshot(path=S+"views-sheet.png")
    pg.click(".ps-go"); pg.wait_for_selector(".share-sheet, .ss, [role=dialog]"); ok("Invite more guests opens the share sheet", pg.locator(".vw-stats").count()==0)
    pg.keyboard.press("Escape")
    amara.locator(".ev-views.none button").click(); pg.wait_for_timeout(500); ok("No guests yet → Invite opens the share sheet", pg.locator("[role=dialog]").count()>=1)
    # desktop
    ctx2=b.new_context(viewport={'width':1440,'height':900}); pg2=ctx2.new_page(); signin(pg2); pg2.wait_for_selector(".ev-views")
    pg2.screenshot(path=S+"views-desktop.png"); pg2.locator("button.ev-views").first.click(); pg2.wait_for_selector(".vw-stats"); pg2.wait_for_timeout(700); pg2.screenshot(path=S+"views-sheet-desktop.png")
    ok("desktop: sheet opens as a centred card", pg2.locator(".ps").bounding_box()["width"] < 900)
    ok("no page errors", not errs)
    b.close()
print(f"PASS {sum(r for _,r in res)} / {len(res)}")
