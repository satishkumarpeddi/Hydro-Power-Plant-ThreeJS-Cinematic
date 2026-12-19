import * as THREE from 'three';
import {clamp,lerp,rng,V3,merge,sweep,concreteTex} from './util.js';
import {Flow} from './flows.js';
import {C,SKY} from './world.js';
const [AX,AZ]=C.AX;
export const steel=(c,r=.35,m=1)=>new THREE.MeshPhysicalMaterial({color:c,metalness:m,roughness:r,clearcoat:.15,envMapIntensity:1.1});
export const paint=(c,r=.42)=>new THREE.MeshPhysicalMaterial({color:c,metalness:.4,roughness:r,clearcoat:.7,clearcoatRoughness:.25});
export function fade(mats,op){for(const m of mats){m.transparent=op<.999;m.opacity=op;m.depthWrite=op>.9;m.needsUpdate=true;}}
const box=(w,h,d,mat,x,y,z,par)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;par&&par.add(m);return m;};
export const PIPE_PTS=[[-30,38,-.5],[-30,37.6,5],[-30,33.2,11.5],[-30,27,17],[-30,20.5,22.5],[-30,15.2,27.8],[-30,11.6,32.5],[-30,9.7,38],[-30,9.1,40.6]].map(p=>V3(...p));
export const PIPE=new THREE.CatmullRomCurve3(PIPE_PTS,false,'centripetal');
const bladeGeo=()=>{const U=14,Vn=6,P=[],I=[];const rc=u=>3.9-3.0*u,yc=u=>1.0-1.6*Math.pow(u,1.6),rb=u=>3.9-1.9*u,yb=u=>-1.0-1.4*Math.pow(u,1.6);
  for(let i=0;i<=U;i++){const u=i/U;for(let j=0;j<=Vn;j++){const v=j/Vn;const r=lerp(rc(u),rb(u),v),y=lerp(yc(u),yb(u),v),th=1.5*u+.12*v;P.push(r*Math.cos(th),y,r*Math.sin(th));}}
  for(let i=0;i<U;i++)for(let j=0;j<Vn;j++){const a=i*(Vn+1)+j,b=a+Vn+1;I.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;};
export function buildRunner(){
  const g=new THREE.Group();const bm=steel(0xc9d1d6,.22,1);bm.side=THREE.DoubleSide;
  const bg=bladeGeo();for(let k=0;k<13;k++){const m=new THREE.Mesh(bg,bm);m.rotation.y=k/13*Math.PI*2;m.castShadow=true;g.add(m);}
  const crown=new THREE.Mesh(new THREE.LatheGeometry([[0,1.5],[1.2,1.3],[2.8,1.0],[3.9,1.0],[3.9,.9],[1.5,.2],[.9,-.6],[0,-1.3]].map(p=>new THREE.Vector2(p[0],p[1])),48),steel(0x9fb0ba,.3,1));crown.material.side=THREE.DoubleSide;g.add(crown);
  const band=new THREE.Mesh(new THREE.LatheGeometry([[3.95,-1.0],[3.5,-1.5],[2.9,-2.0],[2.3,-2.45],[2.05,-2.5]].map(p=>new THREE.Vector2(p[0],p[1])),48),steel(0x9fb0ba,.3,1));band.material.side=THREE.DoubleSide;g.add(band);return g;
}
export function buildPlant(scene,ctx){
  const P={};const conc=concreteTex([185,183,176],1);conc.repeat.set(1/10,1/10);
  const concM=new THREE.MeshStandardMaterial({map:conc,roughness:.9});P.concMats=[concM];
  // ---------- intake structure ----------
  const ig=new THREE.Group();scene.add(ig);P.intake=ig;const iM=new THREE.MeshStandardMaterial({map:conc,roughness:.9});
  box(2,24,10,iM,-37,40,-4.5,ig);box(2,24,10,iM,-23,40,-4.5,ig);box(16,3,10,iM,-30,29.5,-4.5,ig);box(18,3,11,iM,-30,50.5,-4.5,ig);
  const hoist=box(9,4.5,5,paint(0x2f6b9a),-30,54.2,-2,ig);box(.5,9,.5,steel(0x99a),-30,45.5,-2,ig);
  // trash rack
  const rackM=steel(0x6d7378,.5,.9),rg=[];for(let i=0;i<=24;i++)rg.push(new THREE.BoxGeometry(.22,18,.3).translate(-36+i*.5,40,-9.2));
  for(let j=0;j<7;j++)rg.push(new THREE.BoxGeometry(12.2,.35,.5).translate(-30,31.6+j*2.9,-9.1));
  const rack=new THREE.Mesh(merge(rg),rackM);rack.castShadow=true;ig.add(rack);P.rack=rack;
  // gate
  const gate=new THREE.Mesh(new THREE.BoxGeometry(8.6,8.6,.9),paint(0xd9a21c));gate.position.set(-30,38,-1.6);gate.castShadow=true;ig.add(gate);P.gate=gate;P.gateRod=ig.children[ig.children.length-3];
  // ---------- penstock ----------
  const pg=new THREE.Group();scene.add(pg);P.pipeG=pg;
  const pipeMat=paint(0x5f7f95,.4);pipeMat.side=THREE.FrontSide;P.pipeMat=pipeMat;
  const shell=new THREE.Mesh(sweep(PIPE,90,28,()=>3.3),pipeMat);shell.castShadow=true;pg.add(shell);
  const ringM=steel(0x7d8a92,.4);for(let i=0;i<=14;i++){const u=i/14,p=PIPE.getPointAt(u),t=PIPE.getTangentAt(u);const r=new THREE.Mesh(new THREE.TorusGeometry(3.4,.28,8,28),ringM);r.position.copy(p);r.lookAt(p.clone().add(t));pg.add(r);}
  const innerMat=new THREE.ShaderMaterial({uniforms:{uT:SKY.uT,uSpd:{value:1}},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uT,uSpd;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float s=n(vec2(vUv.x*.35-uT*uSpd*.9,vUv.y*3.))*.6+n(vec2(vUv.x*1.2-uT*uSpd*2.,vUv.y*7.))*.4;vec3 c=mix(vec3(.05,.35,.8),vec3(.55,.9,1.),s);gl_FragColor=vec4(c,.55+.35*s);}`});
  const inner=new THREE.Mesh(sweep(PIPE,90,20,()=>3.0,1),innerMat);inner.renderOrder=2;pg.add(inner);P.inner=inner;P.innerMat=innerMat;
  // saddles under exposed section
  for(const [z,y] of [[26.2,15.8],[30.2,12.8]]){box(5,y-3.9,3.2,concM,-30,(y-3.4+3.9)/2,z,pg);}
  // ---------- podium + hall ----------
  const hg=new THREE.Group();scene.add(hg);P.hallG=hg;
  const podM=new THREE.MeshStandardMaterial({map:conc,roughness:.9});const wallM=new THREE.MeshStandardMaterial({color:0xe3ddcc,roughness:.8});const roofM=paint(0x4d6a7a,.5);const glassM=new THREE.MeshPhysicalMaterial({color:0x8fb8cf,metalness:0,roughness:.05,transmission:0,transparent:true,opacity:.35});
  P.podM=podM;P.hallMats=[wallM,roofM,glassM];P.podMats=[podM];
  box(44,20,38,podM,-30,4,49,hg);          // podium y -6..14
  box(1.2,22,26,wallM,-46,25,49,hg);box(1.2,22,26,wallM,-14,25,49,hg);box(32,22,1.2,wallM,-30,25,36,hg);
  box(32,2.2,26.4,roofM,-30,36.2,49,hg);
  // glass front (south) with piers
  for(let i=0;i<5;i++){box(5.6,18,.4,glassM,-43+i*6.5,24,62,hg);box(.8,20,1,wallM,-46+i*6.5,24,62,hg);} box(.8,20,1,wallM,-14,24,62,hg);box(32,2,1,wallM,-30,34.5,62,hg);
  // crane
  const crM=paint(0xd9a21c);box(34,1.6,2.4,crM,-30,31,49,hg);box(2,1.6,26,steel(0x666b70),-45,31,49,hg);box(2,1.6,26,steel(0x666b70),-15,31,49,hg);box(3,2,3,paint(0x2f6b9a),-30,29.2,49,hg);
  P.hallLight=new THREE.PointLight(0xfff0d8,0,70,1.6);P.hallLight.position.set(AX,24,AZ+6);scene.add(P.hallLight);
  // ---------- machine ----------
  const mg=new THREE.Group();mg.position.set(AX,0,AZ);scene.add(mg);P.machine=mg;
  const casM=paint(0x4c7fa4,.4);casM.side=THREE.DoubleSide;
  const cas=new THREE.Mesh(new THREE.TorusGeometry(6.4,2.7,28,72,Math.PI*1.5).rotateX(-Math.PI/2),casM);cas.position.y=8;cas.rotation.y=-Math.PI/4;cas.castShadow=true;mg.add(cas);P.casing=cas;P.casM=casM;
  const inlet=new THREE.Mesh(new THREE.CylinderGeometry(2.7,3.3,3.2,28,1,true).rotateX(Math.PI/2),casM);inlet.position.set(0,8.4,-9.2);mg.add(inlet);
  // stay ring and wicket gates
  const wg=new THREE.Group();wg.position.y=7.6;mg.add(wg);P.wickets=[];const wM=steel(0xd9a21c,.35,.8);
  for(let i=0;i<20;i++){const th=i/20*Math.PI*2;const m=new THREE.Mesh(new THREE.BoxGeometry(1.7,2.9,.32),wM);m.position.set(4.15*Math.cos(th),0,4.15*Math.sin(th));m.userData.th=th;wg.add(m);P.wickets.push(m);}
  const topRing=new THREE.Mesh(new THREE.RingGeometry(3.6,8.8,64,1,0,Math.PI*1.5).rotateX(Math.PI/2),steel(0x58707f,.45));topRing.material.side=THREE.DoubleSide;topRing.position.y=9.15;topRing.rotation.y=-Math.PI/4;mg.add(topRing);P.topRing=topRing;
  const runner=buildRunner();runner.position.y=7.2;mg.add(runner);P.runner=runner;
  // shaft
  const shaftM=steel(0xaab4ba,.25);const shaft=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,17,32),shaftM);shaft.position.y=17.4;shaft.castShadow=true;mg.add(shaft);P.shaft=shaft;
  const shaftG=new THREE.Group();mg.add(shaftG);P.shaftG=shaftG;
  for(const y of [11,14.2]){const f=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,.5,40),steel(0x8795a0,.3));f.position.y=y;shaftG.add(f);}
  const shaftGlow=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,17,24,1,true),new THREE.MeshBasicMaterial({color:0xffa030,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));shaftGlow.position.y=17.4;mg.add(shaftGlow);P.shaftGlow=shaftGlow;
  // draft tube
  const DT=new THREE.CatmullRomCurve3([[0,5.2,0],[0,2.4,0],[0,-.8,1.6],[0,-2.4,6],[0,-1.6,12],[0,.2,17],[0,1.6,19.2]].map(p=>V3(p[0]+AX,p[1],p[2]+AZ)),false,'centripetal');P.DT=DT;
  const dtM=paint(0x39556b,.5);const dt=new THREE.Mesh(sweep(DT,50,28,u=>lerp(2.1,4.6,Math.pow(u,1.3))),dtM);dt.castShadow=true;scene.add(dt);P.draft=dt;P.dtMat=dtM;
  // ---------- generator ----------
  const gg=new THREE.Group();mg.add(gg);P.genG=gg;
  const arc=Math.PI*1.5,Ro=6.6,Ri=4.7;const sh=new THREE.Shape();sh.absarc(0,0,Ro,0,arc,false);sh.absarc(0,0,Ri,arc,0,true);
  const stM=paint(0x3f6f93,.5);stM.side=THREE.DoubleSide;const stator=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:6,bevelEnabled:false,curveSegments:64}).rotateX(-Math.PI/2),stM);stator.position.y=15;stator.rotation.y=-Math.PI/4;stator.castShadow=true;gg.add(stator);P.stator=stator;
  // stator coils (copper, instanced)
  const coilM=new THREE.MeshStandardMaterial({color:0xb4683a,metalness:.8,roughness:.35,emissive:0xff9a1a,emissiveIntensity:0});P.coilM=coilM;
  const NC=90,coils=new THREE.InstancedMesh(new THREE.BoxGeometry(.6,5.6,.9),coilM,NC);const Mx=new THREE.Matrix4(),q=new THREE.Quaternion();let nc=0;
  for(let i=0;i<NC;i++){const th=i/NC*Math.PI*2-Math.PI/4;const rel=((th+Math.PI/4)%(Math.PI*2));if(rel>arc)continue; q.setFromAxisAngle(V3(0,1,0),-th);Mx.compose(V3(Math.cos(th)*Ri*1.0-Math.cos(th)*.4,18,Math.sin(th)*Ri-Math.sin(th)*.4),q,V3(1,1,1));coils.setMatrixAt(nc++,Mx);}
  coils.count=nc;gg.add(coils);
  const rg2=new THREE.Group();rg2.position.y=18;gg.add(rg2);P.rotor=rg2;
  const rotM=paint(0xe3791d,.4);for(let i=0;i<24;i++){const th=i/24*Math.PI*2;const m=new THREE.Mesh(new THREE.BoxGeometry(1.0,5,1.3),rotM);m.position.set(4.05*Math.cos(th),0,4.05*Math.sin(th));m.rotation.y=-th;m.castShadow=true;rg2.add(m);}
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,5.2,48,1,true),steel(0x5a6670,.5));rim.material.side=THREE.DoubleSide;rg2.add(rim);
  for(let i=0;i<12;i++){const th=i/12*Math.PI*2;const m=new THREE.Mesh(new THREE.BoxGeometry(3.4,.5,.6),steel(0x6b7780,.4));m.position.set(1.9*Math.cos(th),2.4,1.9*Math.sin(th));m.rotation.y=-th;rg2.add(m);}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.7,5.4,32),steel(0x8a98a2,.3));rg2.add(hub);
  const exc=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,2.6,32),paint(0xe3791d,.4));exc.position.set(0,23.9,0);gg.add(exc);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,1.1,32),steel(0x6b7780,.4));cap.position.set(0,21.6,0);gg.add(cap);
  for(let i=0;i<6;i++){const th=i/6*Math.PI*2;const m=new THREE.Mesh(new THREE.BoxGeometry(5,.8,.8),steel(0x6b7780,.4));m.position.set(Math.cos(th)*3.5,21.4,Math.sin(th)*3.5);m.rotation.y=-th;gg.add(m);}
  // magnetic field loops (rotate with rotor)
  const fg=new THREE.Group();fg.position.y=18;rg2.add(fg);P.fieldG=fg;const fM=new THREE.MeshBasicMaterial({color:0x66e0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});P.fieldM=fM;
  for(let i=0;i<12;i++)for(const yy of [-1.8,0,1.8]){const th0=i/12*Math.PI*2,th1=(i+1)/12*Math.PI*2,mid=(th0+th1)/2;
    const pts=[];for(let k=0;k<=18;k++){const s=k/18;const a=lerp(th0,th1,s);const r=4.4+3.3*Math.sin(s*Math.PI)*0.9;pts.push(V3(Math.cos(a)*r,yy*(1-.25*Math.sin(s*Math.PI)),Math.sin(a)*r));}
    const c=new THREE.CatmullRomCurve3(pts);fg.add(new THREE.Mesh(new THREE.TubeGeometry(c,18,.07,5,false),fM));}
  // ---------- transformer ----------
  const tg=new THREE.Group();tg.position.set(4,4,AZ);scene.add(tg);P.trans=tg;
  const tankM=paint(0x8fb09f,.5);const tM=[tankM];P.transMats=tM;
  const tank=box(10,7,7.5,tankM,0,3.5,0,tg);box(11,.5,8.5,steel(0x555),0,.25,0,tg);box(9,.5,6.5,tankM,0,7.3,0,tg);
  for(let i=0;i<16;i++)box(.25,6,3.2,tankM,5.2+(i%2)*.0,3.2,-3.4+i*.46,tg);
  const cons=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,8,24).rotateZ(Math.PI/2),paint(0x8fb09f,.5));cons.position.set(0,9.4,0);cons.castShadow=true;tg.add(cons);
  const bushG=new THREE.LatheGeometry([[.5,0],[.5,.5],[1,.7],[.5,.9],[.5,1.5],[.95,1.7],[.45,1.9],[.45,2.6],[.9,2.8],[.4,3],[.4,3.8],[.8,4],[.35,4.2],[.35,5.4],[.2,5.6]].map(p=>new THREE.Vector2(p[0],p[1])),16);
  const bushM=new THREE.MeshPhysicalMaterial({color:0xa07a5a,roughness:.25,clearcoat:1});
  for(let i=0;i<3;i++){const b=new THREE.Mesh(bushG,bushM);b.position.set(-2+i*2,7.5,1.7);b.scale.set(1,1.3,1);tg.add(b);}
  for(let i=0;i<3;i++){const b=new THREE.Mesh(bushG,bushM);b.scale.set(.6,.9,.6);b.rotation.z=Math.PI/2;b.position.set(-5.4,3.6,-2+i*2);tg.add(b);}
  // internal core+coils (shown when tank ghosts)
  const ig2=new THREE.Group();tg.add(ig2);P.transInner=ig2;ig2.visible=false;
  const coreM=steel(0x6c7478,.5);for(const x of [-2.6,0,2.6])box(1.2,5.4,1.6,coreM,x,3.6,0,ig2);box(7.4,.9,1.6,coreM,0,6.6,0,ig2);box(7.4,.9,1.6,coreM,0,.8,0,ig2);
  const priM=new THREE.MeshStandardMaterial({color:0xd0803a,metalness:.8,roughness:.3,emissive:0xff8a1a,emissiveIntensity:.3});P.priM=priM;
  const secM=new THREE.MeshStandardMaterial({color:0xcfd5db,metalness:.8,roughness:.3,emissive:0x66aaff,emissiveIntensity:.25});P.secM=secM;
  const helix=(r,h,turns,tube,mat,x)=>{const pts=[];for(let k=0;k<=turns*14;k++){const s=k/(turns*14);const a=s*turns*Math.PI*2;pts.push(V3(Math.cos(a)*r,s*h,Math.sin(a)*r));}const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),turns*14,tube,6,false),mat);m.position.set(x,1.2,0);ig2.add(m);};
  for(const x of [-2.6,0,2.6]){helix(1.35,4.6,5,.16,priM,x);helix(1.85,4.6,14,.07,secM,x);}
  // bus cable gen -> transformer
  const BUS=new THREE.CatmullRomCurve3([V3(AX+6.4,18,AZ+0),V3(-14,18,AZ),V3(-9,15.5,AZ),V3(-6,11,AZ),V3(-1,7.2,AZ)],false,'centripetal');P.BUS=BUS;
  const cab=new THREE.Mesh(new THREE.TubeGeometry(BUS,40,.32,8,false),new THREE.MeshStandardMaterial({color:0xb4683a,metalness:.7,roughness:.35,emissive:0xff8a1a,emissiveIntensity:0}));scene.add(cab);P.cab=cab;
  // ---------- flows ----------
  const appr=[[-30,43,-52],[-30,41.5,-30],[-30,39.5,-12],[-30,38.3,-3.5]].map(p=>V3(...p));
  const f1c=new THREE.CatmullRomCurve3([...appr,...PIPE_PTS.slice(0)],false,'centripetal');
  P.flow1=new Flow(f1c,{count:2600,size:.34,color:0x4cb7ff,spread:1,width:u=>u<.12?lerp(12,2.6,u/.12):2.4,seed:2,alpha:.85});scene.add(P.flow1.pts);
  const sp=[];for(let k=0;k<=40;k++){const s=k/40;const th=-Math.PI/2+s*Math.PI*2;const r=lerp(6.4,4.4,s);sp.push(V3(AX+r*Math.cos(th),8.2-s*.3,AZ+r*Math.sin(th)));}
  const inw=[[3.6,7.6],[2.9,6.4],[2.2,5.2],[1.1,3.8]].map(([r,y])=>V3(AX+r*Math.cos(Math.PI/2*.2)+0,y,AZ+r*Math.sin(.3)));
  const dtp=[];for(let k=1;k<=20;k++)dtp.push(DT.getPointAt(k/20));
  const tail=[[AX,1.6,AZ+22],[-30,2.6,92],[-24,2.4,120],[-8,2.4,150],[10,2.4,172],[24,2.4,210],[24,2.4,235]].map(p=>V3(...p));
  const f2pts=[V3(AX,8.3,AZ-8.4),...sp.slice(1),...inw,...dtp,...tail];
  const f2c=new THREE.CatmullRomCurve3(f2pts,false,'centripetal');const L2=f2c.getLength();
  P.flow2=new Flow(f2c,{count:3000,size:.3,color:0x66c8ff,spread:1,seed:4,width:u=>{const d=u*L2;return d<95?1.7:d<130?lerp(1.7,3.6,(d-95)/35):lerp(3.6,8,clamp((d-130)/60));},alpha:.8});scene.add(P.flow2.pts);P.f2len=L2;
  P.flowBus=new Flow(BUS,{count:260,size:.45,color:0xffd54a,spread:.12,seed:6,alpha:1,glow:1.6});scene.add(P.flowBus.pts);
  const ring=[];for(let k=0;k<=36;k++){const a=k/36*Math.PI*2;ring.push(V3(AX+Math.cos(a)*4.95,15.8+((k%2)?0:.0),AZ+Math.sin(a)*4.95));}
  P.coilFlow=new Flow(new THREE.CatmullRomCurve3(ring,true),{count:360,size:.32,color:0xffe07a,spread:.5,seed:8,alpha:1,glow:1.5});scene.add(P.coilFlow.pts);
  // debris
  const dg=new THREE.InstancedMesh(merge([new THREE.BoxGeometry(2.4,.25,.5),new THREE.PlaneGeometry(.8,.8).rotateX(-Math.PI/2).translate(0,.1,0)]),new THREE.MeshStandardMaterial({color:0x6b4f2a,roughness:.9}),60);P.debris=dg;scene.add(dg);dg.frustumCulled=false;
  const rr=rng(21);P.debrisSeed=Array.from({length:60},()=>({x:-35+rr()*10.5,y:42+rr()*4.6,z0:-70-rr()*60,v:2+rr()*2.2,rot:rr()*6,tw:rr(),s:.6+rr()*.9,leaf:rr()>.45}));
  // underwater cut-away volume
  const vol=new THREE.Mesh(new THREE.BoxGeometry(60,53,55),new THREE.MeshBasicMaterial({color:0x2a8fc4,transparent:true,opacity:0,depthWrite:false}));vol.position.set(-30,20.5,-27.5);scene.add(vol);P.vol=vol;vol.renderOrder=1;
  const volE=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(60,53,55)),new THREE.LineBasicMaterial({color:0x8fe6ff,transparent:true,opacity:0}));volE.position.copy(vol.position);scene.add(volE);P.volE=volE;
  return P;
}
