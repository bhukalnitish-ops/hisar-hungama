// Vehicle models (built from code), arcade driving physics, traffic and police driving.
import * as THREE from '../vendor/three.module.js';
import {D,rnd,clamp,lerp,angDiff,along,edgesNear,nearestRoad,pushOut,floorAt,route,sight} from './data.js';
import {thinHit,sky} from './world.js';
import {uniforms} from './geom.js';
import {MD,addPart,modelMaterial} from './models.js';

// ---- model kit: +z is forward, +x is the left side ----
class Kit{constructor(){this.p=[];this.n=[];this.c=[];this.t=[]}
  add(g,col,o={}){g=g.index?g.toNonIndexed():g;const e=new THREE.Euler(o.rx||0,o.ry||0,o.rz||0),m=new THREE.Matrix4().compose(new THREE.Vector3(o.x||0,o.y||0,o.z||0),new THREE.Quaternion().setFromEuler(e),new THREE.Vector3(1,1,1));g.applyMatrix4(m);if(o.flat)g.computeVertexNormals();
    const P=g.attributes.position.array,N=g.attributes.normal.array,c=new THREE.Color(col===1?0xffffff:col);for(let i=0;i<P.length;i++){this.p.push(P[i]);this.n.push(N[i])}for(let i=0;i<P.length/3;i++){this.c.push(c.r,c.g,c.b);this.t.push(col===1?1:0)}return this}
  box(x,y,z,w,h,d,col,o={}){return this.add(new THREE.BoxGeometry(w,h,d),col,{...o,x,y,z})}
  cyl(x,y,z,r,l,col,ax='x',r2=r,n=14){return this.add(new THREE.CylinderGeometry(r2,r,l,n),col,{x,y,z,rz:ax==='x'?Math.PI/2:0,rx:ax==='z'?Math.PI/2:0})}
  tube(a,b,r,col){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r,r,d.length(),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));A.add(B).multiplyScalar(.5);return this.add(g,col,{x:A.x,y:A.y,z:A.z})}
  // side outline [z,y] extruded over the width; arches cut for the wheels
  side(pts,w,col,arch=[],bv=.05,x=0){const s=new THREE.Shape();s.moveTo(...pts[0]);const y0=pts[0][1];for(const[z,y,R]of arch){const a=Math.asin(clamp((y-y0)/R,-1,1)),dx=Math.cos(a)*R;s.lineTo(z-dx,y0);s.absarc(z,y,R,Math.PI+a,-a,true)}for(const p of pts.slice(1))s.lineTo(...p);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:w-bv*2,bevelEnabled:bv>0,bevelSize:bv,bevelThickness:bv,bevelSegments:2,curveSegments:9});g.translate(0,0,-(w-bv*2)/2);g.rotateY(-Math.PI/2);return this.add(g,col,{x})}
  // cabin: bottom rect to a smaller top rect
  frus(y0,y1,z0,z1,Z0,Z1,w,W,col,x=0){const a=[[-w/2,y0,z0],[w/2,y0,z0],[w/2,y0,z1],[-w/2,y0,z1],[-W/2,y1,Z0],[W/2,y1,Z0],[W/2,y1,Z1],[-W/2,y1,Z1]],q=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]],p=[];for(const[i,j,k,l]of q)for(const t of[i,k,j,i,l,k])p.push(...a[t]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return this.add(g,col,{x})}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('paint',new THREE.Float32BufferAttribute(this.t,1));g.computeBoundingSphere();return g}}
