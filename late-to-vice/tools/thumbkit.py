"""Late to Vice thumbnail kit: the thumbnail is the door to the video.
Usage: python3 tools/thumbkit.py <video-folder>        (reads <folder>/thumb.json, writes thumbnail.html + thumbnail.jpg)

thumb.json common keys:
  "style":  pop | split | case | receipt | spotlight      (spotlight = the old ring cover, tools/make_thumb.py)
  "size":   short (1080x1920, default) | long (1280x720)
  "kicker": small mono line, e.g. "GTA 6 · Chapter 3"
  "sticker": true (default) puts assets/sticker-e.png in a corner

pop     - the character is cut out and stands IN FRONT of one giant word.
          "img": still (16:9, already graded), "pos": horizontal crop % (shorts), "zoom": 1.0-1.6,
          "line": small headline above the word, "word": 1-6 characters/one word, "wordy": px top of the word,
          "wordsize": px, "foot": bottom pill text. Cutout is made automatically (rembg, u2net_human_seg).
split   - two moments, torn apart. "top": {img,pos,label}, "bottom": {img,pos,label},
          "word": headline across the tear, "chip": small pill under it (e.g. "LOOT KEPT: $0").
case    - evidence photo on a dark desk with a rubber stamp. "img", "pos", "line" (headline), "stamp",
          "tag" (case label line), optional "img2"+"pos2" (second, smaller photo).
receipt - a till receipt of the run. "img", "pos", "line", "items": [[label, value, "r"|"g"|""], ...], "total": [label, value].
"""
import html as H, json, os, subprocess, sys

FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,800;0,900;1,900&family=JetBrains+Mono:wght@500;700&family=Special+Elite&display=swap">'
BASE = """* { margin:0; padding:0; box-sizing:border-box; }
:root { --night:#150a2e; --pink:#ff3fbf; --sun:#ffb347; --cyan:#1fd6ff; --red:#ff4d6d; }
body { width:%(W)dpx; height:%(H)dpx; overflow:hidden; position:relative; font-family:Poppins,sans-serif; background:#0b0716; color:#fff; }
.kick { font-family:"JetBrains Mono",monospace; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:var(--cyan); }
.stroke { paint-order:stroke fill; -webkit-text-stroke:var(--sw,14px) var(--night); }
.pill { display:inline-block; font-family:"JetBrains Mono",monospace; font-weight:700; color:var(--night); background:var(--sun); border:5px solid var(--night); border-radius:14px; padding:10px 22px; }
#stk { position:absolute; filter:drop-shadow(0 12px 24px rgba(0,0,0,.6)); transform:rotate(8deg); }
"""
JS = """const { chromium } = require('playwright');  // jpeg q95
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +process.argv[4], height: +process.argv[5] } });
  await p.goto('file://' + process.argv[2]); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.screenshot({ path: process.argv[3], type: 'jpeg', quality: 95 }); await b.close(); })();"""


GRADES = {"night": "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22",
          "mid": "eq=gamma=1.35:brightness=0.02:contrast=1.08:saturation=1.2",
          "day": "eq=gamma=1.12:contrast=1.06:saturation=1.15", "none": "null"}


def pick_frame(folder, video, t0, grade="day", span=0.6, out="frame.png"):
    """Export the sharpest frame within +/- span seconds of t0 (avoids motion blur), graded, lossless."""
    import cv2, glob, tempfile
    d = tempfile.mkdtemp()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{max(0, t0 - span):.2f}", "-i", video, "-t", f"{2 * span:.2f}",
                    "-vf", f"fps=15,{GRADES.get(grade, grade)}", os.path.join(d, "f%03d.png")], check=True)
    best = max(glob.glob(os.path.join(d, "*.png")),
               key=lambda f: cv2.Laplacian(cv2.cvtColor(cv2.imread(f)[200:-200, 300:-300], cv2.COLOR_BGR2GRAY), cv2.CV_64F).var())
    os.replace(best, os.path.join(folder, out))
    return out


