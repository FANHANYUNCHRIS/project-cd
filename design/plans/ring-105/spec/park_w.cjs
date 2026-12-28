// 車子迴轉模擬：從車位開到坡道，車頭朝外。y 往前為正，坡道在 y<0
const R=(x0,y0,x1,y1)=>[x0,y0,x1,y1];
const base=[R(0,-9,7.05,.4),R(13.2,-9,16,.4),R(0,0,.4,12.4),R(15.6,0,16,12.4),R(0,12,16,12.4),R(.4,.4,7.05,3.35),R(.4,3.3,2.7,5.6),R(13.2,0,15.6,5.35),R(5.475,5.22,5.825,5.57),R(10.175,5.22,10.525,5.57)];
const L=5.0,W=2.05,WB=3.0,RO=1.0,RM=+process.env.RM||4.9,M=.12; // 後懸1.0 迴轉半徑(後軸)
function hit(x,y,t,obs){const c=Math.cos(t),s=Math.sin(t),cx=x+c*(L/2-RO),cy=y+s*(L/2-RO),hl=L/2+M,hw=W/2+M;
 for(const o of obs){const ox=(o[0]+o[2])/2,oy=(o[1]+o[3])/2,a=(o[2]-o[0])/2,b=(o[3]-o[1])/2,dx=ox-cx,dy=oy-cy,C=Math.abs(c),S=Math.abs(s);
  if(Math.abs(dx)<a+hl*C+hw*S&&Math.abs(dy)<b+hl*S+hw*C&&Math.abs(dx*c+dy*s)<hl+a*C+b*S&&Math.abs(-dx*s+dy*c)<hw+a*S+b*C)return true}return false}
function plan(st,obs,goal){const G=.2,A=72,key=(x,y,t,g)=>((Math.round((x+4)/G)*260+Math.round((y+9)/G))*A+((Math.round(t/(2*Math.PI)*A)%A)+A)%A)*2+g;
 const B=[];const push=(c,n)=>{const k=Math.round(c*10);(B[k]=B[k]||[]).push(n)};const seen=new Set();
 for(const g of[0,1])push(0,{x:st[0],y:st[1],t:st[2],g,sw:0,p:null});let n=0;
 for(let k=0;k<B.length;k++){const q=B[k];if(!q)continue;while(q.length){const s=q.pop(),K=key(s.x,s.y,s.t,s.g);if(seen.has(K))continue;seen.add(K);if(++n>1500000)return null;
  if(goal(s)){const p=[];for(let a=s;a;a=a.p)p.push([+a.x.toFixed(2),+a.y.toFixed(2),+a.t.toFixed(3),a.g]);return{sw:s.sw,cost:k/10,path:p.reverse()}}
  for(const g of[0,1])for(const st of[-1,-.5,0,.5,1]){let x=s.x,y=s.y,t=s.t,ok=1;const d=g?-.1:.1;for(let i=0;i<4;i++){t+=d*st/RM;x+=d*Math.cos(t);y+=d*Math.sin(t);if(i%2&&hit(x,y,t,obs)){ok=0;break}}
   if(ok&&x>-3&&x<19&&y>-8.8&&y<20.6)push(k/10+.4+(g!==s.g?3:0)+Math.abs(st)*.05,{x,y,t,g,sw:s.sw+(g!==s.g),p:s})}}}
 return null}
const H=Math.PI/2,out=s=>s.g===0&&s.y<-3&&Math.abs(Math.sin(s.t)+1)<.03;
const inn=(cx,cy,t)=>[cx-Math.cos(t)*(L/2-RO),cy-Math.sin(t)*(L/2-RO),t];
const rect=(cx,cy,v)=>v?R(cx-1.03,cy-2.5,cx+1.03,cy+2.5):R(cx-2.5,cy-1.03,cx+2.5,cy+1.03);
module.exports={base,plan,out,inn,rect,H,R,hit};
if(require.main===module){
const cs={now1:{me:[8.75,8.95,H],o:[rect(11.95,8.95,1)]},now2:{me:[11.95,8.95,H],o:[rect(8.75,8.95,1)]},
 A上:{me:[3.05,7.1,Math.PI],o:[rect(3.05,10.0,0)]},A下:{me:[3.05,10.0,Math.PI],o:[rect(3.05,7.1,0)]},
 A上3:{me:[3.05,7.1,Math.PI],o:[rect(3.05,10.0,0),rect(14.4,9.2,1)]},A下3:{me:[3.05,10.0,Math.PI],o:[rect(3.05,7.1,0),rect(14.4,9.2,1)]},A右3:{me:[14.4,9.2,H],o:[rect(3.05,7.1,0),rect(3.05,10.0,0)]}};
const k=process.argv[2];const c=cs[k],t0=Date.now(),ob=base.concat(c.o),st=inn(...c.me);const r=plan(st,ob,out);console.log(k,hit(...st,ob)?'START-HIT':'',r?`可以車頭出去，換檔${r.sw}次`:'不行',Date.now()-t0+'ms')}
