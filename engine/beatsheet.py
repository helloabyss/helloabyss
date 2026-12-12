#!/usr/bin/env python3
"""Shared beat-sheet builder. A video's build_beats.py is now just a spec:

    import sys; sys.path.insert(0, '../engine'); from beatsheet import build
    build(dur=..., merge=[...], beats=[...], plate_len={...}, channel='TMI',
          notice='...', host={...} or None)

What it guarantees, so qc.py gates pass by construction rather than by luck:
  * captions.json from words.json, with spoken number-words merged into the
    figure they say (so caption and hero type agree) -- MERGE entries are
    (first word index, count, display text)
  * every cut lands on a CAPTION onset (gate V3 measures against captions.json)
  * runs longer than `split` seconds are split at the onset nearest the middle,
    keeping >= 0.8s each side, so the cut rhythm stays near 1.2-1.8s
  * plates play continuously across consecutive beats and never run off the end
  * heroInstant only on beat 0 (gate V5); an explicit 'pt0' in a beat's extras
    starts that plate at a chosen moment (e.g. a snap timed to a word)
"""
import json

MOVES = ['push', 'pull', 'driftL', 'driftR']
TRANS = ['whipUp', 'whip']


def captions(words, merge):
    m = {i: (n, t) for i, n, t in merge}
    caps, i = [], 0
    while i < len(words):
        if i in m:
            n, t = m[i]
            caps.append({'w': t, 't0': words[i][1], 't1': words[i + n - 1][2]}); i += n
        else:
            caps.append({'w': words[i][0], 't0': words[i][1], 't1': words[i][2]}); i += 1
    return caps


def build(dur, merge, beats, plate_len, channel, notice, host=None, look='warmdark',
          split=2.0, words_file='words.json', out_beats='beats.json',
          out_caps='captions.json', punct=None, finance=False):
    words = [tuple(x) for x in json.load(open(words_file))]
    if punct:  # add sentence punctuation to plain words: {index: 'text.'}
        words = [(punct.get(k, w[0]),) + tuple(w[1:]) for k, w in enumerate(words)]
    caps = captions(words, merge)
    json.dump({'words': caps}, open(out_caps, 'w'), indent=1)
    on = [c['t0'] for c in caps]

    rows = []
    for k, b in enumerate(beats):
        t0, t1 = b[0], (beats[k + 1][0] if k + 1 < len(beats) else dur)
        segs = [(t0, t1)]
        while True:
            out, changed = [], False
            for a, z in segs:
                if z - a > split:
                    mid = (a + z) / 2
                    c = [o for o in on if a + 0.8 <= o <= z - 0.8]
                    if c:
                        s = min(c, key=lambda o: abs(o - mid))
                        out += [(a, s), (s, z)]; changed = True; continue
                out.append((a, z))
            segs = out
            if not changed:
                break
        rows += [(a, z, b) for a, z in segs]

    out, ptime = [], {}
    for n, (a, z, b) in enumerate(rows):
        _, plate, layout, hero, sub, ex = b
        first = n == 0 or rows[n - 1][2] is not b
        if 'pt0' in ex and first:
            ptime[plate] = ex['pt0']
        pt0 = ptime.get(plate, 0.0)
        if pt0 + (z - a) > plate_len.get(plate, 10) - 0.2:
            pt0 = 0.0
        ptime[plate] = pt0 + (z - a)
        d = {'t0': round(a, 3), 't1': round(z, 3), 'plate': plate, 'layout': layout,
             'move': MOVES[n % 4], 'trans': TRANS[n % 2], 'pt0': round(pt0, 2)}
        if not first:
            d['cont'] = True   # reel.js holds the finished reveal instead of replaying it
        if hero: d['hero'] = hero
        if sub: d['sub'] = sub
        d.update({k: v for k, v in ex.items()
                  if k != 'pt0' and not (k == 'heroInstant' and a > 0)})
        out.append(d)

    # A split inside one line must be invisible: no whip-blur into a continuation
    # (px-tokens-v2 smeared the STRAW/BERRY tiles on an internal split).
    for n in range(len(out) - 1):
        if out[n + 1].get('cont'):
            out[n]['trans'] = 'cut'
    sheet = {'channel': channel, 'notice': notice, 'look': look, 'beats': out}
    if host: sheet['host'] = host
    if finance: sheet['finance'] = True
    json.dump(sheet, open(out_beats, 'w'), indent=1)

    share = {}
    for x in out: share[x['plate']] = share.get(x['plate'], 0) + x['t1'] - x['t0']
    print(len(out), 'beats; longest %.2fs, shortest %.2fs' % (
        max(x['t1'] - x['t0'] for x in out), min(x['t1'] - x['t0'] for x in out)))
    print('plate share:', {k: '%.0f%%' % (100 * v / dur) for k, v in sorted(share.items())})
    return out
