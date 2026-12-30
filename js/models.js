// Vehicle and animal models. Made from free models (CC BY 4.0, authors are named in the Menu), cut down for phones:
// one mesh, one texture and two levels of detail for each, and wheels as separate parts.
import * as THREE from '../vendor/three.module.js';
import {uniforms} from './geom.js';
export const MD={},PD={};export let CLIPS=null;
export async function unzip(r){const b=await r.arrayBuffer(),u=new Uint8Array(b,0,2);if(u[0]!==0x1f||u[1]!==0x8b)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
export async function loadModels(){const b=await unzip(await fetch('models.bin')),n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o0=4+n;
  const geo=l=>{if(!l)return null;const g=new THREE.BufferGeometry(),q=new Int16Array(b,o0+l.o.p,l.n*3),p=new Float32Array(l.n*3);for(let i=0;i<p.length;i++)p[i]=q[i]/32767*l.s;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,o0+l.o.no,l.n*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(b,o0+l.o.uv,l.n*2),2,true));g.setAttribute('vc',new THREE.BufferAttribute(new Uint8Array(b,o0+l.o.co,l.n*4),4,true));g.setAttribute('vm',new THREE.BufferAttribute(new Uint8Array(b,o0+l.o.mt,l.n*4),4,true));for(const[a,k]of[['si','si'],['sw','sw']])if(l.o[k]!=null)g.setAttribute(a,new THREE.BufferAttribute(new Uint8Array(b,o0+l.o[k],l.n*4),4,k==='sw'));g.setIndex(new THREE.BufferAttribute(l.wide?new Uint32Array(b,o0+l.o.i,l.t*3):new Uint16Array(b,o0+l.o.i,l.t*3),1));return g};
  const tex=src=>new Promise((ok,no)=>{const x=new Image();x.onload=()=>ok(x);x.onerror=no;x.src=src}).then(i=>{const t=new THREE.Texture(i);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t});
  CLIPS=H.clips;for(const k in CLIPS){CLIPS[k].q=new Float32Array(CLIPS[k].q)}
  await Promise.all([...Object.entries(H.p).map(async([k,m])=>{PD[k]={J:m.J,mean:m.mean,lod:m.lod.map(geo),map:await tex(m.map)}}),...Object.entries(H.v).map(async([k,m])=>{const d=MD[k]={size:m.size,lod:m.lod.map(geo),wheel:(m.wheel||[]).map(geo),wheels:m.wheels||[],use:m.use||[],map:null,white:[.25,.125]};
    if(m.map){const t=d.map=await tex(m.map);d.white=[4/t.image.width,2/t.image.height]}})])}
// adds a part built in code (see Kit) to a loaded model
export function addPart(k,kit,rough=.6,metal=0){const d=MD[k],P=kit.p.length/3;d.lod=d.lod.map(g=>{const n=g.attributes.position.count,o=new THREE.BufferGeometry(),A=(nm,sz,T,f,nz)=>{const s=g.attributes[nm].array,a=new T(s.length+P*sz);a.set(s);for(let i=0;i<P;i++)f(a,s.length+i*sz,i);o.setAttribute(nm,new THREE.BufferAttribute(a,sz,nz))};
    A('position',3,Float32Array,(a,j,i)=>{a[j]=kit.p[i*3];a[j+1]=kit.p[i*3+1];a[j+2]=kit.p[i*3+2]});A('normal',4,Int8Array,(a,j,i)=>{for(let q=0;q<3;q++)a[j+q]=kit.n[i*3+q]*127},true);A('uv',2,Uint16Array,(a,j)=>{a[j]=d.white[0]*65535;a[j+1]=d.white[1]*65535},true);
    const l=c=>Math.pow(c,1/2.2)*255;A('vc',4,Uint8Array,(a,j,i)=>{for(let q=0;q<3;q++)a[j+q]=l(kit.c[i*3+q])},true);A('vm',4,Uint8Array,(a,j,i)=>{a[j]=rough*255;a[j+1]=metal*255;a[j+2]=kit.t[i]*255},true);
    const s=g.index.array,ix=new Uint32Array(s.length+P);ix.set(s);for(let i=0;i<P;i++)ix[s.length+i]=n+i;o.setIndex(new THREE.BufferAttribute(ix,1));return o})}
