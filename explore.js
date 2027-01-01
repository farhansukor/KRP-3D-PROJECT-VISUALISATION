// First-person walk-through: collisions, ladders, things to press, and a live simulation of the bitumen
import * as T from 'three';
import {V,clamp,lerp,smooth} from './kit.js';
import {blank} from './rig.js';
import {TXX,PL} from './world.js';
import {MeshBVH} from 'three-mesh-bvh';
const PI=Math.PI,EYE=1.66,R=.27;

export function makeExplore(W,cam,ui){
  const E={on:false,S:blank()},S=E.S,pos=V(-5.4,0,9.6);let yaw=-.72,pitch=.1,vy=0,climb=null,peek=null,bob=0,lastUse=0;
  const goal={m1:0,m2:0,gate:0,hdoor:0,pdoor:0,pitLid:0,v3:0,v4:0,tv:[0,0,0,0,0,0],way:0,xray:0,tv6:0};
  const sim={tank:false,p1:false,p2:false,heat:false,agit:false,auto:false,temp:150,src:'none',cyc:0,tt:0,dumped:0,batches:0};
  const key={},mv={x:0,y:0};
  Object.assign(S,{tkx:7.35,hose:1,truck:0,vt:0,pit:.1,tkLevel:.95,inLight:.0});

  /* ---- collision: the real triangles of everything on site, in a search tree, plus the moving doors, lids and covers ---- */
  const body=[[.62,.25],[1.06,.25],[1.5,.22]],tree=(list,inv)=>{const a=[],v=V(0,0,0);for(const o of list){const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,m=new T.Matrix4().multiplyMatrices(inv||new T.Matrix4(),o.matrixWorld);for(let i=0;i<n;i+=3){const t=[];let y=1e9,x=1e9,X=-1e9;for(let j=0;j<3;j++){v.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(m);t.push(v.x,v.y,v.z);y=Math.min(y,v.y);x=Math.min(x,v.x);X=Math.max(X,v.x)}if(!inv&&(y>11.5||x>60||X<-34))continue;for(const q of t)a.push(q)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));return new MeshBVH(g,{maxLeafTris:8})};
  let solid=null,moving=[];
  E.build=()=>{if(solid)return;const P=W.parts,mv=[P.m1cover,P.m2lid,P.gate,P.hdoors0,P.hdoors1,P.pitlid0,W.pdoor],out=new Set([...mv,P.m1bolts,P.agit,P.coil,P.heaters,P.sleeves,P.wool,P.shell,W.w1.g,W.w2.g,W.w3.g,W.hose,W.pour,W.pitLiquid,W.vt.g,W.ball,W.load,W.mix,W.tankerLiquid,...W.films,...W.tLiquid]),L=[];
    W.tanker.position.x=7.35;W.truck.position.z=-13;W.root.updateMatrixWorld(true);
    const walk=o=>{if(out.has(o))return;if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.material.userData?.u&&o.geometry.type!='PlaneGeometry')L.push(o);o.children.forEach(walk)};walk(W.root);solid=tree(L);
    moving=mv.map(o=>{const l=[];o.traverse(m=>m.isMesh&&l.push(m));return{o,t:tree(l,o.matrixWorld.clone().invert())}})};
  const _c=V(0,0,0),_l=V(0,0,0),_m=new T.Matrix4(),hitP={point:V(0,0,0),distance:0},ray=new T.Ray(V(0,0,0),V(0,-1,0));
  const push=(pt,rad)=>{const dx=_c.x-pt.x,dz=_c.z-pt.z,dy=_c.y-pt.y,h=Math.hypot(dx,dz);if(dx*dx+dy*dy+dz*dz>=rad*rad||h<1e-4)return;const k=(Math.sqrt(Math.max(0,rad*rad-dy*dy))-h)/h;if(k>0){pos.x+=dx*k;pos.z+=dz*k}};
  function solidPush(){if(!solid)return;for(let n=0;n<2;n++)for(const[h,rad]of body){_c.set(pos.x,pos.y+h,pos.z);if(solid.closestPointToPoint(_c,hitP,0,rad))push(hitP.point,rad);
      for(const m of moving){_c.set(pos.x,pos.y+h,pos.z);_m.copy(m.o.matrixWorld).invert();_l.copy(_c).applyMatrix4(_m);if(m.t.closestPointToPoint(_l,hitP,0,rad))push(hitP.point.applyMatrix4(m.o.matrixWorld),rad)}}
    for(const w of[W.w1,W.w2,W.w3])if(w.g.visible&&Math.abs(w.g.position.y-pos.y)<1.5){const dx=pos.x-w.g.position.x,dz=pos.z-w.g.position.z,d=Math.hypot(dx,dz);if(d<.52&&d>1e-4){pos.x+=dx/d*(.52-d);pos.z+=dz/d*(.52-d)}}}
  E.touch=()=>{let d=9;for(const[h,rad]of body){_c.set(pos.x,pos.y+h,pos.z);if(solid.closestPointToPoint(_c,hitP,0,2))d=Math.min(d,hitP.distance-rad)}return d};
  const TOP=3.48,onTank=()=>pos.y>3?TXX.find(x=>Math.abs(pos.x-x)<.5&&pos.z>0&&pos.z<5.9):undefined;
  // weigh floor: inside of the container and its outside platform
  const wf=PL.wf,floorAt=(x,z,y)=>{let f=0;const r=Math.hypot(x,z);if(y<1&&solid){ray.origin.set(x,.5,z);const h=solid.raycastFirst(ray,2);if(h&&h.distance<.55)f=Math.max(0,.5-h.distance)}if(y>3&&y<5&&onTank()!==undefined)f=TOP;if(y>8.3&&r<1.55)f=9.06+.24*(1-r/1.525);
    if(y>wf-.5&&((x>25&&x<37&&z>-14.2&&z<-11.7)||(x>26&&x<28.45&&z>-11.8&&z<-10.5)))f=Math.max(f,wf+.04);return f};
  const inside=()=>pos.y>wf-.3&&pos.x>24&&pos.x<38&&pos.z<-10;
  function collide(){
    if(pos.y>8.3&&pos.y<11&&Math.hypot(pos.x,pos.z)<2){const r=Math.hypot(pos.x,pos.z);if(r>1.2){pos.x*=1.2/r;pos.z*=1.2/r}}
    else if(inside()){const door=goal.pdoor>.5&&S.pdoor>.6;
      if(pos.z<-11.77){pos.z=clamp(pos.z,-14.0+R*.6,door&&pos.x>26.35&&pos.x<27.25?-11:-12.02);pos.x=clamp(pos.x,25.2,36.7);const sol=[[28.8,-13,.5],[32.7,-13,.98],[35.3,-13,.5],[27.6,-13,.22]];for(const[x,z,r]of sol){const d=Math.hypot(pos.x-x,pos.z-z),q=r+.16;if(d<q&&d>1e-4){pos.x=x+(pos.x-x)/d*q;pos.z=z+(pos.z-z)/d*q}}}
      else{pos.x=clamp(pos.x,26.2,28.2);pos.z=clamp(pos.z,door&&pos.x>26.45&&pos.x<27.15?-15:-11.5,-10.75)}solidPush();return}
    const tx=onTank();if(tx!==undefined){pos.x=clamp(pos.x,tx-.13,tx+.13);pos.z=clamp(pos.z,1.2,5.35)}
    // nobody walks under a vehicle
    if(pos.y<2)for(const b of[[7.45,21.6,-.9,1.7],[30.0,32.4,-16.4,-9.3]]){const x0=b[0]-R,x1=b[1]+R,z0=b[2]-R,z1=b[3]+R;if(pos.x>x0&&pos.x<x1&&pos.z>z0&&pos.z<z1){const d=[pos.x-x0,x1-pos.x,pos.z-z0,z1-pos.z],m=Math.min(...d),i=d.indexOf(m);if(i==0)pos.x=x0;else if(i==1)pos.x=x1;else if(i==2)pos.z=z0;else pos.z=z1}}
    solidPush();
    pos.x=clamp(pos.x,-33,98);pos.z=clamp(pos.z,-32,30)}

  /* ---- ladders ---- */
  const LAD=[{x:0,z:2.1,y1:8.95,yaw:0,top:[0,9.13,1.05],base:[0,0,2.75],n:'VT1 ladder'},{x:27.95,z:-10.22,y1:wf+.1,yaw:0,top:[27.6,wf+.05,-10.95],base:[27.95,0,-9.6],n:'plant ladder'},...TXX.map((x,i)=>({x,z:6.02,y1:3.35,yaw:0,top:[x,3.48,5.0],base:[x,0,6.45],n:'Tank T'+(i+1)+' ladder'}))];

  /* ---- things to use ---- */
  const tog=k=>()=>{goal[k]=goal[k]>.5?0:1};const open=k=>goal[k]>.5;
  const say=ui.say;
  const U=[
    {p:()=>[-1.3,1.5,1.3],r:2.6,n:'Manhole M1',d:()=>open('m1')?'Close and bolt the cover':'Unbolt and remove the cover',go(){if(!open('m1')&&S.vt>.95)return say('Locked. Bitumen stands above the manhole. Drain and cool the tank first.');goal.m1=open('m1')?0:1}},
    {p:()=>[-1.05,1.45,1.05],r:2.5,n:'Look inside VT1',ok:()=>S.m1>.97,d:()=>'Heaters, bearing and stirrer',go(){peek={p:[-.86,1.72,.86],yaw:-.78,pitch:-.3,lamp:1}}},
    {p:()=>[-.45,9.45,.7],r:1.7,n:'Roof hatch M2',d:()=>open('m2')?'Close and latch':'Flip open',go(){goal.m2=open('m2')?0:1;if(goal.m2&&(sim.agit||sim.p2)){sim.agit=sim.p2=false;say('Limit switch: stirrer and P2 stopped while the hatch is open.')}}},
    {p:()=>[-.52,9.5,.7],r:1.7,n:'Look down the hatch',ok:()=>S.m2>.9,d:()=>'Through the safety grid',go(){peek={p:[-.42,9.95,.74],yaw:-.4,pitch:-1.35,lamp:1}}},
    {p:()=>[1.7,.5,0],r:2.3,n:'Heater doors',d:()=>open('hdoor')?'Close':'Open',go:tog('hdoor')},
    {p:()=>[-1.86,.6,0],r:2,n:'Valve V3, VT1 outlet',d:()=>open('v3')?'Close':'Open',go(){goal.v3=open('v3')?0:1;mixWarn()}},
    {p:()=>[-.97,1.5,-2.6],r:2.2,n:'Valve V4, by its chain',d:()=>open('v4')?'Close':'Open',go(){goal.v4=open('v4')?0:1;mixWarn()}},
    ...TXX.map((x,i)=>({p:()=>[x+.2,.7,4.1],r:2.2,n:'Tank T'+(i+1)+' valves',d:()=>goal.tv[i]>.5?'Close outlet and inlet':'Open outlet and inlet',go(){goal.tv[i]=goal.tv[i]>.5?0:1;mixWarn()}})),
    {p:()=>[5.77,1.1,.4],r:1.9,n:'Pit lid',d:()=>open('pitLid')?'Close':'Open',go(){if(open('pitLid')&&sim.tank)return say('Shut the tanker valve first.');goal.pitLid=open('pitLid')?0:1}},
    {p:()=>[7.75,1.25,.9],r:2.1,n:'Tanker valve',d:()=>sim.tank?'Shut':'Open, drop bitumen into the pit',go(){if(!sim.tank&&S.pitLid<.93)return say('Open the pit lid first.');sim.tank=!sim.tank}},
    {p:()=>[4.5,.5,-2.3],r:2.1,n:'Transfer pump P2',d:()=>sim.p2?'Stop':'Start, pit to VT1',go(){if(!sim.p2){if(open('m2'))return say('P2 will not start. Roof hatch M2 is open.');if(open('m1')||S.m1>.02)return say('P2 will not start. Manhole M1 is open.');if(S.pit<.24)return say('Pit level too low. Open the tanker valve first.');if(S.vt>8.45)return say('VT1 is at maximum level.')}sim.p2=!sim.p2}},
    {p:()=>[9.6,.6,4.3],r:2.3,n:'Plant pump P1',d:()=>sim.p1?'Stop':'Start, tanks to plant',go(){if(!sim.p1&&!source())return say('No tank is open. Open V3 and V4, or a horizontal tank.');sim.p1=!sim.p1}},
    {p:()=>[3.65,1.3,2.5],r:2.2,n:'Control cabinet: heaters',ok:()=>facingX()<3.72,d:()=>sim.heat?'Switch off':'Switch on',go(){if(!sim.heat&&S.vt<1.02)return say('Heaters are locked out below 1,000 mm.');sim.heat=!sim.heat}},
    {p:()=>[3.95,1.3,2.5],r:2.2,n:'Control cabinet: stirrer',ok:()=>facingX()>=3.72,d:()=>sim.agit?'Stop':'Start',go(){if(!sim.agit){if(open('m2'))return say('Roof hatch M2 is open.');if(S.vt<2)return say('The stirrer starts only above 2,000 mm.')}sim.agit=!sim.agit}},
    {p:()=>[26.8,wf+1.1,-11.75],r:1.8,n:'Weigh floor door',d:()=>open('pdoor')?'Close':'Open',go:tog('pdoor')},
    {p:()=>[27.6,wf+1.75,-13],r:1.9,n:'3-way valve',d:()=>sim.auto?'Stop batching':goal.way?'Turn to return':'Start automatic batching',go(){if(!sim.p1)return say('P1 is not running, so there is nothing to weigh.');sim.auto=!sim.auto;if(sim.auto){sim.cyc=0;sim.tt=0}else goal.way=0}},
  ];
  const facingX=()=>pos.x-Math.tan(yaw)*-1*(pos.z-2.5)*-1;
  const source=()=>S.v3>.6||S.tv.some(v=>v>.6);
  const mixWarn=()=>{if((goal.v3||goal.v4)&&goal.tv.some(v=>v))say('Careful: VT1 and a horizontal tank are open together, so PMB and ordinary bitumen will mix.')};

  const slip=V(0,0,0),ease=(x,y,z)=>slip.add(V(x-pos.x,y-pos.y,z-pos.z));
  let near=null;const _f=V(0,0,0),_p=V(0,0,0);
  function find(){near=null;if(peek)return near={n:'Step back',d:()=>'Return outside',go(){peek=null}};if(climb)return;
    _f.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));let best=.55;
    for(const u of U){if(u.ok&&!u.ok())continue;_p.set(...u.p()).sub(cam.position);const d=_p.length();if(d>u.r+.9)continue;const s=_p.normalize().dot(_f)-d*.05;if(s>best){best=s;near=u}}
    for(const l of LAD){const up=pos.y<1,c=up?[l.x,1.4,l.z]:[l.x,l.top[1]+1,l.z],ds=up?Math.hypot(pos.x-l.base[0],pos.z-l.base[2]):Math.hypot(pos.x-l.top[0],pos.z-l.top[2])+Math.abs(pos.y-l.top[1]);if(ds>(up?1.5:.75))continue;_p.set(...c).sub(cam.position);_p.y=0;const ff=V(_f.x,0,_f.z).normalize();const s=_p.normalize().dot(ff)-.05;if(s>.4&&s+.1>best){best=s;near={n:l.n,d:()=>up?'Climb up':'Climb down',go(){const px=pos.x,py=pos.y,pz=pos.z;climb=l;pos.set(l.x,up?.3:l.y1-.35,l.z);yaw=l.yaw;pitch=up?.35:-.2;if(l.x==0)goal.gate=1;ease(px,py,pz)}}}}}
  E.use=()=>{find();if(near&&performance.now()-lastUse>220){lastUse=performance.now();near.go();ui.click()}};
  E.look=(dx,dy)=>{yaw-=dx;pitch=clamp(pitch-dy,-1.5,1.45)};E.key=key;E.mv=mv;E.toggleX=()=>{goal.xray=goal.xray?0:1;return goal.xray};
  E.warp=n=>{peek=climb=null;slip.set(0,0,0);const q={vt1:[-3.6,0,6.4,-.55,.25],roof:[.1,9.13,1.0,.55,-.3],pit:[8.6,0,4.2,.75,-.12],tanks:[-12,0,9.5,0,.05],plant:[27.9,0,-7.6,0,.3],weigh:[26.45,wf+.04,-12.45,-1.12,.0]}[n];pos.set(q[0],q[1],q[2]);yaw=q[3];pitch=q[4];vy=0;if(n=='weigh')goal.pdoor=1};
  E.start=()=>{E.on=true;E.build()};

  /* ---- bitumen simulation ---- */
  const prog={};const adv=(n,on,rate,dt)=>{const q=prog[n]??=[0,0];if(on){if(q[0]>0){q[0]=0;q[1]=0}q[1]=Math.min(1,q[1]+dt*rate)}else if(q[1]>0){q[0]=Math.min(1,q[0]+dt*rate*1.3);if(q[0]>=1)q[0]=q[1]=0}return q};
  const full=n=>prog[n]&&prog[n][1]>.99&&prog[n][0]===0;
  function simulate(dt,t){
    const ea=(k,sp)=>{S[k]+=clamp(goal[k]-S[k],-dt*sp,dt*sp)};ea('m1',.34);ea('m2',.9);ea('gate',1.6);ea('hdoor',1.1);ea('pdoor',1.3);ea('pitLid',1.2);ea('v3',.7);ea('v4',.7);ea('way',1.4);S.tv=S.tv.map((v,i)=>v+clamp(goal.tv[i]-v,-dt*.7,dt*.7));
    S.xPipe+=(goal.xray-S.xPipe)*Math.min(1,dt*4);S.xTanks=S.xPipe*.95;S.xPit=S.xPipe*.9;S.xTk=S.xPipe;S.cut=S.xPipe;S.xPlant+=((goal.xray&&!inside()?1:0)-S.xPlant)*Math.min(1,dt*3);
    S.hose=S.pitLid>.92?1:0;const f=S.f;f.hose=adv('hose',sim.tank&&S.tkLevel>.03,1.2,dt);if(full('hose')){S.pit=Math.min(.93,S.pit+dt*.085);S.tkLevel=Math.max(0,S.tkLevel-dt*.007);if(S.pit>.9){sim.tank=false;say('High level in the pit. Tanker valve shut.')}}
    if(sim.p2&&(S.pit<.16||S.vt>8.5)){sim.p2=false;say(S.vt>8.5?'VT1 at maximum level. P2 stopped.':'Low level in the pit. P2 stopped.')}
    f.A=adv('A',sim.p2,.2,dt);const inA=full('A');if(inA){S.vt+=dt*.16;S.pit=Math.max(.11,S.pit-dt*.055)}S.film1+=((inA?1:0)-S.film1)*Math.min(1,dt*3);
    const v3=S.v3>.6&&S.vt>.35,any=S.tv.some(v=>v>.6),run=sim.p1&&(v3||any);if(sim.p1&&!run){sim.p1=false;sim.auto=false;goal.way=0;say('P1 stopped. No open tank with bitumen.')}
    f.B=adv('B',v3&&sim.p1,.9,dt);f.tout=S.tv.map((v,i)=>adv('o'+i,v>.6&&sim.p1,1.4,dt).slice());const far=Math.max(-1,...S.tv.map((v,i)=>v>.6?i:-1));const hd=adv('header',any&&sim.p1,.6,dt);const x0=far>=0?1-(-2.4-TXX[far])/22.6:1;f.header=[Math.max(hd[0],x0),hd[1]];
    const fed=full('B')||full('header');f.suct=adv('suct',run&&fed,.55,dt);f.dis=adv('dis',run&&full('suct'),.12,dt);const w=S.way>.5;
    const back=adv('ret',run&&full('dis'),.16,dt);f.ret=[back[0],back[1],w?.12:1];const rOn=full('ret');f.C=adv('C',rOn&&S.v4>.6,.3,dt);const rh=adv('rhead',rOn&&any,.4,dt);f.rhead=[rh[0],Math.min(rh[1],far>=0?(-.6-TXX[far])/24.4:0)];f.tin=S.tv.map((v,i)=>adv('i'+i,v>.6&&full('rhead'),1.4,dt).slice());
    S.film2+=((full('C')?1:0)-S.film2)*Math.min(1,dt*3);f.W=w&&full('dis')?[0,1]:[0,0];
    // batching
    sim.tt+=dt;S.mix=sim.auto?1:0;S.agg=0;S.drop=0;let dump=false;
    if(sim.auto&&full('dis')){const c=sim.cyc;
      if(c==0){goal.way=1;if(w)S.weigh=Math.min(1,S.weigh+dt*.2);if(S.weigh>=1){goal.way=0;sim.cyc=1;sim.tt=0;S.vt=Math.max(0,S.vt-(v3?.012:0))}}
      else if(c==1){S.agg=sim.tt<3?.9:0;S.batch=Math.min(1,S.batch+dt*.33);if(sim.tt>1.6){dump=true;S.weigh=Math.max(0,S.weigh-dt*.32)}S.dark=clamp((sim.tt-2)/4);if(S.weigh<=0&&sim.tt>7){sim.cyc=2;sim.tt=0}}
      else if(c==2){S.drop=sim.tt<2.4?.95:0;S.batch=Math.max(0,S.batch-dt*.5);S.load=Math.min(1,S.load+dt*.1);if(sim.tt>3){sim.cyc=0;sim.batches++;if(S.load>=1)S.load=.1}}}
    f.Mx=dump&&S.weigh>0?[0,1]:[0,0];
    if(S.vt<1)sim.heat=false;if(S.vt<2&&sim.agit){sim.agit=false;say('Level below 2,000 mm. Stirrer stopped.')}
    sim.temp=clamp(sim.temp+(sim.heat&&S.vt>1?dt*.5:-dt*.04),60,170);S.heat+=((sim.heat?1:0)-S.heat)*Math.min(1,dt*.8);S.agit+=((sim.agit?1:0)-S.agit)*Math.min(1,dt*1.2);
    S.inLight+=((peek?1:S.cut*.8)-S.inLight)*Math.min(1,dt*3);S.plLight=Math.max(inside()?1:0,S.xPlant);S.steam={stack:1,pit:full('hose')?.9:0,hatch:S.m2>.3&&S.vt>.5?1:0,load:S.drop?1:0}}
  E.readout=()=>{const on=sim.p1?'on':'off';return[['VT1 level',Math.round(S.vt*1000).toLocaleString('en')+' mm'],['VT1 temperature',S.vt>.05?Math.round(sim.temp)+' °C':'empty'],['Pit level',Math.round(S.pit*1000)+' mm'],['P2 / P1',(sim.p2?'on':'off')+' / '+on],['Weigher',Math.round(S.weigh*180)+' kg'],['Batches',sim.batches]]};
  const steps=[['Open and close manhole M1',()=>E._m1,()=>S.m1],['Climb VT1 and open hatch M2',()=>E._m2],['Open the pit lid, then the tanker valve',()=>S.pit>.3||E._pit],['Start pump P2 and fill VT1',()=>S.vt>1.2],['Open V3 and V4, then start P1',()=>full('ret')],['Climb to the weigh floor and start batching',()=>sim.batches>0||sim.auto]];
  E.tasks=()=>{if(S.m1>.97)E._o1=1;if(E._o1&&S.m1<.02)E._m1=1;if(S.m2>.9)E._m2=1;if(S.pit>.3)E._pit=1;return steps.map(s=>[s[0],!!s[1]()])};

  E.tick=(dt,t)=>{
    simulate(dt,t);
    let fx=mv.x,fz=-mv.y;if(key.KeyW||key.ArrowUp)fz-=1;if(key.KeyS||key.ArrowDown)fz+=1;if(key.KeyA||key.ArrowLeft)fx-=1;if(key.KeyD||key.ArrowRight)fx+=1;const l=Math.hypot(fx,fz);if(l>1){fx/=l;fz/=l}
    const sp=(key.ShiftLeft||key.ShiftRight||E.run?5.2:2.9);
    if(peek){cam.position.lerp(V(...peek.p),Math.min(1,dt*5));if(!peek.s){peek.s=1;yaw=peek.yaw;pitch=peek.pitch}}
    else if(climb){pos.y+=-fz*dt*(1.9);pos.x=climb.x;pos.z=climb.z;if(pos.y>climb.y1){const a=pos.toArray();pos.set(...climb.top);ease(...a);climb=null;setTimeout(()=>{goal.gate=0},900)}else if(pos.y<0){const a=pos.toArray();pos.set(...climb.base);ease(...a);climb=null;goal.gate=0}bob+=Math.abs(fz)*dt*5}
    else{const s=Math.sin(yaw),c=Math.cos(yaw),n=Math.max(1,Math.ceil(dt*sp/.12));for(let i=0;i<n;i++){pos.x+=(fx*c+fz*s)*sp*dt/n;pos.z+=(fz*c-fx*s)*sp*dt/n;collide()}
      const fl=floorAt(pos.x,pos.z,pos.y);if(pos.y>fl+.02){vy-=9.8*dt;pos.y=Math.max(fl,pos.y+vy*dt);if(pos.y==fl)vy=0}else{pos.y=lerp(pos.y,fl,Math.min(1,dt*14));vy=0}bob+=l*dt*sp*2.3}
    if(!peek)cam.position.set(pos.x+Math.cos(yaw)*Math.sin(bob*.5)*.012,pos.y+EYE+Math.sin(bob)*.022,pos.z).add(slip.multiplyScalar(Math.exp(-dt*3.2)));
    cam.rotation.set(pitch,yaw,0,'YXZ');find();ui.prompt(near&&{n:near.n,d:near.d()});return S};
  E.pos=pos;E.sim=sim;E.goal=goal;E._view=()=>[yaw,pitch];return E}
