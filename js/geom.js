// A small mesh writer. Every static thing in the city goes through it, so one chunk is one draw call.
import * as THREE from '../vendor/three.module.js';
export class Buf{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.l=[];this.i=[];this.v=0;this.a=255}
  vert(x,y,z,nx,ny,nz,u,v,c,l){this.p.push(x,y,z);this.n.push(nx*127,ny*127,nz*127,0);this.u.push(u,v);this.c.push(c>>16&255,c>>8&255,c&255,this.a);this.l.push(l);return this.v++}
  // a,b along the bottom, c,d along the top; normal is flipped to point away from (ox,oy,oz)
  quad(a,b,c,d,o,col,l=0,u0=0,v0=0,u1=1,v1=1){
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=d[0]-a[0],by=d[1]-a[1],bz=d[2]-a[2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const m=Math.hypot(nx,ny,nz)||1;nx/=m;ny/=m;nz/=m;
    const f=nx*(a[0]+c[0]-2*o[0])+ny*(a[1]+c[1]-2*o[1])+nz*(a[2]+c[2]-2*o[2])<0;if(f){nx=-nx;ny=-ny;nz=-nz}
    const s=this.v;this.vert(...a,nx,ny,nz,f?u1:u0,v0,col,l);this.vert(...b,nx,ny,nz,f?u0:u1,v0,col,l);this.vert(...c,nx,ny,nz,f?u0:u1,v1,col,l);this.vert(...d,nx,ny,nz,f?u1:u0,v1,col,l);
    if(f)this.i.push(s,s+2,s+1,s,s+3,s+2);else this.i.push(s,s+1,s+2,s,s+2,s+3)}
  // box standing on y, rotated so that its width follows (c,s)
  box(x,y,z,w,h,d,c=1,s=0,col=0xffffff,l=0,o={}){
    const P=(a,b,t=1)=>[x+a*w/2*c*t-b*d/2*s*t,0,z+a*w/2*s*t+b*d/2*c*t],k=o.taper??1,B=[P(-1,-1),P(1,-1),P(1,1),P(-1,1)],T=[P(-1,-1,k),P(1,-1,k),P(1,1,k),P(-1,1,k)],m=[x,y+h/2,z];
    for(let i=0;i<4;i++){const a=B[i],b=B[(i+1)%4],e=T[(i+1)%4],f=T[i],L=i%2?d:w,sc=o.tile;
      this.quad([a[0],y,a[2]],[b[0],y,b[2]],[e[0],y+h,e[2]],[f[0],y+h,f[2]],m,col,l,0,o.v0??0,sc?Math.max(1,Math.round(L/(sc/2)))/2:1,sc?(o.v0??0)+h/sc:1)}
    if(o.top!==false){const r=o.roof??col,rl=o.roofL??l,q=o.tile?6:1;this.quad([T[0][0],y+h,T[0][2]],[T[1][0],y+h,T[1][2]],[T[2][0],y+h,T[2][2]],[T[3][0],y+h,T[3][2]],m,r,rl,0,0,w/q,d/q)}
    if(o.bottom)this.quad([B[0][0],y,B[0][2]],[B[1][0],y,B[1][2]],[B[2][0],y,B[2][2]],[B[3][0],y,B[3][2]],m,col,l)}
  cyl(x,y,z,r0,r1,h,n,col,l=0,cap=true,tile=0){const s=this.v,k=(r0-r1)/(h||1);
    for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),q=Math.sin(a),u=tile?i/n*Math.round(r0*6.283/tile):i/n;this.vert(x+c*r0,y,z+q*r0,c,k,q,u,0,col,l);this.vert(x+c*r1,y+h,z+q*r1,c,k,q,u,tile?h/tile:1,col,l)}
    for(let i=0;i<n;i++){const a=s+i*2;this.i.push(a,a+1,a+2,a+1,a+3,a+2)}
    if(cap&&r1>0){const t=this.vert(x,y+h,z,0,1,0,.5,.5,col,l);for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;this.vert(x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1,0,1,0,.5+Math.cos(a)/2,.5+Math.sin(a)/2,col,l)}for(let i=0;i<n;i++)this.i.push(t,t+2+i,t+1+i)}}
  dome(x,y,z,r,hy,n,m,col,l=0,from=0){const s=this.v;for(let j=0;j<=m;j++){const t=from+(Math.PI/2-from)*j/m,cr=Math.cos(t),sy=Math.sin(t);for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;this.vert(x+Math.cos(a)*r*cr,y+sy*hy,z+Math.sin(a)*r*cr,Math.cos(a)*cr,sy,Math.sin(a)*cr,i/n,j/m,col,l)}}
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=s+j*(n+1)+i,b=a+n+1;this.i.push(a,b,a+1,a+1,b,b+1)}}
  ico(x,y,z,r,sy,seed,col){const t=1.618,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],F=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],s=this.v;
    V.forEach((q,i)=>{const k=r/1.9*(.82+.36*(((seed*(i+3)*7.13)%1+1)%1));this.vert(x+q[0]*k,y+q[1]*k*sy,z+q[2]*k,q[0]/1.9,q[1]/1.9,q[2]/1.9,0,0,q[1]<0?((col>>1)&0x7f7f7f)+((col>>2)&0x3f3f3f):col,0)});for(const f of F)this.i.push(s+f)}
  geometry(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(this.n),4,true));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(this.c),4,true));g.setAttribute('layer',new THREE.BufferAttribute(new Uint8Array(this.l),1));g.setIndex(this.v>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();return g}
}
// Paints N square canvases into one texture array. Alpha marks parts that glow at night.
export function textureArray(size,painters){
  const n=painters.length,data=new Uint8Array(size*size*4*n),cv=document.createElement('canvas');cv.width=cv.height=size;const g=cv.getContext('2d',{willReadFrequently:true});
  const cg=document.createElement('canvas');cg.width=cg.height=size;const gg=cg.getContext('2d',{willReadFrequently:true});
  painters.forEach((f,k)=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,size,size);gg.setTransform(1,0,0,1,0,0);gg.fillStyle='#000';gg.fillRect(0,0,size,size);g.scale(size/256,size/256);gg.scale(size/256,size/256);f(g,256,gg);
    const a=g.getImageData(0,0,size,size).data,m=gg.getImageData(0,0,size,size).data,o=size*size*4*k;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){const s=(y*size+x)*4,d=o+((size-1-y)*size+x)*4;data[d]=a[s];data[d+1]=a[s+1];data[d+2]=a[s+2];data[d+3]=m[s]}});
  const t=new THREE.DataArrayTexture(data,size,size,n);t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=6;t.needsUpdate=true;return t}
