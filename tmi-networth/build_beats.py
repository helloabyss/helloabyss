#!/usr/bin/env python3
"""tmi-networth: "Average net worth is $1.24 million. The typical family has $215,900."
Plates chosen by the clip-scout rules (CLIPS.md): each one acts out its line."""
import sys; sys.path.insert(0, '../engine')
from beatsheet import build

MERGE = [(0, 6, '$1.24 million.'), (15, 1, 'Fed.'), (18, 1, 'family?'), (19, 6, '$215,900.'),
         (26, 1, 'survey.'), (28, 1, 'year.'), (36, 1, 'typical.'), (45, 1, 'up.'),
         (47, 1, 'median,'), (52, 1, 'middle,'), (54, 1, 'moves.'), (59, 1, 'growing.'),
         (61, 3, '2022,'), (70, 4, '$3,800'), (75, 4, '$1,700.'), (83, 1, 'yourself,'),
         (86, 1, 'average.'), (89, 1, 'median.')]
BAR = {'type': 'bar', 'y': 800, 'a': 1240000, 'b': 215900, 'max': 1240000,
       'la': 'AVERAGE', 'lb': 'MEDIAN'}
B = [
    (0.0,    'MAN.webm',   'fullbleed', '$1.24M', 'AVERAGE NET WORTH', {'heroSize': 200, 'heroInstant': True}),
    (3.029,  'MAN.webm',   'full',      '$1.24M', 'AVERAGE FAMILY · FED SURVEY', {'heroSize': 200}),
    (6.485,  'SUB.webm',   'card',      'TYPICAL FAMILY?', 'AND THE', {'heroSize': 140}),
    (7.723,  'SUB.webm',   'full',      '$215,900', 'MEDIAN NET WORTH', {'heroSize': 190, 'mid': BAR}),
    (10.069, 'SUB.webm',   'band',      'SAME SURVEY', None, {'heroSize': 150, 'bandY': 760}),
    (12.203, 'SCALE.webm', 'versus',    None, None, {'vs': {'la': 'AVERAGE', 'va': '$1.24M', 'lb': 'MEDIAN', 'vb': '$216K'}}),
    (14.79,  'RICH.webm',  'full',      'PULLED UP', 'BY A FEW RICH FAMILIES', {'heroSize': 170}),
    (17.777, 'ROWS.webm',  'topper',    'THE MIDDLE', 'THE MEDIAN IS', {'heroSize': 160}),
    (19.868, 'ROWS.webm',  'band',      'BARELY MOVES', None, {'heroSize': 140, 'bandY': 760}),
    (21.148, 'RICH.webm',  'band',      'GAP GROWING', None, {'heroSize': 150, 'bandY': 760}),
    (22.624, 'BILLS.webm', 'versus',    None, None, {'vs': {'la': 'BOTTOM 25% · 2022', 'va': '$3,800', 'lb': '2025', 'vb': '$1,700'}}),
    (29.366, 'CROWD.webm', 'topper',    'USE THE MEDIAN', 'WHEN YOU COMPARE', {'heroSize': 150}),
    (32.054, 'CROWD.webm', 'fullbleed', '$215,900', 'COMPARE TO THIS', {'heroSize': 180}),
]
PLATE_LEN = {'MAN.webm': 10, 'SUB.webm': 10, 'SCALE.webm': 5.2, 'RICH.webm': 10, 'ROWS.webm': 10,
             'BILLS.webm': 10, 'CROWD.webm': 10}
HOST = {'x': 1040, 'y': 1000, 'h': 380, 'anchor': 'right', 'warm': True,
        'poses': [[0.0, 'nb-bust-idle'], [6.485, 'nb-bust-point-right'], [12.203, 'nb-bust-shock'],
                  [14.79, 'nb-bust-skeptical'], [29.366, 'nb-bust-point-right'], [32.054, 'nb-bust-idle']]}
build(dur=33.463, merge=MERGE, beats=B, plate_len=PLATE_LEN, channel='TMI',
      notice='EDUCATIONAL ONLY · NOT FINANCIAL ADVICE', host=HOST)
