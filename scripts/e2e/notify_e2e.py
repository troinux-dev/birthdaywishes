"""v0.17.0-dev.10: Home Screen card asked once; gentle notifications card asked once; device switch; menu everywhere."""
import json, urllib.request
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"; M="http://127.0.0.1:54321"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
subs=lambda: json.load(urllib.request.urlopen(M+"/__push"))
PUSH = """
(() => {
  const sub = { endpoint: 'https://push.example/owner-device', toJSON(){ return { endpoint: this.endpoint, keys: { p256dh: 'BOwnerP256dh', auth: 'ownerAuth' } }; }, unsubscribe: async () => true };
  const pm = { getSubscription: async () => null, subscribe: async () => sub };
  const reg = { pushManager: pm };
  navigator.serviceWorker.register = async () => reg;
  Object.defineProperty(navigator.serviceWorker, 'ready', { get: () => Promise.resolve(reg) });
  window.PushManager = window.PushManager || function(){};
  const saved = localStorage.getItem('test:perm') || 'default';
  const N = function(){}; N.permission = saved; N.requestPermission = async () => { N.permission = 'granted'; localStorage.setItem('test:perm','granted'); return 'granted'; }; window.Notification = N;
})();
"""
BIP = """setTimeout(()=>{const e=new Event('beforeinstallprompt'); e.prompt=async()=>{}; e.userChoice=Promise.resolve({outcome:'dismissed'}); window.dispatchEvent(e);},400);"""
def signin(pg, email="admin@test.dev"):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]",email); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card, .app-sheet")
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844}); ctx.add_init_script(PUSH); ctx.add_init_script(BIP)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    signin(pg)
    pg.wait_for_selector(".inst", timeout=9000); ok("visit 1: Home Screen card", pg.is_visible(".inst"))
    pg.wait_for_timeout(5000); ok("visit 1: notifications card waits (one card per visit)", pg.locator(".ntf").count()==0)
    pg.click(".inst-x")
    # visit 2 = a new tab (new session)
    pg2=ctx.new_page(); pg2.on("pageerror", lambda e: errs.append(str(e))); pg2.goto(B+"/"); pg2.wait_for_selector(".ev-card")
    pg2.wait_for_timeout(7000); ok("visit 2: Home Screen card never asked again", pg2.locator(".inst").count()==0)
    pg2.wait_for_selector(".ntf", timeout=6000); t=pg2.inner_text(".ntf")
    ok("visit 2: gentle notifications card", "Never miss a birthday" in t and "Turn on" in t and "Not now" in t)
    ok("asked only on a tap: permission still default", pg2.evaluate("Notification.permission")=="default")
    pg2.wait_for_timeout(600); pg2.screenshot(path=S+"notify-card.png")
    pg2.click(".ntf-go"); pg2.wait_for_selector("text=You’re all set")
    s=subs(); ok("Turn on saves this device for the account", len(s)==1 and s[0]["endpoint"]=="https://push.example/owner-device")
    pg2.wait_for_timeout(3000); ok("card goes away by itself", pg2.locator(".ntf").count()==0)
    # visit 3: nothing asked again
    pg3=ctx.new_page(); pg3.goto(B+"/"); pg3.wait_for_selector(".ev-card"); pg3.wait_for_timeout(10500)
    ok("visit 3: no cards at all", pg3.locator(".inst, .ntf").count()==0)
    # Account switch
    pg3.goto(B+"/account?notifications=1"); pg3.wait_for_selector(".ntf-sw")
    ok("Account › Notifications: switch is on for this device", pg3.is_checked(".ntf-sw input"))
    pg3.wait_for_timeout(500); pg3.screenshot(path=S+"notify-switch.png")
    pg3.click(".ntf-sw"); pg3.wait_for_timeout(600); ok("switch off removes this device", not pg3.is_checked(".ntf-sw input") and len(subs())==0)
    pg3.click(".ntf-sw"); pg3.wait_for_timeout(600); ok("switch on adds it back", pg3.is_checked(".ntf-sw input") and len(subs())==1)
    ctx.close()
    # Not now = asked once too
    ctx=b.new_context(viewport={'width':390,'height':844}); ctx.add_init_script(PUSH); pg=ctx.new_page(); signin(pg, "eve@test.dev")
    pg.wait_for_selector(".ntf", timeout=12000); ok("no install event: notifications card can come first", True)
    pg.click(".ntf-no"); pg2=ctx.new_page(); pg2.goto(B+"/"); pg2.wait_for_selector(".app-sheet"); pg2.wait_for_timeout(10500)
    ok("Not now: not asked again within 5 days", pg2.locator(".ntf").count()==0)
    pg2.evaluate("localStorage.setItem('ww:notify-asked', String(Date.now() - 5.1*86400000))")
    pg3=ctx.new_page(); pg3.goto(B+"/"); pg3.wait_for_selector(".app-sheet"); pg3.wait_for_selector(".ntf", timeout=12000)
    ok("after 5 days, still not on: asked again", pg3.is_visible(".ntf"))
    pg3.click(".ntf-go"); pg3.wait_for_selector("text=You’re all set")
    pg3.evaluate("localStorage.setItem('ww:notify-asked', String(Date.now() - 30*86400000))")
    pg4=ctx.new_page(); pg4.goto(B+"/"); pg4.wait_for_selector(".app-sheet"); pg4.wait_for_timeout(10500)
    ok("once on: never asked again, however long", pg4.locator(".ntf").count()==0)
    ctx.close()
    # Guests: a card on pages they left a wish on (big day + Memories), every 5 days until on
    ctx=b.new_context(viewport={'width':390,'height':844}); ctx.add_init_script(PUSH.replace("owner-device","guest-device")); pg=ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/b/19951225amara"); pg.wait_for_selector(".dock"); pg.wait_for_timeout(800)
    pg.click("text=Leave a wish"); pg.wait_for_selector("form textarea"); pg.fill("form textarea","Can’t wait!"); pg.fill("form input[aria-label='Your name']","Aunt B")
    pg.click("form button[type=submit]"); pg.wait_for_selector(".sealed-card")
    ok("leaving a wish is remembered in this browser", pg.evaluate("!!localStorage.getItem('ww:wished:19951225amara')"))
    pg.wait_for_timeout(7000); ok("no extra card on the visit they wished (sealed card already offers it)", pg.locator(".ntf-guest").count()==0)
    g1=ctx.new_page(); g1.on("pageerror", lambda e: errs.append(str(e))); g1.goto(B+"/b/19951225amara"); g1.wait_for_selector(".dock")
    g1.wait_for_selector(".ntf-guest", timeout=9000); t=g1.inner_text(".ntf-guest")
    ok("coming back: guest card for the big day and Memories", "big day" in t and "Memories" in t and "No account" in t)
    g1.wait_for_timeout(600); g1.screenshot(path=S+"guest-notify.png")
    g1.click(".ntf-no"); g2=ctx.new_page(); g2.goto(B+"/b/19951225amara"); g2.wait_for_selector(".dock"); g2.wait_for_timeout(7500)
    ok("guest Not now: not again within 5 days", g2.locator(".ntf-guest").count()==0)
    g2.evaluate("localStorage.setItem('ww:remind-asked:19951225amara', String(Date.now() - 5.1*86400000))")
    g3=ctx.new_page(); g3.goto(B+"/b/19951225amara"); g3.wait_for_selector(".ntf-guest", timeout=9000)
    ok("guest: asked again after 5 days", g3.is_visible(".ntf-guest"))
    g3.click(".ntf-go"); g3.wait_for_selector("text=Done.")
    r=json.load(urllib.request.urlopen(M+"/__reminders")); ok("Notify me signs this browser up for that page (no account)", any(x["birthday_id"]=="b1" and x["endpoint"].endswith("guest-device") for x in r))
    g3.evaluate("localStorage.setItem('ww:remind-asked:19951225amara', '0')")
    g4=ctx.new_page(); g4.goto(B+"/b/19951225amara"); g4.wait_for_selector(".dock"); g4.wait_for_timeout(7500)
    ok("guest: once on, never asked again", g4.locator(".ntf-guest").count()==0)
    g5=ctx.new_page(); g5.goto(B+"/b/19900312sam"); g5.wait_for_selector(".dock, main"); g5.evaluate("localStorage.setItem('ww:wished:19900312sam', '1')")
    g6=ctx.new_page(); g6.goto(B+"/b/19900312sam"); g6.wait_for_timeout(7500); ok("guest: no card once the Memories have begun", g6.locator(".ntf-guest").count()==0)
    g7=ctx.new_page(); g7.goto(B+"/b/20101212zola"); g7.wait_for_timeout(7500); ok("guest: no card on pages they didn't wish on", g7.locator(".ntf-guest").count()==0)
    ctx.close()
    # iPhone not on Home Screen: no push card; switch explains Home Screen first
    IPH="Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1"
    ctx=b.new_context(viewport={'width':390,'height':844}, user_agent=IPH); ctx.add_init_script("delete window.PushManager;"); pg=ctx.new_page(); signin(pg)
    pg.wait_for_selector(".inst", timeout=9000); pg.click(".inst-x"); pg.wait_for_timeout(4000)
    ok("iPhone in Safari: no notifications card (needs Home Screen first)", pg.locator(".ntf").count()==0)
    pg.goto(B+"/account?notifications=1"); pg.wait_for_selector(".ntf-sw"); ok("iPhone: switch says add to Home Screen first", "Home Screen" in pg.inner_text(".ntf-row") and pg.is_disabled(".ntf-sw input"))
    ctx.close()
    # The menu everywhere
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); signin(pg)
    for path in ["/", "/calendar", "/new", "/alerts", "/account", "/admin", "/privacy", "/terms"]:
        pg.goto(B+path); pg.wait_for_timeout(1500)
        ok(f"menu on {path}", pg.locator(".nm-dash").count()==1 and pg.is_visible(".nm-dash"))
    pg.goto(B+"/admin"); pg.wait_for_timeout(1500); pg.screenshot(path=S+"menu-admin.png")
    ok("admin: Account tab selected", pg.locator(".nm-dash .nm-tab.on").inner_text().strip()=="Account")
    pg.goto(B+"/privacy"); pg.wait_for_timeout(1000)
    ok("privacy policy explains view counting and notifications", "Page views" in pg.inner_text("main") and "Notifications" in pg.inner_text("main"))
    pg.evaluate("document.querySelector('.legal').scrollTo(0, 1e6)"); pg.wait_for_timeout(400)
    ok("legal page footer isn't hidden under the menu", pg.locator(".site-foot").bounding_box()["y"] + pg.locator(".site-foot").bounding_box()["height"] < pg.locator(".nm-dash").bounding_box()["y"])
    pg.screenshot(path=S+"menu-privacy.png")
    ctx.close()
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); pg.goto(B+"/privacy"); pg.wait_for_timeout(1500)
    ok("signed out: no menu on legal pages", pg.locator(".nm-dash").count()==0)
    ok("no page errors", not errs)
    b.close()
print(f"PASS {sum(r for _,r in res)} / {len(res)}")
