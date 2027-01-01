const assert=require('node:assert/strict');
const T=require('./three.local.js');
global.window=global;
require('./kit.js');
require('./facade.js');
const kit=Kit105(T), wall=kit.mat.wall.clone();
const walls=new Map(Object.values(kit.mat).map(m=>[m,m.clone()]));
walls.set(kit.mat.wall,wall);
const skin={value:new T.Color().setRGB(.043,.054,.078)};
const {group,update}=Facade105(T,{kit,walls,skin});
function compile(m) {
    const shader={...T.ShaderLib[m.isMeshBasicMaterial?'basic':'standard'],uniforms:{}};
    m.onBeforeCompile(shader);
    return shader;
}
const shader=compile(wall);
assert(shader.fragmentShader.includes('texture2D(faSigns'));
for(const name of ['white','glass','frost','floor','steel','ceil'])
    assert.equal(compile(walls.get(kit.mat[name])).uniforms.faNear,shader.uniforms.faNear);
for(const floor of [1,2,3,4,5,0]) {
    update({floor,distance:floor?30:155,night:0,open:false});
    assert(!group.visible && !shader.uniforms.faNear.value);
}
update({floor:0,distance:122.5,night:.5,open:true,cloud:1});
assert.equal(shader.uniforms.faNear.value,.5);
assert.equal(shader.uniforms.faDirect.value,0);
assert.equal(shader.uniforms.faLamp.value,.5);
update({floor:0,distance:50,night:1,open:true});
assert(group.visible && shader.uniforms.faNear.value);
function checkPaint(min,max){
    const rgb=shader.uniforms.faSkin.value.clone().multiplyScalar(.87).convertLinearToSRGB().toArray().map(c=>c*255);
    assert(rgb.every(c=>c>=min && c<=max) && Math.max(...rgb)-Math.min(...rgb)<4);
}
checkPaint(120,140);
update({floor:0,distance:50,night:1,open:false,dt:.016});
assert(shader.uniforms.faLamp.value>0 && shader.uniforms.faLamp.value<1);
update({floor:0,distance:50,night:1,open:true});
group.updateMatrixWorld(true);
let triangles=0,calls=0;
group.traverse(o=>{
    assert(!o.isLight);
    if(!o.isMesh)return;
    const g=o.geometry;
    for(const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite));
    triangles+=(g.index||g.attributes.position).count/3;
    calls+=Array.isArray(o.material)?g.groups.length:1;
    assert(!o.material.transparent);
    const s=compile(o.material);
    assert.equal(s.uniforms.faLamp.value,1);
    assert.equal(s.uniforms.faLamp,shader.uniforms.faLamp);
});
update({floor:0,distance:50,night:1,open:false});
assert.equal(shader.uniforms.faLamp.value,0);
checkPaint(75,95);
const bounds=new T.Box3().setFromObject(group);
assert(bounds.max.y<=16 && calls>0 && calls<=6 && triangles>0 && triangles<=40000);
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
// 檢查門檻附近和整段通行淨寬，踢腳不應攔住入口或後門。
for(const y of [.025,.17,1.35,2.18]) {
    for(const x of [-1.19,0,1.19])check(x,y,9,0,-1,4);
    for(const x of [6.1,10.25,14.5])for(const shift of [-.43,0,.43])check(x-8+shift,y,-9,0,1);
}
const frame=new T.Box3().setFromObject(group.children[1]);
assert(frame.min.z< -8.09 && frame.max.x<7.55);
const reveals=new T.Box3().setFromObject(group.children[0]);
assert(reveals.max.x>=8 && reveals.min.x<=-8 && reveals.min.z<=-8);
assert(group.children[0].geometry.attributes.shade.getX(0)<1);
console.log({triangles,calls,maxY:bounds.max.y,rays});
