import * as THREE from 'three';
import {clamp,lerp,rng,V3,merge,noiseTex,fbm} from './util.js';
import {H,SKY,CITY} from './world.js';
import {Flow} from './flows.js';
import {steel} from './plant.js';
export const TOWERS=[];for(let z=84;z<=504;z+=20){const x=62+10*Math.sin(z*.02);TOWERS.push({x,z,y:H(x,z)});}
const bar=(a,b,r=.18)=>{const d=b.clone().sub(a),len=d.length();const g=new THREE.CylinderGeometry(r,r,len,4);const q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.clone().normalize());g.applyQuaternion(q);const m=a.clone().add(b).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return g;};
function towerGeo(){const G=[],Hh=34,W0=3.4,W1=.9,K=6;const leg=(sx,sz,y)=>{const w=lerp(W0,W1,y/Hh);return V3(sx*w,y,sz*w)};
  for(let k=0;k<K;k++){const y0=k/K*Hh*0.88,y1=(k+1)/K*Hh*0.88;for(const [sx,sz] of [[1,1],[1,-1],[-1,-1],[-1,1]]){G.push(bar(leg(sx,sz,y0),leg(sx,sz,y1),.22));}
    const c=[[1,1],[1,-1],[-1,-1],[-1,1]];for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4];G.push(bar(leg(a[0],a[1],y0),leg(b[0],b[1],y1),.1));G.push(bar(leg(b[0],b[1],y0),leg(a[0],a[1],y1),.1));G.push(bar(leg(a[0],a[1],y1),leg(b[0],b[1],y1),.1));}}
  const arms=[[22,7.5],[27.5,6.2],[33,5]];for(const [y,L] of arms){G.push(bar(V3(-L,y,0),V3(L,y,0),.2));G.push(bar(V3(-L,y,0),V3(0,y+2.4,0),.1));G.push(bar(V3(L,y,0),V3(0,y+2.4,0),.1));
    for(const s of [-1,1])G.push(bar(V3(s*L,y,0),V3(s*L,y-2.4,0),.3));}
  G.push(bar(V3(0,Hh*.88,0),V3(0,Hh+3,0),.15));return merge(G);}
