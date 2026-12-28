"""v0.19.0-dev.1: transfer a page with a one-use magic link (board 29)."""
import re
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
NOPROMPT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now()));"
def ctx_for(b):
    c=b.new_context(viewport={'width':390,'height':844}); c.add_init_script(NOPROMPT); return c
def signin(pg, email, start=True):
    if start: pg.goto(B+"/")
    pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]",email); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]")
def rpc(pg, fn, body=None):
    return pg.evaluate("""async ([f,b]) => { const k=Object.keys(localStorage).find(k=>k.includes('auth-token')); const t=JSON.parse(localStorage.getItem(k)).access_token;
      const r=await fetch('http://127.0.0.1:54321/rest/v1/rpc/'+f,{method:'POST',headers:{authorization:'Bearer '+t,apikey:'test-key','content-type':'application/json'},body:JSON.stringify(b||{})}); return await r.json(); }""", [fn, body])
with sync_playwright() as p:
    b=p.chromium.launch()
    A=ctx_for(b); A.grant_permissions(["clipboard-read","clipboard-write"]); a=A.new_page(); errs=[]; a.on("pageerror", lambda e: errs.append(str(e)))
    signin(a,"admin@test.dev"); a.wait_for_selector(".ev-card")
    a.goto(B+"/b/20001212tumi"); a.wait_for_selector(".nm-tab")
    a.locator(".nm-tab", has_text="More").first.click(); a.wait_for_selector(".nm-sub-item")
    items=[x.strip() for x in a.locator(".nm-sub-item b").all_inner_texts()]
    ok("More lists Transfer page just above Sign out", "Transfer page" in items and items.index("Transfer page")==items.index("Sign out")-1)
    a.screenshot(path=S+"transfer-1-menu.png")
    a.locator(".nm-sub-item", has_text="Transfer page").click(); a.wait_for_selector(".ps")
    ok("sheet: Give Tumi’s page to someone", "Give Tumi’s page to someone" in a.inner_text(".ps h2"))
    ok("Create is disabled until a valid email", a.locator(".ps-go").is_disabled())
    ok("Keep it, view only is chosen by default", a.locator(".tr-choice [aria-checked=true]").inner_text().startswith("Keep it, view only"))
    a.fill(".ps input[type=email]","admin@test.dev"); a.click(".ps-go"); a.wait_for_selector(".ps .errors")
    ok("own email is refused", "own email" in a.inner_text(".ps .errors"))
    a.fill(".ps input[type=email]","neo@test.dev"); a.screenshot(path=S+"transfer-2-who.png"); a.click(".ps-go"); a.wait_for_selector(".tr-link")
    ok("link sheet: Your transfer link, with Share and Copy", "Your transfer link" in a.inner_text(".ps h2") and a.locator(".tr-share").count()==1 and a.locator(".tr-copy").count()==1)
    msg=a.inner_text(".tr-msg"); url=re.search(r"http\S+/t/[0-9a-f]{64}", msg)
    ok("message explains what the link does and how to use it", url and "giving you Tumi Dlamini’s birthday page" in msg and "sign in (or sign up) with neo@test.dev" in msg and "Accept the page" in msg and "works once" in msg and "24 hours" in msg)
    tok0=url.group(0).rsplit("/",1)[1] if url else "x"; url=B+"/t/"+url.group(0).rsplit("/",1)[1] if url else ""
    a.click(".tr-copy"); a.wait_for_selector(".tr-copy:has-text('Copied')"); clip=a.evaluate("navigator.clipboard.readText()")
    ok("Copy puts the note and the link on the clipboard", clip.strip()==msg.strip() and tok0 in clip)
    if clip.strip()!=msg.strip(): print(repr(clip)); print(repr(msg))
    ok("facts: only for neo, expires, keep view only, waiting", all(x in a.inner_text(".tr-facts") for x in ["neo@test.dev","Expires in","view only","Waiting"]))
    a.screenshot(path=S+"transfer-3-link.png")
    a.keyboard.press("Escape"); a.goto(B+"/"); a.wait_for_selector(".tr-row")
    ok("Home: Tumi card says a transfer is waiting, with Cancel", "neo@test.dev" in a.locator(".ev-card", has_text="Tumi").inner_text())
    # Reopening the sheet shows the pending state (the link itself is shown once)
    tok=url.rsplit("/",1)[1]

    E=ctx_for(b); e=E.new_page()
    e.goto(url); e.wait_for_selector(".ab-card")
    ok("signed out: explains the link and asks to sign in", "giving you their Wish Well page" in e.inner_text(".ab-intro"))
    signin(e,"eve@test.dev",start=False); e.wait_for_selector(".tr-problem")
    ok("wrong account: not for this account, page not shown", "isn’t for this account" in e.inner_text(".tr-problem") and "n•••@test.dev" in e.inner_text(".tr-problem") and "Tumi" not in e.inner_text(".tr-page"))
    e.screenshot(path=S+"transfer-4b-wrong.png")
    r=rpc(e,"accept_page_transfer",{"p_token":tok}); ok("wrong account can't accept through the API either", "isn't for this account" in str(r))

    N=ctx_for(b); n=N.new_page(); nerr=[]; n.on("pageerror", lambda x: nerr.append(str(x)))
    n.goto(url); n.wait_for_selector(".ab-card"); signin(n,"neo@test.dev",start=False); n.wait_for_selector(".tr-card")
    ok("right account: page preview with counts", "Tumi Dlamini" in n.inner_text(".tr-card") and "wishes" in n.inner_text(".tr-card"))
    ok("says the old owner keeps a view-only copy", "view-only copy" in n.inner_text(".tr-page"))
    n.screenshot(path=S+"transfer-4-accept.png")
    n.click("text=Accept the page"); n.wait_for_selector(".tr-done")
    ok("accepted: It’s yours now", "It’s yours now" in n.inner_text(".tr-done"))
    n.screenshot(path=S+"transfer-5-done.png")
    n.click(".tr-done .ps-go"); n.wait_for_selector(".nm-tab:has-text('Customize')", timeout=8000)
    ok("new owner gets the owner menu on the page", n.locator(".nm-tab", has_text="Customize").count()==1)
    n.goto(B+"/"); n.wait_for_selector(".owner-notice")
    ok("new owner: Tumi on Home + notice", n.locator(".ev-card:not(.view-only)", has_text="Tumi").count()==1 and "yours now" in n.inner_text(".owner-notice"))
    n.goto(url); n.wait_for_selector(".tr-problem")
    ok("link works once: already yours", "already yours" in n.inner_text(".tr-problem"))

    a.goto(B+"/"); a.wait_for_selector(".ev-card.view-only")
    card=a.locator(".ev-card.view-only", has_text="Tumi")
    ok("old owner: Tumi is View only, owned by Neo, with Undo", card.count()==1 and "view only" in card.inner_text().lower() and "owned by Neo" in card.inner_text() and "Undo" in card.inner_text())
    ok("old owner: notice says transferred", "was transferred" in a.inner_text("body"))
    a.screenshot(path=S+"transfer-6-home-old.png", full_page=True)
    a.goto(B+"/b/20001212tumi"); a.wait_for_selector(".vo-bar")
    ok("on the page: View only bar, no owner menu", "owned by Neo" in a.inner_text(".vo-bar") and a.locator(".nm-tab", has_text="Customize").count()==0)
    r=rpc(a,"create_page_transfer",{"p_birthday_id":"b4","p_email":"eve@test.dev"}); ok("old owner can't transfer it any more", "Only the page owner" in str(r))
    r=rpc(n,"create_page_transfer",{"p_birthday_id":"b4","p_email":"eve@test.dev"}); ok("new owner can't pass it on during the undo window", "undo window" in str(r))
    a.goto(B+"/"); a.wait_for_selector(".ev-card.view-only .tr-row button")
    a.once("dialog", lambda d: d.accept()); a.click(".ev-card.view-only .tr-row button"); a.wait_for_timeout(1200)
    ok("Undo: Tumi is back as owner's card", a.locator(".ev-card:not(.view-only)", has_text="Tumi").count()==1 and a.locator(".ev-card.view-only", has_text="Tumi").count()==0)
    n.goto(B+"/"); n.wait_for_selector(".ev-card")
    ok("after undo: new owner keeps it view only", n.locator(".ev-card.view-only", has_text="Tumi").count()==1 and "went back" in n.inner_text("body"))

    # Remove instead of keep
    a.goto(B+"/b/19900312sam"); a.wait_for_selector(".nm-tab"); a.locator(".nm-tab", has_text="More").first.click()
    a.locator(".nm-sub-item", has_text="Transfer page").click(); a.wait_for_selector(".ps")
    a.fill(".ps input[type=email]","neo@test.dev"); a.click("text=Remove it from my account"); a.click(".ps-go"); a.wait_for_selector(".tr-link")
    ok("remove choice is shown on the link", "leave your account" in a.inner_text(".tr-facts"))
    url2=B+"/t/"+re.search(r"/t/([0-9a-f]{64})", a.inner_text(".tr-msg")).group(1)
    # make another: the first one stops working
    a.keyboard.press("Escape"); a.locator(".nm-tab", has_text="More").first.click(); a.locator(".nm-sub-item", has_text="Transfer page").click(); a.wait_for_selector(".tr-facts")
    ok("reopening shows the waiting transfer (link shown once)", "Waiting" in a.inner_text(".ps") and "shown only once" in a.inner_text(".ps"))
    a.click(".ps-go:has-text('Make a new link')"); a.wait_for_selector(".ps input[type=email]"); a.fill(".ps input[type=email]","neo@test.dev"); a.click("text=Remove it from my account"); a.click(".ps-go"); a.wait_for_selector(".tr-link")
    url3=B+"/t/"+re.search(r"/t/([0-9a-f]{64})", a.inner_text(".tr-msg")).group(1)
    n.goto(url2); n.wait_for_selector(".tr-problem"); ok("old link is cancelled by the new one", "cancelled" in n.inner_text(".tr-problem"))
    n.goto(url3); n.wait_for_selector(".tr-card"); ok("no view-only note when the owner removes their copy", "view-only copy" not in n.inner_text(".tr-page"))
    n.click("text=Accept the page"); n.wait_for_selector(".tr-done")
    a.goto(B+"/"); a.wait_for_selector(".tr-gone")
    ok("old owner: Sam gone from list, Transferred card with Undo", "transferred" in a.inner_text(".tr-gone").lower() and "Undo" in a.inner_text(".tr-gone") and a.locator(".ev-card", has_text="Sam").count()==0)
    a.screenshot(path=S+"transfer-7-gone.png")
    e.goto(B+"/t/"+"0"*64); e.wait_for_selector(".tr-problem"); ok("a made-up link isn't valid", "isn’t valid" in e.inner_text(".tr-problem"))
    # cancel from Home
    r=rpc(a,"create_page_transfer",{"p_birthday_id":"b1","p_email":"eve@test.dev"}); a.goto(B+"/"); a.wait_for_selector(".ev-card .tr-row button")
    a.locator(".ev-card", has_text="Amara").locator(".tr-row button").click(); a.wait_for_timeout(800)
    e.goto(B+"/t/"+r["token"]); e.wait_for_selector(".tr-problem"); ok("Cancel on Home kills the link", "cancelled" in e.inner_text(".tr-problem"))
    # mobile overflow check
    for pg,nm in [(a,"old"),(n,"new")]:
        ok(f"no sideways scroll ({nm})", pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    ok("no page errors", not errs and not nerr)
    b.close()
print(sum(1 for _,c in res if c), "/", len(res))
