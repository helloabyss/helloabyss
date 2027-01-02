// covertitle.js <in.jpg> <out.jpg> "<LINE|LINE>" [top_px=1380] [subtitle] [size_px=150] [brand=1 adds logo + wordmark] [title colour] [accent colour: a copy of the title peeking out behind it, e.g. "#c8ff3c" green]
// Adds the channel's Pricedown title (white, thick black outline, hard black drop) to a finished 1080x1920 cover,
// e.g. on top of a msgcover.js "message over the moment" cover. Owner, 31 Dec: "you keep leaving the title off".
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [inp, out, title, top, sub, size, brand, tcolor, accent] = process.argv.slice(2);
const font = 'data:font/ttf;base64,' + fs.readFileSync('/root/.thumbkit/fonts/PricedownBl-Regular.ttf').toString('base64');
const LOGO = 'data:image/png;base64,' + fs.readFileSync('/root/.thumbkit/gta6-logo.png').toString('base64');
const img = 'data:image/jpeg;base64,' + fs.readFileSync(inp).toString('base64');
const lines = title.toUpperCase().split('|').map(l => `<div>${l}</div>`).join('');
const html = `<html><head><style>
@font-face{font-family:PD;src:url('${font}')}
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@700&display=swap');
body{margin:0;width:1080px;height:1920px;background:url('${img}') 0 0/1080px 1920px}
#t{position:absolute;left:40px;right:40px;top:${top || 1380}px;text-align:center;font-family:PD;font-size:${size || 150}px;
line-height:.92;color:${tcolor || "#fff"};-webkit-text-stroke:14px #0b0b10;paint-order:stroke fill;text-shadow:10px 12px 0 #0b0b10;letter-spacing:2px}
#s{margin-top:14px;font-family:Oswald,sans-serif;font-weight:700;font-size:46px;color:#1fd6ff;letter-spacing:3px;
-webkit-text-stroke:8px #0b0b10;paint-order:stroke fill;text-shadow:5px 6px 0 #0b0b10;line-height:1.1}
#ta{position:absolute;left:40px;right:40px;top:${top || 1380}px;text-align:center;font-family:PD;font-size:${size || 150}px;line-height:.92;letter-spacing:2px;color:${accent};-webkit-text-stroke:14px ${accent};transform:translate(-13px,-5px)}
#logo{position:absolute;right:52px;top:60px;width:190px}
#wm{position:absolute;left:60px;bottom:150px;color:#fff;font:italic 900 40px Poppins;letter-spacing:1px;text-shadow:0 3px 10px #000}
#wm:after{content:'';display:block;width:120px;height:7px;background:#ff3fbf;margin-top:10px}
</style><link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@1,900&display=swap" rel="stylesheet"></head><body>${brand ? '<img id=logo src="' + LOGO + '"><div id=wm>LATE TO VICE</div>' : ''}${accent ? `<div id=ta>${lines}</div>` : ''}<div id=t>${lines}${sub ? `<div id=s>${sub.toUpperCase()}</div>` : ''}</div></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.waitForTimeout(700);
  await p.screenshot({ path: out, type: 'jpeg', quality: 93 }); await b.close(); })();
