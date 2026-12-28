/* 四台車。自己設計，沒有照任何品牌。單位公尺，車頭朝 +z，地面 y=0。
   makeCars(THREE,{logo}) 回傳 {rally,suv,vanA,vanB}，都是 Group；userData.wheels 是輪子，userData.scan 是車頭會掃動的燈 */
function makeCars(T,o){o=o||{};
const M=(c,r,m,x)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m||0},x));
const mat={white:M(0xf4f5f7,.28,.05,{side:2}),black:M(0x0c0d10,.22,.35,{side:2}),matte:M(0x17181b,.75),steel:M(0xb4b8be,.34,.85,{side:2}),glass:M(0x07090c,.06,.4,{side:2}),rub:M(0x141416,.9),rim:M(0xe9ebee,.3,.4),rimD:M(0x2a2c31,.35,.7),in:M(0x3a3d43,.8,0,{side:2}),shelf:M(0xd6d9de,.4,.4),cy:M(0x3CCFD3,.45),pk:M(0xF5B8C9,.45),red:M(0xd8343a,.4)};
const glow=(c,i)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i,roughness:.4});mat.lw=glow(0xffffff,1.8);mat.lr=glow(0xe0202a,1.3);mat.lc=glow(0x3CCFD3,1.5);
const add=(p,geo,m,x,y,z)=>{const q=new T.Mesh(geo,m);q.position.set(x||0,y||0,z||0);q.castShadow=q.receiveShadow=true;p.add(q);return q};
const B=(p,w,h,d,m,x,y,z)=>add(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,r,h,m,x,y,z,ax)=>{const q=add(p,new T.CylinderGeometry(r,r,h,28),m,x,y,z);if(ax==='x')q.rotation.z=Math.PI/2;if(ax==='z')q.rotation.x=Math.PI/2;return q};
// 查表：t=[[z,值],...] z 由大到小；smooth 用單調曲線
function tab(t,smooth){t=typeof t==='number'?[[9,t],[-9,t]]:t;const n=t.length,z=t.map(a=>a[0]),v=t.map(a=>a[1]),d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(v[i+1]-v[i])/(z[i+1]-z[i]);
 for(let i=0;i<n;i++){const a=d[i-1],b=d[i];m[i]=a===undefined?b:b===undefined?a:a*b<=0?0:2*a*b/(a+b)}
 return q=>{if(q>=z[0])return v[0];if(q<=z[n-1])return v[n-1];let i=0;while(q<z[i+1])i++;const h=z[i+1]-z[i],s=(q-z[i])/h;if(!smooth)return v[i]+(v[i+1]-v[i])*s;const s2=s*s,s3=s2*s;return(2*s3-3*s2+1)*v[i]+(s3-2*s2+s)*h*m[i]+(3*s2-2*s3)*v[i+1]+(s3-s2)*h*m[i+1]}}