const BK=0x15161a,CH=0xc9ced4,RD=0xc01818;
const C=[0xf4f4f2,0xc8ccd1,0x8b1a1a,0x1d3c78,0x20242a,0xb7a68a,0xd6362b,0x3f6d8f,0x6b7078];
export const T={
 hatch:{name:'Swift',mass:850,vmax:33,acc:6.2,grip:9,pal:C},
 sedan:{name:'Sedan',mass:1050,vmax:42,acc:7.4,grip:9.5,pal:C},
 suv:{name:'Fortuner',mass:1900,vmax:42,acc:7.4,grip:8,pal:[0xf4f4f2,0x111418,0xf4f4f2,0x9aa0a6,0x4a1016]},
 thar:{name:'Thar',mass:1700,vmax:37,acc:7,grip:8.4,pal:[0x111418,0x8b1414,0xf0f0ea,0x2f3d2c,0x8b1414]},
 police:{name:'Haryana Police',m:'police',mass:1900,vmax:43,acc:8.6,grip:9.5,pal:[0xffffff]},
 auto:{name:'Auto-rickshaw',mass:420,vmax:19,acc:4.4,grip:7,open:1,seat:[0,.5,.3],pal:[0x1f7a3a,0xe0a800,0x1f7a3a]},
 erick:{name:'E-rickshaw',mass:380,vmax:11,acc:3.4,grip:7,open:1,seat:[0,.5,.3],pal:[0xffffff]},
 bike:{name:'Motorcycle',mass:190,vmax:39,acc:9.6,grip:10,open:1,two:1,seat:[0,.55,-.28],pal:[0xb01414,0x111318,0xe08a10,0x1d3c98]},
 scooter:{name:'Scooter',mass:120,vmax:24,acc:6,grip:9.5,open:1,two:1,seat:[0,.53,-.3],pal:[0xf4f4f2,0xc4161c,0x2f7f8f,0xe0a526]},
 bus:{name:'Haryana Roadways',mass:7000,vmax:27,acc:3.3,grip:7,pal:[0xffffff]},
 truck:{name:'Truck',mass:6000,vmax:24,acc:3,grip:6.5,pal:[0xffffff]},
 tractor:{name:'Tractor',mass:2200,vmax:15,acc:3.4,grip:8,open:1,seat:[0,.92,-.6],pal:[0xb01414,0x1c4fa0,0x2f7f3a]},
 heli:{name:'Helicopter',hl:2.4,w:1.1,mass:1500,vmax:52,acc:9,grip:3,fly:'heli',pal:[0xffffff]},
 plane:{name:'Aeroplane',hl:3.6,w:1.2,mass:1100,vmax:78,acc:10,grip:5,fly:'plane',pal:[0xffffff]}};
