// 三台車＋轉盤（中心 8.7,8.6 半徑 2.75）。電梯廳門前設備區也算障礙
const {base,plan,out,inn,rect,H,R}=require('./park.cjs');
const [,,,cx,cy,Y1,Y2,ex,ey]=process.argv.map(Number);const C=[cx,cy],eq=[R(2.7,3.35,ex,ey)],car=[rect(3.05,Y1,0),rect(3.05,Y2,0),rect(13.9,8.98,1)];
const pose=[inn(3.05,Y1,Math.PI),inn(3.05,Y2,Math.PI),inn(13.9,8.98,-H)];
const on=s=>Math.hypot(s.x+Math.cos(s.t)*1.5-C[0],s.y+Math.sin(s.t)*1.5-C[1])<.2;
const i=+process.argv[2];const all=base.concat(eq);
if(i<3){const ob=all.concat(car.filter((_,j)=>j!==i));const a=plan(pose[i],ob,on),b=plan(pose[i],ob,out);
 console.log(process.argv.slice(3).join(' '),'車'+(i+1),'到轉盤換檔',a?a.sw:'X','｜轉盤壞掉時自己開出去換檔',b?b.sw:'X')}
else{const r=plan(inn(...C,-H),all.concat(car),out);console.log(process.argv.slice(3).join(' '),'轉盤到坡道（車頭朝外）換檔',r?r.sw:'X')}
