// Hisar's recognisable places, built from code. Shapes are impressions, not surveys; positions come from open map data.
import * as THREE from '../vendor/three.module.js';
import {geo,nearestRoad,addSolid,clearArea,D,edgesNear,along,buildingsNear,ring,areaOf,pushOut} from './data.js';
import {Buf} from './geom.js';
import {M,landAt} from './world.js';
const BR=0x9e6652,CR=0xf6e7c8,WH=0xffffff,ST=0xc9b291,SD=0xa98d6a,GO=0xe3b23c;
// id, name, sign, lon, lat, kind, width, depth, floors, note
export const LM=[
['gju','Guru Jambheshwar University','GURU JAMBHESHWAR UNIVERSITY',75.73339,29.17039,'admin',0,0,0,'Administration block'],
['gjugate','GJU City Gate','GURU JAMBHESHWAR UNIVERSITY OF SCIENCE & TECHNOLOGY, HISAR',75.72761,29.17158,'gate',0,0,0,'Gate No. 3, the main entrance'],
['gjulib','Dr. B.R. Ambedkar Library, GJU','DR. BHIM RAO AMBEDKAR LIBRARY',75.73531,29.17077,'library',20,20,3,'Round, three storeys'],
['gjuaud','Ch. Ranbir Singh Auditorium, GJU','CH. RANBIR SINGH AUDITORIUM',75.73526,29.16933,'audi',0,0,0,'Main hall for 1,800 people'],
['hsb','Haryana School of Business, GJU','HARYANA SCHOOL OF BUSINESS',75.73294,29.16934,'real',0,0,0,'GJU campus'],
['tb7','Teaching Block 7, GJU','TEACHING BLOCK - 7',75.74045,29.16974,'real',0,0,0,'GJU campus'],
['station','Hisar Junction','HISAR JUNCTION',75.7243,29.1533,'stn',0,0,0,'Railway station'],
['bus','Hisar Bus Stand','HISAR BUS STAND',75.7178,29.1656,'bus',86,30,1,'Haryana Roadways'],
['tower','O.P. Jindal Gyan Kendra','JINDAL TOWER',75.7119,29.1530,'tower',26,26,1,'Observation tower'],
['hau','CCS Haryana Agricultural University','CCS HAU  MAIN GATE',75.7150,29.1395,'gate',0,0,0,'HAU main gate'],
['hauag','HAU College of Agriculture','COLLEGE OF AGRICULTURE',75.7038,29.1453,'real',0,0,0,'HAU campus'],
['haueng','HAU College of Engineering','COLLEGE OF AGRICULTURAL ENGINEERING',75.7012,29.1443,'real',0,0,0,'HAU campus'],
['haulib','Nehru Library, HAU','NEHRU LIBRARY',75.7068,29.1467,'real',0,0,0,'HAU campus'],
['hauhs','I.C. College of Home Science','COLLEGE OF HOME SCIENCE',75.7088,29.1409,'real',0,0,0,'HAU campus'],
['luvas','LUVAS Veterinary University','LUVAS HISAR',75.7087,29.1478,'real',0,0,0,'Lala Lajpat Rai University of Veterinary and Animal Sciences'],
['poly','Government Polytechnic','GOVT. POLYTECHNIC HISAR',75.7409,29.1746,'real',0,0,0,'Diploma college'],
['govt','Government P.G. College','GOVT. P.G. COLLEGE',75.7165,29.1464,'real',0,0,0,'College'],
['dn','Dayanand College','DAYANAND COLLEGE',75.7154,29.1591,'real',0,0,0,'D.N. College'],
['jat','CRM Jat College','CRM JAT COLLEGE',75.7223,29.1504,'real',0,0,0,'College'],
['fc','Fateh Chand College for Women','F.C. COLLEGE FOR WOMEN',75.7162,29.1605,'real',0,0,0,'College'],
['law','C.R. Law College','C.R. LAW COLLEGE',75.7035,29.1309,'real',0,0,0,'College'],
['imperial','Imperial P.G. College','IMPERIAL P.G. COLLEGE',75.7264,29.1487,'real',0,0,0,'College'],
['auto','Auto Market','AUTO MARKET HISAR',75.7257,29.1680,'arch',0,0,0,'Spares, tyres, denting and painting'],
['rajguru','Rajguru Market','RAJGURU MARKET',75.7232,29.1612,'arch',0,0,0,'Main bazaar'],
['nagori','Nagori Gate','NAGORI GATE',75.72133,29.16160,'arch',0,0,0,'Old city gate'],
['grain','New Grain Market','NEW GRAIN MARKET',75.7155,29.1722,'arch',0,0,0,'Anaj Mandi'],
['gujari','Gujari Mahal','GUJARI MAHAL',75.7209,29.1665,'mahal',30,30,1,'14th century monument'],
['fort','Firoz Shah Palace','FIROZ SHAH PALACE',75.7204,29.1659,'fort',52,44,1,'Lat ki Masjid and Ashokan pillar'],
['court','Mini Secretariat','MINI SECRETARIAT HISAR',75.7088,29.1336,'real',0,0,0,'District administration'],
['stadium','Mahabir Stadium','MAHABIR STADIUM',75.7176,29.1502,'stadium',0,0,0,'Sports ground'],
['civil','Civil Hospital','CIVIL HOSPITAL HISAR',75.7185,29.1697,'hosp',0,0,0,'Maharaja Agrasen Civil Hospital'],
['jhosp','N.C. Jindal Hospital','JINDAL HOSPITAL',75.7472,29.1300,'hosp',0,0,0,'Hospital'],
['eminent','Eminent Mall','EMINENT MALL',75.7215,29.1572,'glass',0,0,0,'Shopping and cinema'],
['metro','Metropolis Mall','METROPOLIS MALL',75.7536,29.1331,'glass',0,0,0,'Shopping'],
['suncity','Sun City Mall','SUN CITY MALL',75.7515,29.1334,'glass',0,0,0,'Shopping and cinema'],
['vidyut','Vidyut Sadan','VIDYUT SADAN',75.7551,29.1346,'real',0,0,0,'Power utility office'],
['airport','Hisar Airport','MAHARAJA AGRASEN AIRPORT HISAR',75.7322,29.1864,'airport',110,30,2,'Terminal and runway'],
['steel','Jindal Stainless','JINDAL STAINLESS',75.7719,29.1327,'steel',120,60,3,'Steel plant'],
['lake','Blue Bird Lake','BLUE BIRD LAKE',75.7190,29.1798,'gate',0,0,0,'Lake and tourist spot'],
['town','Town Park','TOWN PARK',75.7296,29.1422,'gate',0,0,0,'Tau Devi Lal Town Park'],
['jpark','O.P. Jindal Park','O.P. JINDAL PARK',75.7485,29.1596,'gate',0,0,0,'Mill Gate'],
['bada','Bada Mandir','SHREE RADHE KRISHNA BADA MANDIR',75.72274,29.16448,'temple',14,14,1,'Temple'],
['jtemple','Jindal Temple','MANDIR',75.7710,29.1297,'temple',18,18,1,'Temple'],
['guru','Gurdwara, Model Town','GURUDWARA SAHIB',75.7426,29.1320,'gurudwara',18,18,1,'Gurdwara'],
['campchowk','Camp Chowk','CAMP CHOWK',75.7262,29.1466,'chowk',0,0,0,'Junction'],
['parijat','Parijat Chowk','PARIJAT CHOWK',75.7210,29.1602,'chowk',0,0,0,'Junction'],
['dabra','Dabra Chowk','DABRA CHOWK',75.7365,29.1387,'chowk',0,0,0,'Junction']
].map(a=>{const[x,z]=geo(a[3],a[4]);return{id:a[0],name:a[1],sign:a[2],x,z,kind:a[5],w:a[6],d:a[7],f:a[8],note:a[9]}});
export const lm=id=>LM.find(l=>l.id===id);

