import json, re, sys, os, markdown
D = os.path.dirname(os.path.abspath(__file__))
META = [('px-a', 'PX-A-move-37.md', 'PARADOCS10X', 'Move 37'),
        ('px-b', 'PX-B-euv-machine.md', 'PARADOCS10X', 'The EUV machine'),
        ('px-c', 'PX-C-xz-backdoor.md', 'PARADOCS10X', 'The xz backdoor'),
        ('px-d', 'PX-D-attention-paper.md', 'PARADOCS10X', 'The paper behind ChatGPT'),
        ('tmi-a', 'TMI-A-janitor-millionaire.md', 'The Meticulous Investor', 'The janitor millionaire'),
        ('tmi-b', 'TMI-B-lottery-winners.md', 'The Meticulous Investor', 'Lottery winners'),
        ('tmi-c', 'TMI-C-index-fund-40-percent.md', 'The Meticulous Investor', '40% in ten stocks'),
        ('tmi-d', 'TMI-D-saylor-bitcoin-mstr.md', 'The Meticulous Investor', 'Saylor, bitcoin, MSTR'),
        ('tmi-e', 'TMI-E-300k-this-market.md', 'The Meticulous Investor', '$300K in 5 years'),
        ('tmi-f', 'TMI-F-minimum-payment-trap.md', 'The Meticulous Investor', 'The minimum payment trap'),
        ('tmi-g', 'TMI-G-social-security.md', 'The Meticulous Investor', 'Is Social Security running out?')]
def ts(s): m, x = s.split(':'); return int(m) * 60 + int(x)
# Optional: --only key1,key2 publishes just those scripts (e.g. the batch being sent to the build team).
ONLY = None
if '--only' in sys.argv:
    ONLY = set(sys.argv[sys.argv.index('--only') + 1].split(','))
out = []
for key, fn, chan, short in META:
    if ONLY and key not in ONLY:
        continue
    md = open(os.path.join(D, fn)).read()
    head, rest = md.split('## SCRIPT', 1)
    body, facts = rest.split('## FACT TABLE', 1)
    title = re.search(r'\*\*Primary title \(A\):\*\* (.+)', md).group(1).strip()
    mins = float(re.search(r'~([\d.]+) min', md.split('\n')[0]).group(1))
    words = re.search(r'~([\d,]+) words', md.split('\n')[0]).group(1)
    chaps, vo = [], []
    for line in body.split('\n'):
        m = re.match(r'### (\d+:\d\d) · (.+)', line)
        if m:
            chaps.append([ts(m.group(1)), m.group(2).strip()]); vo.append('\n[' + m.group(1) + ' ' + m.group(2).strip() + ']'); continue
        if line.startswith('[VISUAL') or line.startswith('[On-screen') or line.startswith('#'): continue
        if line.startswith('[CTA'):
            vo.append(re.sub(r'^\[CTA[^\]]*\]\s*', '', line)); continue
        vo.append(line)
    seo = head.split('## SEO PACKAGE', 1)[1].split('## RETENTION MAP', 1)[0].strip()
    ctas = [c for c in chaps if 'CTA' in body.split('### ')[[i for i, x in enumerate(body.split('### ')) if x.startswith(('%d:%02d' % (c[0] // 60, c[0] % 60)))][0]]] if False else []
    # mark chapters that contain a mid CTA
    secs = re.split(r'\n### ', body)
    cta_at = []
    for s in secs[1:]:
        m = re.match(r'(\d+:\d\d)', s)
        if m and '[CTA, MID' in s: cta_at.append(ts(m.group(1)))
    out.append(dict(key=key, chan=chan, short=short, title=title, mins=mins, words=words, chaps=chaps,
                    cta=cta_at, md=md, html=markdown.markdown(md, extensions=['tables', 'fenced_code']), vo=re.sub(r'\n{3,}', '\n\n', '\n'.join(vo)).strip(), seo=seo))
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False)
print(len(out), [o['mins'] for o in out], [o['cta'] for o in out])
