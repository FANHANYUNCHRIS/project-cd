// 立體小人物：讀 girl.glb（自己寫的小讀檔，不用外加套件），套動畫感的明暗與黑色描邊
(function(){
const N={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},C={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
window.loadGirl=async function(T,base,opt={}){
  const buf=await(await fetch(base+'girl.glb'+(opt.v||''))).arrayBuffer(),dv=new DataView(buf),jl=dv.getUint32(12,true);
  const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bin=28+jl;
  const acc=i=>{const a=g.accessors[i],b=g.bufferViews[a.bufferView],n=C[a.type],K=N[a.componentType];return new T.BufferAttribute(new K(buf.slice(bin+(b.byteOffset||0)+(a.byteOffset||0),bin+(b.byteOffset||0)+(a.byteOffset||0)+a.count*n*K.BYTES_PER_ELEMENT)),n,!!a.normalized)};
  const tex=async f=>{const t=await new T.TextureLoader().loadAsync(base+f+(opt.v||''));t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.flipY=false;t.anisotropy=8;return t};
  const [face,hair]=await Promise.all([tex('face.png'),tex('hair.png')]);
  const steps=new T.DataTexture(new Uint8Array([176,176,205,250,255,255,255,255]),8,1,T.RedFormat);steps.minFilter=steps.magFilter=T.LinearFilter;steps.needsUpdate=true;
  const M=(o)=>new T.MeshToonMaterial({gradientMap:steps,...o});
  const mats={face:M({map:face}),skin:M({color:0xfbe3d3}),hair:M({map:hair}),hairin:M({color:0x231c1d}),...(opt.mats||{})};
  const line=(c,w)=>{const m=new T.MeshBasicMaterial({color:c,side:T.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*'+w.toFixed(5)+';')};return m};
  const ink=line(0x1a1213,.0035),soft=line(0x7a3f38,.0028);
  const root=new T.Group();
  for(const n of g.nodes){if(n.mesh===undefined)continue;
    for(const p of g.meshes[n.mesh].primitives){const q=new T.BufferGeometry(),a=p.attributes;q.setAttribute('position',acc(a.POSITION));q.setAttribute('normal',acc(a.NORMAL));if(a.TEXCOORD_0!==undefined)q.setAttribute('uv',acc(a.TEXCOORD_0));q.setIndex(acc(p.indices));
      const mn=g.materials[p.material].name,m=new T.Mesh(q,mats[mn]||mats.skin);m.name=n.name;m.userData.mat=mn;root.add(m);
      if(mn!=='hairin')root.add(new T.Mesh(q,mn==='face'||mn==='skin'?soft:ink))}}
  root.userData={mats};return root;
};})();