export const uniforms={night:{value:0},time:{value:0},sat:{value:null},satO:{value:new THREE.Vector4()},mir:{value:null},mirM:{value:new THREE.Matrix4()},mirOn:{value:0},wet:{value:0},smog:{value:0}};
// Three photo texture strips (colour / normal+roughness / height+AO, 16 tiles each) become two texture arrays.
const img=u=>new Promise((r,f)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>f(Error('image '+u));i.src=u});
export {img as loadImage};
export async function photoArrays(size){const[a,b,c]=await Promise.all(['tex_a.jpg','tex_b.jpg','tex_c.jpg'].map(img)),n=16,cv=document.createElement('canvas');cv.width=cv.height=size;const g=cv.getContext('2d',{willReadFrequently:true}),A=new Uint8Array(size*size*4*n),B=new Uint8Array(size*size*4*n);
  const rd=(im,k)=>{g.drawImage(im,0,k*512,512,512,0,0,size,size);return g.getImageData(0,0,size,size).data};
  for(let k=0;k<n;k++){const p=rd(a,k),q=rd(b,k).slice(),r=rd(c,k).slice(),o=size*size*4*k,p2=rd(a,k);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const s=(y*size+x)*4,d=o+((size-1-y)*size+x)*4;A[d]=p2[s];A[d+1]=p2[s+1];A[d+2]=p2[s+2];A[d+3]=r[s];B[d]=q[s];B[d+1]=q[s+1];B[d+2]=q[s+2];B[d+3]=r[s+1]}}
  const mk=(d,cs)=>{const t=new THREE.DataArrayTexture(d,size,size,n);t.format=THREE.RGBAFormat;t.colorSpace=cs;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};return[mk(A,THREE.SRGBColorSpace),mk(B,THREE.NoColorSpace)]}
