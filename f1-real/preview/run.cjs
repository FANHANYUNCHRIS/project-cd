process.env.ROOT=__dirname;const path=require('path'),{pw,gpu,serve}=require('../srv.cjs'),fs=require('fs');(async()=>{const u=await serve(),b=await pw.chromium.launch(gpu);const miss=new Set(),used=new Set();
const mk=async(vp)=>{const p=await b.newPage({viewport:vp});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));p.on('requestfailed',r=>console.log('FAIL',r.url().slice(0,150)));p.on('response',r=>{const f=decodeURIComponent(r.url().replace(u,'').split('?')[0]);if(r.url().startsWith(u))(r.status()===404?miss:used).add(f)});
await p.route('**/three.min.js',r=>r.fulfill({path:path.join(__dirname,'../w3/build105/three.local.js'),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));return p};
const p=await mk({width:1440,height:860});await p.goto(u);const f=()=>p.frames()[1];await f().waitForFunction('window.READY',null,{timeout:30000});
for(const n of ['整層','結帳與咖啡','蛋糕櫃','麵包架','中島','咖啡豆架','自助檯','廁所','大門']){await f().click('text='+n);await p.waitForTimeout(1100);await p.screenshot({path:'s_'+n+'.png'})}
await p.click('text=店員工作');
const q=await mk({width:390,height:760});await q.goto(u);await q.waitForTimeout(3500);await q.screenshot({path:'s_m.png'});
console.log('MISS',[...miss]);fs.writeFileSync('used.json',JSON.stringify([...used]));console.log(used.size);process.exit()})()
