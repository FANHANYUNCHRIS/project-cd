const assert=require('node:assert/strict');
const T=require('./three.local.js');
global.window=global;
require('./kit.js');
require('./facade.js');
const kit=Kit105(T), wall=kit.mat.wall.clone();
const {group,update}=Facade105(T,{kit,walls:new Map([[kit.mat.wall,wall]])});
const source=require('node:fs').readFileSync(require.resolve('../cafe/scene105.js'),'utf8');
const fragmentShader=source.match(/if \(face \|\| rim \|\| post\) outgoingLight = skin105;/)?.[0];
assert(fragmentShader);
const shader={uniforms:{},fragmentShader};
wall.onBeforeCompile(shader);
assert(shader.fragmentShader.includes('float grain'));
for(const floor of [1,2,3,4,5,0]) {
    update({floor,distance:floor?30:100,night:0,open:false});
    assert(!group.visible && !shader.uniforms.faNear.value);
}
update({floor:0,distance:50,night:1,open:true});
assert(group.visible && shader.uniforms.faNear.value);
group.updateMatrixWorld(true);
let triangles=0,calls=0;
group.traverse(o=>{
    assert(!o.isLight);
    if(!o.isMesh)return;
    const g=o.geometry;
    for(const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite));
    triangles+=(g.index||g.attributes.position).count/3;
    calls+=Array.isArray(o.material)?g.groups.length:1;
    if(o.material.isMeshBasicMaterial) {
        const s={...T.ShaderLib.basic,uniforms:{}};
        o.material.onBeforeCompile(s);
        assert(s.vertexShader.includes('faShade=shade') && s.fragmentShader.includes('faSkin*faShade'));
        assert.equal(s.uniforms.faLamp.value,1);
        update({floor:0,distance:50,night:1,open:false});
        assert.equal(s.uniforms.faLamp.value,0);
    }
});
const bounds=new T.Box3().setFromObject(group);
assert(bounds.max.y<=16 && calls>0 && calls<=12 && triangles>0 && triangles<=60000);
let rays=0;
function check(x,y,z,dx,dz,far=1.6) {
    const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,0,dz),0,far);
    assert.equal(ray.intersectObject(group,true).length,0,JSON.stringify({x,y,z}));
    rays++;
}
for(const [i,y,h] of [[1,0,5.15],[2,5.5,4.35],[3,10.2,4.35]]) {
    const rear=(x,v)=>check(x-8,y+v,-9,0,1);
    rear(3.05,h/2);
    for(const x of [[8.1,12.15],[8.05,10.1,11.25,12.525],[8.05,10.325]][i-1])
        rear(x,i===1?3.8:3.1);
    if(i===1) for(const x of [6.1,10.25,14.5]) rear(x,1.15);
    for(const sign of [-1,1]) {
        check(sign*9,y+h/2,-3.825,-sign,0);
        if(i>1) check(sign*9,y+(i===3&&sign===1?3.3:2.35),1.525,-sign,0);
        else if(sign===1) check(9,1.675,-.05,-1,0);
    }
    for(const x of [-5,0,5]) check(x,y+h/2,9,0,-1,4);
    if(i===2) for(const x of [-4.15,4.15]) check(x,y+1.35,9,0,-1,4);
}
check(0,1.35,9,0,-1,4);
console.log({triangles,calls,maxY:bounds.max.y,rays});
