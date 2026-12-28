"""Capture real app screens (dev build + mock data) for the onboarding ad."""
import json, datetime
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; O="/home/claude/ad/shots/"; DSF=2.2
taps={}
def box(pg, sel):
    b=pg.locator(sel).first.bounding_box(); return [round(b["x"]+b["width"]/2), round(b["y"]+b["height"]/2)] if b else None
def shot(pg, name, tap=None):
    pg.wait_for_timeout(700); pg.screenshot(path=O+name+".png")
    if tap: taps[name]=box(pg, tap)
def signin(pg):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
NOPROMPT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now())); localStorage.setItem('ww:skip-add3','1');"
with sync_playwright() as p:
    b=p.chromium.launch()
    # guests visit + wishes so the numbers look alive
    plan={} if __import__("os").path.exists(O+"01-home.png") else {0:3,1:5,2:8,3:2,5:1}; k=0
    for ago,n in plan.items():
        for j in range(n):
            k+=1; c=b.new_context(user_agent=f"Mozilla/5.0 g{k}", extra_http_headers={"x-forwarded-for":f"41.0.{ago}.{j}","x-test-days-ago":str(ago)})
            pg=c.new_page(); pg.goto(B+"/b/20001212tumi"); pg.wait_for_timeout(1100); c.close()
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=DSF, user_agent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36")
    ctx.add_init_script(NOPROMPT)
    pg=ctx.new_page(); signin(pg)
    pg.goto(B+"/"); pg.wait_for_selector(".ev-views"); shot(pg,"01-home", ".nm-dash .nm-tab >> nth=2")
    # New event, filled in
    pg.goto(B+"/new?first=Lerato&last=Molefe&date=1996-01-07"); pg.wait_for_selector(".ne")
    pg.wait_for_selector(".tp [role=option]"); pg.locator(".tp [role=option]").nth(3).click()
    shot(pg,"02-new", ".ne-go")
    pg.click(".ne-go"); pg.wait_for_url("**/b/**", timeout=10000); pg.wait_for_timeout(2500)
    shot(pg,"03-created")
    slug=pg.url.split("/b/")[1].split("?")[0]
    # Customize open
    shot(pg,"04-customize")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    # Invite tab
    pg.goto(B+"/b/"+slug); pg.wait_for_timeout(2500)
    try:
        pg.locator(".nm-tab", has_text="Invite").first.click(); pg.wait_for_timeout(900); shot(pg,"05-invite")
    except Exception as e: print("invite", e)
    # Views sheet on Home
    pg.goto(B+"/"); pg.wait_for_selector(".ev-views"); pg.locator(".ev-card", has_text="Tumi").locator("button.ev-views").click(); pg.wait_for_selector(".wb"); pg.wait_for_timeout(600)
    pg.locator(".wb-col").nth(2).hover(); shot(pg,"08-views")
    ctx.close()
    # Guest: leave a wish on Tumi (countdown) → sealed
    g=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=DSF); g.add_init_script(NOPROMPT); gp=g.new_page()
    gp.goto(B+"/b/20001212tumi"); gp.wait_for_selector(".dock"); gp.wait_for_timeout(1500); shot(gp,"06-guest-countdown","text=Leave a wish")
    gp.click("text=Leave a wish"); gp.wait_for_selector("form textarea")
    gp.fill("form textarea","Happy birthday Tumi! So proud of you. Can’t wait to celebrate 🎉"); gp.fill("form input[aria-label='Your name']","Naledi")
    shot(gp,"06b-wish-form","form button[type=submit]")
    gp.click("form button[type=submit]"); gp.wait_for_selector(".sealed-card"); shot(gp,"06c-sealed")
    # Celebration page (Lebo, today)
    gp.goto(B+"/b/19901211lebo"); gp.wait_for_timeout(3500); shot(gp,"07-celebrate")
    g.close(); b.close()
json.dump(taps, open(O+"taps.json","w"))
print(taps)
