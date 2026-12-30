// People: skinned by a pose texture, so that a whole crowd is a few draw calls. Each person has 17 body bones
// and six face controls (jaw, eyelids, two brows, two mouth corners).
import * as THREE from '../vendor/three.module.js';
import {rnd,clamp,lerp} from './data.js';
import {PD,CLIPS} from './models.js';
const C=c=>new THREE.Color(c),pick=(a,r)=>C(a[r*a.length|0]);
const SKIN=[0x8f6246,0xa3765a,0xb58a6b,0x7a523c],SH=[0x3f5a78,0x5a2f2a,0x7c7a72,0x4c5a3c,0x26292f,0x6b4a30,0x8ba0b4,0x7a2e2e,0x34465c,0xb39a6c],SU=[0x2a2d33,0x26324a,0x4a4a4c,0x5b4a3c,0x8b8476],KU=[0xf4f2ea,0xe9dfc6,0xf4f2ea,0x9fb4c8,0xc9a24a,0x7d2f35,0x5f7a58],SA=[0xb0264a,0xd2872a,0x1f7a68,0x7a3f8f,0xd65f8a,0x2f5fa8,0xc4b12f],PT=[0x22252b,0x2c3a4e,0x5b4d3b,0x8a806c,0x35353b],PG=[0xf3f1ea,0xf3f1ea,0xc7301f,0xd98a1f,0xe4d8b4];
// who somebody is and what they wear
export function look(s,o={}){const f=o.f??(o.kind?o.kind==='woman':rnd(s)<.34),pg=o.pagri!==undefined?o.pagri:!f&&rnd(s+5)<.2?pick(PG,rnd(s+6)):null,r=rnd(s+8),old=rnd(s+4)<.2;const kind=o.kind||(f?'woman':pg?'tau':r<.42?'kur':r<.9?'cas':'biz');
  return{kind,f,skin:pick(SKIN,rnd(s+1)),shirt:pick(kind==='woman'?SA:kind==='kur'||kind==='tau'?KU:kind==='biz'?SU:SH,rnd(s+2)),pant:kind==='kur'||kind==='tau'?C(0xece8dc):kind==='woman'?pick([0xf0ece2,0x2a2a33,0xd8b26a,0x8c2440],rnd(s+3)):pick(PT,rnd(s+3)),hair:C(old&&!f?0x9a9893:0x14100d),sc:f?.98:.96+rnd(s+7)*.09,id:s,...o,pagri:pg}}
const NB=23,W=NB*3+3,CAP=128,data=new Float32Array(W*CAP*4),tex=new THREE.DataTexture(data,W,CAP,THREE.RGBAFormat,THREE.FloatType);tex.minFilter=tex.magFilter=THREE.NearestFilter;
const SKG=`uniform highp sampler2D poseT;attribute float slot;attribute vec4 si,sw;
  mat4 poseM(){int s=int(slot+.5);mat4 m=mat4(0.);for(int k=0;k<4;k++){if(sw[k]<.004)continue;int b=int(si[k]*1.+.5)*3;m+=sw[k]*transpose(mat4(texelFetch(poseT,ivec2(b,s),0),texelFetch(poseT,ivec2(b+1,s),0),texelFetch(poseT,ivec2(b+2,s),0),vec4(0.,0.,0.,1.)));}return m;}`;
