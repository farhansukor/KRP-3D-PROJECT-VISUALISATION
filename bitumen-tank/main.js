import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {V,clamp,smooth,lerp} from './kit.js';
import {buildWorld} from './world.js';
import {rig} from './rig.js';
import {LEN,CH,CAP,camAt,stateAt,peopleAt} from './film.js';
import {makeExplore} from './explore.js';
import {sound} from './sound.js';

const $=i=>document.getElementById(i),qs=new URLSearchParams(location.search);
const touch=matchMedia('(pointer:coarse)').matches;let low=touch||qs.has('low');if(qs.has('high'))low=false;
const canvas=$('c'),R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
R.localClippingEnabled=true;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.98;
let pr=Math.min(devicePixelRatio||1,low?1.35:1.75);R.setPixelRatio(pr);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.05,2600);scene.fog=new T.FogExp2('#cdb79d',.0021);

/* ---- late afternoon light ---- */
const sunDir=V().setFromSphericalCoords(1,T.MathUtils.degToRad(90-21),T.MathUtils.degToRad(52));
const sky=new Sky();sky.scale.setScalar(2400);{const u=sky.material.uniforms;u.turbidity.value=5.5;u.rayleigh.value=1.5;u.mieCoefficient.value=.0045;u.mieDirectionalG.value=.86;u.sunPosition.value.copy(sunDir)}
{const e=new T.Scene(),s=new Sky();s.scale.setScalar(900);for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])s.material.uniforms[k].value=sky.material.uniforms[k].value;s.material.uniforms.sunPosition.value.copy(sunDir);s.material.uniforms.mieCoefficient.value=.003;e.add(s);
  const g=new T.Mesh(new T.CircleGeometry(900,40),new T.MeshBasicMaterial({color:'#5d5144'}));g.rotation.x=-Math.PI/2;g.position.y=-3;e.add(g);
  const P=new T.PMREMGenerator(R);scene.environment=P.fromScene(e,.01).texture;scene.environmentIntensity=.72}
scene.add(sky);sky.material.fragmentShader=sky.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );','gl_FragColor = vec4( min(retColor*.62,vec3(3.)), 1.0 );');
const sun=new T.DirectionalLight('#ffd9a8',4.1);sun.castShadow=true;const sz=low?1536:3072;sun.shadow.mapSize.set(sz,sz);sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun,sun.target);scene.add(new T.HemisphereLight('#bcd0ea','#6e5a45',.85));
function shadowBox(c,s){const o=sun.shadow.camera;if(Math.abs(o.right-s)>.5){o.left=-s;o.right=s;o.top=s;o.bottom=-s;o.near=1;o.far=190;o.updateProjectionMatrix()}const q=s*2/sz*4;sun.target.position.set(Math.round(c.x/q)*q,Math.round(c.y/q)*q,Math.round(c.z/q)*q);sun.position.copy(sun.target.position).addScaledVector(sunDir,90)}

