// The city itself: ground from satellite colour, streets, real building outlines and measured trees, streamed in 192 m chunks around the player.
import * as THREE from '../vendor/three.module.js';
import {D,rnd,along,nearestRoad,edgesNear,inPoly,geo,blocked,clamp,lerp,ring,areaOf,addSolid} from './data.js';
import {Buf,textureArray,cityMaterial,groundMaterial,photoArrays,loadImage,uniforms} from './geom.js';
export const CH=192;
const speck=(g,n,s,cols,a=.2,z=3)=>{for(let i=0;i<n;i++){g.globalAlpha=a*Math.random();g.fillStyle=cols[Math.random()*cols.length|0];const r=Math.random()*z+.5;g.fillRect(Math.random()*s,Math.random()*s,r,r)}g.globalAlpha=1};
const fill=(g,s,c)=>{g.fillStyle=c;g.fillRect(0,0,s,s)};
// rain streaks and grime below ledges
const wall=(g,s)=>{fill(g,s,'#fbfaf7');for(let i=0;i<26;i++){const x=Math.random()*s,h=20+Math.random()*90,y=(Math.random()<.5?0:s/2)+Math.random()*20,l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,`rgba(70,62,54,${.05+Math.random()*.12})`);l.addColorStop(1,'rgba(70,62,54,0)');g.fillStyle=l;g.fillRect(x,y,2+Math.random()*9,h)}};
const win=(g,m,x,y,w,h,o={})=>{g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-3,y-2,w+6,7);const f=o.f||'#e8e6e1';g.fillStyle='rgba(60,52,46,.55)';g.fillRect(x-2.5,y-2.5,w+5,h+5);const l=g.createLinearGradient(x,y,x+w,y+h);l.addColorStop(0,'#39454c');l.addColorStop(.5,'#1d2529');l.addColorStop(1,'#2b363b');g.fillStyle=l;g.fillRect(x,y,w,h);m.fillStyle='#fff';m.fillRect(x,y,w,h);
  const bar=(a,b,c,d)=>{g.fillStyle=f;g.fillRect(a,b,c,d);m.fillStyle='#000';m.fillRect(a,b,c,d)};bar(x,y,w,2);bar(x,y+h-2,w,2);bar(x,y,2,h);bar(x+w-2,y,2,h);for(let i=1;i<(o.n||2);i++)bar(x+w*i/(o.n||2)-1,y,2,h);if(o.fan)bar(x,y+h*.28,w,2);
  if(o.grill){g.strokeStyle='rgba(20,20,20,.75)';g.lineWidth=.8;for(let i=1;i<8;i++){g.beginPath();g.moveTo(x+w*i/8,y);g.lineTo(x+w*i/8,y+h);g.stroke()}for(let i=1;i<4;i++){g.beginPath();g.moveTo(x,y+h*i/4);g.lineTo(x+w,y+h*i/4);g.stroke()}}
  g.fillStyle='#d9d4ca';g.fillRect(x-4,y+h+2,w+8,3);g.fillStyle='rgba(50,44,38,.22)';g.fillRect(x-2,y+h+5,w+4,9)};
