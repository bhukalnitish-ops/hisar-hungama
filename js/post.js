// Picture finishing: ambient occlusion, sun shafts, drifting ground fog, depth of field, glow and colour grading; plus the mirror used by water and puddles.
import * as THREE from '../vendor/three.module.js';
import {uniforms} from './geom.js';
import {sky} from './world.js';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fs=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene();fs.frustumCulled=false;sc.add(fs);
const mat=(f,u,d={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,defines:d,depthTest:false,depthWrite:false});
const DEP=`varying vec2 v;uniform sampler2D dep;uniform mat4 ip;float dz(vec2 u){return texture2D(dep,u).r;}vec3 vp(vec2 u,float d){vec4 p=ip*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}`;
let ren,A={},Q,W=0,H=0;
const U={col:{value:null},dep:{value:null},ip:{value:new THREE.Matrix4()},iv:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},ao:{value:null},gl:{value:null},sun:{value:new THREE.Vector3()},sunV:{value:new THREE.Vector3()},sunC:{value:new THREE.Color()},fogC:{value:new THREE.Color()},time:uniforms.time,night:uniforms.night,cam:{value:new THREE.Vector3()},foc:{value:12},dof:{value:.35},smog:{value:.5},expo:{value:.95},hurt:{value:0}};
export const fx=U;
export function initPost(r,q){ren=r;setPost(q)}
export function setPost(q){Q=q;for(const k in A)A[k].dispose?.();A={};W=0;if(!q.post)return;
  A.ao=mat(`${DEP}uniform vec2 px;uniform float time;void main(){vec2 v=(floor(v/px)+.5)*px;float d=dz(v);if(d>.99999){gl_FragColor=vec4(1.);return;}vec3 P=vp(v,d);vec3 a=vp(v+vec2(px.x,0.),dz(v+vec2(px.x,0.)))-P,a2=P-vp(v-vec2(px.x,0.),dz(v-vec2(px.x,0.))),b=vp(v+vec2(0.,px.y),dz(v+vec2(0.,px.y)))-P,b2=P-vp(v-vec2(0.,px.y),dz(v-vec2(0.,px.y)));if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 N=normalize(cross(a,b));
    float z=-P.z,R=clamp(.9+z*.012,.9,3.),o=0.,an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;float r=min(R/z*.9,.16);for(int i=0;i<NS;i++){float t=(float(i)+.5)/float(NS),g=an+float(i)*2.4;vec2 u=v+vec2(cos(g)*px.y/px.x,sin(g))*r*t*vec2(px.x/px.y*px.x/px.y,1.);vec3 q=vp(u,dz(u))-P;float l=length(q)+1e-4;o+=max(0.,dot(N,q)/l-.14)*smoothstep(R*1.4,0.,l);}
    float k=clamp(1.-o*2.1/float(NS),0.,1.);gl_FragColor=vec4(mix(k,1.,smoothstep(120.,260.,z)));}`,U,{NS:q.post>1?12:7});
  A.gl=mat(`varying vec2 v;uniform sampler2D col,dep;uniform vec3 sunV;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))*2.-1.;vec3 s=min(texture2D(col,v+o*px*2.).rgb,vec3(12.));c+=max(s-1.15,0.)*.25;}
    float sh=0.;if(sunV.z>0.){vec2 d=(sunV.xy-v)/float(SS);vec2 u=v;float w=1.;for(int i=0;i<SS;i++){u+=d;float k=step(.9999,texture2D(dep,clamp(u,0.,1.)).r)*step(0.,u.x)*step(u.x,1.)*step(u.y,1.);sh+=k*w;w*=.94;}sh/=float(SS);sh*=smoothstep(1.1,.0,distance(v,sunV.xy))*sunV.z;}gl_FragColor=vec4(c,sh);}`,U,{SS:q.post>1?28:16});
  A.bl=mat(`varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,v)*.227;c+=(texture2D(t,v+d*1.38)+texture2D(t,v-d*1.38))*.316;c+=(texture2D(t,v+d*3.23)+texture2D(t,v-d*3.23))*.07;gl_FragColor=c;}`,{t:{value:null},d:{value:new THREE.Vector2()}});
  A.out=mat(`${DEP}uniform sampler2D col,ao,gl;uniform mat4 iv;uniform vec2 px;uniform vec3 sun,sunC,fogC,cam;uniform float time,night,foc,dof,smog,expo,hurt;
    float h2(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    vec3 aces(vec3 x){x*=.62;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){float d=dz(v);vec3 P=vp(v,d);float z=-P.z;vec3 c=texture2D(col,v).rgb;
    #ifdef DOF
      float co=dof*clamp(abs(z-foc)/max(foc,1.)*(z>foc?.16:.5)-.06,0.,1.);if(d>.99999)co=min(co,dof*.5);if(co>.02){float r=co*9.;vec3 s=c;float w=1.;for(int i=0;i<NT;i++){float g=float(i)*2.4,q=sqrt((float(i)+.5)/float(NT))*r;vec2 u=v+vec2(cos(g),sin(g))*q*px;float dd=dz(u),zz=-vp(u,dd).z;float k=(zz<z-1.5&&zz<foc*1.4)?.08:1.;vec3 t=min(texture2D(col,u).rgb,vec3(5.));s+=t*k;w+=k;}c=s/w;}
    #endif
      float o=0.;vec2 a=px*1.5;o=texture2D(ao,v+vec2(a.x,a.y)).r+texture2D(ao,v+vec2(-a.x,a.y)).r+texture2D(ao,v+vec2(a.x,-a.y)).r+texture2D(ao,v-a).r;c*=mix(1.,o*.25,.85);
      vec3 wp=(iv*vec4(P,1.)).xyz,rd=wp-cam;float L=min(length(rd),900.);rd=normalize(rd);
      float f=0.;for(int i=0;i<FS;i++){float t=L*(float(i)+.35+.5*h2(gl_FragCoord.xy+fract(time)))/float(FS);vec3 q=cam+rd*t;f+=exp(-max(q.y,0.)*.085)*(.35+1.1*vn(q.xz*.022+time*vec2(.05,.03))*vn(q.xz*.006-time*.01));}f=1.-exp(-f/float(FS)*L*.0032*smog);if(d>.99999)f*=.55;
      float mu=max(dot(rd,sun),0.);vec4 G=texture2D(gl,v);vec3 fc=mix(fogC,sunC,pow(mu,6.)*.45*(1.-night*.9));c=mix(c,fc,f*.8);c+=sunC*G.a*(.16+.3*smog)*(1.-night*.8)+G.rgb*(.16+.5*night);
      c*=expo;c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.96,.99,1.06),vec3(1.045,1.,.94),smoothstep(.05,.75,l));vec2 q=v-.5;c*=1.-dot(q,q)*.42;c=mix(c,vec3(.6,.05,.03),hurt*dot(q,q)*1.6);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031,c));c+=(h2(gl_FragCoord.xy+time)-.5)*.012;gl_FragColor=vec4(c,1.);}`,U,{FS:q.post>1?7:3,...(q.dof?{DOF:1,NT:q.post>1?22:10}:{})})}
