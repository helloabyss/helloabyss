// Renders video.html frame by frame to an MP4 (1080x1920, 30fps) with vo.mp3 muxed in.
// Background footage: drop a clip named after its slot into clips/ (e.g. clips/flush-poster.mp4).
// Any format ffmpeg reads works. Optional trim: clips/<name>.txt containing a start time in seconds.
// Usage: node render.js <frames-dir> <out.mp4>
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const FPS = 30;
const framesDir = path.resolve(process.argv[2] || 'frames');
const out = path.resolve(process.argv[3] || 'late-to-vice-side-quests.mp4');
const clipsDir = path.join(__dirname, 'clips');

(async () => {
  fs.mkdirSync(framesDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, 'video.html'));
  await page.evaluate(() => document.fonts.ready);

  // Turn each clip into 1080x1920 JPEG frames (cropped to fill), so no browser codec is needed.
  const files = fs.existsSync(clipsDir) ? fs.readdirSync(clipsDir) : [];
  for (const { name, dur } of await page.evaluate(() => window.clipNames())) {
    const file = files.find(f => path.parse(f).name === name && !f.endsWith('.txt') && !f.endsWith('.md'));
    if (!file) continue;
    const startFile = path.join(clipsDir, name + '.txt');
    const start = fs.existsSync(startFile) ? fs.readFileSync(startFile, 'utf8').trim() : '0';
    const dir = path.join(framesDir, '_clips', name);
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', start, '-t', String(dur + 0.5), '-i', path.join(clipsDir, file),
      '-vf', `fps=${FPS},scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920`, '-q:v', '3', '-an', path.join(dir, '%05d.jpg')]);
    const count = fs.readdirSync(dir).length;
    await page.evaluate(([n, d, c]) => window.setClip(n, d, c), [name, 'file://' + dir, count]);
    console.log('clip', name, '<-', file, count, 'frames');
  }
  await page.waitForTimeout(500);

  const duration = await page.evaluate(() => window.DURATION);
  const total = Math.round(duration * FPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate(t => window.render(t), i / FPS);
    await page.screenshot({ path: path.join(framesDir, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(framesDir, 'f%05d.jpg'),
    '-i', path.join(__dirname, 'vo.mp3'), '-af', 'apad', '-shortest',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-movflags', '+faststart', out]);
  console.log('wrote', out, total, 'frames');
})();