const ledge=(g,x,y,w)=>{g.fillStyle='#f4f1ea';g.fillRect(x,y,w,5);g.fillStyle='rgba(40,34,28,.4)';g.fillRect(x,y+5,w,5)};
const SH=['Sharma Kiryana Store','Haryana Mobile Point','Bansal Cloth House','New Medical Hall','Hisar Sweets & Namkeen','Goyal Jewellers','Desi Ghee Jalebi','Royal Tailors','Punjabi Dhaba','City Book Depot','Garg Electricals','Apna Hair Salon','Shiv Dairy & Paneer','Bombay Shoes','Lassi Bhandar','Style Garments'];
const AU=['Balaji Auto Spares','Tyre House','Denting & Painting','Car Decor & Audio','Diesel Pump Service','Battery Point','Truck Body Works','Radiator Repair'];
const COL=[['#c4161c','#fff'],['#0b4da2','#ffe14d'],['#0a7a3b','#fff'],['#ffd21f','#a4121a'],['#fff','#c4161c'],['#5b1a78','#ffe14d'],['#e8590c','#fff'],['#111c3a','#7fe0ff']];
const signs=(list,k)=>(g,s,m)=>{for(let i=0;i<4;i++){const[b,f]=COL[(i*3+k)%8],y=i*s/4;g.fillStyle=b;g.fillRect(0,y,s,s/4);g.strokeStyle=f;g.lineWidth=2;g.strokeRect(4,y+4,s-8,s/4-8);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';let z=34;do{g.font=`800 ${z}px "Trebuchet MS",sans-serif`;z--}while(g.measureText(list[i]).width>s-26);g.fillText(list[i],s/2,y+s/8);m.globalAlpha=.55;m.fillStyle='#fff';m.fillRect(0,y,s,s/4);m.globalAlpha=1}};
const shop=(auto)=>(g,s,m)=>{fill(g,s,'#d8d0c2');for(let i=0;i<2;i++){const x=i*s/2+8,w=s/2-16;g.fillStyle='#2a211b';g.fillRect(x,40,w,s-40);
    m.globalAlpha=.7;m.fillStyle='#fff';m.fillRect(x,40,w,s-70);m.globalAlpha=1;
    if(auto){for(let r=0;r<3;r++)for(let c=0;c<3;c++){const cx=x+20+c*32,cy=90+r*46;g.fillStyle='#0d0d0f';g.beginPath();g.arc(cx,cy,17,0,7);g.fill();g.fillStyle=i?'#c9ccd1':'#7d8087';g.beginPath();g.arc(cx,cy,8,0,7);g.fill()}g.fillStyle='#4a4f57';g.fillRect(x,s-34,w,34)}
    else{for(let r=0;r<4;r++){g.fillStyle='#8a6a48';g.fillRect(x,74+r*38,w,4);for(let c=0;c<8;c++){g.fillStyle=['#e63946','#f1c40f','#2a9d8f','#f4a261','#fff','#457b9d','#e76f51'][(c*3+r*5+i*2)%7];g.fillRect(x+3+c*13,52+r*38+(c%3)*3,10,22-(c%3)*3)}}g.fillStyle='#7b4a2a';g.fillRect(x,s-48,w,48);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x,s-48,w,6)}
    g.fillStyle='#8c9298';g.fillRect(x-3,30,w+6,16);g.strokeStyle='#5f656b';for(let q=0;q<4;q++){g.beginPath();g.moveTo(x-3,33+q*4);g.lineTo(x+w+3,33+q*4);g.stroke()}}};
const painters=[
  (g,s)=>fill(g,s,'#fff'),
  (g,s,m)=>{wall(g,s);for(let y=0;y<2;y++){const Y=y*s/2;win(g,m,30,Y+36,54,52,{grill:1,n:2});ledge(g,24,Y+25,66);if(y){win(g,m,s/2+34,Y+36,54,52,{n:2,f:'#7a5a40'});ledge(g,s/2+28,Y+25,66)}else{win(g,m,s/2+44,Y+36,36,84,{n:1,f:'#5b4030'});ledge(g,s/2+34,Y+25,56);g.fillStyle='#d8d8d4';g.fillRect(s/2+92,Y+70,24,18);g.fillStyle='#8b8b88';g.fillRect(s/2+95,Y+73,13,12)}}g.fillStyle='rgba(120,116,110,.8)';g.fillRect(s/2-3,0,3,s)},
  (g,s,m)=>{wall(g,s);for(let y=0;y<2;y++){const Y=y*s/2;const l=g.createLinearGradient(0,Y+12,0,Y+s/2-10);l.addColorStop(0,'rgba(30,24,20,.62)');l.addColorStop(1,'rgba(30,24,20,.2)');g.fillStyle=l;g.fillRect(8,Y+12,s-16,s/2-22);win(g,m,34,Y+32,40,86,{n:2,f:'#6b4a33'});win(g,m,110,Y+36,92,50,{n:3});
      g.strokeStyle='#d5d8da';g.lineWidth=2;g.strokeRect(8,Y+82,s-16,36);g.lineWidth=1.1;for(let i=1;i<26;i++){g.beginPath();g.moveTo(8+i*9.3,Y+82);g.lineTo(8+i*9.3,Y+118);g.stroke()}g.fillStyle='#efeae0';g.fillRect(0,Y+s/2-10,s,10);g.fillStyle='rgba(40,34,28,.3)';g.fillRect(0,Y,s,7)}},
  (g,s,m)=>{wall(g,s);for(let y=0;y<2;y++){const Y=y*s/2;g.fillStyle='#c98f74';g.fillRect(0,Y,s,13);g.fillStyle='rgba(40,34,28,.28)';g.fillRect(0,Y+13,s,6);for(let i=0;i<4;i++){win(g,m,i*64+9,Y+40,46,58,{n:3,fan:1});g.fillStyle='#e3ddd0';g.fillRect(i*64-3,Y+13,6,s/2-13);g.fillStyle='rgba(40,34,28,.2)';g.fillRect(i*64+3,Y+13,3,s/2-13)}}},
  (g,s)=>{fill(g,s,'#fff');for(let i=0;i<3;i++){g.fillStyle='rgba(60,60,60,.2)';g.fillRect(0,i*85,s,2)}for(let i=0;i<14;i++){const x=Math.random()*s,l=g.createLinearGradient(0,0,0,s);l.addColorStop(0,'rgba(120,62,30,.35)');l.addColorStop(1,'rgba(120,62,30,0)');g.fillStyle=l;g.fillRect(x,0,2+Math.random()*7,s*Math.random())}},
  shop(false),(g,s)=>fill(g,s,'#fff'),
  (g,s,m)=>{fill(g,s,'#fff');g.fillStyle='#b9b3a8';g.fillRect(0,s/2-9,s,9);g.fillRect(0,s-9,s,9);win(g,m,40,44,48,52,{grill:1,f:'#5b4030'});ledge(g,34,33,60);win(g,m,168,172,48,52,{grill:1,f:'#5b4030'});ledge(g,162,161,60)},
  (g,s,m)=>{const l=g.createLinearGradient(0,0,s,s);l.addColorStop(0,'#5f7f8e');l.addColorStop(.5,'#2f5264');l.addColorStop(1,'#557988');g.fillStyle=l;g.fillRect(0,0,s,s);m.fillStyle='#fff';m.fillRect(0,0,s,s);for(let i=0;i<4;i++){for(const[a,b,c,d]of[[i*64,0,3,s],[0,i*64,s,i%2?2:8]]){g.fillStyle='#c9cfd2';g.fillRect(a,b,c,d);m.fillStyle='#000';m.fillRect(a,b,c,d)}}},
  signs(SH.slice(0,4),0),signs(SH.slice(4,8),1),signs(SH.slice(8,12),2),signs(SH.slice(12),5),signs(AU.slice(0,4),3),signs(AU.slice(4),0),shop(true),
  (g,s,m)=>{fill(g,s,'#fff');fill(m,s,'#fff')},
  (g,s)=>{wall(g,s);for(const x of[46,174])for(const y of[0,1]){g.fillStyle='#4a4038';g.fillRect(x,y*128+34,18,14);g.fillStyle='#ddd8cc';for(let i=0;i<4;i++)g.fillRect(x,y*128+35+i*3.4,18,1.4)}g.fillStyle='rgba(110,106,100,.7)';g.fillRect(126,0,4,s);g.fillStyle='rgba(90,84,76,.35)';for(const y of[0,128])g.fillRect(0,y,s,2)}];
export const M={};
let scene,land=[];
export const AUTO=geo(75.7257,29.1680), BAZ=geo(75.7232,29.1612);
export function landKind(x,z){let k=0;for(const l of land)if(x>l.x0&&x<l.x1&&z>l.z0&&z<l.z1&&inPoly(l.p,x,z))k=l.k;return k}
export const landAt=(x,z,f)=>land.filter(l=>f(l)&&x>l.x0&&x<l.x1&&z>l.z0&&z<l.z1&&inPoly(l.p,x,z));

export async function initWorld(sc,q){scene=sc;
  const PA=await photoArrays(q.tex),sat=await loadImage('ground.jpg'),st=new THREE.Texture(sat);st.colorSpace=THREE.SRGBColorSpace;st.flipY=false;st.generateMipmaps=true;st.minFilter=THREE.LinearMipmapLinearFilter;st.anisotropy=8;st.needsUpdate=true;D.satImg=sat;uniforms.sat.value=st;
  const[x0,z0,x1,z1]=D.box;uniforms.satO.value.set(x0,z0,1/(x1-x0),1/(z1-z0));
  const cityTex=textureArray(q.tex,painters);M.city=cityMaterial(cityTex,PA,q.hq);M.g=groundMaterial(PA,q.hq);M.leaf=leafMaterial(q);
  const b=new Buf(),R=9000,X=[x0-R,x0,x1,x1+R],Z=[z0-R,z0,z1,z1+R];b.quad([X[0],0,Z[3]],[X[3],0,Z[3]],[X[3],0,Z[0]],[X[0],0,Z[0]],[0,-9,0],0xffffff,60);add(b,0);
  // invisible floor so that fog, shadowing and focus know where the ground is
  // depth floor: huge triangles are not exact close to the camera, so a finer sheet follows it
  {const mt=new THREE.MeshBasicMaterial({colorWrite:false}),m=new THREE.Mesh(new THREE.PlaneGeometry(26000,26000,40,40),mt);m.rotation.x=-Math.PI/2;m.position.y=-.3;m.renderOrder=-1;scene.add(m);
   const g=new THREE.PlaneGeometry(240,240,40,40);g.rotateX(-Math.PI/2);const n=new THREE.Mesh(g,mt);n.frustumCulled=false;n.renderOrder=-1;n.matrixAutoUpdate=false;n.onBeforeRender=(r,s,c)=>{const e=c.matrixWorld.elements;n.matrixWorld.makeTranslation(Math.round(e[12]/6)*6,-.012,Math.round(e[14]/6)*6);n.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse,n.matrixWorld)};scene.add(n)}
  const lb=new Buf(),LL={4:[35,0xb48a5c],9:[34,0xa9a59b],11:[38,0xcfc6b8],8:[67,0xffffff]};
  for(const l of D.land){const p=l.slice(2),q={k:l[0],p,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,name:l[1]||''};for(let i=0;i<p.length;i+=2){q.x0=Math.min(q.x0,p[i]);q.x1=Math.max(q.x1,p[i]);q.z0=Math.min(q.z0,p[i+1]);q.z1=Math.max(q.z1,p[i+1])}land.push(q);
    if(q.k!==10&&!LL[q.k])continue;
    const v=[];for(let i=0;i<p.length;i+=2)v.push(new THREE.Vector2(p[i],p[i+1]));const f=THREE.ShapeUtils.triangulateShape(v,[]),s=lb.v;
    if(q.k===10){const[a,b2]=[geo(75.72088,29.19708),geo(75.74735,29.18345)],L=Math.hypot(b2[0]-a[0],b2[1]-a[1]),dx=(b2[0]-a[0])/L,dz=(b2[1]-a[1])/L;lb.a=Math.round(23*20/255*0+230);lb.a=255;for(const o of v){const t=(o.x-a[0])*dx+(o.y-a[1])*dz,w=-(o.x-a[0])*dz+(o.y-a[1])*dx;lb.vert(o.x,0,o.y,0,1,0,w/23*12.75,t,0xffffff,65)}D.runway={a,b:b2,dx,dz,L}}
    else for(const o of v)lb.vert(o.x,0,o.y,0,1,0,0,0,LL[q.k][1],LL[q.k][0]);
    for(const t of f){const A=v[t[0]],B=v[t[1]],E=v[t[2]],cw=(B.x-A.x)*(E.y-A.y)-(B.y-A.y)*(E.x-A.x)>0;lb.i.push(s+t[0],s+t[cw?2:1],s+t[cw?1:2])}}
  add(lb,1);campusRoads();roads();walls()}
