#!/usr/bin/env python3
"""Thumbnail engine: an A/B pair per video, built to rules and checked.

    python3 engine/thumbs.py <video-dir>      # reads <dir>/thumbs.json

Owner, 2026-11-29: "Get better at Thumbnails" / "a thumbnail that opens the door".
The rules, so a thumbnail earns the click rather than decorating the upload:

  1. ONE idea. At most 4 words of headline plus one number. The feed shows a
     Short's thumbnail around 160-180 px wide; anything smaller than ~26 px at
     that size is noise, so the lead number is set >= 200 px at 1080 wide.
  2. OPEN A LOOP, DON'T CLOSE IT. Show the tension (two values that should not
     sit together; a struck number beside its replacement) and leave the
     answer to the video. Never a claim the video does not pay off.
  3. THE PICTURE IS THE SUBJECT, darkened only where type sits (gradient), so
     the frame reads as a photo, not as type on a flat ground (rejected look).
  4. Colour has a job: white is the setup, amber is the answer, red marks what
     is wrong or struck. Nothing else.
  5. TMI carries Zul, rim-lit, reacting (shock / skeptical). PX carries no host.
  6. Type stays out of the bottom 22% (the Shorts UI) and 72 px from the sides.

thumbs.json:
  {"variants": [{"name": "thumb-A", "bg": "plates/MAN.webm", "bg_t": 2.0,
     "lines": [{"t": "AVERAGE", "size": 64, "color": "white"},
               {"t": "$1.24M", "size": 240, "color": "white", "strike": true},
               {"t": "$215,900", "size": 230, "color": "amber"}],
     "top": 300, "zul": "nb-bust-shock"}]}
Each variant is written to <dir>/<name>.png at 1080x1920, plus a 160 px proof.
"""
import json, os, subprocess, sys, glob, base64, tempfile
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = (sorted(glob.glob('/usr/local/lib/python3.11/dist-packages/imageio_ffmpeg/binaries/ffmpeg-linux-*')) or ['ffmpeg'])[-1]
COL = {'white': '#f4ede2', 'amber': '#e8a33a', 'red': '#d8463b', 'muted': '#c9b8aa',
       'gold': '#f6d58a', 'mred': '#e2483c', 'cyan': '#46d4ff'}
FONTS = os.path.join(ROOT, 'engine/fonts')


def data_uri(path):
    ext = os.path.splitext(path)[1].lstrip('.').replace('jpg', 'jpeg')
    return 'data:image/%s;base64,%s' % (ext, base64.b64encode(open(path, 'rb').read()).decode())


def frame(src, t, out):
    subprocess.run([FF, '-nostdin', '-v', 'error', '-y', '-ss', str(t), '-i', src,
                    '-frames:v', '1', '-vf', 'scale=1080:1920', out], check=True)


def zul_png(pose, out):
    sys.path.insert(0, os.path.join(ROOT, 'engine'))
    from thumb import tint_face, rim
    z = Image.open(os.path.join(ROOT, 'engine/zulsheet/poses/%s.png' % pose)).convert('RGBA')
    rim(tint_face(z)).save(out)


