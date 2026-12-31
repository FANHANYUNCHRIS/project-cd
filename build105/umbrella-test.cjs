// node build105/umbrella-test.cjs  看原始碼裡的撐傘規則：戶外下雨撐、進門收、候車亭下收、兩人並肩共撐、雨停收、走到一半下雨慢慢撐開
const fs=require('fs'),path=require('path'),s=fs.readFileSync(path.join(__dirname,'crew.js'),'utf8');
const a=s.indexOf('    const RACK = ['),b=s.indexOf('    const smooth = (v, a, b2)');if(a<0||b<a)throw Error('找不到撐傘那一段');
const M=new Function('PI',s.slice(a,b)+'return {step:(l,dt,wet)=>{wetOut=wet;umbrellas(l,dt)}}')(Math.PI);
let bad=0;const ok=(n,v)=>{console.log(v?'✓':'✗',n);if(!v)bad++};
const man=(x,z,o={})=>Object.assign({id:1,floor:1,park:1,x:x+8,y:z+8,yaw:0,fade:1,sit:0,size:1},o),run=(l,t,wet)=>{for(let i=0;i<t*60;i++)M.step(l,1/60,wet)};
let p=man(0,30);run([p],1,false);ok('晴天不拿傘',!p.umHas);M.step([p],1/60,true);ok('剛下雨不會瞬間全開',p.umHas&&p.um<.1);run([p],1,true);ok('戶外下雨撐開',p.um===1);run([p],1,false);ok('雨停收傘',p.um===0);
const g=man(0,13,{park:0});M.step([g],1/60,true);ok('從外面走來已經撐著',g.um===1);g.y=15.5;run([g],.7,true);ok('門廊下收傘',g.um===0&&g.umHas);g.y=14;M.step([g],1/60,true);ok('進店手上沒有傘',!g.umHas);
const r=a=>[68*Math.sin(a*Math.PI/180),68*Math.cos(a*Math.PI/180)],q=man(...r(27));run([q],1,true);ok('候車亭下不撐',q.um===0);
const c={m:[]},m1=man(0,30,{group:c}),m2=man(.62,29.8,{group:c,id:2});c.m=[m1,m2];run([m1,m2],1,true);ok('並肩共撐一把',m1.um===1&&m2.um===0&&m1.umSide===1);m2.x+=1;run([m1,m2],1,true);ok('分開後各撐各的',m1.um===1&&m2.um===1&&!m1.umSide);
const d=man(3,30,{driver:true});M.step([d],1,true);ok('搬貨的司機不拿傘',!d.umHas);const n=man(.5,30,{id:3,size:1.05}),n2=man(0,30,{id:4});run([n,n2],1,true);ok('擦身時一人舉高',n.umUp>.2&&n2.umUp<.01);
process.exit(bad?1:0);