export function textTexture(t,o={}){const c=document.createElement('canvas');c.width=o.w||1024;c.height=o.h||128;const g=c.getContext('2d');g.fillStyle=o.bg||'#123a6b';g.fillRect(0,0,c.width,c.height);if(o.edge!==0){g.strokeStyle=o.edge||o.fg||'#fff';g.lineWidth=c.height*.04;g.strokeRect(c.height*.07,c.height*.07,c.width-c.height*.14,c.height*.86)}g.fillStyle=o.fg||'#fff';g.textAlign='center';g.textBaseline='middle';let z=c.height*.62;do{g.font=`800 ${z}px "Trebuchet MS","Noto Sans",sans-serif`;z-=2}while(z>10&&g.measureText(t).width>c.width*.92);g.fillText(t,c.width/2,c.height*.53);const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=4;return x}
const PG=new THREE.PlaneGeometry(1,1);
export function signMesh(t,w,h,o={}){const m=new THREE.Mesh(PG,new THREE.MeshLambertMaterial({map:textTexture(t,{w:h/w<.1?1536:1024,h:Math.max(64,Math.round((h/w<.1?1536:1024)*h/w)),...o}),emissive:0xffffff,emissiveIntensity:.14}));m.material.emissiveMap=m.material.map;m.scale.set(w,h,1);return m}
// local frame: +z faces the road
class F{constructor(b,x,z,fx,fz,sc){Object.assign(this,{b,x,z,c:fz,s:-fx,sc})}
  p(x,z){return[this.x+x*this.c-z*this.s,this.z+x*this.s+z*this.c]}
  box(x,y,z,w,h,d,col=WH,l=0,o={}){const q=this.p(x,z);this.b.box(q[0],y,q[1],w,h,d,this.c,this.s,col,l||41,{...(l&&l<16?{tile:l===5?3.2:6.4,roofL:44,roof:0xc9c0b2}:{}),...o});if(o.solid)addSolid(q[0],q[1],Math.atan2(this.s,this.c),w,d,y+h)}
  cyl(x,y,z,a,b,h,n,col,l=41,cap=true){const q=this.p(x,z);this.b.cyl(q[0],y,q[1],a,b,h,n,col,l,cap)}
  dome(x,y,z,r,h,col,n=16){const q=this.p(x,z);this.b.dome(q[0],y,q[1],r,h,n,7,col,41)}
  sign(t,x,y,z,w,h,o){for(const k of o?.both?[1,-1]:[1]){const m=signMesh(t,w,h,o),q=this.p(x,z+k*.08);m.position.set(q[0],y,q[1]);m.rotation.y=Math.atan2(-this.s,this.c)+(k<0?Math.PI:0);this.sc.add(m)}}
  arch(x,z,w,h,col,t){for(const s of[-1,1]){this.box(x+s*w/2,0,z,1.5,h,1.6,col,0,{solid:1});this.box(x+s*w/2,h,z,1.9,.5,2,CR)}this.box(x,h-.2,z,w+1.5,1.9,1.1,col,0,{bottom:true});this.box(x,h+1.7,z,w+2.4,.35,1.5,CR,0,{bottom:true});this.sign(t,x,h+.75,z+.56,Math.min(w*.94,16),1.45);const g=this.p(x,z-.56),m=signMesh(t,Math.min(w*.94,16),1.45);m.position.set(g[0],h+.75,g[1]);m.rotation.y=Math.atan2(-this.s,this.c)+Math.PI;this.sc.add(m)}
  flag(x,z,h=14){this.cyl(x,0,z,.09,.06,h,6,0xd0d4d8);[[0xff8a1c,0],[WH,-.55],[0x16803c,-1.1]].forEach(([c,y])=>this.box(x+1.5,h-.75+y,z,2.9,.55,.05,c,0,{bottom:true}))}}
