'use strict';
const assert=require('node:assert/strict');
const T=require(require('node:path').resolve(__dirname,'../../three160.txt'));
global.window={};
for (const file of ['kit','surface','studio','light3d']) require('./'+file+'.js');
let baked=0, released=0, cleanup=0;
const texture=new T.Texture({width:768,height:1024});
class Generator {
    fromScene(scene) {
        baked++;
        assert(scene.children.length>=15);
        assert(scene.children.every(p=>p.material.color.r<=1));
        assert(scene.children.some(p=>p.position.z===8));
        return {texture,dispose(){released++;}};
    }
    dispose(){cleanup++;}
}
const studio=window.Studio105({...T,PMREMGenerator:Generator},{});
assert.equal(cleanup,1);
const api=window.Surface105(T), glow=window.Light3D(T), {mat}=window.Kit105(T);
Object.assign(mat,api.extra(mat));
const old=new T.Texture();
for(const name of ['steel','black','screen','mirror','glass','water']) mat[name].envMap=old;
api.patch(mat.steel,'steel');
api.patch(mat.floor,'tile');
api.patch(mat.black,'powder');
const wall=mat.steel.clone(), garage=mat.steel.clone();
wall.onBeforeCompile=mat.steel.onBeforeCompile;
const select=api.reflections(studio,[...Object.values(mat),wall]);
for(const m of [...Object.values(mat),wall]) glow.patch(m);
const split=Object.create(wall);
for(const m of [mat.floor,mat.white,mat.grey,mat.ceramic,mat.black,mat.screen,mat.steel,wall,split,mat.wall]) {
    const s={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(s,{});
    const f=s.fragmentShader;
    assert.equal(f.split('textureCubeUV(sfRoom').length-1,m===mat.wall?0:1);
    if(m===mat.wall) continue;
    assert(f.indexOf('vec3 sfLight')<f.indexOf('vec3 cdC'));
    if(m.name==='steel') assert(f.indexOf('vec2 sfAcross')>=0 && f.includes('sfAxis'));
    for(const enabled of [true,false,true,false]) {
        select(enabled);
        assert.equal(s.uniforms.sfActive.value,Number(enabled));
        assert.equal(split.envMap,enabled?texture:old);
        assert.equal(garage.envMap,old);
        assert.equal(mat.floor.envMap,null);
    }
    for(const [day,lamp,power] of [[1,0,1],[.5,1,.8],[0,1,.6],[0,0,.12]]) {
        studio.set({day,lamp});
        assert.equal(s.uniforms.sfPower.value,power);
    }
}
studio.dispose();
assert.equal(baked,1);
assert.equal(released,1);
console.log('Studio105 hooks, clones, switching, intensity and disposal OK');
