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
hero    - composer for the strongest covers: a darkened/blurred backdrop, 1-2 cut-out subjects (cars, people, objects)
          with a white sticker outline, a giant 1-3 word headline and big price tags.
          "bg": still, "bgblur": px (default 10), "subjects": [{"img", "x", "y", "w" (px), "rot", "kind": "object"|"person",
          "crop": [x0,y0,x1,y1] fractions of the still, "label"}], "head": headline html (use <span> for the accent colour),
          "headpos": [x, y], "headsize": px, "tags": [{"text", "x", "y", "rot", "color": sun|red|cyan|pink|white, "strike": bool, "size"}],
          "arrow": [x, y, rot] draws a fat arrow between two subjects.
"variants": [ {overrides}, ... ] in any style writes thumbnail-b.jpg, thumbnail-c.jpg ... for YouTube's Test & Compare.
"""
import html as H, json, os, subprocess, sys

# Pricedown Black (Typodermic, Ray Larabie): the GTA-style title font. Kept outside the public repo at
# /root/.thumbkit/fonts/PricedownBl-Regular.ttf (its licence covers use in our images, not sharing the file).
FONTS = '<style>@font-face{font-family:Pricedown;src:url("file:///root/.thumbkit/fonts/PricedownBl-Regular.ttf")}</style><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,800;0,900;1,900&family=Archivo+Black&family=Oswald:wght@700&family=JetBrains+Mono:wght@500;700&family=Special+Elite&display=swap">'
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


GRADES = {"golden": "eq=gamma=1.28:brightness=0.02:contrast=1.1:saturation=1.32,colorbalance=rs=.07:gs=.02:bs=-.07:rm=.05:gm=.0:bm=-.05:rh=.04:bh=-.03",
          "neon": "eq=gamma=1.3:brightness=0.03:contrast=1.08:saturation=1.3,colorbalance=rs=.05:bs=.05:rm=.04:bm=.04",
          "night": "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22",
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


def cut_object(folder, src, crop, name, outline=6):
    """Cut a non-person subject (car, gun, bag) out of a still with the general model; white sticker outline."""
    import numpy as np
    from PIL import Image
    from rembg import new_session, remove
    from scipy import ndimage
    dst = os.path.join(folder, name)
    if os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(os.path.join(folder, src)):
        return name
    im = Image.open(os.path.join(folder, src)).convert("RGB")
    if crop:
        w, h = im.size; im = im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    a = np.array(remove(im, session=new_session("isnet-general-use")))
    m = a[:, :, 3] > 128
    lab, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        m = np.isin(lab, [i + 1 for i, z in enumerate(sizes) if z >= max(sizes) * 0.2])
    m = ndimage.binary_fill_holes(ndimage.binary_opening(m, iterations=2))
    m = ndimage.gaussian_filter(m.astype(float), 1.4) > .5
    soft = ndimage.gaussian_filter(m.astype(float), .8)
    yy, xx = np.ogrid[-outline:outline + 1, -outline:outline + 1]
    ring = ndimage.gaussian_filter(ndimage.binary_dilation(m, structure=(xx * xx + yy * yy) <= outline * outline).astype(float), .9)
    rgb = np.array(im).astype(float)
    out = rgb * soft[..., None] + 255 * (1 - soft[..., None])
    alpha = np.maximum(ring, soft)
    ys, xs = np.where(alpha > .05)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    Image.fromarray(np.dstack([out, alpha * 255]).clip(0, 255).astype("uint8")).crop(box).save(dst)
    return name


TAGC = {"sun": ("var(--sun)", "var(--night)"), "red": ("var(--red)", "#fff"), "cyan": ("var(--cyan)", "var(--night)"),
        "pink": ("var(--pink)", "#fff"), "white": ("#fff", "var(--night)")}


def hero(t, W, H, folder):
    tall = H > W
    bg = prep(folder, t["bg"], W, H, t.get("pos", 50), t.get("zoom", 1.0))
    subs = ""
    for i, sb in enumerate(t.get("subjects", [])):
        if sb.get("kind") == "photo":   # a real frame as a framed card: crop, white border, no cut-out
            from PIL import Image
            im = Image.open(os.path.join(folder, sb["img"])).convert("RGB"); w0, h0 = im.size; cr = sb.get("crop") or [0, 0, 1, 1]
            c = os.path.splitext(sb["img"])[0] + "-" + "_".join(map(str, cr)) + "-photo.png"
            im.crop((int(cr[0] * w0), int(cr[1] * h0), int(cr[2] * w0), int(cr[3] * h0))).save(os.path.join(folder, c))
            c = c + '" style="width:100%;border:8px solid #fff;border-radius:14px;display:block'
        elif sb.get("kind") == "person":
            base = prep(folder, sb["img"], W, H, sb.get("pos", 50), sb.get("zoom", 1.0), name=f"{os.path.splitext(sb['img'])[0]}-sub-{W}x{H}.png")
            c = os.path.splitext(base)[0] + "-cut.png"; cutout(os.path.join(folder, base), os.path.join(folder, c), sb.get("outline", 10), (0, W))
        else:
            cn = os.path.splitext(sb["img"])[0] + "-" + "_".join(str(v) for v in (sb.get("crop") or [])) + "-cut.png"
            c = cut_object(folder, sb["img"], sb.get("crop"), cn, sb.get("outline", 6))
        lab = (f'<div class="slab" style="left:{sb.get("lx", 0)}px;top:{sb.get("ly", -10)}px">{sb["label"]}</div>' if sb.get("label") else "")
        subs += (f'<div class="sub" style="left:{sb["x"]}px;top:{sb["y"]}px;width:{sb["w"]}px;transform:rotate({sb.get("rot", 0)}deg)">'
                 + (f'<img src="{c}">' if "border:" in c else f'<img src="{c}" style="width:100%">') + f'{lab}</div>')
    tags = ""
    for g in t.get("tags", []):
        bgc, fg = TAGC.get(g.get("color", "sun"))
        strike = '<i class="strike"></i>' if g.get("strike") else ""
        tags += (f'<div class="tag" style="left:{g["x"]}px;top:{g["y"]}px;transform:rotate({g.get("rot", -6)}deg);'
                 f'background:{bgc};color:{fg};font-size:{g.get("size", 64 if not tall else 96)}px">{g["text"]}{strike}</div>')
    arrow = ""
    if t.get("arrow"):
        ax, ay, ar = t["arrow"]
        arrow = (f'<svg class="arrow" style="left:{ax}px;top:{ay}px;transform:rotate({ar}deg)" width="200" height="120" viewBox="0 0 200 120">'
                 '<path d="M10 40 H120 V10 L190 60 L120 110 V80 H10 Z" fill="#ffb347" stroke="#150a2e" stroke-width="10" stroke-linejoin="round"/></svg>')
    hx, hy = t.get("headpos", [50, 40] if not tall else [60, 230])
    hs = t.get("headsize", 150 if not tall else 190)
    css = f"""
