// Rain and winter fog.
import * as THREE from '../vendor/three.module.js';
import {uniforms} from './geom.js';
import {sky} from './world.js';
import {lerp} from './data.js';
let rn,u,wet=0,fogv=0;
export function initWeather(scene){const N=1100,p=new Float32Array(N*6),e=new Float32Array(N*2);for(let i=0;i<N;i++){const x=Math.random(),y=Math.random(),z=Math.random();p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('end',new THREE.BufferAttribute(e,1));
  u={t:{value:0},c:{value:new THREE.Vector3()},a:{value:0}};rn=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'attribute float end;uniform float t;uniform vec3 c;varying float k;void main(){vec3 B=vec3(26.,16.,26.),p=position*B;p.y-=t*17.;p.x+=t*1.6;p=mod(p-c,B)-B*.5+c;p.y+=end*.55;p.x-=end*.05;k=end;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float a;varying float k;void main(){gl_FragColor=vec4(.75,.8,.86,a*(.1+.32*k));}'}));rn.frustumCulled=false;rn.visible=false;rn.renderOrder=20;scene.add(rn)}
const gray=new THREE.Color();
// kind: saaf, baarish or kohra. Runs after the time of day has set the light
export function weather(kind,dt,cam,scene){wet=lerp(wet,kind==='baarish'?1:0,1-Math.exp(-dt*.7));fogv=lerp(fogv,kind==='kohra'?1:0,1-Math.exp(-dt*.7));uniforms.wet.value=wet<.02?0:wet;const day=1-(sky.night||0),d=Math.max(wet*.75,fogv*.8);
  sky.u.wx.value=Math.max(wet*.9,fogv*.97);
  if(d>.01){sky.sun.intensity*=1-d*.8;sky.hemi.intensity*=1+d*.25;sky.u.lum.value*=1-d*.35;gray.setRGB(.5*day+.03,.54*day+.035,.58*day+.05);scene.fog.color.lerp(gray,d*.85);sky.u.hor.value.lerp(gray,d*.85);sky.u.top.value.lerp(gray,d*.8);scene.fog.far=lerp(scene.fog.far,fogv>wet?150:430,Math.max(fogv,wet*.8));scene.fog.near=lerp(scene.fog.near,fogv>wet?6:60,Math.max(fogv,wet*.8))}
  rn.visible=wet>.03;if(rn.visible){u.t.value+=dt;u.c.value.copy(cam.position);u.a.value=wet}return{wet,fog:fogv}}