function add(b,o,mat=M.g){if(!b.v)return;const m=new THREE.Mesh(b.geometry(),mat);m.renderOrder=o-9;m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.ground=1;scene.add(m);return m}
// uv.x is metres from the middle, uv.y metres along; colour alpha carries half the width
function ribbon(b,e,p,w,layer,col,ext=0){const n=p.length/2,s=b.v;let L=0;b.a=clamp(Math.round((w/2+ext)*20),0,255);const ow=e?.ow===2?-1:1,Y=e?.y;
  for(let i=0;i<n;i++){const a=Math.max(0,i-1),c=Math.min(n-1,i+1);let dx=p[c*2]-p[a*2],dz=p[c*2+1]-p[a*2+1];const m=Math.hypot(dx,dz)||1;dx/=m;dz/=m;if(i)L+=Math.hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1]);
    let k=1;if(i&&i<n-1){const ex=p[i*2]-p[i*2-2],ez=p[i*2+1]-p[i*2-1],q=Math.hypot(ex,ez)||1;k=Math.min(1.5,1/Math.max(.4,(ex*dx+ez*dz)/q))}
    const h=(w/2+ext)*k,u=(w/2+ext)*ow;b.vert(p[i*2]+dz*h,0,p[i*2+1]-dx*h,0,1,0,-u,L,col,layer);b.vert(p[i*2]-dz*h,0,p[i*2+1]+dx*h,0,1,0,u,L,col,layer)}
  for(let i=0;i<n-1;i++){if(Y&&(Y[i]>.25||Y[i+1]>.25))continue;const a=s+i*2;b.i.push(a,a+1,a+2,a+1,a+3,a+2)}b.a=255}
function disc(b,x,z,r,layer,col,m=r){const n=r>3?14:9,s=b.vert(x,0,z,0,1,0,0,0,col,layer);b.a=clamp(Math.round(r*20),0,255);b.c[b.c.length-1]=b.a;for(let i=0;i<n;i++){const a=i/n*6.2832,c=Math.cos(a),q=Math.sin(a);b.vert(x+c*r,0,z+q*r,0,1,0,c*m,q*m,col,layer)}for(let i=0;i<n;i++)b.i.push(s,s+1+(i+1)%n,s+1+i);b.a=255}
// campus streets are metalled and wider than bazaar lanes
function campusRoads(){for(const e of D.edges){if(e.c<4||e.c>6||e.y)continue;const m=along(e,e.len/2,{}),l=landAt(m.x,m.z,l=>l.k===2)[0];if(!l)continue;e.camp=/Jambheshwar/.test(l.name)?2:1;const want=e.c===6?4.6:6.6;if(e.w>=want||e.len<6)continue;let ok=true;for(let s=2;s<e.len&&ok;s+=4){const p=along(e,s,{});for(const o of[-1,1])if(blocked(p.x+p.dz*o*(want/2+.6),p.z-p.dx*o*(want/2+.6),1))ok=false}if(ok)e.w=want}}
const lane=e=>e.camp&&e.c<7?(e.c<6&&e.w>6?61:69):e.c>6?64:e.c===6?(e.id%3?69:63):e.c===5?[63,68,69,68,63,69,66][(e.name||e.id>>2)%6]:e.ow?62:61;
function roads(){const cells=new Map(),S=1000,get=(x,z)=>{const k=Math.floor(x/S)+','+Math.floor(z/S);let c=cells.get(k);if(!c)cells.set(k,c=[new Buf(),new Buf(),new Buf(),new Buf()]);return c};
  const cl=D.nodeClass=new Uint8Array(D.nn).fill(9),deg=new Uint8Array(D.nn),wd=new Float32Array(D.nn),ny=new Float32Array(D.nn),ln=new Uint8Array(D.nn);
  for(const e of D.edges)for(const[n,i]of[[e.a,0],[e.b,e.L.length-1]]){if(e.c<cl[n]){cl[n]=e.c;ln[n]=lane(e)}wd[n]=Math.max(wd[n],e.w);if(e.c<=4)deg[n]++;if(e.y)ny[n]=Math.max(ny[n],e.y[i])}
  D.nodeY=ny;const order=[...D.edges].sort((a,b)=>b.c-a.c);
  for(let i=0;i<D.nn;i++){const c=cl[i];if(c>7||ny[i]>.25)continue;const q=get(D.nx[i],D.nz[i]);disc(q[0],D.nx[i],D.nz[i],wd[i]/2+1.6,70,0xffffff);if(c>4)disc(q[1],D.nx[i],D.nz[i],wd[i]/2,ln[i],0xffffff,0)}
  for(const e of order){const m=along(e,e.len/2),q=get(m.x,m.z);ribbon(q[0],e,e.p,e.w,70,0xffffff,e.c<5?2.2:1);ribbon(q[1],e,e.p,e.w,lane(e),0xffffff);if(e.y)deck(q[3],e,deg)}
  for(let i=0;i<D.nn;i++)if(deg[i]>2){const w=wd[i]/2+.6;if(ny[i]>.25)get(D.nx[i],D.nz[i])[3].cyl(D.nx[i],ny[i]-.02,D.nz[i],w,w,.03,16,0x55534f,32);else disc(get(D.nx[i],D.nz[i])[2],D.nx[i],D.nz[i],w,66,0xffffff,1.01)}
  for(const c of cells.values()){add(c[0],2);add(c[1],3);add(c[2],4);if(c[3].v){const m=new THREE.Mesh(c[3].geometry(),M.city);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m)}}
  const rb=new Buf();for(const r of D.rails){const p=r.flat();ribbon(rb,null,p,4.6,40,0x8f7f6c);}add(rb,2);
  for(const r of D.rails)for(let i=1;i<r.length;i++){const[ax,az]=r[i-1],[bx,bz]=r[i],L=Math.hypot(bx-ax,bz-az);if(L<.2)continue;const c=(bx-ax)/L,s=(bz-az)/L,n=Math.ceil(L/26);for(let k=0;k<n;k++){const x=ax+c*L*(k+.5)/n,z=az+s*L*(k+.5)/n,q=Math.floor(x/CH)+','+Math.floor(z/CH);let a=trk.get(q);if(!a)trk.set(q,a=[]);a.push([x,z,L/n,c,s])}}}
