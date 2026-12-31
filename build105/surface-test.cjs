'use strict';
// node build105/surface-test.cjs [three r160 路徑] [輸出資料夾]
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname,'..');
const T = require(path.resolve(process.argv[2] || path.join(root,'../three160.txt')));
assert.equal(T.REVISION,'160');
global.window = {};
require('./surface.js');
require('./kit.js');
const api = window.Surface105(T), kit = window.Kit105(T);
const extra = api.extra(kit.mat);
for (const name of ['fabric','fabricDark','ceramic']) assert(extra[name].isMeshStandardMaterial);
const keys = new Set();
for (const [kind,marker] of Object.entries({tile:'sfTile',paint:'.0018',stone:'sfN.y)',steel:'sfBrush',powder:'.0013',fabric:'sfWeave',glass:'.055+.68',ceramic:'.17,sfStrength',bread:'sfCrust'})) {
    const m = new T.MeshStandardMaterial();
    let calls=0, keyCalls=0;
    m.onBeforeCompile = function(s,gl) {
        assert.equal(this,m); assert.equal(gl,123); calls++;
        s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>','$&\n// old');
    };
    m.customProgramCacheKey = function(){assert.equal(this,m);keyCalls++;return 'old';};
    api.patch(m,kind);
    const fn = m.onBeforeCompile, version = m.version;
    api.patch(m,kind);
    assert.equal(m.version,version); assert.equal(m.onBeforeCompile,fn);
    const key = m.customProgramCacheKey();
    assert(key.startsWith('old|')); assert.equal(keyCalls,1); keys.add(key);
    const s = {...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(s,123);
    assert.equal(calls,1); assert(s.fragmentShader.includes('// old'));
    assert.equal(s.fragmentShader.split('uniform float sfStrength;').length,2);
    assert(s.vertexShader.includes('instanceMatrix*sfPos'));
    assert(s.fragmentShader.includes(marker),kind);
    if (['glass','fabric'].includes(kind)) assert(s.fragmentShader.includes('outgoingLight +='));
    api.set(0); assert.equal(s.uniforms.sfStrength.value,0);
    api.set(1); assert.equal(s.uniforms.sfStrength.value,1);
}
assert.equal(keys.size,9);
console.log('r160 shader hooks OK');
// 依原量化範圍比對每個三角面的三個頂點、法線、頂點色及繞序，忽略分組順序。
function decode(file,check) {
    const b = require('node:zlib').gunzipSync(fs.readFileSync(file));
    const off = 4+b.readUInt32LE(0), list = JSON.parse(b.toString('utf8',4,off));
    const faces = new Map(), counts = {};
    for (const d of list) {
        const view = (type,k,n) => new type(b.buffer,b.byteOffset+off+d[k],n);
        const p=view(Uint16Array,'p',3*d.nv), normal=view(Int8Array,'n',3*d.nv);
        const idx=view(d.w?Uint32Array:Uint16Array,'i',d.ni), c=d.c===undefined?null:view(Uint8Array,'c',3*d.nv);
        if(check && d.m==='steel') {
            const rank=view(Uint8Array,'grain',3*d.nv);
            for(let j=0;j<rank.length;j+=3) assert.equal((1<<rank[j])|(1<<rank[j+1])|(1<<rank[j+2]),7);
        }
        const k=JSON.stringify([d.g,d.lo,d.s,d.at,d.at && d.m]);
        if(!faces.has(k)) faces.set(k,[]);
        const group=faces.get(k), name=d.at?'goods':d.m;
        counts[name]=(counts[name]||0)+d.ni/3*(d.at?d.at.length:1);
        assert.equal(d.ni%3,0);
        for(let i=0;i<idx.length;) {
            let face='';
            for(let j=0;j<3;j++) {
                const v=3*idx[i++]; assert(v<p.length);
                face+=String.fromCharCode(p[v],p[v+1],p[v+2],normal[v],normal[v+1],normal[v+2]);
                if(c) face+=String.fromCharCode(c[v],c[v+1],c[v+2]);
            }
            group.push(face);
        }
    }
    if(check) console.log(path.basename(file),Object.values(counts).reduce((a,b)=>a+b),JSON.stringify(counts));
    return faces;
}
for(const i of [1,2,3]) {
    const file='f'+i+'.bin.gz';
    const old=decode(path.join(__dirname,'real',file)), now=decode(path.join(process.argv[3]||path.join(root,'tmp'),file),true);
    assert.equal(now.size,old.size);
    for(const [k,a] of old) {
        const b=now.get(k); assert(b,k); assert.equal(b.length,a.length,k);
        a.sort(); b.sort();
        for(let j=0;j<a.length;j++) assert.equal(a[j],b[j],k+' #'+j);
    }
}
console.log('3 floors identical geometry OK');
