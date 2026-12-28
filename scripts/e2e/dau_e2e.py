"""v0.20.0-dev.4 (#86): daily active users on the admin Accounts tab, account users vs guests."""
import json, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; M="http://127.0.0.1:54321"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
act=lambda: json.load(urllib.request.urlopen(M+"/__activity"))
INIT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now())); localStorage.setItem('ww:fs-off','1');"
def signin(pg, email):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]",email); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_timeout(2500)
with sync_playwright() as p:
    b=p.chromium.launch()
    # a guest opens a page: one guest today, twice the same browser is still one
    g=b.new_context(viewport={'width':390,'height':844}); gp=g.new_page()
    gp.goto(B+"/b/20001212tumi"); gp.wait_for_timeout(2500); gp.reload(); gp.wait_for_timeout(2500)
    ok("a guest opening a page counts once today", len([x for x in act() if x["kind"]=="guest"])==1)
    ok("stored as a one-way code, not an id", all(len(x["who"])==64 for x in act()))
    g.close()
    g2=b.new_context(viewport={'width':390,'height':844}, extra_http_headers={"x-forwarded-for":"41.9.9.9"}); g2p=g2.new_page()
    g2p.goto(B+"/b/20001212tumi"); g2p.wait_for_timeout(2500); g2.close()
    ok("another guest's browser counts too", len([x for x in act() if x["kind"]=="guest"])==2)
    # signed in: counted as an account user once a day
    c=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True); c.add_init_script(INIT); pg=c.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    signin(pg, "admin@test.dev"); n1=len([x for x in act() if x["kind"]=="account"])
    pg.goto(B+"/calendar"); pg.wait_for_timeout(1200); pg.goto(B+"/account"); pg.wait_for_timeout(1200)
    ok("signed in: counted as one account user, however many screens", n1==1 and len([x for x in act() if x["kind"]=="account"])==1)
    # admin Accounts tab
    pg.goto(B+"/admin?tab=accounts"); pg.wait_for_selector(".adm-dau", timeout=15000); pg.wait_for_timeout(800)
    ok("chart sits right after the KPI tiles", pg.evaluate("(() => { const d=document.querySelector('.adm-dau'); const p=d.previousElementSibling; return !!p && !!p.querySelector('.adm-tile'); })()"))
    ok("title and legend: account users and guests", pg.locator(".adm-dau h3", has_text="Daily active users").count()==1 and pg.locator(".adm-dau .adm-legend span").all_inner_texts()==["Account users","Guests"])
    ok("30 days by default, every day present", pg.locator(".adm-dau [data-day]").count()==30)
    ok("bars are stacked in two colours", pg.locator(".adm-dau .adm-sbar [fill='#3D8EF5']").count()>0 and pg.locator(".adm-dau .adm-sbar [fill='#E07A3C']").count()>0)
    pg.locator(".adm-dau [data-day]").last.dispatch_event("click"); pg.wait_for_timeout(300)
    tip=pg.locator(".adm-dau .adm-chart-tip").inner_text() if pg.locator(".adm-dau .adm-chart-tip").count() else ""
    ok("tap a bar: date, account users, guests and total", "Account users:" in tip and "Guests:" in tip and "in all" in tip)
    ok("today's bar includes the live counts (1 account user, 2 guests)", "Account users: 1" in tip and "Guests: 2" in tip)
    pg.locator(".adm-dau .adm-range button", has_text="7 days").click(); pg.wait_for_timeout(800)
    ok("7 days", pg.locator(".adm-dau [data-day]").count()==7)
    pg.locator(".adm-dau .adm-range button", has_text="90 days").click(); pg.wait_for_timeout(800)
    ok("90 days", pg.locator(".adm-dau [data-day]").count()==90)
    ok("a table of the same numbers for screen readers", pg.locator(".adm-dau table.sr-only tbody tr").count()==90)
    ok("summary line: today and the daily average", "today" in pg.locator(".adm-dau .adm-row-head p").inner_text().lower() and "average" in pg.locator(".adm-dau .adm-row-head p").inner_text())
    ok("explanation is a tooltip, not a line of text", pg.locator(".adm-dau .adm-hint", has_text="one-way browser code").count()==0 and pg.locator(".adm-dau [role=tooltip]").count()==0)
    pg.locator(".adm-dau .adm-info button").click(); pg.wait_for_timeout(200)
    t=pg.locator(".adm-dau [role=tooltip]").inner_text() if pg.locator(".adm-dau [role=tooltip]").count() else ""
    ok("tap the info icon: who counts as active", "Account users:" in t and "Guests:" in t and "No names, emails or IP addresses" in t)
    pg.mouse.click(5, 300); pg.wait_for_timeout(200)
    ok("tap elsewhere closes it", pg.locator(".adm-dau [role=tooltip]").count()==0)
    ok("All accounts note is a tooltip too", pg.locator(".adm-hint", has_text="one-way codes").count()==0 and pg.locator(".adm-card h3", has_text="All accounts").locator(".adm-info button").count()==1)
    for tab, words in [("overview", ["New birthday pages", "IDs are one-way codes"]), ("finance", ["New pages by the owner", "Accounts that make money"]), ("reports", ["Only pages someone reported"])]:
        pg.goto(B+"/admin?tab="+tab); pg.wait_for_timeout(1500)
        body=pg.inner_text(".adm")
        ok(f"{tab}: explanations hidden in tooltips", not any(w in body for w in words) and pg.locator(".adm-info button").count()>=1)
        pg.locator(".adm-info button").first.click(); pg.wait_for_timeout(200)
        ok(f"{tab}: info icon shows its explanation", pg.locator("[role=tooltip]").count()==1 and len(pg.locator("[role=tooltip]").inner_text())>10)
        if tab=="overview": pg.screenshot(path="/tmp/ov.png")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        ok(f"{tab}: Escape closes it", pg.locator("[role=tooltip]").count()==0)
    ok("no sideways scroll on a phone", pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    pg.goto(B+"/admin?tab=accounts"); pg.wait_for_selector(".adm-dau .adm-info button"); pg.wait_for_timeout(600); pg.locator(".adm-dau .adm-info button").click(); pg.wait_for_timeout(200); pg.screenshot(path="/tmp/dau.png", full_page=False); pg.keyboard.press("Escape")
    ok("no page errors", not errs)
    c.close()
    # not an admin: no numbers
    def call(tok):
        rq=urllib.request.Request(M+"/rest/v1/rpc/admin_daily_active", data=b'{"p_days":7}', method="POST", headers={"content-type":"application/json","apikey":"test-key","authorization":"Bearer "+tok})
        try: return urllib.request.urlopen(rq).status
        except urllib.error.HTTPError as e: return e.code
    ok("not an admin: the numbers are refused", call("tok-u2") in (401,403))
    b.close()
print(sum(1 for _,c in res if c),"/",len(res))