const HEAD=`
precision highp sampler2DArray;uniform sampler2DArray arr,TA,TB;uniform float night,time;flat varying float vS;varying float vL,vA;varying vec2 vT;varying vec3 vW,vN;
float h21(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
const float SC[16]=float[16](7.,9.,6.,3.4,3.,2.6,2.2,3.,1.7,3.4,1.75,3.2,4.2,2.6,1.6,3.2);
vec4 dA,dB;vec3 Tg_,Nw_;float gls_;
void det(int k,vec2 p,float j){float s=SC[k];vec4 a=texture(TA,vec3(p/s,k)),b=texture(TB,vec3(p/s,k));vec4 a2=texture(TA,vec3(p.yx/(s*5.3)+.37,k));a.rgb*=mix(1.,.45+a2.g*2.1,j);dA=vec4(a.rgb/.262,a.a);dB=b;}`;
const VERT=[['#include <common>','#include <common>\nattribute float layer;flat varying float vS;varying float vL,vA;varying vec2 vT;varying vec3 vW,vN;'],['#include <color_vertex>','#include <color_vertex>\nvColor.rgb=color.rgb*color.rgb;vA=color.a;vL=layer;vS=floor(dot(color.rg,vec2(97.,61.)));vT=uv;vW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;']];
const NORM=`#include <normal_fragment_maps>
{vec3 Bt=cross(Nw_,Tg_);vec3 m=vec3(dB.xy*2.-1.,1.);m.xy*=NS*(1.-gls_);vec3 n=normalize(Tg_*m.x+Bt*m.y+Nw_);normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
const base=(o,f)=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,...o});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{night:uniforms.night,time:uniforms.time});for(const[a,b]of VERT)s.vertexShader=s.vertexShader.replace(a,b);f(s)};return m};
// walls, roofs, street furniture: a painted facade layer (windows, shops, signs) over a photographed surface
export function cityMaterial(fac,PA,hq){
  const m=base({},s=>{Object.assign(s.uniforms,{arr:{value:fac},TA:{value:PA[0]},TB:{value:PA[1]}});
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n#define NS 1.1\n${HEAD}\nconst int DT[20]=int[20](9,9,9,9,13,9,12,10,9,9,9,9,9,9,9,9,9,9,9,9);`)
      .replace('#include <map_fragment>',`int ly=int(floor(vL+.5)),dl=ly>=32?ly-32:DT[min(ly,19)];Nw_=normalize(vN);bool hor=abs(Nw_.y)>.7;Tg_=hor?vec3(1.,0.,0.):normalize(vec3(Nw_.z,0.,-Nw_.x));vec2 dp=hor?vec2(vW.x,-vW.z):vec2(dot(vW.xz,Tg_.xz),vW.y);
        bool sg=ly>=9&&ly<=14||ly==16||ly==0;det(dl,dp,sg?0.:.55);vec4 tx=ly<32?texture(arr,vec3(vT,float(ly))):vec4(1.,1.,1.,0.);if(ly>=17&&ly<20)tx.a=0.;
        gls_=(ly==1||ly==2||ly==3||ly==7||ly==8)?tx.a:0.;if(ly==0)dB=vec4(.5,.5,.55,1.);
        ${hq?`if(gls_<.5&&ly>0&&ly<8&&!hor){vec2 e=vec2(.0035,0.);float r=texture(arr,vec3(vT+e.xy,float(ly))).a-texture(arr,vec3(vT-e.xy,float(ly))).a,u=texture(arr,vec3(vT+e.yx,float(ly))).a-texture(arr,vec3(vT-e.yx,float(ly))).a;dB.xy+=vec2(r,u)*.35;}`:''}
        float gr=hor?1.:mix(.62,1.,smoothstep(0.,2.6,vW.y))*(.93+.14*vn(vec2(dp.x*.6,dp.y*.12)));
        diffuseColor.rgb*=sg?tx.rgb:mix(tx.rgb*dA.rgb*gr,tx.rgb*(.5+.6*h21(floor(vT*vec2(ly==3?4.:2.,2.))+vS)),gls_);`)
      .replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb;')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(dB.z*1.05,.25,1.),.06,gls_);')
      .replace('#include <normal_fragment_maps>',NORM)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nfloat ao_=mix(dB.w,1.,.25)*mix(.55,1.,smoothstep(-.2,3.5,vW.y));reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=ao_;')
      .replace('#include <emissivemap_fragment>',`float on=step(.5,h21(floor(vT*vec2(ly==3?4.:2.,2.))+vS));if(ly>7)on=1.;if(ly<32)totalEmissiveRadiance+=tx.a*night*on*mix(vec3(.8,.42,.13),tx.rgb*1.1,step(7.5,vL));`)});
  m.customProgramCacheKey=()=>'city'+hq;return m}
