#!/usr/bin/env python3
"""Measure what keeps a viewer watching, not what a video looks like.

    python3 engine/engagement.py <video.mp4> [more.mp4 ...]

Owner, 2026-11-30: "I don't want you to copy that video as the style bible. Just
learn to make videos like that with visual effects that keep the viewer engaged."

So this does not describe a look (colours, fonts, starfield). It measures the
mechanics any look has to deliver, the same way on our cuts and on a reference:

  cuts/min        hard picture changes (scene score > 0.30)
  median shot     seconds between cuts
  motion          mean frame-to-frame change, 0-255 luma on a 96 px proxy
  dead seconds    share of 1 s windows where nothing moves (motion < 0.6):
                  the moment a phone thumb starts to swipe
  longest still   longest run with no cut and no motion spike
  events/10s      cuts + motion spikes (a reveal, a punch-in, a slam)
  bed floor       loudness of the quietest 10% of 50 ms audio windows:
                  -70 dB is digital silence between sentences, around -45
                  means a bed or room tone is carrying the gaps

Targets (ENGAGEMENT.md) come from measuring the reference and our own winners,
and qc.py gates against them.
"""
import sys, subprocess, glob, json
import numpy as np

FF = (sorted(glob.glob('/usr/local/lib/python3.11/dist-packages/imageio_ffmpeg/binaries/ffmpeg-linux-*')) or ['ffmpeg'])[-1]
FPS = 10
W, H = 96, 96


def frames(path):
    raw = subprocess.run([FF, '-nostdin', '-v', 'error', '-i', path, '-vf',
                          'fps=%d,scale=%d:%d,format=gray' % (FPS, W, H), '-f', 'rawvideo', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def audio(path):
    raw = subprocess.run([FF, '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000',
                          '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def measure(path):
    f = frames(path)
    dur = len(f) / FPS
    d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))           # per-frame change
    # a cut: a big change that is an outlier against its neighbours
    hist = [np.histogram(x, 32, (0, 255))[0] / x.size for x in f]
    sc = np.array([0.5 * np.abs(hist[i + 1] - hist[i]).sum() for i in range(len(f) - 1)])
    cut = (sc > 0.30) | (d > 28)
    cuts = np.where(cut)[0]
    shots = np.diff(np.r_[0, cuts, len(f) - 1]) / FPS
    mot = np.where(cut, np.nan, d)
    sec = [np.nanmean(mot[i:i + FPS]) if np.any(~np.isnan(mot[i:i + FPS])) else 99
           for i in range(0, len(mot) - FPS + 1, FPS)]
    sec = np.array(sec)
    med = np.nanmedian(mot)
    spike = (~cut) & (d > max(3.0, 3 * med))
    ev = cut | spike
    # longest stretch with no event
    run = best = 0
    for e, m in zip(ev, d):
        run = 0 if e else run + 1
        best = max(best, run)
    a = audio(path)
    floor = None
    if a.size:
        win = 800
        rms = np.sqrt((a[: a.size // win * win].reshape(-1, win) ** 2).mean(1) + 1e-12)
        db = 20 * np.log10(rms + 1e-9)
        floor = float(np.percentile(db, 10))
    return {
        'file': path, 'dur_s': round(dur, 1),
        'cuts_per_min': round(len(cuts) / dur * 60, 1),
        'median_shot_s': round(float(np.median(shots)), 2) if len(shots) else None,
        'motion': round(float(np.nanmean(mot)), 2),
        'dead_seconds_pct': round(100 * float(np.mean(sec < 0.6)), 1),
        'longest_still_s': round(best / FPS, 1),
        'events_per_10s': round(ev.sum() / dur * 10, 1),
        'bed_floor_db': round(floor, 1) if floor is not None else None,
    }


if __name__ == '__main__':
    rows = [measure(p) for p in sys.argv[1:]]
    keys = list(rows[0].keys())[1:]
    print('%-34s' % 'file' + ''.join('%17s' % k for k in keys))
    for r in rows:
        print('%-34s' % r['file'][-34:] + ''.join('%17s' % r[k] for k in keys))
    json.dump(rows, open('/dev/stdout', 'w') if False else sys.stderr, indent=0) if '--json' in sys.argv else None
