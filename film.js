// The film: one timeline in seconds. Everything is a pure function of time, so it can be scrubbed.
import * as T from 'three';
import {V,clamp,smooth,lerp} from './kit.js';
import {blank} from './rig.js';
const PI=Math.PI;
// K([t,v],[t,v]...) eased key track
const K=(...k)=>t=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0]){const a=k[i-1],b=k[i];return lerp(a[1],b[1],b[2]?clamp((t-a[0])/(b[0]-a[0])):smooth((t-a[0])/(b[0]-a[0])))}return k[k.length-1][1]};
const L=(...k)=>K(...k.map((a,i)=>i?[a[0],a[1],1]:a));
export const LEN=222;
export const CH=[[0,'The site'],[11,'Manhole M1'],[35,'Roof hatch M2'],[54,'Tanker arrives'],[70,'Into the pit'],[85,'P2 fills VT1'],[114,'To the plant'],[137,'3-way valve'],[174,'Back to VT1'],[190,'Tanks T1 to T6'],[209,'The full loop']];
export const CAP=[
 [1.2,5.4,'Kajang Rocks Premix','Bitumen, from tanker to mixer and back',1],
 [6.2,10.6,'VT1 stands beside six horizontal tanks','They share one pump, one suction line and one return line.'],
 [11.4,16.4,'First, the inspection','The tank is empty and cool. Two workers take out the 16 bolts of manhole M1.'],
 [17,22,'Cover off','DN600 opening, 1.5 m above the tank floor.'],
 [22.6,28.6,'Inside VT1','22 heaters in sealed pipes, and the bottom bearing that steadies the 8.6 m shaft.'],
 [29.2,34.6,'M1 closed and bolted','It stays shut from now on. Bitumen will stand above it.'],
 [35.6,40.6,'Up to the roof','The caged ladder leads to a self-closing gate.'],
 [41.2,47.4,'Roof hatch M2','One person flips it open to look, dip or take a sample. The stirrer and P2 cannot run while it is open.'],
 [48.4,53.4,'Hatch closed and latched','Only now can bitumen come in.'],
 [55,61.5,'The tanker backs in','Its outlet must be higher than the pit opening, 1.08 m above ground.'],
 [64,69.4,'Hose connected, pit lid open','The pit stands on the ground, so bitumen drops in by gravity.'],
 [70.6,77,'Discharge pit DP','A single hot oil coil keeps the remaining bitumen warm.'],
 [78,84.4,'Outlet level with the drain','Both sit 150 mm above ground. About 0.2 m³ stays below them and covers the coil.'],
 [85.6,92,'Pump P2 starts','Bitumen leaves the pit and climbs line A to the tank roof.'],
 [92.6,98.4,'A pipe inside a pipe','3" bitumen pipe inside a 6" jacket. Hot oil at 150°C fills the space between them.'],
 [99,106,'Down the wall, not through the air','The short 45° inlet lets bitumen run down the steel without splashing.'],
 [106.8,113.4,'Heating and stirring','Heaters start when covered. The stirrer starts above 2 m. Target: 170°C. Time is sped up.'],
 [114.6,120.6,'V3 opens, P1 starts','Line B feeds the same suction line as the horizontal tanks.'],
 [122,135.6,'Across the yard to the plant','The line climbs over the road and into the weighing floor.'],
 [137.6,143,'Inside the plant','Walls made transparent: containerised plant, CSD3000 type.'],
 [144,150,'The 3-way valve','Resting position: bitumen turns left and goes straight back to the tank. It never stops moving.'],
 [150.8,157,'Weighing','The ball turns half a circle. Bitumen now drops into the weigher, hung on three load cells.'],
 [157.8,163.4,'Target reached','The ball turns back at once. Flow returns to the tank while the weigher empties into the mixer.'],
 [164,173.2,'One batch, then the next','180 kg of bitumen and 2,820 kg of stone in this example. The valve repeats this every batch.'],
 [174.6,181,'The return line, 3.7 m high','Everything the mixer did not take goes back.'],
 [181.8,189.2,'V4 and line C','Back up the tank, in at the second inlet, and down the wall again.'],
 [190.6,199,'Change over to T1 to T6','V3 and V4 close. The horizontal tanks open to the same suction and return lines.'],
 [200,208.4,'Same loop, other bitumen','PMB and ordinary bitumen must not mix. Clear the shared lines before each change.'],
 [210,216,'Tanker, pit, VT1, plant, and back','Now walk around it yourself.'],
];
// camera shots: [start, end, [time, px,py,pz, tx,ty,tz, fov] ...]
const SH=[
 [0,11,[0,-46,30,48,8,3,-4,34],[4,-26,20,41,8,3,-4,36],[8,-14,9,24,0,4.4,0,38],[11,-10,5.6,15,-.4,4.6,0,40]],
 [11,22.4,[11,-6.2,2.5,6.2,-1,1.45,1.2,38],[16,-4.1,1.9,4.6,-1,1.45,1.2,36],[22.4,-3.5,2,3.5,-1.1,1.4,1.1,34]],
 [22.4,29,[22.4,-2.5,1.62,2.5,0,1.2,0,40],[25,-1.34,1.55,1.34,.25,.9,-.2,62],[29,-.98,1.6,.98,.3,.72,-.15,70]],
 [29,32.4,[29,-2.1,1.7,4.7,-1,1.4,1.2,38],[32.4,-3.2,2,5,-.9,1.6,1.2,38]],
 [32.4,35,[32.4,-.95,1.6,4.3,.8,1.42,3.1,34],[35,-.45,1.62,4.0,.8,1.47,3.1,34]],
 [35,41,[35,-3.4,2.4,7.6,0,4,1.6,42],[38.4,-2.4,8.6,7.4,0,8,1.4,42],[41,.9,11.5,3.9,-.3,9.7,.6,40]],
 [41,54,[41,-1.5,10.95,2.9,-.2,9.8,.95,42],[44.2,-1.55,10.7,2.75,-.2,9.9,.85,46],[46.2,-.98,10.9,.72,-.52,9.1,.7,48],[47.8,-.92,10.85,.72,-.52,9.1,.7,48],[50,-1.6,10.75,2.7,-.2,9.85,.85,46],[54,-2.2,11.6,3.4,-.2,9.7,.7,44]],
 [54,63.4,[54,8.3,1.5,3.0,34,2.6,.3,34],[59.5,8.2,1.7,3.3,17,1.9,.4,46],[63.4,7.4,2.5,5.6,8.4,1.5,.4,48]],
 [63.4,70.2,[63.4,9.5,2.6,4.6,6.6,1.1,.3,36],[70.2,8.3,2.1,3.5,6,1,.3,35]],
 [70.2,85,[70.2,8.4,2.4,4.3,5.9,.8,.1,38],[77,6.8,1.7,3.9,5.5,.5,0,38],[85,8.3,1.55,-2.5,5.4,.35,-.6,40]],
 [85,92.4,[85,4.5,1.9,1.1,4.8,.4,-1.9,50],[89,3.5,1.7,.8,2.2,.4,-1.85,50],[92.4,3.1,2.2,.1,.8,1.5,-1.85,50]],
 [92.4,99,[92.4,3.4,2.5,-1.1,.6,2.5,-1.85,44],[96,3.7,6.8,-2.2,.6,6.2,-1.8,44],[99,3.3,10.9,-2.9,.45,9.6,-1.2,42]],
 [99,114,[99,4.6,8.6,-1.3,.25,8.1,-.45,34],[102.6,5.6,4.2,-1.6,0,1.9,0,42],[107,6.2,5.2,-1.5,0,2.9,0,42],[114,6.6,8.6,-1.7,0,6.4,0,42]],
 [114,121.6,[114,-5.2,1.9,1.1,-2,.45,.6,38],[117.6,-4.3,1.7,5.6,-1,.3,3.4,40],[121.6,6.6,2.1,7.6,8.8,.4,3.9,38]],
 [121.6,137,[121.6,8.4,2.6,8.4,10.4,1.6,3.8,40],[126,12,8.4,13,19,5,1,44],[131,21,10.5,7.5,25.6,6,-8,44],[137,23.6,11.6,-1.5,27.6,8.8,-13,42]],
 [137,150.4,[137,25,11,-2.4,28.5,8.6,-13,42],[142,26.7,9.9,-7.6,28.3,8.7,-13,40],[146,27.6,9.5,-10.95,27.85,9.15,-13,36],[150.4,27.25,9.55,-11.3,27.66,9.2,-13,34]],
 [150.4,174,[150.4,28,9.45,-10.9,28.1,8.9,-13,38],[157,29.4,9.2,-10.6,28.5,8.6,-13,40],[161,30.6,8.6,-8.8,29.9,7.4,-13,42],[167,35.4,8.2,-5,30.4,6.3,-13,42],[174,38,7,1,30,6.4,-13,42]],
 [174,190,[174,26.5,8.6,-6.6,23.4,6.4,-11,42],[178,17,6.6,-9.4,11,3.8,-3.8,44],[183,1.2,5.6,-9.2,-.5,4.4,-2.6,42],[190,2.4,10.9,-6.6,-.4,8.2,-1,42]],
 [190,209,[190,-3.2,4,10.6,-8,1.6,2.4,42],[197,-12.6,3.4,10.4,-13,1.6,2,44],[203,-24,6,11,-16,2.2,0,44],[209,-31,9.6,-9.6,-15,2.6,-1,44]],
 [209,222.1,[209,-36,15,-26,2,3,0,42],[222.1,-10,31,52,12,2,-3,36]],
];
const _a=V(0,0,0),crv=(k,i,j,u)=>{const p=n=>k[clamp(n,0,k.length-1)][j],a=p(i-1),b=p(i),c=p(i+1),d=p(i+2);return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u)};
export function camAt(t){const s=SH.find(s=>t>=s[0]&&t<s[1])||SH[SH.length-1],k=s.slice(2);let i=0;while(i<k.length-2&&t>=k[i+1][0])i++;let u=clamp((t-k[i][0])/(k[i+1][0]-k[i][0]));if(k.length==2)u=smooth(u);return{p:[1,2,3].map(j=>crv(k,i,j,u)),q:[4,5,6].map(j=>crv(k,i,j,u)),fov:crv(k,i,7,u),cut:Math.min(t-s[0],s[1]-t),first:s[0]===0,last:s[1]>222}}

