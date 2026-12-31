// node build105/lamps-test.cjs [圖檔]  園區每一區的平均照度和均勻度，對照規定
const fs=require('fs'),path=require('path'),D=Math.PI/180,window={};
new Function('window',fs.readFileSync(path.join(__dirname,'lamps.js'),'utf8'))(window);
new Function('window',fs.readFileSync(path.join(__dirname,'lamp-spots.js'),'utf8'))(window);
const L=window.Lamps105({},window.LampSpots105()),R=(x,z)=>Math.hypot(x,z),A=(x,z)=>Math.abs(Math.atan2(x,z))/D,F=(x,z)=>Math.hypot(x,z-40);
const Z=[
['環形道路',10,.25,(x,z)=>R(x,z)>72.6&&R(x,z)<79.4],
['停車場出入車道',10,.25,(x,z)=>Math.abs(x)>47&&R(x,z)<72&&z>31&&z<37.5],
['店前斑馬線',10,.25,(x,z)=>Math.abs(x)<3&&z>72.6&&z<79.4],
['路旁人行道（內側）',10,.25,(x,z)=>R(x,z)>66.5&&R(x,z)<71&&A(x,z)<45],
['公車站月台',10,.25,(x,z)=>R(x,z)>82.6&&R(x,z)<84.1&&A(x,z)>21.5&&A(x,z)<34.5],
['停車場',10,.25,(x,z)=>Math.abs(x)>37&&Math.abs(x)<47&&z>9&&z<41],
['噴水池廣場',20,.25,(x,z)=>F(x,z)>7.6&&F(x,z)<13],
['店門口廣場',20,.25,(x,z)=>Math.abs(x)<9&&z>8.5&&z<15],
['中央步道',5,.2,(x,z)=>Math.abs(x)<4.5&&(z>15&&z<27||z>54&&z<66)],
['左右步道',5,.2,(x,z)=>Math.abs(x)>12&&Math.abs(x)<34&&z>9&&z<15],
['後面進出車道',10,.25,(x,z)=>x>-1.3&&x<5.5&&z>-71&&z<-52],['送貨圈',10,.25,(x,z)=>{const d=Math.hypot(x-(17.8),z-Math.max(-39.4,Math.min(-27,z)));return d>5.6&&d<9.6}],['送貨圈裝卸位',10,.25,(x,z)=>x>10.2-1.75&&x<10.2+1.75&&z>-21.5&&z<-14],['收運圈',10,.25,(x,z)=>{const d=Math.hypot(x-(-12.6),z-Math.max(-39.4,Math.min(-27,z)));return d>5.6&&d<9.6}],['收運圈裝卸位',10,.25,(x,z)=>x>-5-1.75&&x<-5+1.75&&z>-21.5&&z<-14]];
let bad=0;for(const[n,want,even,f]of Z){let s=0,c=0,m=1e9,M=0,w;for(let x=-90;x<90;x+=.5)for(let z=-90;z<90;z+=.5)if(f(x,z)){const e=L.lux(x,z);s+=e;c++;if(e<m){m=e;w=[x,z]}M=Math.max(M,e)}
const a=s/c,ok=a>=want&&m/a>=even;if(!ok)bad++;console.log(ok?'通過':'不足',n,'平均',a.toFixed(1),'規定',want,'最低',m.toFixed(1),'在',w.join(),'最低／平均',(m/a).toFixed(2),'最高',M.toFixed(0))}
console.log(window.LampSpots105().length,'盞');process.exit(bad?1:0);
