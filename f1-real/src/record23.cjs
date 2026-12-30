'use strict';
// 匯出二樓或三樓目前官網的每個三角面（世界座標）和每次 add() 的位置。用法：node record23.cjs 2|3
const fs=require('fs'),path=require('path'),vm=require('vm');
const F=+process.argv[2],key='F'+F,base={2:5.5,3:10.2}[F],root=path.resolve(__dirname,'../..'),out=path.join(root,`f${F}-real/now`);
const m={exports:{}};new Function('module','exports','self',fs.readFileSync(path.join(root,'build105/three.local.js'),'utf8')+';if(typeof THREE!=="undefined")module.exports=THREE;').call(globalThis,m,m.exports,globalThis);
const T=Object.keys(m.exports).length?m.exports:globalThis.THREE,window={THREE:T};globalThis.window=window;
const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='measureText'?()=>({width:10}):()=>{},set:(t,k,v)=>(t[k]=v,true)});
globalThis.document={currentScript:{src:'file:///'+path.join(root,'build105/menu.js').replace(/\\/g,'/')},createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const calls=[];let cur=0;window.__rec=(name,x,z,h,angle,scale)=>calls.push({floor:cur,name,x,z,h,angle,scale});window.__fl=b=>cur={0:1,5.5:2,10.2:3}[b]||b;
for(const f of ['kit','sign','shell','menu','inside','canopy','front']){let s=fs.readFileSync(path.join(root,'build105',f+'.js'),'utf8');
 if(f==='inside'){const a='function add(id, draw, x, z, h=0, angle=0, scale=1, single) {';if(!s.includes(a))throw 'add';s=s.replace(a,a+' window.__rec(id,x,z,h,angle,scale);').replace(/floor\('([一二三])樓',\s*([\d.]+)\s*,\s*\(/g,(q,n,b)=>`floor('${n}樓',(window.__fl(${b}),${b}),(`);}
 vm.runInThisContext(s,{filename:f});}
T.TextureLoader.prototype.load=()=>new T.Texture();T.CanvasTexture=function(){return new T.Texture()};
const kit=window.Kit105(T),shell=window.Shell105(T,kit),fl=window.Inside105(T,kit),park=new T.Group();
try{window.Front105(T,kit,kit,shell,park).update(0,null,1,true,false)}catch(e){console.error('Front',e.message)}
const parts=[];
for(const [label,g] of [['shell',shell[key]],['inside',fl[key]],['front',park]]){g.updateMatrixWorld(true);g.traverse(o=>{
 if(!o.isMesh)return;const vis=(()=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true})();
 const A=o.geometry.attributes.position,I=o.geometry.index,ms=Array.isArray(o.material)?o.material:[o.material],n=o.isInstancedMesh?o.count:1,X=new T.Matrix4(),v=new T.Vector3(),pos=[];
 for(let i=0;i<n;i++){const M=o.matrixWorld.clone();if(o.isInstancedMesh){o.getMatrixAt(i,X);M.multiply(X)}
  for(let j=0,c=I?I.count:A.count;j+2<c;j+=3){const t=[];for(let q=0;q<3;q++){v.fromBufferAttribute(A,I?I.getX(j+q):j+q).applyMatrix4(M);t.push(+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4))}
   if(label==='front'){const y=(t[1]+t[4]+t[7])/3,x=(t[0]+t[3]+t[6])/3,z=(t[2]+t[5]+t[8])/3;if(y<base-.1||y>base+4.6||Math.abs(x)>8.05||Math.abs(z)>8.05)continue}pos.push(...t)}}
 if(!pos.length)return;const pn=[];for(let q=o.parent;q&&q!==g;q=q.parent)if(q.name)pn.unshift(q.name);
 const mt=ms[0];parts.push({name:[label,...pn,o.name].filter(Boolean).join('/'),mat:mt.name||'?',visible:vis,color:mt.color?mt.color.getHexString():'ffffff',op:mt.transparent?mt.opacity:1,pos});});}
fs.writeFileSync(path.join(out,'now.json'),JSON.stringify({floor:F,base,coordinate:'pos 是世界座標：平面 x=pos.x+8、z=pos.z+8（0..16），高度 y 含樓層高。Blender=(x,-z,y)',out:parts}));
fs.writeFileSync(path.join(out,'placements.json'),JSON.stringify(calls.filter(c=>c.floor===F)));
const rg=p=>{const lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];p.forEach((q,i)=>{lo[i%3]=Math.min(lo[i%3],q);hi[i%3]=Math.max(hi[i%3],q)});return[lo[0]+8,hi[0]+8,lo[1]-base,hi[1]-base,lo[2]+8,hi[2]+8].map(q=>q.toFixed(2)).join(' ')};
for(const p of parts)console.log(p.name,p.mat,p.visible?'':'隱',p.pos.length/9,'|',rg(p.pos));
console.log('合計',parts.reduce((n,p)=>n+p.pos.length/9,0),'add 次數',calls.filter(c=>c.floor===F).length);