const K={
 college(f,l){const{w,d}=l,H=l.f*3.2,t=[0xf4dfc0,0xfff1d6,0xf0cdb0][l.name.length%3],wing=Math.min(16,w*.2);f.box(0,0,0,w,H,d,t,3,{solid:1});for(const s of[-1,1])f.box(s*(w/2-wing/2),0,d/2+7,wing,H-(l.f>2?3.2:0),14,t,3,{solid:1});
  f.box(0,H,0,w+.6,.9,d+.6,BR);f.box(0,0,d/2+2.4,15,.3,6,0xd8cfc0,0,{solid:1});for(let i=0;i<5;i++)f.cyl(-6+i*3,.3,d/2+4.6,.38,.34,H-1,10,WH);f.box(0,H-.6,d/2+2.6,15.4,.9,5.6,BR,0,{bottom:true});f.box(0,H+.3,d/2+1,13,3,1.2,CR);f.sign(l.sign,0,H+1.85,d/2+1.62,12.4,2);f.flag(-w/2+wing+5,d/2+16)},
 gate(f,l){const o=(l.span||13)/2-6.5;f.arch(0,0,l.span||13,6.6,BR,l.sign);const free=(x,z,r)=>{const p=f.p(x,z),n=nearestRoad(p[0],p[1],6,20);return !n||n.d>n.e.w/2+r};for(const s of[-1,1])if(free(s*(o+9),0,2)&&free(s*(o+13),0,3)&&free(s*(o+18),0,4)&&free(s*(o+21),0,3)){f.box(s*(o+13),0,0,11,2.1,.35,CR,0,{solid:1});f.box(s*(o+20),0,0,1,2.9,1,BR)}if(free(9.5+o,-3.4,3))f.box(9.5+o,0,-3.4,2.6,2.8,2.6,CR,1,{solid:1})},
 arch(f,l){f.arch(0,0,l.span||13,7,[0x1f5fa8,0xb5523a,0x2f7d45][l.name.length%3],l.sign)},
 chowk(f,l){f.box(0,0,0,.5,5.6,.5,0x59616a);f.box(0,4.6,0,7.4,1.3,.18,0x12603a,0,{bottom:true});f.sign(l.sign,0,5.25,.1,7.2,1.15,{bg:'#12603a'});const q=signMesh(l.sign,7.2,1.15,{bg:'#12603a'}),g=f.p(0,-.18);q.position.set(g[0],5.25,g[1]);q.rotation.y=Math.atan2(-f.s,f.c)+Math.PI;f.sc.add(q)},
 tower(f,l){f.box(0,0,0,24,4.2,24,CR,8,{solid:1});f.box(0,4.2,0,25,.5,25,WH);f.cyl(0,4.5,0,3.6,2.3,58,20,0xeae4da);for(let i=0;i<8;i++){const a=i*.785;f.cyl(Math.cos(a)*3.4,4.5,Math.sin(a)*3.4,.34,.26,57,6,0xc9593c)}f.cyl(0,60,0,2.6,8.4,3.2,28,WH);f.cyl(0,63.2,0,8.4,8.4,3.6,28,WH,8);f.cyl(0,66.8,0,8.9,8.9,.7,28,0xc9593c);f.cyl(0,67.5,0,6,3.6,3,24,WH,8);f.dome(0,70.5,0,3.7,2.6,0xc9593c,20);f.cyl(0,73,0,.18,.05,11,6,0xd8dde2);f.sign(l.sign,0,3.1,12.1,13,1.7);const q=f.p(0,0);addSolid(q[0],q[1],0,5,5,73)},
 station(f,l){const{w,d}=l;f.box(0,0,0,w,7.4,d,0xf7dfa0,3,{solid:1});f.box(0,7.4,0,w+.8,.8,d+.8,BR);f.box(0,0,1.5,20,11.5,d+4,0xf7dfa0,3,{solid:1});f.box(0,11.5,1.5,21,.8,d+5,BR);f.box(0,12.3,1.5,6,5.5,6,CR,0);f.cyl(0,13.6,4.6,0,0,.1,4,WH);const m=f.p(0,4.62),t=signMesh('10:10',3.4,2.2,{bg:'#fff',fg:'#111'});t.position.set(m[0],15.3,m[1]);t.rotation.y=Math.atan2(-f.s,f.c);f.sc.add(t);f.dome(0,17.8,1.5,3.1,2.8,BR);f.sign('HISAR JUNCTION  ·  हिसार जंक्शन',0,9.6,d/2+3.6,19,2.3,{bg:'#ffd21f',fg:'#111'});f.box(0,4.2,d/2+6.5,34,.35,6,0xc9ced4,0,{bottom:true});for(let i=0;i<8;i++)f.cyl(-16+i*4.57,0,d/2+9,.16,.16,4.2,8,0x59616a);f.flag(w/2-6,d/2+8,18)},
 bus(f,l){f.box(0,0,-9,l.w,6.4,10,CR,3,{solid:1});f.box(0,6.4,-9,l.w+1,.6,11,0x1c5fb0);f.box(0,5.1,4,l.w,.5,17,0xd6dade,0,{bottom:true});for(let i=0;i<10;i++)f.cyl(-l.w/2+4+i*(l.w-8)/9,0,9,.28,.28,5.1,8,0x1c5fb0);f.box(0,5.6,12.3,l.w*.5,2.4,.5,0x1c5fb0);f.sign(l.sign,0,6.8,12.6,30,2.1,{bg:'#1c5fb0'})},
 mall(f,l){const H=l.f*4;f.box(0,0,0,l.w,H,l.d,WH,8,{solid:1});f.box(-l.w*.32,0,l.d/2,l.w*.22,H+3,3,0xc9302c);f.box(l.w*.2,H*.32,l.d/2+.2,l.w*.5,H*.5,.7,0xf3f0ea);f.box(0,H,0,l.w+1,1,l.d+1,0xf3f0ea);f.box(0,3.4,l.d/2+2,l.w*.6,.4,4,0xc9302c,0,{bottom:true});f.sign(l.sign,l.w*.2,H*.57,l.d/2+.62,l.w*.47,H*.24,{bg:'#fff',fg:'#c9302c',edge:0})},
 hospital(f,l){const H=l.f*3.2;f.box(0,0,0,l.w,H,l.d,WH,3,{solid:1});f.box(0,0,l.d/2+3,16,4.2,7,0xdfeaf0,8);f.box(0,H,0,14,4.4,4,WH);f.box(0,H+.8,2.1,.9,2.8,.2,0xd6242c);f.box(0,H+1.75,2.1,2.8,.9,.2,0xd6242c);f.sign(l.sign,0,5.4,l.d/2+6.6,15,1.7,{bg:'#fff',fg:'#c4161c'})},
 court(f,l){const H=l.f*3.2;f.box(0,0,0,l.w,H,l.d,0xf6e0bd,3,{solid:1});f.box(0,0,3,22,H+3.5,l.d,CR,3,{solid:1});f.box(0,H+3.5,3,23,.8,l.d+1,BR);f.cyl(0,H+4.3,3,6,6,2.4,20,CR);f.dome(0,H+6.7,3,6.2,5,WH,24);f.cyl(0,H+11.4,3,.1,.05,5,6,0xd0d4d8);f.sign(l.sign,0,H+1.6,l.d/2+3.1,20,2.2);f.flag(-20,l.d/2+12,20)},
 mahal(f,l){f.box(0,0,0,30,3.6,30,ST,43,{taper:.94,solid:1});for(let i=0;i<8;i++)f.box(0,i*.45,15+4-i*.55,7,.45,.6,SD,43);f.box(0,3.6,0,17,.5,17,SD,43);for(const x of[-7,-2.4,2.4,7])for(const z of[-7,-2.4,2.4,7])if(Math.abs(x)>3||Math.abs(z)>3){f.box(x,4.1,z,1.5,4.3,1.5,ST,43)}f.box(0,8.2,0,17,1.7,17,ST,43,{bottom:true});f.box(0,9.9,0,18,.4,18,SD,43);for(const x of[-4.6,0,4.6])for(const z of[-4.6,0,4.6])f.dome(x,10.3,z,2.1,1.5,ST,12);f.sign(l.sign,0,1.7,15.05,7,1,{bg:'#3b2a1c',fg:'#f3e2c0'});const q=f.p(0,0);addSolid(q[0],q[1],Math.atan2(f.s,f.c),17,17,9.9)},
 fort(f,l){const{w,d}=l;for(const[x,z,a,b]of[[0,-d/2,w,2.4],[-w/2,0,2.4,d],[w/2,0,2.4,d],[-w*.3,d/2,w*.38,2.4],[w*.3,d/2,w*.38,2.4]]){f.box(x,0,z,a,7,b,ST,43,{solid:1});const n=Math.floor(Math.max(a,b)/2.4);for(let i=0;i<n;i++){const o=(i+.5)*2.4-n*1.2;f.box(x+(a>b?o:0),7,z+(a>b?0:o),a>b?1.3:a,1,a>b?b:1.3,SD,43)}}
  for(const x of[-w/2,w/2])for(const z of[-d/2,d/2]){f.cyl(x,0,z,3.4,2.7,9,14,ST,43);f.dome(x,9,z,2.6,1.8,SD,14)}f.box(0,5.4,d/2,w*.26,2.8,2.6,SD,43,{bottom:true});f.sign(l.sign,0,6.8,d/2+1.35,12,1.5,{bg:'#3b2a1c',fg:'#f3e2c0'});
  f.box(-9,0,-9,24,6,11,0xc7ad88,0,{solid:1});for(const x of[-16,-9,-2]){f.dome(x,6,-9,3.3,3,ST);f.box(x,.2,-3.4,3,4,.3,0x4a3a2a)}f.box(12,0,2,4,1.2,4,SD,43,{solid:1});f.cyl(12,1.2,2,.62,.5,10.5,14,0xe0c9a4);f.cyl(12,11.7,2,.75,.55,.7,14,SD,43);f.cyl(12,12.4,2,.07,.04,2,6,0x3b2a1c)},
 stadium(f,l){for(let i=0;i<26;i++){const a=i/26*6.283;if(Math.abs(Math.sin(a)-1)<.06)continue;const x=Math.cos(a)*66,z=Math.sin(a)*48,q=f.p(x,z),L=Math.hypot(x/66/66,z/48/48),nx=x/66/66/L,nz=z/48/48/L;for(let r=0;r<4;r++){const p=f.p(x+nx*r*1.6,z+nz*r*1.6),wx=nx*f.c-nz*f.s,wz=nx*f.s+nz*f.c;f.b.box(p[0],0,p[1],13.6+r*.4,1+r*.9,1.6,-wz,wx,[0xe8d9c0,0x3f77b4,0xe8d9c0,0xd05a3a][r])}addSolid(q[0]+(nx*f.c-nz*f.s)*2.4,q[1]+(nx*f.s+nz*f.c)*2.4,Math.atan2(nx*f.c-nz*f.s,-(nx*f.s+nz*f.c)),13.6,6.4,3.6)}
  for(const x of[-60,60])for(const z of[-50,50]){f.cyl(x,0,z,.5,.3,26,8,0x9aa3ab);f.box(x,25,z,6,3,.6,0xf6f3e6,16,{bottom:true})}f.arch(0,60,11,6.4,0x1f5fa8,l.sign)},
 airport(f,l){f.box(0,0,0,l.w,8,l.d,WH,8,{solid:1});f.box(0,8,2,l.w+8,1,l.d+12,0xf3f0ea,0,{bottom:true});f.box(0,9,0,l.w*.4,2.4,l.d*.6,0xe2541b);for(let i=0;i<9;i++)f.cyl(-l.w/2+i*l.w/8,0,l.d/2+6.5,.4,.4,8,10,0xe9e6df);f.sign(l.sign,0,10.2,l.d*.3+.1,42,2,{bg:'#e2541b',edge:0});f.cyl(l.w/2+16,0,-4,3,2.4,22,16,0xf3f0ea);f.cyl(l.w/2+16,22,-4,2.6,5,2,16,WH);f.cyl(l.w/2+16,24,-4,5,5.2,3,16,WH,8);f.cyl(l.w/2+16,27,-4,5.6,5.4,.7,16,0xe2541b);const q=f.p(l.w/2+16,-4);addSolid(q[0],q[1],0,6,6,27)},
 steel(f,l){for(const[x,h]of[[-42,16],[0,20],[42,15]]){f.box(x,0,0,40,h,60,0xb9cfe0,4,{solid:1});f.box(x,h,0,12,3,58,0xdfe6ea,4)}for(let i=0;i<4;i++){const x=-54+i*34;f.cyl(x,0,-42,2.6,1.7,54,16,0xe9e2d6);f.cyl(x,44,-42,1.98,1.85,4,16,0xc4302a);f.cyl(x,34,-42,2.16,2.02,4,16,0xc4302a);const q=f.p(x,-42);addSolid(q[0],q[1],0,4,4,54);l.smoke=[...(l.smoke||[]),[q[0],55,q[1]]]}f.sign(l.sign,0,11,30.2,34,4.4,{bg:'#0b4da2',edge:0})},
 temple(f,l){const w=l.w;f.box(0,0,0,w+4,1.2,w+6,0xf0e2cc,0,{solid:1});f.box(0,1.2,-1,w,6,w,0xffe9cf,0,{solid:1});for(const[x,z,r,h]of[[0,-2,w*.33,16],[-w*.36,3,w*.14,7],[w*.36,3,w*.14,7]]){let y=7.2,a=r;for(let i=0;i<7;i++){f.cyl(x,y,z,a,a*.86,h/8,10,i%2?0xf08a3c:0xffd9b0);y+=h/8;a*=.86}f.dome(x,y,z,a*1.15,a,GO,10);f.cyl(x,y+a,z,.12,.03,1.8,6,GO);f.box(x+.7,y+a+.7,z,1.4,.8,.05,0xff6a13)}for(const x of[-1,1])f.cyl(x*w*.36,1.2,w/2+1.4,.35,.3,5,10,0xffd9b0);f.box(0,6,w/2+.6,w,.8,3,0xf08a3c,0,{bottom:true});f.sign(l.sign,0,7.4,w/2+2,w*.8,1.1,{bg:'#b3261e',fg:'#ffe14d'})},
 gurudwara(f,l){f.box(0,0,0,l.w,8,l.w,WH,3,{solid:1});f.box(0,8,0,l.w+1,.6,l.w+1,GO);f.cyl(0,8.6,0,4.6,4.6,2.4,18,WH);f.dome(0,11,0,5,5,GO,20);f.cyl(0,15.8,0,.14,.04,2.4,6,GO);for(const x of[-1,1])for(const z of[-1,1]){f.cyl(x*7.6,8.6,z*7.6,1,1,1.6,10,WH);f.dome(x*7.6,10.2,z*7.6,1.2,1.3,GO,12)}f.cyl(l.w/2+4,0,6,.16,.12,19,8,0xff8a1c);f.box(l.w/2+5.4,17,6,2.6,1.7,.05,0xff8a1c);f.sign(l.sign,0,6.8,l.w/2+.1,11,1.2,{bg:'#123a6b'})}};