/* 車殼：沿車長一段一段的斷面。rails 0 裙邊 1 最寬 2 腰線 3 車頂邊 4 中線 */
function body(g,c){const f=c.x.map((a,i)=>[tab(a,c.smooth),tab(c.y[i],c.smooth)]),cr=tab(c.crown||.03,c.smooth),K=c.sub||5,Z0=c.z[0],Z1=c.z[1];
 const arch=z=>{let y=-1;for(const w of c.wheels){const d=Math.abs(z-w);if(d<c.Ra){const e=c.trap?Math.min(1,(c.Ra-d)/(c.Ra*.42))*c.Ra*.92:Math.sqrt(c.Ra*c.Ra-d*d);y=Math.max(y,c.R+e)}}return y};
 const flare=(x,y,z)=>{if(!c.flare)return x;let k=0;for(const w of c.wheels){const r=Math.hypot(z-w,y-c.R)/c.Ra;const s=Math.max(0,Math.min(1,(1.75-r)/.7));k=Math.max(k,s*s*(3-2*s))}return x+c.flare*k};
 function prof(z){const P=f.map(q=>[q[0](z),q[1](z)]);P.push([0,P[3][1]+cr(z)]);const R=[],n=P.length;
  for(let i=0;i<n-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=i+2<n?P[i+2]:[-P[3][0],P[3][1]];for(let k=0;k<=(i===n-2?K:K-1);k++){const s=k/K,q=[0,1].map(a=>{const lin=p1[a]+(p2[a]-p1[a])*s;if(!c.round)return lin;const cat=.5*(2*p1[a]+(p2[a]-p0[a])*s+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*s*s+(3*p1[a]-p0[a]-3*p2[a]+p3[a])*s*s*s);return lin+(cat-lin)*c.round});R.push(q)}}
  const a=arch(z);if(a>R[0][1]){let j=0;while(j<R.length-1&&R[j+1][1]<a)j++;const s=(a-R[j][1])/(R[j+1][1]-R[j][1]||1),x=R[j][0]+(R[j+1][0]-R[j][0])*s;for(let i=0;i<=j;i++)R[i]=[x,a]}
  return R.map(q=>[q[0]===0?0:flare(q[0],q[1],z),q[1]])}
 let zs=[];for(let i=0;i<=(c.n||110);i++)zs.push(Z0+(Z1-Z0)*i/(c.n||110));for(const w of c.wheels)for(const s of[1,-1]){zs.push(w+s*c.Ra,w+s*(c.Ra-.0015));if(c.trap)zs.push(w+s*c.Ra*.58)}
 for(const p of c.parts)zs.push(p.z[0],p.z[1]);if(c.keys)zs.push(...c.keys);zs=[...new Set(zs.map(v=>+v.toFixed(4)))].filter(z=>z<=Z0&&z>=Z1).sort((a,b)=>b-a);
 const S=zs.map(prof),bins={},put=(m,...v)=>{(bins[m]=bins[m]||[]).push(...v)},N=S[0].length;
 for(let i=0;i<zs.length-1;i++){const zm=(zs[i]+zs[i+1])/2;for(let j=0;j<N-1;j++){const st=j/K;for(const s of[1,-1]){let m=c.mat;for(const p of c.parts)if(zm<p.z[0]&&zm>p.z[1]&&st>=p.r[0]-1e-6&&st<p.r[1]-1e-6&&(!p.side||p.side===s))m=p.m;
   const v=(a,b)=>[s*S[a][b][0],S[a][b][1],zs[a]],a=v(i,j),b=v(i+1,j),d=v(i,j+1),e=v(i+1,j+1);if(s>0)put(m,...a,...b,...e,...a,...e,...d);else put(m,...a,...e,...b,...a,...d,...e)}}}
 for(const[i,s]of[[0,1],[zs.length-1,-1]]){const q=S[i],cy=(q[0][1]+q[N-1][1])/2;for(let j=0;j<N;j++)for(const h of[1,-1]){const a=q[j],b=j<N-1?q[j+1]:null;const A=[h*a[0],a[1],zs[i]],E=b?[h*b[0],b[1],zs[i]]:null;if(E)put(c.mat,...[0,cy,zs[i]],...(h*s>0?[...A,...E]:[...E,...A]))}const a=q[0];put(c.mat,0,cy,zs[i],...(s>0?[-a[0],a[1],zs[i],a[0],a[1],zs[i]]:[a[0],a[1],zs[i],-a[0],a[1],zs[i]]))}
 const out={};for(const k in bins){const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(bins[k],3));crease(G,c.crease);out[k]=k[0]==='#'?G:add(g,G,mat[k])}
 const at=(rail,z)=>{const R=prof(z),i=Math.min(N-1,Math.floor(rail*K)),s=rail*K-i,a=R[i],b=R[Math.min(N-1,i+1)];return[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s]};
 return{out,at,prof}}