for(const k in T)T[k].id=k;
export const V=[];let sc,glow,rotor;const inst={},CAP=40;
const roof=()=>{const k=new Kit();k.side([[.9,1.71],[.42,1.93],[-.72,1.88],[-1.2,1.72],[-1.3,1.02],[-1.22,1.02],[-1.13,1.66],[-.7,1.82],[.4,1.87],[.86,1.67]],1.26,0x15161a,[],.012);k.box(0,1.45,-1.235,1.2,.12,.03,0xe0a800,{rx:.13});for(const s of[-1,1])k.box(s*.62,1.74,-.2,.018,.2,1.5,0xe0a800).box(s*.6,1.35,-1.02,.02,.66,.36,0x15161a);return k};
const bar=()=>{const k=new Kit(),y=MD.suv.size[1]-.02;k.box(0,y+.04,-.15,1.2,.05,.3,BK).box(.32,y+.12,-.15,.52,.13,.24,0xe01b24).box(-.32,y+.12,-.15,.52,.13,.24,0x1f55e0).box(0,y+.12,-.15,.12,.1,.2,0xe9e9e4);return k};
import {makeBus} from './bus.js';
export async function initVehicles(scene,QQ){sc=scene;await makeBus(QQ.low);MD.police={...MD.suv};addPart('police',bar(),.2);addPart('auto',roof(),.75);
  const mk=(g,m,n,sh)=>{const i=new THREE.InstancedMesh(g,m,n);i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);i.setColorAt(0,new THREE.Color(1,1,1));i.castShadow=sh;i.receiveShadow=sh;i.frustumCulled=false;i.count=0;i.visible=false;sc.add(i);return i};
  for(const k in T){const t=T[k],d=MD[k],s=d.size;t.hl??=s[2]/2;t.w??=(s[0]-(d.wheels.length===4&&s[0]<2.3&&k!=='tractor'?.24:0))/2;if(t.two)t.w=.32;
    // wheels: x, z, radius, width, steers, which wheel mesh
    t.wheels=d.wheels.map((w,i)=>[w[0],w[2],w[3],w[4],w[2]>0?1:0,d.use.length>1?(w[2]>0?0:1):0]);
    const mat=modelMaterial(d,{coat:QQ.post>0&&!t.fly?1:0,dust:t.fly?0:1,band:k==='police'?1:0}),n=t.fly||k==='police'?8:CAP;
    inst[k]={b:[mk(d.lod[0],mat,n,true),mk(d.lod[1],mat,n,true)],w:d.use.map((u,i)=>[mk(d.wheel[i*2],mat,n*2,true),mk(d.wheel[i*2+1],mat,n*4,false)])}}
  const r=new Kit();r.box(0,0,0,.22,.04,9.4,BK).box(0,0,0,9.4,.04,.22,BK);rotor=new THREE.InstancedMesh(r.geo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),8);rotor.frustumCulled=false;sc.add(rotor);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(400*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(400*3),3).setUsage(THREE.DynamicDrawUsage));
  const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),q=x.createRadialGradient(32,32,1,32,32,31);q.addColorStop(0,'#fff');q.addColorStop(.25,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,64,64);
  glow=new THREE.Points(g,new THREE.PointsMaterial({size:1.9,map:new THREE.CanvasTexture(cv),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glow.frustumCulled=false;sc.add(glow)}
let uid=1;
export function spawn(type,x,z,h,o={}){const t=T[type],v={id:uid++,t,x,z,y:0,h,vx:0,vz:0,vy:0,yr:0,steer:0,spin:0,pitch:0,roll:0,hp:100,mode:'parked',still:0,stuck:0,ghost:0,hue:new THREE.Color(o.color??t.pal[(rnd(uid*17)*t.pal.length)|0]),look:(rnd(uid*3)*1e6)|0,...o};V.push(v);return v}
export const remove=v=>{const i=V.indexOf(v);if(i>=0)V.splice(i,1)};
export const speed=v=>Math.hypot(v.vx,v.vz);
export const ev={hit(){},ped(){},boom(){}};

// ---- driving ----
export function drive(v,i,dt){const t=v.t;if(t.fly)return fly(v,i,dt);
  const s=Math.sin(v.h),c=Math.cos(v.h);let vf=v.vx*s+v.vz*c;const dead=v.hp<=0;let gas=dead?0:i.gas,br=i.brake;
  if(gas>0)vf+=vf<-.5?12*dt:t.acc*gas*(1-Math.pow(Math.min(1,Math.abs(vf)/t.vmax),2))*(i.boost??1)*dt;
  if(br>0){if(vf>.4)vf=Math.max(0,vf-13*br*dt);else if(!dead)vf=Math.max(-8,vf-5*br*dt)}
  if(!gas&&!br)vf-=vf*.35*dt+Math.sign(vf)*Math.min(Math.abs(vf),.9*dt);if(i.hand)vf-=Math.sign(vf)*Math.min(Math.abs(vf),5.5*dt);
  const wb=t.hl*1.25,mx=.62/(1+vf*vf/230);v.steer=lerp(v.steer,-i.steer*mx,1-Math.exp(-9*dt));
  let yr=vf*Math.tan(v.steer)/wb;const cap=(i.hand?17:12)/Math.max(4,Math.abs(vf));yr=clamp(yr,-cap,cap)*(i.hand&&Math.abs(vf)>5?1.75:1);
  v.yr=lerp(v.yr,yr,1-Math.exp(-(i.hand?6:11)*dt));const o=v.vx*c-v.vz*s;v.h+=v.yr*dt;
  const S=Math.sin(v.h),K=Math.cos(v.h),slip=v.slip>.5&&!i.hand?3.6:t.grip,g=Math.exp(-(i.hand?1.5:slip)*dt);
  // turning the body leaves the velocity behind: that is the slide
  const wx=s*vf+c*o,wz=c*vf-s*o;let f2=wx*S+wz*K,l2=(wx*K-wz*S)*g;v.slip=Math.abs(l2)>1.6?Math.min(1,(v.slip||0)+dt*3):Math.max(0,(v.slip||0)-dt*2.5);v.side=l2;
  v.vx=S*f2+K*l2;v.vz=K*f2-S*l2;v.pitch=lerp(v.pitch,clamp((gas?-.02:0)+(br&&vf>3?.045:0),-.05,.05),6*dt);v.roll=lerp(v.roll,t.two?-Math.atan(clamp(v.yr*vf/11,-.85,.85)):clamp(v.yr*vf*.006,-.09,.09),7*dt);
  move(v,dt)}
export function move(v,dt){v.x+=v.vx*dt;v.z+=v.vz*dt;const g=floorAt(v.x,v.z,v.y);if(v.y>g||v.vy>0){v.vy-=16*dt;v.y+=v.vy*dt;if(v.y<=g){if(v.vy<-7){v.hp-=-v.vy*2;ev.hit(v,-v.vy,null)}v.y=g;v.vy=0}}else v.y=g;v.spin+=(v.vx*Math.sin(v.h)+v.vz*Math.cos(v.h))*dt;walls(v)}
function bump(v,nx,nz,off,e=.22){const n=v.vx*nx+v.vz*nz;if(n>=0)return;v.vx-=n*(1+e)*nx;v.vz-=n*(1+e)*nz;v.yr+=clamp((Math.cos(v.h)*nx-Math.sin(v.h)*nz)*Math.sign(off)*-n*.09,-2,2);const k=-n;if(k>2.5){v.hp-=Math.max(0,k-4)*1.5;ev.hit(v,k,null)}}
function walls(v){const r=Math.min(v.t.w,1),d=v.t.hl-r;for(const o of[d,-d,0]){if(!o&&v.t.hl<3)continue;const x=v.x+Math.sin(v.h)*o,z=v.z+Math.cos(v.h)*o,q=pushOut(x,z,r,v.y);if(q.hit){v.x+=q.x-x;v.z+=q.z-z;bump(v,q.nx,q.nz,o)}
    if(v.y<5){const p=thinHit(v.x+Math.sin(v.h)*o,v.z+Math.cos(v.h)*o,r*.85);if(p){const X=v.x+Math.sin(v.h)*o-p[0],Z=v.z+Math.cos(v.h)*o-p[1],m=Math.hypot(X,Z)||1,k=r*.85+p[2]-m;v.x+=X/m*k;v.z+=Z/m*k;bump(v,X/m,Z/m,o)}}}
  const b=D.box;v.x=clamp(v.x,b[0]+20,b[2]-20);v.z=clamp(v.z,b[1]+20,b[3]-20)}
function fly(v,i,dt){const t=v.t,g=floorAt(v.x,v.z,v.y+1),air=v.y>g+.15;let S=Math.sin(v.h),K=Math.cos(v.h),vf=v.vx*S+v.vz*K,vl=v.vx*K-v.vz*S;v.rot=(v.rot||0)+(v.hp>0?22:0)*dt;const up=(i.up?1:0)-(i.down?1:0);
  if(t.fly==='heli'){if(air||up>0){vf+=(i.gas-i.brake)*t.acc*dt*(1-Math.min(1,Math.abs(vf)/t.vmax));v.yr=lerp(v.yr,-i.steer*1.25,4*dt)}else{vf*=1-3*dt;v.yr=0}if(!i.gas&&!i.brake)vf*=1-.7*dt;vl*=1-1.4*dt;v.vy=lerp(v.vy,v.hp>0?up*11:-14,2.2*dt);v.pitch=lerp(v.pitch,vf/t.vmax*.42,3*dt);v.roll=lerp(v.roll,v.yr*vf*.006,3*dt)}
  else{const fast=clamp((vf-17)/16,0,1);vf+=(v.hp>0?i.gas*t.acc*(1-vf/t.vmax):0)*dt-(i.brake*(air?7:14)+(air?1.2:.4))*dt;if(vf<0)vf=0;v.pt=lerp(v.pt||0,air||fast>.2?up*.42*fast:0,2*dt);v.vy=air||v.pt>.04?lerp(v.vy,Math.sin(v.pt)*vf*1.05-(1-fast)*15,2.4*dt):0;v.yr=lerp(v.yr,-i.steer*(air?.72:clamp(vf/9,0,1)*.8),3*dt);v.roll=lerp(v.roll,air?v.yr*1.05:0,3*dt);v.pitch=lerp(v.pitch,-v.pt,4*dt);vl*=1-3*dt;if(air&&i.gas<.1)vf-=.6*dt}
  v.h+=v.yr*dt;S=Math.sin(v.h);K=Math.cos(v.h);v.vx=S*vf+K*vl;v.vz=K*vf-S*vl;v.x+=v.vx*dt;v.z+=v.vz*dt;v.y=Math.min(420,v.y+v.vy*dt);v.spin+=vf*dt;const n=floorAt(v.x,v.z,v.y+1);if(v.y<=n){if(v.vy<-8){v.hp-=-v.vy*5;ev.hit(v,-v.vy*1.5,null)}v.y=n;v.vy=Math.max(0,v.vy)}walls(v)}

// ---- crashes between vehicles ----
export function collide(dt,player){for(let a=0;a<V.length;a++){const A=V[a];for(let b=a+1;b<V.length;b++){const B=V[b];const am=A.mode==='ai'||A.mode==='parked',bm=B.mode==='ai'||B.mode==='parked';if(am&&bm)continue;if(A.ghost>0||B.ghost>0||Math.abs(A.y-B.y)>2)continue;const R=A.t.hl+B.t.hl;if(Math.abs(A.x-B.x)>R||Math.abs(A.z-B.z)>R)continue;
    let best=0,nx,nz,oa,ob;const na=A.t.hl>3?4:A.t.hl>1.4?3:2,nb=B.t.hl>3?4:B.t.hl>1.4?3:2;
    for(let i=0;i<na;i++)for(let j=0;j<nb;j++){const p=(A.t.hl-A.t.w)*(i/(na-1)*2-1),q=(B.t.hl-B.t.w)*(j/(nb-1)*2-1),dx=B.x+Math.sin(B.h)*q-A.x-Math.sin(A.h)*p,dz=B.z+Math.cos(B.h)*q-A.z-Math.cos(A.h)*p,m=Math.hypot(dx,dz)||.01,k=A.t.w+B.t.w-m;if(k>best){best=k;nx=dx/m;nz=dz/m;oa=p;ob=q}}
    if(!best)continue;const ma=A.t.mass,mb=B.t.mass,f=mb/(ma+mb);A.x-=nx*best*f;A.z-=nz*best*f;B.x+=nx*best*(1-f);B.z+=nz*best*(1-f);
    const rv=(B.vx-A.vx)*nx+(B.vz-A.vz)*nz;if(rv<0){const J=-rv*1.3/(1/ma+1/mb);A.vx-=J/ma*nx;A.vz-=J/ma*nz;B.vx+=J/mb*nx;B.vz+=J/mb*nz;const k=-rv;A.yr+=clamp((Math.cos(A.h)*nx-Math.sin(A.h)*nz)*-Math.sign(oa)*k*.08*f*2,-2.5,2.5);B.yr+=clamp((Math.cos(B.h)*nx-Math.sin(B.h)*nz)*Math.sign(ob)*k*.08*(1-f)*2,-2.5,2.5);if(k>2.5){A.hp-=Math.max(0,k-3)*1.4*f;B.hp-=Math.max(0,k-3)*1.4*(1-f)*(B===player?.7:1);ev.hit(A,k,B)}
      for(const v of[A,B])if(v.mode==='ai'||v.mode==='parked'){v.was=v.mode;v.mode='free';v.still=0}}}}
  for(const v of V)if(v.mode==='free'){const e=Math.exp(-1.7*dt);v.vx*=e;v.vz*=e;v.yr*=Math.exp(-2.5*dt);v.h+=v.yr*dt;move(v,dt);if(speed(v)<.35){v.vx=v.vz=0;v.still+=dt;if(v.still>2.5){if(v.was==='ai'&&v.hp>25&&!v.empty){v.mode='ai';v.edge=null}else v.mode='parked'}}}}

// ---- traffic ----
const mixA=['hatch','sedan','bike','scooter','auto','bike','hatch','suv','thar','erick','bus','truck','scooter','auto','sedan','tractor','bike'];
const P={};
function place(v,e,d,s){v.edge=e;v.dir=d;v.s=s;const p=along(e,d>0?s:e.len-s,P),off=lane(e,v)*d;v.y=p.y||0;v.x=p.x+p.dz*off;v.z=p.z-p.dx*off;v.h=Math.atan2(p.dx*d,p.dz*d)}
// keep left; the left of direction (dx,dz) is (dz,-dx)
const lane=(e,v)=>e.ow?((v.id%2)*2-1)*e.w*.2:e.c>4?Math.max(.2,e.w/2-1.2-v.t.w*.6):e.w*.25;
const maxC=t=>t==='bus'||t==='truck'?3:6;
export function trafficSpawn(px,pz,n,lo=130,hi=330,tries=4){let c=0;for(const v of V)if(v.mode==='ai')c++;
  for(let k=0;k<tries&&c<n;k++){const a=Math.random()*6.283,r=lo+Math.random()*(hi-lo),q=nearestRoad(px+Math.cos(a)*r,pz+Math.sin(a)*r,Math.random()<.72?4:5,70);if(!q||q.e.len<16)continue;const type=mixA[Math.random()*mixA.length|0];if(q.e.blk||q.e.c>maxC(type))continue;const d=q.e.ow===1?1:q.e.ow===2?-1:Math.random()<.5?1:-1,s=d>0?q.s:q.e.len-q.s;
    const v=spawn(type,0,0,0,{mode:'ai',cruise:7+Math.random()*7});place(v,q.e,d,s);if(Math.hypot(v.x-px,v.z-pz)<lo*.8||V.some(o=>o!==v&&Math.hypot(o.x-v.x,o.z-v.z)<o.t.hl+v.t.hl+4)){remove(v);continue}const f=Math.min(v.cruise,v.t.vmax*.7);v.vx=Math.sin(v.h)*f;v.vz=Math.cos(v.h)*f;c++}
  for(let i=V.length-1;i>=0;i--){const v=V[i],d=Math.hypot(v.x-px,v.z-pz);if(!v.keep&&(v.mode==='ai'||v.mode==='free'||v.mode==='parked')&&d>hi+90)V.splice(i,1)}}
export function parkSpawn(px,pz,n,mk){let c=0;for(const v of V)if(v.mode==='parked'&&!v.keep)c++;if(c>=n)return;const a=Math.random()*6.283,r=60+Math.random()*150,q=nearestRoad(px+Math.cos(a)*r,pz+Math.sin(a)*r,6,40);if(!q)return;const ty=(mk?['hatch','sedan','truck','auto','bike','thar','hatch','tractor']:['hatch','bike','scooter','sedan','suv','bike','erick'])[Math.random()*(mk?8:7)|0],t=T[ty];if(q.e.c>4&&t.hl>1.5&&!mk)return;const sd=Math.random()<.5?1:-1,o=q.e.w/2+t.w*(q.e.c<5?1.15:.2),x=q.x+q.dz*o*sd,z=q.z-q.dx*o*sd;if(pushOut(x+q.dx*t.hl,z+q.dz*t.hl,t.w).hit||pushOut(x-q.dx*t.hl,z-q.dz*t.hl,t.w).hit||V.some(v=>Math.hypot(v.x-x,v.z-z)<v.t.hl+t.hl+1))return;const k=nearestRoad(x,z,5,8);if(k&&k.e!==q.e&&k.d<k.e.w/2+1)return;spawn(ty,x,z,Math.atan2(q.dx*sd,q.dz*sd))}
function next(v,e){const n=v.dir>0?e.b:e.a,o=[];for(const id of D.adj[n]){const g=D.edges[id];if(g===e||g.blk||g.c>maxC(v.t.id)||g.c>5)continue;const d=g.a===n?1:-1;if(g.ow===1&&d<0||g.ow===2&&d>0)continue;const p=along(g,d>0?0:g.len,{}),t=Math.abs(angDiff(Math.atan2(p.dx*d,p.dz*d),v.h));if(t>2.7)continue;o.push([g,d,(g.c<4?6:g.c===4?2:.7)*(t<.5?2.4:1),t])}
  if(!o.length)return null;let t=o.reduce((a,b)=>a+b[2],0)*Math.random();for(const q of o)if((t-=q[2])<=0)return q;return o[0]}
const Q={};
export function traffic(dt,pl,peds){for(const v of V){if(v.mode!=='ai')continue;
    if(!v.edge){const r=nearestRoad(v.x,v.z,maxC(v.t.id),60);if(!r){v.mode='parked';continue}v.edge=r.e;v.dir=r.e.ow===1?1:r.e.ow===2?-1:Math.sin(v.h)*r.dx+Math.cos(v.h)*r.dz>=0?1:-1;v.s=v.dir>0?r.s:r.e.len-r.s;v.nx=null}
    const sp=speed(v),S=Math.sin(v.h),K=Math.cos(v.h);let want=Math.min(v.cruise*(v.edge.c<3?1.25:v.edge.c>4?.62:1),v.t.vmax*.8);
    if(!v.nx)v.nx=next(v,v.edge)||'end';const left=v.edge.len-v.s;if(v.nx==='end')want=Math.min(want,Math.max(0,left-3));else if(left<22)want=Math.min(want,3.2+left*.35+(1.6-Math.min(1.6,v.nx[3]))*7);
    const look=4+sp*1.25;let block=null;const chk=(o,ow,ol)=>{const dx=o.x-v.x,dz=o.z-v.z,f=dx*S+dz*K-v.t.hl-ol;if(f<-ol-1||f>look+4)return;const l=Math.abs(dx*K-dz*S);if(l>v.t.w+ow+.25)return;const os=(o.vx||0)*S+(o.vz||0)*K;const m=Math.max(0,os+(f-2.2)*.9);if(m<want){want=m;block=o}};
    for(const o of V)if(o!==v&&Math.abs(o.x-v.x)<30&&Math.abs(o.z-v.z)<30&&Math.abs(o.y-v.y)<3&&!(v.ghost>0&&o.mode==='ai'))chk(o,o.t.w,Math.abs(Math.cos(o.h-v.h))*o.t.hl);
    for(const p of peds)if(Math.abs(p.x-v.x)<20&&Math.abs(p.z-v.z)<20)chk(p,.45,.3);if(!pl.car)chk(pl,.5,.4);
    v.ghost=Math.max(0,v.ghost-dt);if(sp<.4&&left>4){v.stuck+=dt;if(v.stuck>5&&!v.honk){v.honk=1;ev.honk?.(v)}if(v.stuck>9){v.ghost=4;v.stuck=0;v.honk=0;if(v.nx==='end')v.s=v.edge.len+9}}else v.stuck=Math.max(0,v.stuck-dt*2);
    let ns=sp+clamp(want-sp,-12*dt,2.8*dt);ns=Math.max(0,ns);
    v.s+=ns*dt;if(v.s>=v.edge.len){if(v.nx==='end'){v.dir=-v.dir;v.s=0;v.nx=null;if(v.edge.ow){v.mode='parked';continue}}else{v.s-=v.edge.len;v.edge=v.nx[0];v.dir=v.nx[1];v.nx=null}}
    // steer at a point a little ahead on the lane
    let e=v.edge,d=v.dir,s=v.s+2.5+ns*.45;if(s>e.len&&v.nx&&v.nx!=='end'){s-=e.len;e=v.nx[0];d=v.nx[1]}s=Math.min(s,e.len);along(e,d>0?s:e.len-s,Q);const off=lane(e,v)*d,tx=Q.x+Q.dz*off-v.x,tz=Q.z-Q.dx*off-v.z,ds=Math.hypot(tx,tz);
    if(ds>16){v.edge=null;v.nx=null;continue}
    const a=angDiff(Math.atan2(tx,tz),v.h),tr=clamp(a*3.2,-1.9,1.9)*Math.min(1,ns/2.5);v.h+=tr*dt;v.steer=lerp(v.steer,clamp(a,-.5,.5),6*dt);v.yr=tr;v.roll=lerp(v.roll,v.t.two?-clamp(tr*ns*.07,-.5,.5):clamp(tr*ns*.006,-.06,.06),5*dt);v.pitch=0;
    // keep loosely tied to the lane so that cars do not drift off
    v.vx=Math.sin(v.h)*ns;v.vz=Math.cos(v.h)*ns;v.x+=v.vx*dt;v.z+=v.vz*dt;v.spin+=ns*dt;const ry=v.edge&&v.edge.y?along(v.edge,v.dir>0?v.s:v.edge.len-v.s,Q).y:0;v.y=Math.abs(ry-v.y)>1.5?ry:lerp(v.y,ry,1-Math.exp(-14*dt));v.pitch=v.edge&&v.edge.y?-Math.atan2(along(v.edge,clamp((v.dir>0?v.s:v.edge.len-v.s)+v.dir*4,0,v.edge.len),Q).y-ry,4):0}}
// ---- police ----
export function chase(v,pl,dt){const tx=pl.x,tz=pl.z,d=Math.hypot(tx-v.x,tz-v.z);v.re=(v.re||0)-dt;v.see=(v.seeT=(v.seeT||0)-dt)>0?v.see:(v.seeT=.35,d<80&&sight(v.x,v.z,tx,tz));let gx=tx,gz=tz;
  if(!(v.see&&d<50)){if(v.re<=0||!v.path){v.re=2.5+Math.random();v.path=route(v.x,v.z,tx,tz);v.pi=1}const p=v.path;if(p){while(v.pi<p.length-1&&Math.hypot(p[v.pi][0]-v.x,p[v.pi][1]-v.z)<7)v.pi++;[gx,gz]=p[v.pi]}}
  const a=angDiff(Math.atan2(gx-v.x,gz-v.z),v.h),sp=speed(v),i={gas:1,brake:0,steer:clamp(-a*1.7,-1,1),hand:false,boost:1.25};if(v.back>0){v.back-=dt;i.gas=0;i.brake=1;i.steer=-i.steer}else{if(Math.abs(a)>.7&&sp>9||d<9&&sp>speed(pl)+3){i.gas=0;i.brake=1}if(!pl.car&&d<11){i.gas=0;i.brake=sp>1?1:0}if(sp<.8&&d>12){v.still+=dt;if(v.still>1.1){v.still=0;v.back=1.1}}else v.still=0}
  if(v.back>0||sp>1||i.gas)drive(v,i,dt);else{v.vx=v.vz=0}}

const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),eu=new THREE.Euler(0,0,0,'YXZ'),p3=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),sv=new THREE.Vector3(),off=new THREE.Vector3(),dark=new THREE.Color(.004,.004,.004);
const flip=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);
export let near2=34*34;export const setNear=d=>near2=d*d;
export function render(t,cam,far=900){for(const k in inst){for(const m of inst[k].b)m.count=0;for(const w of inst[k].w)w[0].count=w[1].count=0}let g=0,r=0;const gp=glow.geometry.attributes.position.array,gc=glow.geometry.attributes.color.array,n=sky.night;
  const lamp=(x,y,z,R,G,B)=>{if(g>=400)return;off.set(x,y,z).applyQuaternion(q).add(p3);gp.set([off.x,off.y,off.z],g*3);gc.set([R,G,B],g*3);g++};const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;
  for(const v of V){const I=inst[v.t.id],dd=(v.x-cx)**2+(v.y-cy)**2+(v.z-cz)**2;if(dd>far*far)continue;const L=v.mode!=='player'&&dd>near2*(v.t.hl>3?3:1)?1:0,B=I.b[L];if(B.count>=B.instanceMatrix.count)continue;eu.set(v.pitch,v.h,v.roll);q.setFromEuler(eu);p3.set(v.x,v.y+(v.t.two?0:Math.abs(Math.sin(v.spin*1.3))*.012),v.z);m4.compose(p3,q,one);B.setMatrixAt(B.count,m4);B.setColorAt(B.count,v.hp<=0?dark:v.hue);B.count++;
    if(dd<200*200)for(const a of v.t.wheels){const W=I.w[a[5]][L];if(W.count>=W.instanceMatrix.count)break;off.set(a[0],a[2],a[1]).applyQuaternion(q).add(p3);const side=a[0]<-.05;eu.set(0,a[4]?v.steer:0,0);q2.setFromEuler(eu).premultiply(q);if(side)q2.multiply(flip);eu.set((side?-1:1)*v.spin/a[2],0,0);q2.multiply(q3.setFromEuler(eu));sv.setScalar(a[2]);m4.compose(off,q2,sv);W.setMatrixAt(W.count,m4);W.setColorAt(W.count++,v.hp<=0?dark:v.hue)}
    if(v.t.fly&&r<8){if(v.t.fly==='heli'){off.set(0,2.62,.62).applyQuaternion(q).add(p3);eu.set(0,v.rot||0,0);q2.setFromEuler(eu).premultiply(q);m4.compose(off,q2,one)}else{off.set(0,1.45,3.7).applyQuaternion(q).add(p3);eu.set(Math.PI/2,0,0);q2.setFromEuler(eu);eu.set(0,(v.rot||0)*1.7,0);q2.multiply(new THREE.Quaternion().setFromEuler(eu)).premultiply(q);sv.set(.22,1,.22);m4.compose(off,q2,sv)}rotor.setMatrixAt(r++,m4)}
    if(n>.05&&v.mode!=='parked'&&v.hp>0&&!v.t.fly){const L=v.t.hl,W=v.t.two||v.t.wheels.length===3?0:v.t.w-.25,y=v.t.hl>3?1:.75;for(const s of W?[-1,1]:[1]){lamp(s*W,y,L+.1,n,.88*n,.6*n);lamp(s*W,y,-L-.08,.7*n,.04*n,.02*n)}}
    if(v.mode==='cop'){const b=Math.sin(t*16)>0;lamp(.3,2,-.3,b?2.2:0,0,0);lamp(-.3,2,-.3,0,.1,b?0:2.6)}}
  for(const k in inst)for(const m of[...inst[k].b,...inst[k].w.flat()]){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}rotor.count=r;rotor.instanceMatrix.needsUpdate=true;glow.geometry.setDrawRange(0,g);glow.geometry.attributes.position.needsUpdate=true;glow.geometry.attributes.color.needsUpdate=true}
