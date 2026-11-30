#!/usr/bin/env python3
"""px-tokens: "An AI that passed the bar exam still can't count the R's in strawberry."
Built in the PX playbook's flow (open loop, receipts, interrupt, re-hook at ~29s,
two-sided close, debate question), voiced in the PX voice (ElevenLabs eleven_v3).
Plates chosen by the clip-scout rules (CLIPS.md)."""
import sys; sys.path.insert(0, '../engine')
from beatsheet import build

MERGE = [(29, 1, '4'), (31, 2, '100'), (36, 1, '75'), (41, 1, '10'), (69, 1, '2.'),
         (73, 3, 'Dec 2025'), (77, 4, 'GPT-5.2'), (83, 1, '2.')]
B = [
    (0.0,    'BOOK.webm',  'fullbleed', '297/400', 'AI PASSED THE BAR EXAM', {'heroSize': 200, 'heroInstant': True}),
    (1.573,  'BERRY.webm', 'fullbleed', "CAN'T COUNT", "THE R'S IN STRAWBERRY", {'heroSize': 160}),
    (3.6,    'BERRY.webm', 'band',      "HERE'S WHY", None, {'heroSize': 150, 'bandY': 760}),
    (4.72,   'TYPE.webm',  'topper',    'TOKENS', "IT DOESN'T READ WORDS", {'heroSize': 200}),
    (7.808,  'TYPE.webm',  'full',      '≈4 CHARACTERS', '1 TOKEN · OPENAI', {'heroSize': 130}),
    (10.8,   'DC.webm',    'versus',    None, None, {'vs': {'la': 'TOKENS', 'va': '100', 'lb': 'WORDS', 'vb': '≈75'}}),
    (13.547, 'BERRY.webm', 'full',      '10 LETTERS?', 'STRAWBERRY', {'heroSize': 160}),
    (15.653, 'TILE.webm',  'topper',    'A FEW CHUNKS', 'TO THE MODEL', {'heroSize': 150}),
    (17.493, 'TILE.webm',  'fullbleed', 'STRAW | BERRY', None, {'heroSize': 150}),
    (19.16,  'TILE.webm',  'band',      'NEVER SEES LETTERS', None, {'heroSize': 110, 'bandY': 760}),
    (21.296, 'BERRY.webm', 'card',      'IT SAID 2', 'FAMOUSLY · IT IS 3', {'heroSize': 170}),
    (23.48,  'BOOK.webm',  'full',      'STILL 2', 'GPT-5.2 · DEC 2025 TEST', {'heroSize': 200}),
    (28.56,  'METER.webm', 'topper',    'WHY BUILD IT THIS WAY?', None, {'heroSize': 110}),
    (30.245, 'DC.webm',    'full',      'FAST', 'FEWER PIECES, LESS COMPUTE', {'heroSize': 220}),
    (33.8,   'METER.webm', 'band',      'BILLED IN TOKENS', None, {'heroSize': 120, 'bandY': 760}),
    (37.344, 'BERRY.webm', 'card',      'BLIND TO SPELLING', 'FAST, BUT', {'heroSize': 120}),
    (39.307, 'TYPE.webm',  'topper',    'QUICK FIX', 'ASK IT TO', {'heroSize': 170}),
    (41.08,  'TILE.webm',  'topper',    'SPELL IT OUT', 'LETTER BY LETTER', {'heroSize': 150}),
    (43.893, 'BOOK.webm',  'fullbleed', 'FLAW OR FEATURE?', 'TELL ME BELOW', {'heroSize': 120}),
]
PLATE_LEN = {'BOOK.webm': 10, 'BERRY.webm': 10, 'TYPE.webm': 10, 'DC.webm': 5.0,
             'TILE.webm': 8.0, 'METER.webm': 10}
build(dur=46.106, merge=MERGE, beats=B, plate_len=PLATE_LEN, channel='PX',
      notice='OPENAI HELP CENTER · SOURCES BELOW')
