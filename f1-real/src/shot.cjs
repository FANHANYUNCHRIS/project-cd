const path=require('path'),fs=require('fs'),http=require('http');const{pw,gpu}=require('../srv.cjs');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp'};
http.createServer((q,a)=>{let f=path.join(__dirname,'page',q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,b)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(b)})}).listen(0,'127.0.0.1',async function(){
const b=await pw.chromium.launch(gpu),[w,h]=(process.argv[3]||'1600x900').split('x').map(Number),p=await b.newPage({viewport:{width:w,height:h}});p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.text().slice(0,600)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:'+this.address().port+'/'+(process.argv[4]||''));await p.waitForFunction('window.READY',null,{timeout:25000});
for(const[i,n]of(process.argv[2]||'整座,結帳區,蛋糕櫃,咖啡機').split(',').entries()){await p.click('text="'+n+'"');await p.evaluate(n=>TEST.set(TEST.now,TEST.VIEW[n]),n);await p.waitForTimeout(500);await p.screenshot({path:__dirname+'/out/s'+i+'.png'})}
process.exit()});