const trk=new Map();
// flyover: road slab, parapets, retaining walls on the ramps and piers under the span
function deck(b,e,deg){const p=e.p,Y=e.y,n=Y.length,h=e.w/2+.25,N=[];for(let i=0;i<n;i++){const a=Math.max(0,i-1),c=Math.min(n-1,i+1);let dx=p[c*2]-p[a*2],dz=p[c*2+1]-p[a*2+1],m=Math.hypot(dx,dz)||1;N.push([dz/m,-dx/m])}
  const P=(i,s,y,o=0)=>[p[i*2]+N[i][0]*s*(h+o),y,p[i*2+1]+N[i][1]*s*(h+o)];let run=0;
  for(let i=0;i<n-1;i++){const a=Y[i],c=Y[i+1],L=e.L[i+1]-e.L[i];if(Math.max(a,c)<=.25)continue;const far=[p[i*2],-99,p[i*2+1]],mid=[p[i*2],(a+c)/2,p[i*2+1]];
    b.quad(P(i,1,a),P(i+1,1,c),P(i+1,-1,c),P(i,-1,a),far,0x5a5855,32);
    if(L>5){const g=e.ow?0:0,q=(i,s,y)=>[p[i*2]+N[i][0]*s,y+.02,p[i*2+1]+N[i][1]*s];b.quad(q(i,h-.5,a),[lerp(q(i,h-.5,a)[0],q(i+1,h-.5,c)[0],1),c+.02,q(i+1,h-.5,c)[2]],q(i+1,h-.62,c),q(i,h-.62,a),far,0xe6e2d8,41);b.quad(q(i,-h+.5,a),q(i+1,-h+.5,c),q(i+1,-h+.62,c),q(i,-h+.62,a),far,0xe6e2d8,41);
      const m0=q(i,.07,a),m1=q(i,-.07,a),k=.45,f=(u,w)=>[lerp(u[0],w[0],k),lerp(u[1],w[1],k),lerp(u[2],w[2],k)];b.quad(m0,f(m0,q(i+1,.07,c)),f(m1,q(i+1,-.07,c)),m1,far,0xe6e2d8,41)}
    const end=(i===0&&deg[e.a]>2)||(i===n-2&&deg[e.b]>2);
    for(const s of[1,-1]){const lo=v=>v<3.4?0:v-1.25;b.quad(P(i,s,lo(a)),P(i+1,s,lo(c)),P(i+1,s,c),P(i,s,a),mid,0xc9c2b4,44);
      if(!end){const w=-.22;b.quad(P(i,s,a,.02),P(i+1,s,c,.02),P(i+1,s,c+.85,.02),P(i,s,a+.85,.02),mid,0xd6d0c2,44);b.quad(P(i,s,a,w),P(i+1,s,c,w),P(i+1,s,c+.85,w),P(i,s,a+.85,w),P(i,s,(a+c)/2,9),0xd6d0c2,44);b.quad(P(i,s,a+.85,.02),P(i+1,s,c+.85,.02),P(i+1,s,c+.85,w),P(i,s,a+.85,w),far,i%2?0xf2c230:0x2a2a2a,41)}}
    if(a>=3.4&&c>=3.4)b.quad(P(i,1,a-1.25),P(i+1,1,c-1.25),P(i+1,-1,c-1.25),P(i,-1,a-1.25),[p[i*2],99,p[i*2+1]],0xa8a296,44);
    run+=L;if(a>=4&&run>21){const x=p[i*2],z=p[i*2+1];if(![...edgesNear(x,z,9)].some(o=>{if(o===e||o.c>5||o.y)return false;for(let s=0;s<=o.len;s+=3){const q=along(o,s);if(Math.hypot(q.x-x,q.z-z)<o.w/2+1.4)return true}})){run=0;b.box(x,a-2.2,z,e.w*.9,1,1.5,N[i][0],N[i][1],0xb9b3a6,44,{bottom:true});b.cyl(x,0,z,.85,.85,a-2.2,14,0xb9b3a6,44);piers.push([x,z,.9])}}}}
const piers=[],bw=new Map();
// boundary walls round campuses, hospitals and schools
function walls(){for(const l of land){if(l.k!==2&&l.k!==3)continue;const p=l.p;let A=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)A+=p[j]*p[i+1]-p[i]*p[j+1];if(Math.abs(A)<5000)continue;const big=Math.abs(A)>2e5;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const ax=p[j],az=p[j+1],L=Math.hypot(p[i]-ax,p[i+1]-az),n=Math.max(1,Math.round(L/6)),c=(p[i]-ax)/L,s=(p[i+1]-az)/L;for(let k=0;k<n;k++){const x=ax+c*L*(k+.5)/n,z=az+s*L*(k+.5)/n;if(blocked(x,z,1)||blocked(x+c*2.6,z+s*2.6,1)||blocked(x-c*2.6,z-s*2.6,1))continue;const r=nearestRoad(x,z,7,14);if(r&&r.d<r.e.w/2+(Math.abs(r.dx*c+r.dz*s)>.85?.9:4.4))continue;
        const key=Math.floor(x/CH)+','+Math.floor(z/CH);let a=bw.get(key);if(!a)bw.set(key,a=[]);a.push([x,z,L/n+.05,c,s,big?1.9:1.7,k]);addSolid(x,z,Math.atan2(s,c),L/n+.05,.3,1.9)}}}}

// ---- buildings ----
const PAL=[0xe9e0cf,0xd9cdb6,0xcbc0ad,0xe4d6bd,0xcdb99c,0xd3d2cd,0xb4aea4,0xddc09a,0xcbb09c,0xb7c1c0,0xd3b48a,0xefeae0,0xe6cfc4,0xc6cdb8];
const INST=[0xeadfc8,0xe6d3b4,0xf0ebe0,0xe2ccb0];
export function style(i){if(D.st?.[i])return D.st[i];D.st||=new Array(D.cap);
  const x=D.bx[i],z=D.bz[i],a=areaOf(i),f=D.bf[i],h=D.bh[i],r=nearestRoad(x,z,6,Math.max(D.bw[i],D.bd[i])/2+13),k=a>90?landKind(x,z):0,da=Math.hypot(x-AUTO[0],z-AUTO[1]),db=Math.hypot(x-BAZ[0],z-BAZ[1]);
  const s={r,a,l:h%9<4?1:h%9<7?2:h%9<8?7:1,shop:0,tint:PAL[(h*7+i)%PAL.length]};
  if(k===5||a>1100&&f<=2&&k!==2&&k!==3){s.l=4;s.tint=[0xdfe6ea,0x9fbacb,0xd9cfbf,0xb1c1b2][h&3]}
  else if(k===2||k===3){s.l=a>150?3:1;s.tint=INST[h&3]}else if(a>700){s.l=3;s.tint=INST[h&3]}
  if(a<34){s.l=17;if(k===2)s.tint=0xddd3c0}
  if(r&&a>24&&k!==2&&k!==3){if(da<330&&r.e.c<=6)s.shop=2;else if(r.e.c<=3||(db<650&&h%10<7)||(r.e.c===4&&h%3===0))s.shop=1}
  Object.assign(s,D.over?.get(i));if(s.l===7)s.tint=0xa39186;return D.st[i]=s}
