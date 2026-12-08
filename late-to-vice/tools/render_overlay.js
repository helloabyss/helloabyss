// Playwright side of tools/clipkit.py.
//   node render_overlay.js <overlay.html> <work> --bg               -> work/bg.png
//   node render_overlay.js <overlay.html> <work> --frames           -> work/o/o00000.png ...
//   node render_overlay.js <overlay.html> <work> --preview 1,5 base -> work/prev_<t>.jpg
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const [overlay, work, mode, arg, base] = process.argv.slice(2);
const url = 'file://' + path.resolve(overlay);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(mode === '--bg' ? url + '?bg=1' : url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  if (mode === '--bg') {
    await page.screenshot({ path: path.join(work, 'bg.png') });
  } else if (mode === '--preview') {
    for (const t of arg.split(',').map(Number)) {
      const png = path.join(work, `ov_${t}.png`);
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: png, omitBackground: true });
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', base, '-i', png,
        '-filter_complex', '[0:v][1:v]overlay', '-frames:v', '1', path.join(work, `prev_${t}.jpg`)]);
    }
  } else {
    fs.mkdirSync(path.join(work, 'o'), { recursive: true });
    const total = Math.round(await page.evaluate(() => window.DURATION) * 30);
    for (let i = 0; i < total; i++) {
      await page.evaluate(t => window.render(t), i / 30);
      await page.screenshot({ path: path.join(work, 'o', `o${String(i).padStart(5, '0')}.png`), omitBackground: true });
    }
  }
  await browser.close();
})();
