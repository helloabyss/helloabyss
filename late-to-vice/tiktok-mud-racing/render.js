// Renders overlay.html to transparent PNG frames, then composites them over the base cut.
// Usage: node render.js <base.mp4> <frames-dir> <out.mp4>
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const FPS = 30;
const [base, framesArg, outArg] = process.argv.slice(2);
const framesDir = path.resolve(framesArg || 'overlay-frames');
const out = path.resolve(outArg || 'late-to-vice-mud-racing.mp4');

(async () => {
  fs.mkdirSync(framesDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, 'overlay.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const total = Math.round(await page.evaluate(() => window.DURATION) * FPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate(t => window.render(t), i / FPS);
    await page.screenshot({ path: path.join(framesDir, `o${String(i).padStart(5, '0')}.png`), omitBackground: true });
  }
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.resolve(base), '-framerate', String(FPS), '-i', path.join(framesDir, 'o%05d.png'),
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[v]', '-map', '[v]', '-map', '0:a',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', out]);
  console.log('wrote', out, total, 'frames');
})();
