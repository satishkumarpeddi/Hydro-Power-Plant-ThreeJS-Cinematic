import chromium from '@sparticuz/chromium';import puppeteer from 'puppeteer-core';
// usage: node scripts/frames.mjs output/explainer.html outdir "t1,t2,..."  (renders 960x540 stills at narration times)
const [file,out,ts]=process.argv.slice(2);
const b=await puppeteer.launch({args:[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],executablePath:await chromium.executablePath(),headless:'shell'});
const p=await b.newPage();await p.setViewport({width:540,height:960});
p.on('console',m=>{const t=m.text();if(!/GPU stall|swiftshader/.test(t))console.log('[page]',t.slice(0,300))});p.on('pageerror',e=>console.log('[pageerror]',String(e).slice(0,600)));
await p.goto('file://'+process.cwd()+'/'+file+'?render',{waitUntil:'load'});await p.waitForFunction('window.ready===true',{timeout:180000});
for(const t of ts.split(',')){const t0=Date.now();await p.evaluate(`window.seek(${t})`);await p.screenshot({path:`${out}/f_${t}.png`});console.log('t',t,Date.now()-t0,'ms');}
await b.close();
