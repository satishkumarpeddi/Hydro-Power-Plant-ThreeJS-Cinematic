import * as THREE from 'three';
import {clamp,lerp,sstep,fbm,rng,concreteTex,V3,merge,noiseTex} from './util.js';

export const C={CREST:50,RES:47,DAMZ:36,HALF:105,SPILL_SILL:40,TAILY:2,
  AX:[-30,49]}; // machine axis x,z
export const SPILL=[[52,38],[52,72],[34,122],[10,170]];
export const TAIL=[[-30,66],[-30,98],[-18,136],[10,170]];
export const MAIN=[[10,170],[32,230],[8,300],[-70,350],[-200,405],[-262,480],[-236,570],[-268,680],[-290,780],[-300,880]];
export const CITY={x:60,z:620}; // city centre: ~620 units downstream of the dam
export const ROAD_MAIN=[[98,44],[104,86],[114,130],[122,190],[124,250],[118,310],[112,370],[108,430],[104,490],[100,540],[94,575]];
export const ROAD_BR=[[-10,72],[6,96],[30,110],[60,116],[100,118]]; // powerhouse access road, bridges the spill channel
export const RW=5;
function segD(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1];const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function polyD(x,z,p){let m=1e9;for(let i=0;i<p.length-1;i++)m=Math.min(m,segD(x,z,p[i],p[i+1]));return m}
export function riverDist(x,z){return Math.min(polyD(x,z,SPILL)-0,polyD(x,z,TAIL)+4,polyD(x,z,MAIN)-6)}
function H0(x,z){
  let ww; if(z<-30)ww=95+(-z-30)*0.5; else if(z<40)ww=95; else ww=95+sstep(40,260,z)*270+sstep(250,430,z)*1100;
  ww=Math.min(ww,1500);
  const d=Math.abs(x); const wall=sstep(ww-30,ww+40,d);
  let bed=-6; if(z<-250)bed=-6+52*(1-sstep(-430,-250,z)); 
  let h=bed;
  if(z>38){ h=4+1.8*fbm(x*.02,z*.02); const rd=riverDist(x,z); const carve=1-sstep(10,26,rd); h=lerp(h,-6,carve); }
  const m=(58+120*fbm(x*.007+3,z*.007-1,5))+16*fbm(x*.04,z*.04,3);
  h=lerp(h,Math.max(h,m),wall*wall*(3-2*wall));
  if(z<-430)h+=140*sstep(-430,-520,z); if(z>790)h+=160*sstep(790,890,z);
  return h;
}

// ---- roads: smooth profile follows the ground, banks are cut/filled into the terrain, bridge decks span rivers ----
let _RD=null;
export function roadData(){ if(_RD)return _RD; _RD=[ROAD_MAIN,ROAD_BR].map(P=>{
  const cv=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],0,p[1])),false,'centripetal');const n=Math.max(8,Math.round(cv.getLength()/3));
  const pts=cv.getSpacedPoints(n).map(v=>[v.x,v.z]);const raw=pts.map(p=>riverDist(p[0],p[1])<17?null:H0(p[0],p[1]));
  let y=raw.slice();for(let i=0;i<y.length;i++)if(y[i]===null){let a=i-1;while(a>=0&&raw[a]===null)a--;let b=i+1;while(b<y.length&&raw[b]===null)b++;
    const ya=a>=0?raw[a]:raw[b],yb=b<y.length?raw[b]:raw[a];y[i]=lerp(ya,yb,(i-a)/Math.max(1,b-a));}
  for(let k=0;k<10;k++)y=y.map((v,i)=>{let s2=0,c=0;for(let j=-4;j<=4;j++){const q=y[clamp(i+j,0,y.length-1)];s2+=q;c++}return s2/c});
  const bridge=pts.map(p=>riverDist(p[0],p[1])<17);
  return {pts,y,bridge,len:cv.getLength()};});return _RD;}
