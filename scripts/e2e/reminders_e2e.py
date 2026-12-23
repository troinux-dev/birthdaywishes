"""v0.17.0: try-before-sign-up drafts, guests' Remind me."""
import json, urllib.request, time
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
FAKE_PUSH = """
(() => {
  const sub = { endpoint: 'https://push.example/test-endpoint', toJSON(){ return { endpoint: this.endpoint, keys: { p256dh: 'BFakeP256dh', auth: 'fakeAuth' } }; }, unsubscribe: async () => true };
  const pm = { getSubscription: async () => null, subscribe: async () => sub };
  const reg = { pushManager: pm };
  if (navigator.serviceWorker) {
    navigator.serviceWorker.register = async () => reg;
    Object.defineProperty(navigator.serviceWorker, 'ready', { get: () => Promise.resolve(reg) });
  }
  window.PushManager = window.PushManager || function(){};
  const N = function(){}; N.permission = 'default'; N.requestPermission = async () => { N.permission = 'granted'; return 'granted'; }; window.Notification = N;
})();
"""
with sync_playwright() as p:
    b=p.chromium.launch()
    # 1. Draft before sign-up
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/?start=1"); pg.wait_for_selector(".ne")
    ok("Start your own opens the draft builder (no sign-in first)", "Try it first" in pg.inner_text(".app-sheet") and pg.locator(".auth-form").count()==0)
    ok("no menu while signed out", pg.locator(".nm-dash").count()==0)
    pg.fill(".ne-row input >> nth=0","Thabo"); pg.select_option(".ne-dm select >> nth=0","5"); pg.select_option(".ne-dm select >> nth=1","8"); pg.fill(".ne-year input","1990")
    pg.wait_for_selector("[role=option]"); pg.locator(".tp [role=option]").nth(4).click(); pg.wait_for_timeout(300)
    ok("button says save & create account", "Save & create my account" in pg.inner_text(".ne-go"))
    ok("no link preview for drafts", pg.locator(".ne-link").count()==0)
    pg.screenshot(path=S+"draft-build.png")
    pg.click(".ne-go"); pg.wait_for_selector(".draft-signup")
    ok("sign-up step keeps the draft", "Thabo’s page is ready to go" in pg.inner_text(".draft-signup") and pg.is_visible(".auth-form, .email-btn"))
    d=json.loads(pg.evaluate("localStorage.getItem('ww:draft')"))
    ok("draft stored only in this browser, 1 hour", d["first"]=="Thabo" and 3500_000 < d["expires"]-time.time()*1000 <= 3600_000)
    pg.screenshot(path=S+"draft-signup.png")
    pg.click(".draft-back"); pg.wait_for_selector(".ne"); ok("back to the draft keeps the details", pg.input_value(".ne-row input >> nth=0")=="Thabo")
    # sign in with an existing account → the draft becomes a real page
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","eve@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]")
    pg.wait_for_url("**/b/**", timeout=15000); pg.wait_for_selector(".nm-toast")
    ok("after sign-in the draft is saved and you land on it", "thabo" in pg.url and "Thabo’s page is live" in pg.inner_text(".nm-toast"))
    ok("draft cleared", pg.evaluate("localStorage.getItem('ww:draft')") is None)
    rows=json.load(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:54321/rest/v1/saved_birthdays", headers={"authorization":"Bearer tok-u3"})))
    ok("draft person saved to the Calendar", any(r["first_name"]=="Thabo" for r in rows))
    ok("no page errors (draft)", not errs); print(errs[:2]); ctx.close()
    # 2. Expired draft is dropped
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page()
    pg.goto(B+"/"); pg.evaluate("localStorage.setItem('ww:draft', JSON.stringify({first:'Old',last:'',date:'1990-01-01',theme:'midnight',themeOptions:{},expires:Date.now()-1000}))")
    pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","neo@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".app-sheet"); pg.wait_for_timeout(1500)
    ok("an expired draft is not saved", "/b/" not in pg.url and pg.evaluate("localStorage.getItem('ww:draft')") is None)
    ctx.close()
    # 3. Guest Remind me after a sealed wish
    ctx=b.new_context(viewport={'width':390,'height':844}); ctx.grant_permissions(["notifications"]); ctx.add_init_script(FAKE_PUSH); pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/b/19951225amara"); pg.wait_for_selector(".dock"); pg.wait_for_timeout(800)
    pg.click("text=Leave a wish"); pg.wait_for_selector("form textarea"); pg.fill("form textarea","Can’t wait!"); pg.fill("form input[aria-label='Your name']","Aunt B")
    pg.click("form button[type=submit]"); pg.wait_for_selector(".sealed-card")
    ok("sealed card offers Remind me", pg.is_visible(".remind-btn"))
    pg.screenshot(path=S+"remind-offer.png")
    pg.click(".remind-btn"); pg.wait_for_selector("text=We’ll remind you", timeout=8000)
    g=json.load(urllib.request.urlopen("http://127.0.0.1:54321/__reminders"))
    ok("Remind me signs the browser up (no login)", any(x["endpoint"]=="https://push.example/test-endpoint" for x in g))
    pg.screenshot(path=S+"remind-on.png")
    pg.click(".remind-link"); pg.wait_for_selector(".remind-btn")
    g=json.load(urllib.request.urlopen("http://127.0.0.1:54321/__reminders"))
    ok("Turn off removes it", not any(x["endpoint"]=="https://push.example/test-endpoint" for x in g))
    ok("no page errors (guest)", not errs); print(errs[:2]); ctx.close()
    # 4. Alerts: mark as viewed
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page()
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    pg.goto(B+"/alerts"); pg.wait_for_selector(".al-item"); n0=pg.locator(".al-list >> nth=0 >> .al-item").count()
    pg.click(".al-item >> nth=0 >> .al-x"); pg.wait_for_timeout(300)
    ok("✕ removes one alert from the list", pg.locator(".al-list >> nth=0 >> .al-item").count()==n0-1 and "Viewed · 1" in pg.inner_text(".al-showdone"))
    pg.click(".al-showdone"); pg.click(".al-restore"); pg.wait_for_timeout(300)
    ok("Restore brings it back", pg.locator(".al-list >> nth=0 >> .al-item").count()==n0)
    pg.click(".al-markall"); pg.wait_for_timeout(500)
    ok("Mark all as viewed clears the list", pg.is_visible(".al-empty") and f"Viewed · {n0}" in pg.inner_text(".al-showdone"))
    pg.screenshot(path=S+"alerts-viewed.png")
    pg.reload(); pg.wait_for_selector(".al-empty")
    ok("viewed alerts stay removed after reload", pg.is_visible(".al-empty"))
    pg.goto(B+"/"); pg.wait_for_selector(".ev-card"); pg.wait_for_timeout(800)
    ok("badge stays clear", pg.locator(".nm-dash .nm-badge").count()==0)
    ctx.close()
    # 5. Add to Home Screen (gentle, automatic)
    IOS="Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1"
    ctx=b.new_context(viewport={'width':390,'height':844}, user_agent=IOS); pg=ctx.new_page()
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    ok("install card not shown straight away", pg.locator(".inst").count()==0)
    pg.wait_for_selector(".inst", timeout=9000)
    ok("iPhone: gentle card with Share → Add to Home Screen", "Add to Home Screen" in pg.inner_text(".inst"))
    pg.screenshot(path=S+"install-ios.png")
    pg.click(".inst-x"); pg.reload(); pg.wait_for_selector(".ev-card"); pg.wait_for_timeout(7000)
    ok("Not now snoozes it", pg.locator(".inst").count()==0)
    pg.goto(B+"/account"); pg.wait_for_selector(".ac"); ok("Account has Add to Home Screen", "Add to Home Screen" in pg.inner_text(".ac"))
    ctx.close()
    ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page()
    pg.add_init_script("""window.__installed=false; setTimeout(()=>{const e=new Event('beforeinstallprompt'); e.prompt=async()=>{window.__prompted=true}; e.userChoice=Promise.resolve({outcome:'accepted'}); window.dispatchEvent(e);},500);""")
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    pg.wait_for_selector(".inst", timeout=9000); ok("desktop: card offers Add (install)", pg.is_visible(".inst-go") and "desktop" in pg.inner_text(".inst"))
    pg.screenshot(path=S+"install-desktop.png")
    pg.click(".inst-go"); pg.wait_for_timeout(400); ok("Add opens the browser's install prompt", pg.evaluate("window.__prompted===true") and pg.locator(".inst").count()==0)
    m=json.load(urllib.request.urlopen(B+"/manifest.webmanifest"))
    ok("manifest: standalone with 192/512 icons", m["display"]=="standalone" and any(i["sizes"]=="512x512" for i in m["icons"]) and any(i["sizes"]=="192x192" for i in m["icons"]))
    ctx.close()
    b.close()
print(sum(1 for _,c in res if c), "/", len(res))
