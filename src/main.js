import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {SKY,buildSky,buildTerrain,buildDam,buildSpill,buildWater} from './world.js';
import {buildPlant,fade,PIPE} from './plant.js';
import {buildGrid} from './grid.js';
import {buildRoads} from './roads.js';
import {buildGallery,GY} from './gallery.js';
import {makeAcc,makeSpray} from './flows.js';
import {clamp,lerp,sstep,ease,win,camTrack,V3} from './util.js';
import ALIGN from '../assets/audio/voice_alignment.json';
import {SEGS,LABELS,CUTS,GALLERY_SPANS} from './timeline.js';

const A=window.__ASSETS||{};const QS=new URLSearchParams(location.search);
// ---------- renderer / scene ----------
const QR=QS.has('render');let RH=QR?960:720,RW=Math.round(RH*9/16);
document.body.style.cssText='margin:0;background:#0b0f16;color:#dfe8f2;font-family:system-ui,"Segoe UI",sans-serif;overflow:hidden';
const ui=document.createElement('style');ui.textContent=`#app{position:fixed;inset:0;display:flex}#main{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center}#sbox{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box}
#ctl{padding:8px 10px 12px;display:flex;flex-direction:column;gap:8px;align-items:center;width:100%;box-sizing:border-box}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;width:100%}
#ctl button,#ctl select{background:#151d2b;color:#dfe8f2;border:1px solid #2c3a50;border-radius:6px;padding:7px 11px;font-size:14px;cursor:pointer}#ctl button:hover{background:#1e2a3d}#scr{flex:1;max-width:720px;min-width:160px;accent-color:#2f7bff}#tm{font-size:14px;min-width:104px}#ctl label,#ctl span{font-size:14px}
#panel{width:390px;flex:none;overflow-y:auto;background:#101722;padding:14px 18px;box-sizing:border-box;font-family:NLa,NTe,sans-serif;font-size:17px;line-height:1.6;color:#b9c6d6}#panel p{margin:0 0 16px;padding:4px 6px;border-radius:6px;cursor:pointer}#panel p.cur{background:#1a2a44;color:#fff}#panel span.w{background:#ffd54a;color:#111;border-radius:3px}
#cap span.w{color:#ffd54a}`;document.head.append(ui);
let sbox=document.body,panel=null;
if(!QR){const app=document.createElement('div');app.id='app';app.innerHTML=`<div id=main><div id=sbox></div><div id=ctl><div class=row><button id=bPlay>▶</button><input id=scr type=range min=0 max=1 step=.01 value=0><span id=tm></span><select id=spd><option>0.5x<option selected>1x<option>1.5x<option>2x</select></div><div class=row><select id=qual><option>Low 540p<option selected>Medium 720p<option>High 1080p</select><label><input id=tags type=checkbox checked> tags</label><button id=bScript>Script</button><button id=bDl>Download script</button><button id=bRec>Record</button><button id=bPng>PNG</button><button id=bFrames>PNG frames</button><button id=bFs>⛶</button><span>voice <input id=vf type=file accept="audio/*"></span></div></div></div><div id=panel></div>`;document.body.append(app);sbox=app.querySelector('#sbox');panel=app.querySelector('#panel');}
const $=id=>document.getElementById(id);
const stage=document.createElement('div');stage.style.cssText=QR?'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);overflow:hidden;background:#000':'position:relative;overflow:hidden;background:#000;border-radius:10px';sbox.append(stage);
let SW=540,SH=960;const fit=()=>{const bw=QR?innerWidth:sbox.clientWidth-16,bh=QR?innerHeight:sbox.clientHeight-16;let h=bh,w=h*9/16;if(w>bw){w=bw;h=w*16/9}SW=Math.round(w);SH=Math.round(h);stage.style.width=SW+'px';stage.style.height=SH+'px';stage.style.fontSize=(SW/27)+'px'};fit();
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:QR});
r.setPixelRatio(1);r.setSize(RW,RH,false);r.domElement.style.cssText='width:100%;height:100%;display:block';stage.append(r.domElement);
r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.95;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.7;
SKY.uHor.value.set(.8,.7,.6);SKY.uTop.value.set(.2,.4,.8);SKY.uSun.value.set(.3,.6,.7).normalize();SKY.uSunCol.value.set(1,.8,.6);SKY.uFog.value.set(.7,.75,.8);SKY.uDeep.value.set(.02,.08,.12);SKY.uShal.value.set(.05,.2,.25);
buildSky(scene);buildTerrain(scene);const D=buildDam(scene);const spill=buildSpill(scene);const W=buildWater(scene);const P=buildPlant(scene,{});const G=buildGrid(scene,P);const RD=buildRoads(scene);const GA=buildGallery(scene);
const spr=makeSpray([25.5,36.5,47.5,58.5,69.5].map(x=>[x,2.5,34]),700,{w:9,d:6,size:7,up:22,seed:9});scene.add(spr.pts);
const hemi=new THREE.HemisphereLight(0xcfe8ff,0x445533,1.2);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffeedd,3);sun.position.set(100,200,250);sun.target.position.set(0,0,100);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-260,right:260,top:260,bottom:-260,near:10,far:700});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;scene.add(sun,sun.target);
const cam=new THREE.PerspectiveCamera(50,9/16,1,6000);
// ---------- HUD ----------
const css=document.createElement('style');
css.textContent=`@font-face{font-family:NTe;src:url(data:font/woff2;base64,${A.fontTe||''})}@font-face{font-family:NLa;src:url(data:font/woff2;base64,${A.fontLa||''})}
#cap,#lab,#head,#go,.chip{font-family:NLa,NTe,sans-serif}#cap{position:absolute;left:5%;right:5%;bottom:19%;text-align:center;color:#fff;font-size:1.55em;line-height:1.4;text-shadow:0 2px 10px #000,0 0 3px #000,0 0 18px #000a;transition:opacity .25s;pointer-events:none}
#lab{position:absolute;left:5%;top:7%;pointer-events:none}.chip{position:absolute;left:0;top:0;white-space:nowrap;font-size:1.05em;padding:.35em .9em;border-left:.22em solid #58c8ff;background:rgba(6,20,34,.62);color:#e8f6ff;border-radius:3px;opacity:0;transform:translateX(-14px);transition:all .45s}.chip.on{opacity:1;transform:none}
#dip{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}#bar{position:absolute;left:0;bottom:0;height:3px;background:#58c8ff;width:0}
#head{position:absolute;right:6%;top:22%;width:1.6em;height:30%;border:2px solid #58c8ff88;border-radius:4px;opacity:0;transition:opacity .5s;pointer-events:none}#head i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#58c8ffcc,#1d6fbf);height:0}#head b{position:absolute;right:0;top:-1.6em;color:#bfe9ff;font-size:.9em;white-space:nowrap}
#go{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6em;background:rgba(0,8,16,.55);color:#fff;font-size:2em;cursor:pointer;text-align:center}#go small{font-size:.5em;opacity:.8}`;
document.head.append(css);
const H=(id,html='')=>{const e=document.createElement('div');e.id=id;e.innerHTML=html;stage.append(e);return e};
const capE=H('cap'),labE=H('lab'),dipE=H('dip'),barE=H('bar'),headE=H('head','<i></i><b>ఎత్తు / Head (h)</b>'),goE=H('go','▶ ప్లే చేయండి<small>Hydroelectric Power Plant · శబ్దం ఆన్ చేయండి</small>');
const chips=LABELS.map(l=>{const c=document.createElement('div');c.className='chip';c.textContent=l[2];labE.append(c);return c});
// ---------- audio ----------
const mk=(b64)=>{if(!b64)return null;const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const a=new Audio(URL.createObjectURL(new Blob([u],{type:'audio/mpeg'})));a.preload='auto';return a};
const voice=mk(A.voice),bed=mk(A.bed);if(bed)bed.loop=false;
const bedVol=t=>{const k=[[0,.5],[3,.25],[12,.3],[21,.5],[47,.3],[64,.35],[87,.5],[98,.4],[111,.5],[135,.35],[153,.3],[165,.5],[178,.3],[196,.5],[205,.35],[209.5,.2]];let i=0;while(i<k.length-2&&t>k[i+1][0])i++;return lerp(k[i][1],k[i+1][1],clamp((t-k[i][0])/(k[i+1][0]-k[i][0])))*.55};
let manualT=0,playing=false;const DUR=ALIGN.length;
const now=()=>QS.has('render')||!playing||!voice?manualT:voice.currentTime;
// ---------- timeline helpers ----------
const track=SEGS.map(s=>({t0:s.t0,t1:s.t1,f:camTrack(s.keys(PIPE))}));
const galTrack=GALLERY_SPANS.map(s=>({t0:s.t0,t1:s.t1,f:camTrack(s.keys)}));
const seg=t=>{for(let i=track.length-1;i>=0;i--)if(t>=track[i].t0)return track[i];return track[0]};
const sentence=t=>{for(const s of ALIGN.sentences)if(t>=s.t0-.05&&t<=s.t1+.5)return s;return null};
const gateBase=D.gates.map(g=>g.position.y);
const accF1=makeAcc(t=>t<52?0:lerp(.012,.075,sstep(52,88,t))),accF2=makeAcc(t=>t<92?0:.05),accBus=makeAcc(t=>t<111?0:.1),accCoil=makeAcc(t=>t<124?0:.09),accGrid=makeAcc(t=>t<153?0:.07);
const rpm=makeAcc(t=>t<92?0:6.5*sstep(92,100,t)),rpm2=makeAcc(t=>t<98?0:5*sstep(98,102,t)+0);
const lampOn=[];
function update(t){
  SKY.uT.value=t;
  // day / night: dark blackout city at start, dawn, golden evening finale
  const night=t<5?1:t<16?1-sstep(5,16,t):t<183?0:t<198?sstep(183,198,t)*.85:.85;SKY.uNight.value=night;
  SKY.uSunCol.value.set(1,.8-.25*sstep(190,205,t),.6-.25*sstep(190,205,t));
  scene.environmentIntensity=.7*(1-.85*night);r.toneMappingExposure=.95*(1-.3*night);hemi.intensity=1.2*(1-.8*night);sun.intensity=3*(1-.9*night);D.lampM.emissiveIntensity=night*2.5;
  // city: lights on -> blackout (t≈2.4) -> restored by a travelling wave of light
  const flick=t<2.2?1:t<2.6?(Math.sin(t*90)>0?1:.1):0;
  G.U.uPow.value=t<2.7?flick:t<178?0:1;G.U.uWave.value=t<2.7?1e5:t<178?-100:lerp(0,520,ease(win(t,178,196)))+(t>=196?1e5:0);
  RD.update(t);
  // gates
  const lift=t<21?3.4:t<43.6?4.6:t<45?lerp(4.6,1.6,sstep(43.6,45,t)):t<46.8?lerp(1.6,3.8,sstep(45,46.8,t)):t<178?3.8:4.4;D.gates.forEach((g,i)=>g.position.y=gateBase[i]+lift);
  // spillway
  const sp=t<21?.5:t<36?.95:t<40?lerp(.95,1,sstep(36,40,t)):t<47?(t<43.6?1:t<45?lerp(1,.4,sstep(43.6,45,t)):lerp(.4,.85,sstep(45,46.8,t))):t<178?.35:.8;
  const spA=sp*Math.pow(lift/4.6,.7);spill.forEach(m=>m.material.uniforms.uAmt.value=spA);spr.u.uAmt.value=spA;spr.u.uT.value=t;spr.u.uNight.value=night;W.rivM.uniforms.uPoolAmt.value=spA;
  // gates lift/lower during the control explanation
  
  // x-ray: ghosted dam + hall while following the water inside; underwater hole in reservoir at intake
  {const cg=ease(win(t,90.5,92.5))*(1-ease(win(t,111.3,113)));const o=Math.round((1-.8*cg)*100)/100;if(o!==lastCas){lastCas=o;fade([P.casM],o)}} // casing becomes a see-through cut-away so the runner is visible
  const gd=ease(win(t,62,66))*(1-ease(win(t,139,143)))*.92;D.setGhost(gd);
  const gh=1-.88*(ease(win(t,84,87.5))*(1-ease(win(t,139,143))));fade(P.hallMats,gh);fade(P.podMats,gh);
  const hole=ease(win(t,46.8,49))*(1-ease(win(t,64,66)));W.lakeM.uniforms.uHoleAmt.value=hole>.02?1:0;W.lakeM.uniforms.uHole.value.set(-64,-58,2,2);
  P.vol.material.opacity=.18*hole;P.volE.material.opacity=.8*hole;
  P.hallLight.intensity=t<84?0:600*Math.min(1,(t-84)/3)*(t>141?Math.max(0,1-(t-141)/2):1);
  // water journey
  P.flow1.u.uAcc.value=accF1(t);P.flow1.u.uHead.value=clamp((t-51.7)/34,0,1);P.flow1.u.uVis.value=lerp(.25,1,sstep(52,80,t));
  P.flow2.u.uAcc.value=accF2(t);P.flow2.u.uHead.value=clamp((t-92)/10,0,1);P.flow2.u.uVis.value=lerp(.35,1,sstep(92,170,t));
  if(P.rack&&P.debris)P.debris.visible=t>55&&t<66;
  // rotation & generator
  const a1=rpm(t);P.runner.rotation.y=a1;P.rotor.rotation.y=a1;P.shaft.rotation.y=a1;
  P.fieldM.opacity=.35*sstep(125,128,t)*(1-sstep(137,140,t));P.coilFlow.u.uAcc.value=accCoil(t);P.coilFlow.u.uHead.value=t>=124?1:0;
  P.flowBus.u.uAcc.value=accBus(t);P.flowBus.u.uHead.value=t>=111?1:0;
  const pulse=.3+.7*sstep(146,150,t)*(.6+.4*Math.sin(t*6));P.priM.emissiveIntensity=.3+pulse*(t>141?1:0);P.secM.emissiveIntensity=.25+(t>146?pulse*1.8:0);
  G.flows.forEach((f,k)=>{f.u.uAcc.value=accGrid(t)+k*.03;f.u.uHead.value=clamp((t-153.7)/12,0,1)});
  // gallery
  const gOn=GALLERY_SPANS.some(s=>t>=s.t0-.1&&t<=s.t1+.1);GA.group.visible=gOn;
  if(gOn){GA.pw.rotation.z=-(t-98)*3.2;GA.jetMat.uniforms.uAmt.value=1;GA.fr.rotation.y=(t-98)*5;GA.kr.rotation.y=(t-98)*3}
  // camera
  const gs=GALLERY_SPANS.find(s=>t>=s.t0&&t<=s.t1);let c;
  if(gs){c=galTrack[GALLERY_SPANS.indexOf(gs)].f(t)}else c=seg(t).f(t);
  if(window.__cam)c=window.__cam; // debug: [px,py,pz,lx,ly,lz,fov]
  const sh=.12*Math.sin(t*1.7)+.08*Math.sin(t*2.9+1);
  cam.position.set(c[0]+sh*.3,c[1]+sh*.2,c[2]);cam.lookAt(c[3],c[4],c[5]+sh*.1);cam.fov=Math.min(c[6]*1.3,95);cam.aspect=9/16;cam.updateProjectionMatrix();
  // particle pixel scale
  const sc=RH/(2*Math.tan(cam.fov*Math.PI/360));
  [P.flow1,P.flow2,P.flowBus,P.coilFlow,...G.flows].forEach(f=>f.u.uScale.value=sc);spr.u.uScale.value=sc;G.lm.uniforms.uScale.value=sc;RD.U.uScale.value=sc;
  // dip-to-black on cuts
  let dp=0;for(const cu of CUTS)dp=Math.max(dp,1-clamp(Math.abs(t-cu)/.3));
  dp=Math.max(dp,1-sstep(0,1.2,t),sstep(DUR-1.2,DUR,t));dipE.style.opacity=dp;lastDip=dp;
  // captions, labels, head gauge, progress
  updText(t);
  {let n=0;LABELS.forEach((l,i)=>{const on=t>=l[0]&&t<l[1];chips[i].classList.toggle('on',on);if(on)chips[i].style.top=(n++*48)+'px'})}
  const hv=t>28.9&&t<47;headE.style.opacity=hv?1:0;headE.firstChild.style.height=(sstep(28.9,38,t)*100)+'%';
  barE.style.width=(t/DUR*100)+'%';
}
// ---------- text sync: sentence + word-level highlight ----------
let lastDip=0,lastCas=1,curS=-1,curW=-1,rec=null,framing=false,showTags=true;
const SENT=ALIGN.sentences.map(q=>{const words=q.text.split(/\s+/).filter(Boolean);let a=0;const w=words.map(x=>1+x.replace(/[.,!?…]/g,'').length+(/[,.!?…]$/.test(x)?2.5:0));const tot=w.reduce((p,c)=>p+c,0);return {...q,words,cum:w.map(x=>(a+=x)/tot)}});
const wordAt=(q,t)=>{const u=clamp((t-q.t0)/Math.max(.1,q.t1-q.t0));let k=0;while(k<q.cum.length-1&&u>q.cum[k])k++;return k};
const pP=[],pS=[];let capSp=[];
if(panel)SENT.forEach((q,i)=>{const p=document.createElement('p');pS[i]=q.words.map(w=>{const e=document.createElement('span');e.textContent=w;return e});pS[i].forEach((e,k)=>{if(k)p.append(' ');p.append(e)});p.onclick=()=>seekTo(q.t0);panel.append(p);pP[i]=p});
function updText(t){let si=-1;for(let i=0;i<SENT.length;i++){const q=SENT[i];if(t>=q.t0-.05&&t<=q.t1+.5){si=i;break}}
  const wi=si>=0?wordAt(SENT[si],t):-1;
  if(si!==curS){if(curS>=0&&pP[curS]){pP[curS].classList.remove('cur');pS[curS].forEach(e=>e.classList.remove('w'))}
    capE.innerHTML='';capSp=[];if(si>=0){SENT[si].words.forEach((w,k)=>{if(k)capE.append(' ');const e=document.createElement('span');e.textContent=w;capE.append(e);capSp.push(e)})}
    capE.style.opacity=si<0?0:1;if(si>=0&&pP[si]){pP[si].classList.add('cur');pP[si].scrollIntoView({block:'center',behavior:'smooth'})}}
  if(si!==curS||wi!==curW){capSp.forEach((e,k)=>e.classList.toggle('w',k===wi));if(si>=0&&pS[si])pS[si].forEach((e,k)=>e.classList.toggle('w',k===wi))}
  curS=si;curW=wi}
