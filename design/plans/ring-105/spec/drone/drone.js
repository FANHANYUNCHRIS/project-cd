/* 載貨無人機。自己設計，沒有照任何品牌。單位公尺，車頭朝 +z，地面 y=0。寬 4.0 長 4.0 高約 1.2。
   makeDrone(THREE,{logo:貼圖,blur:旋轉模糊}) 回傳 Group；props 在 g.userData.props，貨箱在 g.userData.box */
function makeDrone(T,o){o=o||{};
 const g=new T.Group(),M=(c,r,m,x)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m||0},x));
 const white=M(0xf6f7f8,.32),black=M(0x17181b,.35,.2),glass=M(0x08090b,.08,.3),grey=M(0xc9ccd1,.4,.5),carbon=M(0x101113,.5,.1,{side:2});
 const glow=(c,i)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i||1.2,roughness:.4});
 const add=(geo,mat,x,y,z,p)=>{const m=new T.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);m.castShadow=m.receiveShadow=true;(p||g).add(m);return m};
 // 圓滑外殼（超橢圓）
 const sp=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
 function shell(a,b,c,e1,e2,u0,u1){const G=new T.SphereGeometry(1,56,32),p=G.attributes.position;for(let i=0;i<p.count;i++){const y=Math.max(-1,Math.min(1,p.getY(i))),th=Math.asin(y),ph=Math.atan2(p.getZ(i),p.getX(i)),k=sp(Math.cos(th),e1);p.setXYZ(i,a*k*sp(Math.cos(ph),e2),b*sp(Math.sin(th),e1),c*k*sp(Math.sin(ph),e2))}G.computeVertexNormals();return G}
 const BY=.93;add(shell(.46,.2,.82,.62,.78),white,0,BY,0);
 add(shell(.468,.055,.828,.5,.78),black,0,BY-.02,0);                 // 腰線黑帶
 add(shell(.30,.105,.2,.7,.8),glass,0,BY+.005,.668);                   // 前方感測鏡面
 const bar=add(new T.CapsuleGeometry(.008,.3,4,8),glow(0xffffff,2),0,BY+.02,.872);bar.rotation.z=Math.PI/2;bar.castShadow=false;
 for(const x of[-.12,.12]){const c=add(new T.CylinderGeometry(.034,.034,.03,24),black,x,BY-.035,.862);c.rotation.x=Math.PI/2;const d=add(new T.CylinderGeometry(.02,.02,.034,24),glass,x,BY-.035,.866);d.rotation.x=Math.PI/2}
 // 機臂、馬達、上下兩層螺旋槳、護圈
 const props=[],R=.7,PX=1.25;
 const bs=new T.Shape();bs.moveTo(.03,-.018);bs.bezierCurveTo(.16,-.075,.42,-.06,R,-.012);bs.quadraticCurveTo(R+.01,.004,R-.02,.016);bs.bezierCurveTo(.4,.04,.16,.045,.03,.018);bs.closePath();
 const blade=new T.ExtrudeGeometry(bs,{depth:.007,bevelEnabled:false,curveSegments:10});blade.rotateX(-Math.PI/2);
 function prop(x,y,z,a){const q=new T.Group();q.position.set(x,y,z);for(let i=0;i<3;i++){const h=new T.Group();h.rotation.y=a+i*Math.PI*2/3;const m=add(blade,carbon,0,0,0,h);m.rotation.x=.12;q.add(h)}add(new T.CylinderGeometry(.045,.055,.035,24),grey,0,.005,0,q);g.add(q);props.push(q)}
 const ring=new T.LatheGeometry([[.732,-.045],[.75,-.05],[.75,.05],[.738,.055],[.732,.045],[.732,-.045]].map(v=>new T.Vector2(...v)),96);
 for(const sx of[-1,1])for(const sz of[-1,1]){const x=sx*PX,z=sz*PX,a=new T.Vector3(sx*.3,BY,sz*.5),b=new T.Vector3(x,1.0,z),L=a.distanceTo(b);
  const arm=add(new T.CylinderGeometry(.036,.062,L,24),white);arm.position.copy(a).lerp(b,.5);arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
  add(new T.CylinderGeometry(.075,.075,.13,32),white,x,1.0,z);add(new T.CylinderGeometry(.06,.06,.2,32),black,x,1.0,z);
  prop(x,1.125,z,sx*sz*.5+.3);prop(x,.875,z,-sx*sz*.4+1.1);
  add(ring,white,x,1.0,z);
  for(let i=0;i<3;i++){const t=Math.atan2(-z,-x)+Math.PI/3*(i*2+1),s=add(new T.CylinderGeometry(.011,.011,.67,10),black,x+Math.cos(t)*.4,1.0,z+Math.sin(t)*.4);s.rotation.set(Math.PI/2,0,-0);s.lookAt(x,1.0,z);s.rotateX(Math.PI/2)}
  // 航行燈：左紅右綠後白（車頭朝 +z，左邊是 +x）
  const lamp=add(new T.SphereGeometry(.024,16,12),glow(sz<0?0xffffff:sx>0?0xe02828:0x18b25a,1.4),x+sx*.535,1.0,z+sz*.535);lamp.castShadow=false}
 // 腳架
 for(const sx of[-1,1]){const pts=z=>new T.CatmullRomCurve3([[sx*.3,.86,z*.72],[sx*.48,.7,z*.85],[sx*.6,.3,z],[sx*.63,.04,z]].map(v=>new T.Vector3(...v)));
  for(const z of[-.42,.42])add(new T.TubeGeometry(pts(z),30,.021,14),white);
  const s=add(new T.CapsuleGeometry(.026,1.25,8,16),black,sx*.63,.026,0);s.rotation.x=Math.PI/2}
 // 貨箱：可拆
 const box=new T.Group();g.add(box);g.userData.box=box;const W=.84,H=.46,D=.64,r=.05,s=new T.Shape(),w=W/2-r,d=D/2-r;
 s.absarc(w,d,r,0,Math.PI/2);s.absarc(-w,d,r,Math.PI/2,Math.PI);s.absarc(-w,-d,r,Math.PI,Math.PI*1.5);s.absarc(w,-d,r,Math.PI*1.5,Math.PI*2);
 const slab=(y,h,m,k)=>{const G=new T.ExtrudeGeometry(s,{depth:h-.02,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:3,curveSegments:10});G.rotateX(-Math.PI/2);const q=add(G,m,0,y+.01,0,box);q.scale.set(k||1,1,k||1);return q};
 slab(.17,H-.09,white);slab(.17+H-.085,.085,white);slab(.17+H-.094,.012,black,.985);   // 箱身、蓋、縫
 slab(.2,.026,M(0x3CCFD3,.5),1.004);slab(.232,.026,M(0xF5B8C9,.5),1.004);
 for(const x of[-.3,.3])add(new T.BoxGeometry(.07,.1,.3),black,x,.68,0);               // 掛勾
 if(o.logo){const lm=()=>new T.MeshStandardMaterial({map:o.logo,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2});
  for(const k of[1,-1]){const m=add(new T.PlaneGeometry(.25,.25),lm(),0,.4,k*(D/2+.0125),box);if(k<0)m.rotation.y=Math.PI;m.castShadow=false}
  const G=new T.PlaneGeometry(.36,.36,24,24),p=G.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=-p.getY(i)-.12,q=Math.pow(Math.pow(Math.abs(x)/.46,2/.78)+Math.pow(Math.abs(z)/.82,2/.78),.78/.62);p.setXYZ(i,x,BY+.2*Math.pow(Math.max(0,1-q),.31)+.002,z)}G.computeVertexNormals();const t=add(G,lm());t.castShadow=false}
 const fin=add(new T.CylinderGeometry(.05,.06,.03,32),black,0,BY+.2,-.45);           // 定位天線
 g.userData.props=props;return g}
if(typeof module!=='undefined')module.exports=makeDrone;
