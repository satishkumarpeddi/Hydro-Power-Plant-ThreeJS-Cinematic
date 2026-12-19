import * as THREE from 'three';
import {rng,clamp} from './util.js';
export const VIEW={scale:800}; // pixels per world-unit at depth 1 (set each frame)
const N=512;
export function makeAcc(speedFn,T=240,dt=1/30){const n=Math.ceil(T/dt)+2,a=new Float64Array(n);for(let i=1;i<n;i++)a[i]=a[i-1]+speedFn((i-.5)*dt)*dt;return t=>{const x=clamp(t/dt,0,n-2),i=Math.floor(x);return a[i]+(a[i+1]-a[i])*(x-i)};}
export class Flow{
  constructor(curve,o={}){
    this.o=o;const lut=new Float32Array(N*4);const len=curve.getLength();this.len=len;
    for(let i=0;i<N;i++){const u=i/(N-1),p=curve.getPointAt(u);lut[i*4]=p.x;lut[i*4+1]=p.y;lut[i*4+2]=p.z;lut[i*4+3]=o.width?o.width(u):1;}
    const tex=new THREE.DataTexture(lut,N,1,THREE.RGBAFormat,THREE.FloatType);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.needsUpdate=true;
    const n=o.count||800,r=rng(o.seed||3),S=new Float32Array(n*4),R=new Float32Array(n*3);
    for(let i=0;i<n;i++){S[i*4]=r();S[i*4+1]=r();S[i*4+2]=.6+r()*.8;S[i*4+3]=r();R[i*3]=r()*2-1;R[i*3+1]=r()*2-1;R[i*3+2]=r()*2-1;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aS',new THREE.BufferAttribute(S,4));g.setAttribute('aR',new THREE.BufferAttribute(R,3));
    this.u={uLUT:{value:tex},uAcc:{value:0},uHead:{value:1},uTail:{value:0},uSize:{value:o.size||.3},uCol:{value:new THREE.Color(o.color||0x66bbff)},uSpread:{value:o.spread||1},uVis:{value:1},uScale:{value:VIEW},uAlpha:{value:o.alpha||.9},uGlow:{value:o.glow||1},uT:{value:0}};
    this.mat=new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:o.add===false?THREE.NormalBlending:THREE.AdditiveBlending,
     vertexShader:`uniform sampler2D uLUT;uniform float uAcc,uHead,uTail,uSize,uSpread,uVis,uScale,uT;attribute vec4 aS;attribute vec3 aR;varying float vA;varying float vFade;
      void main(){float u=fract(aS.x+uAcc);float ok=step(u,uHead)*step(uTail,u)*step(aS.y,uVis);vec4 L=texture2D(uLUT,vec2((u*(${N}.-1.)+.5)/${N}.,.5));
       vec3 p=L.xyz+aR*uSpread*L.w;vec4 mv=modelViewMatrix*vec4(p,1.);vA=ok;vFade=smoothstep(0.,.03,u)*smoothstep(1.,.97,u);
       gl_Position=ok>0.?projectionMatrix*mv:vec4(2.,2.,2.,1.);gl_PointSize=max(1.,uSize*aS.z*uScale/max(-mv.z,.1)*2.);}`,
     fragmentShader:`uniform vec3 uCol;uniform float uAlpha,uGlow;varying float vA;varying float vFade;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;if(d>1.)discard;float a=smoothstep(1.,.15,d)*uAlpha*vFade;gl_FragColor=vec4(uCol*uGlow,a);}`});
    this.pts=new THREE.Points(g,this.mat);this.pts.frustumCulled=false;this.pts.renderOrder=5;
  }
}
// mist / spray: base positions with upward ballistic motion
export function makeSpray(bases,count,o={}){
  const r=rng(o.seed||5),P=new Float32Array(count*3),S=new Float32Array(count*4);
  for(let i=0;i<count;i++){const b=bases[Math.floor(r()*bases.length)];P[i*3]=b[0]+(r()-.5)*(o.w||8);P[i*3+1]=b[1];P[i*3+2]=b[2]+(r()-.5)*(o.d||4);S[i*4]=r();S[i*4+1]=r();S[i*4+2]=r();S[i*4+3]=.5+r();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aS',new THREE.BufferAttribute(S,4));
  const u={uT:{value:0},uAmt:{value:0},uScale:{value:VIEW},uSize:{value:o.size||5},uUp:{value:o.up||14},uCol:{value:new THREE.Color(o.color||0xeaf4ff)},uNight:{value:0}};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
   vertexShader:`uniform float uT,uAmt,uScale,uSize,uUp;attribute vec4 aS;varying float vA;void main(){float ph=fract(aS.x+uT*(.18+.12*aS.y));vec3 p=position;p.y+=ph*uUp*(.5+aS.z);p.z+=ph*uUp*.45*(aS.y-.2)+3.*ph;p.x+=(aS.z-.5)*ph*8.;vec4 mv=modelViewMatrix*vec4(p,1.);
    float vis=step(aS.w*.5,uAmt*.8+.01)*step(aS.y,uAmt+.05);vA=sin(ph*3.14159)*vis*uAmt;gl_Position=vis>0.?projectionMatrix*mv:vec4(2.,2.,2.,1.);gl_PointSize=uSize*(.5+ph*1.8)*aS.w*uScale/max(-mv.z,.1)*2.;}`,
   fragmentShader:`uniform vec3 uCol;uniform float uNight;varying float vA;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;if(d>1.)discard;gl_FragColor=vec4(uCol*(1.-uNight*.7),smoothstep(1.,0.,d)*vA*.35);}`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=6;return {pts:p,u};
}