// real outline, real height: only the front, colours and name are ours
const used=new Set();
export function realize(f0,l,o={}){const L=buildingsNear(l.x,l.z,o.R||90).filter(q=>!used.has(q.i)&&areaOf(q.i)>o.min);let best=null,bs=-1e9;for(const q of L){const v=Math.sqrt(areaOf(q.i))*(o.near?.4:1)-q.d*(o.near?2:.6);if(v>bs){bs=v;best=q.i}}if(best===null)return null;const i=best;used.add(i);
  const p=ring(i),r=nearestRoad(D.bx[i],D.bz[i],6,160);let w=null,wv=-1e9;for(let k=0;k<p.length;k+=2){const m=(k+2)%p.length,ax=p[k],az=p[k+1],bx=p[m],bz=p[m+1],W=Math.hypot(bx-ax,bz-az);if(W<4)continue;const nx=(bz-az)/W,nz=-(bx-ax)/W,mx=(ax+bx)/2,mz=(az+bz)/2;let dx=o.face?o.face[0]:r?r.x-mx:0,dz=o.face?o.face[1]:r?r.z-mz:1;const d=Math.hypot(dx,dz)||1,v=(nx*dx+nz*dz)/d*22+Math.min(W,34)-(pushOut(mx+nx*3,mz+nz*3,.8).hit?14:0);if(v>wv){wv=v;w={mx,mz,nx,nz,W}}}
  (D.over||=new Map()).set(i,{l:o.l??3,tint:o.tint??0xeedfc3,shop:0,band:o.band??0xa8715c,par:1.1,bare:o.bare,...o.st});
  l.x=D.bx[i];l.z=D.bz[i];l.w=Math.max(D.bw[i],D.bd[i])*.8;l.H=D.bt[i];l.i=i;l.face=w;const f=f0(w.mx,w.mz,w.nx,w.nz);l.f3=f;return f}
