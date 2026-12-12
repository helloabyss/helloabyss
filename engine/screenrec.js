#!/usr/bin/env node
// screenrec.js -- screen-record a real source page as a portrait b-roll plate.
//
//   node engine/screenrec.js <spec.json> <out-dir> [fps]
//
// Why this exists: stock footage of coin jars and calculators says "money" and
// nothing else. The most relevant clip for a line like "the 401(k) limit is
// $25,500" is the source itself, on screen, with the figure highlighted. That is
// what finance explainers that win do, and it doubles as sourcing.
//
// spec.json is an array of clips:
//   {
//     "name": "IRS1",                  // plate name -> <out-dir>/IRS1.webm
//     "url": "https://... or file://", // the page
//     "focus": "$25,500",              // text that MUST be on the page (gate)
//     "highlight": "$25,500",          // phrase to mark (defaults to focus)
//     "move": "push",                  // push | pull | scroll | pan
//     "dur": 4.5,                      // seconds
//     "hide": [".promo"],              // extra selectors to remove
//     "keepImages": false,             // default false: images hidden (no logos)
//     "waitFor": "article"             // optional selector to wait for
//   }
//
// It is deterministic: the camera (scroll, zoom, marker sweep) is a pure function
// of time, applied per frame and screenshotted, exactly like engine/reel.js. A
// live screen capture drops frames and stutters; this cannot.
//
// HARD GATE: if `focus` is not found in the page's visible text, the clip is NOT
// recorded and the run exits non-zero. A clip that claims a figure the page does
// not show is a fabricated source. Every capture writes provenance (URL, time,
// the exact sentence around the figure) to <out-dir>/clips.json for numbers.md.
//
// Channel rules enforced here: no logos (images, header, nav and anything named
// *logo* are removed unless keepImages is set), no faces (images off by default),
// and the frame is cropped to the text body, so masthead branding is out of shot.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const [SPEC_F, OUT_DIR, FPS_ARG] = process.argv.slice(2);
if (!SPEC_F || !OUT_DIR) {
  console.error('usage: node engine/screenrec.js <spec.json> <out-dir> [fps]');
  process.exit(2);
}
const FPS = +(FPS_ARG || 30);
const W = 540, H = 960, DPR = 2;          // phone layout, rendered at 1080x1920
const FF = (() => {
  const d = '/usr/local/lib/python3.11/dist-packages/imageio_ffmpeg/binaries';
  try {
    const f = fs.readdirSync(d).filter(x => x.startsWith('ffmpeg-linux')).sort().pop();
    if (f) return path.join(d, f);
  } catch (e) {}
  return 'ffmpeg';
})();
const GRADE = 'eq=brightness=0.02:saturation=0.9:contrast=1.04,' +
              'colorbalance=rm=0.06:gm=0.01:bm=-0.05:rh=0.05:bh=-0.04';

const CLUTTER = [
  'header', 'nav', 'footer', 'aside', '[role=banner]', '[role=navigation]',
  '[class*=cookie i]', '[id*=cookie i]', '[class*=consent i]', '[id*=consent i]',
  '[class*=newsletter i]', '[class*=subscribe i]', '[class*=promo i]',
  '[class*=advert i]', '[id*=advert i]', '[class*=social i]', '[class*=share i]',
  '[class*=logo i]', '[id*=logo i]', 'iframe', 'video', 'dialog',
];

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

