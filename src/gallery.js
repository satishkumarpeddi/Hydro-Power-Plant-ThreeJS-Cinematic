import * as THREE from 'three';
import {V3,lerp,merge} from './util.js';
import {steel,paint,buildRunner} from './plant.js';
import {SKY} from './world.js';
export const GY=-800;
export function buildGallery(scene){
  const g=new THREE.Group();g.position.set(0,GY,0);scene.add(g);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(160,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,fog:false,depthWrite:false,vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=mix(vec3(.02,.04,.07),vec3(.06,.12,.2),smoothstep(-.2,.8,h));gl_FragColor=vec4(c,1.);}`}));g.add(dome);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(90,64).rotateX(-Math.PI/2),new THREE.MeshPhysicalMaterial({color:0x0b1722,metalness:.6,roughness:.18}));g.add(floor);
  const glow=new THREE.MeshBasicMaterial({color:0x55c8ff,transparent:true,opacity:.9,blending:THREE.AdditiveBlending});
  const items={};const xs={pelton:-34,francis:0,kaplan:34};
  for(const k in xs){const ped=new THREE.Mesh(new THREE.CylinderGeometry(13,14,2,48),steel(0x24323f,.35,.9));ped.position.set(xs[k],1,0);g.add(ped);const ring=new THREE.Mesh(new THREE.TorusGeometry(13.1,.18,8,64).rotateX(Math.PI/2),glow);ring.position.set(xs[k],2.05,0);g.add(ring);}
  // Pelton
  const pg=new THREE.Group();pg.position.set(xs.pelton,11,0);g.add(pg);items.pelton=pg;const wheel=new THREE.Group();pg.add(wheel);items.pw=wheel;
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(6.6,6.6,.9,48).rotateX(Math.PI/2),steel(0xaab4ba,.3));wheel.add(disc);
  const cup=new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2);const bm=steel(0xd0d6da,.2);bm.side=THREE.DoubleSide;
  for(let i=0;i<20;i++){const th=i/20*Math.PI*2;const b=new THREE.Group();for(const s of [-1,1]){const m=new THREE.Mesh(cup,bm);m.scale.set(1.3,1.05,1.9);m.rotation.x=-Math.PI/2; m.position.z=s*1.05;b.add(m);}
    b.position.set(Math.cos(th)*7.5,Math.sin(th)*7.5,0);b.rotation.z=th-Math.PI/2+.0;wheel.add(b);}
  const hubP=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,3.4,24).rotateX(Math.PI/2),steel(0x7a858c,.3));wheel.add(hubP);
  const noz=new THREE.Mesh(new THREE.ConeGeometry(1.3,5,24).rotateZ(-Math.PI/2),paint(0xd9a21c));noz.position.set(-14,-7.7,0);pg.add(noz);
  const pipeP=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.7,16,24).rotateZ(Math.PI/2),paint(0x5f7f95));pipeP.position.set(-20,-7.7,0);pg.add(pipeP);
  const jetMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:SKY.uT,uAmt:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uT,uAmt;varying vec2 vUv;void main(){float s=.5+.5*sin(vUv.y*40.-uT*40.);vec3 c=mix(vec3(.3,.7,1.),vec3(1.),s*.7);gl_FragColor=vec4(c*1.4,uAmt*(.7+.3*s));}`});
  const jet=new THREE.Mesh(new THREE.CylinderGeometry(.42,.34,12,12).rotateZ(Math.PI/2),jetMat);jet.position.set(-4.2,-7.7,0);pg.add(jet);items.jetMat=jetMat;
  // Francis
  const fg=new THREE.Group();fg.position.set(xs.francis,11,0);g.add(fg);const fr=buildRunner();fr.scale.setScalar(1.65);fg.add(fr);items.fr=fr;
  const fcas=new THREE.Mesh(new THREE.TorusGeometry(10.5,3.2,24,64,Math.PI*1.5).rotateX(-Math.PI/2),paint(0x4c7fa4,.4));fcas.material.side=THREE.DoubleSide;fcas.rotation.y=-Math.PI/4;fcas.position.y=0;fg.add(fcas);
  const fsh=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,12,24),steel(0xaab4ba,.25));fsh.position.y=9;fg.add(fsh);
  const fin=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.9,6,24,1,true).rotateZ(Math.PI/2),paint(0x4c7fa4,.4));fin.position.set(-14,0,0);fg.add(fin);
  // Kaplan
  const kg=new THREE.Group();kg.position.set(xs.kaplan,11,0);g.add(kg);const tube=new THREE.Mesh(new THREE.CylinderGeometry(6.4,6.4,9,48,1,true),paint(0x4c7fa4,.4));tube.material.side=THREE.DoubleSide;tube.scale.set(1,1,1);kg.add(tube);
  const kr=new THREE.Group();kg.add(kr);items.kr=kr;kr.add(new THREE.Mesh(new THREE.SphereGeometry(1.9,24,16),steel(0xaab4ba,.25)));
  for(let i=0;i<5;i++){const th=i/5*Math.PI*2;const pv=new THREE.Group();pv.rotation.y=th;const bl=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),steel(0xc9d1d6,.2));bl.scale.set(3.6,.35,1.5);bl.position.set(3.9,0,0);bl.rotation.x=.55;pv.add(bl);kr.add(pv);}
  const ksh=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,10,20),steel(0xaab4ba,.25));ksh.position.y=7;kg.add(ksh);
  const flowM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:SKY.uT},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uT;varying vec2 vUv;void main(){float s=.5+.5*sin(vUv.y*30.+uT*18.+vUv.x*20.);gl_FragColor=vec4(mix(vec3(.2,.6,1.),vec3(1.),s*.6),.28);}`});
  const kfl=new THREE.Mesh(new THREE.CylinderGeometry(5.8,5.8,16,32,1,true),flowM);kfl.position.y=2;kg.add(kfl);
  // head columns
  const col=(x,h,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(5,h,5),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(x,2+h/2,-24);g.add(m);const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5,h,5)),new THREE.LineBasicMaterial({color:0x9fe8ff}));e.position.copy(m.position);g.add(e);return m;};
  items.cols=[col(xs.pelton,46,0x2d9bff),col(xs.francis,26,0x2d9bff),col(xs.kaplan,11,0x2d9bff)];
  const l1=new THREE.PointLight(0x9fd8ff,3000,120,1.6);l1.position.set(0,50,40);g.add(l1);const l2=new THREE.PointLight(0xffd9a0,2000,120,1.6);l2.position.set(0,24,30);g.add(l2);
  items.group=g;items.xs=xs;return items;
}
