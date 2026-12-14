# Celebration-day audit (see docs/incidents/2026-12-14-celebration-happy-birthday-broken.md).
# Needs a running build (B below) and /tmp/cel.json: a list of [theme, slug] pairs whose celebration day is today.
# Usage: SIZES=0,1,2,3,4,5,6 python3 scripts/celebration-audit.py [theme ...]   → prints FAILS n
# Measures "Happy Birthday" on celebration pages: every letter must be inside the screen, not clipped by a parent, and not covered.
import json, sys
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3123"; pages=json.load(open('/tmp/cel.json'))
import os
ALL=[(1440,900),(1280,720),(1024,768),(768,1024),(390,844),(360,640),(844,390)]
SIZES=[ALL[int(i)] for i in os.environ.get('SIZES','0,1,2,3,4,5,6').split(',')]
only=sys.argv[1:]
JS="""() => {
  const hb=document.querySelector('.hb'); if(!hb) return {missing:true};
  const vw=innerWidth, vh=innerHeight, out=[];
  const chs=[...hb.querySelectorAll('.ch')];
  for (const c of chs) {
    const r=c.getBoundingClientRect(); const cs=getComputedStyle(c);
    let clip=null;
    for (let p=c.parentElement; p && p!==document.body; p=p.parentElement) {
      const s=getComputedStyle(p);
      if (/(hidden|clip|auto|scroll)/.test(s.overflow+s.overflowX+s.overflowY)) {
        const pr=p.getBoundingClientRect();
        if (r.left<pr.left-1||r.right>pr.right+1||r.top<pr.top-1||r.bottom>pr.bottom+1) { clip=(p.className||p.tagName)+''; break; }
      }
    }
    const off = r.left<-1||r.right>vw+1||r.top<-1||r.bottom>vh+1;
    const cx=Math.min(Math.max(r.left+r.width/2,0),vw-1), cy=Math.min(Math.max(r.top+r.height/2,0),vh-1);
    const top=document.elementFromPoint(cx,cy);
    const covered = top && !c.contains(top) && !top.contains(c) && !hb.contains(top);
    if (off||clip||r.width<1) out.push({ch:c.textContent, off, clip, covered: covered?(top.className||top.tagName)+'':null, w:Math.round(r.width), l:Math.round(r.left), r:Math.round(r.right), t:Math.round(r.top), b:Math.round(r.bottom)});
  }
  for (const sel of ['.name','.tagline','.hero-actions .cta']) { const e=document.querySelector(sel); if(!e) continue; const r=e.getBoundingClientRect();
    if (r.left<-1||r.right>vw+1||r.top<-1||r.bottom>vh+1) out.push({part:sel, l:Math.round(r.left), r:Math.round(r.right), t:Math.round(r.top), b:Math.round(r.bottom)}); }
  const hr=hb.getBoundingClientRect();
  return {n:chs.length, bad:out, hb:[Math.round(hr.left),Math.round(hr.top),Math.round(hr.width),Math.round(hr.height)], lines: new Set(chs.map(c=>Math.round(c.getBoundingClientRect().top))).size, vw, vh};
}"""
fails=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in SIZES:
        ctx=b.new_context(viewport={'width':w,'height':h}, reduced_motion="no-preference")
        for theme,slug in pages:
            if only and theme not in only: continue
            pg=ctx.new_page(); pg.goto(B+"/b/"+slug); 
            try: pg.wait_for_selector(".hb .ch", timeout=15000)
            except Exception: fails.append((w,h,theme,"no hb")); pg.close(); continue
            pg.wait_for_timeout(2300)  # letters animate in
            r=pg.evaluate(JS)
            if r.get('missing') or r['bad']:
                fails.append((w,h,theme,r)); pg.screenshot(path=f"/home/claude/cel_shots/{theme}-{w}x{h}.jpg",type="jpeg",quality=70)
            pg.close()
        ctx.close()
    b.close()
print("FAILS", len(fails))
from collections import Counter
print(Counter((f[0],f[1]) for f in fails))
print(Counter(f[2] for f in fails).most_common(60))
for f in fails[:12]: print(f[0],f[1],f[2], (f[3]['bad'][:3] if isinstance(f[3],dict) else f[3]), f[3].get('hb') if isinstance(f[3],dict) else '')
json.dump([(a,b_,c,d) for a,b_,c,d in fails],open('/tmp/cel_fails_'+os.environ.get('SIZES','all').replace(',','')+'.json','w'),default=str)