const portico=(f,l,o={})=>{const W=Math.min(l.face.W*.7,o.w||13),h=Math.min(l.H-.4,o.h||4),d=o.d||4.4;f.box(0,0,d/2,W+1,.22,d+.8,0xc9bfae,44);for(const s of[-1,1])for(const e of W>9?[.5,.18]:[.5])f.box(s*W*e*.94,.2,d-.4,.55,h,.55,o.col??0xa8715c,41,{solid:1});f.box(0,h+.1,d/2,W+.8,.55,d+.6,o.top??0xf3ead8,41,{bottom:true})};
const plate=(f,l,o={})=>{const t=l.sign,H=l.H,n=t.length,w=Math.min(l.face.W*.86,Math.max(6,n*.62)),h=Math.min(1.9,w/n*2.1);f.sign(t,0,(o.y??H)-h/2-.15+(o.up||0),.22,w,h,{bg:'#f7f1e2',fg:'#7a1c14',edge:0,...o.s})};
const FR={
 real(f,l){portico(f,l);plate(f,l);f.flag(Math.min(l.face.W/2,16),9,12)},
 hosp(f,l){portico(f,l,{w:16,d:7,h:4.2,col:0xffffff});plate(f,l,{s:{bg:'#ffffff',fg:'#c4161c'}});f.box(0,l.H,-1.2,3,3,.5,WH,41);f.box(0,l.H+.35,-.9,.6,2.2,.15,0xd6242c,0);f.box(0,l.H+1.15,-.9,2.2,.6,.15,0xd6242c,0)},
 glass(f,l){const W=l.face.W;f.box(-W*.3,0,.4,Math.min(9,W*.24),l.H+2.6,1.6,0xa8322a,41);portico(f,l,{w:12,d:3.6,col:0xd5d8da,top:0xa8322a});plate(f,l,{y:l.H*.78,s:{bg:'#ffffff',fg:'#b3261e'}})},
 admin(f,l){portico(f,l,{w:14,d:7,h:4.4});plate(f,l);f.flag(-9,16,16)}};
