#!/usr/bin/env python3
"""Token field: a living ground for AI explainers, made here, not borrowed.

    python3 engine/glyphfield.py <out.webm> [W H] [seconds] [chunks.txt, '|'-separated]

The ground is the story's own material: tokens for a story about reading, the
tape (tickers, dates, moves) for a story about a market.

Owner, 2026-11-30: don't copy the reference video as a style bible. The reference
put its diagrams over space because its story WAS space. For a story about how a
model reads text, the ground should be what the model sees: text, already chopped
into tokens, drifting past in depth. Three layers of token chips (far = small,
soft, slow; near = large, defocused, fast) scroll upward and loop seamlessly; a
few chips glow amber and breathe, so the frame is never still and never flat.
"""
import sys, subprocess, glob, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

out = sys.argv[1]
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1080
H = int(sys.argv[3]) if len(sys.argv) > 3 else 1920
SEC = float(sys.argv[4]) if len(sys.argv) > 4 else 10.0
FPS = 30
N = int(SEC * FPS)
FF = (sorted(glob.glob('/usr/local/lib/python3.11/dist-packages/imageio_ffmpeg/binaries/ffmpeg-linux-*')) or ['ffmpeg'])[-1]
FONT = (glob.glob('/usr/share/fonts/truetype/jetbrains-mono/*Regular*.ttf') or
        glob.glob('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'))[0]
random.seed(11)
CHUNKS = open(sys.argv[5]).read().split('|') if len(sys.argv) > 5 else ['straw', 'berry', ' the', 'ing', ' to', 'ken', ' model', ' read', 'er', ' word', 's', ' chunk',
          ' count', ' let', 'ters', ' AI', ' fast', ' bill', ' con', 'text', ' limit', ' spell', ' out',
          ' 4', ' char', 'acters', ' 100', ' 75', ' why', ' never', ' sees', ' inside', ' compute', ' is']

# ground: near-black, faint cool lift toward the centre so it is not a flat colour
yy, xx = np.mgrid[0:H, 0:W]
r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.45) / H) ** 2)
base = np.zeros((H, W, 3), np.float32)
base[:] = np.array([6, 8, 14], np.float32)
base += (np.clip(0.75 - r, 0, 1) ** 2)[:, :, None] * np.array([18, 26, 44], np.float32)


def layer(size, count, alpha, blur, hot):
    """One RGBA tile H tall; returns (rgb, a, hot_mask) as float arrays."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hm = Image.new('L', (W, H), 0)
    d, dh = ImageDraw.Draw(im), ImageDraw.Draw(hm)
    f = ImageFont.truetype(FONT, size)
    for _ in range(count):
        s = random.choice(CHUNKS)
        x, y = random.randint(-40, W - 40), random.randint(0, H)
        tw = d.textlength(s, font=f)
        is_hot = random.random() < hot
        col = (246, 200, 120) if is_hot else (170, 186, 214)
        for dy in (0, -H, H):  # draw wrapped so the tile is seamless vertically
            box = (x - size * .35, y + dy - size * .25, x + tw + size * .35, y + dy + size * 1.2)
            d.rounded_rectangle(box, radius=size * .3, outline=col + (int(255 * alpha * .9),), width=max(1, size // 22))
            d.text((x, y + dy), s, font=f, fill=col + (int(255 * alpha),))
            if is_hot:
                dh.rounded_rectangle(box, radius=size * .3, fill=255)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
        hm = hm.filter(ImageFilter.GaussianBlur(blur + 6))
    a = np.asarray(im, np.float32)
    return a[:, :, :3], a[:, :, 3:] / 255, np.asarray(hm, np.float32)[:, :, None] / 255


# (size, count, alpha, blur, hot share, loops of travel per clip)
L = [layer(22, 260, .20, 1.2, .02) + (1,), layer(38, 55, .24, 0, .04) + (2,), layer(74, 16, .26, 5, .12) + (3,)]

proc = subprocess.Popen([FF, '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                         '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                         '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '22', '-row-mt', '1', '-speed', '4',
                         '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
for fi in range(N):
    ph = fi / N
    img = base.copy()
    for rgb, a, hm, loops in L:
        sh = int(round(ph * loops * H)) % H          # whole tiles per loop: seamless
        rr, aa, hh = (np.roll(x, -sh, axis=0) for x in (rgb, a, hm))
        glow = 1 + 0.9 * hh * (0.5 + 0.5 * np.sin(2 * np.pi * ph * 3))   # hot chips breathe
        img = img * (1 - aa) + rr * aa * glow
    proc.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
proc.stdin.close(); proc.wait()
print('glyphfield', out, W, H, SEC, 's')