const tk={
 m1:L([12.4,0],[16.6,.3],[21.8,1],[29.2,1],[32.2,.3],[34.4,0]),m2:K([42.6,0],[44.4,1],[49,1],[50.8,0]),gate:K([38.8,0],[39.8,1],[41.2,1],[42,0]),
 inLight:K([20,0],[23,1],[29,1],[30,0],[43,0],[44.5,.8],[49,.8],[50.5,0],[97,0],[100,1],[114,1],[116,.3]),
 tkx:K([54,62],[62.6,7.35]),hose:t=>t>65.4?1:0,pitLid:K([63.8,0],[65.2,1],[86,1]),xTk:K([69.6,0],[71,1],[84,1],[86,0]),xPit:K([69.8,0],[71.4,1],[89,1],[92,0]),
 tkLevel:K([68.6,.96],[86,.42],[112,.04]),pit:L([68.4,.012],[72,.1],[80,.68],[86.4,.72],[92,.5],[112,.45],[116,.12]),
 xPipe:K([85,0],[88,1],[114,1],[124,1],[136,1],[216,1],[222,.8]),cut:K([97.4,0],[100.4,1],[113,1],[115.4,0]),
 vt:L([99.5,0],[102,.35],[113.6,7.4],[119,8.2],[140,8.1],[222,8]),film1:K([99,0],[99.8,1],[113,1],[115,0]),film2:K([184.5,0],[186,1],[190,1],[191,0]),
 p2:t=>t>85.6&&t<115?1:0,p1:t=>t>117?1:0,agit:K([106.4,0],[108.4,1]),heat:K([104.4,0],[107,1]),v3:K([114.4,0],[117,1],[190.4,1],[192,0],[208.6,0],[209.6,1]),v4:K([116,0],[117.6,1],[190.4,1],[192,0],[208.6,0],[209.6,1]),
 xPlant:K([134.4,0],[138.4,1],[172,1],[176,0]),plLight:K([135,0],[139,1],[174,1],[176,0]),
 xTanks:K([190,0],[192.4,1],[212,1],[216,.6]),truck:K([148,42],[155,0],[171.5,0],[178,42]),
};
// batch cycle inside the plant
const way=K([151.6,0],[152.4,1],[157.4,1],[158.1,0],[166.4,0],[167.1,1],[171.6,1],[172.3,0]),weigh=L([152.4,0],[157.6,1],[159.4,1],[163.2,0],[167.2,0],[171.8,1],[175.4,1],[178,0]);
const line=(t,a,d)=>clamp((t-a)/d);
export function stateAt(t){
  const S=blank();for(const k in tk)S[k]=tk[k](t);S.way=way(t);S.weigh=weigh(t);
  const f=S.f;const g=(n,a,d,z=1e9,o=2)=>{const e=clamp((t-z)/o);if(t>=a&&e<1)f[n]=[e,line(t,a,d)]};
  g('hose',66,1.4,112,2);g('A',87,12.2,114.4,2.2);g('B',116.6,1.5,191,1);g('suct',118,3.2);g('dis',121.4,15);g('ret',138.6,9);g('C',181.4,4.2,191,2);
  if(t<181.4&&t>147.6)f.ret=[0,1];
  const ho=t>190.8&&t<1e9;S.tv=S.tv.map((_,i)=>smooth((t-192-i*.35)/1.4));
  if(t>193){f.tout=S.tv.map((v,i)=>[0,line(t,193+i*.35,.8)]);f.tin=S.tv.map((v,i)=>[0,line(t,197.2-i*.1+i*.7,.9)]);f.header=[0,1,1];f.header=[1-line(t,193.6,.01),1];f.rhead=[0,line(t,195.4,5)]}
  const wb=smooth((S.way-.5)*40);if(t>138)f.ret=[wb>.5?Math.min(1,0):0,f.ret?f.ret[1]:0,1-wb*.88];
  if(wb>.5)f.W=[0,1];const du=(t>159.4&&t<163.3)||(t>175.4&&t<178);if(du)f.Mx=[0,1];
  S.mix=t>137?1:0;S.agg=(t>156.4&&t<160.6)?.9:0;S.batch=K([156.6,0],[160,1],[168.4,1],[170,0])(t);S.dark=K([160,0],[165,1])(t);S.drop=t>168.3&&t<170.3?.95:0;S.load=K([168.8,0],[170.8,1])(t);
  S.steam={stack:1,pit:t>67&&t<114?.9:0,hatch:0,load:t>168&&t<179?1:0};S.tl=S.tl.map((v,i)=>v);
  return S}

