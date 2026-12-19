import chromium from '@sparticuz/chromium';import puppeteer from 'puppeteer-core';import fs from 'fs';
// usage: node scripts/shots.mjs file.html out.png "js to call per shot as JSON list of [expr]" 
const [file,outPrefix,list]=process.argv.slice(2);const shots=JSON.parse(list);
const b=await puppeteer.launch({args:[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],executablePath:await chromium.executablePath(),headless:'shell'});
const p=await b.newPage();await p.setViewport({width:540,height:960,deviceScaleFactor:1});
p.on('console',m=>{const t=m.text();if(!t.includes('GPU stall')&&!t.includes('swiftshader'))console.log('[page]',t.slice(0,300))});p.on('pageerror',e=>console.log('[pageerror]',String(e).slice(0,500)));
await p.goto('file://'+process.cwd()+'/'+file,{waitUntil:'load'});
await p.waitForFunction('window.ready===true',{timeout:120000});
let i=0;for(const s of shots){const t0=Date.now();await p.evaluate(s);const el=await p.$('body');await p.screenshot({path:`${outPrefix}${i++}.png`});console.log('shot',i-1,(Date.now()-t0)+'ms');}
await b.close();