const lift=(c,k)=>{const f=v=>Math.min(255,v*k|0);return f(c>>16&255)<<16|f(c>>8&255)<<8|f(c&255)};
export function building(b,i,hi){const st=style(i);if(st.skip)return;const p=ring(i),n=p.length/2,H=D.bt[i],f=Math.max(1,D.bf[i]),h=D.bh[i],fh=H/f,roof=[0xc9c0b2,0xb8afa2,0xd6cec0][h%3],par=st.l===4||st.a<18?0:st.par??.9,small=n<=4&&st.a<34;
  // roof, a little below the parapet top
  const v=[];for(let k=0;k<n;k++)v.push(new THREE.Vector2(p[k*2],p[k*2+1]));const q=b.v;for(const o of v)b.vert(o.x,H,o.y,0,1,0,0,0,st.l===4?st.tint:roof,st.l===4?45:44);const tri=n===4?[[0,1,2],[0,2,3]]:THREE.ShapeUtils.triangulateShape(v,[]);for(const t of tri)b.i.push(q+t[0],q+t[2],q+t[1]);
  let best=0,bk=0,rx=0,rz=0;if(st.r){rx=st.r.x-D.bx[i];rz=st.r.z-D.bz[i];const m=Math.hypot(rx,rz)||1;rx/=m;rz/=m}
  const W=[];for(let k=0;k<n;k++){const m=(k+1)%n,ax=p[k*2],az=p[k*2+1],bx=p[m*2],bz=p[m*2+1],L=Math.hypot(bx-ax,bz-az)||.01,nx=(bz-az)/L,nz=-(bx-ax)/L,o={ax,az,bx,bz,L,nx,nz,front:st.r&&nx*rx+nz*rz>.72};W.push(o);const s=o.front?L:0;if(s>best){best=s;bk=k}}
  for(let k=0;k<n;k++){const{ax,az,bx,bz,L,nx,nz,front}=W[k],mx=(ax+bx)/2,mz=(az+bz)/2,cen=[mx-nx,H/2,mz-nz];let l=st.l;
    if(!front&&blocked(mx+nx*.5,mz+nz*.5,H-.2)&&(L<5||blocked(ax*.8+bx*.2+nx*.5,az*.8+bz*.2+nz*.5,H-.2)&&blocked(ax*.2+bx*.8+nx*.5,az*.2+bz*.8+nz*.5,H-.2)))continue;
    const shut=L<2.2||(l!==3&&l!==4&&l!==8&&!front&&blocked(mx+nx*1.3,mz+nz*1.3,Math.max(1,H-3)));if(shut&&l!==4&&l!==8)l=17;else if((l===1||l===2)&&!front&&(h+k)%3===0)l=l===2?1:17;
    const bay=l===3?1.6:3.2,U=Math.max(1,Math.round(L/bay))/(l===3?4:2),y0=st.shop&&front&&L>2.4?Math.min(3.1,fh):0;
    if(y0)b.quad([ax,0,az],[bx,0,bz],[bx,y0,bz],[ax,y0,az],cen,0xffffff,st.shop===2?15:5,0,0,Math.max(1,Math.round(L/3.2))/2*1,1);
    if(H>y0+.2)b.quad([ax,y0,az],[bx,y0,bz],[bx,H,bz],[ax,H,az],cen,st.tint,st.d&&l===17?st.d:l,0,y0/fh/2,U,f/2);
    if(par&&(hi||front)){const c=st.l===7?0xcfc3b2:lift(st.tint,1.03);b.quad([ax,H,az],[bx,H,bz],[bx,H+par,bz],[ax,H+par,az],cen,c,41);if(hi){const w=.2,A=[ax-nx*w,az-nz*w],B=[bx-nx*w,bz-nz*w];b.quad([A[0],H,A[1]],[B[0],H,B[1]],[B[0],H+par,B[1]],[A[0],H+par,A[1]],[mx+nx*3,H,mz+nz*3],c,41);b.quad([ax,H+par,az],[bx,H+par,bz],[B[0],H+par,B[1]],[A[0],H+par,A[1]],[mx,0,mz],lift(c,.92),44)}}
    if(!hi||L<2.2||st.l===4||st.l===8)continue;const tx=(bx-ax)/L,tz=(bz-az)/L,slab=(y,o,t,c,dl=41,len=L)=>b.box(mx+nx*o/2,y,mz+nz*o/2,len,t,o,tx,tz,c,dl,{bottom:true});
    if(front||st.l===3&&L>7){for(let g=1;g<=f;g++){if(g<f||par)slab(g*fh-.16,st.l===3?.55:front&&g<f&&st.l===2?1.05:.38,.14,st.l===3?st.band??0xd8b79c:0xe9e4d9)}
      if(st.l===2&&front&&L>3.4)for(let g=1;g<f;g++){const o=1.02,y=g*fh;b.box(mx+nx*o,y+.86,mz+nz*o,L-.1,.05,.05,tx,tz,0xc9cdd0,0);const m=Math.min(26,Math.round(L/.42));for(let u=0;u<=m;u++){const t=(u/m-.5)*(L-.14);b.box(mx+nx*o+tx*t,y,mz+nz*o+tz*t,.03,.88,.03,tx,tz,0xc9cdd0,0,{top:false})}}}}
  if(st.shop&&W[bk].front){const{ax,az,bx,bz,L,nx,nz}=W[bk],o=.2,c=Math.max(1,Math.floor(L/6.5)),ww=Math.min(L/c-.2,6),tx=(bx-ax)/L,tz=(bz-az)/L,cx0=(ax+bx)/2,cz0=(az+bz)/2;
    for(let k=0;k<(hi?Math.min(c,6):0);k++){const m=(k+.5)*L/c-L/2,cx=cx0+nx*o+tx*m,cz=cz0+nz*o+tz*m,g=(h+k*5)%(st.shop===2?8:16),ly=(st.shop===2?13:9)+(g>>2),v0=1-((g&3)+1)/4;
      const A=[cx+tx*ww/2,2.72,cz+tz*ww/2],B=[cx-tx*ww/2,2.72,cz-tz*ww/2],flip=tx*nz-tz*nx,l=flip>0?B:A,r=flip>0?A:B;b.quad(l,r,[r[0],3.75,r[2]],[l[0],3.75,l[2]],[cx-nx*3,3.4,cz-nz*3],0xffffff,ly,0,v0,1,v0+.25);
      if(hi&&(h+k)%3===0){const e=1.5,g2=[0xb8463a,0x3a6d9c,0x3c7d58,0xc99a3c][(h+k)&3],a1=[A[0],2.7,A[2]],b1=[B[0],2.7,B[2]],c1=[B[0]+nx*e,2.2,B[2]+nz*e],d1=[A[0]+nx*e,2.2,A[2]+nz*e];b.quad(a1,b1,c1,d1,[cx,0,cz],g2,0);b.quad(a1,b1,c1,d1,[cx,9,cz],g2,0)}}}
  if(!hi||st.l===4||small||st.bare)return;
  // stair head, water tanks and dish on the roof
  const c=W[bk],tx=(c.bx-c.ax)/c.L,tz=(c.bz-c.az)/c.L,at=(a,e)=>[(c.ax+c.bx)/2+tx*a-c.nx*e,(c.az+c.bz)/2+tz*a-c.nz*e],ok=(m,r)=>[[r,r],[r,-r],[-r,r],[-r,-r]].every(o=>inPoly(p,m[0]+o[0],m[1]+o[1]));
  if(h%3){const m=at(c.L*.5-2,3.2);if(ok(m,1.5)){b.box(m[0],H,m[1],2.7,2.3,2.7,tx,tz,st.tint===0xffffff?0xcfc3b2:st.tint,17,{roof:0xc9c0b2,roofL:44});b.box(m[0],H+2.3,m[1],3,.12,3,tx,tz,0xd8d2c6,41,{bottom:true})}}
  if(h%7<5){const m=at(-c.L*.5+1.6,2.2),bl=h%4?0x17181b:0xe4e4df;if(ok(m,.8)){b.box(m[0],H,m[1],1.3,.9,1.3,tx,tz,0xb8aa98,41);b.cyl(m[0],H+.9,m[1],.6,.62,1.05,10,bl);b.cyl(m[0],H+1.95,m[1],.6,.2,.24,10,bl)}}
  if(h%11===0){const m=at(0,2.5);if(ok(m,1.2))for(let k=0;k<2;k++)b.quad([m[0]-tx-k*c.nx*1.6,H+.3,m[1]-tz-k*c.nz*1.6],[m[0]+tx-k*c.nx*1.6,H+.3,m[1]+tz-k*c.nz*1.6],[m[0]+tx-c.nx*(1.2+k*1.6),H+1.1,m[1]+tz-c.nz*(1.2+k*1.6)],[m[0]-tx-c.nx*(1.2+k*1.6),H+1.1,m[1]-tz-c.nz*(1.2+k*1.6)],[m[0],-99,m[1]],0x1b2a45,0)}}

