// The whole site: VT1 (CAD), T1 to T6, pipes, tanker, containerised plant, quarry
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {Kit,M,TX,V,path,flowTube,flowMat,flowClock,fade,clamp,smooth,lerp,rnd} from './kit.js';
import {worker,loadCrew} from './people.js';

const PI=Math.PI;
export const TXX=[-7,-10.6,-14.2,-17.8,-21.4,-25];           // x of T1..T6
export const PL={x:31,z:-13,lo:4.5,wf:7.45,wt:10.3};          // plant tower centre and weigh floor

export async function buildWorld(scene,low,progress){
  const W={scene,low,groups:{},flows:{},parts:{}};
  const root=new T.Group();scene.add(root);W.root=root;
  const own=(k,base,o={})=>(M[k]=Object.assign(M[base].clone(),o));
  for(const k of['pbox','pbox2','pframe'])own(k,k=='pbox'?'box':k=='pbox2'?'box2':'frame');
  own('ttank','tank');own('tkr','tank');own('xsteel','steel');own('xpit','pit');own('xroof','steel');own('vbody','steel',{roughness:.2});own('hop','steel',{side:2});
  const k=new Kit();

  /* ---------- ground ---------- */
  const ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial({color:'#857b6b',roughness:1,map:TX.rock.clone()}));
  ground.material.map.repeat.set(26,26);ground.material.map.rotation=.5;ground.rotation.x=-PI/2;ground.position.y=-.06;ground.receiveShadow=true;root.add(ground);
  const pad=(w,d,x,z,mat,rep,y)=>{const m=M[mat].clone();m.map=M[mat].map.clone();m.map.repeat.set(w/rep,d/rep);const g=new T.Mesh(new T.PlaneGeometry(w,d),m);g.rotation.x=-PI/2;g.position.set(x,y,z);g.receiveShadow=true;root.add(g);return g};
  pad(42,16,-10,0,'concrete',5,-.012);pad(160,74,26,2,'asphalt',9,-.035);pad(44,20,33,-15,'concrete',5,-.02);
  k.box(42.3,.16,.18,'concrete',[-10,.05,8]);k.box(42.3,.16,.18,'concrete',[-10,.05,-8]);k.box(.18,.16,16,'concrete',[-31.1,.05,0]);
  for(let i=0;i<22;i++)k.box(1.6,.012,.13,'paintW',[13+i*3.2,-.022,5.6]);
  for(const z of[-1.5,2.3])k.box(13,.012,.11,'paint',[13.7,-.022,z]);

  /* ---------- horizontal tanks T1..T6 ---------- */
  const Tz=5,Tr=1.25,Ty=2.15;W.tLiquid=[];W.tValve=[];
  const liqGeo=(()=>{const s=new T.Shape(),h=.35,a=Math.asin(h/1.12);s.absarc(0,0,1.12,PI-a,2*PI+a,false);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:2*Tz-.3,bevelEnabled:false,curveSegments:24});g.translate(0,0,-Tz+.15);return g})();
  M.bitumen=new T.MeshStandardMaterial({color:'#1a0d07',metalness:.15,roughness:.14,side:2,emissive:'#3a1605',emissiveIntensity:.55});
  TXX.forEach((x,i)=>{
    k.g='ttank';k.cyl(Tr,2*Tz,'ttank',[x,Ty,0],[PI/2,0,0],Tr,48);
    for(const s of[-1,1])k.add(new T.SphereGeometry(Tr,36,12,0,2*PI,0,PI/2),'ttank',[x,Ty,s*Tz],[s*PI/2,0,0],[1,.28,1]);
    k.g='static';
    for(const z of[-3.9,-1.3,1.3,3.9])k.add(new T.CylinderGeometry(Tr+.014,Tr+.014,.07,48,1,true),'steel',[x,Ty,z],[PI/2,0,0]);
    for(const z of[-3.2,3.2]){k.box(1.9,.95,.22,'frame',[x,.5,z]);k.box(2.1,.06,.5,'frame',[x,.03,z]);}
    k.cyl(.28,.25,'steel',[x,3.5,.6]);k.cyl(.33,.05,'blue',[x,3.64,.6]);k.cyl(.05,.9,'steel',[x,3.8,-.9]);k.add(new T.ConeGeometry(.12,.12,16),'steel',[x,4.3,-.9]);
    // pool-type ladder: stainless rails run past the top and curve back down onto the tank, so a person steps through between them
    for(const s of[-1,1]){const X=x+s*.27;k.pipe([[X,0,5.62],[X,4.5,5.62],[X,4.5,4.62],[X,3.44,4.62]],.023,'steel',.48);k.cyl(.06,.02,'steel',[X,.01,5.62]);
      for(const y of[1.05,2.85]){const zz=5+.35*Math.sqrt(1-(.0729+(y-Ty)**2)/1.5625);k.rod([X,y,5.62],[X,y,zz-.01],.014,'steel',8)}}
    for(let y=.3;y<3.4;y+=.3)k.box(.52,.028,.085,'steel',[x,y,5.62],[0,0,0],.01);
    // walkway and handrail along the crown, from the ladder to the manhole
    k.box(.74,.035,4.42,'frame',[x,3.455,3.31]);for(let z=1.2;z<5.5;z+=.12)k.box(.7,.006,.02,'steel',[x,3.476,z]);
    for(const s of[-1,1]){const X=x+s*.42;for(const z of[4.62,3.5,2.4,1.25,.1])k.rod([X,3.32,z],[X,4.5,z],.019,'yellow',10);for(const y of[4.5,3.98])k.rod([X,y,4.62],[X,y,.1],.019,'yellow',10)}
    for(const y of[4.5,3.98])k.rod([x-.42,y,.1],[x+.42,y,.1],.019,'yellow',10);
    // number plate
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#14406e';g.beginPath();g.arc(128,128,124,0,7);g.fill();g.fillStyle='#fff';g.font='700 132px Barlow,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('T'+(i+1),128,136);
    const tt=new T.CanvasTexture(c);tt.colorSpace=T.SRGBColorSpace;const pl=new T.Mesh(new T.CircleGeometry(.3,40),new T.MeshStandardMaterial({map:tt,roughness:.5}));pl.position.set(x-.62,2.3,5.655);root.add(pl);k.cyl(.31,.02,'frame',[x-.62,2.3,5.64],[PI/2,0,0],.31,40);k.rod([x-.27,2.3,5.62],[x-.6,2.3,5.62],.012,'steel',8);
    // liquid
    const q=new T.Mesh(liqGeo,M.bitumen);q.position.set(x,Ty,0);q.visible=false;root.add(q);W.tLiquid.push(q);
    // outlet and inlet branches with valves
    k.g='xline';k.pipe([[x,1.0,3.8],[x,.3,3.8]],.07,'ex');k.pipe([[x,3.7,-3.5],[x,3.7,-2.4],[x,3.25,-2.4]],.07,'ex',.2);k.g='static';
    W.tValve.push([wheelValve(root,[x,.66,3.8],[1,0,0],.62),wheelValve(root,[x,3.7,-2.98],[1,0,0],.62)]);
  });

  /* ---------- existing and plant pipework ---------- */
  const X0=-25;
  const P={
    header:[[X0,.215,3.8],[-2.4,.215,3.8]],suct:[[-2.4,.215,3.8],[9.35,.215,3.8]],
    dis:[[9.75,.42,3.8],[11,.42,3.8],[11,5.6,3.8],[24,5.6,3.8],[24,5.6,-13],[24,8.2,-13],[27.6,8.2,-13],[27.6,9.02,-13]],
    ret:[[27.42,9.2,-13],[23.2,9.2,-13],[23.2,3.7,-13],[23.2,3.7,-3.5],[-.6,3.7,-3.5]],
    rhead:[[-.6,3.7,-3.5],[X0,3.7,-3.5]],
  };
  k.g='xline';for(const n in P)k.pipe(P[n],.125,'ex',.35);
  k.pipe([[X0-.5,.215,3.8],[X0,.215,3.8]],.125,'ex');k.pipe([[-.6,3.7,-3.24],[-.6,3.7,-3.5]],.1,'ex');k.pipe([[-2.4,.215,3.56],[-2.4,.215,3.8]],.1,'ex');
  k.g='static';
  for(let x=-25;x<22;x+=3.6){const X=x+1.8;if(X>-2.2&&X<1.3)continue;for(const z of[-3.28,-3.72])k.box(.09,3.58,.09,'frame',[X,1.79,z]);k.box(.1,.1,.66,'frame',[X,3.53,-3.5])}
  for(const X of[12,18]){for(const z of[3.45,4.15])k.box(.16,5.4,.16,'frame',[X,2.7,z]);k.box(.18,.18,.95,'frame',[X,5.38,3.8]);k.rod([X,.3,3.45],[X,5.2,4.15],.035,'frame')}
  for(const z of[3.1,-3.9,-9]){for(const x of[23.6,24.4])k.box(.18,5.4,.18,'frame',[x,2.7,z]);k.box(1.05,.18,.18,'frame',[24,5.38,z]);k.rod([23.6,.3,z],[24.4,5.2,z],.035,'frame')}
  k.box(.4,.5,8,'yellow',[24,5.05,-.4]);// height bar on pipe bridge
  for(let z=-3.8;z<3.4;z+=.9)k.box(.42,.52,.42,'dark',[24,5.05,z]);
  for(let x=-24;x<9;x+=3)k.box(.12,.1,.36,'frame',[x,.05,3.8]);
  k.cyl(.12,3.2,'yellow',[22.9,1.6,2.9]);

  /* ---------- pump P1 ---------- */
  k.box(2.1,.16,.8,'frame',[9.9,.08,4.15]);k.cyl(.24,.5,'red',[9.55,.42,3.95],[PI/2,0,0],.24,32);k.cyl(.29,.06,'red',[9.55,.42,3.68],[PI/2,0,0],.29,32);k.cyl(.29,.06,'red',[9.55,.42,4.22],[PI/2,0,0],.29,32);
  k.cyl(.12,.3,'yellow',[9.55,.42,4.38],[PI/2,0,0]);k.pipe([[9.2,.215,3.8],[9.35,.215,3.8],[9.35,.42,3.8]],.1,'steel',.08);
  k.add(new RoundedBoxGeometry(.6,.56,.5,3,.06),'green',[9.55,.46,4.85]);for(let i=0;i<12;i++)k.add(new T.TorusGeometry(.3,.012,6,28),'green',[9.55,.46,4.63+i*.045]);k.box(.24,.14,.24,'green',[9.55,.82,4.8]);

  /* ---------- area dressing ---------- */
  for(const[x,z]of[[-31.5,9],[-4,9],[18,8],[44,7],[18,-6.5]]){k.cyl(.11,9,'hv',[x,4.5,z],[0,0,0],.07);k.box(1.3,.05,.05,'hv',[x,9,z]);for(const s of[-.6,.6]){k.box(.5,.09,.28,'dark',[x+s,9,z]);k.box(.42,.02,.22,'lampW',[x+s,8.94,z])}}
  for(const[x,z]of[[7.4,-1.7],[7.4,2.6],[19.6,2.7],[19.6,-1.9]]){k.add(new T.ConeGeometry(.17,.62,20),'hivis',[x,.33,z]);k.cyl(.11,.1,'paintW',[x,.38,z],[0,0,0],.085);k.box(.4,.04,.4,'dark',[x,0,z])}
  for(let i=0;i<5;i++)k.cyl(.29,.88,i%2?'blue':'red',[2.5+i*.64,.44,7.2],[0,0,0],.29,24);
  k.box(1.1,2,.55,'red',[6.9,1,6.9],[0,0,0],.03);// fire point

  /* ---------- tanker ---------- */
  const tk=new T.Group();root.add(tk);W.tanker=tk;const q=new Kit();q.g='tkr';
  q.add(new T.CylinderGeometry(1,1,8.2,48),'tkr',[4.6,2.16,0],[0,0,PI/2],[1.02,1,1.2]);
  for(const s of[0,1])q.add(new T.SphereGeometry(1,40,12,0,2*PI,0,PI/2),'tkr',[.5+s*8.2,2.16,0],[0,0,s?-PI/2:PI/2],[1.02,.26,1.2]);
  q.g='body';
  for(const x of[1,2.9,4.8,6.7,8.3])q.add(new T.TorusGeometry(1,.022,8,56),'chrome',[x,2.16,0],[0,PI/2,0],[1.215,1.035,1]);
  q.box(8.6,.24,.95,'dark',[4.9,1.06,0]);q.box(7.2,.05,.75,'steel',[4.6,3.24,0]);for(const z of[-.38,.38]){q.rod([1.2,3.72,z],[8,3.72,z],.018,'chrome');for(let x=1.2;x<8.1;x+=1.13)q.rod([x,3.24,z],[x,3.72,z],.014,'chrome',8)}
  for(const x of[2.6,4.6,6.6]){q.cyl(.27,.16,'steel',[x,3.33,0]);q.cyl(.3,.04,'chrome',[x,3.42,0])}
  for(const dz of[-.2,.2])q.rod([.28,1,dz],[.28,3.7,dz],.018,'chrome');for(let y=1.1;y<3.6;y+=.3)q.rod([.28,y,-.2],[.28,y,.2],.012,'chrome',8);
  q.pipe([[1.1,1.25,0],[.2,1.25,0]],.085,'steel');q.cyl(.15,.06,'steel',[.16,1.25,0],[0,0,PI/2]);q.add(new T.SphereGeometry(.13,20,14),'valve',[.45,1.25,0]);
  q.box(.1,.16,2.45,'red',[.12,.84,0]);for(const z of[-1.05,1.05]){q.box(.05,.13,.3,'lampR',[.06,.85,z])}q.box(.06,.3,.9,'paint',[.08,1.66,.0].map((v,i)=>i==1?1.72:v));
  const wheel=(x,z,d)=>{q.add(new T.TorusGeometry(.37,.15,14,36),'rubber',[x,.52,z],[0,0,0],[1,1,1.15]);q.cyl(.27,.24,'chrome',[x,.52,z],[PI/2,0,0],.27,24);q.cyl(.1,.32,'dark',[x,.52,z],[PI/2,0,0])};
  for(const x of[1.5,2.75,4,9.2,10.5,13.2])for(const z of[-1.02,1.02]){wheel(x,z);if(x<11)wheel(x,z*.69)}
  for(const s of[-1,1]){q.box(4.2,.07,.5,'dark',[2.75,1.06,s*.98]);q.box(1.5,.5,.55,'steel',[6.3,.75,s*.9],[0,0,0],.05)}
  // tractor cab
  q.box(6,.26,.9,'dark',[11.4,.86,0]);q.box(2.15,2.55,2.44,'cab',[12.95,2.3,0],[0,0,0],.16);q.box(1.9,.55,2.2,'cab',[12.7,3.72,0],[0,0,-.1],.12);q.box(.05,.95,2.1,'glass',[14.03,2.72,0]);for(const s of[-1,1]){q.box(1.05,.8,.03,'glass',[13.25,2.75,s*1.225]);q.box(.16,.5,.24,'dark',[14.0,2.75,s*1.42]);q.box(.06,.2,.42,'lampW',[14.05,1.35,s*.9]);q.cyl(.34,1.1,'chrome',[11.1,.86,s*.92],[0,0,PI/2])}
  q.box(.08,.62,2.3,'dark',[14.06,1.72,0]);q.box(.3,.5,2.46,'dark',[14.0,.78,0],[0,0,0],.06);q.cyl(.06,2.2,'chrome',[11.72,2.6,-1.05]);
  q.g='stripe';q.box(7.4,.16,2.47,'blue',[4.6,2.05,0]);
  const tg=q.build(tk);delete tg.stripe;
  const tq=new T.Mesh(new T.BoxGeometry(1,1,1),M.bitumen);W.tankerLiquid=tq;{const s=new T.Shape(),n=40;for(let i=0;i<=n;i++){const a=PI+PI*i/n;s.lineTo(1.12*Math.cos(a),.94*Math.sin(a))}const g=new T.ExtrudeGeometry(s,{depth:8,bevelEnabled:false});g.rotateY(PI/2);tq.geometry=g;tq.position.set(.6,2.16,0);tk.add(tq)}
  tk.position.set(60,0,.4);
  // hose from tanker valve to the pit opening
  const hpts=[[7.5,1.25,.4],[7.0,1.22,.4],[6.55,1.46,.4],[6.0,1.5,.4],[5.8,1.25,.4],[5.78,.92,.4]];
  const hose=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hpts.map(p=>V(...p))),60,.075,12),M.rubber);hose.castShadow=true;root.add(hose);W.hose=hose;
  W.flows.hose=flowTube(root,hpts,.083,2.2,-1);
  W.pour=new T.Mesh(new T.CylinderGeometry(.05,.075,1,14,1,true),flowMat(1,2.4));W.pour.material.userData.u.uB.value=1;root.add(W.pour);W.pour.position.set(5.78,.5,.4);

  /* ---------- containerised plant, CSD3000 type (simplified) ---------- */
  plant(k,W,root);
  progress(.45);

  /* ---------- quarry, stockpiles, trees ---------- */
  terrain(root,k,low);
  W.groups=k.build(root);

  /* ---------- VT1 from CAD ---------- */
  const {default:b64}=await import('./model.js');progress(.7);
  const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
  const g=await new GLTFLoader().parseAsync(bin.buffer,'');g.scene.updateMatrixWorld(true);
  const N={};const cad=new T.Group();root.add(cad);W.cad=cad;
  const mk=(name,geo,mat)=>{const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;m.name=name;cad.add(m);return m};
  g.scene.traverse(o=>{if(!o.isMesh)return;const name=(o.name.includes('__')?o.name:o.parent.name);const[gr,mt]=name.split('__');
    const ge=o.geometry;const pa=ge.attributes.position,na=ge.attributes.normal,np=new Float32Array(pa.count*3),nn=new Float32Array(pa.count*3),v=V(0,0,0),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld).toArray(np,i*3);v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize().toArray(nn,i*3)}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(np,3));G.setAttribute('normal',new T.BufferAttribute(nn,3));G.setIndex(ge.index);
    (N[gr]??=[]).push([G,mt])});
  const PARTS={};
  const addPart=(n,pivot,mats={})=>{const grp=new T.Group();if(pivot)grp.position.set(...pivot);for(const[G,mt]of N[n]||[]){if(pivot)G.translate(-pivot[0],-pivot[1],-pivot[2]);const m=mk(n,G,M[mats[mt]||mt]);grp.add(m)}cad.add(grp);PARTS[n]=grp;return grp};
  const split=(n,test)=>{const A=[],B=[];for(const[G,mt]of N[n]){const ng=G.toNonIndexed(),p=ng.attributes.position,qn=ng.attributes.normal,o=[[[],[]],[[],[]]];for(let i=0;i<p.count;i+=3){const cx=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,cy=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,cz=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,w=test(cx,cy,cz)?0:1;for(let j=0;j<3;j++){o[w][0].push(p.getX(i+j),p.getY(i+j),p.getZ(i+j));o[w][1].push(qn.getX(i+j),qn.getY(i+j),qn.getZ(i+j))}}
    o.forEach(([a,b],w)=>{if(!a.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('normal',new T.Float32BufferAttribute(b,3));(w?B:A).push([g,mt])})}N[n+'0']=A;N[n+'1']=B};
  split('hdoors',(x,y,z)=>z>0);split('pitlid',(x,y)=>y>1.0761);
  const clip=[new T.Plane(V(1,0,0),1e3),new T.Plane(V(1,0,0),1e3)];W.clip=clip;
  for(const[a,b]of[['cshell','inner'],['cclad','clad'],['cwool','wool'],['cbit','bitumen']]){own(a,b);M[a].clippingPlanes=clip;M[a].clipIntersection=true;M[a].clipShadows=true;M[a].side=2}
  own('hot','copper',{emissive:new T.Color('#ff3b00'),emissiveIntensity:0});own('sleeve','steel',{emissive:new T.Color('#ff2c00'),emissiveIntensity:0});
  addPart('static');addPart('sup');addPart('roof',null,{steel:'xroof'});addPart('shell',null,{inner:'cshell'});addPart('cladding',null,{clad:'cclad'});addPart('wool',null,{wool:'cwool'});
  addPart('agit');addPart('sleeves',null,{steel:'sleeve'});addPart('heaters',null,{copper:'hot'});addPart('coil');
  addPart('m2lid',[-.782,9.396,.7]);addPart('m1cover',[-1.11,1.5,1.11]);addPart('m1bolts',[-1.11,1.5,1.11]);addPart('gate',[.32,9.6,1.376]);
  addPart('hdoors0',[1.662,.46,1.042]);addPart('hdoors1',[1.662,.46,-1.042]);addPart('pitbody',null,{pit:'xpit'});addPart('pitlid0',[5.51,1.078,.4]);addPart('pitlid1');
  addPart('v3wheel',[-1.855,.587,0]);addPart('v4wheel',[-.972,3.7,-2.6]);
  for(const L of'ABC'){addPart('pipe'+L,null,{steel:'xsteel'});addPart('jack'+L,null,{steel:'xsteel'});addPart('clad'+L)}
  W.parts=PARTS;

  /* ---------- liquids in VT1 and pit ---------- */
  const R=1.335,vl=new T.Group();root.add(vl);
  const side=new T.Mesh(new T.CylinderGeometry(R,R,1,64,1,true),M.cbit);side.position.y=.5;const top=new T.Mesh(new T.CircleGeometry(R,64),M.cbit);top.rotation.x=-PI/2;top.position.y=1;
  const faces=[0,1].map(()=>{const m=new T.Mesh(new T.PlaneGeometry(R,1),M.bitumen);m.geometry.translate(R/2,.5,0);vl.add(m);return m});vl.add(side,top);W.vt={g:vl,faces,top,R};
  const pl=new T.Mesh(new T.BoxGeometry(1.23,1,1.48),M.bitumen);root.add(pl);W.pitLiquid=pl;
  // film running down the tank wall from each short inlet
  W.films=[1,-1].map(s=>{const a=Math.atan2(.86,s*.6),sh=new T.CylinderGeometry(1.336,1.336,1,10,1,true,0,.2);const uv=sh.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,1-uv.getY(i),uv.getX(i));const m=new T.Mesh(sh,flowMat(6,1.5));m.rotation.y=a+PI/2-.1;m.material.userData.u.uB.value=1;root.add(m);m.visible=false;return m});

  /* ---------- flows ---------- */
  const F=(n,p,r=.1,s=1.7,b=.35)=>W.flows[n]=flowTube(root,p,r,s,b);
  F('A',[[5.2,.15,-.75],[5.2,.15,-1.29],[5.2,.3,-1.44],[5.2,.3,-1.85],[.6,.3,-1.85],[.6,9.9,-1.85],[.6,9.9,-.86],[.6,8.9,-.86],[.72,8.74,-1.02]],.085,2.1,.22);
  F('B',[[-1.3,.215,0],[-2.4,.215,0],[-2.4,.215,3.8]],.085);F('C',[[-.6,3.7,-3.5],[-.6,3.7,-1.85],[-.6,9.9,-1.85],[-.6,9.9,-.86],[-.6,8.9,-.86],[-.72,8.74,-1.02]],.085,1.8,.22);
  for(const n in P)F(n,P[n],.095,n=='dis'||n=='ret'?2.4:1.7);
  W.flows.tout=TXX.map(x=>flowTube(root,[[x,1.0,3.8],[x,.25,3.8]],.055,1.4));W.flows.tin=TXX.map(x=>flowTube(root,[[x,3.7,-3.5],[x,3.7,-2.4],[x,3.1,-2.4]],.055,1.4,.2));
  F('W',[[27.78,9.2,-13],[28.8,9.2,-13],[28.8,8.75,-13]],.06,1.5,.18);F('Mx',[[28.8,7.86,-13],[28.8,7.1,-13],[30.1,6.75,-13],[30.9,6.45,-13]],.06,1.9,.2);

  /* ---------- people ---------- */
  await loadCrew();W.w1=worker(0,'Y',0);W.w2=worker(1,'Y',1);W.w3=worker(2,'W',0);root.add(W.w1.g,W.w2.g,W.w3.g);
  /* ---------- steam ---------- */
  W.steam=[];const sm=new T.SpriteMaterial({map:TX.puff,color:'#dfe3e8',transparent:true,depthWrite:false,opacity:.4});
  const puff=(x,y,z,n,rise,size,spread,key)=>{for(let i=0;i<n;i++){const s=new T.Sprite(sm.clone());s.userData={x,y,z,rise,size,spread,ph:i/n,key,a:rnd()*7};root.add(s);W.steam.push(s)}};
  puff(38.6,22.6,-17.4,low?8:16,15,6.5,5,'stack');puff(5.78,1.15,.4,low?4:8,1.7,.9,.35,'pit');puff(-.52,9.45,.7,low?4:7,2,.8,.35,'hatch');puff(31,3.1,-13,low?3:7,2.6,2,1,'load');
  progress(1);return W}

