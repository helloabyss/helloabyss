"""Composite a vibrant hero-poster plate (owner, Dec 2026: "make these images pop and vibrant, zoomed in, add effects").
usage: python3 tools/posterfx.py spec.json out.png
spec: {"size":[W,H], "bg": png, "bg_region":[x0,y0,x1,y1], "subject": cut-out RGBA png,
       "subject_w": fraction of W, "subject_bottom": fraction of H, "sun":[fx,fy], "floor": fraction of H where the floor starts,
       "rim": true}
Real game pixels only: the subject is a cut-out from one frame, the sky a real sunset frame from the same stream."""
import json, sys, numpy as np
from PIL import Image, ImageFilter, ImageEnhance, ImageChops, ImageDraw

sp = json.load(open(sys.argv[1])); out = sys.argv[2]
W, H = sp["size"]
def cover(im, region, w, h):
    im = im.crop(tuple(region)); k = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * k) + 1, int(im.height * k) + 1), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((l, t, l + w, t + h))

if sp.get("mode") == "frame":
    # Full-bleed real frame (no cut-out): crop to the clean region, then grade it to pop and add light effects.
    src = Image.open(sp["frame"]).convert("RGB").crop(tuple(sp["region"]))
    if src.width < W * 0.9:   # small crop: 2x super-resolution before scaling, so it stays sharp
        import cv2
        sr = cv2.dnn_superres.DnnSuperResImpl_create(); sr.readModel("/root/.thumbkit/FSRCNN_x2.pb"); sr.setModel("fsrcnn", 2)
        src = Image.fromarray(cv2.cvtColor(sr.upsample(cv2.cvtColor(np.array(src), cv2.COLOR_RGB2BGR)), cv2.COLOR_BGR2RGB))
    im = cover(src, [0, 0, src.width, src.height], W, H)
    im = ImageEnhance.Brightness(im).enhance(sp.get("bright", 1.0))
    im = ImageEnhance.Color(im).enhance(sp.get("sat", 1.55)); im = ImageEnhance.Contrast(im).enhance(sp.get("contrast", 1.22))
    im = im.filter(ImageFilter.UnsharpMask(radius=8, percent=45, threshold=2)).filter(ImageFilter.UnsharpMask(radius=1.3, percent=110, threshold=1))
    a = np.asarray(im).astype(np.float32) / 255
    yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
    lx, ly = sp.get("light", [0.75, 0.25])
    d = np.sqrt(((xx - lx) * W / H) ** 2 + (yy - ly) ** 2)
    sunc = np.array([255, 179, 71]) / 255; pink = np.array([255, 63, 191]) / 255; cyan = np.array([31, 214, 255]) / 255
    leak = np.clip(1 - d / 0.9, 0, 1) ** 2.2
    a = 1 - (1 - a) * (1 - sp.get("leak", 0.55) * leak[..., None] * sunc)                                   # warm light leak (screen)
    ang = np.arctan2(yy - ly, (xx - lx) * W / H); rays = (np.sin(ang * 26) * 0.5 + 0.5) ** 8 * np.clip(1 - d / 1.2, 0, 1)
    a = 1 - (1 - a) * (1 - sp.get("rays", 0.18) * rays[..., None] * sunc)
    a = 1 - (1 - a) * (1 - sp.get("pink", 0.30) * (np.clip(1 - xx * 2.2, 0, 1) * yy)[..., None] * pink)    # pink glow, bottom left
    a = 1 - (1 - a) * (1 - sp.get("cyan", 0.22) * (np.clip(xx * 2 - 1.1, 0, 1) * (1 - yy))[..., None] * cyan)  # cyan edge, top right
    vig = np.clip(1 - (((xx - 0.5) * 1.1) ** 2 + ((yy - 0.5) * 1.1) ** 2) * 0.85, 0.4, 1)[..., None]
    a = a * vig
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(out); print("wrote", out, (W, H)); sys.exit()