const m1=(o,s,y=0)=>V(-1.11-.707*o+.707*s,y,1.11+.707*o+.707*s);
// workers: every hand target below is a real point on the part being handled
const CV=(s,y=0,o=.02)=>V(-.037-.707*o+.15*s,y,.037+.707*o+.15*s);           // handle of cover M1, in the cover's own frame
export function peopleAt(W,t){
  const a=W.w1,b=W.w2,c=W.w3,P=W.parts,at=(w,x,y,z,r)=>{w.g.position.set(x,y,z);w.g.rotation.set(0,r,0)},w3=(o,v)=>o.localToWorld(v);
  a.g.visible=b.g.visible=c.g.visible=true;
  if(t<35.5){const s=tk.m1(t),k=clamp((s-.3)/.7),cv=P.m1cover.position,ou=((cv.x+1.11)*-.707+(cv.z-1.11)*.707),sd=((cv.x+1.11)+(cv.z-1.11))*.707;cv&&P.m1cover.updateMatrixWorld();
    const clear=smooth((t-22)/1.1)*(1-smooth((t-27.9)/1.2)),so=.52+.2*smooth(k/.3)*(1-smooth((k-.75)/.25));
    const moving=clamp(Math.abs(tk.m1(t+.1)-tk.m1(t-.1))*14)*(k>.28&&k<.8?1:0);
    [[a,-1],[b,1]].forEach(([w,q])=>{const p=m1(ou+.5+clear*.4,sd+q*.4+clear*(q<0?.3:.22));at(w,p.x,0,p.z,Math.atan2(.707-.22*q*.707,-.707-.22*q*.707));
      const mv=clear>.01&&clear<.99?{d:clear*.5,x:.707,z:.707}:{d:sd,x:.707,z:.707,v:moving};
      const near=w3(P.m1cover,CV(q*1)),rim=w3(P.m1cover,V(-.05+.707*.30*q,-.2,.05+.707*.30*q)),ctr=P.m1cover.position;
      if(clear>.25){w.pose(q<0?'clasp':'idle',t+q,1,{face:V(-1,1.35,1)});return}
      if(s<.3&&s>.004){ // undoing or doing up the bolts with a spanner
        const e=t*1.1+(q>0?2:0),n=Math.floor(e),f=smooth((e-n-.75)*4),A=(i=>q*(.5+((i*5)%7)*.32)),an=lerp(A(n),A(n+1),f),r=.335,bo=V(-.707*.06+Math.sin(an)*r*.707,Math.cos(an)*r,.707*.06+Math.sin(an)*r*.707),tp=w3(P.m1cover,bo);tp.y+=.03*Math.sin(t*9)*(1-f);
        const o=q<0?{L:tp,R:near}:{R:tp,L:near};w.tool(q<0?'L':'R');w.pose('work',t,1,{...o,face:tp,tw:.3,grip:.8});return}
      w.tool(null);if(t<12.2||s<=.004&&t>33){w.pose('idle',t+q*2,1,{face:V(-1.1,1.5,1.1)});return}
      w.pose('work',t,1,{...(q<0?{R:near,L:rim}:{L:near,R:rim}),face:ctr,mv,tw:.25,grip:.9})})}
  else{a.tool(null);b.tool(null);at(a,-5.2,0,6.9,2.4);a.pose('idle',t);at(b,3.1,0,5.4,.6);b.pose('clasp',t+2)}
  // supervisor in the white helmet: watches M1, climbs, opens and closes M2
  const top=9.13,R0=-2.06+2*PI;c.tool(null);
  if(t<35){at(c,.8,0,3.1,t>32.3?-1.0:-2.2);c.pose('clasp',t,1,t>32.3?{face:V(-1.1,1.56,4.0)}:{face:P.m1cover.position.clone().lerp(V(-1.1,1.5,1.1),.4)})}
  else if(t<40.2){at(c,0,lerp(4.2,9.02,(t-35)/5.2),2.1,PI);c.pose('climb',t,1,{zr:.41})}
  else if(t<42.2){const k=(t-40.2)/2,z=lerp(2.1,.98,smooth(k)),thru=smooth((2.02-z)/.2)*smooth((z-1.28)/.2);at(c,0,lerp(9.02,top,clamp(k*6)),z,PI+.85*thru+(R0-PI)*smooth((k-.72)/.28));c.pose('walk',k*1.75,1)}
  else if(t<56){at(c,0,top,.98,R0);const o=tk.m2(t),h=w3((P.m2lid.updateMatrixWorld(),P.m2lid),V(.488,.05,0)),hold=(t>42.4&&t<50.9)&&o<.72;
    c.pose(t<51.2?'work':'idle',t,1,hold?{R:h,face:V(-.5,9.45,.7)}:t<51.2?{face:V(-.52,9.1,.7),R:V(-.1,9.95,.62),grip:.3}:{})}
  // then: guides the tanker, opens the pit lid, couples the hose, stands back, opens V3
  else if(t<63){at(c,5.15,0,3.2,PI/2);c.pose('point',t,1,{face:V(20,1.5,2)})}
  else if(t<65.35){at(c,5.62,0,1.16,PI);P.pitlid0.updateMatrixWorld();const o=tk.pitLid(t);c.pose('work',t,1,o<.75?{R:w3(P.pitlid0,V(.5,.05,.08)),face:V(5.8,1,.4)}:{face:V(5.8,1,.4)})}
  else if(t<68.2){const k=smooth((t-65.35)/.8);at(c,lerp(5.62,6.93,k),0,lerp(1.16,1.06,k),PI);c.pose('work',t,1,{L:V(6.84,1.29,.42),R:V(7.22,1.25,.42),face:V(7.1,1.2,.4),mv:{d:k*1.3,x:1,z:0,v:k<.99?1:0}})}
  else if(t<114){at(c,5.5,0,3.15,3.0);c.pose('clasp',t,1,{face:V(5.6,.9,0)})}
  else if(t<119){at(c,-1.86,0,.66,PI);const e=.55*Math.sin(t*3.2),q=s=>V(-1.855+s*.125*Math.cos(e),.62,s*.125*Math.sin(e));c.pose('work',t,1,{L:q(-1),R:q(1),face:V(-1.86,.6,0)})}
  else{at(c,8.4,0,5.6,2.2);c.pose('idle',t)}}
