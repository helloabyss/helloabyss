#!/usr/bin/env python3
"""px-tokens-v2: the strawberry short, re-cut for engagement (ENGAGEMENT.md), not to
copy a reference's look. Same VO as px-tokens.

What changed from v1, each from a measured gap:
  * a score and sound design under every second (score.json -> engine/score.py)
  * the mechanism is SHOWN happening: the word is sliced into tokens and its
    letters go dark on "never sees the letters" (chop); the fix is performed,
    letters landing and the R's counted live to 3 (spell)
  * numbers run up as they land (count), the re-hook has a riser into it, the
    score drops out under the wrong answer "2"
"""
import sys; sys.path.insert(0, '../engine')
from beatsheet import build

MERGE = [(29, 1, '4'), (31, 2, '100'), (36, 1, '75'), (41, 1, '10'), (69, 1, '2.'),
         (73, 3, 'Dec 2025'), (77, 4, 'GPT-5.2'), (83, 1, '2.')]
B = [
    (0.0,    'TOKENS.webm', 'mstat',  '297/400', 'BAR EXAM · GPT-4', {'heroSize': 240, 'heroInstant': True}),
    (1.573,  'BERRY.webm', 'mtag',   None, None, {'tag': "CAN'T COUNT THE R'S", 'credit': 'ADOBE STOCK'}),
    (3.6,    'TOKENS.webm', 'mstat',  'TOKENS', "IT DOESN'T READ WORDS", {'heroSize': 260}),
    (7.808,  'TOKENS.webm', 'mstat',  '≈4 CHARACTERS', '1 TOKEN', {'heroSize': 170,
              'link': {'a': 'TEXT', 'b': 'MODEL', 'ak': 'blue', 'bk': 'gold'}}),
    (10.8,   'TOKENS.webm', 'mstat',  '≈75 WORDS', '100 TOKENS', {'heroSize': 200, 'count': True}),
    (13.547, 'BERRY.webm', 'mtag',   None, None, {'tag': '10 LETTERS?', 'credit': 'ADOBE STOCK'}),
    (15.653, 'TOKENS.webm', 'chop',   'TO THE MODEL', None, {'heroSize': 84, 'g0': 15.653,
              'word': 'STRAWBERRY', 'chunks': [5, 5], 'at': {'cut': 16.9, 'box': [17.5, 18.4], 'dark': 19.95},
              'sfx': [['whoosh', 1.247, -18], ['pop', 1.85], ['pop', 2.75], ['subhit', 4.3, -20]]}),
    (21.296, 'TOKENS.webm', 'mstat',  '2', 'IT ANSWERED', {'heroSize': 360, 'bad': True}),
    (23.48,  'BOOK.webm',  'mtag',   None, None, {'tag': 'GPT-5.2 · DEC 2025: STILL 2', 'credit': 'TEST: DATACONOMY'}),
    (28.56,  'TOKENS.webm', 'mstat',  'WHY BUILD IT THIS WAY?', None, {'heroSize': 120, 'riser': True}),
    (30.245, 'DC.webm',    'mtag',   None, None, {'tag': 'FEWER PIECES · LESS COMPUTE', 'credit': 'HIGGSFIELD'}),
    (33.8,   'TOKENS.webm', 'mpanel', 'COUNTED IN TOKENS', None, {'rows': [['CONTEXT LIMIT', 'warn'], ['DEVELOPER BILL', 'warn']]}),
    (37.344, 'TYPE.webm',  'mtag',   None, None, {'tag': 'FAST · BLIND TO SPELLING', 'credit': 'ADOBE STOCK'}),
    (39.307, 'TOKENS.webm', 'spell',  'SPELL IT OUT', None, {'heroSize': 110, 'word': 'STRAWBERRY', 'target': 'R',
              'at': {'letters': [40.5, 42.4], 'hits': [42.95, 43.25, 43.55]},
              'sfx': [['typing', 3.1, -30], ['chime', 3.643], ['chime', 3.943], ['chime', 4.243, -18]]}),
    (43.893, 'TOKENS.webm', 'mstat',  'FLAW OR FEATURE?', 'TELL ME BELOW', {'heroSize': 140}),
]
PLATE_LEN = {'TOKENS.webm': 10, 'BERRY.webm': 10, 'BOOK.webm': 10, 'DC.webm': 5.0, 'TYPE.webm': 10}
build(dur=46.106, merge=MERGE, beats=B, plate_len=PLATE_LEN, channel='PX',
      notice='OPENAI HELP CENTER · SOURCES BELOW', look='mission')