/* ---------- small hand-wheel valve ---------- */
export function wheelValve(root,p,ax,s=1){
  const g=new T.Group();g.position.set(...p);g.scale.setScalar(s);const k=new Kit();
  k.add(new T.SphereGeometry(.13,24,16),'valve');if(Math.abs(ax[0])){k.cyl(.05,.28,'valve',[.18,0,0],[0,0,PI/2])}
  for(const y of[-.14,.14])k.cyl(.15,.04,'steel',p[1]>3?[0,0,y]:[0,y,0],p[1]>3?[PI/2,0,0]:[0,0,0]);k.build(g);
  const w=new T.Group();w.position.x=.36;k.add(new T.TorusGeometry(.17,.018,10,32),'red',[0,0,0],[0,PI/2,0]);k.rod([0,-.16,0],[0,.16,0],.011,'red',8);k.rod([0,0,-.16],[0,0,.16],.011,'red',8);k.cyl(.02,.12,'steel',[-.05,0,0],[0,0,PI/2]);k.build(w);g.add(w);root.add(g);return w}

/* ---------- plant ---------- */
function container(k,x,y,z,l,h,w,mat,ribs=true){ // open-mesh container shell built from panels with ribs
  const t=.05,f='pframe';
  k.box(l,t,w,mat,[x,y+h,z]);k.box(l,.1,w,f,[x,y+.05,z]);
  for(const s of[-1,1]){k.box(l,h,t,mat,[x,y+h/2,z+s*w/2]);if(ribs)for(let i=.3;i<l-.2;i+=.3)k.box(.12,h-.34,.035,mat,[x-l/2+i,y+h/2,z+s*(w/2+.03)])}
  for(const s of[-1,1])k.box(t,h,w,mat,[x+s*l/2,y+h/2,z]);
  for(const a of[-1,1])for(const b of[-1,1]){k.box(.17,h,.17,f,[x+a*(l/2-.05),y+h/2,z+b*(w/2-.05)]);for(const c of[0,h])k.box(.2,.14,.2,'frame',[x+a*(l/2-.05),y+c+(c?-.03:.05),z+b*(w/2-.05)])}
  for(const b of[-1,1])for(const c of[.07,h-.05])k.box(l,.14,.1,f,[x,y+c,z+b*(w/2-.01)])}
