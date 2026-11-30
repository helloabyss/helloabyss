#!/usr/bin/env python3
"""Score + sound design for a cut: music under the narration, ducked, and sound
effects fired by what happens on screen.

    python3 engine/score.py <video-dir>        # writes <dir>/mix.wav

Why this exists (engine/engagement.py, 2026-11-30): the reference long-form the
owner was "in awe" of cuts LESS than our shorts (9.9/min vs 14-23) and moves
less. What it has that ours did not is sound: a score under every second, its
quietest 10% of audio sitting at -27 dB where ours sat at -43 to -55 (room tone
or nothing). The engagement was carried by the ear, not by faster cutting.

<dir>/score.json (optional):
  {"music": "pulse-build", "start": 0.0, "music_db": -17, "duck_db": -9, "drops": [[21.3, 0.9]]}
Cues are derived from beats.json so picture and sound cannot drift apart:
  beat 0                       subhit on the first frame (the hook lands)
  whip/whipUp into a new line  whoosh, peak on the cut
  b.bad on a stat              error, as the number lands
  mtiles marks                 chime per ok, error per x, timed to each mark's reveal
  mpanel rows                  pop per row ('bad' rows: error)
  b.count                      beep ticks while the number counts
  b.riser                      riser whose peak lands on this beat's cut
  b.sfx: [[name, offset_s, gain_db], ...]   explicit extras
A floor of 0.9 s between cue onsets keeps it designed rather than busy.
"""
import json, os, sys, glob, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = (sorted(glob.glob('/usr/local/lib/python3.11/dist-packages/imageio_ffmpeg/binaries/ffmpeg-linux-*')) or ['ffmpeg'])[-1]
SR = 48000
AUD = os.path.join(ROOT, 'engine/audio')
MAN = json.load(open(os.path.join(AUD, 'manifest.json')))
GAIN = {'whoosh': -22, 'subhit': -13, 'riser': -19, 'error': -24, 'chime': -22,
        'pop': -24, 'typing': -26, 'beep': -30}


