#!/usr/bin/env python3
"""px-nvidia-11days: PARADOCS documentary short. Cold open in the crash, rewind to the
resignation, the comeback, the counter-evidence, the clock to Thursday's hearing.
The timeline is the spine: it returns three times and its playhead goes where the
narration goes (back eight days, forward to Nov 23, on to Dec 3)."""
import sys; sys.path.insert(0, '../engine')
from beatsheet import build

MERGE = [(0, 2, 'Nov 20.'), (10, 2, '14%'), (23, 2, 'March 2020.'), (30, 1, '8'),
         (74, 2, 'Nov 23.'), (93, 2, '31%.'), (99, 3, '2003.'), (121, 2, '10 a.m.')]
EV = [['NOV&nbsp;12', 'RESIGNS'], ['NOV&nbsp;20', '−14%'], ['NOV&nbsp;23', 'BACK'], ['DEC&nbsp;3', 'HEARING']]
G = 'GROUND-TAPE.webm'
B = [
    (0.0,    'MARKET.webm', 'mstat',   '−14%', 'NOV 20 · NVIDIA', {'heroSize': 300, 'heroInstant': True, 'bad': True}),
    (5.94,   'BOARD.webm',  'mtag',    None, None, {'tag': 'NASDAQ · WORST WEEK SINCE MARCH 2020', 'credit': 'ADOBE STOCK'}),
    (8.9,    'ROOM.webm',   'mstat',   'NO CEO', 'NOV 20', {'heroSize': 240}),
    (11.16,  G,             'timeline', None, None, {'events': EV, 'at': 0, 'from': 1}),
    (13.64,  'CHIP.webm',   'mtag',    None, None, {'tag': 'CHIP BUYER · UNDER U.S. INVESTIGATION', 'credit': 'ADOBE STOCK'}),
    (18.88,  G,             'mpanel',  'NOV 20', None, {'heroSize': 110, 'rowsAt': [19.6, 22.39],
              'rows': [['SEC: ACCOUNTING REVIEW', 'warn'], ['FINDINGS: NONE ANNOUNCED', 'warn']]}),
    (24.693, 'ROOM.webm',   'mstat',   'HOW DID HE COME BACK?', None, {'heroSize': 120, 'riser': True}),
    (25.973, G,             'timeline', None, None, {'events': EV, 'at': 2, 'from': 0}),
    (28.8,   'ROOM.webm',   'mtag',    None, None, {'tag': "BOARD VOTES · AFTER TRUMP'S ASSURANCE", 'credit': 'ADOBE STOCK'}),
    (32.811, G,             'mstat',   '+31%', 'NOV 23 · ONE DAY', {'heroSize': 300, 'count': True}),
    (34.98,  G,             'mstat',   'SINCE 2003', 'BEST DAY', {'heroSize': 200}),
    (37.472, 'MARKET.webm', 'mpanel',  'EVEN SO', None, {'heroSize': 110, 'rowsAt': [37.6, 38.76],
              'rows': [['PRE-SCANDAL PRICE', 'ok'], ['STILL BELOW IT', 'bad']]}),
    (40.87,  G,             'timeline', None, None, {'events': EV, 'at': 3, 'from': 2, 'hot': True}),
    (44.04,  'CAPITOL.webm', 'mtag',   None, None, {'tag': 'DEC 3 · SENATE BANKING COMMITTEE', 'credit': 'ADOBE STOCK'}),
    (46.613, 'CHIP.webm',   'mtag',    None, None, {'tag': 'EXPORT CONTROLS · CHIPS TO CHINA?', 'credit': 'ADOBE STOCK'}),
    (48.7,   G,             'mstat',   'ONE MAN', 'ONE COMPANY', {'heroSize': 260}),
    (52.507, G,             'mstat',   'BUILT ON A PERSON?', 'TELL ME BELOW', {'heroSize': 130}),
]
PLATE_LEN = {k: 10 for k in ['MARKET.webm', 'BOARD.webm', 'ROOM.webm', 'CHIP.webm', 'CAPITOL.webm', G]}
build(dur=55.6, merge=MERGE, beats=B, plate_len=PLATE_LEN, channel='PX', finance=True,
      notice='EDUCATIONAL ONLY. NOT FINANCIAL ADVICE. SOURCES BELOW', look='mission')
