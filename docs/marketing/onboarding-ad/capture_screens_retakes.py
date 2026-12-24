from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; O="/home/claude/ad/shots/"; DSF=2.2
NOPROMPT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now())); localStorage.setItem('ww:skip-add3','1');"
HIDE="(() => { const s=document.createElement('style'); s.textContent='a[href=\"/admin\"]{display:none!important}'; document.documentElement.appendChild(s); })()"
NOTIF="window.Notification = Object.assign(function(){}, {permission:'default', requestPermission: async()=>'default'});"
def signin(pg):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
with sync_playwright() as p:
    b=p.chromium.launch()
    plan={0:3,1:5,2:8,3:2,5:1}; k=0
    for ago,n in plan.items():
        for j in range(n):
            k+=1; c=b.new_context(user_agent=f"Mozilla/5.0 g{k}", extra_http_headers={"x-forwarded-for":f"41.0.{ago}.{j}","x-test-days-ago":str(ago)})
            q=c.new_page(); q.goto(B+"/b/20001212tumi"); q.wait_for_timeout(1100); c.close()
    import urllib.request, json
    for i in range(2):
        req=urllib.request.Request("http://127.0.0.1:54321/rest/v1/wishes", data=json.dumps({"birthday_id":"b4","from_name":f"G{i}","body":"Happy birthday!","color":"pink"}).encode(), headers={"content-type":"application/json","apikey":"test-key","authorization":"Bearer test-key"}, method="POST")
        urllib.request.urlopen(req)
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=DSF); ctx.add_init_script(NOPROMPT)
    pg=ctx.new_page(); signin(pg)
    pg.goto(B+"/"); pg.wait_for_selector(".ev-views"); pg.evaluate(HIDE); pg.wait_for_timeout(800); pg.screenshot(path=O+"01-home.png")
    pg.locator(".ev-card", has_text="Tumi").locator("button.ev-views").click(); pg.wait_for_selector(".wb"); pg.wait_for_timeout(800)
    pg.locator(".wb-col").nth(4).hover(); pg.wait_for_timeout(300); pg.screenshot(path=O+"08-views.png")
    ctx.close()
    g=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=DSF); g.add_init_script(NOPROMPT); g.add_init_script(NOTIF); gp=g.new_page()
    gp.goto(B+"/b/20001212tumi"); gp.wait_for_selector(".dock"); gp.wait_for_timeout(1200)
    gp.click("text=Leave a wish"); gp.wait_for_selector("form textarea")
    gp.fill("form textarea","Happy birthday Tumi! So proud of you. Can’t wait to celebrate 🎉"); gp.fill("form input[aria-label='Your name']","Naledi")
    gp.click("form button[type=submit]"); gp.wait_for_selector(".sealed-card"); gp.wait_for_timeout(2500); gp.evaluate("(() => { const s=document.createElement('style'); s.textContent='canvas{display:none!important} .remind-me{display:none!important}'; document.documentElement.appendChild(s); })()"); gp.wait_for_timeout(500); gp.screenshot(path=O+"06c-sealed.png")
    b.close()