// paint takes the colour of each vehicle and has a clear coat; dust gathers low on the body
export function modelMaterial(d,o={}){const M=o.coat?new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.05}):new THREE.MeshStandardMaterial();M.map=d.map;M.envMapIntensity=1;if(o.double)M.side=THREE.DoubleSide;
  M.onBeforeCompile=s=>{s.uniforms.night=uniforms.night;s.uniforms.tt=uniforms.time;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute vec4 vc,vm;varying vec4 vC_,vM_;varying vec3 vP_;uniform float tt;${o.walk?'attribute vec4 gait;':''}`).replace('#include <begin_vertex>',`#include <begin_vertex>\nvC_=vec4(pow(vc.rgb,vec3(2.2)),1.);vM_=vm;vP_=position;
      ${o.walk?`{float leg=${o.leg.toFixed(3)},k=clamp((leg-position.y)/leg,0.,1.),fr=position.z>${(o.mid||0).toFixed(3)}?1.:-1.,sd=position.x>0.?1.:-1.;float a=gait.x+(fr>0.?0.:1.4)+(sd>0.?0.:3.14159),w=smoothstep(.05,.09,abs(position.x)+k*.1);
        transformed.z+=sin(a)*k*leg*${(o.amp||.42).toFixed(2)}*gait.y*w;transformed.y+=max(0.,cos(a))*k*k*leg*.2*gait.y*w+abs(sin(gait.x))*.015*gait.y;
        float hd=smoothstep(${o.neck.toFixed(3)},${(o.neck+.45*o.len).toFixed(3)},position.z);transformed.y+=hd*(sin(gait.z*.9)*.035-gait.w*${(o.graze||0).toFixed(2)});
        float tl=smoothstep(${(-o.len*.40).toFixed(3)},${(-o.len*.5).toFixed(3)},position.z);transformed.x+=tl*sin(gait.z*${(o.wag||2.1).toFixed(2)}+position.y*2.)*${(o.wagA||.07).toFixed(3)};}`:''}`)
     .replace('#include <color_vertex>','#ifdef USE_INSTANCING_COLOR\nvColor=vec4(instanceColor.rgb,1.);\n#endif');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC_,vM_;varying vec3 vP_;uniform float night;')
     .replace('#include <color_fragment>',`vec3 hue_=vec3(1.);
      #if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
      hue_=vColor.rgb;
      #endif
      {vec3 c=diffuseColor.rgb*vC_.rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),st=(mx-mn)/(mx+.001);
      ${o.coatOnly?'':`if(vM_.z>.9)c=hue_;else if(vM_.z>.3)c=mix(c,hue_*mx*1.5,smoothstep(.55,.8,st)*smoothstep(.03,.12,mx));`}
      ${o.tint?'c*=hue_;':''}
      ${o.band?`if(vM_.z>.9){if(vP_.y>.86&&vP_.y<1.02)c=vec3(.012,.05,.3);else if(vP_.y>.8&&vP_.y<.845)c=vec3(.5,.01,.015);}`:''}
      ${o.dust?`float du=smoothstep(.95,.1,vP_.y)*.38*(.6+.4*sin(vP_.z*5.+vP_.x*3.)*sin(vP_.y*17.));c=mix(c,vec3(.33,.25,.16),du);`:''}
      ${o.tint||o.walk?'':'if(hue_.r+hue_.g+hue_.b<.02)c=c*.05+.004;'}
      diffuseColor.rgb=c;}`)
     .replace('#include <roughnessmap_fragment>',`float roughnessFactor=vM_.x;${o.dust?'roughnessFactor=mix(roughnessFactor,.9,smoothstep(.8,.1,vP_.y)*.5);':''}`).replace('#include <metalnessmap_fragment>','float metalnessFactor=vM_.y;')
     .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=vM_.z>.9?1.:(vM_.z>.3?.55:(vM_.x<.12?.6:0.));\n#endif')
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vM_.w*(.15+night*2.);')};
  M.customProgramCacheKey=()=>JSON.stringify(o)+!!d.map;return M}