// ---- trees: place and height of every one is measured ----
function leafMaterial(q){const S=512,c=document.createElement('canvas');c.width=S*2;c.height=S*2;const g=c.getContext('2d');let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const leaf=(x,y,l,w,a,col)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,-w,l,0);g.quadraticCurveTo(0,w,-l,0);g.fill();g.restore()},shade=(k)=>{const v=70+k*165|0;return`rgb(${v*.98|0},${v},${v*.8|0})`};
  // two leafy sprays for close trees, two whole trees for far ones
  for(let i=0;i<620;i++){const a=R()*6.283,r=Math.pow(R(),.55)*215,x=S/2+Math.cos(a)*r,y=S/2+Math.sin(a)*r;leaf(x,y,13+R()*12,7+R()*5,R()*6.3,shade(i/620*.8+R()*.2))}
  for(let i=0;i<110;i++){const a=R()*6.283,r=Math.pow(R(),.6)*175,x=S*1.5+Math.cos(a)*r,y=S/2+Math.sin(a)*r,d=a+(R()-.5)*1.6,col=shade(i/110*.8+R()*.2);for(let k=0;k<11;k++)for(const s of[-1,1]){const t=k*6.2;leaf(x+Math.cos(d)*t-Math.sin(d)*s*8,y+Math.sin(d)*t+Math.cos(d)*s*8,9.5,3.1,d+s*1.05,col)}}
  const crown=(cx,cy,rx,ry,n)=>{for(let i=0;i<n;i++){const a=R()*6.283,r=Math.sqrt(R()),x=cx+Math.cos(a)*r*rx*(1+.16*Math.sin(a*5)),y=cy+Math.sin(a)*r*ry*(1+.12*Math.sin(a*7)),k=clamp(.55-(y-cy)/ry*.38+(cx-x)/rx*.12+(R()-.5)*.35,0,1);leaf(x,y,9+R()*7,6+R()*4,R()*6.3,shade(k))}};
  g.fillStyle='#6d6256';g.fillRect(S*.5-11,S*1.55,22,S*.45);crown(S*.5,S*1.4,215,170,1500);g.fillStyle='#8d8374';g.fillRect(S*1.5-8,S*1.5,16,S*.5);crown(S*1.5,S*1.36,110,176,1100);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const m=new THREE.MeshLambertMaterial({map:t,vertexColors:true,alphaTest:.42,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.time=uniforms.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float time;varying float vAo;').replace('#include <color_vertex>','vColor.rgb=color.rgb*color.rgb;vAo=color.a;').replace('#include <begin_vertex>','vec3 transformed=position;transformed.xz+=vec2(sin(time*1.3+position.x*.35+position.y*.5),cos(time*1.1+position.z*.35+position.y*.4))*.05*min(1.,position.y*.12);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAo;').replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb*1.9;').replace('faceDirection = gl_FrontFacing ? 1.0 : - 1.0','faceDirection = 1.0').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=vAo;reflectedLight.directDiffuse*=mix(.35,1.,vAo);')};
  m.customProgramCacheKey=()=>'leaf';return m}
const card=(b,x,y,z,ux,uy,uz,vx,vy,vz,cx,cy,cz,col,u0,v0,ao)=>{const s=b.v;b.a=ao;for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const X=x+ux*a+vx*c,Y=y+uy*a+vy*c,Z=z+uz*a+vz*c;let nx=X-cx,ny=Y-cy+.4,nz=Z-cz;const m=Math.hypot(nx,ny,nz)||1;b.vert(X,Y,Z,nx/m,ny/m,nz/m,u0+(a+1)*.25,v0+(c+1)*.25,col,0)}b.i.push(s,s+1,s+2,s,s+2,s+3);b.a=255};
const GREEN=[0x6f8a4a,0x64803f,0x7c8f50,0x5a7a42,0x87914f,0x6b7d4c];
function tree(b,lb,x,z,H,s,hi){const k=rnd(s),tall=H>13||(H>9&&k>.75),r=tall?clamp(H*.17,1.3,3.4):clamp(H*(.36+.12*rnd(s+3)),1.2,5.6),ry=tall?H*.36:Math.min(H*.36,r*.95),cy=H-ry,col=GREEN[(s*7+(k*6|0))%6],kikar=!tall&&H<7&&k<.5;
  if(!hi){const w=tall?r*2.1:r*1.18,h=H/2*1.03;for(const a of[k*3,k*3+1.57]){const c=Math.cos(a),q=Math.sin(a);card(lb,x,h,z,c*w,0,q*w,0,h,0,x,H*.62,z,col,tall?.5:0,0,205)}return .3}
  const tr=.045+H*.0095,lean=(rnd(s+8)-.5)*.6;b.cyl(x,0,z,tr*1.35,tr*.8,cy,6,tall?0xb5ab9a:0x7d6c5b,46,false);
  if(!tall)for(let i=0;i<3;i++){const a=k*6+i*2.1,q=r*.5,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q,y=cy*.62;b.quad([x-Math.sin(a)*tr*.5,y,z+Math.cos(a)*tr*.5],[x+Math.sin(a)*tr*.5,y,z-Math.cos(a)*tr*.5],[X,cy+ry*.2,Z],[X,cy+ry*.2,Z],[x,y-9,z],0x7d6c5b,46)}
  const n=clamp(Math.round((tall?9:7)+r*2.1),8,17),sz=tall?r*.95:r*.66;
  for(let i=0;i<n;i++){const a=i*2.4+k*9,t=(i+.5)/n*2-1,q=Math.sqrt(1-t*t)*.62,y=cy+t*ry*.66,X=x+Math.cos(a)*q*r,Z=z+Math.sin(a)*q*r,a2=a+1.57+(rnd(s+i)-.5),ti=(rnd(s+i*3)-.5)*1.7,c=Math.cos(a2),w=Math.sin(a2),S=sz*(.8+.45*rnd(s+i*5));card(lb,X,y,Z,c*S,Math.sin(ti)*S*.35,w*S,-w*Math.sin(ti)*S*.8,Math.cos(ti)*S*.9,c*Math.sin(ti)*S*.8,x,cy-ry*.5,z,col,kikar||tall?.5:0,.5,110+(t+1)*70|0)}return tr+.12}
