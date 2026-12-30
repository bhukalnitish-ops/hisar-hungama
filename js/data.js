// Loads the Hisar map (Overture Maps / OpenStreetMap) and answers spatial questions about it.
export const ROAD_W=[9,9,8,7.5,6.5,5,4.5,3.2];
export const rnd=(n)=>{let t=(n*1831565813+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
// longitude/latitude to game metres: +x east, +z south
export const geo=(lon,lat)=>[(lon-75.7225)*111320*Math.cos(29.15*Math.PI/180),-(lat-29.15)*110850];
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
export const D={};
const C=32,EC=64;
let X0,Z0,NX,NZ,ENX,ENZ,grid,egrid;
const EXTRA=24000;

export function decode(j){const blk=new Set(j.blk||[]);
  [X0,Z0]=j.box; D.box=j.box; D.names=['',...j.names]; Object.assign(D,{land:j.land,rails:j.rails,places:j.places,named:j.named,towers:j.towers});
  const u8=k=>new Uint8Array(bytes(j[k])),ew=u8('ew'),ey=u8('ey');let yk=0;D.raised=[];const n=new Int16Array(bytes(j.nodes)); D.nn=n.length/2; D.nx=new Float32Array(D.nn);D.nz=new Float32Array(D.nn);
  for(let i=0;i<D.nn;i++){D.nx[i]=n[i*2]/j.q;D.nz[i]=n[i*2+1]/j.q}
  const e=new Int32Array(bytes(j.edges)),p=new Int16Array(bytes(j.pts)); let k=0;
  D.edges=[];D.adj=Array.from({length:D.nn},()=>[]);
  for(let i=0;i<e.length;i+=5){
    const a=e[i],b=e[i+1],f=e[i+2],m=e[i+4],q=new Float32Array((m+2)*2),L=new Float32Array(m+2);
    q[0]=D.nx[a];q[1]=D.nz[a];for(let t=0;t<m;t++,k++){q[t*2+2]=p[k*2]/j.q;q[t*2+3]=p[k*2+1]/j.q}
    q[m*2+2]=D.nx[b];q[m*2+3]=D.nz[b];
    for(let t=1;t<m+2;t++)L[t]=L[t-1]+Math.hypot(q[t*2]-q[t*2-2],q[t*2+1]-q[t*2-1]);
    const id=D.edges.length,c=f&7,E={id,a,b,c,ow:f>>3&3,name:e[i+3],p:q,L,len:L[m+1],w:ew[id]/20,y:null,blk:blk.has(id)};if(f>>5&1){E.y=new Float32Array(m+2);for(let t=0;t<m+2;t++)E.y[t]=ey[yk++]/30;D.raised.push(E)}D.edges.push(E);
    if(c<7){D.adj[a].push(id);if(a!==b)D.adj[b].push(id)}
  }
  const b=new Int16Array(bytes(j.bld)),bq=u8('bht'),py=new Int16Array(bytes(j.py)),pn=u8('pyn'); D.nb=b.length/6; const np=pn.length/4,N=D.nb+np+EXTRA;
  D.cap=N; for(const a of['bx','bz','bw','bd','bc','bs','bt'])D[a]=new Float32Array(N); D.bf=new Uint8Array(N);D.bh=new Uint8Array(N);D.poly=new Map();
  for(let i=0;i<D.nb;i++){const o=i*6,a=(b[o+2]+32768)/65535*Math.PI;D.bx[i]=b[o]/j.q;D.bz[i]=b[o+1]/j.q;D.bc[i]=Math.cos(a);D.bs[i]=Math.sin(a);
    D.bw[i]=(b[o+3]+32768)/50;D.bd[i]=(b[o+4]+32768)/50;D.bf[i]=b[o+5]>>8;D.bh[i]=b[o+5]&255;D.bt[i]=bq[i]/4}
  for(let t=0,o=0;t<np;t++){const m=pn[t*4],pts=new Array(m*2);for(let v=0;v<m*2;v++)pts[v]=py[o++]/j.q;addPoly(pts,pn[t*4+1],pn[t*4+2],pn[t*4+3]/4)}
  D.real=D.nb;D.tr=u8('tr');D.tc=j.tc;D.tn=new Uint32Array(new Uint16Array(bytes(j.trn)).length+1);new Uint16Array(bytes(j.trn)).forEach((v,i)=>D.tn[i+1]=D.tn[i]+v);
  NX=Math.ceil((j.box[2]-X0)/C)+1;NZ=Math.ceil((j.box[3]-Z0)/C)+1;grid=new Array(NX*NZ);
  ENX=Math.ceil((j.box[2]-X0)/EC)+1;ENZ=Math.ceil((j.box[3]-Z0)/EC)+1;egrid=new Array(ENX*ENZ);
  for(const e of D.edges){const s=new Set();for(let t=0;t<e.len+20;t+=20){const q=along(e,Math.min(t,e.len));for(const dx of[-8,8])for(const dz of[-8,8]){const c=((q.x+dx-X0)/EC|0)+((q.z+dz-Z0)/EC|0)*ENX;if(c>=0&&c<egrid.length)s.add(c)}}for(const c of s)(egrid[c]||=[]).push(e)}
}
function addPoly(pts,f,h,top){const i=D.nb++;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let t=0;t<pts.length;t+=2){x0=Math.min(x0,pts[t]);x1=Math.max(x1,pts[t]);z0=Math.min(z0,pts[t+1]);z1=Math.max(z1,pts[t+1])}
  D.bx[i]=(x0+x1)/2;D.bz[i]=(z0+z1)/2;D.bw[i]=x1-x0;D.bd[i]=z1-z0;D.bc[i]=1;D.bf[i]=f;D.bh[i]=h;D.bt[i]=top;D.poly.set(i,pts);return i}
// outline of building i as [x,z,x,z,...], always the same way round
export function ring(i){const p=D.poly.get(i);if(p)return p;const c=D.bc[i],s=D.bs[i],w=D.bw[i]/2,d=D.bd[i]/2,x=D.bx[i],z=D.bz[i],o=[];for(const[a,b]of[[-w,-d],[w,-d],[w,d],[-w,d]])o.push(x+a*c-b*s,z+a*s+b*c);return o}
export const areaOf=i=>{const p=ring(i);let a=0;for(let k=0,j=p.length-2;k<p.length;j=k,k+=2)a+=p[j]*p[k+1]-p[k]*p[j+1];return a/2};
export function buildingsNear(x,z,r){return around(x,z,r).filter(i=>D.bf[i]).map(i=>{const p=ring(i);let d=1e9;if(inPoly(p,x,z))d=0;else for(let k=0,j=p.length-2;k<p.length;j=k,k+=2){const ex=p[k]-p[j],ez=p[k+1]-p[j+1],t=clamp(((x-p[j])*ex+(z-p[j+1])*ez)/(ex*ex+ez*ez||1),0,1);d=Math.min(d,Math.hypot(x-p[j]-ex*t,z-p[j+1]-ez*t))}return{i,d}}).filter(o=>o.d<=r).sort((a,b)=>a.d-b.d)}
export function indexBuildings(){for(let i=0;i<D.nb;i++)if(D.bf[i])insert(i)}
function insert(i){const r=Math.abs(D.bw[i]*D.bc[i])/2+Math.abs(D.bd[i]*D.bs[i])/2,s=Math.abs(D.bw[i]*D.bs[i])/2+Math.abs(D.bd[i]*D.bc[i])/2;
  const x0=Math.max(0,(D.bx[i]-r-X0)/C|0),x1=Math.min(NX-1,(D.bx[i]+r-X0)/C|0),z0=Math.max(0,(D.bz[i]-s-Z0)/C|0),z1=Math.min(NZ-1,(D.bz[i]+s-Z0)/C|0);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)(grid[x+z*NX]||=[]).push(i)}