function crease(G,deg){const p=G.attributes.position,n=p.count,cs=Math.cos(deg*Math.PI/180),F=[],mp=new Map(),a=new T.Vector3,b=new T.Vector3,c=new T.Vector3;for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);const f=b.clone().cross(c),l=f.length();F.push([f.clone().divideScalar(l||1),l]);for(let k=0;k<3;k++){const h=[p.getX(i+k),p.getY(i+k),p.getZ(i+k)].map(v=>Math.round(v*2e3)).join();(mp.get(h)||mp.set(h,[]).get(h)).push(i/3)}}
 const N=new Float32Array(n*3),v=new T.Vector3;for(let i=0;i<n;i++){const f=F[i/3|0],h=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e3)).join();v.set(0,0,0);for(const j of mp.get(h))if(F[j][1]>1e-9&&F[j][0].dot(f[0])>cs)v.addScaledVector(F[j][0],F[j][1]);v.normalize();N.set([v.x,v.y,v.z],i*3)}G.setAttribute('normal',new T.BufferAttribute(N,3))}
// 沿車身的線（燈條、飾條）
function line(g,b,rail,za,zb,m,r,both=1){for(const s of both?[1,-1]:[1]){const P=[];for(let i=0;i<=24;i++){const z=za+(zb-za)*i/24,q=b.at(rail,z);P.push(new T.Vector3(s*(q[0]+.003),q[1],z))}add(g,new T.TubeGeometry(new T.CatmullRomCurve3(P),40,r,6),m)}}
function wheel(g,x,z,R,w,st,m){const q=new T.Group(),h=w/2,s=Math.sign(x);q.position.set(x,R,z);const ri=R*(st==='van'?.66:.68);
 const L=new T.LatheGeometry([[ri,-h],[R-.03,-h],[R-.006,-h+.022],[R,-h+.05],[R,h-.05],[R-.006,h-.022],[R-.03,h],[ri,h],[ri-.015,h-.02],[ri-.02,-h]].map(a=>new T.Vector2(...a)),48);L.rotateZ(Math.PI/2);add(q,L,mat.rub);
 cyl(q,ri*.96,.02,mat.matte,-s*h*.1,0,0,'x');cyl(q,ri*.6,.03,mat.rimD,0,0,0,'x');
 const n=st==='rally'?8:st==='suv'?6:5;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=new T.Group();k.rotation.x=a;q.add(k);if(st==='suv'){const e=B(k,.022,ri*.78,ri*.62,m,s*h*.72,ri*.56,0);e.rotation.x=.12}else{const e=B(k,.03,ri*.9,st==='rally'?.032:.075,m,s*h*.62,ri*.5,0)}}
 cyl(q,ri*.2,.05,m,s*h*.66,0,0,'x');if(st!=='suv'){const t=add(q,new T.TorusGeometry(ri*.95,.014,8,48),m,s*h*.86,0,0);t.rotation.y=Math.PI/2}
 g.add(q);g.userData.wheels.push(q)}
const decal=(g,w,x,y,z,ry)=>{if(!o.logo)return;const m=add(g,new T.PlaneGeometry(w,w),new T.MeshStandardMaterial({map:o.logo,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-3}),x,y,z);m.rotation.y=ry;m.castShadow=false;return m};
const G=()=>{const g=new T.Group();g.userData.wheels=[];return g};

