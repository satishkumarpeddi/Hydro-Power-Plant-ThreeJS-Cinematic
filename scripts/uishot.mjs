import chromium from '@sparticuz/chromium';import puppeteer from 'puppeteer-core';
const [file,out,t]=process.argv.slice(2);
const b=await puppeteer.launch({args:[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'],executablePath:await chromium.executablePath(),headless:'shell'});
const p=await b.newPage();await p.setViewport({width:1776,height:908});p.on('pageerror',e=>console.log('[pageerror]',String(e).slice(0,500)));p.on('console',m=>{if(m.type()==='error')console.log('[err]',m.text().slice(0,200))});
await p.goto('file://'+process.cwd()+'/'+file,{waitUntil:'load'});await p.waitForFunction('window.ready===true',{timeout:180000});
await p.evaluate(`document.getElementById('go')&&document.getElementById('go').remove();window.seek(${t})`);await new Promise(r=>setTimeout(r,2500));
await p.screenshot({path:out});await b.close();