// solid block with no generated building on it (landmarks draw themselves)
export function addSolid(x,z,ang,w,d,top){const i=D.nb++;if(i>=D.cap)return;D.bx[i]=x;D.bz[i]=z;D.bc[i]=Math.cos(ang);D.bs[i]=Math.sin(ang);D.bw[i]=w;D.bd[i]=d;D.bt[i]=top;D.bf[i]=0;insert(i)}
export function clearArea(x,z,r){for(let i=0;i<D.nb;i++)if(D.bf[i]&&Math.hypot(D.bx[i]-x,D.bz[i]-z)<r+Math.min(D.bw[i],D.bd[i])*.45){D.bf[i]=0;D.bt[i]=0}}
const cell=(x,z)=>{const a=(x-X0)/C|0,b=(z-Z0)/C|0;return a<0||b<0||a>=NX||b>=NZ?null:grid[a+b*NX]};
const inPoly=(p,x,z)=>{let r=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])r=!r;return r};
export {inPoly};
const near=[],mark=new Map();
function around(x,z,r){near.length=0;const a0=Math.floor((x-r-X0)/C),a1=Math.floor((x+r-X0)/C),b0=Math.floor((z-r-Z0)/C),b1=Math.floor((z+r-Z0)/C);
  for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){if(a<0||b<0||a>=NX||b>=NZ)continue;const g=grid[a+b*NX];if(g)for(const i of g)if(!near.includes(i))near.push(i)}return near}
