// The site crew: skinned human bodies in KR uniform. Hands and feet are placed with two-bone IK, so they really hold rungs, handles and wheels.
import * as T from 'three';
import {V,clamp,lerp,smooth} from './kit.js';
import {META,BIN,IMG} from './crew.js';
const PI=Math.PI,Q=()=>new T.Quaternion(),UP=V(0,1,0);
let raw=null,mats=null;
const arr=(r,C)=>new C(raw,r[0],r[1]);
const tex=(u,srgb=true)=>{const i=new Image(),t=new T.Texture(i);i.onload=()=>t.needsUpdate=true;i.src=u;t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
export async function loadCrew(){raw=Uint8Array.from(atob(BIN),c=>c.charCodeAt(0)).buffer;
  const R=tex(IMG.clothR,false),N=tex(IMG.clothN,false),E=tex(IMG.clothR),std=o=>new T.MeshStandardMaterial({metalness:0,roughness:.9,...o});
  const cloth=u=>std({map:tex(u),normalMap:N,normalScale:new T.Vector2(1.1,1.1),roughnessMap:R,roughness:1,side:2});
  const skin=(u,c)=>new T.MeshPhysicalMaterial({map:tex(u),color:c,roughness:.56,metalness:0,sheen:.12,sheenRoughness:.5,sheenColor:new T.Color('#7a2a18'),specularIntensity:.55});
  mats={cloth:[cloth(IMG.cargo),cloth(IMG.jeans)],skin:[skin(IMG.skin0,'#c3a594'),skin(IMG.skin1,'#fff4ec'),skin(IMG.skin2,'#a98d7c')],
    boot:std({map:tex(IMG.boot),color:'#8d7a68',roughness:.72}),collar:std({color:'#15161c',roughness:.95,side:2}),pocket:std({map:tex(IMG.pocket),roughness:.9,side:2}),placket:std({map:tex(IMG.placket),roughness:.85,side:2}),
    eye:std({map:tex(IMG.eye),roughness:.1,transparent:true,alphaTest:.5}),lash:std({map:tex(IMG.lash),transparent:true,alphaTest:.25,side:2,color:'#1a1210'}),brow:[0,1,2].map(i=>std({map:tex(IMG['brow'+i]),transparent:true,alphaTest:.12,side:2,color:'#2a1f1a',depthWrite:false})),
    hatY:std({color:'#eda400',roughness:.32}),hatW:std({color:'#eef0ee',roughness:.28}),strap:std({color:'#1b1c1f',roughness:.8}),steel:std({color:'#c9cdd0',metalness:.9,roughness:.3}),hatIn:std({color:'#26282b',roughness:.9,side:2})};
  await Promise.all(Object.values(IMG).map(u=>{const i=new Image();i.src=u;return i.decode?.().catch(()=>{})}))}
const geos=[];
function geo(m,p){const k=m.n+p;if(geos[k])return geos[k];const g=new T.BufferGeometry(),a=(r,C,n,norm)=>new T.BufferAttribute(arr(r,C),n,norm);
  const q=arr(m.p[p],Uint16Array),P=new Float32Array(q.length);for(let i=0;i<q.length;i++)P[i]=q[i]/65535*3-1;
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',a(m.no[p],Int8Array,3,true));
  const u=arr(m.uv,Uint16Array),U=new Float32Array(u.length);for(let i=0;i<u.length;i++)U[i]=u[i]/65535*m.us;g.setAttribute('uv',new T.BufferAttribute(U,2));
  g.setAttribute('skinIndex',a(m.si,Uint8Array,4));g.setAttribute('skinWeight',a(m.sw,Uint8Array,4,true));g.setIndex(new T.BufferAttribute(arr(m.i,Uint16Array),1));return geos[k]=g}

/* safety helmet fitted to the head: dome with three ribs, front peak, short rim, strap and harness */
function helmet(hd,org,mat){
  const[a,b]=hd,cx=0,w=(b[0]-a[0])/2+.017,cz=(a[2]+b[2])/2-.006,d=(b[2]-a[2])/2+.012,top=b[1]+.036,base=b[1]-.064,h=top-base,g=new T.Group(),nu=72,nv=20,P=[],I=[];
  const peak=t=>{const f=Math.max(0,Math.cos(t));return .007+.05*Math.pow(f,1.9)+.006*Math.max(0,-Math.cos(t))};
  for(let j=0;j<=nv+3;j++)for(let i=0;i<=nu;i++){const t=i/nu*2*PI,s=Math.sin(t),c=Math.cos(t);let x,y,z;
    if(j<=nv){const f=j/nv*PI/2,r=Math.pow(Math.sin(f),.86);x=s*r*w;z=c*r*d;y=base+h*Math.pow(Math.cos(f),.8);const X=x/w;let rib=0;for(const q of[-.34,0,.34])rib+=Math.exp(-Math.pow((X-q)/.085,2));y+=.004*rib*smooth((Math.cos(f)-.15)/.5)}
    else{const k=(j-nv)/2,o=peak(t)*Math.min(1,k),dr=-.010*Math.min(1,k)*Math.max(0,c);x=s*(w+o*.9);z=c*(d+o);y=base+dr-.003*k-(j==nv+3?.004:0);if(j==nv+3){x=s*(w+peak(t)*.97-.001);z=c*(d+peak(t)-.001)}}
    P.push(cx+x-org.x,y-org.y,cz+z-org.z)}
  const W=nu+1;for(let j=0;j<nv+3;j++)for(let i=0;i<nu;i++){const q=j*W+i;if(j)I.push(q,q+W,q+1);I.push(q+1,q+W,q+W+1)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setIndex(I);G.computeVertexNormals();
  const n=G.attributes.normal;for(let j=0;j<=nv+3;j++){const p=j*W,q=p+nu,v=V(n.getX(p)+n.getX(q),n.getY(p)+n.getY(q),n.getZ(p)+n.getZ(q)).normalize();n.setXYZ(p,v.x,v.y,v.z);n.setXYZ(q,v.x,v.y,v.z)}
  const m2=mat.clone();m2.side=2;const A=new T.Mesh(G,m2);g.add(A);
  const ring=new T.Mesh(new T.TorusGeometry(1,.02,6,56),mats.hatIn);ring.scale.set(w-.006,d-.006,.5);ring.rotation.x=PI/2;ring.position.set(cx-org.x,base-.004-org.y,cz-org.z);g.add(ring);
  // chin strap follows the jaw
  const jw=(b[0]-a[0])/2,ch=a[1],mid=(a[2]+b[2])/2,pts=[[-jw-.002,base+.002,mid+.012],[-jw*.93,lerp(base,ch,.42),mid+.014],[-jw*.66,lerp(base,ch,.86),mid+.03],[-jw*.34,ch-.004,mid+.045],[0,ch-.007,mid+.05],[jw*.34,ch-.004,mid+.045],[jw*.66,lerp(base,ch,.86),mid+.03],[jw*.93,lerp(base,ch,.42),mid+.014],[jw+.002,base+.002,mid+.012]].map(p=>V(p[0]-org.x,p[1]-org.y,p[2]-org.z));
  const st=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.0026,6),mats.strap);g.add(st);
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});return g}

