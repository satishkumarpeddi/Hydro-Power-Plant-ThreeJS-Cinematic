import * as THREE from 'three';
import {SKY,buildSky,buildTerrain,buildDam,buildSpill,buildWater,H} from './world.js';
const r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(540,960);document.body.append(r.domElement);
const s=new THREE.Scene();
SKY.uHor.value.set(.8,.7,.6);SKY.uTop.value.set(.2,.4,.8);SKY.uSun.value.set(.3,.6,.7).normalize();SKY.uSunCol.value.set(1,.8,.6);SKY.uFog.value.set(.7,.75,.8);SKY.uDeep.value.set(.02,.08,.12);SKY.uShal.value.set(.05,.2,.25);
buildSky(s);buildTerrain(s);const d=buildDam(s);buildSpill(s).forEach(m=>m.material.uniforms.uAmt.value=.8);buildWater(s);
s.add(new THREE.HemisphereLight(0xcfe8ff,0x445533,1.2));const sun=new THREE.DirectionalLight(0xffeedd,3);sun.position.set(100,200,250);s.add(sun);
const cam=new THREE.PerspectiveCamera(50,540/960,1,6000);window.shot=(p,l,f,t)=>{SKY.uT.value=t||0;cam.position.set(...p);cam.lookAt(...l);cam.fov=f||50;cam.updateProjectionMatrix();r.toneMapping=THREE.ACESFilmicToneMapping;r.render(s,cam);};
window.ready=true;