const H={x:0,z:0,nx:0,nz:0,hit:false};
// raised roads: nearest deck point for each raised street around (x,z)
let decks;const dk=[];
function deckAt(x,z,r){if(!decks){decks=new Map();for(const e of D.raised)for(let t=0;t<=e.len;t+=8){const q=along(e,t),k=Math.floor(q.x/24)+','+Math.floor(q.z/24);let a=decks.get(k);if(!a)decks.set(k,a=new Set());a.add(e)}}
  dk.length=0;const a=Math.floor(x/24),b=Math.floor(z/24),seen=new Set();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=decks.get((a+i)+','+(b+j));if(c)for(const e of c){if(seen.has(e))continue;seen.add(e);let bd=e.w/2+r,B=null;const p=e.p;for(let n=2,m=1;n<p.length;n+=2,m++){const ex=p[n]-p[n-2],ez=p[n+1]-p[n-1],l=ex*ex+ez*ez||1e-6,t=((x-p[n-2])*ex+(z-p[n-1])*ez)/l;if(t<-.02||t>1.02)continue;const s=((x-p[n-2])*-ez+(z-p[n-1])*ex)/Math.sqrt(l),d=Math.abs(s);if(d<bd){bd=d;const g=Math.sqrt(l);B={e,d,y:lerp(e.y[m-1],e.y[m],clamp(t,0,1)),nx:-ez/g*Math.sign(s||1),nz:ex/g*Math.sign(s||1)}}}if(B)dk.push(B)}}return dk}
export const deckY=(x,z,y=1e9)=>{let t=0;if(D.raised.length)for(const k of deckAt(x,z,.4))if(k.y>t&&k.y<y+1.1)t=k.y;return t};
function deckWalls(r,y){const L=deckAt(H.x,H.z,r+.2);if(!L.length)return;const on=L.filter(k=>k.y>.7&&Math.abs(k.y-y)<1.3);if(on.length){if(on.some(k=>k.d<=k.e.w/2-r+.05))return;const k=on.reduce((a,b)=>a.d-a.e.w/2<b.d-b.e.w/2?a:b),m=k.d-(k.e.w/2-r);H.x-=k.nx*m;H.z-=k.nz*m;H.nx=-k.nx;H.nz=-k.nz;H.hit=true;return}
  for(const k of L)if(k.y>y+1.3&&k.y<y+4.4){const m=k.e.w/2+r-k.d;if(m<=0)continue;H.x+=k.nx*m;H.z+=k.nz*m;H.nx=k.nx;H.nz=k.nz;H.hit=true}}
// pushes a circle out of buildings that are taller than y
export function pushOut(x,z,r,y=0){
  H.hit=false;H.nx=H.nz=0;H.x=x;H.z=z;
  for(const i of around(x,z,r)){ if(D.bt[i]<=y+.35)continue;
    const p=D.poly.get(i);
    if(p){let bd=1e9,nx=0,nz=0,ins=inPoly(p,H.x,H.z);
      for(let k=0,j=p.length-2;k<p.length;j=k,k+=2){const ex=p[k]-p[j],ez=p[k+1]-p[j+1],t=clamp(((H.x-p[j])*ex+(H.z-p[j+1])*ez)/(ex*ex+ez*ez||1),0,1),dx=H.x-p[j]-ex*t,dz=H.z-p[j+1]-ez*t,d=Math.hypot(dx,dz);if(d<bd){bd=d;nx=dx/(d||1);nz=dz/(d||1)}}
      if(ins||bd<r){if(ins){nx=-nx;nz=-nz}const m=ins?bd+r:r-bd;H.x+=nx*m;H.z+=nz*m;H.nx=nx;H.nz=nz;H.hit=true}
      continue}
    const c=D.bc[i],s=D.bs[i],dx=H.x-D.bx[i],dz=H.z-D.bz[i],u=dx*c+dz*s,v=-dx*s+dz*c,hw=D.bw[i]/2,hd=D.bd[i]/2;
    const qu=clamp(u,-hw,hw),qv=clamp(v,-hd,hd);let nu=u-qu,nv=v-qv,m;const d=Math.hypot(nu,nv);
    if(d>=r)continue;
    if(d>1e-5){nu/=d;nv/=d;m=r-d}else{const a=hw-Math.abs(u),b=hd-Math.abs(v);if(a<b){nu=Math.sign(u)||1;nv=0;m=a+r}else{nu=0;nv=Math.sign(v)||1;m=b+r}}
    H.nx=nu*c-nv*s;H.nz=nu*s+nv*c;H.x+=H.nx*m;H.z+=H.nz*m;H.hit=true}
  if(D.raised.length)deckWalls(r,y);
  return H}
