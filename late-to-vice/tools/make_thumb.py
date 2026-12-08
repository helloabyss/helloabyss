"""Build an on-brand 1080x1920 cover from a graded 16:9 still.
Usage: python3 late-to-vice/tools/make_thumb.py <video-folder>   (reads <folder>/thumb.json, needs <folder>/thumb-bg.jpg)
thumb.json: optional "stamp" (big rotated red word) + "stampy"; {"pos": 0-100 (horizontal crop %), "kicker", "line1", "line2", "tag", "ring": [cx, cy, r], "tagxy": [x, y], "foot"}
Full-image cover like the mud race (owner, Dec 2026): light neutral shading, no purple band. Text stays inside the 3:4 centre band (y 240-1680). Writes thumbnail.html + thumbnail.jpg.
"""
import json, os, subprocess, sys

HTML = """<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,800;1,900&family=JetBrains+Mono:wght@700&display=swap">
<style>
* {{ margin:0; padding:0; box-sizing:border-box; }}
body {{ width:1080px; height:1920px; overflow:hidden; position:relative; font-family:"Poppins",sans-serif; background:#150a2e; }}
#bg {{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:{pos}% 50%; }}
#shade {{ position:absolute; inset:0; background:linear-gradient(180deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,.18) 26%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 68%, rgba(0,0,0,.55) 90%); }}
#top {{ position:absolute; left:70px; right:70px; top:262px; }}
.kick {{ font-family:"JetBrains Mono",monospace; font-size:34px; letter-spacing:.14em; color:#1fd6ff; text-transform:uppercase; }}
h1 {{ margin-top:14px; font-size:112px; font-weight:900; font-style:italic; line-height:1.16; color:#fff; paint-order:stroke fill; -webkit-text-stroke:14px #150a2e; text-shadow:0 10px 30px rgba(0,0,0,.55); }}
h1 span {{ color:#150a2e; -webkit-text-stroke:0; background:#ffb347; padding:0 16px; margin-left:-6px; text-shadow:none; box-decoration-break:clone; -webkit-box-decoration-break:clone; }}
#ring {{ position:absolute; border:12px solid #ffb347; border-radius:50%; box-shadow:0 0 0 6px rgba(21,10,46,.8), 0 0 50px rgba(255,179,71,.45); }}
#tag {{ position:absolute; font-family:"JetBrains Mono",monospace; font-size:44px; color:#150a2e; background:#ffb347; padding:10px 22px; border-radius:12px; border:5px solid #150a2e; }}
#foot {{ position:absolute; left:70px; top:1510px; width:720px; font-family:"Poppins",sans-serif; font-weight:800; font-size:48px; line-height:1.15; color:#fff; }}
#foot b {{ display:block; font-family:"JetBrains Mono",monospace; font-size:30px; color:#ff3fbf; letter-spacing:.14em; margin-bottom:6px; }}
#rule {{ position:absolute; left:70px; top:1490px; width:640px; height:4px; background:#ff3fbf; }}
#stamp {{ position:absolute; left:540px; top:{sy}px; transform:translate(-50%,-50%) rotate(-8deg); font-weight:900; font-style:italic; font-size:150px; color:#ff4d6d; padding:0 40px; border:12px solid #ff4d6d; border-radius:22px; background:rgba(21,10,46,.75); box-shadow:0 0 0 8px rgba(21,10,46,.6); }}
#stk {{ position:absolute; width:190px; left:830px; top:1470px; transform:rotate(8deg); filter:drop-shadow(0 12px 24px rgba(0,0,0,.6)); }}
</style></head><body>
<img id="bg" src="thumb-bg.jpg" alt=""><div id="shade"></div>
<div id="top"><div class="kick">{kicker}</div><h1>{line1}<br><span>{line2}</span></h1></div>
<div id="ring" style="left:{rx}px;top:{ry}px;width:{rd}px;height:{rd}px"></div>
<div id="tag" style="left:{tx}px;top:{ty}px">{tag}</div>
<div id="rule"></div><div id="foot"><b>{footlab}</b>{foot}</div>
{stamp}<img id="stk" src="../assets/sticker-e.png" alt="">
</body></html>"""

JS = """const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + process.argv[2]); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await p.screenshot({ path: process.argv[3], type: 'jpeg', quality: 92 }); await b.close(); })();"""


def main(folder):
    folder = os.path.abspath(folder)
    s = json.load(open(os.path.join(folder, "thumb.json")))
    cx, cy, r = s["ring"]
    html = HTML.format(pos=s["pos"], kicker=s["kicker"], line1=s["line1"], line2=s["line2"], tag=s["tag"],
                       rx=cx - r, ry=cy - r, rd=2 * r, tx=s["tagxy"][0], ty=s["tagxy"][1],
                       footlab=s.get("footlab", "LATE TO VICE"), foot=s["foot"],
                       sy=s.get("stampy", 1000), stamp=f'<div id="stamp">{s["stamp"]}</div>' if s.get("stamp") else "")
    path = os.path.join(folder, "thumbnail.html")
    open(path, "w").write(html)
    js = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_shot.js")
    open(js, "w").write(JS)
    subprocess.run(["node", js, path, os.path.join(folder, "thumbnail.jpg")], check=True)
    os.remove(js)
    print("wrote", os.path.join(folder, "thumbnail.jpg"))


if __name__ == "__main__":
    main(sys.argv[1])