/* 1 拉力賽車 4.2×1.9×1.55（含尾翼）。長車頭、包覆式座艙、車頭掃動燈 */
function rally(){const g=G(),R=.335,b=body(g,{smooth:1,round:.75,crease:38,mat:'black',z:[2.14,-2.02],wheels:[1.3,-1.24],R,Ra:.395,flare:.065,crown:[[2.14,.02],[1,.05],[-2.02,.03]],n:130,sub:7,
 x:[[[2.14,.6],[1.9,.77],[1.3,.83],[0,.8],[-1.24,.84],[-2.02,.76]],[[2.14,.66],[1.9,.82],[1.3,.86],[0,.84],[-1.24,.89],[-2.02,.82]],[[2.14,.6],[1.8,.74],[1.3,.79],[0,.78],[-1.24,.83],[-2.02,.76]],[[2.14,.42],[1.7,.52],[1.2,.6],[.8,.66],[0,.54],[-.8,.53],[-1.5,.5],[-2.02,.6]]],
 y:[[[2.14,.17],[-2.02,.2]],[[2.14,.36],[1.3,.52],[0,.52],[-2.02,.64]],[[2.14,.5],[1.8,.63],[1.3,.77],[0,.85],[-1.24,.93],[-2.02,.92]],[[2.14,.53],[1.7,.69],[1.2,.81],[.8,.88],[0,1.24],[-.7,1.3],[-1.35,1.2],[-1.85,.98],[-2.02,.95]]],
 parts:[{z:[.8,-1.45],r:[2,3],m:'glass'},{z:[.8,.05],r:[3,4],m:'glass'},{z:[-1.3,-1.82],r:[3,4],m:'glass'},{z:[.05,-1.3],r:[2.86,4],m:'white'},{z:[.86,-.82],r:[0,.72],m:'white'},{z:[1.78,.92],r:[3.45,4],m:'white'}]});
 B(g,1.25,.3,3.7,mat.matte,0,.32,.02);
 for(const z of[1.3,-1.24])for(const s of[1,-1])wheel(g,s*.79,z,R,.235,'rally',mat.rim);
 // 車頭：前唇、進氣口、燈
 B(g,1.62,.025,.34,mat.matte,0,.13,2.08);B(g,.86,.13,.05,mat.matte,0,.25,2.135);
 for(const s of[1,-1]){B(g,.02,.13,.3,mat.white,s*.8,.19,2.06);const h=B(g,.3,.035,.03,mat.lw,s*.44,.475,2.125);h.rotation.y=s*.16;B(g,.16,.09,.03,mat.matte,s*.5,.26,2.13);
  const v=B(g,.17,.02,.34,mat.matte,s*.3,.86,1.12);v.rotation.x=.17;
  B(g,.17,.075,.1,mat.white,s*.93,.97,.55);B(g,.1,.015,.02,mat.matte,s*.84,.94,.55);
  B(g,.012,.24,.24,mat.matte,s*.83,.17,.8);B(g,.012,.22,.26,mat.matte,s*.86,.17,-1.7)}
 const tr=B(g,.62,.03,.02,mat.matte,0,.475,2.145),sc=B(g,.2,.024,.02,mat.lc,.1,.475,2.152);g.userData.scan=sc;
 // 夜間燈組：四顆圓燈
 for(const x of[-.36,-.12,.12,.36]){cyl(g,.1,.09,mat.matte,x,.69,1.98,'z');cyl(g,.084,.02,mat.lw,x,.69,2.03,'z')}B(g,.95,.03,.05,mat.matte,0,.585,1.96);
 // 車頂進氣、尾翼
 const sc2=B(g,.34,.09,.42,mat.black,0,1.375,-.22);sc2.rotation.x=-.05;B(g,.28,.055,.02,mat.matte,0,1.385,-.005);
 const w1=B(g,1.72,.03,.36,mat.white,0,1.52,-1.92);w1.rotation.x=.14;const w2=B(g,1.5,.022,.2,mat.black,0,1.32,-1.86);w2.rotation.x=.1;
 for(const s of[1,-1]){B(g,.022,.36,.46,mat.black,s*.86,1.42,-1.9);const k=B(g,.03,.52,.2,mat.black,s*.42,1.2,-1.8);k.rotation.x=.22;B(g,.024,.03,.46,mat.cy,s*.86,1.6,-1.9)}
 // 車尾：雙圓推進口造型、尾燈、擴散器
 for(const s of[1,-1]){cyl(g,.125,.12,mat.matte,s*.34,.6,-2.05,'z');cyl(g,.1,.02,mat.rimD,s*.34,.6,-2.105,'z');const t=add(g,new T.TorusGeometry(.085,.012,10,36),mat.lc,s*.34,.6,-2.118);B(g,.32,.035,.03,mat.lr,s*.58,.8,-2.02)}
 for(const x of[-.5,-.25,0,.25,.5])B(g,.015,.17,.34,mat.matte,x,.2,-2.0);B(g,1.5,.02,.4,mat.matte,0,.27,-1.98);
 line(g,b,.78,.84,-.8,mat.cy,.009);const lg=decal(g,.34,.862,.6,-.05,Math.PI/2);if(lg)lg.material.color.set(0xffffff);const l2=decal(g,.34,-.862,.6,-.05,-Math.PI/2);
 return g}