// highest surface under a point that something at height y could stand on
export function floorAt(x,z,y=1e9){let t=0;const g=cell(x,z);if(g)for(const i of g){if(D.bt[i]<=t||D.bt[i]>y+.8)continue;if(inside(i,x,z))t=D.bt[i]}const k=deckY(x,z,y);return k>t?k:t}
const inside=(i,x,z)=>{const p=D.poly.get(i);if(p)return inPoly(p,x,z);const dx=x-D.bx[i],dz=z-D.bz[i];return Math.abs(dx*D.bc[i]+dz*D.bs[i])<D.bw[i]/2&&Math.abs(-dx*D.bs[i]+dz*D.bc[i])<D.bd[i]/2};
export const blocked=(x,z,y)=>{const g=cell(x,z);if(g)for(const i of g)if(D.bt[i]>y&&inside(i,x,z))return true;return false};
export function sight(ax,az,bx,bz,y=1.5){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/3);for(let i=1;i<n;i++)if(blocked(ax+(bx-ax)*i/n,az+(bz-az)*i/n,y))return false;return true}

export function along(e,s,o={}){const L=e.L,p=e.p;let i=1;while(i<L.length-1&&L[i]<s)i++;const l=L[i]-L[i-1]||1e-6,t=clamp((s-L[i-1])/l,0,1),j=i*2;
  o.dx=(p[j]-p[j-2])/l;o.dz=(p[j+1]-p[j-1])/l;o.x=p[j-2]+(p[j]-p[j-2])*t;o.z=p[j-1]+(p[j+1]-p[j-1])*t;o.y=e.y?lerp(e.y[i-1],e.y[i],t):0;return o}
export function edgesNear(x,z,r){const s=new Set();for(let b=Math.floor((z-r-Z0)/EC);b<=(z+r-Z0)/EC;b++)for(let a=Math.floor((x-r-X0)/EC);a<=(x+r-X0)/EC;a++){if(a<0||b<0||a>=ENX||b>=ENZ)continue;const g=egrid[a+b*ENX];if(g)for(const e of g)s.add(e)}return s}
export function nearestRoad(x,z,maxC=6,r=130){let best=null,bd=r;for(const e of edgesNear(x,z,r)){if(e.c>maxC)continue;const p=e.p;for(let j=2;j<p.length;j+=2){const ex=p[j]-p[j-2],ez=p[j+1]-p[j-1],l=ex*ex+ez*ez||1e-6,t=clamp(((x-p[j-2])*ex+(z-p[j-1])*ez)/l,0,1),qx=p[j-2]+ex*t,qz=p[j-1]+ez*t,d=Math.hypot(x-qx,z-qz);if(d<bd){bd=d;const m=Math.sqrt(l);best={e,s:e.L[j/2-1]+t*m,x:qx,z:qz,dx:ex/m,dz:ez/m,d}}}}return best}
const COST=[.8,.85,.95,1,1.15,1.4,1.9];
// shortest driving path (A*) between two points, as a list of [x,z]
const snaps=(x,z,r0,r)=>{const f=nearestRoad(x,z,6,r0);if(!f)return[];const o=[f];for(const e of edgesNear(x,z,r)){if(e===f.e||e.c>6)continue;let b=null;for(let s=0;s<=e.len;s+=4){const p=along(e,s),d=Math.hypot(p.x-x,p.z-z);if(d<r&&(!b||d<b.d))b={e,s,x:p.x,z:p.z,d}}if(b&&!lineBlocked(x,z,b.x,b.z))o.push(b)}return o};
const lineBlocked=(ax,az,bx,bz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/2);for(let i=1;i<n;i++)if(blocked(ax+(bx-ax)*i/n,az+(bz-az)*i/n,1))return true;return false};
// everything is at ground level here, so main-road junctions close together (dual carriageways, flyovers) are joined
let links;function makeLinks(){links=new Map();const g=new Map(),K=26,on=[];for(let i=0;i<D.nn;i++)if(D.adj[i].some(e=>D.edges[e].c<=3)){on.push(i);const k=Math.floor(D.nx[i]/K)+','+Math.floor(D.nz[i]/K);(g.get(k)||g.set(k,[]).get(k)).push(i)}
  for(const i of on){const a=Math.floor(D.nx[i]/K),b=Math.floor(D.nz[i]/K),l=[];for(let p=-1;p<2;p++)for(let q=-1;q<2;q++)for(const j of g.get((a+p)+','+(b+q))||[]){const d=Math.hypot(D.nx[i]-D.nx[j],D.nz[i]-D.nz[j]);if(j!==i&&d<K&&!lineBlocked(D.nx[i],D.nz[i],D.nx[j],D.nz[j]))l.push([j,d*1.5+4])}if(l.length)links.set(i,l)}}