#bg {{ position:absolute; inset:-30px; {img(bg)} filter:blur({t.get("bgblur", 10)}px) brightness(.5) saturate(1.25); }}
#glow {{ position:absolute; inset:0; background:radial-gradient(60% 70% at {t.get("glow", [65, 60])[0]}% {t.get("glow", [65, 60])[1]}%, rgba(255,63,191,.42) 0%, rgba(31,214,255,.12) 45%, rgba(0,0,0,0) 70%),
        linear-gradient(180deg, rgba(0,0,0,.35), rgba(0,0,0,0) 40%, rgba(0,0,0,.55)); }}
.sub {{ position:absolute; filter:drop-shadow(0 22px 34px rgba(0,0,0,.75)); }}
.slab {{ position:absolute; font-family:"JetBrains Mono",monospace; font-weight:700; font-size:{30 if not tall else 44}px; letter-spacing:.12em;
        background:var(--night); color:#fff; padding:6px 16px; border-radius:10px; border:4px solid #fff; }}
#head {{ position:absolute; left:{hx}px; top:{hy}px; font-weight:900; font-style:italic; font-size:{hs}px; line-height:.86;
        letter-spacing:-.03em; --sw:{max(12, hs // 9)}px; text-shadow:0 16px 40px rgba(0,0,0,.55); }}
#head span {{ color:var(--sun); }}
#head .kick {{ font-size:{24 if not tall else 34}px; font-style:normal; letter-spacing:.14em; -webkit-text-stroke:0; display:inline-block;
        background:rgba(11,7,22,.85); padding:8px 16px; border-radius:10px; margin-bottom:14px; text-shadow:none; }}
.tag {{ position:absolute; font-family:Poppins,sans-serif; font-weight:900; padding:4px 26px 8px; border:7px solid var(--night);
       border-radius:18px; box-shadow:0 14px 30px rgba(0,0,0,.55); line-height:1.05; white-space:nowrap; }}
.tag .strike {{ position:absolute; left:-4%; right:-4%; top:46%; height:.13em; background:var(--night); transform:rotate(-8deg); border-radius:6px; }}
.arrow {{ position:absolute; filter:drop-shadow(0 10px 20px rgba(0,0,0,.6)); }}
"""
    kick = f'<div class="kick">{t["kicker"]}</div><br>' if t.get("kicker") else ""
    body = (f'<div id="bg"></div><div id="glow"></div>{subs}{arrow}'
            f'<div id="head" class="stroke">{kick}{t.get("head", "")}</div>{tags}')
    return css, body


def main(folder):
    folder = os.path.abspath(folder)
    t = json.load(open(os.path.join(folder, "thumb.json")))
    variants = t.pop("variants", [])
    for i, v in enumerate([{}] + variants):
        render(folder, dict(t, **v), "thumbnail.jpg" if i == 0 else f"thumbnail-{'abcdefgh'[i]}.jpg", i)



def sr2x(path):
    """Upscale a stream frame 2x in place (OpenCV dnn_superres, FSRCNN) plus a light unsharp, once per file."""
    import cv2
    im = cv2.imread(path)
    if im is None or im.shape[1] > 2000: return
    sr = cv2.dnn_superres.DnnSuperResImpl_create(); sr.readModel(os.path.expanduser("~/.thumbkit/FSRCNN_x2.pb")); sr.setModel("fsrcnn", 2)
    up = sr.upsample(im); blur = cv2.GaussianBlur(up, (0, 0), 1.2)
    cv2.imwrite(path, cv2.addWeighted(up, 1.35, blur, -0.35, 0))


def region_img(src, region, bw, bh, extra=""):
    """<img> that shows region [x0,y0,x1,y1] (source px, 1920x1080) covering a bw x bh box, centred."""
    x0, y0, x1, y1 = region
    k = max(bw / (x1 - x0), bh / (y1 - y0))
    left = -x0 * k + (bw - (x1 - x0) * k) / 2; top = -y0 * k + (bh - (y1 - y0) * k) / 2
    return (f'<img src="{src}" style="position:absolute;left:{int(left)}px;top:{int(top)}px;width:{int(1920 * k)}px;'
            f'height:{int(1080 * k)}px;{extra}">')


def poster(t, W, H, folder):
    """Hero-poster cover (owner, Dec 2026): one real frame, golden-hour/Vice grade, no words except an optional
    thin guide label, and the fixed LATE TO VICE wordmark. mode "full": the frame crop fills the canvas.
    mode "plate": a sky plate fills the top and the subject frame sits below it, feathered in (no card, no border)."""
    tall = H > W
    def crop_style(c):
        if not c: return "width:100%;height:100%;object-fit:cover;"
        return f"object-fit:cover;object-position:{c[0]}% {c[1]}%;width:100%;height:100%;"
    mode = t.get("mode", "full")
    css = f"""
#bg {{ position:absolute; inset:0; overflow:hidden; }}
#bg img {{ position:absolute; }}
#tint {{ position:absolute; inset:0; background:linear-gradient(180deg, rgba(21,10,46,.55) 0%, rgba(255,179,71,.10) 28%, rgba(0,0,0,0) 50%,
         rgba(255,63,191,.10) 78%, rgba(21,10,46,.75) 100%); }}