async function record(browser, clip, outDir) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H },
                                         deviceScaleFactor: DPR });
  const p = await ctx.newPage();
  await p.goto(clip.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  try { await p.waitForLoadState('networkidle', { timeout: 8000 }); } catch (e) {}
  if (clip.waitFor) await p.waitForSelector(clip.waitFor, { timeout: 15000 });

  const hide = CLUTTER.concat(clip.hide || []);
  if (!clip.keepImages) hide.push('img', 'picture', 'svg', 'canvas', 'figure');
  await p.addStyleTag({ content:
    hide.map(s => s + '{display:none!important}').join('\n') + `
    html,body{background:#f4ede2!important;scroll-behavior:auto!important}
    body{color:#1c1714!important;font-size:19px!important;line-height:1.5!important;
         margin:0!important;padding:0 26px!important}
    *{animation:none!important;transition:none!important}
    mark.sr-mark{color:inherit;padding:0 .08em;border-radius:3px;
      background:linear-gradient(90deg,#e8a33a 0 var(--p,0%),transparent var(--p,0%));
      box-decoration-break:clone;-webkit-box-decoration-break:clone}
    #sr-vig{position:fixed;inset:0;pointer-events:none;z-index:2147483647;
      background:radial-gradient(ellipse 85% 40% at 50% 45%,transparent 45%,rgba(28,18,12,.55))}`});

  // Find the focus text, wrap the highlight phrase, and report where it is.
  const found = await p.evaluate(({ focus, highlight }) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const el = node.parentElement;
      if (!el || !el.offsetParent) continue;               // not visible
      const i = node.data.indexOf(highlight);
      if (i < 0 || !node.data.includes(focus) && !el.textContent.includes(focus)) continue;
      const r = document.createRange();
      r.setStart(node, i); r.setEnd(node, i + highlight.length);
      const m = document.createElement('mark');
      m.className = 'sr-mark';
      r.surroundContents(m);
      const v = document.createElement('div'); v.id = 'sr-vig';
      document.documentElement.appendChild(v);   // outside the transformed body
      const block = el.closest('tr') || el.closest('p,li,td,h1,h2,h3,h4,blockquote,div') || el;
      return { context: block.textContent.replace(/\s+/g, ' ').trim().slice(0, 400) };
    }
    return null;
  }, { focus: clip.focus, highlight: clip.highlight || clip.focus });

  if (!found) {
    await ctx.close();
    throw new Error(`GATE: "${clip.focus}" not visible on ${clip.url} -- not recorded`);
  }

  // Camera. One transform on <body>, locked to the mark: scale about the mark,
  // then translate so the mark lands at the frame's focal point. Scrolling and
  // zooming separately fight each other (the first build parked the figure at
  // the top of frame); a single transform cannot.
  const geo = await p.evaluate(() => {
    window.scrollTo(0, 0);
    const m = document.querySelector('mark.sr-mark').getBoundingClientRect();
    return { y: m.top + m.height / 2, x: m.left + m.width / 2 };
  });
  await p.addStyleTag({ content:
    'html{overflow:hidden!important;height:100%!important}' +
    'body{padding-bottom:2000px!important;will-change:transform}' });
  const dur = clip.dur || 4.5, n = Math.round(dur * FPS);
  const move = clip.move || 'push';
  const FX = W / 2, FY = H * 0.45;                    // focal point
  const tyEnd = FY - geo.y;
  const txEnd = Math.max(-90, Math.min(90, FX - geo.x));
  const tyStart = move === 'scroll' ? tyEnd + H * 0.8 : tyEnd;

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'srec-'));
  for (let f = 0; f < n; f++) {
    const t = f / FPS, u = t / dur;
    const a = ease(Math.min(1, u / 0.55));             // camera arrives at 55%
    const ty = tyStart + (tyEnd - tyStart) * a;
    const pan = move === 'pan' ? (0.5 - u) * 70 : 0;
    const tx = txEnd * (move === 'scroll' ? a : 1) + pan;
    const z = move === 'push' ? 1 + 0.3 * ease(u)
            : move === 'pull' ? 1.3 - 0.3 * ease(u) : 1.08;
    // Marker sweeps in once the camera has arrived: 35%..55% of the clip.
    const hp = Math.max(0, Math.min(1, (u - 0.35) / 0.2)) * 100;
    await p.evaluate(({ tx, ty, z, hp, gx, gy }) => {
      const b = document.body;
      b.style.transformOrigin = `${gx}px ${gy}px`;
      b.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
      document.querySelector('mark.sr-mark').style.setProperty('--p', hp + '%');
    }, { tx, ty, z, hp, gx: geo.x, gy: geo.y });
    await p.screenshot({ path: path.join(tmp, String(f).padStart(5, '0') + '.jpg'),
                         type: 'jpeg', quality: 92 });
  }
  await ctx.close();

  const webm = path.join(outDir, clip.name + '.webm');
  const r = spawnSync(FF, ['-nostdin', '-v', 'error', '-y', '-framerate', String(FPS),
    '-i', path.join(tmp, '%05d.jpg'), '-vf', `scale=1080:1920,${GRADE}`,
    '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', '-row-mt', '1', '-speed', '4',
    '-pix_fmt', 'yuv420p', webm], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (r.status !== 0) throw new Error('ffmpeg failed for ' + clip.name);
  return { name: clip.name, url: clip.url, focus: clip.focus,
           highlight: clip.highlight || clip.focus, move, dur,
           captured_at: new Date().toISOString(), context: found.context,
           file: path.relative(process.cwd(), webm) };
}

(async () => {
  const spec = JSON.parse(fs.readFileSync(SPEC_F, 'utf8'));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const logF = path.join(OUT_DIR, 'clips.json');
  const log = fs.existsSync(logF) ? JSON.parse(fs.readFileSync(logF, 'utf8')) : [];
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  let failed = 0;
  for (const clip of spec) {
    try {
      const rec = await record(b, clip, OUT_DIR);
      const i = log.findIndex(x => x.name === rec.name);
      if (i >= 0) log[i] = rec; else log.push(rec);
      console.log(`REC  ${rec.name}  ${rec.dur}s ${rec.move}  "${rec.highlight}"  <- ${rec.url}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${clip.name}  ${e.message.split('\n')[0]}`);
    }
  }
  await b.close();
  fs.writeFileSync(logF, JSON.stringify(log, null, 1));
  console.log(`provenance: ${logF}`);
  process.exit(failed ? 1 : 0);
})();
