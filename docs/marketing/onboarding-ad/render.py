"""Film ad.html by stepping its clock: one encoded file per scene, joined with -c copy."""
import subprocess, os
from playwright.sync_api import sync_playwright
FPS=30; DUR=26.8
SCENES=[("hook",0,2.6),("steps",2.6,21.4),("soon",21.4,24.2),("end",24.2,DUR)]
os.makedirs("/home/claude/ad/out", exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1080,'height':1920})
    pg.goto("file:///home/claude/ad/ad.html"); pg.wait_for_timeout(1000)
    for name,a,z in SCENES:
        f0, f1 = round(a*FPS), round(z*FPS)
        tmp=f"/home/claude/ad/out/{name}.part.mp4"
        ff=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","image2pipe","-framerate",str(FPS),"-c:v","mjpeg","-i","-",
            "-c:v","libx264","-preset","veryfast","-crf","18","-pix_fmt","yuv420p","-r",str(FPS),"-movflags","+faststart",tmp], stdin=subprocess.PIPE)
        for f in range(f0, f1):
            pg.evaluate(f"setT({f/FPS})")
            ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
        ff.stdin.close()
        if ff.wait()==0: os.replace(tmp, f"/home/claude/ad/out/{name}.mp4")
        print(name, f1-f0, "frames")
    b.close()
with open("/home/claude/ad/out/list.txt","w") as fh:
    for name,_,_ in SCENES: fh.write(f"file '{name}.mp4'\n")
subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i","/home/claude/ad/out/list.txt","-c","copy","-movflags","+faststart","/home/claude/ad/out/joined.mp4"], check=True)