def html(v, bg, zul):
    lines = []
    for ln in v['lines']:
        c = COL.get(ln.get('color', 'white'), ln.get('color'))
        strike = ('<span style="position:absolute;left:-2%;right:-2%;top:52%;height:{h}px;'
                  'background:{r};transform:rotate(-6deg)"></span>').format(
                      h=max(10, ln['size'] // 12), r=COL['red']) if ln.get('strike') else ''
        lines.append('<div class="ln" style="position:relative;display:inline-block;font-size:%dpx;color:%s;'
                     'letter-spacing:%s;line-height:1.0;margin:0 0 %dpx">%s%s</div><br>' % (
                         ln['size'], c, '-0.03em' if ln['size'] > 120 else ('0' if ln['size'] >= 90 else '0.12em'),
                         ln.get('gap', 18), ln['t'], strike))
    z = ('<img src="%s" style="position:absolute;right:%dpx;bottom:%dpx;height:%dpx">' % (
        zul, v.get('zul_right', 40), v.get('zul_bottom', 430), v.get('zul_h', 560))) if zul else ''
    mission = v.get('style') == 'mission'
    face = ("@font-face{font-family:'BC';font-weight:800;src:url('file://%s/barlow-condensed-latin-800-normal.woff2')}" % FONTS) if mission else ''
    fam = "'BC','Barlow Condensed',sans-serif" if mission else "'Helvetica Neue',Arial,sans-serif"
    glow = '0 0 22px rgba(246,213,138,.6),0 0 60px rgba(246,190,90,.4)' if mission else '0 6px 30px rgba(0,0,0,.55)'
    return """<html><head><meta charset="utf-8"><style>""" + face + """
body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#140e12;
     font-family:%s;font-weight:800}
.bg{position:absolute;inset:0;background:url(%s) center/cover;filter:brightness(%s) saturate(.85)}
.sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,14,18,.15) 0%%,
     rgba(20,14,18,.55) 35%%,rgba(20,14,18,.80) 75%%,rgba(20,14,18,.9) 100%%)}
.tx{position:absolute;left:72px;right:72px;top:%dpx;text-shadow:%s}
</style></head><body><div class=bg></div><div class=sh></div><div class=tx>%s</div>%s</body></html>""" % (
        fam, bg, v.get('bright', 0.62), v.get('top', 300), glow, ''.join(lines), z)


def check(v, png):
    """Rule 1 and 6, measured. Returns a list of problems (empty = pass)."""
    bad = []
    words = sum(len(l['t'].split()) for l in v['lines'] if not any(ch.isdigit() for ch in l['t']))
    if words > 4: bad.append('%d headline words (max 4)' % words)
    # Width, measured in the browser (px-tokens thumb-B ran 'STRAW|BERRY' off the
    # right edge; a character-count estimate was too crude in both directions).
    mj = png + '.json'
    if os.path.exists(mj):
        for t, w in json.load(open(mj)):
            if w > 1080 - 144:
                bad.append('"%s" renders %dpx wide, over the 936px text column' % (t, w))
        os.remove(mj)
    big = max(l['size'] for l in v['lines'])
    if big < 200: bad.append('lead size %dpx < 200' % big)
    if big * 160 / 1080 < 26: bad.append('lead unreadable at 160px')
    est_bottom = v.get('top', 300) + sum(l['size'] + l.get('gap', 18) for l in v['lines'])
    if est_bottom > 1920 * 0.78: bad.append('type reaches y~%d, into the Shorts UI zone' % est_bottom)
    im = Image.open(png)
    if im.size != (1080, 1920): bad.append('size %s' % (im.size,))
    return bad


SHOT_JS = """
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [h,o] of JSON.parse(process.argv[2])){await p.goto('file://'+h);await p.waitForTimeout(250);await p.screenshot({path:o});const w=await p.evaluate(()=>[...document.querySelectorAll('.ln')].map(e=>[e.textContent,Math.round(e.getBoundingClientRect().width)]));require('fs').writeFileSync(o+'.json',JSON.stringify(w));}
await b.close();})();"""


def main(d):
    cfg = json.load(open(os.path.join(d, 'thumbs.json')))
    tmp = tempfile.mkdtemp()
    jobs = []
    for v in cfg['variants']:
        f = os.path.join(tmp, v['name'] + '-bg.png'); frame(os.path.join(d, v['bg']), v.get('bg_t', 1.0), f)
        z = None
        if v.get('zul'):
            zp = os.path.join(tmp, v['name'] + '-zul.png'); zul_png(v['zul'], zp); z = data_uri(zp)
        h = os.path.join(tmp, v['name'] + '.html'); open(h, 'w').write(html(v, data_uri(f), z))
        jobs.append([h, os.path.abspath(os.path.join(d, v['name'] + '.png'))])
    js = os.path.join(tmp, 'shot.js'); open(js, 'w').write(SHOT_JS)
    subprocess.run(['node', js, json.dumps(jobs)], check=True, cwd=ROOT)
    proofs = []
    for v, (_, out) in zip(cfg['variants'], jobs):
        pr = os.path.join(tmp, v['name'] + '-160.png')
        Image.open(out).resize((160, 284), Image.LANCZOS).save(pr); proofs.append(pr)
        bad = check(v, out)
        print(('PASS ' if not bad else 'FAIL ') + v['name'] + ('' if not bad else '  ' + '; '.join(bad)))
    ims = [Image.open(x) for x in proofs]   # feed-size proof for a human look
    sheet = Image.new('RGB', (170 * len(ims), 284), (20, 14, 18))
    for i, im in enumerate(ims): sheet.paste(im, (i * 170, 0))
    sheet.save(os.path.join(tmp, 'proof-160.png'))
    print('feed-size proof:', os.path.join(tmp, 'proof-160.png'))


if __name__ == '__main__':
    main(sys.argv[1])
