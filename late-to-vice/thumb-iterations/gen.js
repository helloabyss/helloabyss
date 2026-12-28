const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const FONTS='https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Archivo+Black&family=Bungee&family=Oswald:wght@700&family=Poppins:ital,wght@1,900&family=Kaushan+Script&family=Russo+One&display=block';
const N='#150a2e',P='#ff3fbf',C='#1fd6ff',Y='#ffb347';
const it=[
 // id, font css, size, placement css, colour css, transform
 ['1 Anton · top · yellow',"'Anton'",112,'left:0;right:0;top:34px;text-align:center',`color:${Y};-webkit-text-stroke:3px ${N};text-shadow:6px 6px 0 ${N}`,'none'],
 ['2 Bebas · left · white+pink',"'Bebas Neue'",150,'left:56px;top:60px;text-align:left;width:560px',`color:#fff;text-shadow:7px 7px 0 ${P}`,'none'],
 ['3 Archivo Black · bottom · pink+cyan',"'Archivo Black'",84,'left:56px;bottom:110px;text-align:left',`color:${P};text-shadow:5px 5px 0 ${C}, 0 0 24px rgba(21,10,46,.8)`,'none'],
 ['4 Bungee · top · cyan on purple bar',"'Bungee'",70,'left:0;right:0;top:44px;text-align:center',`color:${C};`,'bar'],
 ['5 Oswald · right · yellow',"'Oswald'",120,'right:60px;top:70px;text-align:right;width:600px',`color:${Y};text-shadow:0 4px 0 ${N}, 0 0 30px rgba(21,10,46,.9)`,'none'],
 ['6 Script + block · top',"'Kaushan Script'",96,'left:0;right:0;top:20px;text-align:center',`color:${P};text-shadow:4px 4px 0 ${N}`,'script'],
 ['7 Russo One · tilted · white+purple',"'Russo One'",96,'left:56px;top:70px;text-align:left',`color:#fff;-webkit-text-stroke:2px ${N};text-shadow:6px 6px 0 ${N}`,'tilt'],
 ['8 Anton · left · pink on white tag',"'Anton'",104,'left:56px;top:56px;text-align:left',`color:${P};`,'tag'],
];
const sets={rare:['RARE CAR','GUIDE','The tracker trap'], jvl:['JASON','VS LUCIA','Who earns more?']};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:720}});
for(const [k,[l1,l2,sub]] of Object.entries(sets)){ for(let i=0;i<it.length;i++){ let [id,font,size,place,col,mode]=it[i]; if(k==='rare'&&/left:56px/.test(place)){place=place.replace('left:56px','right:56px').replace('text-align:left','text-align:right');}
 let title;
 if(mode==='bar') title=`<div style="display:inline-block;background:${N};padding:14px 34px 10px;transform:skew(-8deg);box-shadow:8px 8px 0 ${P}"><div style="font-size:${size}px;line-height:1;${col}">${l1} ${l2}</div><div style="font-family:'Oswald';font-size:30px;color:${Y};letter-spacing:.12em;margin-top:6px">${sub.toUpperCase()}</div></div>`;
 else if(mode==='script') title=`<div style="font-family:'Anton';font-size:118px;line-height:.95;color:${Y};-webkit-text-stroke:3px ${N};text-shadow:6px 6px 0 ${N}">${l1} ${l2}</div><div style="font-size:${size}px;line-height:1.1;${col};transform:rotate(-5deg);margin-top:4px;text-transform:none">${sub}</div>`;
 else if(mode==='tag') title=`<div style="display:inline-block;background:#fff;padding:6px 22px 2px;transform:rotate(-2deg);box-shadow:8px 8px 0 ${N}"><div style="font-size:${size}px;line-height:1;${col}">${l1}<br>${l2}</div></div><div style="font-family:'Oswald';font-size:34px;color:#fff;letter-spacing:.1em;margin-top:18px;text-shadow:0 0 6px ${N},0 0 14px ${N},0 3px 0 ${N}">${sub.toUpperCase()}</div>`;
 else title=`<div style="font-size:${size}px;line-height:.95;${col};${mode==='tilt'?('transform:rotate(-5deg);transform-origin:'+(k==='rare'?'right':'left')):''}">${l1}<br>${l2}</div><div style="font-family:'Oswald';font-size:${Math.round(size*.3)}px;color:${mode==='tilt'?Y:C};letter-spacing:.1em;margin-top:12px;text-shadow:0 0 6px ${N},0 0 14px ${N},0 3px 0 ${N}">${sub.toUpperCase()}</div>`;
 const html=`<html><head><link href="${FONTS}" rel="stylesheet"><style>body{margin:0;width:1280px;height:720px;position:relative;overflow:hidden}
 #t{position:absolute;${place};font-family:${font};text-transform:uppercase}
 #wm{position:absolute;left:44px;top:640px;font:italic 900 26px Poppins;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.6)}#wm i{display:block;height:4px;width:62%;margin-top:6px;background:${P};border-radius:3px}
 #id{position:absolute;right:10px;bottom:8px;font:700 22px Oswald;color:#fff;background:rgba(0,0,0,.6);padding:2px 10px}</style></head>
 <body><img src="file://${path.resolve(k+'.png')}" style="position:absolute;inset:0;width:1280px;height:720px"><div id="t">${title}</div><div id="wm">LATE TO VICE<i></i></div><div id="id">${id}</div></body></html>`;
 fs.writeFileSync('t.html',html); await pg.goto('file://'+path.resolve('t.html')); await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(300);
 await pg.screenshot({path:`${k}-${i+1}.jpg`,quality:90,type:'jpeg'}); }}
await b.close();})();
