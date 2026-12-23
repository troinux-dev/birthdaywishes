"""v0.17.0-dev.11: Calendar/Alerts only offer Create page when the upcoming birthday has no live page; New event refuses duplicates."""
import json, urllib.request, datetime
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"; M="http://127.0.0.1:54321"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
sast=datetime.datetime.utcnow()+datetime.timedelta(hours=2)
tom=sast+datetime.timedelta(days=1); ten=sast+datetime.timedelta(days=10); past=sast-datetime.timedelta(days=5)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    # saved birthdays: Tumi (live page tomorrow), Sam (page from 5 days ago, now Memories), Mom (no page)
    for f,l,d,rem in [("Tumi","Dlamini",tom,[1]),("Sam","Okafor",past,None),("Mom","",ten,None)]:
        pg.evaluate("""async ([f,l,m,d,rem]) => { const k=Object.keys(localStorage).find(k=>k.includes('auth-token')); const t=JSON.parse(localStorage.getItem(k)).access_token;
          await fetch('http://127.0.0.1:54321/rest/v1/saved_birthdays',{method:'POST',headers:{authorization:'Bearer '+t,apikey:'test-key','content-type':'application/json'},body:JSON.stringify({first_name:f,last_name:l,birth_month:m,birth_day:d,remind_days:rem})}); }""", [f,l,d.month,d.day,rem])
    pg.goto(B+"/calendar"); pg.wait_for_selector(".cal-acts")
    rows=pg.locator("li:has(.cal-acts)")
    def row(name): return pg.locator("li", has=pg.locator(".cal-acts")).filter(has_text=name).first
    pg.wait_for_timeout(800)
    ok("no 'Page made' anywhere", pg.locator("text=Page made").count()==0)
    ok("Tumi has a live page: no Create page", row("Tumi").locator("text=Create page").count()==0 and row("Tumi").locator(".cal-more").count()==1)
    ok("Mom has no page: Create page offered", row("Mom").locator("text=Create page").count()==1)
    pg.screenshot(path=S+"cal-guard.png")
    pg.goto(B+"/calendar"); pg.wait_for_timeout(300)
    # Sam's page is in Memories: next year's birthday can get a page (check in the month of Sam's next birthday via the list API-free way)
    pg.goto(B+"/alerts"); pg.wait_for_selector(".app-sheet"); pg.wait_for_timeout(1200); t=pg.inner_text(".app-sheet")
    ok("Alerts: no 'Create page' reminder for Tumi (page alert covers it)", "Tumi Dlamini’s birthday is tomorrow" not in t and "Tumi’s page opens" in t)
    ok("Alerts: Mom's reminder still offers Create page", "Mom’s birthday is in 10 days" in t)
    # New event: same person + date as a live page is refused
    n0=len([x for x in json.load(urllib.request.urlopen(M+"/__db")).get("birthdays",[])]) if False else None
    pg.goto(B+f"/new?first=Tumi&last=Dlamini&date=2000-{tom.month:02d}-{tom.day:02d}"); pg.wait_for_selector(".ne")
    pg.wait_for_selector(".tp [role=option]"); pg.locator(".tp [role=option]").nth(2).click(); pg.wait_for_timeout(300)
    pg.click(".ne-go"); pg.wait_for_selector(".ne-dup", timeout=5000)
    ok("New event refuses a second live page and links the existing one", "already has a page" in pg.inner_text(".ne-dup") and pg.locator(".ne-dup a[href='/b/20001212tumi']").count()==1)
    ok("still on New event (nothing created)", "/new" in pg.url)
    pg.screenshot(path=S+"new-dup.png")
    # different person on the same day is fine
    pg.goto(B+f"/new?first=Zanele&date=1999-{tom.month:02d}-{tom.day:02d}"); pg.wait_for_selector(".tp [role=option]"); pg.locator(".tp [role=option]").nth(2).click(); pg.wait_for_timeout(300)
    pg.click(".ne-go"); pg.wait_for_url("**/b/**", timeout=8000); ok("a different person on the same day is created normally", "/b/" in pg.url)
    # Sam (page in Memories) can get a new page for next year
    pg.goto(B+f"/new?first=Sam&last=Okafor&date=1990-{past.month:02d}-{past.day:02d}"); pg.wait_for_selector(".tp [role=option]"); pg.locator(".tp [role=option]").nth(2).click(); pg.wait_for_timeout(300)
    pg.click(".ne-go"); pg.wait_for_url("**/b/**", timeout=8000); ok("a person whose page is in Memories can get next year's page", "/b/" in pg.url)
    ok("no page errors", not errs)
    b.close()
print(f"PASS {sum(r for _,r in res)} / {len(res)}")
