#!/usr/bin/env python3
"""Build library/index.html from each shipped video's paste-in.md.

Add a video: put its viewing copy in library/videos/<slug>.mp4 (<=15 MB; the
Artifact host caps binary files there), its poster in library/thumbs/<slug>.jpg,
add a row to VIDEOS, run this, and republish the artifact with both files.
"""
import json, re, html, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
VIDEOS = [  # newest first
    {'slug': 'px-nvidia-11days', 'channel': 'PARADOCS10X', 'tag': 'PX',
     'date': '2026-11-30', 'dur': '0:56', 'gate': 'all pass incl. E1-E3 (V11 waived)', 'thumbs': ['A', 'B'],
     'stale': 'POST BEFORE Thu 3 Dec, 10:00 ET (the Senate hearing). Documentary format. Finance card on frame + full disclaimer in description.'},
    {'slug': 'px-tokens-v2', 'channel': 'PARADOCS10X', 'tag': 'PX',
     'date': '2026-11-30', 'dur': '0:46', 'gate': 'all pass incl. E1-E3 (V11 waived)', 'thumbs': ['A', 'B'],
     'stale': 'Re-cut of px-tokens with score, sound design and live mechanisms. Post ONE of the two. Check the HeyGen music licence before monetising.'},
    {'slug': 'px-tokens', 'channel': 'PARADOCS10X', 'tag': 'PX',
     'date': '2026-11-29', 'dur': '0:46', 'gate': '26/26 (V11 waived)', 'thumbs': ['A', 'B'],
     'stale': 'Re-check the strawberry claim against current models before reposting.'},
    {'slug': 'tmi-4pct', 'channel': 'The Meticulous Investor', 'tag': 'TMI',
     'date': '2026-11-29', 'dur': '0:33', 'gate': '26/26', 'thumbs': ['A', 'B'],
     'stale': 'Morningstar updates its rate each December: re-check for the 2027 figure.'},
    {'slug': 'tmi-networth', 'channel': 'The Meticulous Investor', 'tag': 'TMI',
     'date': '2026-11-29', 'dur': '0:33', 'gate': '26/26', 'thumbs': ['A', 'B'],
     'stale': 'Valid until the next Survey of Consumer Finances (~late 2029).'},
    {'slug': 'tmi-limits-2027', 'channel': 'The Meticulous Investor', 'tag': 'TMI',
     'date': '2026-11-29', 'dur': '0:36', 'gate': '26/26',
     'thumbs': ['A'], 'stale': 'Valid for the 2027 tax year. Re-check when the 2028 limits land (~12 Nov 2027).'},
]

def section(md, name):
    m = re.search(r'^## ' + re.escape(name) + r'\s*\n(.*?)(?=^## |\Z)', md, re.S | re.M)
    if not m: return ''
    body = m.group(1).strip()
    code = re.search(r'```\n?(.*?)```', body, re.S)
    return (code.group(1) if code else body).strip()

rows = []
for v in VIDEOS:
    md = (ROOT / v['slug'] / 'paste-in.md').read_text()
    rows.append(dict(v, title=section(md, 'Title'), desc=section(md, 'Description'),
                     tags=section(md, 'Hashtags'), pin=section(md, 'Pinned comment')))
data = json.dumps(rows, ensure_ascii=False).replace('</', '<\\/')
tpl = (ROOT / 'library' / 'template.html').read_text()
(ROOT / 'library' / 'index.html').write_text(tpl.replace('/*DATA*/[]', data))
print('library/index.html:', len(rows), 'video(s)')