export const ATT=[[22,7.5],[27.5,6.2],[33,5]];
export function buildGrid(scene,P){
  const G=towerGeo();const tm=new THREE.InstancedMesh(G,steel(0x8d9aa5,.55,.8),TOWERS.length);tm.castShadow=true;const M=new THREE.Matrix4(),q=new THREE.Quaternion();
  const yaw=i=>{const a=TOWERS[Math.max(0,i-1)],b=TOWERS[Math.min(TOWERS.length-1,i+1)];return Math.atan2(b.x-a.x,b.z-a.z);};
  TOWERS.forEach((t,i)=>{q.setFromAxisAngle(V3(0,1,0),yaw(i));M.compose(V3(t.x,t.y-1,t.z),q,V3(1,1,1));tm.setMatrixAt(i,M);});scene.add(tm);
  // wires
  const wg=[],paths=[[],[],[]];const att=(i,k,s)=>{const t=TOWERS[i],a=yaw(i);const [y,L]=ATT[k];return V3(t.x+Math.cos(a)*L*s,t.y-1+y-2.4,t.z-Math.sin(a)*L*s);};
  for(let i=0;i<TOWERS.length-1;i++)for(let k=0;k<3;k++)for(const s of [-1,1]){const A=att(i,k,s),B=att(i+1,k,s);const pts=[];for(let j=0;j<=14;j++){const u=j/14;const p=A.clone().lerp(B,u);p.y-=5.2*4*u*(1-u);pts.push(p);}
    wg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,.14,4,false));if(s>0)paths[k].push(...(i?pts.slice(1):pts));}
  const wires=new THREE.Mesh(merge(wg),new THREE.MeshStandardMaterial({color:0x2b2f33,metalness:.6,roughness:.45}));wires.castShadow=true;scene.add(wires);
  // feeder from transformer to first tower
  const flows=[];const start=[V3(8,14,49+1.7),V3(22,24,58)];const mats=[];
  for(let k=0;k<3;k++){const first=att(0,k,1);const pts=[V3(6.6+k*.4,13.2,49),V3(16,22+k*1.5,56),first,...paths[k]];const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');
    wires.parent.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0,3)),20,.14,4,false),wires.material));
    const f=new Flow(c,{count:340,size:.7,color:0xffe27a,spread:.05,seed:30+k,alpha:1,glow:1.8});scene.add(f.pts);flows.push(f);}
  // switchyard gantry
  const gm=steel(0x7a858c,.5,.8);const gant=new THREE.Group();[[-.5,14],[12,14]].forEach(([x])=>{});scene.add(gant);
  // ---- city ----
  const city=new THREE.Group();scene.add(city);const U={uPow:{value:1},uWave:{value:1e5},uCenter:{value:new THREE.Vector2(CITY.x,CITY.z)}};
  const tex=noiseTex(128,(u,v)=>{const ix=Math.floor(u*8),iy=Math.floor(v*20);const fx=(u*8)%1,fy=(v*20)%1;const lit=Math.sin(ix*12.9+iy*78.2)*43758.5%1;const on=Math.abs(lit)>.38&&fx>.2&&fx<.8&&fy>.25&&fy<.8;const w=Math.abs(Math.sin(ix*3.1+iy*9.7))>.5?[255,214,140]:[190,225,255];return on?w:[0,0,0];},1);
  const cMat=new THREE.MeshStandardMaterial({color:0x7d8794,roughness:.6,metalness:.1,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:1.4});
  cMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvCP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCP;uniform float uPow,uWave;uniform vec2 uCenter;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=uPow*smoothstep(uWave,uWave-40.,length(vCP.xz-uCenter));');};
  const r=rng(77),classes=[[9,18,110],[16,30,64],[30,58,20],[5,9,150]],M2=new THREE.Matrix4();
  for(const [h0,h1,n] of classes){const g=new THREE.BoxGeometry(1,1,1);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*(h0+h1)/2/12);
    const im=new THREE.InstancedMesh(g,cMat,n);let c=0;for(let t=0;t<n*12&&c<n;t++){const x=CITY.x-130+r()*260,z=CITY.z-90+r()*180;const cx=(x-CITY.x)/130,cz=(z-CITY.z)/90;const d=Math.hypot(cx,cz);if(d>1)continue;if(h0>=30&&d>.5)continue;
      if(Math.abs((x%24)-12)<3||Math.abs((z%22)-11)<3)continue;const hh=lerp(h0,h1,r())*(1-.45*d*(h0>12?1:0)),w=7+r()*9,dd=7+r()*9;M2.compose(V3(x,4+hh/2,z),new THREE.Quaternion(),V3(w,hh,dd));im.setMatrixAt(c++,M2);}
    im.count=c;im.castShadow=true;im.receiveShadow=true;city.add(im);}
  // roads + lights
  const road=new THREE.Mesh(new THREE.PlaneGeometry(280,190).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x2a2c30,roughness:.9}));road.position.set(CITY.x,4.12,CITY.z);road.receiveShadow=true;city.add(road);
  const lp=[];for(let x=-190;x<=190;x+=6)for(let zz=0;zz<2;zz++){}
  const inC=(x,z)=>((x-CITY.x)/130)**2+((z-CITY.z)/90)**2<1;for(let x=CITY.x-132;x<=CITY.x+132;x+=24)for(let z=CITY.z-90;z<=CITY.z+90;z+=3.2)if(inC(x+12,z))lp.push(x+12,5.2,z);for(let z=CITY.z-90;z<=CITY.z+90;z+=22)for(let x=CITY.x-132;x<=CITY.x+132;x+=3.2)if(inC(x,z+11))lp.push(x,5.2,z+11);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
  const lm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...U,uNight:SKY.uNight,uScale:{value:800}},vertexShader:`uniform float uScale;varying vec3 vCP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vCP=position;gl_Position=projectionMatrix*mv;gl_PointSize=clamp(1.6*uScale/max(-mv.z,1.)*.5,1.,5.);}`,
    fragmentShader:`uniform float uPow,uWave,uNight;uniform vec2 uCenter;varying vec3 vCP;void main(){vec2 c=gl_PointCoord-.5;if(length(c)>.5)discard;float on=uPow*smoothstep(uWave,uWave-40.,length(vCP.xz-uCenter));gl_FragColor=vec4(vec3(1.,.78,.4)*1.3,on*(.25+.75*uNight));}`});
  const lights=new THREE.Points(lg,lm);lights.frustumCulled=false;city.add(lights);
  return {U,flows,city,lm,tm};
}