function mats(d){const M=new THREE.MeshStandardMaterial({map:d.map,envMapIntensity:.9}),v=a=>`vec3(${(a||[1,1,1]).map(x=>Math.max(.004,x).toFixed(4)).join()})`,U=s=>{s.uniforms.poseT={value:tex}};
  M.onBeforeCompile=s=>{U(s);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n${SKG}\nattribute vec4 vc,vm;varying vec4 vC_;varying vec4 vM_;varying vec3 cP_,cH_,cS_;`)
     .replace('#include <beginnormal_vertex>','mat4 pm_=poseM();vec3 objectNormal=mat3(pm_)*normal;').replace('#include <begin_vertex>',`vec3 transformed=(pm_*vec4(position,1.)).xyz;vC_=vec4(pow(vc.rgb,vec3(2.2)),1.);vM_=vm;{int s=int(slot+.5);cP_=texelFetch(poseT,ivec2(${NB*3},s),0).rgb;cH_=texelFetch(poseT,ivec2(${NB*3+1},s),0).rgb;cS_=texelFetch(poseT,ivec2(${NB*3+2},s),0).rgb;}`)
     .replace('#include <color_vertex>','vColor=vec4(instanceColor.rgb,1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC_;varying vec4 vM_;varying vec3 cP_,cH_,cS_;')
     .replace('#include <color_fragment>',`{vec3 c=diffuseColor.rgb*vC_.rgb;float g=floor(vM_.w*5.+.5);const vec3 L=vec3(.3,.59,.11);
       if(g==1.)c=vColor.rgb*min(1.9,pow(dot(c,L)/dot(${v(d.mean[1])},L),.75));else if(g==2.)c=cP_*min(2.2,dot(c,L)/dot(${v(d.mean[2])},L));else if(g==3.)c=cH_*min(2.5,dot(c,L)/dot(${v(d.mean[3])},L));else if(g>3.){vec3 q=c/(g==4.?${v(d.mean[4])}:${v(d.mean[5])});q=mix(vec3(dot(q,L)),q,.6);c=min(vec3(.95),pow(q,vec3(.9))*cS_);};diffuseColor.rgb=c;}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=vM_.x;')};M.customProgramCacheKey=()=>'person'+JSON.stringify(d.mean);
  const Z=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});Z.onBeforeCompile=s=>{U(s);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n${SKG}`).replace('#include <begin_vertex>','vec3 transformed=(poseM()*vec4(position,1.)).xyz;')};return[M,Z]}
const inst={};let near2=196,slot=0,camP=new THREE.Vector3();
export function initPersons(sc,q){near2=q?.hq?22*22:q?.post?13*13:9*9;for(const k in PD){const d=PD[k];d.Jv=d.J.map(a=>new THREE.Vector3(...a));d.off=PAR.map((p,i)=>p<0?d.Jv[i].clone():d.Jv[i].clone().sub(d.Jv[p]));const[M,Z]=mats(d);
    inst[k]=d.lod.map((g0,l)=>{const n=l?90:26,g=g0.clone(),m=new THREE.InstancedMesh(g,M,n);g.setAttribute('slot',new THREE.InstancedBufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage));m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,C(0xffffff));m.customDepthMaterial=Z;m.castShadow=true;m.receiveShadow=l===0;m.frustumCulled=false;m.count=0;m.visible=false;sc.add(m);return m})}}
const PAR=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15];
const Q=()=>new THREE.Quaternion(),V=()=>new THREE.Vector3(),qs=PAR.map(Q),ps=PAR.map(V),qa=Q(),qb=Q(),va=V(),vb=V(),AX=new THREE.Vector3(1,0,0),AY=new THREE.Vector3(0,1,0),m4=new THREE.Matrix4(),root=new THREE.Matrix4(),eu=new THREE.Euler(0,0,0,'YXZ'),sv=V(),hip=V();
// adds a clip at phase 0..1 with a weight
function sample(c,ph,w,first){const n=c.n,f=((ph%1)+1)%1*n,a=f|0,b=(a+1)%n,t=f-a;for(let i=0;i<17;i++){qa.fromArray(c.q,(a*17+i)*4);qb.fromArray(c.q,(b*17+i)*4);qa.slerp(qb,t);if(first)qs[i].copy(qa);else qs[i].slerp(qa,w)}for(let k=0;k<3;k++){const h=lerp(c.h[a*3+k],c.h[b*3+k],t);hip.setComponent(k,first?h:lerp(hip.getComponent(k),h,w))}}
// points a limb in a direction
const aim=(D,b,c,x,y,z,w=1)=>{va.copy(D.Jv[c]).sub(D.Jv[b]).normalize();qa.setFromUnitVectors(va,vb.set(x,y,z).normalize());if(w<1)qs[b].slerp(qa,w);else qs[b].copy(qa)};
// expressions: jaw, eyelids, brows up or down, smile
const MOOD={calm:[0,0,0,0],happy:[.12,0,.35,1],angry:[.12,0,-1,-.75],scared:[.75,0,1,-.4],sad:[0,.25,.5,-.9],smirk:[0,.15,.2,.6]};
export function face(p,mood,talk,t){const f=p.fc||(p.fc=[0,0,0,0]),m=MOOD[mood]||MOOD.calm,s=(p.look?.id||0)*1.7+(p.id||0);const q=(t*.23+s*.37)%1,bl=q<.028?1:q>.5&&q<.522&&(s|0)%2?1:0,j=talk?clamp(.45+.4*Math.sin(t*13+s)+.35*Math.sin(t*21.3+s*2),0,1):0;for(let i=0;i<4;i++)f[i]+=((i===0?Math.max(m[0],j):i===1?Math.max(m[1],bl):m[i]+(talk&&i===2?.25*Math.sin(t*3.1+s):0))-f[i])*(i===1?.65:i===0?.5:.2);return f}
export const headY=L=>(PD[L.kind].Jv[4].y+.07)*L.sc;
export const begin=(cam)=>{slot=0;if(cam)camP.copy(cam.position);for(const k in inst)for(const m of inst[k])m.count=0};
export const end=()=>{tex.needsUpdate=slot>0;for(const k in inst)for(const m of inst[k]){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.geometry.attributes.slot.needsUpdate=true}}};
export function drawPerson(p){const L=p.look,D=PD[L.kind],dd=(p.x-camP.x)**2+(p.z-camP.z)**2+(p.y-camP.y)**2;if(slot>=CAP||dd>170*170)return;const l=dd<near2?0:1,I=inst[L.kind][l];if(I.count>=I.instanceMatrix.count)return;
  const t=p.t0??performance.now()/1000,ph=(p.ph||0)/6.2832,a=clamp(p.amt||0,0,1.4);let dropY=0;
  if(p.pose==='sit'){for(const q of qs)q.identity();hip.set(0,0,0);const ln=p.lean||.05;qs[1].setFromAxisAngle(AX,ln*.8);qs[2].setFromAxisAngle(AX,ln*1.4);qs[3].setFromAxisAngle(AX,ln*.5);qs[4].setFromAxisAngle(AX,-.02);
    for(const s of[1,-1]){const b=s>0?11:14,u=s>0?5:8;aim(D,b,b+1,s*(p.wide?.34:.16),-.32,.9);aim(D,b+1,b+2,s*.02,-.97,p.wide?-.28:.12);qs[b+2].setFromAxisAngle(AX,.1);aim(D,u,u+1,s*.3,-.72,.62);aim(D,u+1,u+2,s*(p.wide?.02:-.16),-.12,.99);qs[u+2].copy(qs[u+1])}}
  else{const wk=clamp(a/.55,0,1),rn=clamp((a-.7)/.35,0,1);sample(CLIPS.idle,t/11.6+(L.id*.137)%1,1,true);if(wk>0)sample(CLIPS.walk,ph,wk);if(rn>0)sample(CLIPS.run,ph,rn);
    if(p.wave){const w=Math.sin(t*7)*.35;aim(D,8,9,-.75,.35,.35);aim(D,9,10,-.25+w,.95,.2);qs[10].copy(qs[9])}
    if(p.gest){const g=Math.sin(t*2.6+L.id),h=Math.sin(t*3.7+L.id*2);aim(D,8,9,-.35,-.85,.35+g*.12,.85);aim(D,9,10,.15+h*.2,.1+g*.35,.95,.85);qs[10].copy(qs[9]);if(g>.2){aim(D,5,6,.35,-.85,.3,.6);aim(D,6,7,-.1,-.05+h*.3,.95,.6);qs[7].copy(qs[6])}}}
  if(p.yaw){qa.setFromAxisAngle(AY,p.yaw*.35);qs[3].premultiply(qa);qa.setFromAxisAngle(AY,p.yaw);qs[4].premultiply(qa)}
  if(p.nod){qa.setFromAxisAngle(AX,p.nod);qs[4].premultiply(qa)}
  const leg=D.Jv[11].y-D.Jv[13].y;ps[0].copy(D.Jv[0]).addScaledVector(hip,leg);for(let i=1;i<17;i++)ps[i].copy(D.off[i]).applyQuaternion(qs[PAR[i]]).add(ps[PAR[i]]);
  if(p.pose==='sit')dropY=.9-D.Jv[0].y;
  const o=slot*W*4,wr=(b,q,J,P,dx=0,dy=0,dz=0)=>{m4.makeRotationFromQuaternion(q);const e=m4.elements,x=J.x-dx,y=J.y-dy,z=J.z-dz,k=o+b*12;for(let r=0;r<3;r++){data[k+r*4]=e[r];data[k+r*4+1]=e[4+r];data[k+r*4+2]=e[8+r];data[k+r*4+3]=P.getComponent(r)-(e[r]*x+e[4+r]*y+e[8+r]*z)}};
  for(let i=0;i<17;i++)wr(i,qs[i],D.Jv[i],ps[i]);
  if(l===0&&p.auto!==0)face(p,p.mood,p.say>t,t);
  const f=p.fc||ZERO,J=D.Jv[4],h=qs[4],P=ps[4];
  if(l===0){// the jaw turns about a point near the ears
    qa.setFromAxisAngle(AX,f[0]*.2);qb.copy(h).multiply(qa);va.set(0,.035,.015);vb.copy(J).add(va);va.applyQuaternion(h).add(P);wr(17,qb,vb,va);wr(18,h,J,P,0,-.0115*f[1],.001*f[1]);const br=f[2];wr(19,h,J,P,br<0?.004*br:0,.0075*br,0);wr(20,h,J,P,br<0?-.004*br:0,.0075*br,0);wr(21,h,J,P,.0045*Math.max(0,f[3]),.0065*f[3],-.002*Math.max(0,f[3]));wr(22,h,J,P,-.0045*Math.max(0,f[3]),.0065*f[3],-.002*Math.max(0,f[3]))}
  else for(let b=17;b<NB;b++)wr(b,h,J,P);
  let c=o+NB*12;const H=L.pagri||L.hair;for(const q of[L.pant,H,L.skin]){data[c]=q.r;data[c+1]=q.g;data[c+2]=q.b;c+=4}
  eu.set(p.tilt||0,p.h,p.rollz||0);root.compose(va.set(p.x,p.y+(p.lift||0)+dropY,p.z),qa.setFromEuler(eu),sv.setScalar(L.sc));I.setMatrixAt(I.count,root);I.setColorAt(I.count,L.shirt);I.geometry.attributes.slot.setX(I.count,slot++);I.count++}
const ZERO=[0,0,0,0];
