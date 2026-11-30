#!/usr/bin/env python3
"""tmi-4pct: "The 4% rule's inventor now says 4.7%. Morningstar says 3.9%."
Plates chosen by the clip-scout rules (CLIPS.md): each one acts out its line."""
import sys; sys.path.insert(0, '../engine')
from beatsheet import build

MERGE = [(0, 4, '$47,000.'), (11, 2, '4%'), (17, 1, '$1M'), (22, 1, 'year.'), (29, 4, '4.7%'),
         (34, 1, 'year.'), (38, 3, '2026?'), (41, 3, '3.9%.'), (44, 3, '$39,000.'), (49, 1, 'dollars.'),
         (51, 3, '$8,000'), (54, 1, 'gap.'), (57, 1, 'catch.'), (61, 1, 'questions.'), (66, 1, 'case,'),
         (73, 2, 'tax-free'), (75, 1, 'account.'), (78, 4, '30-50%'), (83, 1, 'stocks.'),
         (89, 1, 'number,'), (93, 1, 'mix.')]
BAR = {'type': 'bar', 'y': 800, 'a': 47000, 'b': 39000, 'max': 47000,
       'la': 'BENGEN 4.7%', 'lb': 'MORNINGSTAR 3.9%'}
B = [
    (0.0,    'BEACH.webm', 'fullbleed', '$47,000', 'A YEAR FROM $1M', {'heroSize': 200, 'heroInstant': True}),
    (2.347,  'BEACH.webm', 'full',      '$47,000', "THE 4% RULE'S INVENTOR, NOW", {'heroSize': 200}),
    (6.315,  'BOOK.webm',  'card',      'EVERY YEAR', 'FROM A $1M PORTFOLIO', {'heroSize': 150}),
    (7.595,  'BOOK.webm',  'topper',    '4.7%', 'BENGEN RAISED IT TO', {'heroSize': 220}),
    (11.168, 'BOOK.webm',  'card',      'MORNINGSTAR?', 'AND FOR 2026', {'heroSize': 130}),
    (13.472, 'MIX.webm',   'full',      '3.9%', 'MORNINGSTAR · 2026', {'heroSize': 210, 'mid': BAR}),
    (16.203, 'SCALE.webm', 'versus',    None, None, {'vs': {'la': 'BENGEN', 'va': '$47K', 'lb': 'MORNINGSTAR', 'vb': '$39K'}}),
    (17.696, 'SCALE.webm', 'band',      '$8,000 GAP', None, {'heroSize': 150, 'bandY': 760}),
    (19.744, 'ROAD.webm',  'fullbleed', 'THE CATCH', None, {'heroSize': 170}),
    (20.768, 'ROAD.webm',  'topper',    'DIFFERENT QUESTIONS', "THEY'RE ANSWERING", {'heroSize': 120}),
    (22.752, 'STORM.webm', 'full',      'WORST CASE', 'BENGEN · TAX-FREE MIX', {'heroSize': 160}),
    (27.189, 'SCALE.webm', 'full',      '30-50%', 'MORNINGSTAR · IN STOCKS', {'heroSize': 200}),
    (30.389, 'MIX.webm',   'topper',    'YOUR OWN MIX', 'CHECK', {'heroSize': 150}),
]
PLATE_LEN = {'BEACH.webm': 10, 'BOOK.webm': 10, 'MIX.webm': 9.6, 'SCALE.webm': 5.2,
             'ROAD.webm': 10, 'STORM.webm': 8.9}
HOST = {'x': 1040, 'y': 1000, 'h': 380, 'anchor': 'right', 'warm': True,
        'poses': [[0.0, 'nb-bust-idle'], [7.595, 'nb-bust-point-right'], [16.203, 'nb-bust-shock'],
                  [19.744, 'nb-bust-skeptical'], [30.389, 'nb-bust-point-right']]}
build(dur=33.123, merge=MERGE, beats=B, plate_len=PLATE_LEN, channel='TMI',
      notice='EDUCATIONAL ONLY · NOT FINANCIAL ADVICE', host=HOST)
