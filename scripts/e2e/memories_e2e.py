"""v0.18.0-dev.6: theme pill on Home cards; Memories filtered by month, then by name; one app font."""
import datetime
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
NOPROMPT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now()));"
def rest(pg, method, path, body=None):
    return pg.evaluate("""async ([m,p,b]) => { const k=Object.keys(localStorage).find(k=>k.includes('auth-token')); const t=JSON.parse(localStorage.getItem(k)).access_token;
      const r=await fetch('http://127.0.0.1:54321'+p,{method:m,headers:{authorization:'Bearer '+t,apikey:'test-key','content-type':'application/json',prefer:'return=representation'},body:b?JSON.stringify(b):undefined}); return await r.json(); }""", [method, path, body])
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844}); ctx.add_init_script(NOPROMPT); pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]","admin@test.dev"); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".ev-card")
    uid=pg.evaluate("(() => { const k=Object.keys(localStorage).find(k=>k.includes('auth-token')); return JSON.parse(localStorage.getItem(k)).user.id; })()")
    for first,last,d in [("Zanele","Mthembu","2026-09-14"),("Bongani","Zulu","2026-09-02"),("Ayanda","Khoza","2026-06-20"),("Andile","Nkosi","2025-09-21")]:
        rest(pg,"POST","/rest/v1/birthdays",{"owner_id":uid,"first_name":first,"last_name":last,"birth_date":"1990"+d[4:],"celebrate_on":d,"theme":"midnight-gold","timezone":"Africa/Johannesburg","slug":(first+d).lower().replace("-","")})
    pg.goto(B+"/"); pg.wait_for_selector(".ev-card")
    card=pg.locator(".ev-card").first
    ok("theme shows as a pill beside the name (no slash)", card.locator(".ev-theme").count()==1 and "/ " not in card.locator(".ev-head").inner_text())
    ok("pill has a two-colour dot and a spoken 'Theme:' label", card.locator(".ev-theme i").count()==1 and "Theme:" in card.locator(".ev-theme .vh").inner_text())
    ok("Events tab keeps the week strip", pg.locator(".week").count()==1 and pg.locator(".mf").count()==0)
    pg.screenshot(path=S+"home-pill.png")
    pg.click(".home-tabs >> text=Memories"); pg.wait_for_selector(".mf")
    ok("Memories: month filters replace the dates", pg.locator(".week").count()==0 and pg.locator(".mf button").count()>=3)
    labels=[x.strip() for x in pg.locator(".mf button").all_inner_texts()]
    J=" ".join(labels)
    ok("filters show months only (no year): All, then most recent month first, with counts", labels[0].startswith("All") and "September" in J and "June" in J and "2026" not in J and J.index("December") < J.index("September") < J.index("June"))
    ok("September gathers every year (2 in 2026 + 1 in 2025)", [l for l in labels if l.startswith("September")][0].endswith("3"))
    heads=[h.strip().upper() for h in pg.locator(".ev-month h2").all_inner_texts()]
    ok("All: grouped under month headings marked 'all years'", "SEPTEMBER · ALL YEARS" in heads)
    names=[n.strip() for n in pg.locator(".ev-card .ev-name").all_inner_texts()]
    sep=[n for n in names if n.split()[0] in ("Zanele","Bongani","Andile")]
    ok("within a month, sorted by name (A–Z) across years", sep==sorted(sep) and len(sep)==3)
    ok("each memory card shows its year", "2025" in pg.locator(".ev-card", has_text="Andile").inner_text())
    ok("search box says Search memories by name", pg.get_attribute(".home-search input","placeholder")=="Search memories by name")
    pg.screenshot(path=S+"memories-all.png")
    pg.locator(".mf button", has_text="September").click(); pg.wait_for_timeout(300)
    names=[n.strip().split()[0] for n in pg.locator(".ev-card .ev-name").all_inner_texts()]
    ok("pick a month: that month from every year, A–Z", names==["Andile","Bongani","Zanele"])
    ok("selected chip is marked", pg.locator(".mf button.on").inner_text().startswith("September") and pg.locator(".mf button.on").get_attribute("aria-selected")=="true")
    pg.screenshot(path=S+"memories-sep.png")
    pg.fill(".home-search input","bon"); pg.wait_for_timeout(300)
    ok("search by name narrows the month", [n.strip().split()[0] for n in pg.locator(".ev-card .ev-name").all_inner_texts()]==["Bongani"])
    pg.fill(".home-search input",""); pg.locator(".mf button", has_text="All").click(); pg.wait_for_timeout(200)
    ok("All brings every memory back", pg.locator(".ev-card").count()>=5)
    ok("chips are 40px+ tall", pg.locator(".mf button").first.bounding_box()["height"]>=40)
    # fonts: app controls are DM Sans on a themed page
    pg.goto(B+"/b/20001212tumi"); pg.wait_for_timeout(2500)
    pg.locator(".nm-tab", has_text="Customize").first.click(); pg.wait_for_timeout(400)
    fams=pg.evaluate("[...document.querySelectorAll('.nm *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>getComputedStyle(e).fontFamily.split(',')[0].replace(/\"/g,''))")
    ok("Customize menu on a themed page uses DM Sans only", set(fams)=={"DM Sans Variable"})
    pg.locator(".nm-step", has_text="Page details").first.click(); pg.wait_for_timeout(600)
    fams=pg.evaluate("[...document.querySelectorAll('.ps *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>getComputedStyle(e).fontFamily.split(',')[0].replace(/\"/g,''))")
    ok("pop-ups on a themed page use DM Sans only", set(fams)=={"DM Sans Variable"})
    ok("the page's own name keeps the theme font", "DM Sans" not in pg.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily"))
    ok("no page errors", not errs)
    b.close()
print(f"PASS {sum(r for _,r in res)} / {len(res)}")
