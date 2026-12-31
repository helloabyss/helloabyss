// msgcover.js <plate.png 1080x1920> <avatar.png> <name> <text (HTML, <br> ok)> <out.jpg> [card top px, default 330]
// "Message over the moment" cover: a real game line in a notification-style card over a full-bleed action frame.
// Logo (/root/.thumbkit/gta6-logo.png, outside the repo) top-right, LATE TO VICE wordmark bottom-left.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [plate, avatar, who, txt, out, top] = process.argv.slice(2);
const u = f => 'file://' + path.resolve(f);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=Poppins:ital,wght@1,900&display=swap" rel="stylesheet"><style>
 body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000;font-family:Inter,sans-serif}
 #bg{position:absolute;inset:0;background:url('${u(plate)}') center/cover}
 #vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(0,0,0,0) 55%,rgba(0,0,0,.45) 100%)}
 #msg{position:absolute;left:60px;top:${top || 330}px;width:880px;display:flex;gap:30px;align-items:center;background:rgba(32,32,38,.93);border-radius:34px;padding:34px 40px;box-shadow:0 18px 60px rgba(0,0,0,.55)}
 #msg img{width:132px;height:132px;border-radius:50%;flex:none;border:4px solid rgba(255,255,255,.15)}
 #who{color:#fff;font-weight:800;font-size:50px;line-height:1.05}
 #txt{color:#f1f1f4;font-weight:500;font-size:62px;line-height:1.14;margin-top:6px}
 #txt b{font-weight:800;font-size:76px}
 #logo{position:absolute;right:52px;top:60px;width:190px}
 #wm{position:absolute;left:60px;bottom:150px;color:#fff;font:italic 900 40px Poppins;letter-spacing:1px}
 #wm:after{content:'';display:block;width:120px;height:7px;background:#ff3fbf;margin-top:10px}
 </style></head><body><div id=bg></div><div id=vig></div><img id=logo src="file:///root/.thumbkit/gta6-logo.png">
 <div id=msg><img src="${u(avatar)}"><div><div id=who>${who}</div><div id=txt>${txt}</div></div></div><div id=wm>LATE TO VICE</div></body></html>`;
  const tmp = out + '.html'; fs.writeFileSync(tmp, html); await p.goto('file://' + path.resolve(tmp)); await p.waitForTimeout(1500);
  await p.screenshot({ path: out, type: 'jpeg', quality: 92 }); fs.unlinkSync(tmp); await b.close(); console.log('wrote', out);
})();