FR.stn=(f,l)=>{portico(f,l,{w:20,d:7,h:4.4,col:0xf0d79a,top:0xc05a45});f.box(0,l.H,-3,22,2.6,5,0xf7dfa0,41);f.box(0,l.H+2.6,-3,6,4.6,5,0xf3ead8,41);f.dome(0,l.H+7.2,-3,2.9,2.4,0xb5604e);const m=f.p(0,-.42),t=signMesh('10:10',3,2,{bg:'#fff',fg:'#111'});t.position.set(m[0],l.H+4.9,m[1]);t.rotation.y=Math.atan2(-f.s,f.c);f.sc.add(t);f.sign('HISAR JUNCTION  ·  हिसार जंक्शन',0,l.H+1.3,-.4,19,1.9,{bg:'#ffd21f',fg:'#111'});f.flag(18,10,18)};
const OPT={stn:{min:300,R:140,tint:0xf3dca4,band:0xb5604e},real:{min:170,R:110},hosp:{min:300,R:120,tint:0xf1eee6,band:0xa9bccb},glass:{min:350,R:110,l:8,tint:0xffffff},admin:{min:300,near:1,R:60}};

// ---- GJU campus: names follow published campus data; plots, outlines and heights are measured ----
const GJ=[
 ['ADMINISTRATIVE BLOCK',1015.8,-2275.5],['TEACHING BLOCK',1269.4,-2549],['DEPARTMENT OF PHARMACEUTICAL SCIENCES',1325.4,-2546.6],['TEACHING BLOCK',1380.3,-2540.3],['TEACHING BLOCK',1206.8,-2446.3],['TEACHING BLOCK',1260.7,-2438],['DEPARTMENT OF PRINTING TECHNOLOGY',1306.7,-2431.7],
 ['TEACHING BLOCK',1489.2,-2522.6],[0,1317.9,-2306.6],[0,1352.9,-2308.4],[0,1365,-2170.2],['TEACHING BLOCK',1496.3,-2217.4],[0,1608.7,-2290.7],[0,1607.9,-2161.7],
 ['BOYS HOSTEL - 1',1626.4,-2559.8,1],[0,1634,-2492.7,1],[0,1625.8,-2457.7,1],['BOYS HOSTEL - 2',1637.6,-2432.6,1],[0,1629.4,-2406.7,1],['GIRLS HOSTEL - 1',993.7,-2580.7,1],['GIRLS HOSTEL',953.9,-2449.9,1],[0,908.7,-2583.3,1],['SHOPPING COMPLEX',953.1,-2319.9,2],['PUNJAB NATIONAL BANK',875.2,-2340.4,2],['DEPARTMENT OF METEOROLOGY',1668.7,-2605.5]];
const CAMP=[];
function campus(sc,F0,pv){const lb=new Buf(),solid=[];
  for(const e of D.edges){const m=along(e,e.len/2,{});if(e.camp===2){e.lit=e.w>4.4;CAMP.push(e)}}
  let q=0;for(const[t,x,z,k]of GJ){const l={x,z,sign:t||''},f=realize((a,b,c,d)=>F0(lb,a,b,c,d),l,{near:1,R:26,min:90,tint:k===1?[0xe9d3ae,0xeadfc9][q&1]:k===2?0xefe6d2:[0xf0e3c8,0xefe0c2,0xf3ead6][q%3],band:k===1?0xa8694e:0x9e6450});q++;if(!f)continue;if(!k||t)portico(f,l,{w:k===1?7:10,d:k===1?3:4.2});if(t)plate(f,l)}
  // sports: athletics oval with lanes, tennis courts, two sheds
  const ov=(cx,cz,ang,L,R,w,col,ly)=>{const s=pv.v,n=72,c=Math.cos(ang),t=Math.sin(ang);for(let i=0;i<=n;i++){const a=i/n*6.2832,ex=Math.cos(a),ez=Math.sin(a),ox=Math.sign(ex)*(Math.abs(ex)>1e-6?L:0);for(const r of[R,R+w]){const u=ox*Math.min(1,Math.abs(ex)*3)+ex*r,v=ez*r;pv.vert(cx+u*c-v*t,0,cz+u*t+v*c,0,1,0,0,0,col,ly)}}for(let i=0;i<n;i++){const a=s+i*2;pv.i.push(a,a+1,a+2,a+1,a+3,a+2,a,a+2,a+1,a+1,a+2,a+3)}};
  ov(1562,-1861,1.571,38,36,9.8,0xa06a4a,35);for(let i=0;i<9;i++)ov(1562,-1861,1.571,38,36+i*1.22,.07,0xe9e4d8,41);
  const pad=(x,z,w,d,col,ly=41)=>{const s=pv.v;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])pv.vert(x+a*w/2,0,z+b*d/2,0,1,0,0,0,col,ly);pv.i.push(s,s+2,s+1,s,s+3,s+2)};
  pad(1513,-2041,38,42,0x8f3f35);for(const o of[-9.5,9.5]){pad(1513+o,-2041,11,24,0x3f6f9a);for(const[a,b,w,d]of[[0,-12,11,.1],[0,12,11,.1],[-5.5,0,.1,24],[5.5,0,.1,24],[-4.1,0,.08,24],[4.1,0,.08,24],[0,-6.4,8.2,.08],[0,6.4,8.2,.08],[0,0,.08,12.8]])pad(1513+o+a,-2041+b,w,d,0xf2f2ee);lb.box(1513+o,0,-2041,12.6,1,.05,1,0,0x20282c,0);for(const a of[-6.3,6.3])lb.cyl(1513+o+a,0,-2041,.06,.06,1.1,6,0xd8dadc)}
  for(const[a,b]of[[-19,-21],[19,-21],[-19,21],[19,21]]){lb.cyl(1513+a,0,-2041+b,.14,.09,12,7,0xaeb4b8);lb.box(1513+a,11.8,-2041+b,1.6,.7,.3,1,0,0xfff3d0,16,{bottom:true})}
  for(let i=0;i<20;i++)for(const s of[-1,1]){lb.cyl(1513+s*19,0,-2062+i*2.2,.04,.04,3,5,0x7d868c,0,false)}
  for(const[x,z,w,d]of[[1513.5,-2084,34,26],[1541,-2036,20,34]]){lb.box(x,0,z,w,7,d,1,0,0xcfd8dc,4,{tile:6.4,roof:0xe8ecee,roofL:45});addSolid(x,z,0,w,d,7)}
  // roundabouts: kerb, lawn, hedge, and the statue plinth in front of the auditorium
  for(const[x,z,r,h]of[[1144.3,-2372.7,9.5,2.6],[1175.5,-2233.4,14,0]]){const n=nearestRoad(x,z,6,30);const R=Math.max(3,(n?n.d-n.e.w/2:r)-.6);lb.cyl(x,0,z,R,R,.28,28,0xe6dfcf,41);lb.cyl(x,.28,z,R-.4,R-.4,.03,28,0x5f7a34,37);lb.cyl(x,.3,z,R*.62,R*.6,.55,24,0x3f5f2a,37);if(h){lb.cyl(x,.3,z,1.6,1.4,1.4,8,0x9e6450,43);lb.cyl(x,1.7,z,.9,.7,h,8,0xefe0c2,41);lb.dome(x,1.7+h,z,1,1.1,16,7,0xd9a441)}else{lb.cyl(x,.3,z,3.2,3.2,.7,24,0xd8cdb8,44);lb.cyl(x,1,z,2.9,2.9,.02,24,0x35525c,0);lb.cyl(x,.5,z,.5,.25,2,10,0xd8cdb8,41);lb.cyl(x,2.4,z,.3,1.3,.35,14,0xd8cdb8,41)}addSolid(x,z,0,R*1.35,R*1.35,.5)}
  const m=new THREE.Mesh(lb.geometry(),M.city);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;sc.add(m)}