// shortest driving path (A*) between two points, as a list of [x,z] about 12 m apart
export function route(ax,az,bx,bz){
  if(!links)makeLinks();const As=snaps(ax,az,400,13),Bs=snaps(bx,bz,500,18);if(!As.length||!Bs.length)return null;
  const same=As.find(a=>Bs.some(b=>b.e===a.e));if(same&&Math.hypot(ax-bx,az-bz)<same.e.len+20){const b=Bs.find(b=>b.e===same.e),o=[[ax,az]],n=Math.ceil(Math.abs(b.s-same.s)/12);for(let i=0;i<=n;i++){const p=along(same.e,lerp(same.s,b.s,n?i/n:1));o.push([p.x,p.z])}o.push([bx,bz]);return o}
  const G=new Map(),from=new Map(),done=new Set(),heap=[],start=new Map(),ends=new Map();
  const push=(f,n)=>{heap.push([f,n]);let i=heap.length-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=heap[i][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}return t};
  const h=n=>Math.hypot(D.nx[n]-bx,D.nz[n]-bz)*.8;
  for(const A of As)for(const[n,c]of[[A.e.a,A.s+(A.e.ow===1?A.s*.6+6:0)],[A.e.b,A.e.len-A.s+(A.e.ow===2?(A.e.len-A.s)*.6+6:0)]]){const g=c+A.d;if(g<(G.get(n)??1e9)){G.set(n,g);start.set(n,A);push(g+h(n),n)}}
  for(const B of Bs){ends.set(B.e.a,B);ends.set(B.e.b,B)}
  let end=-1;
  while(heap.length){const[,n]=pop();if(done.has(n))continue;done.add(n);if(ends.has(n)){end=n;break}
    for(const id of D.adj[n]){const e=D.edges[id],m=e.a===n?e.b:e.a,g=G.get(n)+e.len*COST[e.c]*(e.blk?9:1)*((e.ow===1&&e.b===n)||(e.ow===2&&e.a===n)?1.6:1);if(g<(G.get(m)??1e9)){G.set(m,g);from.set(m,[n,e]);push(g+h(m),m)}}
    for(const[m,c]of links.get(n)||[]){const g=G.get(n)+c;if(g<(G.get(m)??1e9)){G.set(m,g);from.set(m,[n,null]);push(g+h(m),m)}}}
  if(end<0)return null;const B=ends.get(end),seg=(e,s0,s1)=>{const o=[],k=Math.max(1,Math.ceil(Math.abs(s1-s0)/12));for(let i=0;i<=k;i++){const p=along(e,lerp(s0,s1,i/k));o.push([p.x,p.z])}return o},out=[[bx,bz],...seg(B.e,B.s,B.e.a===end?0:B.e.len)];let n=end;
  while(from.has(n)){const[pn,e]=from.get(n);if(!e){out.push([D.nx[n],D.nz[n]],[D.nx[pn],D.nz[pn]]);n=pn;continue}const p=e.p,l=p.length/2;for(let i=0;i<l;i++){const k=e.b===n?l-1-i:i;out.push([p[k*2],p[k*2+1]])}n=pn}
  const A=start.get(n);if(A)out.push(...seg(A.e,A.e.a===n?0:A.e.len,A.s));out.push([ax,az]);out.reverse();
  const r=[out[0]];for(const p of out){const l=r[r.length-1],L=Math.hypot(p[0]-l[0],p[1]-l[1]);if(L<.5)continue;for(let i=1,k=Math.ceil(L/12);i<=k;i++)r.push([l[0]+(p[0]-l[0])*i/k,l[1]+(p[1]-l[1])*i/k])}return r}