const chunks=new Map();export const cols=new Map(); // thin round obstacles by chunk
export const extra=[]; // landmark builders add their own geometry per chunk
function buildChunk(cx,cz,hi){const b=new Buf(),lb=new Buf(),x0=cx*CH,z0=cz*CH,id=(cx+500)*1009+(cz+500),ob=[];
  for(const i of byChunk(cx,cz))building(b,i,hi);
  for(const w of bw.get(cx+','+cz)||[]){b.box(w[0],0,w[1],w[2],w[5],.24,w[3],w[4],0xd9ccb4,41,{roof:0xb8a890,roofL:44});if(hi){b.box(w[0]-w[3]*w[2]/2,0,w[1]-w[4]*w[2]/2,.42,w[5]+.18,.42,w[3],w[4],0xc08a6a,41);b.box(w[0],w[5],w[1],w[2],.09,.34,w[3],w[4],0xc08a6a,41,{bottom:true})}}
  if(hi)for(const[x,z,L,c,s]of trk.get(cx+','+cz)||[]){for(const o of[-.84,.84])b.box(x-s*o,.12,z+c*o,L+.05,.16,.08,c,s,0x9a8f86,0);for(let t=-L/2+.4;t<L/2;t+=1.3)b.box(x+c*t,0,z+s*t,.28,.13,2.7,c,s,0xa9a39a,34)}
  const[C0,C1,NX,NZ]=D.tc,q=(cz-C1)*NX+cx-C0;if(cx>=C0&&cz>=C1&&cx-C0<NX&&cz-C1<NZ){const a=D.tn[q],e=D.tn[q+1],thin=!hi&&e-a>700?2:1;for(let i=a;i<e;i+=thin){const x=x0+(D.tr[i*3]+.5)*CH/256,z=z0+(D.tr[i*3+1]+.5)*CH/256;if(D.noTree?.some(t=>Math.abs(x-t[0])<t[2]&&Math.abs(z-t[1])<t[2]))continue;ob.push([x,z,tree(b,lb,x,z,D.tr[i*3+2]/8,i,hi)])}}
  for(const e of edgesNear(x0+CH/2,z0+CH/2,CH/2)){if(e.c>5||e.len<14)continue;const main=e.c<=2||e.lit,st=main?30:44;for(let s=8,j=0;s<e.len-7;s+=st,j++){const p=along(e,s);if(Math.floor(p.x/CH)!==cx||Math.floor(p.z/CH)!==cz)continue;const sd=(j+e.id)&1?1:-1,up=p.y>.3,o=e.w/2+(up?.05:1.3);let x=p.x-p.dz*o*sd,z=p.z+p.dx*o*sd;if(blocked(x,z,0))continue;const r=nearestRoad(x,z,6,9);if(r&&r.e!==e&&r.d<r.e.w/2+.9)continue;
      if(main){b.cyl(x,p.y,z,.1,.07,7.4,6,0x9aa1a6,0,false);const nx=p.dz*sd,nz=-p.dx*sd;b.box(x+nx*.9,p.y+7.3,z+nz*.9,2,.1,.12,nx,nz,0x9aa1a6);b.box(x+nx*1.7,p.y+7.18,z+nz*1.7,.8,.1,.28,nx,nz,0xffe9b8,16,{bottom:true});if(!up)ob.push([x,z,.16])}
      else if(e.c>2&&!up&&landKind(x,z)!==2){b.cyl(x,0,z,.14,.1,7.4,6,0xb9b4aa,44,false);if(hi){b.box(x,6.8,z,1.5,.1,.1,-p.dz,p.dx,0x6e675c);for(const t of[-.6,0,.6])b.box(x-p.dz*t,6.9,z+p.dx*t,.09,.2,.09,1,0,0xe8e2d8);
          if(s+st<e.len-7){const p2=along(e,s+st,{}),sd2=-sd,X=p2.x-p2.dz*o*sd,Z=p2.z+p2.dx*o*sd;for(const t of[-.6,.6]){let l=null;for(let k=0;k<=5;k++){const f=k/5,P=[lerp(x,X,f)-p.dz*t,7.1-3.4*f*(1-f)*.5,lerp(z,Z,f)+p.dx*t];if(l)b.quad(l,P,[P[0],P[1]+.035,P[2]],[l[0],l[1]+.035,l[2]],[x+p.dz*30*sd,7,z-p.dx*30*sd],0x1a1a1a,0);l=P}}}}ob.push([x,z,.18])}}}
  for(const p of piers)if(Math.floor(p[0]/CH)===cx&&Math.floor(p[1]/CH)===cz)ob.push(p);
  cols.set(cx+','+cz,ob);const r={hi,m:[]};
  for(const[B,mat]of[[b,M.city],[lb,M.leaf]])if(B.v){const m=new THREE.Mesh(B.geometry(),mat);m.castShadow=hi;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);r.m.push(m)}
  return r}
let bc;function byChunk(cx,cz){if(!bc){bc=new Map();for(let i=0;i<D.nb;i++)if(D.bf[i]){const k=Math.floor(D.bx[i]/CH)+','+Math.floor(D.bz[i]/CH);let a=bc.get(k);if(!a)bc.set(k,a=[]);a.push(i)}}return bc.get(cx+','+cz)||[]}
// keeps chunks around (x,z); returns how many are still waiting
export function stream(x,z,R,budget=1){const cx=Math.floor(x/CH),cz=Math.floor(z/CH),n=Math.ceil(R/CH),want=[];
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const d=Math.hypot((cx+i+.5)*CH-x,(cz+j+.5)*CH-z);if(d>R+CH*.7)continue;const k=(cx+i)+','+(cz+j),c=chunks.get(k),hi=c?.hi?d<CH*2:d<CH*1.5;if(!c||c.hi!==hi)want.push([d+(c?400:0),cx+i,cz+j,hi,k])}
  want.sort((a,b)=>a[0]-b[0]);for(const w of want.slice(0,budget)){const o=chunks.get(w[4]);const c=buildChunk(w[1],w[2],w[3]);drop(o);chunks.set(w[4],c)}
  for(const[k,c]of chunks){const[i,j]=k.split(',').map(Number);if(Math.hypot((i+.5)*CH-x,(j+.5)*CH-z)>R+CH*1.8){drop(c);chunks.delete(k);cols.delete(k)}}
  return Math.max(0,want.length-budget)}
