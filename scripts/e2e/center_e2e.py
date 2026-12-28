"""v0.20.2-dev.1 (#110): on a computer, every app screen but Home is one centred column, with its header lined up."""
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"
res=[]
def ok(n,c): res.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n)
with sync_playwright() as p:
    b=p.chromium.launch()
    for W in (1440, 1920):
        c=b.new_context(viewport={'width':W,'height':900}); c.add_init_script("localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now()));"); pg=c.new_page()
        pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
        pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
        for n,u in [("Calendar","/calendar"),("New event","/new"),("Alerts","/alerts"),("Account","/account")]:
            pg.goto(B+u); pg.wait_for_timeout(1300)
            r=pg.evaluate("""(() => { const s=document.querySelector('.app-sheet').getBoundingClientRect(); const k=[...document.querySelector('.app-sheet').children].find(e=>e.offsetHeight>0).getBoundingClientRect();
              const t=document.querySelector('.app-title-row').getBoundingClientRect(); return {sc:(s.left+s.right)/2, kc:(k.left+k.right)/2, kl:k.left, kw:k.width, tl:t.left}; })()""")
            ok(f"{W}px {n}: content centred", abs(r["sc"]-r["kc"])<2 and r["kw"]<=761)
            ok(f"{W}px {n}: title lines up with the content", abs(r["tl"]-r["kl"])<2)
        pg.goto(B+"/"); pg.wait_for_timeout(1000)
        ok(f"{W}px Home keeps its wide grid", pg.evaluate("document.querySelector('.ev-grid').getBoundingClientRect().width")>900)
        c.close()
    c=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True); c.add_init_script("localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now())); localStorage.setItem('ww:fs-off','1');"); pg=c.new_page()
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    pg.goto(B+"/account"); pg.wait_for_timeout(1000)
    ok("phone: Account still uses the full width", pg.evaluate("document.querySelector('.ac').getBoundingClientRect().width")>=350)
    c.close(); b.close()
print(sum(1 for _,c in res if c),"/",len(res))