def load(path):
    raw = subprocess.run([FF, '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def sfx(name):
    for ext in ('.mp3', '.wav'):
        p = os.path.join(AUD, name + ext)
        if os.path.exists(p):
            return load(p), MAN['sfx'].get(name, {}).get('peak', 0.0)
    raise SystemExit('missing sfx %s -- re-fetch by id from engine/audio/manifest.json' % name)


def cues(beats):
    out = []   # (time_of_peak, name, gain_db)
    for k, b in enumerate(beats):
        t0, d = b['t0'], b['t1'] - b['t0']
        lay = b.get('layout', '')
        if k == 0:
            out.append((0.0, 'subhit', None))
        elif (not b.get('cont') and beats[k - 1].get('trans', '').startswith('whip')
              and b.get('plate') != beats[k - 1].get('plate')):
            # only on a change of SCENE (plate), not every graphic swap: eleven
            # whooshes in 46s read as a preset, not as design (first mix)
            out.append((t0, 'whoosh', None))
        if lay == 'timeline' and not b.get('cont'):
            out.append((t0 + 0.15, 'whoosh', -26))          # the playhead travels
            out.append((t0 + 0.85, 'error' if b.get('hot') else 'pop', None))
        if b.get('riser'):
            out.append((t0, 'riser', None))
        if b.get('bad') and not b.get('cont'):
            out.append((t0 + 0.12, 'error', None))
        if lay == 'mtiles' and not b.get('cont'):
            for i, t in enumerate(b.get('tiles', [])):
                if t.get('mark'):
                    out.append((t0 + (0.45 + i * 0.1 + 0.12) * d, 'chime' if t['mark'] == 'ok' else 'error', None))
        if lay == 'mpanel' and b.get('rowsAt'):
            for i, r in enumerate(b.get('rows', [])):
                if t0 <= b['rowsAt'][i] < b['t1']:
                    out.append((b['rowsAt'][i] + 0.05, 'error' if r[1] == 'bad' else 'pop', None))
        elif lay == 'mpanel' and not b.get('cont'):
            for i, r in enumerate(b.get('rows', [])):
                out.append((t0 + (0.12 + i * 0.14 + 0.06) * d, 'error' if r[1] == 'bad' else 'pop', None))
        if b.get('count') and not b.get('cont'):
            for j in range(9):   # ticks across the 0.9s run-up in reel.js
                out.append((t0 + 0.04 + j * 0.1, 'beep', None))
        for s in ([] if b.get('cont') else b.get('sfx', [])):   # once per line, not per split
            out.append((t0 + s[1], s[0], s[2] if len(s) > 2 else None))
    out.sort()
    kept, last = [], -9
    for c in out:   # beeps are a single gesture; everything else respects the floor
        if c[1] == 'beep' or c[0] - last >= 0.9 or c[1] in ('error', 'chime', 'riser', 'pop'):
            kept.append(c)
            if c[1] != 'beep':
                last = c[0]
    return kept


def envelope(x, att=0.03, rel=0.35):
    a = np.abs(x)
    hop = 240
    blk = a[: a.size // hop * hop].reshape(-1, hop).max(1)
    ea, er = np.exp(-hop / (SR * att)), np.exp(-hop / (SR * rel))
    e, v = np.zeros_like(blk), 0.0
    for i, s in enumerate(blk):
        c = ea if s > v else er
        v = c * v + (1 - c) * s
        e[i] = v
    return np.repeat(e, hop)[: x.size] if e.size else np.zeros_like(x)


def main(d):
    cfg = json.load(open(os.path.join(d, 'score.json'))) if os.path.exists(os.path.join(d, 'score.json')) else {}
    sheet = json.load(open(os.path.join(d, 'beats.json')))
    vo = load(os.path.join(d, 'vo.wav'))
    n = vo.size
    dur = n / SR
    mix = vo.copy()

    # music: trimmed, looped if short, faded, ducked under the voice
    mname = cfg.get('music', 'pulse-build')
    m = load(os.path.join(AUD, mname + '.wav'))
    m = m[int(cfg.get('start', 0.0) * SR):]
    while m.size < n:
        m = np.r_[m, m]
    m = m[:n]
    m /= (np.sqrt(np.mean(m ** 2)) + 1e-9)            # unit RMS, then set level
    m *= 10 ** (cfg.get('music_db', -17) / 20) * np.sqrt(np.mean(vo[vo != 0] ** 2) + 1e-12) / 10 ** (-0 / 20)
    env = envelope(vo)
    thr = np.percentile(env[env > 0], 60) if np.any(env > 0) else 1
    duck = 10 ** (cfg.get('duck_db', -9) / 20)
    g = 1 - (1 - duck) * np.clip(env / thr, 0, 1)
    fade = np.ones(n)
    fi, fo = int(0.25 * SR), int(1.6 * SR)
    fade[:fi] = np.linspace(0, 1, fi)
    fade[-fo:] = np.linspace(1, 0, fo) ** 1.5
    # drops: the score cuts out under a reveal and swells back -- silence is the
    # loudest thing in a scored video. [[t, seconds], ...]
    for t, L in cfg.get('drops', []):
        a, z, r = int(t * SR), int((t + L) * SR), int(0.6 * SR)
        fade[max(0, a - 1200):a] *= np.linspace(1, 0, min(1200, a))
        fade[a:z] = 0
        fade[z:z + r] *= np.linspace(0, 1, len(fade[z:z + r]))
    mix += m * g * fade

    vref = np.sqrt(np.mean(vo[vo != 0] ** 2) + 1e-12)
    log = []
    for t, name, gdb in cues(sheet['beats']):
        s, peak = sfx(name)
        s = s / (np.abs(s).max() + 1e-9)
        a = int((t - peak) * SR)
        if a < 0:
            s, a = s[-a:], 0
        s = s[: max(0, n - a)]
        mix[a:a + s.size] += s * vref * 3.0 * 10 ** ((gdb if gdb is not None else GAIN[name]) / 20)
        log.append('%6.2fs  %s' % (t, name))

    tmp = os.path.join(d, '.mix-raw.f32')
    np.stack([mix, mix], 1).astype(np.float32).tofile(tmp)
    subprocess.run([FF, '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', tmp,
                    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), '-c:a', 'pcm_s16le',
                    os.path.join(d, 'mix.wav')], check=True)
    os.remove(tmp)
    open(os.path.join(d, 'score.log'), 'w').write('music %s from %.1fs\n' % (mname, cfg.get('start', 0.0)) + '\n'.join(log) + '\n')
    print('mix.wav: %.1fs, music "%s", %d sound cues' % (dur, mname, len(log)))


if __name__ == '__main__':
    main(sys.argv[1])