const drop=c=>{if(c)for(const m of c.m){scene.remove(m);m.geometry.dispose()}};
export function thinHit(x,z,r){const a=Math.floor(x/CH),b=Math.floor(z/CH);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){if(x<i*CH-3||x>(i+1)*CH+3||z<j*CH-3||z>(j+1)*CH+3)continue;const c=cols.get(i+','+j);if(c)for(const o of c){const d=Math.hypot(x-o[0],z-o[1]);if(d<r+o[2])return o}}return null}


// ---- sky and light: two photographed HDR skies (day and dusk) turned so that their sun matches ours ----
export const sky={};
export async function initSky(sc,q,ren){
  const[a,b]=await Promise.all([loadImage('sky_day.jpg'),loadImage('sky_dusk.jpg')]),tx=i=>{const t=new THREE.Texture(i);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
  sky.sun=new THREE.DirectionalLight(0xffffff,3);sky.sun.castShadow=q.shadow>0;sky.R=q.shR||80;if(q.shadow){sky.sun.shadow.mapSize.set(q.shadow,q.shadow);const c=sky.sun.shadow.camera;c.left=c.bottom=-sky.R;c.right=c.top=sky.R;c.near=10;c.far=460;sky.sun.shadow.bias=-.0004;sky.sun.shadow.normalBias=.08}
  sky.hemi=new THREE.HemisphereLight(0xffffff,0x9a7f5a,1);sc.add(sky.sun,sky.sun.target,sky.hemi);sc.fog=new THREE.Fog(0xd9c7a8,120,q.view);
  sky.u={A:{value:tx(a)},B:{value:tx(b)},k:{value:0},rot:{value:0},top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sun:{value:new THREE.Vector3()},sc:{value:new THREE.Color()},n:{value:0},lum:{value:1},gnd:{value:0},wx:{value:0}};
  const mat=()=>new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,fog:false,uniforms:sky.u,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform sampler2D A,B;uniform vec3 top,hor,sun,sc;uniform float n,k,rot,lum,gnd,wx;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    vec3 pan(sampler2D t,vec3 v,float su){float u=atan(v.z,v.x)/6.28318+rot+su,e=1.-(1.5708-asin(clamp(v.y,-1.,1.)))/(3.14159*.52);vec3 c=textureLod(t,vec2(u,clamp(e,.005,.995)),0.).rgb;return c*(1.+5.*pow(max(c.r,max(c.g,c.b)),7.));}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 p=mix(pan(A,v,.5942),pan(B,v,.6146),k)*lum;vec3 c=mix(p,top,n*.93);c=mix(c,hor,exp(-y*(8.-3.*k))*.88);float s=max(dot(v,sun),0.);c+=sc*(pow(s,1400.)*9.*max(k,n)+pow(s,20.)*.22);float st=step(.9985,h(floor(v*190.)));c+=vec3(st*n*y*1.2);c=mix(c,mix(hor,top,clamp(y*1.4,0.,1.)),wx);
    if(v.y<0.)c=mix(hor,vec3(.23,.19,.14)*lum*(1.-.9*n),clamp(-v.y*6.,0.,1.)*gnd);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  const m=new THREE.Mesh(new THREE.SphereGeometry(60,32,18),mat());m.renderOrder=-20;m.frustumCulled=false;sc.add(m);sky.mesh=m;
  sky.pm=new THREE.PMREMGenerator(ren);sky.es=new THREE.Scene();const e=new THREE.Mesh(new THREE.SphereGeometry(50,32,18),mat());sky.es.add(e);sky.at=-99}
//      hour top       horizon   sun      sun   ambient lum dusk
const K=[[0,0x05080f,0x161c2c,0x8fa6d8,.95,1.15,.3,1],[5,0x05080f,0x2a2836,0x8fa6d8,.75,.95,.28,1],[6.3,0x24344f,0xc98f6c,0xffb070,1.5,.6,.55,1],[8,0x3b85cc,0xd6c6ac,0xffdcae,3.6,.9,.95,.35],[11,0x2f7fd6,0xc9cdcb,0xfff1dc,4.6,1,1,0],[15,0x3f86cc,0xcdcabf,0xffe6c4,4.3,1,1,0],[16.8,0x3f86cc,0xd6c4aa,0xffcf96,3.6,.9,.95,.45],[18.2,0x2c3a5c,0xb58a72,0xff9a55,1.7,.65,.6,1],[19.3,0x0a0f1c,0x3a2c3c,0x8fa6d8,.85,1.1,.3,1],[24,0x05080f,0x161c2c,0x8fa6d8,.95,1.15,.3,1]].map(k=>[k[0],new THREE.Color(k[1]),new THREE.Color(k[2]),new THREE.Color(k[3]),...k.slice(4)]);
export function setTime(t,sc,at){t=(t%24+24)%24;let i=1;while(K[i][0]<t)i++;const a=K[i-1],b=K[i],f=(t-a[0])/(b[0]-a[0]),u=sky.u,L=j=>lerp(a[j],b[j],f);u.top.value.lerpColors(a[1],b[1],f);u.hor.value.lerpColors(a[2],b[2],f);u.lum.value=L(6);u.k.value=L(7);
  const nt=t<5.8||t>18.9,an=nt?1.1:clamp((t-5.9)/12.9,.04,.96)*Math.PI,v=u.sun.value;v.set(Math.cos(an)*.85,Math.max(.12,Math.sin(an)*.9),nt?-.5:.42).normalize();u.rot.value=-Math.atan2(v.z,v.x)/6.28318;u.sc.value.lerpColors(a[3],b[3],f).multiplyScalar(nt?.12:1);
  const n=clamp(t<12?(6.6-t)/1.2:(t-17.9)/1.1,0,1);u.n.value=n;uniforms.night.value=n;sky.night=n;
  sky.sun.color.lerpColors(a[3],b[3],f);sky.sun.intensity=L(4);sky.hemi.intensity=L(5)*.55;sky.hemi.color.copy(u.hor.value).lerp(new THREE.Color(0xdfe9ff),.5);sc.environmentIntensity=L(5)*1.05;
  if(Math.abs(t-sky.at)>.6){sky.at=t;u.gnd.value=1;const o=sky.env;sky.env=sky.pm.fromScene(sky.es,0,1,100);sc.environment=sky.env.texture;o?.dispose();u.gnd.value=0}
  const q=sky.R/20,g=Math.round(at.x/q)*q,h=Math.round(at.z/q)*q;sky.sun.target.position.set(g,0,h);sky.sun.position.set(g,0,h).addScaledVector(v,240);sky.sun.target.updateMatrixWorld();sc.fog.color.copy(u.hor.value)}
