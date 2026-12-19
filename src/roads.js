import * as THREE from 'three';
import {roadData,RW,SKY} from './world.js';
import {rng,V3,merge,lerp,clamp} from './util.js';
// Highway from the dam toe to the city + powerhouse access road (bridging the spill channel), lamps, and moving traffic.
export function buildRoads(scene){
  const R=roadData();const grp=new THREE.Group();scene.add(grp);
  // asphalt texture: speckle, white edge lines, dashed centre line (one dash cycle = 24 world units along v)
  const cv=document.createElement('canvas');cv.width=128;cv.height=256;const g=cv.getContext('2d');const rr=rng(5);
  g.fillStyle='#34363b';g.fillRect(0,0,128,256);for(let i=0;i<5000;i++){const v=40+rr()*40|0;g.fillStyle=`rgb(${v},${v},${v+4})`;g.fillRect(rr()*128,rr()*256,1+rr()*1.5,1+rr()*1.5)}
  g.fillStyle='#e8e8e0';g.fillRect(9,0,3,256);g.fillRect(116,0,3,256);g.fillStyle='#f2c23a';g.fillRect(62,0,4,128);
  const tex=new THREE.CanvasTexture(cv);tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const asph=new THREE.MeshStandardMaterial({map:tex,roughness:.82,metalness:0});
  const shoulder=new THREE.MeshStandardMaterial({color:0x7a6f5e,roughness:1});
  const conc=new THREE.MeshStandardMaterial({color:0xb9b6ae,roughness:.9});
  const decks=[];const rails=[];const lampPos=[];const lampG=[];
  const ribbon=(r,w,dy,mat,uvScale)=>{const P=[],U=[],I=[];let acc=0;const n=r.pts.length;
    for(let i=0;i<n;i++){const a=r.pts[Math.max(0,i-1)],b=r.pts[Math.min(n-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
      if(i)acc+=Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]);const nx=-tz,nz=tx,x=r.pts[i][0],z=r.pts[i][1],y=r.y[i]+dy;
      P.push(x-nx*w,y,z-nz*w,x+nx*w,y,z+nz*w);U.push(0,acc/24*uvScale,1,acc/24*uvScale);}
    for(let i=0;i<n-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}
    const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.Float32BufferAttribute(P,3));gm.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));gm.setIndex(I);gm.computeVertexNormals();
    const m=new THREE.Mesh(gm,mat);m.receiveShadow=true;grp.add(m);return m;};
  R.forEach((r,ri)=>{ribbon(r,RW+1.6,.06,shoulder,1);ribbon(r,RW,.16,asph,1);
    const n=r.pts.length;
    // bridge: concrete deck slab, parapets, piers
    const B=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=[];
    for(let i=0;i<n-1;i++){if(!(r.bridge[i]&&r.bridge[i+1]))continue;const a=r.pts[i],b=r.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),yy=(r.y[i]+r.y[i+1])/2,ang=Math.atan2(dx,dz);
      Q.setFromAxisAngle(V3(0,1,0),ang);const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      const slab=new THREE.BoxGeometry(2*RW+2.4,1.4,L+.2);B.compose(V3(mx,yy-.6,mz),Q,V3(1,1,1));slab.applyMatrix4(B);decks.push(slab);
      for(const s of [-1,1]){const rl=new THREE.BoxGeometry(.5,1.3,L+.1);const ox=Math.cos(ang)*s*(RW+.9),oz=-Math.sin(ang)*s*(RW+.9);B.compose(V3(mx+ox,yy+.85,mz+oz),Q,V3(1,1,1));rl.applyMatrix4(B);rails.push(rl);}
      if(i%4===0){const pier=new THREE.BoxGeometry(2*RW,yy+9,2.2);B.compose(V3(mx,(yy-9)/2-.4,mz),Q,V3(1,1,1));pier.applyMatrix4(B);decks.push(pier);}}
    // lamp posts every ~36 units, alternating sides
    for(let i=6;i<n-3;i+=12){const a=r.pts[i-1],b=r.pts[i+1];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz);tx/=l;tz/=l;const s=(i/12|0)%2?1:-1;
      const x=r.pts[i][0]+(-tz)*s*(RW+2.1),z=r.pts[i][1]+tx*s*(RW+2.1),y=r.y[i];lampPos.push([x,y,z]);
      lampG.push(new THREE.CylinderGeometry(.16,.22,8.4,6).translate(x,y+4.2,z),new THREE.BoxGeometry(1.8,.18,.5).translate(x+(-tz)*-s*.9,y+8.4,z+tx*-s*.9));
      lampPos[lampPos.length-1]=[x+(-tz)*-s*1.6,y+8.2,z+tx*-s*1.6];}
  });
  if(decks.length){const dm=new THREE.Mesh(merge(decks),conc);dm.castShadow=dm.receiveShadow=true;grp.add(dm);const rm=new THREE.Mesh(merge(rails),conc);rm.castShadow=true;grp.add(rm);}
  const poles=new THREE.Mesh(merge(lampG),new THREE.MeshStandardMaterial({color:0x4a4f55,metalness:.7,roughness:.5}));poles.castShadow=true;grp.add(poles);
  const U={uNight:SKY.uNight,uScale:{value:800}};
  const glowMat=(size)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,
    vertexShader:`uniform float uScale;attribute vec3 aC;varying vec3 vC;void main(){vC=aC;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(${size.toFixed(1)}*uScale/max(-mv.z,1.),1.5,26.);}`,
    fragmentShader:`uniform float uNight;varying vec3 vC;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;if(d>1.)discard;gl_FragColor=vec4(vC*(.35+1.4*uNight),smoothstep(1.,.1,d)*(.25+.75*uNight));}`});
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lampPos.flat(),3));lg.setAttribute('aC',new THREE.Float32BufferAttribute(lampPos.flatMap(()=>[1,.72,.35]),3));
  const lamps=new THREE.Points(lg,glowMat(2.2));lamps.frustumCulled=false;grp.add(lamps);
  // ---- traffic ----
  const NC=34,main=R[0],cars=[];const cr=rng(21);const cols=[0xd9d9d9,0x1b3a6b,0xa3201c,0x222222,0xe6b422,0x2f6e4f,0xbfc3c7,0x6b6f74];
  for(let i=0;i<NC;i++)cars.push({u:cr(),v:(11+cr()*13)/main.len,dir:i%2?1:-1,truck:cr()<.14,col:cols[i%cols.length],lane:1.6+cr()*.5});
  const body=new THREE.InstancedMesh(new THREE.BoxGeometry(1.9,1.1,4.3),new THREE.MeshStandardMaterial({roughness:.35,metalness:.5}),NC);
  const cab=new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.8,2.2),new THREE.MeshStandardMaterial({color:0x10151a,roughness:.15,metalness:.7}),NC);
  cars.forEach((c,i)=>body.setColorAt(i,new THREE.Color(c.truck?0xc9c2b4:c.col)));body.castShadow=cab.castShadow=true;grp.add(body,cab);
  const hp=new Float32Array(NC*4*3),hc=new Float32Array(NC*4*3);for(let i=0;i<NC;i++)for(let k=0;k<4;k++){const h=k<2;hc.set(h?[1,.95,.78]:[1,.08,.05],(i*4+k)*3)}
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(hp,3));hg.setAttribute('aC',new THREE.BufferAttribute(hc,3));
  const heads=new THREE.Points(hg,glowMat(1.3));heads.frustumCulled=false;grp.add(heads);
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),pos=new THREE.Vector3(),sc=new THREE.Vector3();
  function update(t){const n=main.pts.length-1;
    cars.forEach((c,i)=>{let u=(c.u+c.dir*c.v*t)%1;if(u<0)u+=1;const f=u*n,k=Math.min(n-1,Math.floor(f)),w=f-k;
      const x=lerp(main.pts[k][0],main.pts[k+1][0],w),z=lerp(main.pts[k][1],main.pts[k+1][1],w),y=lerp(main.y[k],main.y[k+1],w);
      let tx=main.pts[k+1][0]-main.pts[k][0],tz=main.pts[k+1][1]-main.pts[k][1];const l=Math.hypot(tx,tz);tx/=l;tz/=l;
      const side=c.dir>0?1:-1,ox=-tz*side*c.lane,oz=tx*side*c.lane,fx=tx*c.dir,fz=tz*c.dir,ang=Math.atan2(fx,fz);
      q.setFromAxisAngle(V3(0,1,0),ang);const s=c.truck?1.5:1;sc.set(s,c.truck?1.5:1,c.truck?1.9:1);
      pos.set(x+ox,y+.8+(c.truck?.3:0),z+oz);M.compose(pos,q,sc);body.setMatrixAt(i,M);
      pos.set(x+ox-fx*.2,y+1.65+(c.truck?.9:0),z+oz-fz*.2);sc.set(s,c.truck?1.2:1,c.truck?.8:1);M.compose(pos,q,sc);cab.setMatrixAt(i,M);
      const hl=c.truck?4.1:2.2,lx=-fz*.7*s,lz=fx*.7*s;const b=i*12,Y=y+.9+(c.truck?.4:0);
      hp.set([x+ox+fx*hl+lx,Y,z+oz+fz*hl+lz,x+ox+fx*hl-lx,Y,z+oz+fz*hl-lz,x+ox-fx*hl+lx,Y,z+oz-fz*hl+lz,x+ox-fx*hl-lx,Y,z+oz-fz*hl-lz],b);});
    body.instanceMatrix.needsUpdate=cab.instanceMatrix.needsUpdate=true;if(body.instanceColor)body.instanceColor.needsUpdate=true;hg.attributes.position.needsUpdate=true;}
  update(0);
  return {update,U,group:grp};
}