/* 2 電動休旅車 4.9×2.0×1.78。平面折線、銀色金屬、整條前後燈 */
function suv(){const g=G(),R=.415,b=body(g,{crease:4,mat:'steel',z:[2.45,-2.45],wheels:[1.5,-1.5],R,Ra:.5,trap:1,sub:1,n:1,crown:[[2.45,.015],[-2.45,.02]],keys:[2.12,1.28,.3,-1.0,-2.12],
 x:[[[2.45,.8],[2.12,.9],[-2.12,.9],[-2.45,.82]],[[2.45,.86],[2.12,.98],[-2.12,.98],[-2.45,.9]],[[2.45,.83],[2.12,.92],[1.28,.93],[-2.12,.93],[-2.45,.88]],[[2.45,.74],[2.12,.8],[1.28,.8],[.3,.65],[-1.0,.66],[-2.12,.68],[-2.45,.8]]],
 y:[[[2.45,.36],[2.12,.3],[-2.12,.3],[-2.45,.42]],[[2.45,.72],[-2.45,.8]],[[2.45,.88],[2.12,.97],[1.28,1.04],[-2.45,1.12]],[[2.45,.92],[2.12,1.02],[1.28,1.12],[.3,1.68],[-1.0,1.74],[-2.12,1.66],[-2.45,1.2]]],
 parts:[{z:[1.28,-2.12],r:[2,3],m:'glass'},{z:[1.28,.3],r:[3,4],m:'glass'},{z:[.3,-2.12],r:[3,4],m:'glass'},{z:[-2.12,-2.45],r:[3,4],m:'glass'}]});
 B(g,1.4,.4,4.2,mat.matte,0,.5,0);for(const z of[1.5,-1.5])for(const s of[1,-1])wheel(g,s*.85,z,R,.27,'suv',mat.rimD);
 // 輪拱、門檻黑色護板
 for(const s of[1,-1]){for(const w of[1.5,-1.5]){const q=[[-.56,.36],[-.52,.44],[-.31,.9],[.31,.9],[.52,.44],[.56,.36],[.63,.36],[.6,.47],[.36,.975],[-.36,.975],[-.6,.47],[-.63,.36]],h=new T.Shape(q.map(a=>new T.Vector2(...a))),e=new T.ExtrudeGeometry(h,{depth:.05,bevelEnabled:false}),m=add(g,e,mat.matte,s*.955+(s<0?-.025:-.025),0,w);m.rotation.y=-Math.PI/2;m.position.x=s>0?1.0:-.95}
  B(g,.05,.12,1.9,mat.matte,s*.94,.33,0);B(g,.012,.75,.045,mat.steel,s*.93,1.4,9);
  B(g,.012,.018,.2,mat.matte,s*.957,.98,.42);B(g,.012,.018,.2,mat.matte,s*.957,1.0,-.65);
  const cam=B(g,.13,.06,.1,mat.matte,s*.98,1.13,.98)}
 for(const z of[1.02,0,-1.02])for(const s of[1,-1]){const P=[.02,1,2].map(r=>{const q=b.at(r,z);return new T.Vector3(s*(q[0]+.002),q[1],z)});add(g,new T.TubeGeometry(new T.CatmullRomCurve3(P,false,'catmullrom',0),20,.005,5),mat.matte)}
 for(const s of[1,-1])for(const z of[0,-1.2]){const a=b.at(2,z),c=b.at(3,z),L=Math.hypot(a[0]-c[0],a[1]-c[1]),m=B(g,.012,L,.05,mat.matte,s*(a[0]+c[0]+.012)/2,(a[1]+c[1])/2,z);m.rotation.z=s*Math.atan2(a[0]-c[0],c[1]-a[1])}
 B(g,1.62,.022,.02,mat.lw,0,.9,2.452);B(g,1.7,.026,.02,mat.lr,0,1.14,-2.452);line(g,b,2,2.45,2.12,mat.lw,.011);line(g,b,2.02,-2.45,-2.2,mat.lr,.012);
 B(g,1.5,.17,.05,mat.matte,0,.5,2.44);B(g,1.45,.16,.05,mat.matte,0,.52,-2.44);for(const s of[1,-1])B(g,.24,.03,.02,mat.lw,s*.55,.66,2.455);
 for(const s of[1,-1])B(g,.04,.035,2.5,mat.matte,s*.6,1.75,-.9);const l=decal(g,.2,0,.79,2.456,0);
 return g}