// ---------- composite canvas (WebGL + captions + tags) for Record / PNG ----------
const comp=document.createElement('canvas');comp.width=RW;comp.height=RH;const cx=comp.getContext('2d');
try{document.fonts.load('20px NLa');document.fonts.load('20px NTe')}catch(e){}
function compose(t){if(comp.width!==RW||comp.height!==RH){comp.width=RW;comp.height=RH}
  const Wd=RW,Hd=RH,fs=Wd/27;cx.setTransform(1,0,0,1,0,0);cx.shadowBlur=0;cx.drawImage(r.domElement,0,0,Wd,Hd);cx.textBaseline='middle';cx.textAlign='left';
  if(showTags){let n=0;LABELS.forEach(l=>{if(t>=l[0]&&t<l[1]){const y=Hd*.07+n++*fs*2.1,x=Wd*.05;cx.font=`${fs*1.05}px NLa,NTe,sans-serif`;const tw=cx.measureText(l[2]).width;cx.fillStyle='rgba(6,20,34,.62)';cx.fillRect(x,y,tw+fs*1.5,fs*1.8);cx.fillStyle='#58c8ff';cx.fillRect(x,y,fs*.22,fs*1.8);cx.fillStyle='#e8f6ff';cx.fillText(l[2],x+fs*.9,y+fs*.9)}})}
  if(curS>=0){const q=SENT[curS];cx.font=`${fs*1.55}px NLa,NTe,sans-serif`;const maxW=Wd*.9,sp=cx.measureText(' ').width,lines=[[]];let lw=0;
    q.words.forEach((w,k)=>{const ww=cx.measureText(w).width;if(lw+ww>maxW&&lines[lines.length-1].length){lines.push([]);lw=0}lines[lines.length-1].push([w,ww,k]);lw+=ww+sp});
    const lh=fs*1.55*1.4,y0=Hd*.81-lines.length*lh;cx.shadowColor='#000';cx.shadowBlur=fs*.5;
    lines.forEach((ln,li)=>{const tot=ln.reduce((p,c)=>p+c[1],0)+sp*(ln.length-1);let x=(Wd-tot)/2;ln.forEach(([w,ww,k])=>{cx.fillStyle=k===curW?'#ffd54a':'#fff';cx.fillText(w,x,y0+li*lh+lh/2);x+=ww+sp})});cx.shadowBlur=0}
  if(lastDip>.002){cx.fillStyle=`rgba(0,0,0,${lastDip})`;cx.fillRect(0,0,Wd,Hd)}}
