import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url), T=require('../f1-real/page/three.js');
global.window={};
for(const name of ['kit','surface','real23','light3d'])require('../../mat/build105/'+name+'.js');
const kit=window.Kit105(T), studio={texture:new T.Texture()}, outside=new T.Texture();
const finish=window.Surface105(T).garageFinish(kit.mat,studio,outside,window.Light3D(T));
finish.select(true);
assert.equal(finish.cars.paint.envMap,studio.texture);
assert.notEqual(finish.cars.paint,kit.mat.black);
assert.notEqual(finish.cars.white,kit.mat.white);
for (const m of new Set([...Object.values(finish.cars),...Object.values(finish.equipment),finish.epoxy])) {
    const s={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(s,{});
    assert(s.fragmentShader.includes('cdSpan'));
    if(m.name==='carGlass')assert(m.opacity===.74 && s.fragmentShader.includes('.94,sfRim*sfStrength'));
    if(m===finish.epoxy)assert(!s.fragmentShader.includes('sfTile'));
}
finish.select(false);
assert.equal(finish.cars.white.envMap,outside);
global.fetch=async()=>new Response(readFileSync(new URL('../../mat/build105/real/b1n.bin.gz',import.meta.url)));
const shell={B1:new T.Group()};
let fleet;
const ready=Promise.withResolvers();
const app=window.Real23(T,{kit,shell,garage:new Map(),on:{B1:true},finishGarage:()=>finish,
    prepareGarage:async()=>{},cars:v=>fleet=v,changed:ready.resolve});
app.show('B1');
await ready.promise;
for(const parts of fleet)console.log(parts.map(([g,m])=>m.name+' '+g.index.count).join(', '));
const count=m=>fleet[0].find(([,v])=>v===m)[0].index.count;
assert.equal(count(finish.cars.paint)+count(finish.cars.black),33444);
assert.equal(count(finish.cars.black),9792);
assert(shell.B1.children[0].children.some(o=>o.material===finish.epoxy));
