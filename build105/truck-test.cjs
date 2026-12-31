// node build105/truck-test.cjs：送貨車、垃圾車從環道開進來、倒車、開走，四個角都要在柏油裡
const fs=require('fs'),path=require('path');const rd=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const m={exports:{}};new Function('module','exports','self',rd('three.local.js'))(m,m.exports,{});const T=m.exports,geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial();
const roads=[],isles=[];
const mk=()=>({mat:new Proxy({},{get:()=>mat}),builder:()=>{const group=new T.Group();const b={group,many(l,d,a){group.add(new T.InstancedMesh(geo,mat,a.length));return b},done(){const g=new T.Group();g.add(new T.Mesh(geo,mat));return g}};for(const k of['round','box','geo','plan','tube','ball','cyl','slab','ring'])b[k]=()=>b;return b},fadeInstances(){},wind:{power:{value:0},time:{value:0}},river:{time:{value:0},rain:{value:0}}});
global.window={};global.THREE=T;for(const f of['cars.js','life.js'])new Function('window','THREE',rd(f))(window,T);
// 讀 park.js 真的畫出來的柏油
const pk={mat:new Proxy({},{get:()=>mat}),inlet:()=>5,builder:()=>new Proxy({},{get:(o,k)=>k==='slab'?(mm,p)=>{if(mm==='asphalt')roads.push(p);if(mm==='grass2'&&p.every(q=>q[1]<-20&&q[1]>-46))isles.push(p);}:k==='arc'?(mm,cx,cz,r0,r1,a0,a1)=>{if(mm==='asphalt')roads.push({r0,r1,cx,cz});}:k==='done'?()=>{throw 0;}:()=>{}})};
new Function('window','THREE',rd('park.js'))(window,T);try{window.Park105(T,pk);}catch(e){if(e!==0)throw e;}
const inside=(x,z)=>hit(roads,x,z)&&!hit(isles,x,z);const hit=(list,x,z)=>list.some(p=>{if(!Array.isArray(p)){const r=Math.hypot(x-p.cx,z-p.cz);return r>p.r0&&r<p.r1;}let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;});
const life=window.Life105(T,mk());let bad=0;
for(const [n,j] of Object.entries(life.roads.JOBS))j.legs.forEach((r,k)=>{const at=s=>{const{Q,L}=r;let i=0;while(i<L.length-2&&L[i+1]<s)i++;const t=(s-L[i])/(L[i+1]-L[i]);return[Q[i][0]+(Q[i+1][0]-Q[i][0])*t,Q[i][1]+(Q[i+1][1]-Q[i][1])*t];};let out=0,first='';
  for(let s=0;s<=r.len;s+=.25){const a=at(s-1.5),b=at(s+1.5),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(z>-10||Math.abs(x)>70||Math.hypot(x,z)>80||z>-20&&Math.hypot(x,z)>60)continue;const h=Math.atan2(b[0]-a[0],b[1]-a[1]);for(const u of[-3.1,3.1])for(const v of[-1,1]){const X=x+Math.sin(h)*u+Math.cos(h)*v,Z=z+Math.cos(h)*u-Math.sin(h)*v;if(!inside(X,Z)){out++;first=first||X.toFixed(1)+','+Z.toFixed(1);}}}
  if(out)bad++;console.log(out?'壓到路緣':'通過',n,'第',k+1,'段',out,first);});process.exit(bad?1:0);
