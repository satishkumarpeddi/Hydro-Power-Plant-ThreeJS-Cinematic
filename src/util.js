import * as THREE from 'three';
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const ease=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
export const win=(t,a,b)=>clamp((t-a)/(b-a)); // linear 0..1 progress
export function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function h2(x,y){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
export function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return lerp(lerp(h2(xi,yi),h2(xi+1,yi),u),lerp(h2(xi,yi+1),h2(xi+1,yi+1),u),v)}
export function fbm(x,y,o=5){let a=.5,s=0,f=1;for(let i=0;i<o;i++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=.5}return s}
// camera track: keys [{t,p:[x,y,z],l:[x,y,z],f}] cardinal-Hermite so motion glides through keys
export function camTrack(keys){
  const V=keys.map(k=>[...k.p,...k.l,k.f||50]);const n=keys.length;
  const M=V.map((v,i)=>{const a=V[Math.max(0,i-1)],b=V[Math.min(n-1,i+1)];const ta=keys[Math.max(0,i-1)].t,tb=keys[Math.min(n-1,i+1)].t;const dt=Math.max(1e-6,tb-ta);
    return v.map((_,d)=>(i==0||i==n-1)?0:(b[d]-a[d])/dt*0.75)});
  return t=>{ if(t<=keys[0].t)return V[0].slice(); if(t>=keys[n-1].t)return V[n-1].slice();
    let i=0;while(i<n-2&&t>=keys[i+1].t)i++;const t0=keys[i].t,t1=keys[i+1].t,dt=t1-t0,s=(t-t0)/dt,s2=s*s,s3=s2*s;
    const h00=2*s3-3*s2+1,h10=s3-2*s2+s,h01=-2*s3+3*s2,h11=s3-s2;
    return V[i].map((_,d)=>h00*V[i][d]+h10*dt*M[i][d]+h01*V[i+1][d]+h11*dt*M[i+1][d]);};
}
// sweep a circle along a curve with variable radius
export function sweep(curve,segs,radial,radiusFn,uvScale=1){
  const fr=curve.computeFrenetFrames(segs,false);const pos=[],nor=[],uv=[],idx=[];const len=curve.getLength();
  for(let i=0;i<=segs;i++){const u=i/segs,p=curve.getPointAt(u),r=radiusFn(u),N=fr.normals[i],B=fr.binormals[i];
    for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      const nx=N.x*c+B.x*s,ny=N.y*c+B.y*s,nz=N.z*c+B.z*s;pos.push(p.x+nx*r,p.y+ny*r,p.z+nz*r);nor.push(nx,ny,nz);uv.push(u*len*uvScale,j/radial*Math.PI*2*r*uvScale);}}
  for(let i=0;i<segs;i++)for(let j=0;j<radial;j++){const a=i*(radial+1)+j,b=a+radial+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
export function noiseTex(size=256,fn,repeat=1,srgb=true){
  const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');const im=x.createImageData(size,size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){const v=fn(i/size,j/size);const o=(j*size+i)*4;im.data[o]=v[0];im.data[o+1]=v[1];im.data[o+2]=v[2];im.data[o+3]=255;}
  x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function concreteTex(base=[168,166,160],rep=1,panels=true){
  return noiseTex(256,(u,v)=>{const n=fbm(u*8,v*8,4),m=fbm(u*40,v*40,2);let k=0.78+0.3*n+0.12*m;
    if(panels){const gx=Math.abs(((u*4)%1)-0),gy=Math.abs(((v*4)%1)-0);if(gx<.012||gy<.012)k*=0.7;}
    return [base[0]*k,base[1]*k,base[2]*k];},rep);
}
export const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
export function merge(geos){ // simple non-indexed merge
  const P=[],N=[],U=[];for(const g0 of geos){const g=g0.index?g0.toNonIndexed():g0;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);const u=g.attributes.uv;if(u)U.push(...u.array);else for(let i=0;i<g.attributes.position.count*2;i++)U.push(0);}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return o;
}
