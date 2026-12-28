"""v0.20.0-dev.10 (#98): the month folds to a week on scroll, or when it wouldn't fit with your events; Show/Hide month."""
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"
res=[]
def ok(n,c): res.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n)
INIT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now())); localStorage.setItem('ww:fs-off','1');"
S="document.querySelector('.app-sheet')"
def days(pg): return pg.locator(".cal-top .cal-day").count()
def fits(pg): return pg.evaluate(f"{S}.scrollHeight <= {S}.clientHeight + 2")
def page(b, h):
    c=b.new_context(viewport={'width':390,'height':h}, is_mobile=True, has_touch=True); c.add_init_script(INIT); pg=c.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    pg.goto(B+"/calendar"); pg.wait_for_selector(".cal-list"); pg.wait_for_timeout(1200)
    return c, pg, errs
with sync_playwright() as p:
    b=p.chromium.launch()
    # tall phone: month + events fit -> full month, no scroll
    c,pg,errs=page(b, 1100)
    ok("fits on screen: full month shows", days(pg)>=28 and pg.locator(".cal-fold[aria-expanded=true]").count()==1)
    ok("fits on screen: nothing to scroll", fits(pg))
    pg.locator(".cal-fold").tap(); pg.wait_for_timeout(300)
    ok("Hide month folds it to one week", 1<=days(pg)<=7 and pg.locator(".cal-fold", has_text="Show month").count()==1)
    pg.locator(".cal-fold").tap(); pg.wait_for_timeout(300)
    ok("Show month opens it again", days(pg)>=28 and pg.locator(".cal-fold", has_text="Hide month").count()==1)
    ok("the month name shows once", pg.locator(".cal-month").count()==1)
    c.close()
    # short phone: month + events don't fit -> starts folded, so nothing needs scrolling
    c,pg,errs=page(b, 640)
    ok("too many events for the screen: starts folded to a week", 1<=days(pg)<=7 and pg.locator(".cal-fold[aria-expanded=false]").count()==1)
    ok("the week holds today", pg.locator(".cal-top .cal-day.today").count()==1)
    pg.locator(".cal-fold").tap(); pg.wait_for_timeout(400)
    ok("Show month opens it even if it now scrolls", days(pg)>=28)
    pg.evaluate(f"{S}.scrollTop = 160"); pg.wait_for_timeout(500)
    ok("scrolling folds it to a week", 1<=days(pg)<=7)
    pg.evaluate(f"{S}.scrollTop = 0"); pg.wait_for_timeout(300); pg.locator(".cal-fold").tap(); pg.wait_for_timeout(300)
    ok("back at the top, Show month works again", days(pg)>=28)
    pg.locator(".cal-top .cal-nav").last.tap(); pg.wait_for_timeout(300)
    ok("next month works", days(pg)>=28 and "January" in pg.locator(".cal-month").inner_text())
    pg.locator(".cal-fold").tap(); pg.wait_for_timeout(300)
    ok("folded in another month: shows its first week", 1<=days(pg)<=7)
    ok("folded bar stays at the top while scrolling", abs(pg.evaluate("document.querySelector('.cal-top').getBoundingClientRect().top") - pg.evaluate(f"{S}.getBoundingClientRect().top")) < 20)
    ok("no sideways scroll", pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    ok("no page errors", not errs)
    c.close(); b.close()
print(sum(1 for _,c in res if c),"/",len(res))
