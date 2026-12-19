import esbuild from 'esbuild';import fs from 'fs';
const entry=process.argv[2]||'src/main.js',out=process.argv[3]||'output/explainer.html';
fs.mkdirSync('output',{recursive:true});
const r=await esbuild.build({entryPoints:[entry],bundle:true,minify:false,write:false,format:'iife',loader:{'.json':'json'}});
const js=r.outputFiles[0].text.replace(/<\/script>/g,'<\\/script>');
let b64=(p)=>fs.existsSync(p)?fs.readFileSync(p).toString('base64'):'';
const pre=`window.__ASSETS={voice:"${b64('assets/audio/voice.mp3')}",bed:"${b64('assets/audio/bed.mp3')}",fontTe:"${b64('node_modules/@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-600-normal.woff2')}",fontLa:"${b64('node_modules/@fontsource/noto-sans-telugu/files/noto-sans-telugu-latin-600-normal.woff2')}"};`;
fs.writeFileSync(out,`<!doctype html><html lang="te"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hydroelectric Power Plant</title></head><body style="margin:0;background:#000">\n<script>${pre}</script>\n<script>${js}</script></body></html>`);
console.log('built',out,(fs.statSync(out).size/1e6).toFixed(2)+'MB');
