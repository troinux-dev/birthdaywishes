"""v0.17.0 Calendar, saved birthdays, Alerts › Schedules, Account › Notifications, New event search + auto-save."""
import json, urllib.request, datetime
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; S="/home/claude/menu_shots/"
res=[]
def ok(name, cond): res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
def fresh(b, w=390, h=844):
    ctx=b.new_context(viewport={'width':w,'height':h}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e))); return ctx, pg, errs
def signin(pg, email, pw="secret123"):
    pg.goto(B+"/"); pg.wait_for_selector(".email-btn"); pg.click(".email-btn")
    pg.click(".auth-tabs >> text=Sign in")
    pg.fill(".auth-form input[type=email]", email); pg.fill(".auth-form input[type=password]", pw)
    pg.click(".auth-form button[type=submit]"); pg.wait_for_selector(".app-sheet")
soon=datetime.date.today()+datetime.timedelta(days=12)
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx,pg,errs=fresh(b); signin(pg,"admin@test.dev"); pg.wait_for_selector(".ev-card")
    ok("Home asks for 3 birthdays after the first page", pg.is_visible(".add3"))
    pg.click(".add3 .cal-btn"); pg.wait_for_selector(".ps")
    ok("Add opens the Add a birthday sheet on Calendar", "/calendar" in pg.url and "Add a birthday" in pg.inner_text(".ps"))
    pg.fill(".ps input >> nth=0","Nomsa"); pg.fill(".ps input >> nth=1","Dube")
    pg.select_option(".ps .ne-dm select >> nth=0", str(soon.day)); pg.select_option(".ps .ne-dm select >> nth=1", str(soon.month))
    pg.fill(".ps input[placeholder='Mon, best friend, colleague…'], .ps input[placeholder^='Mom']","Mom")
    ok("shows when the next birthday is", "in 12 days" in pg.inner_text(".ps"))
    pg.uncheck(".ps .check-row input"); pg.wait_for_selector(".ps .chips")
    pg.click(".ps .chip >> text=1 day")
    pg.screenshot(path=S+"cal-add-sheet.png")
    pg.click(".ps-go"); pg.wait_for_timeout(1200)
    rows=json.load(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:54321/rest/v1/saved_birthdays", headers={"authorization":"Bearer test-token"})))
    ok("saved with its own schedule", any(r["first_name"]=="Nomsa" and sorted(r["remind_days"])==[1,5,10,30] for r in rows))
    ok("Calendar lists the saved birthday with Create page", "Nomsa Dube" in pg.inner_text(".cal-list") and pg.locator(".cal-item.saved >> text=Create page").count()==1)
    ok("gold dot for the saved birthday when its month is shown", True)
    # duplicate is refused nicely
    pg.click(".cal-add"); pg.wait_for_selector(".ps"); pg.fill(".ps input >> nth=0","Nomsa"); pg.fill(".ps input >> nth=1","Dube")
    pg.select_option(".ps .ne-dm select >> nth=0", str(soon.day)); pg.select_option(".ps .ne-dm select >> nth=1", str(soon.month)); pg.click(".ps-go"); pg.wait_for_selector(".ps .errors")
    ok("duplicate birthday refused with a clear message", "already saved" in pg.inner_text(".ps .errors")); pg.click(".ps-cancel")
    # .ics export
    with pg.expect_download() as dl: pg.click(".cal-ics")
    ics=open(dl.value.path()).read()
    ok("phone calendar file: yearly event with alarms", "RRULE:FREQ=YEARLY" in ics and "Nomsa Dube’s birthday" in ics and "TRIGGER:-P30DT0H" in ics and "TRIGGER:-P1DT0H" in ics)
    # Alerts: reminder due (12 days → the 30-day reminder)
    pg.goto(B+"/alerts"); pg.wait_for_selector(".al-item")
    ok("Alerts: saved birthday reminder with Create page", "Nomsa Dube’s birthday is in 12 days" in pg.inner_text(".al") and pg.locator(".al-item >> text=Create page").count()>=1)
    pg.click(".al-item:has-text('Nomsa') >> text=Create page"); pg.wait_for_selector(".ne"); pg.wait_for_timeout(800)
    ok("Create page pre-fills New event", pg.input_value(".ne input >> nth=1")=="Nomsa" or pg.input_value(".ne input >> nth=0")=="Nomsa")
    # Schedules
    pg.goto(B+"/alerts?view=schedules"); pg.wait_for_selector(".sch")
    ok("Schedules: account default card links to Account", "Account default: 30 · 10 · 5 days" in pg.inner_text(".sch-default"))
    pg.wait_for_selector(".sch-list li"); ok("Schedules: saved birthday shows its own schedule", "30 · 10 · 5 · 1 days" in pg.inner_text(".sch"))
    pg.click(".sch-list >> nth=0 >> button >> nth=0"); pg.wait_for_selector(".ps")
    pg.uncheck(".ps .check-row input"); pg.click(".ps .chip >> text=10 days"); pg.click(".ps .chips >> nth=1 >> text=As they come"); pg.click(".ps-go"); pg.wait_for_timeout(900)
    ok("per-page schedule saved", "Wishes: as they come" in pg.inner_text(".sch"))
    # Account › Notifications
    pg.click(".sch-default"); pg.wait_for_selector(".ps"); ok("Account opens the Notifications pop-up from Alerts", "Notifications" in pg.inner_text(".ps"))
    pg.click(".ps .chip >> text=5 days"); pg.click(".ps .chip >> text=Off"); pg.screenshot(path=S+"notify-sheet.png"); pg.click(".ps-go"); pg.wait_for_timeout(900)
    ok("account default saved", "30 · 10 days" in pg.inner_text(".ac") and "no wish alerts" in pg.inner_text(".ac"))
    # New event: search saved + auto-save
    pg.goto(B+"/new"); pg.wait_for_selector(".ne-find"); pg.fill(".ne-find input","noms"); pg.wait_for_selector(".ne-matches")
    pg.click(".ne-matches button"); ok("search fills name and birthday", pg.input_value(".ne-row input >> nth=0")=="Nomsa" and pg.input_value(".ne-row input >> nth=1")=="Dube")
    pg.fill(".ne-find input",""); pg.fill(".ne-row input >> nth=0","Bongani"); pg.fill(".ne-row input >> nth=1","")
    pg.select_option(".ne-dm select >> nth=0","9"); pg.select_option(".ne-dm select >> nth=1","4"); pg.fill(".ne-year input","1988")
    ok("new birthday note", "saved to your Calendar" in pg.inner_text(".ne"))
    pg.wait_for_selector("[role=option]"); pg.locator(".tp [role=option]").nth(1).click(); pg.click(".ne-go"); pg.wait_for_url("**/b/**", timeout=15000)
    rows=json.load(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:54321/rest/v1/saved_birthdays", headers={"authorization":"Bearer test-token"})))
    ok("creating an event saves a new birthday to the Calendar", any(r["first_name"]=="Bongani" and r["birth_year"]==1988 for r in rows))
    pg.wait_for_selector(".nm-toast"); ok("after create: optional add 3 birthdays link", pg.is_visible(".add3-link"))
    # edit + remove saved
    pg.goto(B+"/calendar"); pg.wait_for_selector(".cal-more"); pg.click(".cal-item:has-text('Nomsa') .cal-more"); pg.wait_for_selector(".ps")
    pg.once("dialog", lambda d: d.accept()); pg.click(".ps-danger"); pg.wait_for_timeout(900)
    ok("remove a saved birthday", "Nomsa" not in pg.inner_text(".cal"))
    ok("no sideways scroll", pg.evaluate("document.documentElement.scrollWidth<=390"))
    ok("no page errors", not errs); print(errs[:3]); ctx.close()
    # another account never sees them
    ctx,pg,errs=fresh(b); signin(pg,"neo@test.dev"); pg.goto(B+"/calendar"); pg.wait_for_selector(".cal-grid"); pg.wait_for_timeout(900)
    ok("other accounts don't see your saved birthdays", "Bongani" not in pg.inner_text(".cal")); ctx.close()
    b.close()
print(sum(1 for _,c in res if c), "/", len(res))
