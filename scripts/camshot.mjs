import chromium from '@sparticuz/chromium';import puppeteer from 'puppeteer-core';
// usage: node scripts/camshot.mjs output/explainer.html outdir '[[t,[px,py,pz,lx,ly,lz,fov]],...]'
const [file,out,list]=process.argv.slice(2);const shots=JSON.parse(list);
const b=await puppeteer.launch({args:[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],executablePath:await chromium.executablePath(),headless:'shell'});
const p=await b.newPage();await p.setViewport({width:540,height:960});p.on('pageerror',e=>console.log('[pageerror]',String(e).slice(0,500)));
await p.goto('file://'+process.cwd()+'/'+file+'?render',{waitUntil:'load'});await p.waitForFunction('window.ready===true',{timeout:180000});
let i=0;for(const [t,c] of shots){await p.evaluate(`window.__cam=${JSON.stringify(c)};window.seek(${t})`);await p.screenshot({path:`${out}/c${i++}.png`});}
await b.close();
