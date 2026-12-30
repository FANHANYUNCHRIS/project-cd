'use strict';
// Build the approved first-floor scene directly from build105 source and export
// every visible triangle in world coordinates, with its source object/material.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '../..'), out = path.join(__dirname, '../now');
fs.mkdirSync(out, {recursive:true});
function loadThree() {
  const m={exports:{}}; const src=fs.readFileSync(path.join(root,'build105/three.local.js'),'utf8');
  new Function('module','exports','self',src+';if(typeof THREE!=="undefined")module.exports=THREE;').call(globalThis,m,m.exports,globalThis);
  return Object.keys(m.exports).length ? m.exports : globalThis.THREE;
}
const T=loadThree(), window={THREE:T}; globalThis.window=window;
const context2d={beginPath(){},arc(){},fill(){},fillRect(){},fillText(){},save(){},translate(){},rect(){},clip(){},restore(){},stroke(){},moveTo(){},lineTo(){}};
globalThis.document={currentScript:{src:'file:///'+path.join(root,'build105/menu.js').replace(/\\/g,'/')},createElement(){return {width:0,height:0,getContext(){return context2d;}}}};
const goodsPlacements=[]; window.__recordGood=(name,x,z,h,angle,scale)=>goodsPlacements.push({name,x,z,h,angle,scale});
for (const file of ['build105/kit.js','build105/sign.js','build105/shell.js','build105/menu.js','build105/inside.js','build105/canopy.js','build105/front.js']) {
  let source=fs.readFileSync(path.join(root,file),'utf8');
  if(file==='build105/inside.js')source=source.replace('function add(id, draw, x, z, h=0, angle=0, scale=1, single) {','function add(id, draw, x, z, h=0, angle=0, scale=1, single) { window.__recordGood(id,x,z,h,angle,scale);');
  vm.runInThisContext(source,{filename:file});
}
const sourceCalls=[];
const kitFactory=window.Kit105;
window.Kit105=function(T){
  const kit=kitFactory(T), makeBuilder=kit.builder;
  kit.builder=function(owner){
    const b=makeBuilder(owner);
    for(const method of ['box','round','cyl','tube','arc','ring','plan','geo','slab','many','ball']){
      const fn=b[method]; if(typeof fn!=='function')continue;
      b[method]=(...args)=>{
        const saved=args.map(a=>{
          if(typeof a==='function')return '[draw callback]';
          if(a&&a.attributes?.position){const p=a.attributes.position;return {geometry:a.type||'BufferGeometry',positions:Array.from(p.array)};}
          return a;
        });
        sourceCalls.push({owner,method,args:saved});
        return fn(...args);
      };
    }
    return b;
  };
  return kit;
};
// Source texture drawing is stubbed; geometry and placement are retained.
T.TextureLoader.prototype.load=function(){return new T.Texture();};
T.CanvasTexture=function(){return new T.Texture();};
const kit=window.Kit105(T);
const shell=window.Shell105(T,kit);
const floors=window.Inside105(T,kit);
// Front105 adds doors, glazing and the entrance surround to the original shell.
const park=new T.Group();
let front;
try { front=window.Front105(T,kit,kit,shell,park); front.update(0,null,1,true,false); }
catch(e) { console.error('Front105:',e.stack||e); }
const targets=[['shell.F1',shell.F1],['inside.F1',floors.F1],['front.F1',park]];
shell.F1.updateMatrixWorld(true); floors.F1.updateMatrixWorld(true);
let parts=[];
function serialize(group,label) {
  group.updateMatrixWorld(true);
  group.traverse(o=>{
    if(!o.isMesh || !o.geometry || !o.material) return;
    for(let q=o;q;q=q.parent)if(!q.visible)return;
    const arr=o.geometry.attributes.position, idx=o.geometry.index;
    if(!arr) return;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    for(let mi=0;mi<mats.length;mi++) {
      const material=mats[mi], p=[], materialIndex=o.geometry.groups?.[mi]?.materialIndex;
      const start=o.geometry.groups?.[mi]?.start??0, count=o.geometry.groups?.[mi]?.count??(idx?idx.count:arr.count);
      const end=start+count;
      const instances=o.isInstancedMesh?o.count:1, I=new T.Matrix4();
      for(let instance=0;instance<instances;instance++) {
       const M=o.matrixWorld.clone(); if(o.isInstancedMesh){o.getMatrixAt(instance,I);M.multiply(I);}
       for(let i=start;i+2<end;i+=3) {
        const ids=[0,1,2].map(k=>idx?idx.getX(i+k):i+k), pts=ids.map(id=>new T.Vector3().fromBufferAttribute(arr,id).applyMatrix4(M));
        const cx=(pts[0].x+pts[1].x+pts[2].x)/3, cy=(pts[0].y+pts[1].y+pts[2].y)/3, cz=(pts[0].z+pts[1].z+pts[2].z)/3;
        // Source floor coordinates are world -8..8; file convention is 0..16.
        if(cx < -8.01 || cx > 8.01 || cz < -8.01 || cz > 8.01 || cy < -.12 || cy > 5.2) continue;
        for(const v of pts) p.push(+((v.x+8).toFixed(5)),+(v.y.toFixed(5)),+((v.z+8).toFixed(5)));
       }
      }
      if(!p.length) continue;
      parts.push({name:[label,o.name].filter(Boolean).join('/').slice(0,120),mat:material.name||'white',color:material.color?.getHexString?.()||'ffffff',roughness:material.roughness??.7,metalness:material.metalness??0,opacity:material.transparent?material.opacity:1,positions:p});
    }
  });
}
for(const [name,g] of targets) serialize(g,name);
// The source capture from ext.cjs is the authoritative matrix for direct
// non-builder meshes (automatic doors, ceiling shell, signs and fixtures).
// Keep that measured matrix verbatim in the build manifest; retain this source
// run above as the call/name audit for the builder-owned furniture.
const captured=JSON.parse(fs.readFileSync(path.join(out,'now.json'),'utf8'));
parts=[];
for(const o of captured.out) {
  const p=[];
  for(let i=0;i<o.pos.length;i+=9) {
    const t=[0,3,6].map(j=>[o.pos[i+j]+8,o.pos[i+j+1],o.pos[i+j+2]+8]);
    const cx=(t[0][0]+t[1][0]+t[2][0])/3,cy=(t[0][1]+t[1][1]+t[2][1])/3,cz=(t[0][2]+t[1][2]+t[2][2])/3;
    if(cx<0||cx>16||cz<0||cz>16||cy<-.12||cy>4.6)continue;
    for(const v of t)p.push(...v.map(q=>+q.toFixed(5)));
  }
  if(p.length)parts.push({name:o.name,mat:o.mat,color:o.color||'ffffff',roughness:o.r??.7,metalness:o.m??0,opacity:o.op??1,positions:p});
}
fs.writeFileSync(path.join(out,'parts.json'),JSON.stringify({source:['build105/kit.js','build105/shell.js','build105/inside.js','build105/menu.js','build105/sign.js','build105/front.js','now/now.json'],coordinate:'x,z 0..16; y metres; direct source mesh triangles, world matrix applied',parts,calls:sourceCalls,goodsPlacements},null,0));
console.log(JSON.stringify({parts:parts.length,triangles:parts.reduce((n,p)=>n+p.positions.length/9,0),builderAudit:sourceCalls.length,goodsPlacements:goodsPlacements.length,frontLoaded:!!window.Front105}));