/* 3、4 後勤箱型車 5.0×2.0×2.1，側門滑開看得到裡面 */
function van(kind){const g=G(),R=.36,hz=[.35,-1.3],b=body(g,{smooth:1,round:.45,crease:35,mat:'white',z:[2.48,-2.48],wheels:[1.62,-1.62],R,Ra:.425,flare:.012,crown:.035,n:110,sub:6,
 x:[[[2.48,.74],[2.2,.88],[1.6,.92],[-2.2,.92],[-2.48,.88]],[[2.48,.8],[2.2,.95],[1.6,.985],[-2.2,.985],[-2.48,.94]],[[2.48,.72],[2.2,.88],[1.6,.955],[-2.2,.965],[-2.48,.92]],[[2.48,.5],[2.2,.7],[1.75,.8],[.95,.82],[-2.3,.85],[-2.48,.82]]],
 y:[[[2.48,.24],[-2.48,.27]],[[2.48,.55],[1.6,.72],[-2.48,.75]],[[2.48,.78],[2.2,.93],[1.6,1.08],[.6,1.13],[-2.48,1.13]],[[2.48,.82],[2.2,.98],[1.78,1.17],[1.0,1.86],[.55,1.99],[-2.3,2.03],[-2.48,1.97]]],
 parts:[{z:[1.7,.46],r:[2,2.92],m:'glass'},{z:[1.76,.92],r:[3,4],m:'glass'},{z:[2.48,-2.48],r:[0,.34],m:'matte'},{z:hz,r:[.34,2.9],m:'#door',side:1}]});
 mat.matte.side=2;
 const d=add(g,b.out['#door'],mat.white,.055,0,-1.0);d.castShadow=true;
 B(g,.03,.03,2.75,mat.matte,.99,1.12,-.98);
 for(const z of[1.62,-1.62])for(const s of[1,-1])wheel(g,s*.865,z,R,.225,'van',mat.rimD);
 B(g,1.3,.2,4.4,mat.matte,0,.3,0);
 // 車廂
 B(g,1.72,.03,2.75,mat.in,0,.43,-1.0);B(g,.02,1.45,2.75,mat.in,-.76,1.2,-1.0);B(g,1.6,1.4,.03,mat.in,0,1.15,.38);B(g,1.5,.02,1.5,mat.lw,0,1.955,-.5).scale.set(.04,1,1);
 const box=(w,h,dd,m,x,y,z)=>B(g,w,h,dd,m,x,y,z),tire=(x,y,z,ax)=>{const t=add(g,new T.TorusGeometry(.225,.095,14,36),mat.rub,x,y,z);if(ax==='x')t.rotation.y=Math.PI/2;if(ax==='y')t.rotation.x=Math.PI/2;return t};
 if(kind==='A'){ // 維修：抽屜櫃、零件盒、千斤頂、油桶、備胎
  for(let i=0;i<5;i++){box(.42,.135,.78,mat.shelf,-.5,.53+.145*i,-.05);box(.012,.016,.5,mat.matte,-.283,.56+.145*i,-.05)}box(.46,.03,.84,mat.matte,-.5,1.2,-.05);
  for(let r=0;r<2;r++)for(let i=0;i<4;i++)box(.3,.15,.17,[mat.cy,mat.white,mat.pk,mat.white][(i+r)%4],-.55,1.32+.24*r,-.34+.195*i);box(.36,.02,.84,mat.shelf,-.55,1.48,-.05);
  tire(-.3,.55,-.86,'y');tire(-.3,.74,-.86,'y');tire(-.3,.93,-.86,'y');tire(-.3,1.12,-.86,'y');
  box(.36,.1,.6,mat.red,.38,.5,.0);cyl(g,.04,.2,mat.rimD,.38,.62,-.18);const h=cyl(g,.015,.55,mat.rimD,.38,.75,.2);h.rotation.x=.5;
  cyl(g,.13,.42,mat.rimD,.5,.66,-.62);cyl(g,.13,.42,mat.white,.5,.66,-.95);cyl(g,.07,.4,mat.red,.62,.65,.24)}
 else{ // 賽道：安全帽、賽車服、輪胎、帳篷、計時燈架、滅火器
  box(.4,.02,1.55,mat.shelf,-.55,1.35,-.45);box(.4,.02,1.55,mat.shelf,-.55,.98,-.45);for(let i=0;i<4;i++){const q=add(g,new T.SphereGeometry(.13,28,20),i%2?mat.black:mat.white,-.5,1.5,.12-.36*i);const v=add(g,new T.SphereGeometry(.132,24,12,-.9,1.8,1.15,.55),mat.glass,-.5,1.5,.12-.36*i);v.rotation.y=Math.PI/2}
  for(let i=0;i<4;i++)box(.3,.2,.3,[mat.white,mat.cy,mat.white,mat.pk][i],-.52,1.1,.12-.36*i);
  tire(-.45,.68,-.05,'x');tire(-.22,.68,-.05,'x');tire(-.45,.68,-.72,'x');tire(-.22,.68,-.72,'x');
  cyl(g,.09,1.4,mat.white,.42,.55,-.5,'z');cyl(g,.09,1.4,mat.black,.62,.55,-.5,'z');cyl(g,.07,.4,mat.red,.66,.65,.24);
  box(.03,.03,.8,mat.rimD,.3,1.85,-.85);for(let i=0;i<3;i++){box(.42,.62,.05,i%2?mat.white:mat.black,.3,1.5,-.65-.2*i);box(.43,.03,.052,mat.cy,.3,1.6,-.65-.2*i)}}
 // 外觀
 B(g,1.0,.02,.02,mat.lw,0,.7,2.487);for(const s of[1,-1]){const h=B(g,.3,.05,.03,mat.lw,s*.56,.665,2.475);h.rotation.y=s*.2;B(g,.03,.55,.03,mat.lr,s*.83,1.35,-2.48);B(g,.1,.2,.09,mat.matte,s*1.04,1.24,1.5);B(g,.08,.03,.04,mat.matte,s*.98,1.17,1.5)}
 B(g,1.1,.16,.04,mat.matte,0,.38,2.47);B(g,1.5,.8,.015,mat.glass,0,1.5,-2.482).scale.set(1,.72,1);B(g,.012,1.55,.02,mat.matte,0,1.05,-2.49);
 for(const s of[1,-1]){B(g,.05,.05,2.9,mat.matte,s*.68,2.09,-.75)}for(const z of[.5,-.4,-1.3,-2.05])B(g,1.36,.03,.05,mat.matte,0,2.09,z);
 for(const s of[1,-1])line(g,b,.42,kind==='A'?1.15:1.15,s>0?.36:-1.15,kind==='A'?mat.cy:mat.pk,.012,s>0?1:1);
 const l=decal(g,.5,-.995,1.0,-.1,-Math.PI/2),e=decal(g,.42,1.052,.93,-1.72,Math.PI/2),f=decal(g,.18,0,.8,2.44,0);if(f)f.visible=false;
 return g}
return{rally:rally(),suv:suv(),vanA:van('A'),vanB:van('B')}}
if(typeof module!=='undefined')module.exports=makeCars;
