"""v0.20.0-dev.3: the header shrinks on scroll and comes back in full at the top (board 32, #84)."""
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"
res=[]
def ok(n,c): res.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n)
NOPROMPT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now())); localStorage.setItem('ww:fs-off','1');"
H="document.querySelector('.app-head').getBoundingClientRect().height"
def scroll(pg,y): pg.evaluate(f"document.querySelector('.app-sheet').scrollTop = {y}"); pg.wait_for_timeout(450)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True); c.add_init_script(NOPROMPT); pg=c.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card"); pg.wait_for_timeout(600)
    full=pg.evaluate(H)
    ok("Home at the top: full header with the date", not pg.evaluate("document.querySelector('.app').classList.contains('compact')") and pg.evaluate("document.querySelector('.app-kicker').getBoundingClientRect().height")>5)
    scroll(pg,20); ok("a small scroll (20 px) doesn't shrink it yet", not pg.evaluate("document.querySelector('.app').classList.contains('compact')"))
    scroll(pg,220); slim=pg.evaluate(H)
    ok("scrolled: header shrinks to a slim bar", pg.evaluate("document.querySelector('.app').classList.contains('compact')") and slim < full*0.62)
    ok("the date hides", pg.evaluate("document.querySelector('.app-kicker').getBoundingClientRect().height")<1)
    ok("the logo stays", pg.locator(".app-logo").is_visible())
    ok("the title sits beside the logo (same row)", abs(pg.evaluate("document.querySelector('.home-tabs').getBoundingClientRect().top") - pg.evaluate("document.querySelector('.app-logo').getBoundingClientRect().top")) < 24)
    ok("the search stays usable", pg.locator(".home-search input").is_visible() and pg.evaluate("document.querySelector('.home-search').getBoundingClientRect().height")<=42)
    scroll(pg,30); ok("no flicker: stays slim at 30 px", pg.evaluate("document.querySelector('.app').classList.contains('compact')"))
    pg.locator(".home-tabs button", has_text="Memories").tap(); pg.wait_for_timeout(500)
    ok("tabs still work while slim", pg.locator(".home-tabs button[aria-selected=true]").inner_text().strip()=="Memories")
    pg.locator(".home-tabs button", has_text="Events").tap(); pg.wait_for_timeout(400)
    scroll(pg,0); ok("back at the top: full header again", not pg.evaluate("document.querySelector('.app').classList.contains('compact')") and abs(pg.evaluate(H)-full)<3)
    ok("slim header gives at least 100 px back", full-slim>=100)
    pg.goto(B+"/calendar"); pg.wait_for_timeout(1200); scroll(pg,220)
    ok("Calendar: slim, Add a birthday still there", pg.evaluate("document.querySelector('.app').classList.contains('compact')") and pg.locator(".cal-add").is_visible())
    pg.goto(B+"/account"); pg.wait_for_timeout(1200); scroll(pg,220)
    ok("Account: slim too", pg.evaluate("document.querySelector('.app').classList.contains('compact')"))
    ok("no sideways scroll", pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    ok("no page errors", not errs)
    b.close()
print(sum(1 for _,c in res if c),"/",len(res))
