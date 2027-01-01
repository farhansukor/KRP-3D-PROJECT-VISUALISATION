// Turns one plain state object S into what you see. The film and the walk-through both drive S.
import * as T from 'three';
import {M,V,fade,clamp,smooth,lerp,flowClock} from './kit.js';
import {PL} from './world.js';
const PI=Math.PI,D=PI/180;
export const blank=()=>({m1:0,m2:0,gate:0,hdoor:0,pdoor:0,pitLid:0,cut:0,xPipe:0,xPlant:0,xTanks:0,xTk:0,xPit:0,tkx:60,hose:0,tkLevel:1,pit:.06,vt:0,tl:[.62,.55,.7,.48,.66,.58],
  f:{},v3:0,v4:0,tv:[0,0,0,0,0,0],p1:0,p2:0,agit:0,heat:0,way:0,weigh:0,mix:0,agg:0,batch:0,drop:0,load:0,truck:34,inLight:0,plLight:0,film1:0,film2:0,steam:{stack:1}});
let agA=0,mixA=0;
const wheelSpin=(w,v)=>{w.rotation.x=v*PI*5};
export function rig(W,S,dt,t){
  const p=W.parts;flowClock.value=t;
  // manhole M1: bolts out, cover off to the side; roof hatch M2; doors
  const b=clamp(S.m1/.3),c=clamp((S.m1-.3)/.7),o=[-.707,.707],tn=[.707,.707],out=.4*smooth(c/.32)-.06*smooth((c-.72)/.28),sd=.8*smooth((c-.3)/.45),dn=1.08*smooth((c-.5)/.5);
  p.m1cover.position.set(-1.11+o[0]*out+tn[0]*sd,1.5-dn,1.11+o[1]*out+tn[1]*sd);p.m1bolts.position.set(-1.11+o[0]*.3*smooth(b),1.5,1.11+o[1]*.3*smooth(b));p.m1bolts.visible=b<.96;
  p.m2lid.rotation.z=S.m2*105*D;p.gate.rotation.y=-S.gate*85*D;p.hdoors0.rotation.y=-S.hdoor*108*D;p.hdoors1.rotation.y=S.hdoor*108*D;p.pitlid0.rotation.z=S.pitLid*108*D;W.pdoor.rotation.y=S.pdoor*100*D;
  p.v3wheel.rotation.y=S.v3*PI*5;p.v4wheel.rotation.x=S.v4*PI*5;S.tv.forEach((v,i)=>{wheelSpin(W.tValve[i][0],v);wheelSpin(W.tValve[i][1],v)});
  // cutaway wedge through the wall of VT1, angles measured as on the drawing (0 = heater side)
  const mid=4,hw=46*smooth(S.cut),a0=(mid-hw)*D,a1=(mid+hw)*D,on=hw>.3;
  W.clip[0].normal.set(Math.sin(a0),0,Math.cos(a0));W.clip[1].normal.set(-Math.sin(a1),0,-Math.cos(a1));W.clip[0].constant=W.clip[1].constant=on?0:1e3;
  W.vt.faces[0].rotation.y=a0;W.vt.faces[1].rotation.y=a1;W.vt.faces.forEach(f=>f.visible=on);
  const L=S.vt;W.vt.g.visible=L>.015;W.vt.g.scale.y=Math.max(L,.01);W.vt.g.position.y=.002;
  W.films.forEach((f,i)=>{const s=i?S.film2:S.film1;f.visible=s>.01&&L<8.55;const top=8.72,h=Math.max(.05,(top-L)*1);f.scale.y=h;f.position.y=top-h/2;f.material.userData.u.uB.value=s;f.material.userData.u.uLen.value=h;f.material.userData.u.uG.value=.55});
  agA+=dt*S.agit*6.2;p.agit.rotation.y=agA;M.hot.emissiveIntensity=S.heat*.8;M.sleeve.emissiveIntensity=S.heat*.13;
  W.inLamp.intensity=S.inLight*7;W.plLamp.intensity=S.plLight*13;W.plLamp2.intensity=S.plLight*9;
  // x-ray
  const xp=lerp(1,.13,S.xPipe);for(const k of['bitA','bitB','bitC','xsteel','ex'])fade(M[k],xp);
  const xl=lerp(1,.012,S.xPlant);for(const k of['pbox','pbox2'])fade(M[k],xl);fade(M.pframe,lerp(1,.5,S.xPlant));
  for(const g of['plant','pdrum'])W.groups[g]?.children.forEach(m=>m.castShadow=S.xPlant<.4);
  fade(M.ttank,lerp(1,.16,S.xTanks));fade(M.tkr,lerp(1,.2,S.xTk));fade(M.xpit,lerp(1,.1,S.xPit));
  // tanker, hose, pit
  W.tanker.position.x=S.tkx;W.hose.visible=S.hose>.5;W.tankerLiquid.scale.y=Math.max(.02,1);W.tankerLiquid.visible=S.xTk>.03&&S.tkLevel>.02;W.tankerLiquid.scale.set(1,Math.max(.05,S.tkLevel),1);W.tankerLiquid.position.y=2.16-.94*(1-S.tkLevel);
  const h=Math.max(.01,S.pit*.97);W.pitLiquid.scale.y=h;W.pitLiquid.position.set(5.5,.008+h/2,0);
  const pr=S.f.hose?S.f.hose[1]:0;W.pour.visible=pr>.98&&S.pit<.9;const y0=.94,y1=h;W.pour.scale.y=Math.max(.05,y0-y1);W.pour.position.y=(y0+y1)/2;
  // liquids in T1 to T6
  W.tLiquid.forEach((q,i)=>{q.visible=S.xTanks>.03;q.scale.y=lerp(.72,1,S.tl[i]);q.position.y=2.15-1.12*(1-q.scale.y)});
  // flows
  for(const k in W.flows){if(Array.isArray(W.flows[k]))W.flows[k].forEach((f,i)=>{const r=(S.f[k]||[])[i]||[0,0];f.set(r[0],r[1])});else{const r=S.f[k]||[0,0];W.flows[k].set(r[0],r[1],r[2]??1)}}
  // 3-way valve, weigher, mixer
  W.ball.rotation.y=PI*(1-smooth(S.way));const bo=S.f.dis&&S.f.dis[1]>.995;W.ballFlow.visible=!!bo;
  const q=S.weigh;W.hopCone.visible=q>.02;W.hopCone.scale.setScalar(1);W.hopCone.scale.y=clamp(q/.25,.05);W.hopCone.position.y=7.89+.17*W.hopCone.scale.y;const u=clamp((q-.25)/.75);W.hopLiquid.visible=u>.01;W.hopLiquid.scale.y=Math.max(.02,u);W.hopLiquid.position.y=8.235+.29*Math.max(.02,u);
  mixA+=dt*S.mix*5;W.shafts[0].rotation.x=mixA;W.shafts[1].rotation.x=-mixA;W.mix.visible=S.batch>.03;W.mix.scale.y=Math.max(.05,S.batch);W.mix.position.y=5.16+.27*S.batch;M.mixm.color.setRGB(lerp(.3,.016,S.dark||0),lerp(.27,.013,S.dark||0),lerp(.23,.01,S.dark||0));
  const A=W.agg;A.visible=S.agg>.02||S.drop>.02;if(A.visible){const m=W._m??=new T.Matrix4(),e=S.drop>.02;A.material=e?M.mixb:M.agg;A.userData.r.forEach((r,i)=>{const k=(r[0]+t*(e?1.5:1.25))%1,y=e?lerp(4.9,2.1,k*k):lerp(8.05,5.9,k*k);m.makeTranslation(31.2+(e?0:lerp(1.3,0,k))+(r[1]-.5)*.8,y,-13+(r[2]-.5)*(e?.9:.7));if(r[3]>Math.max(S.agg,S.drop))m.makeTranslation(0,-9,0);A.setMatrixAt(i,m)});A.instanceMatrix.needsUpdate=true}
  W.truck.position.z=S.truck-13;W.load.visible=S.load>.03;W.load.scale.y=S.load;W.load.position.y=1.4+.45*S.load;
  // steam
  for(const s of W.steam){const d=s.userData,a=S.steam[d.key]||0,k=(d.ph+t/(d.rise*1.1))%1;s.visible=a>.02;if(!s.visible)continue;const g=d.spread*k;s.position.set(d.x+Math.sin(d.a+t*.3)*g*.4+g*.55,d.y+d.rise*k*2.2,d.z+Math.cos(d.a*2+t*.23)*g*.4);s.scale.setScalar(d.size*(.35+k));s.material.opacity=a*.3*Math.sin(PI*Math.min(1,k*1.15))}
}