#glow {{ position:absolute; inset:0; background:radial-gradient(ellipse at 50% {t.get('sun_y', 22)}%, rgba(255,179,71,.35), rgba(255,179,71,0) 45%);
         mix-blend-mode:screen; }}
#label {{ position:absolute; left:0; right:0; top:{300 if tall else 70}px; text-align:center; font-weight:300; text-transform:uppercase;
          font-size:{t.get('label_size', 50) if tall else 34}px; letter-spacing:.42em; padding-left:.42em; color:#fff;
          text-shadow:0 2px 18px rgba(21,10,46,.8); }}
#label i {{ display:block; margin:22px auto 0; width:90px; height:3px; background:var(--sun); }}
/* Title style #3 (owner picked it, Dec 2026): Archivo Black, solid pink, hard sky-blue drop, dark halo; subtitle Oswald in
   sky blue. Sits at the bottom, on the side away from the hero ("title_side": "left" | "right"), above the wordmark. */
#title {{ position:absolute; {t.get('title_side','left')}:{60 if tall else 44}px; bottom:{t.get('title_bottom', 400 if tall else 110)}px;
          text-align:{t.get('title_side','left')}; max-width:{W - (120 if tall else 88)}px; font-family:{"Pricedown" if t.get('title_font','pricedown')=='pricedown' else "'Archivo Black'"}; text-transform:uppercase;
          font-size:{int(t.get('title_size', 110 if tall else 84) * (1.45 if t.get('title_font','pricedown')=='pricedown' else 1))}px; line-height:{'.86' if t.get('title_font','pricedown')=='pricedown' else '.98'}; -webkit-text-stroke:{(4 if tall else 3) if t.get('title_font','pricedown')=='pricedown' else 0}px #150a2e; paint-order:stroke fill; color:{'#1fd6ff' if t.get('title_flip') else '#ff3fbf'};
          text-shadow:{6 if tall else 5}px {6 if tall else 5}px 0 {'#ff3fbf' if t.get('title_flip') else '#1fd6ff'}, 0 0 24px rgba(21,10,46,.85); }}
