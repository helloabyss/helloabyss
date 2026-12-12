#!/usr/bin/env python3
"""Build SHORTS.md + shorts.json for the Shorts binder page from shorts_data.py.
   python3 reference/shorts-binder-2026-12-09/build.py"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from shorts_data import SHORTS, LONGFORMS, PX_STRIP, TMI_CARD
WPM = 170   # measured: PX voice, px-nvidia-11days (158 words / 55.6s)
DISC = re.search(r'^Disclaimer: .+$', open(os.path.join(HERE, '../../DISCLAIMER.md')).read(), re.M).group(0)
NAMED = 'All statements about named people and companies are drawn from the public record, with sources linked in the full video.'
out, md = [], ['# Shorts binder — companions to the 2026-12-09 long-form documentaries', '',
  'Three Shorts per film, each one verified moment cut from it. Every fact cites a row of the parent film\'s fact',
  'table; nothing new is asserted here. Shape: a named thing, one hard number, and the cost it hides, under ~40s.',
  'Close every Short on the film via YouTube\'s **Related video** link (set it in Studio when uploading).', '']
for s in SHORTS:
    lf = next(l for l in LONGFORMS if l['key'] == s['parent'])
    w = len(s['vo'].split()); sec = w / WPM * 60
    tmi = lf['chan'].startswith('The Meticulous')
    assert sec <= 42, (s['id'], sec)
    for b in s['beats']:
        assert len(b[1].split()) <= 8, (s['id'], b[1])
    desc = [s['hook'], '', 'Full documentary: ' + lf['film'] + ' (linked as the Related video on this Short).', '']
    if tmi:
        desc += [NAMED, '', DISC, '']
    else:
        desc += ['Sources are listed in full in the documentary\'s description.', '']
    desc += [s['pinned'], '', s['hashtags']]
    compliance = ('On screen frames 0–4s and on the end card: "%s". Full DISCLAIMER.md text in the description (included below).' % TMI_CARD
                  if tmi else 'No financial disclaimer (no ticker or valuation). Sourcing strip on frame: "%s".' % PX_STRIP)
    d = dict(s, film=lf['film'], chan=lf['chan'], words=w, secs=round(sec, 1), desc='\n'.join(desc), compliance=compliance,
             beats=[{'t': b[0], 'text': b[1], 'visual': b[2]} for b in s['beats']])
    out.append(d)
    md += ['---', '', '## %s · %s' % (s['id'], s['title']), '',
           '**Parent film:** %s  ' % lf['film'], '**Slot:** %s  ' % s['role'],
           '**Runtime:** ~%.0fs (%d words at %d wpm)  ' % (sec, w, WPM),
           '**Cover text:** %s  ' % ' / '.join(s['cover']), '**Compliance:** %s' % compliance, '',
           '**Hook (first 2s):** %s' % s['hook'], '', '### Voiceover', '', s['vo'], '',
           '### Beats', '', '| t (s) | On screen (≤8 words) | Visual |', '|---|---|---|']
    md += ['| %s | %s | %s |' % (b[0], b[1] or '—', b[2]) for b in s['beats']]
    md += ['', '**Live mechanism:** ' + s['mechanism'], '',
           '**SEO title:** %s  ' % s['title'], '**Tags:** %s  ' % ', '.join(s['tags']), '**Hashtags:** %s' % s['hashtags'], '',
           '**Description:**', '```', '\n'.join(desc), '```', '',
           '**Pinned comment:** %s  ' % s['pinned'], '**Facts:** %s' % s['facts'], '']
open(os.path.join(HERE, 'SHORTS.md'), 'w').write('\n'.join(md))
json.dump({'films': LONGFORMS, 'shorts': out}, open(os.path.join(HERE, 'shorts.json'), 'w'), ensure_ascii=False)
for d in out: print('%-7s %3d words %5.1fs  %s' % (d['id'], d['words'], d['secs'], d['title']))
