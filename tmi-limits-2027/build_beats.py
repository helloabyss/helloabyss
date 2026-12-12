#!/usr/bin/env python3
"""Beat sheet + captions for tmi-limits-2027, from HeyGen word timestamps.

Every cut lands on a word onset. Runs longer than 2.0s are split at the
nearest onset so the cutting rhythm stays near 1.2-1.8s. Numbers are charted
(bar, versus), not just announced.
"""
import json
DUR = 35.696
W = [tuple(x) for x in json.load(open('words.json'))]
ON = [w[1] for w in W]

# Caption words: what the viewer reads. Spoken number-words are merged into
# the figure they say, so the caption and the hero type agree.
MERGE = [  # (first word index, count, display text)
    (0, 5, '25,500.'), (8, 4, '401(k)'), (14, 3, '2027.'), (20, 1, 'dollars.'),
    (22, 1, 'IRA'), (23, 1, 'limit?'), (24, 4, '7,500.'), (30, 1, 'move.'),
    (35, 3, '$500'), (38, 1, 'steps,'), (40, 1, 'down.'), (43, 4, '401(k),'),
    (50, 2, '2%.'), (54, 1, 'IRA,'), (57, 1, 'seven.'), (60, 1, 'IRA'),
    (63, 1, 'often.'), (67, 1, 'catch.'), (69, 1, 'Vanguard,'), (71, 2, '14%'),
    (80, 1, 'all.'), (83, 1, 'people,'), (88, 1, 'problem.'), (91, 1, 'is.'),
    (96, 1, 'first:'), (100, 1, 'matches.'),
]
m = {i: (n, t) for i, n, t in MERGE}
caps, i = [], 0
while i < len(W):
    if i in m:
        n, t = m[i]
        caps.append({'w': t, 't0': W[i][1], 't1': W[i + n - 1][2]}); i += n
    else:
        caps.append({'w': W[i][0], 't0': W[i][1], 't1': W[i][2]}); i += 1
json.dump({'words': caps}, open('captions.json', 'w'), indent=1)
# Cut candidates are CAPTION onsets: qc.py gate V3 measures against captions.json,
# so a split inside a merged figure ("25,500.") would not count as on a word.
ON = [c['t0'] for c in caps]

BAR_LIMIT = {'type': 'bar', 'y': 800, 'a': 25500, 'b': 7500, 'max': 25500,
             'la': '401(K)', 'lb': 'IRA'}
# (t0, plate, layout, hero, sub, extras). Plates are chosen by clip-scout
# (see CLIPS.md): each one acts out its line. The first cut used a coin jar, a
# calculator and fanned cash, and the owner rejected them as generic.
B = [
    (0.0,    'E1.webm', 'fullbleed', '$25,500', 'NEW 401(K) LIMIT', {'heroSize': 190, 'heroInstant': True}),
    (2.475,  'E1.webm', 'full',      '$25,500', '2027 · 401(K)', {'heroSize': 190}),
    (5.589,  'E1.webm', 'band',      '+$1,000', None, {'heroSize': 190, 'bandY': 760}),
    (6.955,  'S1.webm', 'card',      'THE IRA?', 'AND', {'heroSize': 160}),
    (8.363,  'S1.webm', 'full',      '$7,500', 'IRA LIMIT · 2027', {'heroSize': 190, 'mid': BAR_LIMIT}),
    (10.112, 'S1.webm', 'band',      'UNCHANGED', None, {'heroSize': 150, 'bandY': 760}),
    (11.044, 'LS.webm', 'topper',    '$500 STEPS', 'BOTH RISE IN', {'heroSize': 160}),
    (13.562, 'LS.webm', 'band',      'ROUNDED DOWN', None, {'heroSize': 140, 'bandY': 760}),
    (14.756, 'LS.webm', 'split',     '2%', 'ONE STEP · 401(K)', {'heroSize': 220}),
    (17.871, 'K1.webm', 'versus',    None, None, {'vs': {'la': '401(K) STEP', 'va': '2%', 'lb': 'IRA STEP', 'vb': '6.7%'}}),
    (20.218, 'S1.webm', 'full',      'STALLS MORE', 'SO THE IRA', {'heroSize': 160}),
    # The trap snaps at 2.72s into M1; pt0 puts the snap on the word "catch".
    (22.521, 'M1.webm', 'fullbleed', 'THE CATCH', None, {'heroSize': 170, 'pt0': 2.21}),
    # A versus, not a second bar: V8 holds every bar in a video to one scale,
    # and dollars and percentages cannot share one.
    (23.774, 'C1.webm', 'versus',    None, None, {'vs': {'la': 'HIT THE LIMIT', 'va': '14%', 'lb': 'DID NOT', 'vb': '86%'}}),
    (28.467, 'K1.webm', 'topper',    'NOT THE CEILING', 'FOR MOST PEOPLE', {'heroSize': 140}),
    (31.07,  'B1.webm', 'band',      'THE PAYCHECK', None, {'heroSize': 150, 'bandY': 760}),
    (32.264, 'O1.webm', 'card',      'YOUR MATCH', 'CHECK ONE NUMBER', {'heroSize': 170}),
    (33.928, 'O1.webm', 'fullbleed', 'WHAT DOES IT MATCH?', None, {'heroSize': 120}),
]
PLATE_LEN = {'E1.webm': 10, 'S1.webm': 9, 'LS.webm': 10, 'K1.webm': 10, 'M1.webm': 5.8,
             'C1.webm': 10, 'B1.webm': 10, 'O1.webm': 10}