/* ---- picture finishing ---- */
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:low?2:4}),comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(scene,cam));
let ao=null;if(!low&&!qs.has('noao')){ao=new GTAOPass(scene,cam,4,4);ao.updateGtaoMaterial({radius:.55,distanceExponent:1.4,thickness:1,scale:1.1,samples:12});ao.blendIntensity=.85;comp.addPass(ao)}
const bloom=new UnrealBloomPass(new T.Vector2(4,4),.2,.5,1.35);comp.addPass(bloom);comp.addPass(new OutputPass());
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},k:{value:1},f:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float t,k,f;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*.006*k;vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,c*vec3(1.05,1.,.93),smoothstep(.3,.9,l)*.7*k);c=mix(c,c*vec3(.92,1.,1.07),(1.-smoothstep(0.,.4,l))*.6*k);c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.24);c*=1.-r*.62*k;c+=(h(v*917.+fract(t)*7.)-.5)*.022*k;gl_FragColor=vec4(c*(1.-f),1.);}`});comp.addPass(grade);

const PE=[['w1',1.5,6.5,-2.6,'idle'],['w2',8.75,2.95,-2,'clasp'],['w3',21,-9,.6,'idle']];
// in the walk-through the crew stand at their posts and look at you when you come near
const E4=c=>PE.forEach(([n,x,z,r,m],i)=>{const w=W[n],d=Math.hypot(cam.position.x-x,cam.position.z-z);w.tool(null);w.g.visible=true;w.g.position.set(x,0,z);w.g.rotation.y=r;w.pose(m,c+i*2,1,d<5&&cam.position.y<4?{face:cam.position}:{})});
let W,ex,S,mode='intro',t=0,play=false,last=0,clock=0,peoplePose=0;const drag={y:0,p:0,z:1,on:false,rel:0};
const orbit=new OrbitControls(cam,canvas);orbit.enabled=false;orbit.enableDamping=true;orbit.maxPolarAngle=1.55;orbit.minDistance=.6;orbit.maxDistance=120;orbit.screenSpacePanning=true;
const snd=sound();

/* ---- interface ---- */
const ui={last:'',say(m){$('toast').textContent=m;$('toast').classList.add('on');clearTimeout(ui.h);ui.h=setTimeout(()=>$('toast').classList.remove('on'),4200)},
  prompt(p){const s=p?p.n+'|'+p.d:'';if(s==ui.last)return;ui.last=s;$('use').hidden=!p;$('dot').classList.toggle('hit',!!p);if(p){$('usen').textContent=p.n;$('used').textContent=p.d}},click(){snd.clank()}};
$('chap').replaceChildren(...CH.map(([s,n],i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{t=s+.05;play=true;if(mode!='free')go('film');sync()};return b}));
$('ticks').replaceChildren(...CH.slice(1).map(([s])=>{const e=document.createElement('i');e.style.left=s/LEN*100+'%';return e}));
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
let cap=-1,chap=-1;
function sync(force){const sk=$('seek');if(document.activeElement!==sk||force)sk.value=t;$('fill').style.width=t/LEN*100+'%';$('time').textContent=fmt(t)+' / '+fmt(LEN);$('play').textContent=play?'Pause':'Play';
  const kg=$('kg');kg.hidden=!(t>151&&t<174);if(!kg.hidden)kg.textContent='Weigher '+Math.round(stateAt(t).weigh*180)+' kg';
  const c=CAP.findIndex(a=>t>=a[0]&&t<a[1]);if(c!==cap){cap=c;const el=$('cap');el.classList.remove('on');if(c>=0){const a=CAP[c];setTimeout(()=>{if(cap!==c)return;$('capt').textContent=a[2];$('capd').textContent=a[3];el.classList.toggle('big',!!a[4]);el.classList.add('on')},140)}}
  let h=0;CH.forEach((a,i)=>{if(t>=a[0])h=i});if(h!==chap){chap=h;[...$('chap').children].forEach((b,i)=>{b.setAttribute('aria-current',i==h);if(i==h&&mode!='intro'){const p=$('chap');p.scrollTo({left:b.offsetLeft-p.clientWidth/2+b.clientWidth/2,behavior:'smooth'})}})}}
function go(m){if(m=='explore'&&!ex)return;const was=mode;mode=m;document.body.dataset.mode=m;orbit.enabled=m=='free';drag.y=drag.p=0;drag.z=1;if(m!='explore'&&document.pointerLockElement)document.exitPointerLock();
  if(m=='free'){const c=camAt(t);orbit.target.set(...(was=='explore'?[0,4,0]:c.q));if(was=='explore')cam.position.set(12,9,16);cam.fov=fit(42);cam.near=.05;cam.updateProjectionMatrix();orbit.update()}
  if(m=='explore'){play=false;ex.start();if(!touch)lock()}else ui.prompt(null);for(const b of document.querySelectorAll('[data-go]'))b.setAttribute('aria-pressed',b.dataset.go==m);sync(true);size()}
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>{snd.start();const m=b.dataset.go;if(m=='film'){if(mode=='intro'||t>=LEN-.2)t=0;play=true}if(m=='free'&&mode=='intro'){t=216;play=false}go(m)};
$('play').onclick=()=>{if(t>=LEN-.05)t=0;play=!play;sync()};$('seek').max=LEN;$('seek').oninput=e=>{t=+e.target.value;cap=-2;sync()};
$('snd').onclick=()=>{$('snd').textContent=snd.toggle()?'Sound on':'Sound off'};
$('full').onclick=()=>{const e=document.documentElement;if(document.fullscreenElement)document.exitFullscreen();else e.requestFullscreen?.().catch(()=>ui.say('Full screen is not available here.'))};
$('xr').onclick=()=>$('xr').setAttribute('aria-pressed',!!ex.toggleX());$('usebtn').onclick=()=>ex.use();
if(innerWidth<700)$('tasks').open=false;
$('warp').addEventListener('toggle',()=>{if($('warp').open&&innerWidth<700)$('tasks').open=false});
for(const b of document.querySelectorAll('[data-warp]'))b.onclick=()=>{ex.warp(b.dataset.warp);b.closest('details').open=false};
const lock=()=>{try{const p=canvas.requestPointerLock?.();p?.catch?.(()=>{})}catch(e){}};
addEventListener('keydown',e=>{if(e.target.matches('input')&&e.code!='Space')return;if(mode=='explore'){ex.key[e.code]=1;if(e.code=='KeyE'||e.code=='Enter')ex.use();if(e.code=='KeyX')$('xr').click();if(/Arrow|Space/.test(e.code))e.preventDefault()}else if(e.code=='Space'&&mode!='intro'){e.preventDefault();$('play').click()}else if(e.code=='ArrowRight'){t=Math.min(LEN,t+5);sync()}else if(e.code=='ArrowLeft'){t=Math.max(0,t-5);sync()}});
addEventListener('keyup',e=>{if(ex)ex.key[e.code]=0});addEventListener('blur',()=>{if(ex)for(const k in ex.key)ex.key[k]=0});
/* dragging: look around in the film, or turn the head on foot */
const pts=new Map();
canvas.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);if(mode=='explore'&&e.pointerType=='mouse'&&!document.pointerLockElement)lock();if(mode=='film'){drag.on=true}});
addEventListener('pointerup',e=>{pts.delete(e.pointerId);if(!pts.size){drag.on=false;drag.rel=clock}});addEventListener('pointercancel',e=>{pts.delete(e.pointerId);drag.on=false});
addEventListener('pointermove',e=>{if(mode=='explore'&&document.pointerLockElement){ex.look(e.movementX*.0023,e.movementY*.0023);return}const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
  if(mode=='film'){if(pts.size==2){const o=[...pts.entries()].find(a=>a[0]!=e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);drag.z=clamp(drag.z*a/b,.45,2.4)}else{drag.y-=dx*.006;drag.p=clamp(drag.p+dy*.005,-1.1,1.1)}}else if(mode=='explore')ex.look(dx*.0052,dy*.0046);p[0]=e.clientX;p[1]=e.clientY});
canvas.addEventListener('wheel',e=>{if(mode=='film'){drag.z=clamp(drag.z*(1+e.deltaY*.0011),.45,2.4);drag.rel=clock;e.preventDefault()}},{passive:false});
{const j=$('joy'),n=$('nub');let id=null;const mvj=e=>{const r=j.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1,l=Math.max(1,Math.hypot(x,y));ex.mv.x=x/l;ex.mv.y=-y/l;ex.run=Math.hypot(x,y)>1.25;n.style.transform=`translate(${x/l*34}px,${y/l*34}px)`};
 j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);mvj(e);e.stopPropagation()});j.addEventListener('pointermove',e=>{if(e.pointerId==id){mvj(e);e.stopPropagation()}});const up=()=>{id=null;if(ex)ex.mv.x=ex.mv.y=0;n.style.transform=''};j.addEventListener('pointerup',up);j.addEventListener('pointercancel',up)}

/* ---- size and loop ---- */
const fit=f=>{const a=cam.aspect,g=1.55;if(a>=g)return f;return Math.min(84,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(f/2))*Math.pow(g/a,.78))))};
function size(){const w=innerWidth,h=innerHeight;cam.aspect=w/h;if(mode=='explore')cam.fov=w<h?78:68;cam.updateProjectionMatrix();R.setPixelRatio(pr);R.setSize(w,h);comp.setPixelRatio(pr);comp.setSize(w,h)}
addEventListener('resize',size);
const sph=new T.Spherical(),tgt=V(),off=V();let slow=0,frames=0,acc=0;
function frame(dt){
  clock+=dt;let focus,box=24;
  if(mode=='film'||mode=='intro'||mode=='free'){
    if(play){t=Math.min(LEN,t+dt);if(t>=LEN){play=false;if(mode=='film')$('end').classList.add('on')}}if(t<LEN)$('end').classList.remove('on');
    const ft=mode=='intro'?214+4*Math.sin(clock*.08):t;S=stateAt(ft);rig(W,S,play||mode=='intro'?dt:0,play?t+1e3:clock+1e3+t);peopleAt(W,ft+(play?0:0));
    if(mode!='free'){const c=camAt(ft);tgt.set(...c.q);off.set(...c.p).sub(tgt);if(!drag.on&&clock-drag.rel>2.2){const k=Math.exp(-dt*1.6);drag.y*=k;drag.p*=k;drag.z=lerp(1,drag.z,k)}
      sph.setFromVector3(off);sph.theta+=drag.y;sph.phi=clamp(sph.phi-drag.p,.06,1.66);sph.radius*=drag.z;off.setFromSpherical(sph);cam.position.copy(tgt).add(off);const hs=Math.min(1,sph.radius*.004);cam.position.x+=Math.sin(clock*.9)*hs*.25;cam.position.y=Math.max(.35,cam.position.y+Math.sin(clock*1.3)*hs*.2);cam.lookAt(tgt);cam.fov=fit(c.fov);cam.updateProjectionMatrix();
      const fo=mode=='film'?Math.max(c.first?0:1-smooth(c.cut/.32),t<1.4?1-t/1.4:0):0;grade.uniforms.f.value=fo;focus=tgt;box=clamp(off.length()*1.05,10,48)}
    else{orbit.update();grade.uniforms.f.value=0;focus=orbit.target;box=clamp(cam.position.distanceTo(orbit.target)*1.1,10,48)}
    sync()}
  else{S=ex.tick(dt,clock);rig(W,S,dt,clock+1e3);E4(clock);grade.uniforms.f.value=0;focus=cam.position;box=26;
    acc+=dt;if(acc>.25){acc=0;$('stat').replaceChildren(...ex.readout().map(([a,b])=>{const d=document.createElement('div'),x=document.createElement('span'),y=document.createElement('b');x.textContent=a;y.textContent=b;d.append(x,y);return d}));$('todo').replaceChildren(...ex.tasks().map(([a,b])=>{const d=document.createElement('li');d.textContent=a;if(b)d.className='ok';return d}))}}
  shadowBox(focus,box);grade.uniforms.t.value=clock;grade.uniforms.k.value=mode=='explore'?.55:1;snd.update(S,cam.position,dt,mode);
  comp.render()}
function loop(n){requestAnimationFrame(loop);if(document.hidden)return;const raw=(n-last)/1000;last=n;const dt=Math.min(mode=='film'?.25:.05,raw);frame(dt);
  // drop resolution on slow devices
  if(raw<1){slow=slow*.92+raw*.08;if(++frames>45){frames=0;if(slow>.045&&pr>.65){pr=Math.max(.65,pr*.8);size();if(ao&&pr<1.1){ao.enabled=false}}}}}

(async()=>{try{
  if(!qs.has('t'))await new Promise(r=>setTimeout(r,30));const bar=x=>{$('bar').style.width=x*100+'%'};bar(.12);
  W=await buildWorld(scene,low,bar);W.inLamp=new T.PointLight('#ffe2b8',0,9,1.5);W.inLamp.position.set(.3,3.4,-.2);W.plLamp=new T.PointLight('#fff0d6',0,10,1.6);W.plLamp.position.set(28.4,10.05,-11.7);W.plLamp2=new T.PointLight('#ffe7c4',0,12,1.6);W.plLamp2.position.set(31.8,7.2,-10.9);scene.add(W.inLamp,W.plLamp,W.plLamp2);
  ex=makeExplore(W,cam,ui);S=stateAt(0);size();
  window.__film={shot(tt,o={}){t=tt;play=false;mode='film';document.body.dataset.mode='film';clock=tt;frame(.016);frame(.016);return[...cam.position.toArray(),R.info.render.calls,R.info.render.triangles]},ex,go,cam,frame,W,scene,R,get S(){return S}};
  document.body.dataset.mode='intro';document.body.classList.add('ready');if(qs.has('t'))return;requestAnimationFrame(n=>{last=n;loop(n)})
}catch(e){console.error(e);$('load').textContent='The 3D view could not start on this device. Try a recent Chrome or Safari, or a computer.'}})();
