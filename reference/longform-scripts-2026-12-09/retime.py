import re, glob, sys
WPM = 166
def ts(s): m, x = s.split(':'); return int(m)*60+int(x)
def fmt(t): t=int(round(t)); return '%d:%02d' % (t//60, t%60)
for p in sorted(glob.glob(sys.argv[1] + '/*.md')):
    if p.endswith('README.md'): continue
    s = open(p).read()
    head, rest = s.split('## SCRIPT', 1)
    body, tail = rest.split('## FACT TABLE', 1)
    old, new, words = [], [], 0
    for line in body.split('\n'):
        m = re.match(r'### (\d+:\d\d) · ', line)
        if m:
            old.append(ts(m.group(1))); new.append(words / WPM * 60); continue
        if line.startswith('[VISUAL') or line.startswith('[On-screen') or line.startswith('#'): continue
        words += len(re.sub(r'^\[CTA[^\]]*\]', '', line).split())
    assert old == sorted(old), (p, old)
    xs, ys = old + [max(old) + 60], new + [words / WPM * 60]
    def remap(t):
        for i in range(len(xs)-1):
            if xs[i] <= t <= xs[i+1]:
                return ys[i] + (t-xs[i]) * (ys[i+1]-ys[i]) / max(1, xs[i+1]-xs[i])
        return ys[-1]
    def sub(m):
        t = ts(m.group(0)); return fmt(ys[xs.index(t)]) if t in xs else fmt(remap(t))
    head2 = re.sub(r'(?<![\d.])\d{1,2}:\d\d(?![\d])', sub, head)
    body2 = re.sub(r'(?<=### )\d+:\d\d', sub, body)
    head2 = re.sub(r'~[\d.]+ min, ~[\d,]+ words', '~%.1f min, ~%s words' % (words / WPM, format(words, ',')), head2, count=1)
    open(p, 'w').write(head2 + '## SCRIPT' + body2 + '## FACT TABLE' + tail)
    print('%-32s %5d words  %.2f min  chapters %s' % (p.split('/')[-1], words, words / WPM, ' '.join(fmt(y) for y in ys[:-1])))