MOVES = ['push', 'pull', 'driftL', 'driftR']
TRANS = ['whipUp', 'whip']

# Split long runs at the onset nearest the middle, keeping >=0.8s each side.
rows = []
for k, b in enumerate(B):
    t0, t1 = b[0], (B[k + 1][0] if k + 1 < len(B) else DUR)
    segs = [(t0, t1)]
    while True:
        out, changed = [], False
        for a, z in segs:
            if z - a > 2.0:
                mid = (a + z) / 2
                c = [o for o in ON if a + 0.8 <= o <= z - 0.8]
                if c:
                    s = min(c, key=lambda o: abs(o - mid))
                    out += [(a, s), (s, z)]; changed = True; continue
            out.append((a, z))
        segs = out
        if not changed:
            break
    for a, z in segs:
        rows.append((a, z, b))

beats, ptime = [], {}
for n, (a, z, b) in enumerate(rows):
    _, plate, layout, hero, sub, ex = b
    first = (n == 0 or rows[n - 1][2] is not b)
    if 'pt0' in ex and first:
        ptime[plate] = ex['pt0']
    pt0 = ptime.get(plate, 0.0)
    if pt0 + (z - a) > PLATE_LEN[plate] - 0.2:   # never run off the end of a plate
        pt0 = 0.0
    ptime[plate] = pt0 + (z - a)                  # continuous playback, no jumps
    pt0 = round(pt0, 2)
    d = {'t0': round(a, 3), 't1': round(z, 3), 'plate': plate, 'layout': layout,
         'move': MOVES[n % 4], 'trans': TRANS[n % 2], 'pt0': pt0}
    if hero: d['hero'] = hero
    if sub: d['sub'] = sub
    d.update({k: v for k, v in ex.items() if k != 'pt0' and not (k == 'heroInstant' and a > 0)})
    beats.append(d)

host = {'x': 1040, 'y': 1000, 'h': 380, 'anchor': 'right', 'warm': True,
        'poses': [[0.0, 'nb-bust-idle'], [6.955, 'nb-bust-skeptical'],
                  [11.044, 'nb-bust-point-right'], [22.521, 'nb-bust-shock'],
                  [28.467, 'nb-bust-skeptical'], [32.264, 'nb-bust-point-right'],
                  [33.928, 'nb-bust-idle']]}
json.dump({'channel': 'TMI', 'notice': 'EDUCATIONAL ONLY · NOT FINANCIAL ADVICE',
           'look': 'warmdark', 'host': host, 'beats': beats},
          open('beats.json', 'w'), indent=1)

share = {}
for x in beats: share[x['plate']] = share.get(x['plate'], 0) + x['t1'] - x['t0']
print(len(beats), 'beats; longest %.2fs, shortest %.2fs' % (
    max(x['t1'] - x['t0'] for x in beats), min(x['t1'] - x['t0'] for x in beats)))
print({k: '%.0f%%' % (100 * v / DUR) for k, v in share.items()})
