#!/usr/bin/env python3
"""TMI-F thumbnail, rebuilt from the owner-supplied draft (IMG_4693). Two variants, 1280x720.

Review of the draft (2026-12-12): strong idea ($5,000 / 19 YEARS), but a realistic person (the channel is
faceless; Zul hosts TMI), the lamp crowding the number, an off-palette teal window, and the painful number
not in red. The draft also had its lettering baked in, so the base is a person-free scene generated to the
same brief (ElevenLabs gpt-image-2.5, flow cYQ5EZs1U36dQEIZpADg, bg/g1.png).
  A: Zul in the empty chair, shocked, behind the statement.
  B: the empty room: the statement, the card, the calculator. No figure at all.
Usage: python3 reference/thumbs-tmi-f/make.py
"""
import os, sys, json, subprocess, tempfile, base64
import numpy as np
from PIL import Image, ImageEnhance
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'engine'))
from thumb import tint_face, rim
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1280, 720
SHIFT = 110                                   # push the scene right so the type has a clear column

def grade(im):
    hsv = np.asarray(im.convert('HSV')).astype(np.float32)
    h = hsv[:, :, 0] * 360 / 255
    cool = (h > 150) & (h < 250)
    hsv[:, :, 1] = np.where(cool, hsv[:, :, 1] * 0.25, hsv[:, :, 1] * 0.95)
    return ImageEnhance.Contrast(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')).enhance(1.05)

src = grade(Image.open(os.path.join(HERE, 'bg/g1.png')).convert('RGB').resize((W, H)))
base = Image.new('RGB', (W, H), (6, 6, 6))
base.paste(src.crop((0, 0, W - SHIFT, H)), (SHIFT, 0))
arr = np.asarray(base).astype(np.float32)
fade = np.clip((np.arange(W) - SHIFT) / 220, 0, 1)[None, :, None]
arr = arr * fade + 6 * (1 - fade)
base = Image.fromarray(arr.clip(0, 255).astype(np.uint8))

# A: Zul sits in the empty chair; the table edge hides his lower body
A = base.copy()
z = Image.open(os.path.join(ROOT, 'engine/zulsheet/poses/nb-bust-shock.png')).convert('RGBA')
z = rim(tint_face(z), colour=(255, 226, 170), px=9, passes=2)
zh = 440
z = z.resize((int(z.width * zh / z.height), zh), Image.LANCZOS)
TABLE_Y = 405                                 # back edge of the table top behind the statement (g1, after resize)
cx = 1010
zc = z.crop((0, 0, z.width, zh - 40))         # trim his bottom so he sits behind the table
A.paste(zc, (cx - z.width // 2, TABLE_Y - zc.height), zc)
A.paste(base.crop((0, TABLE_Y, W, H)), (0, TABLE_Y))   # table in front of him

B = base.copy()

tmp = tempfile.mkdtemp()
def uri(im, n):
    p = os.path.join(tmp, n + '.png'); im.save(p)
    return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
FONT = os.path.join(ROOT, 'engine/fonts/barlow-condensed-latin-800-normal.woff2')
LINES = [('PAYING THE MINIMUM', 50, '#f4ede2', 6), ('$5,000', 200, '#ffffff', -6), ('19 YEARS', 158, '#e2483c', 0)]
def page(bg):
    css = ("@font-face{font-family:BC;font-weight:800;src:url('file://%s')}"
           "body{margin:0;width:1280px;height:720px;overflow:hidden;background:url(%s) center/cover}"
           ".t{position:absolute;left:56px;top:128px;font-family:BC,sans-serif;font-weight:800;line-height:.9;"
           "text-shadow:0 4px 0 #000,0 0 26px rgba(0,0,0,.9)}"
           ".ln{display:inline-block;letter-spacing:-.01em;-webkit-text-stroke:2px #050505;paint-order:stroke fill}") % (FONT, bg)
    body = ''.join('<span class="ln" style="font-size:%dpx;color:%s;margin-bottom:%dpx">%s</span><br>' % (s, c, g, t) for t, s, c, g in LINES)
    return '<html><head><meta charset="utf-8"><style>%s</style></head><body><div class="t">%s</div></body></html>' % (css, body)
jobs = []
for name, im in (('thumb-A-zul', A), ('thumb-B-empty-room', B)):
    h = os.path.join(tmp, name + '.html'); open(h, 'w').write(page(uri(im, name)))
    jobs.append([h, os.path.join(HERE, name + '.png')])
js = os.path.join(tmp, 's.js')
open(js, 'w').write("""const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1280,height:720}});
for(const [h,o] of JSON.parse(process.argv[2])){await p.goto('file://'+h);await p.waitForTimeout(300);await p.screenshot({path:o});
const w=await p.evaluate(()=>[...document.querySelectorAll('.ln')].map(e=>{const r=e.getBoundingClientRect();return [e.textContent,Math.round(r.right),Math.round(r.top),Math.round(r.bottom)]}));
console.log(o.split('/').pop(), JSON.stringify(w));}
await b.close();})();""")
subprocess.run(['node', js, json.dumps(jobs)], check=True, cwd=ROOT)
# lamp clearance check: the lamp head in g1 sits at x>=~470 before the shift
print('lamp now starts near x =', 470 + SHIFT)