const B=META.bones,ix=Object.fromEntries(B.map((b,i)=>[b,i]));
const mat3=new T.Matrix4(),basis=(d,n)=>{const z=d.clone().cross(n).normalize(),q=Q();mat3.makeBasis(d,n.clone(),z);return q.setFromRotationMatrix(mat3)};
export function worker(kind=0,hat='Y',trousers=0){
  const me=META.people[kind],J=me.j.map(p=>V(...p)),g=new T.Group(),bones=B.map(b=>{const o=new T.Bone();o.name=b;return o});
  B.forEach((b,i)=>{const p=META.parent[i];if(p<0)g.add(bones[i]);else bones[p].add(bones[i]);bones[i].position.copy(J[i]).sub(p<0?V(0,0,0):J[p])});
  g.updateMatrixWorld(true);const sk=new T.Skeleton(bones);
  const use={skin:mats.skin[kind],shirt:mats.cloth[trousers],pants:mats.cloth[trousers],collar:mats.collar,pocket:mats.pocket,placket:mats.placket,boots:mats.boot,eye:mats.eye,lash:mats.lash,['brow'+kind]:mats.brow[kind]};
  for(const m of META.mesh){const mt=use[m.n];if(!mt)continue;const s=new T.SkinnedMesh(geo(m,kind),mt);s.castShadow=!/lash|brow|eye|pocket|placket/.test(m.n);s.receiveShadow=true;s.frustumCulled=false;s.name=m.n;g.add(s);s.bind(sk,new T.Matrix4())}
  bones[ix.head].add(helmet(me.head,J[ix.head],hat=='W'?mats.hatW:mats.hatY));
  const at=n=>J[ix[n]],len=(a,b)=>at(a).distanceTo(at(b)),dir=(a,b)=>at(b).clone().sub(at(a)).normalize();
  // rest frames for the limbs
  const fwd=V(0,0,1),L={};for(const s of['.L','.R']){
    const d0=dir('uarm'+s,'larm'+s),d1=dir('larm'+s,'hand'+s),n=d0.clone().cross(fwd).normalize();
    const e0=dir('uleg'+s,'lleg'+s),e1=dir('lleg'+s,'foot'+s),m=e0.clone().cross(V(0,0,-1)).normalize(),fx=(d,n)=>n.clone().addScaledVector(d,-n.dot(d)).normalize();
    const hd=dir('hand'+s,'f1'+s),palm=(s=='.L'?hd.clone().cross(fwd):fwd.clone().cross(hd)).normalize();
    L['arm'+s]={a:len('uarm'+s,'larm'+s),b:len('larm'+s,'hand'+s),qa:basis(d0,fx(d0,n)).invert(),qb:basis(d1,fx(d1,n)).invert(),d1,curl:hd.clone().cross(palm).normalize()};
    L['leg'+s]={a:len('uleg'+s,'lleg'+s),b:len('lleg'+s,'foot'+s),qa:basis(e0,fx(e0,m)).invert(),qb:basis(e1,fx(e1,m)).invert()}}
  const ank=at('foot.L').y,hipY=at('hips').y,sx=Math.abs(at('foot.L').x);
  const MQ=B.map(Q),MP=B.map(()=>V(0,0,0)),tq=Q(),tv=V(0,0,0);
  const put=(n,q)=>{const i=ix[n],p=META.parent[i];MQ[i].copy(q);if(p<0){bones[i].quaternion.copy(q);return}MP[i].copy(J[i]).sub(J[p]).applyQuaternion(MQ[p]).add(MP[p]);bones[i].quaternion.copy(tq.copy(MQ[p]).invert().multiply(q))};
  const keepP=n=>put(n,MQ[META.parent[ix[n]]]);
  // two-bone IK: returns upper and lower rotation that bring the end to target, with the joint pointing to pole
  const ik=(l,S,t,pole)=>{const d=t.clone().sub(S);let r=clamp(d.length(),Math.abs(l.a-l.b)+.02,(l.a+l.b)*.9985);d.normalize();const ca=clamp((l.a*l.a+r*r-l.b*l.b)/(2*l.a*r),-1,1),sa=Math.sqrt(1-ca*ca),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
    const u=d.clone().multiplyScalar(ca).addScaledVector(p,sa).normalize(),e=S.clone().addScaledVector(u,l.a),w=S.clone().addScaledVector(d,r).sub(e).normalize();
    const n=p.clone().cross(d).normalize();return[basis(u,n).multiply(l.qa),basis(w,n).multiply(l.qb),w]};
  const E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),inv=new T.Matrix4();
  const toLocal=p=>p.clone().applyMatrix4(inv);
  const tl={};for(const s of['L','R']){const m=new T.Group(),a=new T.Mesh(new T.BoxGeometry(.018,.2,.007),mats.steel),c=new T.Mesh(new T.TorusGeometry(.017,.006,6,14,4.6),mats.steel);a.position.y=.06;c.position.y=.172;m.add(a,c);const d=dir('hand.'+s,'f1.'+s);m.position.copy(d).multiplyScalar(.085);m.position.y-=.02;m.visible=false;bones[ix['hand.'+s]].add(m);tl[s]=m}
  const W={g,bones,hipY,ank,tool(s){tl.L.visible=s=='L';tl.R.visible=s=='R'},reachMax:L['arm.L'].a+L['arm.L'].b,
    // mode, time, strength; o: {L,R} world points for the hands, {fL,fR} world points for the feet, face: world point to look at, grip 0..1
    pose(mode,t,k=1,o={}){
      g.updateMatrixWorld();inv.copy(g.matrixWorld).invert();const s=Math.sin,c=Math.cos;
      let hip=V(0,hipY-.012,0),lean=0,twist=s(t*.7)*.03,side=s(t*.45)*.018,hy=s(t*.5)*.2,hp=0,grip=.28,tw=[.25,.25],pr=[0,0],wrist=[0,0];
      const ft=[V(sx*.8,ank,-.03),V(-sx*.8,ank,.03)],fy=[.16,-.16],fp=[0,0];
      const shY=at('uarm.L').y,hang=i=>{const q=i?-1:1;return V(q*.25,shY-.535+.004*s(t),.055)};
      const H=[hang(0),hang(1)],grab=[0,0],pole=[V(.35,-.25,-1),V(-.35,-.25,-1)];
      if(mode=='idle'||mode=='clasp'){hip.x=side;hip.y-=Math.abs(side)*.1;
        if(mode=='clasp'){H[0].set(.035,hipY-.035,.215);H[1].set(-.045,hipY-.02,.235);pole[0].set(.4,-.3,-1);pole[1].set(-.4,-.3,-1);tw=[.9,.9];grip=.5}}
      else if(mode=='walk'){const w=t*5.6,st=.27;for(const i of[0,1]){const f=((w/(2*PI)+(i?.5:0))%1+1)%1;if(f<.56){const u=f/.56;ft[i].z=lerp(st,-st,u);ft[i].y=ank+.035*smooth((u-.75)/.25);fp[i]=-.18*(1-smooth(u/.2))+.5*smooth((u-.72)/.28)}else{const u=(f-.56)/.44;ft[i].z=lerp(-st,st,smooth(u));ft[i].y=ank+.035*(1-u)+.11*s(PI*u);fp[i]=lerp(.5,-.18,smooth(u))}fy[i]=i?-.06:.06;ft[i].x=(i?-1:1)*sx*.8}
        hip.y-=.022+.014*c(2*w);hip.x=.02*s(w);twist=.1*s(w-.6);lean=.04;for(const i of[0,1])H[i].z=.05-(i?-1:1)*.2*s(w+.25),H[i].y+=.03;hy=0}
      else if(mode=='climb'){ // rungs every 300 mm; o.y0 = world height of rung zero, o.zr = rung distance in front
        const Y=g.position.y,zr=o.zr??.36,up=(off,reach,c0)=>{const u=(Y+reach)/.6+off,f=u-Math.floor(u),m=smooth((f-.55)/.45);return[(Math.floor(u)+m)*.6+c0,s(PI*clamp((f-.55)/.45))]};
        for(const i of[0,1]){const[hh,hl]=up(i?.5:0,1.0,.3+(i?-.3:0)+.0),[fh,fl]=up(i?0:.5,.0,i?0:-.3+.0);const q=i?-1:1;H[i].set(q*.15,hh+.3-Y+.03,zr-.055-hl*.07);ft[i].set(q*.11,fh+.3-Y+ank-.03+.02,zr-.155-fl*.1);pole[i].set(q*.7,-1,-.25);fy[i]=q*.05}
        hip.set(0,hipY-.02,-.02);lean=.03;hy=0;hp=-.25;grip=1;tw=[1.25,1.25];twist=s(Y/.6*2*PI)*.05}
      else{ // standing work with the hands on something
        hy=0;const tgt=[o.L,o.R].map(p=>p&&toLocal(p)),n=tgt.filter(Boolean).length||1,yy=tgt.reduce((a,p)=>a+(p?p.y:0),0)/n,zz=tgt.reduce((a,p)=>a+(p?p.z:0),0)/n;
        const low=tgt.some(Boolean)?clamp((1.12-yy)/.85):(mode=='down'?.8*k:0);
        lean=.62*low*(1-.35*low)+.1+.28*clamp((zz-.52)/.3);hip.y-=.44*Math.pow(low,1.6);hip.z-=.16*low;hp=.25*low;ft[0].z=.09;ft[1].z=-.13;ft[0].x+=.03;ft[1].x-=.03;
        if(mode=='point'){H[1].set(-.3,shY+.02+.03*s(t*3),.5);tw[1]=.9;grip=.15;lean=0;hip.y=hipY-.012;hip.z=0}
        for(const i of[0,1]){if(tgt[i]){H[i].copy(tgt[i]);grab[i]=.078;grip=o.grip??.85;tw[i]=o.tw??.9}pole[i].set(i?-.75:.75,-.7,-.45)}
        if(o.mv){const l=.46;for(const i of[0,1]){const u=o.mv.d/l+(i?.5:0),f=u-Math.floor(u),mv=Math.min(1,o.mv.v??1);const off=(f<.6?lerp(.3,-.3,f/.6):lerp(-.3,.3,smooth((f-.6)/.4)))*l*mv;tv.set(o.mv.x*off,0,o.mv.z*off).applyQuaternion(tq.copy(g.quaternion).invert());ft[i].add(tv);if(f>=.6)ft[i].y+=.05*s(PI*(f-.6)/.4)*mv}}
        if(!tgt.some(Boolean)&&mode!='point'){H[0].set(.2,1.0-.55*low,.4);H[1].set(-.2,1.0-.55*low+.03*s(t*4),.4);tw=[.9,.9]}}
      if(o.fL)ft[0].copy(toLocal(o.fL)).y+=ank;if(o.fR)ft[1].copy(toLocal(o.fR)).y+=ank;
      // keep the hands within reach by moving the body, not by stretching the arm
      const Qs=E(lean*.35,twist*.5,-side*.6),Qc=E(lean,twist,-side*.3),Qh=E(lean*.22,0,0);
      MP[0].copy(hip);bones[0].position.copy(hip);put('hips',Qh);put('spine',Qs);put('chest',Qc);
      if(o.face){tv.copy(toLocal(o.face));const d=tv.sub(V(0,shY+.22,0));hy=clamp(Math.atan2(d.x,d.z)-twist,-1.05,1.05);hp=clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.5,.75);if(mode!='idle'&&mode!='clasp')hp=Math.max(hp,-.1)}
      const headP=o.face?hp:lean*.35+hp;
      put('neck',E(lerp(lean,headP,.5),twist+hy*.45,0));put('head',E(headP,twist+hy,0));
      [['.L',0],['.R',1]].forEach(([s_,i])=>{const q=i?-1:1;
        // shoulder follows a raised or far hand
        keepP('clav'+s_);const c0=MP[ix['clav'+s_]].clone(),sh0=J[ix['uarm'+s_]].clone().sub(J[ix['clav'+s_]]).applyQuaternion(MQ[ix.chest]).add(c0);
        const far=clamp((H[i].distanceTo(sh0)-W.reachMax*.8)/.16),rise=clamp((H[i].y-sh0.y)/.45);put('clav'+s_,Q().copy(MQ[ix.chest]).multiply(E(0,-q*.28*far*(1-rise),q*(.34*rise))));
        const l=L['arm'+s_],S=J[ix['uarm'+s_]].clone().sub(J[ix['clav'+s_]]).applyQuaternion(MQ[ix['clav'+s_]]).add(MP[ix['clav'+s_]]);
        if(grab[i])H[i].addScaledVector(tv.copy(H[i]).sub(S).normalize(),-grab[i]);const[qa,qb,w]=ik(l,S,H[i],pole[i]);put('uarm'+s_,qa);const tws=a=>Q().setFromAxisAngle(w,-q*a);put('larm'+s_,tws(tw[i]*.5).multiply(qb));put('hand'+s_,tws(tw[i]).multiply(qb));
        const cu=a=>Q().setFromAxisAngle(l.curl,a),gr=grip;put('f1'+s_,Q().copy(MQ[ix['hand'+s_]]).multiply(cu(.12+gr*1.15)));put('f2'+s_,Q().copy(MQ[ix['f1'+s_]]).multiply(cu(.1+gr*1.35)));
        const m=L['leg'+s_],Lp=J[ix['uleg'+s_]].clone().sub(J[0]).applyQuaternion(MQ[0]).add(hip),F=ft[i],hy2=F.distanceTo(Lp)-(m.a+m.b)*.9985;if(hy2>0)F.y+=0;
        const[qu,ql]=ik(m,Lp,F,mode=='climb'?V(q*1.3,0,.55):V(q*.16+s(fy[i])*.3,0,1));put('uleg'+s_,qu);put('lleg'+s_,ql);put('foot'+s_,E(fp[i],fy[i],0))})}};
  return W}