#title {{ {('color:'+t['title_fill']+';') if t.get('title_fill') else ''} -webkit-text-stroke:{t.get('title_stroke', ('8px' if tall else '7px')+' #0b0614' if t.get('title_font','pricedown')=='pricedown' else '0px #0b0614')}; text-shadow:{t.get('title_shadow', ('7px 7px 0 '+('#ff3fbf' if t.get('title_flip') else '#0b0614')+', 0 0 30px rgba(21,10,46,.9)') if t.get('title_font','pricedown')=='pricedown' else (('6px 6px 0 '+('#ff3fbf' if t.get('title_flip') else '#1fd6ff')+', 0 0 24px rgba(21,10,46,.85)')))}; }}
#title .ln {{ display:block; {('transform:scaleX('+str(t.get('title_wide',1))+'); transform-origin:'+t.get('title_side','left')+';') if t.get('title_wide') else ''} {('text-transform:'+t['title_case']+';') if t.get('title_case') else ''} }}
#title .sub {{ display:block; margin-top:{16 if tall else 12}px; font-family:'Oswald'; font-weight:700; letter-spacing:.1em;
          font-size:{t.get('sub_size', 40 if tall else 28)}px; color:{'#ff3fbf' if t.get('title_flip') else '#1fd6ff'}; text-shadow:0 0 6px #150a2e,0 0 14px #150a2e,0 3px 0 #150a2e; }}
#wm {{ position:absolute; left:{78 if tall else 44}px; top:{1586 if tall else 640}px; font-weight:900; font-style:italic;
       font-size:{38 if tall else 26}px; letter-spacing:.02em; color:#fff; text-shadow:0 2px 12px rgba(0,0,0,.6); }}
#wm i {{ display:block; height:{6 if tall else 4}px; width:62%; margin-top:6px; background:var(--pink); border-radius:3px; }}
#gta6 {{ position:absolute; {t.get('logo_side','right')}:{70 if tall else 36}px; top:{250 if tall else 30}px; width:{t.get('logo_w', 190 if tall else 150)}px;
       filter:drop-shadow(0 4px 10px rgba(0,0,0,.55)) drop-shadow(0 0 14px rgba(21,10,46,.6)); }}