Object.assign(K,{
 // round, three storeys, big entrance arch, domed skylight
 library(f,l){const r=19.4,H=13;const q=buildingsNear(l.x,l.z,12)[0];if(q){D.bf[q.i]=0;D.bt[q.i]=0;l.x=D.bx[q.i];l.z=D.bz[q.i]}
  const o=f.p(0,0);f.cyl(0,0,0,r,r,.7,48,0xb9ab95,43);f.b.cyl(o[0],.7,o[1],r-.5,r-.5,H-.7,48,0xefe0c2,3,true,1.6*4);for(const y of[4.4,8.6,H-.2])f.cyl(0,y,0,r+.15,r+.15,.5,48,0x9e6450,41);f.cyl(0,H+.3,0,r-.3,r-.3,.9,48,0xf3ead8,41);for(let i=0;i<24;i++){const a=i/24*6.283;if(Math.abs(Math.sin(a)-1)<.12)continue;f.box(Math.cos(a)*(r-.1),0,Math.sin(a)*(r-.1),.7,H,.7,0xf3ead8,41)}
  f.cyl(0,H,0,8.2,8.2,2.2,32,0xefe0c2,41);f.dome(0,H+2.2,0,8,4.6,0xbfd3da,32);for(let i=0;i<12;i++){const a=i/12*6.283;for(let k=0;k<5;k++){const t=k/5*1.4,t2=(k+1)/5*1.4;const p=(t)=>f.p(Math.cos(a)*8.06*Math.cos(t),Math.sin(a)*8.06*Math.cos(t)),A=p(t),B=p(t2),y=H+2.2+4.65*Math.sin(t),y2=H+2.2+4.65*Math.sin(t2),wx=-Math.sin(a)*.1,wz=Math.cos(a)*.1;f.b.quad([A[0]-wx,y,A[1]-wz],[A[0]+wx,y,A[1]+wz],[B[0]+wx,y2,B[1]+wz],[B[0]-wx,y2,B[1]-wz],[o[0],0,o[1]],0xf3ead8,41)}}
  for(const s of[-1,1])f.box(s*5.6,0,r+2,2,10.4,5,0xdcc8ba,42,{solid:1});const n=14;for(let i=0;i<n;i++){const a=Math.PI*i/n,b=Math.PI*(i+1)/n,w=4.6,y0=5.2;for(const z of[4.4])f.b.quad([...f3(f,Math.cos(a)*w,y0+Math.sin(a)*w,r+z)],[...f3(f,Math.cos(b)*w,y0+Math.sin(b)*w,r+z)],[...f3(f,Math.cos(b)*w,10.4,r+z)],[...f3(f,Math.cos(a)*w,10.4,r+z)],f3(f,0,5,0),0xefe0c2,41);f.b.quad([...f3(f,Math.cos(a)*w,y0+Math.sin(a)*w,r+4.4)],[...f3(f,Math.cos(b)*w,y0+Math.sin(b)*w,r+4.4)],[...f3(f,Math.cos(b)*w,y0+Math.sin(b)*w,r-.3)],[...f3(f,Math.cos(a)*w,y0+Math.sin(a)*w,r-.3)],f3(f,0,40,r+2),0xd9c6a4,41)}
  f.box(0,10.4,r+2,13.4,1.7,5.2,0x9e6450,41,{bottom:true});f.box(0,0,r-.2,9,5.4,.5,WH,8);f.sign(l.sign,0,11.25,r+4.65,12.6,1.05,{bg:'#f7f1e2',fg:'#7a1c14',edge:0});for(let i=0;i<4;i++)f.box(0,0,r+7.6-i*.45,13,.16*(i+1),.45,0xcfc5b4,44);
  for(let k=0;k<3;k++)addSolid(o[0],o[1],k*Math.PI/6,r*1.5,r*1.5,H);l.w=40},
 audi(f,l){}});
const f3=(f,x,y,z)=>{const q=f.p(x,z);return[q[0],y,q[1]]};
function auditorium(f,l){const W=l.face.W;portico(f,l,{w:Math.min(W*.8,26),d:8,h:5.2});f.box(0,0,.3,Math.min(W*.6,20),l.H-3,.5,WH,8);for(let i=0;i<8;i++)f.box((i-3.5)*Math.min(W,34)/8,0,.7,.7,l.H-1.5,1.3,0x9e6450,41);f.box(0,l.H-1.5,.8,Math.min(W,36),2.6,2,0xf3ead8,41,{bottom:true});f.sign(l.sign,0,l.H-.2,1.85,Math.min(W*.8,24),1.7,{bg:'#f3ead8',fg:'#7a1c14',edge:0});f.box(0,l.H,-52,42,4.4,46,0xe9e6df,41,{roof:0xf2f2f0,roofL:45});for(const s of[-1,1])f.flag(s*17,13,13)}

