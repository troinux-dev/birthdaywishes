"""v0.20.5-dev.2 (#130): payments phase 1 with Paystack (test mode, against a local fake Paystack).
Run the app with SUPABASE_SERVICE_ROLE_KEY=service-key PAYSTACK_SECRET_KEY=sk_test_mock123 PAYSTACK_API_BASE=http://127.0.0.1:54399."""
import json, hmac, hashlib, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; M="http://127.0.0.1:54321"; PS="http://127.0.0.1:54399"; KEY="sk_test_mock123"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
get=lambda u: json.load(urllib.request.urlopen(u))
bill=lambda: get(M+"/__billing"); ps=lambda: get(PS+"/__ps")
def post(path, body, token=None, headers=None, raw=None):
    h={"content-type":"application/json", **({"authorization":"Bearer "+token} if token else {}), **(headers or {})}
    data=raw if raw is not None else json.dumps(body).encode()
    try:
        r=urllib.request.urlopen(urllib.request.Request(B+path, data=data, headers=h, method="POST")); return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {}
def hook(ev, ip="52.31.139.75", sig=None):
    raw=json.dumps(ev).encode()
    s=sig if sig is not None else hmac.new(KEY.encode(), raw, hashlib.sha512).hexdigest()
    return post("/api/billing/webhook/paystack", None, headers={"x-paystack-signature":s, "x-forwarded-for":ip}, raw=raw)
INIT="localStorage.setItem('ww:install-asked','1'); localStorage.setItem('ww:notify-asked', String(Date.now())); localStorage.setItem('ww:fs-off','1');"
def signin(pg, email):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn"); pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]",email); pg.fill(".auth-form input[type=password]","x"); pg.click(".auth-form button[type=submit]"); pg.wait_for_timeout(2500)
def open_billing(pg):
    pg.goto(B+"/account"); pg.wait_for_selector(".ac-fold"); pg.click(".ac-fold"); pg.wait_for_selector(".pb .ac-plan", timeout=10000); pg.wait_for_timeout(500)

# --- API guards -------------------------------------------------------------------------------
st,_=post("/api/billing/checkout", {"tier":"pro","mode":"once"}); ok("checkout without sign-in: 401", st==401)
st,_=post("/api/billing/checkout", {"tier":"pro","mode":"once"}, "tok-u2", {"origin":"https://evil.example"}); ok("checkout from another site: 403", st==403)
st,j=post("/api/billing/checkout", {"tier":"gold","mode":"once"}, "tok-u2"); ok("unknown plan refused: 400", st==400 and "Choose a plan" in j.get("error",""))
st,_=post("/api/billing/checkout", {"tier":"pro","mode":"once"}, "tok-u2", raw=b"x"*5000); ok("oversized body refused: 413", st==413)
st,_=post("/api/billing/confirm", {"reference":"../../etc"}, "tok-u2"); ok("confirm: odd reference refused", st==404)