"""
    if mode == "plate":
        py, ph = t.get("plate_y", 0.42), t.get("plate_h", 0.5)
        sc = t.get("sky_crop", [50, 0])
        # region = [x0, y0, x1, y1] in source pixels (1920x1080): the clean part of the frame, menus/HUD left outside.
        x0, y0, x1, y1 = t.get("region", [0, 0, 1920, 1080])
        pw = W; k = pw / (x1 - x0); ph = int((y1 - y0) * k); top = int(H * py)
        skh = top + ph // 2
        body = (f'<div id="bg"><div style="position:absolute;left:0;top:0;width:{W}px;height:{skh}px;overflow:hidden">'
                + region_img(t["sky"], t.get("sky_region", [0, 0, 1920, 1080]), W, skh, f'filter:blur({t.get("sky_blur", 0)}px)') + '</div>'
                f'<div style="position:absolute;left:0;right:0;top:{top + ph // 2}px;bottom:0;background:#150a2e"></div>'
                f'<div style="position:absolute;left:0;top:{top}px;width:{pw}px;height:{ph}px;overflow:hidden;'
                f'-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 22%,#000 78%,transparent 100%)">'
                f'<img src="{t["img"]}" style="position:absolute;left:{-int(x0 * k)}px;top:{-int(y0 * k)}px;width:{int(1920 * k)}px;height:{int(1080 * k)}px"></div>'
                f'<div style="position:absolute;left:0;right:0;top:{top + ph - 40}px;height:{H}px;background:linear-gradient(180deg,rgba(21,10,46,0),#150a2e 30%)"></div></div>')
    else:
        body = ('<div id="bg">' + (region_img(t["img"], t["region"], W, H) if t.get("region")
                else f'<img src="{t["img"]}" style="inset:0;{crop_style(t.get("crop"))}">') + '</div>')
    if not t.get("plain"):   # plain: the plate is already graded (tools/posterfx.py), no extra haze
        body += '<div id="tint"></div><div id="glow"></div>'
    if t.get("title"):
        h = "".join(f'<span class="ln">{x}</span>' for x in t["title"].split("|"))
        if t.get("subtitle"): h += f'<span class="sub">{t["subtitle"]}</span>' 
        body += f'<div id="title">{h}</div>'
    elif t.get("label"):
        body += f'<div id="label">{t["label"]}<i></i></div>'
    body += '<div id="wm">LATE TO VICE<i></i></div>'
    # GTA VI logo on every cover (owner, Dec 2026: "add the png to all thumbnails, make sure it's neat").
    # Vector redraw lives outside the public repo, like the Pricedown font. "logo": false turns it off.
    if t.get("logo", True) and os.path.exists("/root/.thumbkit/gta6-logo.png"):
        body += '<img id="gta6" src="file:///root/.thumbkit/gta6-logo.png" alt="">'
    return css, body


def render(folder, t, outname, vi):
    t = json.loads(json.dumps(t))
    def resolve(d, key, name):
        if isinstance(d.get(key), dict):   # {"video": path, "t": seconds, "grade": night|mid|day}
            v = d[key]; d[key] = pick_frame(folder, v["video"], v["t"], v.get("grade", "day"), span=v.get("span", 0.6), out=name)
    resolve(t, "img", "src-main.png"); resolve(t, "img2", "src-2.png"); resolve(t, "sky", "src-sky.png"); resolve(t, "bg", f"src-bg{vi}.png")
    for j, sb in enumerate(t.get("subjects", [])):
        key = json.dumps(sb.get("img"), sort_keys=True)
        resolve(sb, "img", "src-sub-" + __import__("hashlib").md5(key.encode()).hexdigest()[:8] + ".png")
    for k in ("top", "bottom"):
        if k in t: resolve(t[k], "img", f"src-{k}.png")
    style = t.get("style", "spotlight")
    if style == "poster":   # posters blow a small part of the frame up: 2x super-resolution first (layout keeps 1920x1080 coords)
        for key in ("img", "sky"):
            if t.get(key): sr2x(os.path.join(folder, t[key]))
    if style == "spotlight":
        subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "make_thumb.py"), folder], check=True)
        return
    W, H = (1280, 720) if t.get("size") == "long" else (1080, 1920)
    css, body = {"pop": pop, "split": split, "case": case, "receipt": receipt, "hero": hero, "poster": poster}[style](t, W, H, folder)
    page = (f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>{BASE % {"W": W, "H": H}}{css}</style></head>'
            f'<body>{body}{"" if style == "poster" else sticker(t, W, H)}</body></html>')
    path = os.path.join(folder, outname.replace(".jpg", ".html"))
    open(path, "w").write(page)
    js = os.path.join(folder, "_shot.js")
    open(js, "w").write(JS)
    try:
        subprocess.run(["node", js, path, os.path.join(folder, outname), str(W), str(H)], check=True)
    finally:
        os.remove(js)
    print("wrote", os.path.join(folder, outname), style, f"{W}x{H}")


if __name__ == "__main__":
    main(sys.argv[1])