const blobOf=()=>new Promise(res=>comp.toBlob(res,'image/png'));
const dl=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
// ---------- transport ----------
function seekTo(t){t=clamp(t,0,DUR);manualT=t;if(voice){try{voice.currentTime=t}catch(e){}}if(bed){try{bed.currentTime=t}catch(e){}}}
async function start(){goE.remove();if(manualT>=DUR-.05&&!playing)seekTo(0);try{playing=true;if(bed)bed.play();await voice.play()}catch(e){console.log('audio blocked',e)}}
function togglePlay(){if(!playing)return start();if(voice.paused){voice.play();bed&&bed.play()}else{voice.pause();bed&&bed.pause()}}
goE.onclick=start;
addEventListener('keydown',e=>{if((e.target.tagName==='INPUT'&&e.target.type!=='range')||e.target.tagName==='SELECT')return;
  if(e.code==='Space'){e.preventDefault();document.activeElement&&document.activeElement.blur();togglePlay()}else if(e.code==='ArrowRight'){e.preventDefault();seekTo(now()+2)}else if(e.code==='ArrowLeft'){e.preventDefault();seekTo(now()-2)}});
let drag=false;
function syncUI(t){if(QR)return;if(!drag)$('scr').value=t;$('tm').textContent=t.toFixed(1)+' / '+DUR.toFixed(1)+' s';$('bPlay').textContent=(playing&&!voice.paused)?'❚❚':'▶'}
if(!QR){
  $('scr').max=DUR;$('scr').oninput=()=>seekTo(+$('scr').value);$('scr').onpointerdown=()=>drag=true;$('scr').onpointerup=()=>{drag=false;$('scr').blur()};
  $('bPlay').onclick=togglePlay;
  $('spd').onchange=()=>{const v=parseFloat($('spd').value);voice.playbackRate=v;bed&&(bed.playbackRate=v)};
  $('qual').onchange=()=>{RH=({'Low 540p':540,'Medium 720p':720,'High 1080p':1080})[$('qual').value];RW=Math.round(RH*9/16);r.setSize(RW,RH,false)};
  $('tags').onchange=()=>{showTags=$('tags').checked;labE.style.display=showTags?'':'none'};
  $('bScript').onclick=()=>{panel.style.display=panel.style.display==='none'?'':'none';fit()};
  $('bDl').onclick=()=>dl(new Blob([ALIGN.sentences.map(q=>q.text).join('\n\n')+'\n'],{type:'text/plain;charset=utf-8'}),'voiceover_script_te.txt');
  $('bFs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  document.addEventListener('fullscreenchange',()=>setTimeout(fit,60));
  $('vf').onchange=()=>{const f=$('vf').files[0];if(f&&voice){voice.src=URL.createObjectURL(f);voice.load()}};
  $('bPng').onclick=()=>{const t=clamp(now(),0,DUR);update(t);r.render(scene,cam);compose(t);comp.toBlob(b=>dl(b,`hydro_${t.toFixed(2)}s.png`))};
  $('bFrames').onclick=async()=>{const B=$('bFrames');if(framing){framing=false;return}
    let dir=null;if(window.showDirectoryPicker){try{dir=await showDirectoryPicker({mode:'readwrite'})}catch(e){return}}
    const total=Math.floor(DUR*30),step=dir?1:30;framing=true;if(playing&&!voice.paused){voice.pause();bed&&bed.pause()}
    for(let i=0;i<=total&&framing;i+=step){const t=Math.min(DUR,i/30);update(t);r.render(scene,cam);compose(t);const b=await blobOf(),name=`frame_${String(i).padStart(5,'0')}.png`;
      if(dir){const fh=await dir.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(b);await w.close()}else dl(b,name);B.textContent=`Frames ${i}/${total} (click to stop)`;await new Promise(z=>setTimeout(z,0))}
    framing=false;B.textContent='PNG frames'};
  let AC=null,adest=null;
  $('bRec').onclick=async()=>{const B=$('bRec');if(rec){rec.stop();return}
    if(!AC){AC=new AudioContext();adest=AC.createMediaStreamDestination();[voice,bed].filter(Boolean).forEach(a=>{const s2=AC.createMediaElementSource(a);s2.connect(adest);s2.connect(AC.destination)})}
    await AC.resume();const st=comp.captureStream(30);adest.stream.getAudioTracks().forEach(x=>st.addTrack(x));
    const mt=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));const chunks=[];
    const mr=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:RH>=1080?14e6:8e6});mr.ondataavailable=e=>e.data.size&&chunks.push(e.data);
    mr.onstop=()=>{rec=null;B.textContent='Record';dl(new Blob(chunks,{type:'video/webm'}),'hydro_explainer.webm')};
    seekTo(0);playing=false;rec=mr;await start();mr.start(1000);B.textContent='■ Stop (recording)'};
}
function frame(){if(playing&&voice&&bed){const t=voice.currentTime;bed.volume=clamp(bedVol(t));if(Math.abs(bed.currentTime-t)>.2)bed.currentTime=t}
  const t=clamp(now(),0,DUR);update(t);r.render(scene,cam);if(rec)compose(t);syncUI(t);if(!QR)requestAnimationFrame(frame)}
window.seek=t=>{manualT=t;update(t);r.render(scene,cam)};
addEventListener('resize',fit);
if(QS.has('render')){goE.remove();window.ready=true}else{frame()}
if(voice)voice.addEventListener('ended',()=>{playing=false;manualT=DUR;if(rec)setTimeout(()=>rec&&rec.stop(),700)});
window.ready=true;