export function initLandmarks(sc){const pv=new Buf();D.noTree=[];const F0=(b,x,z,nx,nz)=>new F(b,x,z,nx,nz,sc);
  for(const l of LM){const b=new Buf();let r,fx=0,fz=1,f;l.x0=l.x;l.z0=l.z;
    if(FR[l.kind]||l.kind==='audi'){f=realize((x,z,nx,nz)=>F0(b,x,z,nx,nz),l,l.kind==='audi'?{min:2000,near:1,R:60,face:[0,-1],tint:0xeedcb8}:OPT[l.kind]);if(!f){l.kind='chowk'}else{l.kind==='audi'?auditorium(f,l):FR[l.kind](f,l)}}
    if(!f){const flat=l.kind==='arch'||l.kind==='chowk';r=nearestRoad(l.x,l.z,flat?4:5,400)||nearestRoad(l.x,l.z,6,600);
     if(l.kind==='gate'||l.kind==='arch'){let bd=l.kind==='gate'?130:230,g=null;for(const e of edgesNear(l.x,l.z,bd)){if(e.ow&&l.kind==='arch'||e.c<(l.kind==='gate'?3:0)||e.c>(l.kind==='gate'?6:5)||e.len<12||e.y)continue;for(let s=Math.min(6,e.len/2);s<=e.len-5;s+=8){const m=along(e,s,{});let d=Math.hypot(m.x-l.x,m.z-l.z)+e.c*3;const n=nearestRoad(m.x+m.dz*(e.w/2+3),m.z-m.dx*(e.w/2+3),6,3.4),n2=nearestRoad(m.x-m.dz*(e.w/2+3),m.z+m.dx*(e.w/2+3),6,3.4);if(n&&n.e!==e||n2&&n2.e!==e)d+=60;if(d<bd){bd=d;g={e,...m}}}}
       if(g){r=g;fx=g.dx;fz=g.dz;l.x=g.x;l.z=g.z;l.span=Math.max(8,g.e.w+2.6)}else l.kind='chowk'}
     if(l.kind==='chowk'){fx=r.dx;fz=r.dz;l.x=r.x+r.dz*(r.e.w/2+2.2);l.z=r.z-r.dx*(r.e.w/2+2.2);f=null}
     else if(l.kind==='stadium')clearArea(l.x,l.z,60);
     else if(l.kind!=='gate'&&l.kind!=='arch'&&l.kind!=='library'){const side=Math.sign((r.x-l.x)*-r.dz+(r.z-l.z)*r.dx)||1;fx=-r.dz*side;fz=r.dx*side;
       // shift off the street if the footprint would touch one, by the smallest amount
       const X=l.x,Z=l.z;let best=1e9,B=[X,Z];for(let R=0;R<=60&&best>R;R+=6)for(let k=0;k<(R?10:1);k++){const x=X+Math.cos(k*.628)*R,z=Z+Math.sin(k*.628)*R;let bad=0;const ni=Math.max(3,Math.ceil(l.w/8));for(let i=-ni;i<=ni;i++)for(let j=-3;j<=4;j++){const u=i/ni*l.w/2,v=j/3*l.d/2,n=nearestRoad(x+u*fz+v*fx,z-u*fx+v*fz,6,12);if(n&&n.d<n.e.w/2+1)bad++}const c=bad*30+R;if(c<best){best=c;B=[x,z]}}[l.x,l.z]=B;clearArea(l.x,l.z,Math.hypot(l.w,l.d)/2*.8)}
     if(l.kind==='library'){fx=0;fz=1}f=F0(b,l.x,l.z,fx,fz);l.f3=f;K[l.kind](f,l)}
    D.noTree.push([l.x,l.z,l.kind==='stadium'?60:l.kind==='gate'||l.kind==='arch'||l.kind==='chowk'?6:0]);if(l.w&&K[l.kind]&&l.kind!=='stadium')D.noTree.push([l.x,l.z,l.w*.6]);
    const o=l.f3?.p(0,10)||[l.x,l.z],s=nearestRoad(o[0],o[1],6,200)||nearestRoad(l.x,l.z,6,600);l.sx=s.x;l.sz=s.z;l.sh=Math.atan2(s.dx,s.dz);
    if(b.v){const m=new THREE.Mesh(b.geometry(),M.city);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;sc.add(m)}}
  campus(sc,F0,pv);
  const pm=new THREE.Mesh(pv.geometry(),M.g);pm.renderOrder=-7.6;pm.receiveShadow=true;pm.userData.ground=1;sc.add(pm)}
// name boards for real places near the player
let boards=[],list;
const NO=/hansi|kuleri|ladwa|behbalpur|dhiranwas|dhamana|bhawanijew|business marketer|starting|dress$|type college|yoga|adampur/i;
export function initBoards(){list=[];for(const[n,x,z]of[...D.places,...D.named.filter(n=>!/hau|luvas|lodge|villa|chakki|kiryana|stable|flats/i.test(n[0]))]){if(NO.test(n)||list.some(o=>Math.hypot(o.x-x,o.z-z)<9)||LM.some(l=>Math.hypot(l.x-x,l.z-z)<45||l.name===n))continue;list.push({n:n.replace(/\s*,?\s*hiss?ar\.?$/i,'').replace(/\(.*$/,'').trim(),x,z})}return list}
export function updateBoards(sc,x,z){for(const p of list){const d=Math.hypot(p.x-x,p.z-z);if(!p.m&&d<230){const r=nearestRoad(p.x,p.z,6,60);if(!r){p.m=null;continue}let nx=p.x-r.x,nz=p.z-r.z,m=Math.hypot(nx,nz);if(m<.5){nx=r.dz;nz=-r.dx;m=1}nx/=m;nz/=m;const o=r.e.w/2+1.1,g=new THREE.Group(),c=['#7a1f1f','#123a6b','#14532d','#5b2a86','#8a4b08'][p.n.length%5],w=Math.min(5.4,1.6+p.n.length*.15);for(const k of[0,Math.PI]){const s=signMesh(p.n,w,.95,{bg:c});s.position.set(0,3.5,k?-.05:.05);s.rotation.y=k;g.add(s)}const q=new THREE.Mesh(new THREE.BoxGeometry(.09,3.9,.09),new THREE.MeshLambertMaterial({color:0x6b7278}));q.position.y=1.95;g.add(q);g.position.set(r.x+nx*o,0,r.z+nz*o);g.rotation.y=Math.atan2(r.dx,r.dz)+.35;sc.add(g);p.m=g}
    else if(p.m&&d>300){sc.remove(p.m);p.m.traverse(q=>{q.material?.map?.dispose();q.material?.dispose()});p.m=null}}}
