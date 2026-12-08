// Money glitch explainer: background PNG -> cut.py base -> transparent overlay frames -> composite.
// Usage: node render.js <source.mp4> <work-dir> [out.mp4] [--preview t1,t2,...]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const FPS = 30;
const args = process.argv.slice(2);
const pi = args.indexOf('--preview');
const preview = pi >= 0 ? args.splice(pi, 2)[1].split(',').map(Number) : null;
const [src, workArg, outArg] = args;
const work = path.resolve(workArg);
const out = path.resolve(outArg || path.join(__dirname, 'late-to-vice-glitch-patched.mp4'));
const html = 'file://' + path.join(__dirname, 'overlay.html');

(async () => {
  fs.mkdirSync(path.join(work, 'o'), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });

  await page.goto(html + '?bg=1');
  await page.evaluate(() => document.fonts.ready);
  const bg = path.join(work, 'bg.png');
  await page.screenshot({ path: bg });

  await page.goto(html);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);

  const base = path.join(work, 'base.mp4');
  if (!fs.existsSync(base)) execFileSync('python3', [path.join(__dirname, 'cut.py'), path.resolve(src), bg, path.join(__dirname, 'vo.mp3'), base], { stdio: 'inherit' });

  if (preview) {
    for (const t of preview) {
      const png = path.join(work, `ov_${t}.png`);
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: png, omitBackground: true });
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', base, '-i', png, '-filter_complex', '[0:v][1:v]overlay', '-frames:v', '1', path.join(work, `prev_${t}.jpg`)]);
    }
    await browser.close();
    return console.log('previews in', work);
  }

  const total = Math.round(await page.evaluate(() => window.DURATION) * FPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate(t => window.render(t), i / FPS);
    await page.screenshot({ path: path.join(work, 'o', `o${String(i).padStart(5, '0')}.png`), omitBackground: true });
  }
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', base, '-framerate', String(FPS), '-i', path.join(work, 'o', 'o%05d.png'),
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[v]', '-map', '[v]', '-map', '0:a',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', out]);
  console.log('wrote', out, total, 'frames');
})();
