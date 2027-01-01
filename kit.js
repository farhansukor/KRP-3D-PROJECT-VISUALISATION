// Small helpers: merged geometry builder, procedural textures, materials, flowing bitumen
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const lerp=(a,b,k)=>a+(b-a)*k;
let seed=7;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

function tex(size,draw,repeat,srgb){
  const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(repeat)t.repeat.set(repeat,repeat);
  if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function speckle(g,n,base,vary,count,min,max){
  g.fillStyle=base;g.fillRect(0,0,n,n);
  for(let i=0;i<count;i++){const v=rnd();g.fillStyle=`rgba(${vary(v)})`;const r=min+rnd()*(max-min);g.beginPath();g.arc(rnd()*n,rnd()*n,r,0,7);g.fill()}
}
export const TX={
  concrete:tex(1024,(g,n)=>{speckle(g,n,'#8d8b86',v=>v>.5?`190,186,178,${.05}`:`60,58,55,${.05}`,2600,2,46);
    speckle2(g,n,5000,'40,38,36',.16,1.1);speckle2(g,n,4000,'215,210,200',.14,1);
    g.strokeStyle='rgba(35,33,31,.6)';g.lineWidth=3;g.strokeRect(0,0,n,n);
    for(let i=0;i<7;i++){const x=rnd()*n,y=rnd()*n,r=30+rnd()*90,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(18,15,13,.34)');q.addColorStop(1,'rgba(18,15,13,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}},1,true),
  asphalt:tex(1024,(g,n)=>{speckle(g,n,'#35353a',v=>v>.5?`95,95,98,.06`:`10,10,12,.08`,1500,4,60);speckle2(g,n,16000,'150,150,150',.2,1.3);speckle2(g,n,12000,'0,0,0',.35,1.4)},1,true),
  rock:tex(512,(g,n)=>{speckle(g,n,'#a59c8e',v=>v>.5?`205,196,180,.14`:`84,76,66,.15`,1400,3,34);speckle2(g,n,5000,'60,54,46',.28,1.6)},1,true),
  rough:tex(512,(g,n)=>{speckle(g,n,'#8a8a8a',v=>v>.5?`255,255,255,.05`:`0,0,0,.05`,1500,3,60);speckle2(g,n,3000,'255,255,255',.08,1)},1),
  puff:tex(128,(g,n)=>{const q=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(.5,'rgba(255,255,255,.18)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,n,n)}),
};
function speckle2(g,n,c,rgb,a,r){g.fillStyle=`rgba(${rgb},${a})`;for(let i=0;i<c;i++){const s=.4+rnd()*r;g.fillRect(rnd()*n,rnd()*n,s*1.6,s*1.6)}}

const std=(color,metalness,roughness,o={})=>new T.MeshStandardMaterial({color,metalness,roughness,...o});
export const M={
  steel:std('#b9bdc0',.9,.34),inner:std('#8d8f90',.75,.5,{side:2}),clad:std('#d3d8db',.95,.27,{side:2}),wool:std('#c8a24a',0,.95,{side:2}),
  frame:std('#3c434a',.6,.5),yellow:std('#e9a90f',.15,.42),green:std('#0f6b5d',.25,.42),blue:std('#1b62b4',.3,.36),valve:std('#1a5aa8',.35,.34),
  copper:std('#b8672f',.95,.3),white:std('#e6e8e8',.1,.42),red:std('#c62b20',.2,.4),pit:std('#a63324',.25,.5,{side:2}),dark:std('#1c1f22',.5,.5),hv:std('#c9cccf',.85,.3),
  bitA:std('#e08a1a',.55,.34),bitB:std('#7445ad',.55,.34),bitC:std('#16927e',.55,.34),ex:std('#8b9298',.8,.36),
  rubber:std('#121314',0,.82),glass:new T.MeshStandardMaterial({color:'#0d1a22',metalness:.6,roughness:.08}),chrome:std('#eef1f3',1,.12),
  box:std('#eceeed',.2,.44,{side:2}),box2:std('#1e4f87',.25,.44,{side:2}),cab:std('#f1f2f2',.25,.26),
  tank:std('#cfd4d7',.95,.25),concrete:std('#ffffff',0,.9,{map:TX.concrete}),asphalt:std('#ffffff',.02,.93,{map:TX.asphalt}),
  skin:std('#9a6a4c',0,.65),hivis:std('#ff6a13',0,.62,{emissive:'#ff5a00',emissiveIntensity:.13}),reflect:std('#eef3e8',.3,.25,{emissive:'#d9e6c8',emissiveIntensity:.25}),denim:std('#1f2c40',0,.85),helmet:std('#f4f4f2',.05,.28),
  lampR:std('#ff2a12',0,.4,{emissive:'#ff1a08',emissiveIntensity:1.4}),lampW:std('#fff6dd',0,.3,{emissive:'#ffe3a8',emissiveIntensity:2.4}),
  paint:std('#f2c318',0,.7),paintW:std('#e9e9e4',0,.75),leaf:std('#2f4a23',0,.95),leaf2:std('#496a2c',0,.95),bark:std('#4a3a2b',0,.95),
  rock:std('#ffffff',0,.97,{map:TX.rock}),agg:std('#9b958b',0,.97,{map:TX.rock}),sand:std('#b59a6a',0,.97,{map:TX.rock}),
};
for(const k of['steel','clad','tank','ex','bitA','bitB','bitC','box','box2','cab','red','pit','blue'])M[k].roughnessMap=null;

// --- merged builder -------------------------------------------------------
export class Kit{
  constructor(){this.b=new Map();this.g='static'}
  add(geo,mat,p=[0,0,0],r=[0,0,0],s=[1,1,1]){
    let g=geo.index?geo.toNonIndexed():geo.clone();
    for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),V(...(typeof s==='number'?[s,s,s]:s))));
    const k=this.g+'|'+mat;if(!this.b.has(k))this.b.set(k,[]);this.b.get(k).push(g);return this}
  box(w,h,d,mat,p,r,rad=0){return this.add(rad?new RoundedBoxGeometry(w,h,d,3,rad):new T.BoxGeometry(w,h,d),mat,p,r)}
  cyl(r,h,mat,p,rot,r2=r,n=24){return this.add(new T.CylinderGeometry(r2,r,h,n),mat,p,rot)}
  rod(a,b,r,mat,n=12){const A=V(...a),B=V(...b),d=B.clone().sub(A),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),e=new T.Euler().setFromQuaternion(q),m=A.add(B).multiplyScalar(.5);
    return this.cyl(r,d.length(),mat,m.toArray(),[e.x,e.y,e.z],r,n)}
  pipe(pts,r,mat,bend=.3){return this.add(new T.TubeGeometry(path(pts,bend),Math.max(8,pts.length*16),r,14),mat)}
  build(parent,shadow=true){const out={};
    for(const[k,l]of this.b){const[g,m]=k.split('|');const mesh=new T.Mesh(mergeGeometries(l),M[m]||m);mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.name=k;
      if(!out[g]){out[g]=new T.Group();out[g].name=g;parent.add(out[g])}out[g].add(mesh)}
    this.b.clear();return out}
}
// rounded polyline
export function path(pts,bend=.3){
  if(bend<0)return new T.CatmullRomCurve3(pts.map(p=>V(...p)));
  const P=pts.map(p=>V(...p)),c=new T.CurvePath();let a=P[0];
  for(let i=1;i<P.length-1;i++){const p=P[i],u=P[i-1].clone().sub(p),v=P[i+1].clone().sub(p),k=Math.min(bend,u.length()*.48,v.length()*.48),s=p.clone().add(u.setLength(k)),t=p.clone().add(v.setLength(k));
    if(a.distanceTo(s)>1e-4)c.add(new T.LineCurve3(a,s));c.add(new T.QuadraticBezierCurve3(s,p,t));a=t}
  c.add(new T.LineCurve3(a,P[P.length-1]));return c}

// --- flowing bitumen ------------------------------------------------------
export const flowClock={value:0};
export function flowMat(len,speed=1.6,hue='#ff8a1e'){
  const m=new T.MeshStandardMaterial({color:'#140b06',metalness:.1,roughness:.16,side:2});
  m.userData.u={uT:flowClock,uA:{value:0},uB:{value:0},uLen:{value:len},uS:{value:speed},uG:{value:1},uC:{value:new T.Color(hue)}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vF;').replace('#include <begin_vertex>','#include <begin_vertex>\nvF=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vF;uniform float uT,uA,uB,uLen,uS,uG;uniform vec3 uC;')
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vF.x>uB||vF.x<uA)discard;')
      .replace('#include <emissivemap_fragment>',`float q=fract(vF.x*uLen*.55-uT*uS*.55);float pu=smoothstep(.0,.72,q)*smoothstep(1.,.86,q);
        float fr=uB<.999?exp(-(uB-vF.x)*uLen*1.6):0.;totalEmissiveRadiance+=uC*(.10+.95*pu+1.5*fr)*uG;`)};
  m.customProgramCacheKey=()=>'flow';return m}
export function flowTube(parent,pts,r,speed,bend=.3){
  const c=path(pts,bend),len=c.getLength(),me=new T.Mesh(new T.TubeGeometry(c,Math.ceil(len*5)+12,r,10),flowMat(len,speed));
  me.visible=false;parent.add(me);
  return{mesh:me,curve:c,len,u:me.material.userData.u,set(a,b,g=1){this.u.uA.value=a;this.u.uB.value=b;this.u.uG.value=g;me.visible=b-a>.0005}}}

// material fade for x-ray views
export function fade(mat,o){o=clamp(o);const t=o<.985;if(mat.transparent!==t){mat.transparent=t;mat.needsUpdate=true}mat.opacity=o;mat.depthWrite=!t}
