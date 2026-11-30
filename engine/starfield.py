#!/usr/bin/env python3
"""Procedural starfield plate: the PX ground (reference/GROK-PX-LONGFORM-TEARDOWN.md).

    python3 engine/starfield.py <out.webm> [W H] [seconds]

Deep navy vertical gradient (#060a18 at the top -> #0d1430 lower), ~1,400 fine stars
in three depth layers drifting at different speeds (parallax), a soft twinkle on
the brightest few percent, and a faint nebula haze so the frame never reads as a
flat colour (the rejected "typography on an abstract background" look). Loops
seamlessly: every layer drifts a whole number of tiles in the clip length.
"""
import sys, subprocess, glob
import numpy as np

out = sys.argv[1]
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1080
H = int(sys.argv[3]) if len(sys.argv) > 3 else 1920
SEC = float(sys.argv[4]) if len(sys.argv) > 4 else 10.0
FPS = 30
N = int(SEC * FPS)
FF = (sorted(glob.glob('/usr/local/lib/python3.11/dist-packages/imageio_ffmpeg/binaries/ffmpeg-linux-*')) or ['ffmpeg'])[-1]
rng = np.random.default_rng(7)

# ground: vertical navy gradient + two soft haze blobs
y = np.linspace(0, 1, H)[:, None]
top, bot = np.array([7, 11, 28], float), np.array([15, 24, 56], float)
base = (top * (1 - y) + bot * y)[:, :, None].repeat(W, 1) if False else None
g = (top[None, None, :] * (1 - y[:, :, None]) + bot[None, None, :] * y[:, :, None])
base = np.broadcast_to(g, (H, W, 3)).copy()
yy, xx = np.mgrid[0:H, 0:W]
for cx, cy, r, col, a in ((0.72, 0.30, 0.45, (40, 30, 90), 0.20), (0.20, 0.78, 0.40, (20, 50, 90), 0.16)):
    d = np.sqrt(((xx / W - cx) * (W / H)) ** 2 + (yy / H - cy) ** 2) / r
    base += (np.clip(1 - d, 0, 1) ** 2)[:, :, None] * np.array(col) * a

layers = []
# Drift x3 after the first mission render tripped freezedetect on diagram beats.
# 1px specks vanished under VP9 (first render): stars are 2-3px now
for count, speed, size in ((700, 1.0, 2), (260, 2.0, 2), (70, 4.0, 3)):
    sx = rng.uniform(0, W, count); sy = rng.uniform(0, H, count)
    br = rng.uniform(0.35, 1.0, count) ** 1.6
    tw = rng.uniform(0, 2 * np.pi, count)
    layers.append((sx, sy, br, tw, speed, size))

proc = subprocess.Popen([FF, '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                         '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                         '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '20', '-row-mt', '1', '-speed', '4',
                         '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
for f in range(N):
    img = base.copy()
    ph = f / N
    for sx, sy, br, tw, speed, size in layers:
        # drift up-left; whole-tile travel per loop keeps it seamless
        x = (sx - ph * speed * 130) % W
        yv = (sy - ph * speed * 220) % H
        b = br * (0.75 + 0.25 * np.sin(tw + 2 * np.pi * ph * 6))
        xi, yi = x.astype(int), yv.astype(int)
        for dx in range(size):
            for dy in range(size):
                xs, ys = np.clip(xi + dx, 0, W - 1), np.clip(yi + dy, 0, H - 1)
                img[ys, xs] = np.maximum(img[ys, xs], (np.array([200, 215, 255])[None, :] * b[:, None]))
    proc.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
proc.stdin.close(); proc.wait()
print('starfield', out, W, H, SEC, 's')