export function roadDist(x,z){ const R=roadData();let best=1e9,by=0;for(const r of R){for(let i=0;i<r.pts.length;i++){const dx=x-r.pts[i][0],dz=z-r.pts[i][1],d=dx*dx+dz*dz;if(d<best){best=d;by=r.y[i]}}}return [Math.sqrt(best),by];}
export function H(x,z){ let h=H0(x,z); if(x>-30&&x<170&&z>30&&z<620){const [d,ty]=roadDist(x,z); if(d<18&&riverDist(x,z)>14){h=lerp(h,ty,1-sstep(RW+1.2,18,d));}} return h; }
export const SKY={ uHor:{value:new THREE.Color()},uTop:{value:new THREE.Color()},uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color()},
  uNight:{value:0},uT:{value:0},uFog:{value:new THREE.Color()},uFogD:{value:0.0011},uDeep:{value:new THREE.Color()},uShal:{value:new THREE.Color()} };

export function buildSky(scene){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:SKY,
  vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w*.9999;}`,
  fragmentShader:`uniform vec3 uHor,uTop,uSun,uSunCol;uniform float uNight,uT;varying vec3 vD;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
  void main(){vec3 d=normalize(vD);float e=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(e,.42));
   float s=max(dot(d,normalize(uSun)),0.);c+=uSunCol*(pow(s,900.)*14.+pow(s,24.)*.35+pow(s,4.)*.12);
   if(uNight>.01){vec2 sp=d.xz/(d.y+.3)*60.;float st=step(.9965,h(floor(sp)))*(.5+.5*h(floor(sp)+3.));c+=vec3(st)*uNight*smoothstep(.05,.3,d.y)*1.5;}
   if(d.y>0.){vec2 cp=d.xz/(d.y+.12)*1.3+vec2(uT*.01,0.);float cl=smoothstep(.5,.85,fb(cp));cl*=smoothstep(0.,.25,d.y);vec3 cc=mix(uHor*1.15+.15,vec3(1.),.5)*(1.-uNight*.85);c=mix(c,cc,cl*.7);}
   gl_FragColor=vec4(c,1.);}`});
  const s=new THREE.Mesh(new THREE.SphereGeometry(4000,32,16),m);s.frustumCulled=false;s.renderOrder=-10;scene.add(s);return s;
}
const WATER_FRAG=`uniform float uT,uFlow,uFoam,uFogD,uNight;uniform vec3 uHor,uTop,uSun,uSunCol,uDeep,uShal,uFog;uniform vec4 uPool;uniform float uPoolAmt;uniform vec4 uHole;uniform float uHoleAmt;
varying vec3 vW;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 sky(vec3 d){float e=clamp(d.y,0.,1.);vec3 c=mix(uHor,uTop,pow(e,.42));float s=max(dot(d,normalize(uSun)),0.);c+=uSunCol*(pow(s,900.)*14.+pow(s,24.)*.35);return c;}
float wh(vec2 p){float t=uT;return sin(p.x*.11+t*.9)*.5+sin(p.y*.17-t*.7+p.x*.05)*.35+sin((p.x+p.y)*.31+t*1.3)*.2+sin(p.x*.77-p.y*.53+t*2.1)*.08+sin(p.y*1.7+p.x*.9-t*2.9)*.04+(n(p*.6+t*.3)-.5)*.2;}
void main(){if(uHoleAmt>.5&&vW.x>uHole.x&&vW.x<uHole.z&&vW.z>uHole.y&&vW.z<uHole.w)discard;vec2 p=vW.xz-vec2(0.,uFlow*uT*5.);float e=.4;float amp=.34+uFlow*.25;
 vec3 N=normalize(vec3(-(wh(p+vec2(e,0.))-wh(p-vec2(e,0.)))/(2.*e)*amp,1.,-(wh(p+vec2(0.,e))-wh(p-vec2(0.,e)))/(2.*e)*amp));
 vec3 V=normalize(cameraPosition-vW);vec3 R=reflect(-V,N);R.y=abs(R.y);
 float F=.025+.975*pow(1.-max(dot(N,V),0.),5.);
 vec3 base=mix(uDeep,uShal,.5+.5*N.x+.15*sin(vW.x*.02));
 vec3 col=mix(base,sky(R),clamp(F,0.,1.));
 float edge=smoothstep(.72,1.,abs(vUv.x*2.-1.));float fo=0.;
 if(uFoam>0.){float nn=n(p*.5+uT*.4)*.6+n(p*1.9-uT*.8)*.4;fo=uFoam*(edge*nn*1.6+.05*nn);}
 if(uPoolAmt>0.){float dd=length(vW.xz-uPool.xy);float m=smoothstep(uPool.z,uPool.z*.15,dd);float nn=n(p*.35+uT*.6)*.55+n(p*1.3-uT*1.2)*.45;fo+=uPoolAmt*m*smoothstep(.35,.8,nn)*1.2;}
 col=mix(col,vec3(.92,.96,1.)*(1.-uNight*.8)+uSunCol*.05,clamp(fo,0.,1.));
 float fg=1.-exp(-uFogD*uFogD*dot(vW-cameraPosition,vW-cameraPosition)*1.0);col=mix(col,uFog,clamp(fg,0.,1.));
 gl_FragColor=vec4(col,1.);}`;
export function waterMat(opts={}){
  return new THREE.ShaderMaterial({uniforms:{...SKY,uFlow:{value:opts.flow||0},uFoam:{value:opts.foam||0},uPool:{value:new THREE.Vector4(52,60,26,0)},uPoolAmt:{value:0},uHole:{value:new THREE.Vector4(-60,-55,0,0)},uHoleAmt:{value:0}},
   vertexShader:`varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:WATER_FRAG,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}