function sizeRT(){const s=ren.getDrawingBufferSize(new THREE.Vector2());if(s.x===W&&s.y===H)return;W=s.x;H=s.y;for(const k of['rt','r1','g1','g2'])A[k]?.dispose();const dt=new THREE.DepthTexture(W,H);dt.type=THREE.UnsignedIntType;A.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:Q.msaa||0,depthTexture:dt});const o={type:THREE.HalfFloatType,depthBuffer:false};A.r1=new THREE.WebGLRenderTarget(Math.ceil(W/2),Math.ceil(H/2),{depthBuffer:false});A.g1=new THREE.WebGLRenderTarget(Math.ceil(W/4),Math.ceil(H/4),o);A.g2=new THREE.WebGLRenderTarget(Math.ceil(W/4),Math.ceil(H/4),o);U.px.value.set(1/W,1/H)}
const pass=(m,t)=>{fs.material=m;ren.setRenderTarget(t);ren.render(sc,oc)};
const sv=new THREE.Vector3(),mc=new THREE.PerspectiveCamera(),tg=new THREE.Vector3();let mir=null;
// planar mirror at street level
export function mirror(scene,cam,on){uniforms.mirOn.value=on&&Q.mir?1:0;if(!on||!Q.mir)return;const s=ren.getDrawingBufferSize(new THREE.Vector2()),w=Math.ceil(s.x*Q.mir),h=Math.ceil(s.y*Q.mir);if(!mir||mir.width!==w||mir.height!==h){mir?.dispose();mir=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType});uniforms.mir.value=mir.texture}
  cam.updateMatrixWorld();cam.getWorldDirection(tg);mc.position.set(cam.position.x,-cam.position.y,cam.position.z);mc.up.set(0,-1,0);mc.lookAt(cam.position.x+tg.x,-cam.position.y-tg.y,cam.position.z+tg.z);mc.projectionMatrix.copy(cam.projectionMatrix);mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mc.updateMatrixWorld();
  uniforms.mirM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);const hid=[];for(const o of scene.children)if(o.visible&&(o.userData.ground||o.userData.noMir)){o.visible=false;hid.push(o)}
  const sh=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;const p=sky.mesh.position.clone();sky.mesh.position.copy(mc.position);sky.mesh.updateMatrixWorld();uniforms.mir.value=null;ren.setRenderTarget(mir);ren.render(scene,mc);uniforms.mir.value=mir.texture;sky.mesh.position.copy(p);ren.shadowMap.autoUpdate=sh;for(const o of hid)o.visible=true;ren.setRenderTarget(null)}
export function draw(scene,cam){if(!Q.post){ren.setRenderTarget(null);ren.render(scene,cam);return}
  sizeRT();U.ip.value.copy(cam.projectionMatrixInverse);ren.setRenderTarget(A.rt);ren.render(scene,cam);U.iv.value.copy(cam.matrixWorld);U.cam.value.copy(cam.position);U.col.value=A.rt.texture;U.dep.value=A.rt.depthTexture;U.sun.value.copy(sky.u.sun.value);U.fogC.value.copy(sky.u.hor.value);U.sunC.value.copy(sky.sun.color);
  sv.copy(sky.u.sun.value).multiplyScalar(1000).add(cam.position).project(cam);const f=tg.set(0,0,-1).applyQuaternion(cam.quaternion).dot(sky.u.sun.value);U.sunV.value.set(sv.x*.5+.5,sv.y*.5+.5,f>0.05?Math.min(1,f*1.6):0);
  pass(A.ao,A.r1);U.ao.value=A.r1.texture;pass(A.gl,A.g1);A.bl.uniforms.t.value=A.g1.texture;A.bl.uniforms.d.value.set(1.6/A.g1.width,0);pass(A.bl,A.g2);A.bl.uniforms.t.value=A.g2.texture;A.bl.uniforms.d.value.set(0,1.6/A.g1.height);pass(A.bl,A.g1);U.gl.value=A.g1.texture;pass(A.out,null)}