with sync_playwright() as p:
    b=p.chromium.launch()
    # --- the page limit: Free gets 3 new pages (earlier pages don't count) --------------------------
    c=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, timezone_id="Africa/Johannesburg"); c.add_init_script(INIT); pg=c.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    signin(pg, "neo@test.dev")
    for i,n in enumerate(["Ama","Bo","Cy"]):
        r=urllib.request.urlopen(urllib.request.Request(M+"/rest/v1/birthdays", data=json.dumps({"first_name":n,"birth_date":"1990-0%d-10"%(i+3)}).encode(), headers={"authorization":"Bearer tok-u2","content-type":"application/json"}, method="POST"))
    pg.goto(B+"/new"); pg.wait_for_selector(".ne")
    pg.fill(".ne input >> nth=0","Dee"); pg.select_option(".ne-dm select >> nth=0","4"); pg.select_option(".ne-dm select >> nth=1","3"); pg.fill(".ne-year input","1998")
    pg.wait_for_selector("[role=option]"); pg.locator("[role=option]").nth(1).click(); pg.wait_for_timeout(300); pg.click(".ne-go"); pg.wait_for_selector(".ne-limit", timeout=10000)
    ok("4th new page on Free: plan message with a link to the plans", "Pro gives you 10" in pg.inner_text(".ne-limit") and pg.get_attribute(".ne-limit a","href")=="/account#plans")

    # --- Free: plans at the South African price --------------------------------------------------
    open_billing(pg)
    t=pg.inner_text(".pb")
    ok("Free plan: usage counts only new pages, earlier page free forever", "3 of 3 pages" in t and "1 earlier page stays free forever" in t)
    ok("Pro R47 and Pro Plus R97 a year", pg.locator(".pb-card").count()==2 and "R47" in pg.inner_text(".pb-card >> nth=0") and "R97" in pg.inner_text(".pb-card >> nth=1"))
    ok("Pro Plus highlighted as best value", pg.locator(".pb-card.best .pb-best").count()==1)
    ok("no rand note for South Africa", pg.locator(".pb-note").count()==0)
    pg.goto(B+"/account#plans"); pg.wait_for_selector(".pb .ac-plan", timeout=10000); ok("/account#plans opens Plan & billing", pg.locator(".pb-card").count()==2)
    pg.screenshot(path="/tmp/pay_free.png")

    # --- Pro, paid for one year ---------------------------------------------------------------
    pg.locator(".pb-card >> nth=0").locator("button").click(); pg.wait_for_selector(".ps .pb-modes")
    ok("how to pay: card that renews, or one year", pg.locator(".pb-mode").count()==2 and pg.get_attribute(".pb-mode >> nth=0","aria-checked")=="true")
    ok("sheet shows the price and refund promise", "Pro · R47 a year" in pg.inner_text(".ps") and "Full refund within 7 days" in pg.inner_text(".ps"))
    pg.screenshot(path="/tmp/pay_sheet.png")
    pg.locator(".pb-mode >> nth=1").click(); pg.click(".ps-foot .ps-go"); pg.wait_for_url(PS+"/pay/**", timeout=15000)
    ok("Paystack checkout: R47.00 in rand, no plan code for a one-year payment", pg.inner_text("#amt")=="ZAR 47.00" and pg.inner_text("#plan")=="")
    ref1=pg.url.rsplit("/",1)[1]
    ok("checkout recorded as pending, amount set by the server", any(x["reference"]==ref1 and x["status"]=="pending" and x["amount_cents"]==4700 and x["region"]=="za" for x in bill()["checkouts"]))
    pg.click("#pay"); pg.wait_for_url("**/account/return**", timeout=15000); pg.wait_for_selector(".pb-tick", timeout=15000)
    ok("back from Paystack: You're on Pro", "You're on Pro" in pg.inner_text(".pb-done") and "Up to 10 celebration pages" in pg.inner_text(".pb-done"))
    pg.screenshot(path="/tmp/pay_return.png")
    bl=bill(); sub=[s for s in bl["subscriptions"] if s["user_id"]=="u2"]
    ok("plan switched on after checking with Paystack: Pro, one year", len(sub)==1 and sub[0]["tier"]=="pro" and sub[0]["mode"]=="once" and sub[0]["status"]=="active")
    ok("account plan: paid · pro", any(a["user_id"]=="u2" and a["plan"]=="paid" and a["tier"]=="pro" for a in bl["account_plans"]))
    notes=len([n for n in bl["notices"] if n["owner_id"]=="u2"])
    pg.reload(); pg.wait_for_selector(".pb-tick", timeout=15000)
    ok("opening the return page again changes nothing", len([n for n in bill()["notices"] if n["owner_id"]=="u2"])==notes)

    # --- Pro: upgrade to Pro Plus at 50% of the gap ----------------------------------------------
    open_billing(pg)
    ok("Plan & billing shows Pro, until a date, and the upgrade offer", "Pro" in pg.inner_text(".pb .ac-plan") and "Until" in pg.inner_text(".pb .ac-plan") and "Go Pro Plus for R25" in pg.inner_text(".pb-up"))
    ok("one-year plan: renew for another year offered", pg.locator(".ac-row", has_text="Renew for another year").count()==1)
    pg.screenshot(path="/tmp/pay_pro.png")
    end_before=sub[0]["period_end"]
    pg.click(".pb-up"); pg.wait_for_selector(".ps"); ok("upgrade sheet: R25 for the rest of the year", "Upgrade to Pro Plus · R25" in pg.inner_text(".ps"))
    pg.click(".ps-foot .ps-go"); pg.wait_for_url(PS+"/pay/**", timeout=15000)
    ok("upgrade charged R25.00", pg.inner_text("#amt")=="ZAR 25.00")
    pg.click("#pay"); pg.wait_for_url("**/account/return**", timeout=15000); pg.wait_for_selector(".pb-tick", timeout=15000)
    ok("You're on Pro Plus", "You're on Pro Plus" in pg.inner_text(".pb-done") and "2 minutes" in pg.inner_text(".pb-done"))
    s2=[s for s in bill()["subscriptions"] if s["user_id"]=="u2"][0]
    ok("upgrade keeps the end date", s2["tier"]=="pro_plus" and s2["period_end"]==end_before)
    st,j=post("/api/billing/checkout", {"tier":"pro_plus","mode":"once","kind":"upgrade","tz":"Africa/Johannesburg"}, "tok-u2"); ok("can't upgrade twice", st==400)
    st,j=post("/api/billing/checkout", {"tier":"pro","mode":"once","tz":"Africa/Johannesburg"}, "tok-u2"); ok("can't buy a lower plan while on Pro Plus", st==400 and "already on Pro Plus" in j.get("error",""))

    # --- Refund within 7 days: the upgrade is refunded, back to Pro --------------------------------
    open_billing(pg)
    ok("refund offered within 7 days", pg.locator(".ac-row", has_text="Refund").count()==1)
    pg.once("dialog", lambda d: d.accept()); pg.locator(".ac-row", has_text="Refund").click(); pg.wait_for_selector(".pb-msg", timeout=10000)
    bl=bill(); up=[x for x in bl["checkouts"] if x["user_id"]=="u2" and x["kind"]=="upgrade"][0]
    ok("refund: Paystack asked, payment marked refunded, back to Pro", up["reference"] in ps()["refunds"] and up["status"]=="refunded"
       and any(a["user_id"]=="u2" and a["tier"]=="pro" for a in bl["account_plans"]))
    pg.locator(".ac-row", has_text="Billing history").click(); pg.wait_for_timeout(300)
    ok("billing history lists the payments, refund shown", pg.locator(".pb-hist li").count()==2 and "Refunded" in pg.inner_text(".pb-hist"))
    ok("no page errors", not errs); c.close()

    # --- Region from the device's time zone ---------------------------------------------------------
    c=b.new_context(viewport={'width':390,'height':844}, timezone_id="America/New_York"); c.add_init_script(INIT); pg=c.new_page()
    signin(pg, "admin@test.dev"); open_billing(pg)
    ok("New York time zone: US$4.99 and US$9.99", "US$4.99" in pg.inner_text(".pb-card >> nth=0") and "US$9.99" in pg.inner_text(".pb-card >> nth=1"))
    ok("rand note for global prices", "charged in rand" in pg.inner_text(".pb-note"))
    pg.screenshot(path="/tmp/pay_us.png")
    # Card that renews: Paystack plan, card only.
    pg.locator(".pb-card >> nth=1").locator("button").click(); pg.wait_for_selector(".ps"); ok("sheet shows the rand amount", "Charged in rand: R183.82" in pg.inner_text(".ps"))
    pg.click(".ps-foot .ps-go"); pg.wait_for_url(PS+"/pay/**", timeout=15000)
    ok("renewing card plan: Paystack plan code and card only, R183.82", pg.inner_text("#plan").startswith("PLN_") and pg.inner_text("#channels")=="card" and pg.inner_text("#amt")=="ZAR 183.82")
    ref2=pg.url.rsplit("/",1)[1]; c.close()
    co=[x for x in bill()["checkouts"] if x["reference"]==ref2][0]
    ok("checkout region us, currency USD, 9.99 shown", co["region"]=="us" and co["shown_currency"]=="USD" and float(co["shown_amount"])==9.99)

    # --- Webhook -------------------------------------------------------------------------------
    tx={"event":"charge.success","data":{"id":9,"status":"success","reference":ref2,"amount":18382,"currency":"ZAR","paid_at":"2026-12-29T14:00:00Z","channel":"card",
        "customer":{"email":"admin@test.dev","customer_code":"CUS_admin"},"authorization":{"authorization_code":"AUTH_x","last4":"4242","country_code":"US","reusable":True},"plan":{"plan_code":"PLN_x"}}}
    st,_=hook(tx, ip="8.8.8.8"); ok("webhook from a non-Paystack address: 403", st==403)
    st,_=hook(tx, sig="0"*128); ok("webhook with a bad signature: 401", st==401)
    bad=json.loads(json.dumps(tx)); bad["data"]["amount"]=100; bad["data"]["id"]=10
    st,j=hook(bad); ok("payment for the wrong amount isn't accepted", st==200 and j.get("result")=="mismatch")
    co=[x for x in bill()["checkouts"] if x["reference"]==ref2][0]; ok("…and that checkout is marked failed", co["status"]=="failed")
    # a fresh renewing checkout for the admin, activated by the webhook
    st,j=post("/api/billing/checkout", {"tier":"pro_plus","mode":"renew","tz":"America/New_York"}, "test-token"); ref3=j.get("reference")
    tx["data"]["reference"]=ref3; tx["data"]["id"]=11
    st,j=hook(tx); ok("signed charge.success switches the plan on", st==200 and j.get("result")=="activated")
    st,j=hook(tx); ok("the same event again is ignored", st==200 and j.get("result")=="duplicate")
    bl=bill(); co=[x for x in bl["checkouts"] if x["reference"]==ref3][0]
    ok("foreign card on a US price recorded (card country US)", co["status"]=="paid" and co["card_country"]=="US" and co["card_last4"]=="4242")
    st,j=hook({"event":"subscription.create","data":{"subscription_code":"SUB_live1","email_token":"tok_live1","customer":{"customer_code":"CUS_admin"},"next_payment_date":"2027-12-29T14:00:00Z"}})
    s1=[s for s in bill()["subscriptions"] if s["user_id"]=="u1"][0]
    ok("subscription.create links the Paystack subscription", j.get("result")=="linked" and s1["subscription_code"]=="SUB_live1" and s1["mode"]=="renew")
    st,j=post("/api/billing/manage", {"action":"card"}, "test-token"); ok("change card: Paystack's secure page", st==200 and "/manage/SUB_live1" in j.get("url",""))
    st,j=hook({"event":"invoice.payment_failed","data":{"subscription_code":"SUB_live1","customer":{"customer_code":"CUS_admin"}}})
    ok("failed renewal: payment due, owner told", [s for s in bill()["subscriptions"] if s["user_id"]=="u1"][0]["status"]=="past_due" and any(n["owner_id"]=="u1" and "didn't go through" in n["title"] for n in bill()["notices"]))
    st,j=hook({"event":"charge.success","data":{"id":12,"status":"success","reference":"T8XK2RENEW","amount":18382,"currency":"ZAR","customer":{"customer_code":"CUS_admin"},"authorization":{"last4":"4242"},"plan":{"plan_code":"PLN_x"}}})
    s1=[s for s in bill()["subscriptions"] if s["user_id"]=="u1"][0]
    ok("renewal charge: a year added, active again, in history", j.get("result")=="renewed" and s1["status"]=="active" and s1["period_end"].startswith("2028") and any(x["reference"]=="ww_renew_t8xk2renew" for x in bill()["checkouts"]))
    st,j=post("/api/billing/manage", {"action":"cancel"}, "test-token")
    ok("stop renewing: Paystack subscription disabled, plan kept until the end", st==200 and ps()["subs"].get("SUB_live1",{}).get("status")=="disabled" and [s for s in bill()["subscriptions"] if s["user_id"]=="u1"][0]["status"]=="cancelled")

    # --- Admin › Finance › Pricing ----------------------------------------------------------------
    c=b.new_context(viewport={'width':1280,'height':900}); c.add_init_script(INIT); pg=c.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    signin(pg,"admin@test.dev"); pg.goto(B+"/admin?tab=finance"); pg.wait_for_selector(".adm-pricing", timeout=15000); pg.wait_for_timeout(800)
    ok("pricing: local (South Africa) and global (4 regions)", pg.locator(".adm-pricing tbody tr").count()==5 and "Local · South Africa" in pg.inner_text(".adm-pricing") and "Global" in pg.inner_text(".adm-pricing"))
    ok("upgrade column: R25 in SA, US$2.50 in the US", "R25" in pg.inner_text(".adm-pricing tbody tr >> nth=0") and "US$2.50" in pg.inner_text(".adm-pricing tbody >> nth=1"))
    ok("foreign-card warning for a payment on another region's price is not raised for US", pg.locator(".adm-warn", has_text="card from another country").count()==0)
    pg.screenshot(path="/tmp/pay_admin.png", full_page=False)
    pg.fill("[aria-label='South Africa Pro']","49.5.5"); ok("bad price: Save disabled with a reason", pg.is_disabled(".adm-save") and pg.locator(".adm-warn").count()>0)
    pg.fill("[aria-label='South Africa Pro']","49"); pg.fill("[aria-label='Upgrade discount percent']","40"); pg.click(".adm-save"); pg.wait_for_timeout(1200)
    bl=bill(); ok("saved: SA Pro R49, upgrade 40%", any(x["region"]=="za" and x["tier"]=="pro" and x["amount"]==49 for x in bl["prices"]) and bl["settings"]["upgrade_discount_pct"]==40)
    ok("change logged", len(bl["changes"])==1 and bl["changes"][0]["changed_by"]=="u1")
    pg.click(".adm-ghost"); pg.wait_for_selector(".adm-changes li"); ok("history shows what changed", "ZA Pro R47 → R49" in pg.inner_text(".adm-changes") and "upgrade 50% → 40%" in pg.inner_text(".adm-changes"))
    pg.fill("[aria-label='South Africa Pro Plus']","40"); pg.click(".adm-save"); pg.wait_for_timeout(1000)
    ok("Pro Plus cheaper than Pro is refused", "more than Pro" in pg.inner_text(".adm-pricing"))
    ok("no page errors (admin)", not errs); c.close()
    try:
        urllib.request.urlopen(urllib.request.Request(M+"/rest/v1/rpc/admin_set_pricing", data=b'{"p":{}}', headers={"authorization":"Bearer tok-u2","content-type":"application/json"}, method="POST")); okp=False
    except urllib.error.HTTPError as e: okp=e.code==403
    ok("non-admins can't change prices", okp)
    b.close()

# --- Paystack secret never reaches the browser --------------------------------------------------
import glob
leak=[f for f in glob.glob("/home/claude/birthdaywishes/.next/static/**/*.js", recursive=True) if KEY in open(f,errors="ignore").read() or "PAYSTACK_SECRET_KEY" in open(f,errors="ignore").read()]
ok("no Paystack key or key name in browser code", not leak)
print(f"\n{sum(1 for _,c in res if c)}/{len(res)} passed")