def prep(folder, src, W, H, pos=50, zoom=1.0, name=None):
    """Crop + scale a still to exactly WxH with Lanczos, denoise compression, sharpen. Browser never rescales it."""
    import cv2
    name = name or f"{os.path.splitext(src)[0]}-{W}x{H}-p{pos}-z{zoom}.png"
    dst = os.path.join(folder, name)
    if os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(os.path.join(folder, src)):
        return name
    im = cv2.imread(os.path.join(folder, src))
    h0, w0 = im.shape[:2]
    sc = max(W / w0, H / h0) * zoom
    cw, ch = W / sc, H / sc
    x0 = (w0 - cw) * pos / 100; y0 = (h0 - ch) / 2
    crop = im[int(y0):int(y0 + ch), int(x0):int(x0 + cw)]
    if sc > 1.15:
        crop = cv2.fastNlMeansDenoisingColored(crop, None, 3, 3, 5, 15)
    big = cv2.resize(crop, (W, H), interpolation=cv2.INTER_LANCZOS4 if sc > 1 else cv2.INTER_AREA)
    if sc > 1.15:
        blur = cv2.GaussianBlur(big, (0, 0), 1.4)
        big = cv2.addWeighted(big, 1.55, blur, -0.55, 0)
    cv2.imwrite(dst, big)
    return name