// everything flat on the ground. layer 32+n: photo surface n; 60 land from satellite colour; 61 two-way road, 62 one-way carriageway, 63 concrete lane, 64 dirt track, 65 runway, 66 junction, 67 water, 68 paved lane, 69 worn lane, 70 road shoulder
export function groundMaterial(PA,hq){
  const m=base({depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor},s=>{Object.assign(s.uniforms,{TA:{value:PA[0]},TB:{value:PA[1]},sat:uniforms.sat,satO:uniforms.satO,mir:uniforms.mir,mirM:uniforms.mirM,mirOn:uniforms.mirOn,wet:uniforms.wet});
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n#define NS .9\n${HEAD.replace('arr,TA','TA')}\nuniform sampler2D sat,mir;uniform vec4 satO;uniform mat4 mirM;uniform float mirOn,wet;float wa_,pu_;`)
      .replace('#include <map_fragment>',`int ly=int(floor(vL+.5));Nw_=vec3(0.,1.,0.);Tg_=vec3(1.,0.,0.);gls_=0.;wa_=0.;pu_=0.;vec2 p=vec2(vW.x,-vW.z);float n1=vn(vW.xz*.11),n2=vn(vW.xz*.9),cd=distance(cameraPosition,vW);
        ${hq?`if(cd<45.&&ly!=67){vec3 V=(cameraPosition-vW)/cd;vec2 o=vec2(V.x,-V.z)/max(V.y,.28);int k=ly>=32&&ly<48?ly-32:ly==60?3:ly==68?6:ly==63?2:0;float s=SC[k],h=0.;for(int i=0;i<3;i++)h=mix(h,texture(TA,vec3((p-o*(1.-h)*.035)/s,k)).a,.7);p-=o*(1.-h)*.035*(1.-cd/45.);}`:''}
        vec3 base=vColor.rgb;float al=1.;
        if(ly==60||ly==70){vec3 S=texture2D(sat,(vW.xz-satO.xy)*satO.zw).rgb;float sl=dot(S,vec3(.3,.59,.11));float ve=smoothstep(1.02,1.3,(S.g+.002)/(max(S.r,S.b)+.004));ve=clamp(ve+(n1-.5)*.35-(ly==70?.45:0.),0.,1.);
          S=mix(vec3(sl),S,.72);S*=mix(1.,.72,smoothstep(.12,.4,sl));det(3,p,.5);vec4 a=dA,b=dB;det(5,p,.6);float k=smoothstep(.3,.7,ve+(dA.a-a.a)*.45+(n2-.5)*.25);
          vec3 dry=mix(S*1.35+vec3(.035,.027,.017),vec3(.36,.29,.2),ly==70?.35:.12),gn=mix(S*2.1+.012,vec3(.115,.135,.05),.55)*(.75+.45*n1);dA=mix(a,dA,k);dB=mix(b,dB,k);base=mix(dry,gn,k)*dA.rgb;
          if(ly==70)al=smoothstep(0.,1.1,vA*12.75-abs(vT.x)+(n2-.5)*1.3);}
        else if(ly==67){vec2 w=vW.xz;float t=time;vec2 g=vec2(cos(w.x*.9+t*1.3)+cos(w.x*.31-w.y*.4+t*.7)*.8+cos(w.x*2.3+w.y*1.1+t*2.1)*.5,cos(w.y*1.1-t)+cos(w.y*.37+w.x*.2+t*.6)*.8+cos(w.y*2.7-w.x*.9-t*1.8)*.5);dA=vec4(1.);dB=vec4(.5+g*.012,.05,1.);base=vec3(.035,.055,.045);wa_=1.;}
        else if(ly>=32&&ly<48){det(ly-32,p,.5);base*=dA.rgb;}
        else{float x=vT.x,y=vT.y,hw=vA*12.75,d=hw-abs(x);int k=ly==63?2:ly==64?3:ly==68?6:0;det(k,p,.55);
          if(ly==61||ly==62||ly==66||ly==69||ly==65){vec4 a=dA,b=dB;det(1,p,.4);float q=smoothstep(.55,.72,n1+(ly==69?.18:-.08));dA=mix(a,dA,q);dB=mix(b,dB,q);base=mix(vec3(.105,.103,.102),vec3(.19,.175,.155),(ly==69?.75:.2)+.35*(n1-.5));if(ly==65)base*=.8;}
          else if(ly==63)base=vec3(.33,.315,.285);else if(ly==68)base=vec3(.36,.29,.25);else base=vec3(.42,.33,.22);
          base*=dA.rgb*(.86+.28*n1);
          float du=smoothstep(1.5,.1,d+(n2-.5)*1.2)*(ly==66?0.:.75);base=mix(base,vec3(.34,.275,.195)*(.8+.4*n2),du*(ly==65?0.:1.));dB.z=mix(dB.z,.95,du);
          float ln=0.,wr=smoothstep(.22,.5,n2+.18*dA.a);
          if(ly==61&&hw>2.9){ln=step(abs(x),.07)*step(fract(y/9.),.36);ln=max(ln,step(abs(d-.55),.06));}
          if(ly==62){ln=step(abs(x),.07)*step(fract(y/9.),.36);ln=max(ln,step(abs(d-.5),.07));if(x>0.&&abs(d-.5)<.08)base=mix(base,vec3(.7,.42,.04),wr*.85),ln=0.;}
          if(ly==65){ln=step(abs(x),.45)*step(fract(y/60.),.5);ln=max(ln,step(abs(d-1.),.45));}
          base=mix(base,vec3(.68,.66,.6),ln*wr*.85);
          al=ly==66?smoothstep(0.,.3,1.-length(vT)):smoothstep(0.,.3,d-.45+(dA.a-.5)*.35);
          float pud=smoothstep(.72,.8,vn(vW.xz*.23+7.)+wet*.4-.1+(.5-dA.a)*.12)*step(.01,wet)*(ly==65?0.:1.);pu_=pud;base*=1.-.55*pud;}
        diffuseColor=vec4(base,al);`)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(dB.z,.3,1.),.05,max(pu_,wa_));dB.xy=mix(dB.xy,vec2(.5),pu_);')
      .replace('#include <normal_fragment_maps>',NORM)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=mix(dB.w,1.,.2);')
      .replace('#include <opaque_fragment>',`if(max(pu_,wa_)>.01&&mirOn>.5){vec4 q=mirM*vec4(vW,1.);vec2 u=q.xy/q.w+(dB.xy-.5)*.9;vec3 V=normalize(cameraPosition-vW);float fr=.04+.96*pow(1.-max(V.y,0.),4.);vec3 r=texture2D(mir,u).rgb;outgoingLight=mix(outgoingLight,outgoingLight*.35+r*fr,max(pu_,wa_));}\n#include <opaque_fragment>`)});
  m.customProgramCacheKey=()=>'ground'+hq;return m}