const own2=(k,o)=>{M[k]=new T.MeshStandardMaterial(o)};
function plant(k,W,root){
  const{x,z,lo}=PL,w=2.5;
  // support frame and truck lane
  k.g='pframe';for(const a of[-5.9,-2.6,2.6,5.9])for(const b of[-1.2,1.2])k.box(.3,lo,.3,'pframe',[x+a,lo/2,z+b]);
  for(const b of[-1.2,1.2]){for(const s of[-1,1]){k.rod([x+s*5.9,.3,z+b],[x+s*2.6,lo-.3,z+b],.06,'pframe');k.rod([x+s*2.6,.3,z+b],[x+s*5.9,lo-.3,z+b],.06,'pframe')}}
  k.g='plant';
  container(k,x,lo,z,12.2,2.9,w,'pbox');                        // mixer container
  // weigh container with a doorway on the front side
  {const y=PL.wf-.05,h=2.95,l=12.2;k.box(l,.05,w,'pbox',[x,y+h,z]);k.box(l,h,.05,'pbox',[x,y+h/2,z-w/2]);for(let i=.3;i<l-.2;i+=.3)k.box(.12,h-.34,.035,'pbox',[x-l/2+i,y+h/2,z-w/2-.03]);
    const dx0=26.3,dx1=27.3;k.box(dx0-(x-l/2),h,.05,'pbox',[(x-l/2+dx0)/2,y+h/2,z+w/2]);k.box(x+l/2-dx1,h,.05,'pbox',[(x+l/2+dx1)/2,y+h/2,z+w/2]);k.box(1,h-2.15,.05,'pbox',[26.8,y+2.15+(h-2.15)/2,z+w/2]);for(let i=27.6;i<37;i+=.3)k.box(.12,h-.34,.035,'pbox',[i,y+h/2,z+w/2+.03]);
    for(const s of[-1,1])k.box(.05,h,w,'pbox',[x+s*l/2,y+h/2,z]);k.g='pframe';for(const a of[-1,1])for(const b of[-1,1])k.box(.17,h,.17,'pframe',[x+a*6.05,y+h/2,z+b*1.2]);k.box(l,.1,w,'pframe',[x,y+.02,z]);for(const b of[-1,1])k.box(l,.14,.1,'pframe',[x,y+h,z+b*1.24]);k.g='plant'}
  for(const b of[-1,1])container(k,x,10.4,z+b*1.26,12.2,2.9,w,'pbox2');container(k,x,13.35,z,12.2,2.9,w,'pbox2');  // hot stone bins
  container(k,x,16.3,z,13.6,3.2,2.9,'pbox');                     // drying and screening drum
  k.g='pdrum';k.cyl(1.22,10.6,'hop',[x,17.9,z],[0,0,PI/2],1.22,40);for(const a of[-4,-1.4,1.4,4])k.cyl(1.3,.16,'pframe',[x+a,17.9,z],[0,0,PI/2],1.3,40);
  k.g='plant';k.cyl(.62,1.7,'pbox',[x-7.6,17.9,z],[0,0,PI/2],.5);k.cyl(.75,.5,'blue',[x-8.6,17.9,z],[0,0,PI/2]);
  // filter, stack, duct
  for(const y of[3.4,6.4])for(const b of[0,1])container(k,x,y,z-3.4-b*2.55,12.2,2.95,2.5,'pbox2');k.g='static';for(const a of[-5.9,-2.6,2.6,5.9])for(const b of[-2.3,-7])k.box(.26,3.4,.26,'frame',[x+a,1.7,z+b]);
  k.cyl(.62,20,'hv',[38.6,12.4,-17.4],[0,0,0],.55,36);k.cyl(.9,2.2,'frame',[38.6,1.3,-17.4]);k.box(1.6,1.5,1.5,'blue',[38.4,3.6,-17.4],[0,0,0],.08);
  k.pipe([[x+5,16.9,z-1.4],[x+5,16.9,z-4.6],[x+5,9.2,z-4.6]],.48,'hv',1);
  // filler silo, control cabin, stairs
  k.cyl(1.35,10,'box',[40.6,8.8,-12.4],[0,0,0],1.35,36);k.add(new T.ConeGeometry(1.35,2,36),'box',[40.6,2.8,-12.4],[PI,0,0]);for(const a of[0,1,2,3])k.box(.18,4,.18,'frame',[40.6+1.1*Math.cos(a*PI/2+.78),2,-12.4+1.1*Math.sin(a*PI/2+.78)]);
  k.box(6.1,.2,2.6,'frame',[18.4,2.5,-13]);for(const a of[-2.9,2.9])for(const b of[-1.1,1.1])k.box(.18,2.5,.18,'frame',[18.4+a,1.25,-13+b]);k.box(6,2.7,2.5,'box',[18.4,3.95,-13],[0,0,0],.05);k.box(5.2,1.15,2.54,'glass',[18.6,4.3,-13]);k.box(.03,1.15,2.1,'glass',[21.42,4.3,-13]);
  // outside platform and ladder to the weigh floor
  k.g='static';k.box(2.4,.07,1.15,'frame',[27.2,PL.wf,-11.12]);for(const[a,b]of[[26,-10.58],[28.4,-10.58],[28.4,-11.7]])k.rod([a,PL.wf,b],[a,PL.wf+1.1,b],.022,'yellow');k.rod([26,PL.wf+1.1,-10.58],[27.55,PL.wf+1.1,-10.58],.022,'yellow');k.rod([28.35,PL.wf+1.1,-10.58],[28.4,PL.wf+1.1,-10.58],.022,'yellow');k.rod([28.4,PL.wf+1.1,-10.58],[28.4,PL.wf+1.1,-11.7],.022,'yellow');k.rod([26,PL.wf+1.1,-10.58],[26,PL.wf+1.1,-11.7],.022,'yellow');
  for(const a of[27.7,28.2])k.rod([a,0,-10.5],[a,PL.wf+1.1,-10.5],.024,'yellow');for(let y=.3;y<PL.wf+.1;y+=.3)k.rod([27.7,y,-10.5],[28.2,y,-10.5],.013,'yellow',8);for(let y=2.5;y<PL.wf+1;y+=.9){k.add(new T.TorusGeometry(.42,.016,6,24,PI),'yellow',[27.95,y,-10.5],[PI/2,0,0])}
  // cold feed bins, belts, stockpiles
  k.box(33.6,.5,1.1,'frame',[(37.9+70)/2,9.35,-13],[0,0,Math.atan2(-14.9,32.2)]);for(let i=0;i<5;i++){const t=.12+i*.19,X=37.9+32.1*t,Y=16.9-14.9*t-.3;for(const b of[-.5,.5])k.box(.2,Y,.2,'frame',[X,Y/2,-13+b])}
  k.add(new T.BoxGeometry(35.4,.05,.8),'rubber',[(37.9+70)/2,9.68,-13],[0,0,Math.atan2(-14.9,32.2)]);k.box(30,.12,.9,'rubber',[84,1.15,-13]);
  for(let i=0;i<9;i++){const X=71.5+i*3;k.box(2.8,1.7,2.5,i%2?'box2':'box',[X,3.3,-13],[0,0,0],.04);k.add(new T.CylinderGeometry(1.95,.6,1.1,4),'box',[X,1.95,-13],[0,PI/4,0],[1,1,.9]);k.add(new T.ConeGeometry(1.25,.7,24),'agg',[X,4.4,-13]);for(const a of[-1.3,1.3])k.box(.14,2.5,.14,'frame',[X+a,1.25,-11.8])}
  for(const[a,b,r,h,m]of[[74,-30,9,6.5,'agg'],[92,-33,11,7.5,'agg'],[110,-26,9,6,'sand'],[108,2,10,6.5,'agg'],[88,24,8,5,'sand']])k.add(new T.ConeGeometry(r,h,40,6),m,[a,h/2-.1,b]);

  own2('pin',{color:'#4b555c',metalness:.1,roughness:.75});k.g='inside';k.box(12,2.8,.03,'pin',[x,PL.wf+1.45,z-1.17]);k.box(12,2.75,.03,'pin',[x,lo+1.45,z-1.17]);k.box(12,.05,2.3,'pin',[x,PL.wf+.02,z]);
  /* inside: aggregate weigher, mixer, bitumen weigher, 3-way valve */
  k.g='inside';
  k.add(new T.CylinderGeometry(1.35,.55,1.5,4),'steel',[32.7,8.9,z],[0,PI/4,0],[1.15,1,.85]);k.box(2.2,.5,1.6,'steel',[32.7,9.9,z]);k.box(.8,.12,.7,'dark',[32.7,8.1,z]);
  k.cyl(.45,.9,'steel',[35.3,9,z]);k.add(new T.ConeGeometry(.45,.6,24),'steel',[35.3,8.25,z],[PI,0,0]);
  for(const s of[-1,1]){k.box(3.1,1.25,.05,'steel',[31.2,5.9,z+s*.92]);k.box(.05,1.25,1.84,'steel',[31.2+s*1.55,5.9,z])}for(const b of[-.42,.42])k.add(new T.CylinderGeometry(.56,.56,3.1,24,1,true,0,PI),'hop',[31.2,5.45,z+b],[0,0,PI/2]);
  k.box(1,.55,1.5,'green',[33.5,5.6,z],[0,0,0],.06);
  k.pipe([[30.3,6.5,z],[32.2,6.5,z]],.045,'chrome');for(let i=0;i<7;i++)k.cyl(.02,.16,'chrome',[30.4+i*.28,6.4,z]);
  // hopper hung from three load cells
  const H=[28.8,8.35,-13];W.hopper=H;k.g='hopper';k.add(new T.CylinderGeometry(.46,.46,.62,40,1,true),'hglass',[H[0],8.55,H[2]]);k.add(new T.CylinderGeometry(.46,.09,.36,40,1,true),'hglass',[H[0],8.06,H[2]]);k.cyl(.48,.03,'steel',[H[0],8.86,H[2]],[0,0,0],.48,40);
  k.g='inside';for(let i=0;i<3;i++){const a=i*2*PI/3+.5,X=H[0]+.58*Math.cos(a),Z=H[2]+.58*Math.sin(a);k.rod([X,10.25,Z],[X,9.2,Z],.016,'steel');k.box(.11,.2,.11,'chrome',[X,9.12,Z],[0,-a,0],.02);k.rod([X,9.02,Z],[X,8.74,Z],.012,'steel');k.box(.18,.05,.1,'steel',[H[0]+.5*Math.cos(a),8.72,H[2]+.5*Math.sin(a)],[0,-a,0])}
  k.cyl(.1,.14,'valve',[H[0],7.84,H[2]]);k.box(.26,.12,.12,'dark',[H[0]+.22,7.84,H[2]]);k.pipe([[28.8,7.8,-13],[28.8,7.1,-13],[30.1,6.75,-13],[30.9,6.45,-13]],.075,'xsteel',.2);
  k.pipe([[27.8,9.2,-13],[28.8,9.2,-13],[28.8,8.86,-13]],.075,'xsteel',.18);
  // valve body: inlet below, return to the left, weigher to the right
  const Q=[27.6,9.2,-13];W.valveAt=Q;
  for(const[a,b]of[[[0,-1,0],1],[[-1,0,0],1],[[1,0,0],1]]){const P2=[Q[0]+a[0]*.24,Q[1]+a[1]*.24,Q[2]];k.cyl(.15,.035,'steel',P2,a[0]?[0,0,PI/2]:[0,0,0],.15,28);for(let i=0;i<8;i++){const t=i*PI/4,o=a[0]?[0,Math.cos(t)*.12,Math.sin(t)*.12]:[Math.cos(t)*.12,0,Math.sin(t)*.12];k.cyl(.011,.07,'dark',[P2[0]+o[0],P2[1]+o[1],P2[2]+o[2]],a[0]?[0,0,PI/2]:[0,0,0],.011,8)}}
  k.cyl(.035,.16,'chrome',[Q[0],Q[1]+.24,Q[2]]);k.box(.2,.06,.2,'steel',[Q[0],Q[1]+.31,Q[2]]);k.box(.44,.17,.19,'dark',[Q[0],Q[1]+.43,Q[2]],[0,0,0],.03);for(const s of[-1,1])k.cyl(.07,.14,'blue',[Q[0]+s*.27,Q[1]+.43,Q[2]],[0,0,PI/2]);
  M.hglass=new T.MeshPhysicalMaterial({color:'#cfe3ea',metalness:.1,roughness:.06,transparent:true,opacity:.07,side:2,depthWrite:false});
  const body=new T.Mesh(new T.SphereGeometry(.2,40,28),M.hglass);body.position.set(...Q);root.add(body);for(const a of[[0,-1],[-1,0],[1,0]]){const c=new T.Mesh(new T.CylinderGeometry(.1,.1,.1,28,1,true),M.hglass);c.position.set(Q[0]+a[0]*.2,Q[1]+a[1]*.2,Q[2]);if(a[0])c.rotation.z=PI/2;root.add(c)}
  // turning ball: L-shaped bore from the bottom to one side
  const ball=new T.Group();ball.position.set(...Q);root.add(ball);W.ball=ball;
  const bs=new T.Mesh(new T.SphereGeometry(.152,40,28),new T.MeshStandardMaterial({color:'#eef1f3',metalness:1,roughness:.14,transparent:true,opacity:.16,depthWrite:false}));ball.add(bs);
  const bore=path([[0,-.155,0],[0,0,0],[.155,0,0]],.09),bt=new T.Mesh(new T.TubeGeometry(bore,30,.066,20,false),new T.MeshStandardMaterial({color:'#dfe4e7',metalness:1,roughness:.2,transparent:true,opacity:.1,side:2,depthWrite:false}));ball.add(bt);
  const fl=new T.Mesh(new T.TubeGeometry(bore,30,.05,16,false),flowMat(.5,1.4));fl.material.userData.u.uB.value=1;ball.add(fl);W.ballFlow=fl;
  const ind=new T.Mesh(new RoundedBoxGeometry(.3,.045,.06,2,.015),M.paint);ind.position.y=.54;const tip=new T.Mesh(new T.ConeGeometry(.05,.1,4),M.lampR);tip.rotation.z=-PI/2;tip.position.set(.19,.54,0);ball.add(ind,tip);
  // liquid in hopper
  const hl=new T.Mesh(new T.CylinderGeometry(.44,.44,.58,36),null);hl.material=M.bitumen;hl.position.set(H[0],8.3,H[2]);root.add(hl);W.hopLiquid=hl;const hc=new T.Mesh(new T.CylinderGeometry(.44,.08,.34,36),M.bitumen);hc.position.set(H[0],8.06,H[2]);root.add(hc);W.hopCone=hc;
  // mixer shafts
  W.shafts=[-.42,.42].map(b=>{const g=new T.Group();g.position.set(31.2,5.5,z+b);const q=new Kit();q.cyl(.07,3,'steel',[0,0,0],[0,0,PI/2]);for(let i=0;i<9;i++){const a=i*PI/2+(b>0?.8:0);q.rod([-1.3+i*.32,0,0],[-1.3+i*.32,Math.cos(a)*.42,Math.sin(a)*.42],.028,'steel',8);q.box(.2,.17,.04,'dark',[-1.3+i*.32,Math.cos(a)*.46,Math.sin(a)*.46],[a,.5,0])}q.build(g,false);root.add(g);return g});
  W.mix=new T.Mesh(new RoundedBoxGeometry(2.9,.5,1.6,3,.2),M.mixm=new T.MeshStandardMaterial({color:'#8f887c',roughness:.95,map:TX.rock}));W.mix.position.set(31.2,5.5,z);root.add(W.mix);
  // aggregate falling
  const n=W.low?120:320,ag=new T.InstancedMesh(new T.DodecahedronGeometry(.035),M.agg,n);ag.frustumCulled=false;root.add(ag);W.agg=ag;ag.userData.r=Array.from({length:n},()=>[rnd(),rnd(),rnd(),rnd()]);
  // door of weigh container
  const d=new T.Group();d.position.set(26.3,PL.wf,-11.75);const q=new Kit();q.box(.96,2.05,.045,'pbox2',[.5,1.115,0]);q.box(.04,.25,.1,'chrome',[.88,1.05,.05]);q.build(d);root.add(d);W.pdoor=d;
  // dispatch truck under the mixer
  const t=new T.Group();root.add(t);W.truck=t;const u=new Kit();u.box(6.4,.3,.9,'dark',[0,.85,0]);for(const s of[-1,1])u.box(4.6,1.25,.08,'box2',[-.9,1.95,s*1.15]);u.box(.08,1.25,2.3,'box2',[-3.2,1.95,0]);u.box(.08,1.6,2.3,'box2',[1.4,2.1,0]);u.box(4.6,.1,2.3,'box2',[-.9,1.34,0]);u.box(1.9,2.2,2.35,'cab',[2.6,2.05,0],[0,0,0],.14);u.box(.05,.85,2,'glass',[3.56,2.45,0]);for(const s of[-1,1]){u.box(.9,.7,.03,'glass',[2.85,2.45,s*1.18]);u.box(.05,.2,.35,'lampW',[3.57,1.25,s*.85]);for(const a of[-2.5,-1.3,2.5]){u.add(new T.TorusGeometry(.36,.15,12,30),'rubber',[a,.51,s*1]);u.cyl(.26,.22,'chrome',[a,.51,s*1],[PI/2,0,0])}}u.build(t);t.rotation.y=PI/2;t.position.set(31.2,0,-13);
  const ld=new T.Mesh(new T.ConeGeometry(1.15,.9,26,4),M.mixb=new T.MeshStandardMaterial({color:'#17130f',roughness:.9,map:TX.rock}));ld.position.set(-.9,1.8,0);ld.scale.set(1.8,1,.95);t.add(ld);W.load=ld;
  k.g='static'}