export function ribbon(pts,width,y,mat,seg=60){
  const cur=new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],y,p[1])),false,'centripetal');const P=[],U=[],I=[];
  for(let i=0;i<=seg;i++){const u=i/seg,p=cur.getPointAt(u),t=cur.getTangentAt(u);const nx=-t.z,nz=t.x;const w=width*(0.5+0.5*Math.min(1,u*8+0.3));
    P.push(p.x+nx*w/2,y,p.z+nz*w/2,p.x-nx*w/2,y,p.z-nz*w/2);U.push(0,u,1,u);}
  for(let i=0;i<seg;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  const m=new THREE.Mesh(g,mat);m.frustumCulled=false;return m;
}
export function buildTerrain(scene){
  const SX=1500,SZ=1500,NX=320,NZ=330,x0=-750,z0=-580;
  const pos=new Float32Array((NX+1)*(NZ+1)*3);let k=0;
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=x0+i*SX/NX,z=z0+j*SZ/NZ;pos[k++]=x;pos[k++]=H(x,z);pos[k++]=z;}
  const idx=[];const hole=(x,z)=>x>-49&&x<-11&&z>33&&z<65;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;
    const cx=x0+(i+.5)*SX/NX,cz=z0+(j+.5)*SZ/NZ;if(hole(cx,cz)&&hole(cx-SX/NX/2,cz-SZ/NZ/2)&&hole(cx+SX/NX/2,cz+SZ/NZ/2))continue;
    idx.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const col=new Float32Array(pos.length),nor=g.attributes.normal.array,r=rng(7);
  for(let i=0;i<pos.length/3;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],ny=nor[i*3+1];const n=fbm(x*.05,z*.05,3),n2=fbm(x*.3,z*.3,2);
    let c=new THREE.Color();
    const grass=new THREE.Color().setHSL(.25+.05*n,.42,.2+.12*n2);const forest=new THREE.Color().setHSL(.3,.38,.13+.08*n);const rock=new THREE.Color().setHSL(.07,.12,.22+.14*n2);const dirt=new THREE.Color().setHSL(.09,.3,.3+.1*n2);const sand=new THREE.Color().setHSL(.11,.3,.42);
    c.copy(grass).lerp(forest,sstep(20,80,y));if(z>300&&z<830&&y<12){const f=fbm(x*.012+5,z*.012,3),st=Math.sin((x*.7+z*.4)*.18)*.5+.5;const crop=new THREE.Color().setHSL(.2+.08*st,.5,.26+.08*f),gold=new THREE.Color().setHSL(.13,.55,.36+.06*st);c.lerp(f>.52?gold:crop,.85*sstep(.42,.5,f)+.15);}
    c.lerp(rock,sstep(.88,.65,ny)); c.lerp(rock,sstep(120,170,y+20*n));
    if(y<3&&y>-9&&z>38)c.lerp(sand,.7); if(y<48&&z<-5)c.lerp(dirt,.8*sstep(52,40,y)); 
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0}));m.receiveShadow=true;m.castShadow=true;scene.add(m);
  // trees
  const tg=merge([new THREE.ConeGeometry(2.4,7,7).translate(0,5.5,0),new THREE.ConeGeometry(1.9,5.5,7).translate(0,8.8,0),new THREE.CylinderGeometry(.35,.45,2.2,5).translate(0,1.1,0)]);
  const N=11000,tm=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({roughness:.9,color:0xffffff}),N);const rr=rng(11),M=new THREE.Matrix4(),q=new THREE.Quaternion(),cc=new THREE.Color();let c=0;
  for(let t=0;t<40000&&c<N;t++){const x=-700+rr()*1400,z=-560+rr()*1450;const y=H(x,z);if(y<3||y>112)continue;if(z<-3&&y<50)continue;if(z>0&&z<75&&Math.abs(x)<110&&y<30)continue;
    if(z>38&&riverDist(x,z)<22)continue;if(x>-60&&x<20&&z>25&&z<80)continue;
    const e=.6;const sl=Math.abs(H(x+e,z)-H(x-e,z))+Math.abs(H(x,z+e)-H(x,z-e));if(sl>1.1)continue;
    if(((x-CITY.x)/150)**2+((z-CITY.z)/108)**2<1)continue;if(roadDist(x,z)[0]<13)continue;
    const s=.7+rr()*1.1;M.compose(V3(x,y-.4,z),q.setFromAxisAngle(V3(0,1,0),rr()*6),V3(s,s*(.85+rr()*.5),s));tm.setMatrixAt(c,M);
    tm.setColorAt(c,cc.setHSL(.27+rr()*.08,.5,.12+rr()*.1));c++;}
  tm.count=c;tm.castShadow=true;scene.add(tm);
  return {terrain:m};
}
export function buildDam(scene,env){
  const conc=concreteTex([176,174,168],1);conc.repeat.set(1/14,1/14);
  const mk=(op)=>new THREE.MeshStandardMaterial({map:conc,roughness:.88,metalness:0,envMapIntensity:.6});
  const damMat=mk();const mats=[damMat];
  const prof=(crest)=>{const zc=9+(50-crest)*27/60;const pts=[[0,-10],[0,crest],[crest==50?9:zc-6,crest],[36,-10]];
    if(crest!=50){pts[2]=[zc-6,crest];pts.splice(3,0,[zc,crest]);} return pts;};
  const slab=(x0,x1,crest)=>{const pts=prof(crest);const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1])));
    let g=new THREE.ExtrudeGeometry(sh,{depth:x1-x0,bevelEnabled:false});g.translate(0,0,-(x1-x0)/2);g.rotateY(Math.PI/2);g.translate((x0+x1)/2,0,0);
    // fix uv: use world xy / zy
    const m=new THREE.Mesh(g,damMat);m.castShadow=m.receiveShadow=true;scene.add(m);return m;};
  slab(-105,20,50);slab(20,80,40);slab(80,105,50);
  const g=new THREE.Group();scene.add(g);
  const piers=[20,31,42,53,64,75].map(x=>x);
  const pierMat=damMat;for(const x of piers){const m=new THREE.Mesh(new THREE.BoxGeometry(2,12,14.5),pierMat);m.position.set(x,46,7.2);m.castShadow=m.receiveShadow=true;g.add(m);}
  const deck=new THREE.Mesh(new THREE.BoxGeometry(61,1.2,9),new THREE.MeshStandardMaterial({color:0x4b4d50,roughness:.9}));deck.position.set(50,52.6,4.5);g.add(deck);
  // crest road + parapet + lamps
  const road=new THREE.Mesh(new THREE.BoxGeometry(210,.5,9),new THREE.MeshStandardMaterial({color:0x3c3e41,roughness:.95}));road.position.set(0,50.25,4.5);g.add(road);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(210,1.1,.35),new THREE.MeshStandardMaterial({color:0xcfd2d6,roughness:.6}));rail.position.set(0,51.1,.25);g.add(rail);const rail2=rail.clone();rail2.position.z=8.75;g.add(rail2);
  const lampG=new THREE.SphereGeometry(.55,8,6),lampM=new THREE.MeshStandardMaterial({color:0x222,emissive:0xffe2a0,emissiveIntensity:0});const lamps=new THREE.InstancedMesh(lampG,lampM,60);const poleG=new THREE.CylinderGeometry(.12,.15,5,6),poles=new THREE.InstancedMesh(poleG,new THREE.MeshStandardMaterial({color:0x777}),60);
  const M=new THREE.Matrix4();let li=0;for(let x=-100;x<=100;x+=7){if(x>16&&x<84)continue;M.setPosition(x,55.2,.4);lamps.setMatrixAt(li,M);M.setPosition(x,52.5,.4);poles.setMatrixAt(li,M);li++;}
  lamps.count=poles.count=li;g.add(lamps,poles);
  // spillway radial gates (plates lifted)
  const gateMat=new THREE.MeshStandardMaterial({color:0xd0a21c,metalness:.6,roughness:.45});const gates=[];
  for(let b=0;b<5;b++){const xc=25.5+11*b;const gm=new THREE.Mesh(new THREE.BoxGeometry(9,8.4,.9),gateMat);gm.position.set(xc,44.2,2.4);gm.castShadow=true;g.add(gm);gates.push(gm);
    const h=new THREE.Mesh(new THREE.BoxGeometry(.5,10,.5),new THREE.MeshStandardMaterial({color:0x888,metalness:.8,roughness:.4}));h.position.set(xc,57,2.4);g.add(h);}
  // downstream face edge lines for cutaway look
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:0x7fd6ff,transparent:true,opacity:0}));edges.visible=false;
  return {damMat,gates,lamps,lampM,group:g,conc,setGhost(v){damMat.transparent=v<.999;damMat.opacity=1-v*.82;damMat.depthWrite=v<.5;damMat.needsUpdate=true;pierMat.opacity=damMat.opacity;}};
}
// waterfall sheets on the downstream face
export function buildSpill(scene){
  const sheets=[];const mat=(amtU)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:SKY.uT,uAmt:{value:0},uNight:SKY.uNight},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float uT,uAmt,uNight;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float y=vUv.y*10.+uT*(6.+uAmt*8.);float s=n(vec2(vUv.x*14.,y))*.6+n(vec2(vUv.x*40.,y*2.))*.4;float edge=smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x);
    float a=clamp(uAmt*(0.55+0.6*s)*edge*smoothstep(0.,.03,vUv.y),0.,1.);vec3 c=mix(vec3(.62,.8,.92),vec3(1.),s*s+vUv.y*.4)*(1.-uNight*.75);gl_FragColor=vec4(c,a*.95);}`});
  // nappe: water leaves the reservoir under the lifted gate, glides over the sill, then runs down the ogee face
  const path=[[1.6,45.4],[3.6,43.4],[6,42.2],[9,41.4],[12,41.0],[13.5,40.8]];const dz=22.5,dy=-50,L=Math.hypot(dz,dy),tz=dz/L,ty=dy/L,nz=-ty,ny=tz;
  for(let s=4;s<=62;s+=5){path.push([13.5+tz*s+nz*(.8+s*.012),40+ty*s+ny*(.8+s*.012)]);}
  for(let b=0;b<5;b++){const xc=25.5+11*b,w0=8.4;const g=new THREE.BufferGeometry();const P=[],U=[],I=[];const n=path.length;
    path.forEach((p,i)=>{const u=i/(n-1),ww=w0*(1+.16*u*u);P.push(xc-ww/2,p[1],p[0],xc+ww/2,p[1],p[0]);U.push(0,1-u,1,1-u);if(i<n-1){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}});
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
    const m=mat();m.side=THREE.DoubleSide;const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);sheets.push(mesh);}
  return sheets;
}
export function buildWater(scene){
  const lakeM=waterMat({});const lake=new THREE.Mesh(new THREE.PlaneGeometry(1200,560).rotateX(-Math.PI/2),lakeM);lake.position.set(0,C.RES,-280+.5);lake.frustumCulled=false;scene.add(lake);
  const rivM=waterMat({flow:1,foam:1});const parts=[ribbon(SPILL,30,C.TAILY,rivM),ribbon(TAIL,22,C.TAILY,rivM),ribbon(MAIN,40,C.TAILY,rivM,100)];parts.forEach(p=>scene.add(p));
  // plunge pool disc below spillway
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(64,52).rotateX(-Math.PI/2),rivM);pool.position.set(52,C.TAILY,60);pool.frustumCulled=false;scene.add(pool);
  return {lakeM,rivM,lake};
}
