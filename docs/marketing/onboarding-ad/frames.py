import sys
from playwright.sync_api import sync_playwright
ts=[float(x) for x in sys.argv[1:]]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1080,'height':1920})
    pg.goto("file:///home/claude/ad/ad.html"); pg.wait_for_timeout(800)
    for t in ts:
        pg.evaluate(f"setT({t})"); pg.screenshot(path=f"/home/claude/ad/kf_{t}.jpg", type="jpeg", quality=88)
    b.close()