def cutout(src, dst, outline=7, window=None):
    """Cut the people out of a still, clean the edge and give them a white sticker outline.
    Keeps only the big shapes (drops HUD text and specks); outline is in source pixels (0 = none)."""
    if os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(src) and os.path.exists(dst + f".o{outline}{window}"):
        return
    import numpy as np
    from PIL import Image
    from rembg import new_session, remove
    from scipy import ndimage
    im = Image.open(src).convert("RGB")
    a = np.array(remove(im, session=new_session("u2net_human_seg")))
    alpha = a[:, :, 3].astype(float) / 255
    # Held objects (guns, bags, phones): take general-model pieces that touch the person and stay close to them.
    g = np.array(remove(im, session=new_session("isnet-general-use")))[:, :, 3] > 128
    person = alpha > .5
    near = ndimage.binary_dilation(person, iterations=10)
    glab, gn = ndimage.label(g)
    if gn:
        touch = np.unique(glab[near & g]); touch = touch[touch > 0]
        reach = ndimage.binary_dilation(person, iterations=max(40, im.size[1] // 6))
        extra = np.isin(glab, touch) & reach
        alpha = np.maximum(alpha, extra.astype(float))
        a[:, :, :3] = np.array(im)
    lab, n = ndimage.label(alpha > .5)
    if n:
        vis = lab.copy()
        if window:   # count only what shows inside the thumbnail's crop
            x0, x1 = max(0, int(window[0])), min(lab.shape[1], int(window[1]))
            vis[:, :x0] = 0; vis[:, x1:] = 0
        sizes = ndimage.sum(np.ones_like(lab), vis, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= max(sizes) * 0.35])
    else:
        keep = alpha > .5
    body = ndimage.binary_fill_holes(ndimage.binary_opening(keep, iterations=2))
    body = ndimage.gaussian_filter(body.astype(float), 1.6) > .5          # smooth jaggy edge
    soft = ndimage.gaussian_filter(body.astype(float), .8)                 # 1px anti-alias
    rgb = a[:, :, :3].astype(float)
    out = np.zeros((*body.shape, 4))
    if outline:
        yy, xx = np.ogrid[-outline:outline + 1, -outline:outline + 1]
        ring = ndimage.binary_dilation(body, structure=(xx * xx + yy * yy) <= outline * outline)
        ring = ndimage.gaussian_filter(ring.astype(float), .9)
        out[:, :, :3] = 255
        out[:, :, 3] = ring
    out[:, :, :3] = rgb * soft[..., None] + out[:, :, :3] * (1 - soft[..., None])
    out[:, :, 3] = np.maximum(out[:, :, 3], soft)
    Image.fromarray(out.clip(0, 255).astype("uint8") if False else np.dstack([out[:, :, :3], out[:, :, 3] * 255]).clip(0, 255).astype("uint8")).save(dst)
    open(dst + f".o{outline}{window}", "w").close()


def place_word(folder, t, W, H, cut, ws):
    """Pick the word's top so the character overlaps it a little (depth) but it stays readable."""
    import numpy as np
    from PIL import Image
    a = np.array(Image.open(os.path.join(folder, cut)))[:, :, 3] > 40   # cut is already canvas-sized
    H0, W0 = a.shape
    sc = max(W / W0, H / H0) * t.get("zoom", 1.0)
    ox = (W - W0 * sc) * t.get("pos", 50) / 100
    oy = (H - H0 * sc) * 0.5
    ys = ((np.arange(H) - oy) / sc).astype(int).clip(0, H0 - 1)
    xs = ((np.arange(W) - ox) / sc).astype(int).clip(0, W0 - 1)
    m = a[np.ix_(ys, xs)]
    bh = int(ws * 0.8)
    lo, hi = (430, H - 520 - bh) if H > W else (150, H - 120 - bh)
    best, by = None, lo
    for y in range(lo, max(lo, hi) + 1, 10):
        f = m[y + int(ws * .08): y + int(ws * .08) + bh, 40:W - 40].mean()
        score = abs(f - 0.14) + (0.5 if f > 0.26 else 0)
        if best is None or score < best:
            best, by = score, y
    return by, best


def img(src, pos=50, zoom=1.0, extra=""):
    return (f'background-image:url({src});background-size:{"cover" if zoom == 1 else f"auto {zoom*100:.0f}%"};'
            f'background-position:{pos}% 50%;{extra}')


def sticker(t, W, H):
    if t.get("sticker", True) is False:
        return ""
    w = 170 if H > W else 120
    x, y = (W - w - 50, H - w - 300) if H > W else (W - w - 34, H - w - 30)
    if t.get("style") == "case":
        x, y = (W - w - 60, 1620) if H > W else (W - w - 30, H - w - 24)
    return f'<img id="stk" src="../assets/sticker-e.png" style="width:{w}px;left:{x}px;top:{y}px">'


def pop(t, W, H, folder):
    tall = H > W
    base = prep(folder, t["img"], W, H, t.get("pos", 50), t.get("zoom", 1.0))
    cut = os.path.splitext(base)[0] + "-cut.png"
    cutout(os.path.join(folder, base), os.path.join(folder, cut), t.get("outline", 12), (0, W))
    t = dict(t, img=base, pos=50, zoom=1.0)
    zoom = t.get("zoom", 1.0)
    word = H.escape(t["word"]) if False else t["word"]
    ws = t.get("wordsize", min(320, int(1500 / max(len(t["word"]), 1))) if tall else min(240, int(1900 / max(len(t["word"]), 1))))
    wy = t["wordy"] if "wordy" in t else place_word(folder, t, W, H, cut, ws)[0]
    f0 = t.get("fade", 72 if tall else 100)   # % down the frame where the cutout starts fading (100 = no fade)
    fade = "" if f0 >= 100 else (f"-webkit-mask-image:linear-gradient(180deg,#000 0%,#000 {f0}%,transparent {f0 + 12}%);"
                                 f"mask-image:linear-gradient(180deg,#000 0%,#000 {f0}%,transparent {f0 + 12}%);")
    layer = lambda s: f'<div style="position:absolute;inset:0;{img(s, t.get("pos", 50), zoom)}"></div>'
    css = f"""
#bg {{ filter:brightness(.78) saturate(1.2) contrast(1.05); }}
#vig {{ position:absolute; inset:0; background:radial-gradient(120% 80% at 50% 55%, rgba(0,0,0,0) 40%, rgba(0,0,0,.65) 100%),
       linear-gradient(180deg, rgba(0,0,0,.6) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 70%, rgba(0,0,0,.8) 88%, rgba(0,0,0,.95) 100%); }}
#word {{ position:absolute; left:0; right:0; top:{wy}px; text-align:center; font-weight:900; font-style:italic; font-size:{ws}px;
        line-height:.9; letter-spacing:-.02em; color:var(--sun); --sw:18px; text-shadow:0 18px 50px rgba(0,0,0,.5); }}
#cut {{ filter:drop-shadow(0 18px 30px rgba(0,0,0,.6)) brightness(1.06) saturate(1.12) contrast(1.04); }}
#line {{ position:absolute; {"left:70px;right:70px;top:250px;text-align:center" if tall else "left:50px;top:40px;width:760px"}; }}
#line .kick {{ font-size:{32 if tall else 22}px; display:inline-block; background:rgba(11,7,22,.82); padding:8px 18px; border-radius:10px; }}
#line h1 {{ margin-top:10px; font-size:{88 if tall else 58}px; font-weight:900; font-style:italic; line-height:1.05; --sw:12px; }}
#foot {{ position:absolute; {"left:0;right:0;bottom:350px;text-align:center" if tall else "left:50px;bottom:40px"}; }}
#foot .pill {{ font-size:{44 if tall else 30}px; }}
"""
    body = (f'<div id="bg" style="position:absolute;inset:0;{img(t["img"], t.get("pos", 50), zoom, "filter:brightness(.78) saturate(1.2) contrast(1.05)")}"></div>'
            f'<div id="vig"></div><div id="word" class="stroke">{word}</div>'
            f'<div id="cut" style="position:absolute;inset:0;{img(cut, t.get("pos", 50), zoom)}{fade}"></div>'
            f'<div id="line"><div class="kick">{t.get("kicker", "")}</div><h1 class="stroke">{t.get("line", "")}</h1></div>'
            + (f'<div id="foot"><span class="pill">{t["foot"]}</span></div>' if t.get("foot") else ""))
    return css, body


def split(t, W, H, folder):
    tall = H > W
    a, b = t["top"], t["bottom"]
    if tall:
        ca = "polygon(0 0,100% 0,100% 47%,88% 49%,74% 46%,60% 50%,44% 47%,30% 51%,16% 48%,0 52%)"
        cb = "polygon(0 54%,16% 50%,30% 53%,44% 49%,60% 52%,74% 48%,88% 51%,100% 49%,100% 100%,0 100%)"
        pa, pb = "top:0;bottom:0", "top:0;bottom:0"
    else:
        ca = "polygon(0 0,52% 0,49% 14%,53% 30%,48% 46%,52% 62%,48% 78%,51% 100%,0 100%)"
        cb = "polygon(54% 0,100% 0,100% 100%,53% 100%,50% 82%,55% 66%,50% 50%,54% 34%,50% 18%)"
        pa, pb = "left:0;width:100%", "left:0;width:100%"
    for p in (a, b):
        p["img"] = prep(folder, p["img"], W if tall else W // 2 + 60, int(H * .54) if tall else H, p.get("pos", 50))
    def half(p, clip, place, where):
        return (f'<div style="position:absolute;left:0;right:0;{place};clip-path:{clip};background-image:url({p["img"]});'
                f'background-repeat:no-repeat;background-position:{where};filter:brightness(.95) saturate(1.2)"></div>')
    lab_a = f'<div class="lab" style="{"left:60px;top:250px" if tall else "left:30px;top:30px"}">{a.get("label", "")}</div>'
    lab_b = f'<div class="lab" style="{"left:60px;bottom:360px" if tall else "right:30px;bottom:30px"}">{b.get("label", "")}</div>'
    css = f"""
body {{ background:#f4efe6; }}
.lab {{ position:absolute; font-family:"JetBrains Mono",monospace; font-weight:700; font-size:{36 if tall else 24}px; letter-spacing:.12em;
       background:var(--night); color:var(--cyan); padding:10px 20px; border-radius:10px; }}
#mid {{ position:absolute; left:0; right:0; {"top:780px" if tall else "top:250px"}; text-align:center; transform:rotate(-4deg); }}
#mid h1 {{ font-size:{150 if tall else 104}px; font-weight:900; font-style:italic; line-height:.95; color:#fff; --sw:{20 if tall else 14}px;
          text-shadow:0 14px 40px rgba(0,0,0,.55); }}
#mid h1 span {{ color:var(--sun); }}
#mid .pill {{ margin-top:18px; font-size:{44 if tall else 30}px; background:var(--red); color:#fff; }}
#kick {{ position:absolute; {"left:0;right:0;top:190px;text-align:center" if tall else "display:none"}; font-size:30px; }}
"""
    body = (half(a, ca, pa, "center top" if tall else "left center") + half(b, cb, pb, "center bottom" if tall else "right center") + lab_a + lab_b
            + f'<div id="kick" class="kick">{t.get("kicker", "")}</div>'
            f'<div id="mid"><h1 class="stroke">{t["word"]}</h1>'
            + (f'<span class="pill">{t["chip"]}</span>' if t.get("chip") else "") + "</div>")
    return css, body


def case(t, W, H, folder):
    tall = H > W
    pw = 900 if tall else 640
    ph = int(pw * 9 / 16)
    css = f"""
body {{ background:radial-gradient(90% 70% at 50% 45%, #2a2238 0%, #0b0716 100%); }}
#desk {{ position:absolute; inset:-40px; {img(t["img"], t.get("pos", 50), 1, "filter:blur(28px) brightness(.35) saturate(1.1)")} }}
.photo {{ position:absolute; background:#f7f3ea; padding:22px 22px 80px; box-shadow:0 30px 60px rgba(0,0,0,.6); }}
.photo .pic {{ width:{pw}px; height:{ph}px; }}
.photo .cap {{ position:absolute; left:26px; bottom:22px; font-family:"Special Elite","JetBrains Mono",monospace; font-size:{30 if tall else 22}px; color:#2a2238; }}
.tape {{ position:absolute; width:180px; height:46px; background:rgba(255,230,150,.75); }}
#stamp {{ position:absolute; font-family:"Special Elite","JetBrains Mono",monospace; font-size:{120 if tall else 82}px; color:var(--red);
         border:10px solid var(--red); border-radius:14px; padding:4px 30px; transform:rotate(-12deg); mix-blend-mode:normal;
         background:rgba(11,7,22,.35); text-shadow:0 0 1px var(--red); letter-spacing:.04em; }}
#head {{ position:absolute; {"left:60px;right:60px;top:240px" if tall else "left:700px;right:40px;top:70px"}; }}
#head .kick {{ font-size:{32 if tall else 22}px; color:var(--sun); }}
#head h1 {{ margin-top:12px; font-size:{104 if tall else 66}px; font-weight:900; font-style:italic; line-height:1.04; --sw:{14 if tall else 10}px; }}
#head h1 span {{ color:var(--red); }}
"""
    p1 = (("left:90px;top:740px;transform:rotate(-4deg)" if tall else "left:34px;top:120px;transform:rotate(-4deg)"))
    s1 = ("left:330px;top:950px" if tall else "left:90px;top:300px")
    body = (f'<div id="desk"></div>'
            f'<div class="photo" style="{p1}"><div class="pic" style="{img(t["img"], t.get("pos", 50), 1, "filter:saturate(1.15) contrast(1.05)")}"></div>'
            f'<div class="cap">{t.get("tag", "")}</div>'
            f'<div class="tape" style="left:-40px;top:-14px;transform:rotate(-30deg)"></div>'
            f'<div class="tape" style="right:-40px;top:-14px;transform:rotate(28deg)"></div></div>')
    if t.get("img2"):
        p2w = int(pw * .48)
        p2 = ("left:520px;top:1330px;transform:rotate(6deg)" if tall else "left:440px;top:440px;transform:rotate(7deg)")
        body += (f'<div class="photo" style="{p2};padding:14px 14px 50px"><div style="width:{p2w}px;height:{int(p2w*9/16)}px;'
                 f'{img(t["img2"], t.get("pos2", 50))}"></div><div class="cap" style="font-size:{22 if tall else 16}px;bottom:12px">{t.get("tag2", "")}</div></div>')
    body += (f'<div id="stamp" style="{s1}">{t["stamp"]}</div>'
             f'<div id="head"><div class="kick">{t.get("kicker", "")}</div><h1 class="stroke">{t["line"]}</h1></div>')
    return css, body


def receipt(t, W, H, folder):
    tall = H > W
    rw = 720 if tall else 430
    rows = "".join(f'<div class="row {c}"><span>{l}</span><b>{v}</b></div>' for l, v, c in t["items"])
    tl, tv = t["total"]
    css = f"""
#bg {{ position:absolute; inset:0; {img(t["img"], t.get("pos", 50), 1, "filter:brightness(.8) saturate(1.2)")} }}
#shade {{ position:absolute; inset:0; background:linear-gradient({"180deg" if tall else "90deg"}, rgba(0,0,0,.6) 0%, rgba(0,0,0,.1) 45%, rgba(0,0,0,.25) 100%); }}
#rc {{ position:absolute; width:{rw}px; {"left:180px;top:820px" if tall else "right:60px;top:60px"}; transform:rotate(3deg);
      background:#fbf8f1; color:#1a1424; padding:{40 if tall else 26}px {44 if tall else 28}px {70 if tall else 44}px;
      font-family:"JetBrains Mono",monospace; font-size:{36 if tall else 21}px; box-shadow:0 30px 60px rgba(0,0,0,.55);
      -webkit-mask: linear-gradient(#000 0 0) top/100% calc(100% - 22px) no-repeat,
                    conic-gradient(from 135deg at top, #000 90deg, #0000 0) bottom/36px 22px repeat-x; }}
#rc .shop {{ text-align:center; font-weight:700; font-size:1.15em; letter-spacing:.12em; }}
#rc .sub {{ text-align:center; font-size:.7em; color:#6b6478; margin:6px 0 18px; }}
#rc .row {{ display:flex; justify-content:space-between; gap:20px; padding:{8 if tall else 5}px 0; border-bottom:2px dashed #cfc8bb; }}
#rc .row b {{ font-weight:700; }} #rc .row.r b {{ color:#d6223f; }} #rc .row.g b {{ color:#14833b; }}
#rc .tot {{ display:flex; justify-content:space-between; margin-top:16px; font-weight:700; font-size:1.25em; }}
#head {{ position:absolute; {"left:60px;right:60px;top:250px" if tall else "left:50px;top:50px;width:700px"}; }}
#head .kick {{ font-size:{32 if tall else 22}px; }}
#head h1 {{ margin-top:12px; font-size:{108 if tall else 80}px; font-weight:900; font-style:italic; line-height:1.02; --sw:{14 if tall else 11}px; }}
#head h1 span {{ color:var(--sun); }}
"""
    body = (f'<div id="bg"></div><div id="shade"></div>'
            f'<div id="head"><div class="kick">{t.get("kicker", "")}</div><h1 class="stroke">{t["line"]}</h1></div>'
            f'<div id="rc"><div class="shop">{t.get("shop", "LATE TO VICE")}</div><div class="sub">{t.get("sub", "")}</div>{rows}'
            f'<div class="tot"><span>{tl}</span><span>{tv}</span></div></div>')
    return css, body


def main(folder):
    folder = os.path.abspath(folder)
    t = json.load(open(os.path.join(folder, "thumb.json")))
    def resolve(d, key, name):
        if isinstance(d.get(key), dict):   # {"video": path, "t": seconds, "grade": night|mid|day}
            v = d[key]; d[key] = pick_frame(folder, v["video"], v["t"], v.get("grade", "day"), out=name)
    resolve(t, "img", "src-main.png"); resolve(t, "img2", "src-2.png")
    for k in ("top", "bottom"):
        if k in t: resolve(t[k], "img", f"src-{k}.png")
    style = t.get("style", "spotlight")
    if style == "spotlight":
        subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "make_thumb.py"), folder], check=True)
        return
    W, H = (1280, 720) if t.get("size") == "long" else (1080, 1920)
    css, body = {"pop": pop, "split": split, "case": case, "receipt": receipt}[style](t, W, H, folder)
    page = (f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>{BASE % {"W": W, "H": H}}{css}</style></head>'
            f'<body>{body}{sticker(t, W, H)}</body></html>')
    path = os.path.join(folder, "thumbnail.html")
    open(path, "w").write(page)
    js = os.path.join(folder, "_shot.js")
    open(js, "w").write(JS)
    try:
        subprocess.run(["node", js, path, os.path.join(folder, "thumbnail.jpg"), str(W), str(H)], check=True)
    finally:
        os.remove(js)
    print("wrote", os.path.join(folder, "thumbnail.jpg"), style, f"{W}x{H}")


if __name__ == "__main__":
    main(sys.argv[1])
