// 五台並排、不用轉盤。node park7.cjs 車號 out|in
const {plan,out,rect,H,R,hit}=require('./park_w.cjs');
const sq=(x,y,r=.23)=>R(x-r,y-r,x+r,y+r);
const base=[R(-6,-9,7.05,.4),R(11.2,-9,22,.4),R(.4,.4,7.05,5.2),R(-6,0,.4,5.6),R(11.2,.4,11.4,5.2),R(13.2,0,22,5.6),
 R(5.475,5.22,5.825,5.57),R(10.575,5.22,10.925,5.57),sq(5.65,14.44),sq(10.35,14.44),
 R(0,4.95,.4,5.85),R(0,9.5,.4,10.4),R(0,13.99,.4,14.89),R(15.6,4.95,16,5.85),R(15.6,9.5,16,10.4),R(15.6,13.99,16,14.89),
 R(-6,5,-.1,22),R(16.1,5,22,22),R(-6,20.8,22,22),R(.4,5.6,5.45,7.6),R(11.45,5.6,15.6,7.6)];
const cx=[1.67,4.17,8,11.83,14.33],cy=17.6,i=+process.argv[2],D=process.argv[3];
const ob=base.concat(cx.filter((_,j)=>j!==i).map(x=>rect(x,cy,1)));
const st=[cx[i],cy+1.5,-H]; // 車頭朝車道
const down=s=>s.y<-3&&Math.abs(Math.sin(s.t)-1)<.03;
const r=plan(st,ob,D==='in'?down:out);
console.log('車'+(i+1),D==='in'?'開進來倒車入庫':'出去',hit(...st,ob)?'一開始就撞':'',r?'換檔'+r.sw:'不行',r?'路徑x '+Math.min(...r.path.map(p=>p[0]))+'~'+Math.max(...r.path.map(p=>p[0])):'');