const leafGeo=low=>{const g0=new T.IcosahedronGeometry(1,low?2:3);g0.deleteAttribute('normal');g0.deleteAttribute('uv');const g=mergeVertices(g0,1e-3),p=g.attributes.position,v=V(0,0,0);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+.16*Math.sin(v.x*9+v.y*4)*Math.cos(v.z*8-v.y*6)+.12*Math.sin(v.x*19+v.z*17+v.y*21);v.multiplyScalar(k);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
/* ---------- terrain ---------- */
function terrain(root,k,low){
  const g=new T.PlaneGeometry(1500,1500,low?130:240,low?130:240);g.rotateX(-PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3),col=new T.Color();
  const h=(x,z)=>Math.sin(x*.011+1)*Math.cos(z*.013)*.5+Math.sin(x*.027+z*.019)*.28+Math.sin(x*.061-z*.043)*.13;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot((x-25)*.82,z),e=clamp((r-125)/210);let y=0;const quarry=clamp((z*-1-40)/90)*clamp((170-Math.abs(x-10))/60);
    if(e>0){y=e*(46+44*h(x,z));if(quarry>.02){const st=9,yy=y*1.35*quarry+y*(1-quarry),b=Math.floor(yy/st)*st+Math.min(st,Math.max(0,(yy%st)-st*.72)*3.6);y=lerp(yy,b,quarry)}}
    p.setY(i,y-.4);const n=h(x*3,z*3);if(quarry>.25||e<=0)col.setRGB(.58+.09*n,.53+.08*n,.45+.07*n);else col.setRGB(.17+.05*n,.25+.06*n,.11+.03*n);c.set([col.r*col.r*1.9,col.g*col.g*1.9,col.b*col.b*1.9],i*3)}
  g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();const rt=TX.rock.clone();rt.repeat.set(70,70);const tm=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:rt}));root.add(tm);
  // trees
  const n=low?260:760,a=new T.InstancedMesh(leafGeo(low),M.leaf,n*3),b=new T.InstancedMesh(new T.CylinderGeometry(.1,.16,1,6),M.bark,n),m=new T.Matrix4(),q=new T.Quaternion();let i=0,tr=0;
  while(i<n&&tr++<9000){const an=rnd()*PI*2,r=62+Math.pow(rnd(),1.5)*150,x=25+Math.cos(an)*r*1.2,z=Math.sin(an)*r;if(z<-25&&Math.abs(x-20)<120)continue;if(Math.abs(z)<10&&x>40)continue;if(Math.abs(x-45)<62&&Math.abs(z)<42)continue;
    const e=clamp((Math.hypot((x-25)*.82,z)-125)/210),y=e*(46+44*h(x,z))-.4,s=2.2+rnd()*3.2;m.compose(V(x,y+s*.6,z),q,V(1.6,s*1.3,1.6));b.setMatrixAt(i,m);
    for(let j=0;j<3;j++){q.setFromEuler(new T.Euler(rnd()*3,rnd()*3,0));m.compose(V(x+(rnd()-.5)*s*.5,y+s*(1.35+j*.45),z+(rnd()-.5)*s*.5),q,V(s*(.85-.18*j),s*(.66-.1*j),s*(.85-.18*j)));a.setMatrixAt(i*3+j,m);col.setHSL(.23+rnd()*.06,.36+rnd()*.14,.075+rnd()*.06);a.setColorAt(i*3+j,col)}q.identity();i++}
  a.count=i*3;b.count=i;M.leaf.color.set('#ffffff');a.castShadow=false;root.add(a,b)}
