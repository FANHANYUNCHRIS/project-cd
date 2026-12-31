import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const T=require('../f1-real/page/three.js');
globalThis.window={};
require('../../mat/build105/light3d.js');
const light=window.Light3D(T);
const material=new T.MeshStandardMaterial();
let calls=0;
material.onBeforeCompile=function(){assert.equal(this,material);calls++};
material.customProgramCacheKey=function(){assert.equal(this,material);return 'prior'};
light.patch(material);
const key=material.customProgramCacheKey();
assert(key.startsWith('prior|'));
light.patch(material);
assert.equal(key,material.customProgramCacheKey());
function shader(m){
    const s={...T.ShaderLib.standard,uniforms:{}};
    light.patch(m).onBeforeCompile(s,{});
    assert.equal(s.vertexShader.split('cdWorld =').length,2);
    assert(s.vertexShader.includes('instanceMatrix * cdP'));
    assert.equal(s.fragmentShader.match(/texture(?:2D)?\(cd/g).length,2);
    return s;
}
const s=shader(material),u=s.uniforms;
assert.equal(calls,1);
assert(s.fragmentShader.includes('totalEmissiveRadiance *='));
for(const name of ['light','lightWarm','screen','menu','燈牌','map']){
    const m=new T.MeshStandardMaterial({name});
    if(name==='map')m.emissiveMap=new T.Texture();
    const test=shader(m);
    assert(!test.fragmentShader.includes('totalEmissiveRadiance *='));
    assert.equal(u.cdVolume,test.uniforms.cdVolume);
}
assert.equal(await light.load('bad','data:,bad'),false);
const tables=[null,[11.915,.68,11,1.7],[8,10.8,9.45,10.8],[3.3,9.05,3.3,10.15]];
const counters=[null,[6,8.35],[11.3,4.86],[12.8,11.2]];
const lamps=[null,[8,12.6],[11.8,6.3],[3.5,11.9]];
for(let i=1;i<=3;i++){
    const key='F'+i;
    const file=readFileSync(new URL('./out/f'+i+'.light.gz',import.meta.url));
    assert(file.length<=1600000);
    const buf=gunzipSync(file),start=4+buf.readUInt32LE();
    const h=JSON.parse(buf.subarray(4,start));
    assert.equal(h.key,key);assert.equal(h.version,1);
    assert.equal(h.base,[0,0,5.5,10.2][i]);
    assert.equal(h.height,i===1?4.6:4.35);
    const [X,Z,Y]=h.size;
    assert(X>=96 && X<=128 && Z>=96 && Z<=128 && Y>=24 && Y<=36);
    assert.deepEqual(h.floorSize,[1024,1024]);
    assert.deepEqual(h.rgba,['dayUp','daySide','lampUp','lampSide']);
    assert.deepEqual(h.floorRG,['dayUp','lampUp']);
    assert.equal(h.floorOffset,start+4*X*Z*Y);
    assert.equal(buf.length,h.floorOffset+2097152);
    assert(buf.subarray(start).every(x=>x>=64));
    light.show(key);assert.equal(u.cdAmount.value,0);
    assert(await light.load(key,'data:application/gzip;base64,'+file.toString('base64')));
    light.set({day:3,lamp:1,strength:.8});
    assert.deepEqual(u.cdWeights.value.toArray(),[.75,.25]);
    assert.equal(u.cdAmount.value,.8);
    assert.equal(u.cdVolume.value.image.depth,Y);
    assert.equal(u.cdFloor.value.format,T.RGFormat);
    light.set({strength:0});assert.equal(u.cdAmount.value,0);
    light.show(null);light.set({strength:1});assert.equal(u.cdAmount.value,0);
    const [tx,tz,ax,az]=tables[i];
    const points={窗邊:i===2?[6.6,12.95]:[8,14],中央:i===1?[8,9.5]:[8,8],牆角:[9.85,3.65],桌下:[tx,tz],桌旁:[ax,az],櫃台下:counters[i],燈下:lamps[i],走道:[8,4.2],入口:[1.45,5.75],前場:[6.5,12.5]};
    const values={};
    console.log(key,file.length,'bytes',Y,'layers | 地板日夜 + 1.2m RGBA（0–255）');
    for(const [label,[x,z]] of Object.entries(points)){
        const p=h.floorOffset+2*(Math.floor(z*64)*1024+Math.floor(x*64));
        const at=1.2*Y/h.height-.5, layer=Math.floor(at), t=at-layer;
        const q=start+4*((layer*Z+Math.floor(z*Z/16))*X+Math.floor(x*X/16));
        values[label]=[...buf.subarray(p,p+2),...Array.from({length:4},(_,c)=>Math.round((1-t)*buf[q+c]+t*buf[q+4*X*Z+c]))];
        console.log(label,x,z,values[label].join(' '));
    }
    const stride=X*Z*4, pos=1.2*Y/h.height-.5, k=Math.floor(pos), t=pos-k;
    const slice=c=>Array.from({length:X*Z},(_,j)=>{
        const p=start+k*stride+j*4+c;
        return buf[p]*(1-t)+buf[p+stride]*t;
    });
    const ratios=[2,3].map(c=>{
        const a=slice(c).sort((a,b)=>a-b);
        return a.at(-1)/a[Math.floor(a.length/2)];
    });
    assert(ratios.every(r=>r<=1.2));
    let rear=255;
    for(let j=0;j<Math.floor(4.8*64)*1024;j++)rear=Math.min(rear,buf[h.floorOffset+j*2]);
    for(let l=0;l<Y;l++)for(let j=0;j<Math.floor(4.8*Z/16)*X;j++){
        const p=start+l*stride+4*j;
        rear=Math.min(rear,buf[p],buf[p+1]);
    }
    assert(rear>=128);
    console.log('Rear minimum',rear,'lamp max/median',ratios.map(r=>r.toFixed(3)));
    if(i===2){
        const balcony=[3,8,13].map(x=>buf[h.floorOffset+2*(15*64*1024+x*64)+1]);
        console.log('Balcony',balcony);
        assert(balcony[1]>=Math.max(balcony[0],balcony[2]));
    }

    const v=values;
    if(!(v.窗邊[0]>v.中央[0] && v.中央[0]>v.牆角[0] && v.桌下[0]<v.桌旁[0] && v.桌下[1]<v.桌旁[1])){
        console.error(key,'明暗順序未通過');process.exitCode=1;
    }
}



{
    const file=readFileSync(new URL('../../mat/build105/real/b1.light.gz',import.meta.url));
    assert(file.length<=1300000);
    const buf=gunzipSync(file), start=4+buf.readUInt32LE(), h=JSON.parse(buf.subarray(4,start));
    assert.equal(h.key,'B1');
    assert.deepEqual(h.size,[128,128,26]);
    assert.equal(h.floorOffset,start+128*128*26*4);
    assert.equal(buf.length,h.floorOffset+2097152);
    assert(await light.load('B1','data:application/gzip;base64,'+file.toString('base64')));
    light.show('B1');
    assert.deepEqual(u.cdOrigin.value.toArray(),[-12,-8]);
    assert.deepEqual(u.cdSpan.value.toArray(),[24,21.2]);
    assert.deepEqual(u.cdBounds.value.toArray(),[-3.8,3.45]);
    for(let p=start;p<h.floorOffset;p+=4) {
        assert(buf[p]===buf[p+2] && buf[p+1]===buf[p+3] && Math.min(buf[p],buf[p+1])>=64);
    }
    for(let p=h.floorOffset;p<buf.length;p+=2) assert(buf[p]===buf[p+1] && buf[p]>=64);
    const sample=(x,z)=>buf[h.floorOffset+2*(Math.floor(z*1024/h.depth)*1024+Math.floor((x+4)*1024/h.width))];
    const points=[[9,.5],[4,10],[8,10],[5.65,14.44],[6.2,14.44],[8,17.6],[17.58,8.25],[17,8.25],[18.6,10],[-3.5,20.6]];
    console.log('B1',file.length,points.map(([x,z])=>[x,z,sample(x,z)]));
    assert(sample(5.65,14.44)<sample(6.2,14.44));
    assert(sample(4,10)>sample(8,10));
    assert(sample(17.58,8.25)<sample(17,8.25));
    light.show('F1');
    assert.deepEqual(u.cdOrigin.value.toArray(),[-8,-8]);
    assert.deepEqual(u.cdSpan.value.toArray(),[16,16]);
    assert.deepEqual(u.cdBounds.value.toArray(),[0,4.6]);
}
