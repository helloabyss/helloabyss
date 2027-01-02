"""rawclip.py <clip.json> : the "raw clip" Short format (owner, 31 Dec, from a 10M-view GTA 6 clipper):
8-20 s, game audio only, ONE text hook on screen the whole time, cut hard on the payoff frame. No narration,
no end card, no CTA (the subscribe ask lives in the pinned comment). Footage pixel for pixel (shortzoom).

clip.json: {"vod": path, "hook": "text", "out": "folder/late-to-vice-x.mp4",
            "shots": [[vod_a, out_len, cx, cy, z0, z1, speed, fx], ...]}   speed > 1 = sped-up boring part."""
import json, subprocess, sys, os, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shortzoom import zoom, eff_speed
c = json.load(open(sys.argv[1])); vod = c["vod"]; out = os.path.abspath(c["out"])
work = out + ".work"; os.makedirs(work, exist_ok=True)
parts = []
for i, (a, L, cx, cy, z0, z1, sp0, fx) in enumerate(c["shots"]):
    sp = eff_speed(sp0); src = L * sp
    vf = zoom(vod, L, cx, cy, z0, z1, fx, a + src / 2, sp0) + f",setpts=PTS/{sp},fps=30,format=yuv420p"
    at = []; r = sp
    while r > 2: at.append("atempo=2"); r /= 2
    at.append(f"atempo={r}")
    f = f"{work}/{i:02d}.mp4"
    if not os.path.exists(f + ".ok"):
      subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", f"{a}", "-t", f"{src}", "-i", vod, "-vf", vf,
                    "-af", ",".join(at) + ",aresample=48000,apad", "-shortest", "-c:v", "libx264", "-crf", "12", "-preset", "fast",
                    "-c:a", "pcm_s16le", "-ac", "2", f], check=True); open(f + ".ok", "w").close()
    parts.append(f)
open(f"{work}/l.txt", "w").write("".join(f"file '{p}'\n" for p in parts))
subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", f"{work}/l.txt",
                "-c:v", "copy", "-c:a", "pcm_s16le", f"{work}/sq.mov"], check=True)
# hook + wordmark overlay (transparent PNG, 1080x1920)
ov = f"{work}/overlay.png"
import base64
PD64 = base64.b64encode(open("/root/.thumbkit/fonts/PricedownBl-Regular.ttf", "rb").read()).decode()
html = f"""<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@900&family=Poppins:ital,wght@1,900&display=swap" rel="stylesheet">
<style>body{{margin:0;width:1080px;height:1920px;background:transparent}}
@font-face{{font-family:PD;src:url(data:font/ttf;base64,{PD64})}}
#h{{position:absolute;left:70px;right:70px;bottom:{1920-414}px;text-align:center;font:58px/1.05 PD;color:#fff;text-transform:uppercase;
letter-spacing:1px;-webkit-text-stroke:10px #000;paint-order:stroke fill;text-shadow:0 5px 0 #000;text-wrap:balance}}
#wm{{position:absolute;left:60px;top:192px;color:#fff;font:italic 900 34px Poppins;text-shadow:0 3px 10px #000}}
#wm:after{{content:'';display:block;width:100px;height:6px;background:#ff3fbf;margin-top:8px}}</style></head>
<body><div id=h>{c['hook']}</div><div id=wm>LATE TO VICE</div></body></html>"""
js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:1080,height:1920}}}});
await p.setContent({json.dumps(html)});await p.waitForTimeout(800);await p.screenshot({{path:{json.dumps(ov)},omitBackground:true}});await b.close();}})();"""
open(f"{work}/ov.js", "w").write(js); subprocess.run(["node", f"{work}/ov.js"], check=True)
# map VOD time -> output time through the shots
offs = []; acc = 0.0
for (a, L, cx, cy, z0, z1, sp0, fx) in c["shots"]:
    sp = eff_speed(sp0); offs.append((a, a + L * sp, acc, sp)); acc += L
def vt(t):
    for a, b, o, sp in offs:
        if a - 0.01 <= t <= b + 0.01: return o + (t - a) / sp
    return None
subs = []
for k, (t0, t1, txt) in enumerate(c.get("subs", [])):
    o0, o1 = vt(t0), vt(t1)
    if o0 is None or o1 is None: print("sub outside shots:", txt); continue
    sp_png = f"{work}/sub{k}.png"
    sh = f"""<html><head><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@700&display=swap" rel="stylesheet">
<style>body{{margin:0;width:1080px;height:1920px;background:transparent}}
#s{{position:absolute;left:70px;right:70px;top:1522px;text-align:center;font:700 46px/1.2 Poppins;color:#fff;
-webkit-text-stroke:7px #000;paint-order:stroke fill;text-wrap:balance;text-shadow:0 3px 8px rgba(0,0,0,.55)}}</style></head><body><div id=s>{txt}</div></body></html>"""
    jj = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:1080,height:1920}}}});
await p.setContent({json.dumps(sh)});await p.waitForTimeout(500);await p.screenshot({{path:{json.dumps(sp_png)},omitBackground:true}});await b.close();}})();"""
    open(f"{work}/sub{k}.js", "w").write(jj); subprocess.run(["node", f"{work}/sub{k}.js"], check=True)
    subs.append((sp_png, o0, o1))
fc = ("[0:v]split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=24:2[bg];"
      "[bg][b]overlay=0:420[v1];[v1][1:v]overlay=0:0:shortest=1[v2];" +
      "".join(f"[v{k+2}][{k+2}:v]overlay=0:0:enable='between(t,{o0:.2f},{o1:.2f})'[v{k+3}];" for k, (_, o0, o1) in enumerate(subs)) +
      f"[v{len(subs)+2}]format=yuv420p[v];"
      "[0:a]loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
dsq = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{work}/sq.mov"]))
subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", f"{work}/sq.mov", "-loop", "1", "-t", f"{dsq:.3f}", "-i", ov,
                *sum((["-loop", "1", "-t", f"{dsq:.3f}", "-i", p] for p, _, _ in subs), []), "-filter_complex", fc,
                "-map", "[v]", "-map", "[aout]", "-t", f"{dsq:.3f}", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-r", "30",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out], check=True)
d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]))
print("wrote", out, round(d, 2), "s")
