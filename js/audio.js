// Sounds: engines, horns and animals are cut from real recordings (sound.bin), speech is in voice.bin,
// small effects are generated live. Recordings and their authors are named in the Menu.
let A,out,fxo,nz,sir,on=true,skid,me,near,rain,B={},LP={},VF=null,vb=null;
const bin=async u=>{const b=await(await fetch(u)).arrayBuffer(),n=new DataView(b).getUint32(0,true);return[JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),b,4+n]};
const dec=(b,o,n)=>new Promise((ok,no)=>A.decodeAudioData(b.slice(o,o+n),ok,no));
export function start(){if(A){A.resume();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch{return}out=A.createGain();out.gain.value=on?.8:0;const cp=A.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;out.connect(cp);cp.connect(A.destination);
  const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;nz=b;const s=A.createBufferSource();s.buffer=b;s.loop=true;const sf=A.createBiquadFilter();sf.type='bandpass';sf.frequency.value=1150;sf.Q.value=1.6;const sg=A.createGain();sg.gain.value=0;s.connect(sf);sf.connect(sg);sg.connect(out);s.start();skid=sg;me=motor();near=motor();rain=motor();
  const so=A.createOscillator(),sgn=A.createGain();so.type='triangle';sgn.gain.value=0;so.connect(sgn);sgn.connect(out);so.start();sir={o:so,g:sgn};
  bin('sound.bin').then(async([h,b,o])=>{LP=h.loops;await Promise.all(Object.entries(h.f).map(async([k,[a,n]])=>{try{B[k]=await dec(b,o+a,n)}catch{}}))}).catch(()=>{});
  bin('voice.bin').then(([h,b,o])=>{VF=h.f;vb=[b,o]}).catch(()=>{})}
export const mute=v=>{on=!v;if(out)out.gain.value=on?.8:0;if(el)el.muted=v};
function motor(){const g=A.createGain(),f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=900;g.gain.value=0;f.connect(g);g.connect(out);return{g,f,s:null,id:null}}
// one recorded loop, played faster as the revs climb. a: lowest and highest speed, g: gears, v: loudness
const F={hatch:[.85,2.1,5,.8],sedan:[.85,2.1,5,.9],suv:[.8,1.9,5,.85],thar:[.75,1.65,5,.8],police:[.85,1.9,5,.7],auto:[.8,1.75,4,.75],erick:[.6,2,1,.35],bike:[.8,2,5,.9],scooter:[.8,1.8,1,.7],bus:[.75,1.6,5,.95],truck:[.7,1.5,5,.85],tractor:[.65,1.35,3,.9],heli:[.9,1.12,1,.8],plane:[.75,1.35,1,.9],rain:[1,1,1,1]};
function run(m,id,sp,vmax,gas,vol,k0){const T=A.currentTime;if(!id||!B[id]){m.g.gain.setTargetAtTime(0,T,.12);if(!id&&m.s&&m.id){const s=m.s;s.stop(T+.8);m.s=null;m.id=null}return}
  if(m.id!==id){if(m.s)m.s.stop(T+.05);const s=A.createBufferSource();s.buffer=B[id];s.loop=true;s.loopStart=LP[id][0];s.loopEnd=LP[id][1];s.connect(m.f);s.start(0,LP[id][0]);m.s=s;m.id=id;m.r=.8}
  const c=F[id],n=Math.min(1,sp/vmax),k=n*c[2],g=Math.min(c[2]-1,k|0),r=c[2]===1?Math.max(n,gas*.15):g===0?k*.85:.35+.6*(k-g);
  m.s.playbackRate.setTargetAtTime(c[0]+(c[1]-c[0])*Math.min(1,r*.92+gas*.08),T,.11);m.f.frequency.setTargetAtTime(k0||650+gas*900+n*1100,T,.15);m.g.gain.setTargetAtTime(c[3]*(.26+.1*n+gas*.14)*vol,T,.12)}
let gr=0,duck=1;
export function engine(id,sp,vmax,gas,slip,t){if(!A)return;const T=A.currentTime,v=src||el&&!el.paused?.6:1;run(me,id,sp,vmax,gas,v);if(!id){skid.gain.setTargetAtTime(0,T,.1);return}
  const c=F[id]||F.hatch,g=Math.min(c[2]-1,sp/vmax*c[2]|0);if(g<gr&&/bus|truck/.test(id)&&sp<4)play('hiss',.25);gr=g;skid.gain.setTargetAtTime(slip>.4?.075:0,T,.08)}
// the closest other vehicle
export function passing(id,sp,vmax,d){if(A)run(near,d<34?id:null,sp,vmax,.15,.6*Math.pow(1-d/34,2))}
export const rainfall=v=>{if(A)run(rain,v>0?'rain':null,0,1,0,v*1.3,5200)};
export function play(k,vol=1,rate=1){if(!A||!B[k])return;const s=A.createBufferSource(),g=A.createGain();s.buffer=B[k];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);g.connect(out);s.start();return s}
export function siren(d,t){if(!A)return;sir.g.gain.setTargetAtTime(d<140?.07*(1-d/140):0,A.currentTime,.1);sir.o.frequency.value=780+320*Math.sin(t*4.5)}
export function noise(dur,freq,vol,type='lowpass'){if(!A)return;const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain(),T=A.currentTime;s.buffer=nz;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol*.6,T);g.gain.exponentialRampToValueAtTime(.001,T+dur);s.connect(f);f.connect(g);g.connect(out);s.start(T,Math.random());s.stop(T+dur)}
export function tone(fr,dur,vol=.12,type='square',when=0){if(!A)return;const o=A.createOscillator(),g=A.createGain(),T=A.currentTime+when;o.type=type;o.frequency.value=fr;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol*.6,T+.012);g.gain.setValueAtTime(vol*.6,T+dur*.8);g.gain.linearRampToValueAtTime(0,T+dur);o.connect(g);g.connect(out);o.start(T);o.stop(T+dur+.02)}
export const crash=k=>{noise(.35,500+k*50,Math.min(.8,k*.05));if(k>6)noise(.7,2600,.12,'highpass')};
let hn=null;export function horn(id,vol=1){if(vol===1){try{hn?.stop()}catch{}}const s=play('h_'+id,.75*vol);if(vol===1)hn=s;if(!s&&id!=='heli'&&id!=='plane'){tone(415,.38,.08*vol,'sawtooth');tone(523,.38,.07*vol,'sawtooth')}}
export function animal(k,vol=1){if(k==='dog')play(Math.random()<.5?'a_dog':'a_dog2',.5*vol,.92+Math.random()*.2);else play('a_'+k,.6*vol,k==='buffalo'?.82:.94+Math.random()*.1)}
export const train=v=>play('h_train',v);
// speech
let vo=true,sp0=null,cache=new Map();export const voice=v=>{vo=v;if(!v)hush()};export const hush=()=>{try{sp0?.stop()}catch{}sp0=null};
export async function speak(text,who='m',vol=1){if(!on||!vo||!VF||!A)return 0;const k=who+'|'+text,e=VF[k]||VF['m|'+text]||VF['f|'+text]||VF['t|'+text]||VF['b|'+text];if(!e)return 0;let b=cache.get(k);if(!b){try{b=await dec(vb[0],vb[1]+e[0],e[1])}catch{return 0}cache.set(k,b);if(cache.size>14)cache.delete(cache.keys().next().value)}hush();const s=A.createBufferSource(),g=A.createGain();s.buffer=b;g.gain.value=1.1*vol;s.connect(g);g.connect(out);s.start();sp0=s;return b.duration}
// songs in the vehicle: three of our own, or files from the phone
export const SONGS=[['Desi Thaath','song1.mp3'],['Ragni','song2.mp3'],['Kaali Thar','song3.mp3']];
let el=null,src=null,sg=null,tok=0,mine=[];export let nowSong=null;
export function stopSong(){tok++;nowSong=null;try{src?.stop()}catch{}src=null;if(el){el.pause();URL.revokeObjectURL(el.src);el=null}}
export const mySongs=()=>mine;export const addSongs=f=>{mine.push(...f)};
async function buf(ab,t,loop,next){const b=await new Promise((ok,no)=>A.decodeAudioData(ab,ok,no));if(t!==tok)return;src=A.createBufferSource();sg||=(()=>{const g=A.createGain();g.gain.value=.5;g.connect(out);return g})();src.buffer=b;src.loop=loop;src.onended=()=>{if(t===tok&&!loop)next()};src.connect(sg);src.start()}
export async function song(i){stopSong();if(!A)return;const t=tok;nowSong=i;try{if(i<SONGS.length){await buf(await(await fetch(SONGS[i][1])).arrayBuffer(),t,true)}else{const f=mine[i-SONGS.length];if(!f){nowSong=null;return}const nx=()=>song(SONGS.length+(i-SONGS.length+1)%mine.length);const a=new Audio(URL.createObjectURL(f));a.volume=.6;a.muted=!on;a.onended=nx;el=a;try{await a.play()}catch{if(t!==tok)return;el=null;await buf(await f.arrayBuffer(),t,false,nx)}}}catch{if(t===tok)nowSong=null}}
export const pauseSong=p=>{if(el){if(p)el.pause();else el.play().catch(()=>{})}if(sg)sg.gain.value=p?0:.5};
export const good=()=>[523,659,784,1046].forEach((f,i)=>tone(f,.16,.1,'triangle',i*.09)),tick=()=>tone(880,.07,.08,'triangle'),bad=()=>[330,262,196].forEach((f,i)=>tone(f,.22,.1,'triangle',i*.17));