# 1) sky: real sunset frame, blurred into a dreamy backdrop, pushed warm and vivid
bg = cover(Image.open(sp["bg"]).convert("RGB"), sp.get("bg_region", [0, 0, 1920, 1080]), W, H)
bg = bg.filter(ImageFilter.GaussianBlur(sp.get("bg_blur", 9)))
bg = ImageEnhance.Color(bg).enhance(1.9); bg = ImageEnhance.Contrast(bg).enhance(1.15); bg = ImageEnhance.Brightness(bg).enhance(1.12)
a = np.asarray(bg).astype(np.float32) / 255
yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
sun = np.array([255, 179, 71]) / 255; pink = np.array([255, 63, 191]) / 255; night = np.array([21, 10, 46]) / 255
sx, sy = sp.get("sun", [0.5, 0.42])
d = np.sqrt(((xx - sx) * W / H) ** 2 + (yy - sy) ** 2)
glow = np.clip(1 - d / 0.75, 0, 1) ** 2
a = a * (1 - 0.35 * glow[..., None]) + sun * 0.55 * glow[..., None]                      # sunset glow behind the subject
a = a * (1 - 0.30 * yy[..., None]) + pink * 0.22 * (yy[..., None] ** 1.5)                 # pink haze toward the ground
# light rays from the sun
ang = np.arctan2(yy - sy, (xx - sx) * W / H); rays = (np.sin(ang * 22) * 0.5 + 0.5) ** 6 * np.clip(1 - d / 1.1, 0, 1)
a = 1 - (1 - a) * (1 - 0.22 * rays[..., None] * sun)                                         # screen
floor = sp.get("floor", 0.80)
f = np.clip((yy - floor) / (1 - floor), 0, 1)[..., None]
a = a * (1 - 0.85 * f) + night * 0.85 * f                                                  # dark glossy floor
canvas = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert("RGBA")

# 2) subject: punch it up (vibrance, contrast, clarity), scale it large and low
sub = Image.open(sp["subject"]).convert("RGBA"); bb = sub.getbbox(); sub = sub.crop(bb)
rgb, al = sub.convert("RGB"), sub.getchannel("A")
rgb = ImageEnhance.Color(rgb).enhance(sp.get("sat", 1.35)); rgb = ImageEnhance.Contrast(rgb).enhance(1.18)
rgb = rgb.filter(ImageFilter.UnsharpMask(radius=6, percent=60, threshold=2)).filter(ImageFilter.UnsharpMask(radius=1.2, percent=90, threshold=1))
sub = rgb.convert("RGBA"); sub.putalpha(al)
sw = int(W * sp.get("subject_w", 0.9)); k = sw / sub.width; sub = sub.resize((sw, int(sub.height * k)), Image.LANCZOS)
x = (W - sw) // 2 + int(sp.get("subject_dx", 0) * W); y = int(H * sp.get("subject_bottom", 0.88)) - sub.height
al = sub.getchannel("A")
# rim light: pink from the left, cyan from the right, glowing out behind the subject
if sp.get("rim", True):
    P = 80   # pad so the glow fades out instead of stopping at the cut-out's box
    pad = Image.new("L", (sub.width + 2 * P, sub.height + 2 * P), 0); pad.paste(al, (P, P))
    halo = pad.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(30))
    hx = np.linspace(0, 1, pad.width)[None, :]
    col = np.zeros((pad.height, pad.width, 4), np.float32)
    col[..., :3] = (np.array([255, 63, 191]) * (1 - hx)[..., None] + np.array([31, 214, 255]) * hx[..., None])
    col[..., 3] = np.asarray(halo, np.float32) * 0.95
    canvas.alpha_composite(Image.fromarray(col.astype(np.uint8), "RGBA"), (x - P, y - P))
# contact shadow
sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).ellipse((x + sw * 0.06, y + sub.height - 22, x + sw * 0.94, y + sub.height + 26), fill=200)
sh = sh.filter(ImageFilter.GaussianBlur(18)); blk = Image.new("RGBA", (W, H), (8, 4, 20, 255)); blk.putalpha(sh); canvas.alpha_composite(blk)
# glossy floor reflection
ref = sub.transpose(Image.FLIP_TOP_BOTTOM); fade = np.linspace(0.42, 0, ref.height) ** 1.4
ra = (np.asarray(ref.getchannel("A"), np.float32) * fade[:, None]).astype(np.uint8); ref.putalpha(Image.fromarray(ra))
canvas.alpha_composite(ref.filter(ImageFilter.GaussianBlur(2)), (x, y + sub.height - 6))
canvas.alpha_composite(sub, (x, y))
# 3) finish: subtle edge highlight, vignette, final pop
out_im = canvas.convert("RGB")
v = np.asarray(out_im, np.float32) / 255
vig = np.clip(1 - (((xx - 0.5) * 1.15) ** 2 + ((yy - 0.48) * 1.0) ** 2) * 0.9, 0.35, 1)[..., None]
v = v * vig
out_im = Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8))
out_im = ImageEnhance.Color(out_im).enhance(1.12)
out_im.save(out)
print("wrote", out, out_im.size)
