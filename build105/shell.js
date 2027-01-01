/* 平面座標沿用圖紙，各組高度以該層完成面為零。 */
window.Shell105 = (T, k) => {
    const seq = (n, fn) => Array.from({length:n}, (_, i) => fn(i));
    const rect = (x,y,u,v) => [[x-8,y-8],[u-8,y-8],[u-8,v-8],[x-8,v-8]];
    const hatch = rect(2.2,1.8,5.4,3.15);
    const wells = [rect(.4,.4,5.4,3.1),rect(13.55,.65,15.45,2.95)];
    const upper = [...wells,rect(.48,3.44,2.42,5.2)];
    // 外皮：樓板邊改用牆的材質，整棟從上到下同一個顏色、沒有分層線。
    const inset = pts => pts.map(([x,y]) => [x*.996,y*.996]);
    function plate(b,outline,holes) {
        // 懸挑前緣厚 25 公分，室內樓板不變。
        if(['F2','F3'].includes(b.group.name)) {
            const edge=rect(0,0,16,15.55);
            b.slab('floor',inset(edge),-.35,.35,holes);
            b.slab('wall',edge,-.35,.35,[inset(edge)]);
            b.plan('wall',0,15.55,16,16,-.25,.25);
            for(const x of [0,15.55]) b.plan('wall',x,15.55,x+.45,16,-.35,.10);
            return;
        }
        b.slab('floor',inset(outline),-.35,.35,holes);
        b.slab('wall',outline,-.35,.35,[inset(outline)]);
    }
    function finish(b,y) {
        const g = b.done();
        window.Shell105.batch(T,g);
        g.position.y = y;
        return g;
    }
    // 依開口切牆，保留窗台與過梁。欄位為起、迄、下緣、上緣、材質、面板位置。
    function panels(b,H) {
        return (a,z,c,d,holes=[],m='wall',vertical=false) => {
            const put = (mat,l,r,h,t,p=c,q=d) => {
                if(r<=l || t<=h) return;
                // 一樓外牆下緣實際退 12 公分，門洞及完成面不動。
                if(b.group.name==='F1' && mat==='wall' && h===0 && t>.15 && (p===0 || q===16)) {
                    if(vertical) b.plan(mat,p===0?.12:p,Math.max(.12,l),q===16?15.88:q,Math.min(15.88,r),0,.15);
                    else b.plan(mat,l,.12,r,q,0,.15);
                    h=.15;
                }
                if(vertical) b.plan(mat,p,l,q,r,h,t-h);
                else b.plan(mat,l,p,r,q,h,t-h);
            };
            let start=a;
            for(const [l,r,h=0,t=2.3,mat='white',p=(c+d)/2] of holes) {
                put(m,start,l,0,H);
                put(m,l,r,0,h);
                put(m,l,r,t,H);
                if(mat) {
                    const door=h===0 && t<H;
                    const depth=mat==='white' ? .04 : .012;
                    if(door && mat==='white' && p===.15) {
                        // 門框後方留止口，中央的門板和防撞板由 front.js 轉動。
                        put(mat,l,l+.054,h,t,.0,.08);
                        put(mat,r-.054,r,h,t,.0,.08);
                        put(mat,l+.054,r-.054,2.248,t,.0,.08);
                        start=r; continue;
                    }
                    put(mat,l,r,h,t,p-depth,p+depth);
                    if(door) {
                        const jamb=p===14.45 ? l-.025 : l;
                        put('steel',jamb,jamb+.025,0,t,p-depth-.012,p+depth+.012);
                        if(mat==='glass') put('steel',(l+r)/2-.01,(l+r)/2+.01,0,t,p-.025,p+.025);
                        else put('dark',r-.12,r-.09,.92,1.17,p-.06,p+.06);
                    }
                }
                start=r;
            }
            put(m,start,z,0,H);
        };
    }
    function lift(b,guest,loading) {
        const [x,y,u,v]=guest?[.55,3.5,2.35,5.1]:[13.7,.9,15.3,2.6];
        b.plan('steel',x,y,u,v,guest?-.07:-.08,.08);
        b.plan(guest?'steel':'white',x,y,u,v,2.48,.08);
        if(!guest) b.plan('light',x+.2,y+.2,u-.2,v-.2,2.45,.03);
        b.plan(guest?'glass':'steel',x,y,x+.03,v,0,2.48);
        b.plan('steel',u-.03,y,u,v,0,2.48);
        if(loading) {
            // 貨梯朝卸貨區的背面也要留出通道。
            for(const [a,bx] of [[x+.03,13.95],[15.05,u-.03]]) b.plan('glass',a,y,bx,y+.03,0,2.48);
            b.plan('glass',13.95,y,15.05,y+.03,2.3,.18);
        } else b.plan(guest?'glass':b.group.name==='B1'?'steel':'mirror',x+.03,y,u-.03,y+.03,0,2.48);
        b.plan(guest?'steel':'dark',u-.06,v-.35,u-.03,v-.15,1,.46);
    }
    // 柱線 x=0.2、5.65、10.35、15.8；y=0.2、5.4、14.44。
    // 店面梁柱沿用同一個牆色，從玻璃看得到完整骨架。僅示意，實際斷面要由結構技師計算。
    const COLS=[5.65,10.35];
    // 後排右柱從地下室到三樓整根在 x=11.3，讓開車道（擁有者 2026-12-31），藏在隔牆裡。前後大樑仍在 10.35，搭在後排大樑上。
    const BACK=[5.65,11.3];
    function structure(b,H,garage) {
        if(garage) {
            b.many('前柱',c=>c.cyl('white',0,0,0,.25,H),COLS.map(x=>[x-8,0,6.44]));
            b.many('暗柱',c=>c.box('grey',0,0,0,.35,H,.35),[5.65,13.3].map(x=>[x-8,0,-2.625]));
            return;
        }
        b.many('核心柱',c=>c.box('wall',0,0,0,.5,H,.46),BACK.map(x=>[x-8,0,-2.62]));
        // 角柱和側柱略凸出牆面
        b.many('側柱',c=>c.box('wall',0,0,0,.14,H,.5),[-1,1].flatMap(s=>[5.4,14.6].map(y=>[s*7.53,0,y-8])));
    }
    // 梁跟著天花板一起收起，俯看室內時不會擋住。
    function beams(c,H) {
        for(const x of COLS) c.plan('ceil',x-.2,5.6,x+.2,14.4,H-.6,.6);                  // 主梁，跨距 9 公尺
        for(const y of [8.4,11.4]) for(const [l,r] of [[.4,5.45],[5.85,10.15],[10.55,15.6]])
            c.plan('ceil',l,y-.13,r,y+.13,H-.4,.4);                                      // 次梁
        for(const [l,r] of [[.4,5.45],[5.85,10.15],[10.55,15.6]]) c.plan('ceil',l,14.02,r,14.3,H-.45,.45);   // 前緣梁
        for(const x of [.4,15.4]) c.plan('ceil',x,5.6,x+.2,14.02,H-.45,.45);               // 側梁
    }
    // 折返梯，兩跑共用左側平台，右側接各樓層。
    function stair(b,rise,roofExit=false) {
        // 屋頂開孔前有 55 公分實板，降低平台保留淨高。
        const total=Math.ceil(rise/.2), lower=roofExit?10:Math.floor(total/2);
        const step=rise/total, mid=lower*step, grip=.87;
        const links=k.builder('樓梯平台扶手');
        const join=pts=>{
            links.tube('steel',pts,.026,true);
            for(const p of pts) links.ball('steel',...p,.026);
        };
        b.plan(b.group.name==='B1'?'stone':'floor',.4,.4,1.65,3.1,mid-.18,.18);
        if(b.group.name==='B1') b.plan('wall',1.65,1.65,5.4,1.85,0,rise-.35);
        for(const [n,start,dir,base,z,rail] of [
            [lower,-2.6,-1,0,-6.975,-6.4],
            [total-lower,-6.35,1,mid,-5.525,-6.1]
        ]) {
            // 開孔前兩階共走 56 公分，第三階完全進入洞口。
            const split=roofExit && dir===1;
            const edge=i=>split ? Math.min(i,2)*.28+Math.max(0,i-2)*3.19/12 : i*3.75/n;
            for(const [from,to] of split?[[0,2],[2,n]]:[[0,n]]) {
                const run=edge(from+1)-edge(from);
                b.many('踏階',c=>c.box('grey',0,-step-.06,0,run,step+.06,1.25),
                    seq(to-from,j=>[start+dir*(edge(from+j)+run/2),base+(from+j+1)*step,z]));
            }
            // 第 i 階的前緣已升高 i+1 階，末階起改走水平管。
            const last=n-1, run=edge(1), end=start+dir*edge(last);
            for(const railZ of [rail,rail+(rail<z?1.15:-1.15)]) {
                const point=i=>[start+dir*edge(i),base+(i+1)*step+grip,railZ];
                b.tube('steel',split?[point(0),point(2),point(last)]:[point(0),point(last)],.026,true);
                const entry=[start-dir*run,base+grip,railZ];
                join([entry,point(0)]);
                if(dir===1) join([point(last),[roofExit?-2.655:-2.6,rise+grip,railZ]]);
                // 底座退到踏面內，柱頂依同一條斜線取高。
                for(let i=0;i<=4;i++) {
                    const j=Math.round(n*i/4), x=start+dir*(edge(j)-.055), y=base+j*step;
                    const pitch=j?edge(j)-edge(j-1):run;
                    const top=y+grip+(j===n?0:step*(1-.055/pitch));
                    b.tube('steel',[[x,y,railZ],[x,top,railZ]],.018);
                }
            }
            if(dir===-1) {
                const h=mid+grip, turn=-6.35-(roofExit ? .28 : 3.75/(total-lower));
                // 內側繞過分隔牆端，外側沿平台三面走，不跨過通道。
                join([[end,h,-6.4],[turn,h,-6.4],[turn,h,-6.1]]);
                join([[end,h,-7.55],[-7.55,h,-7.55],[-7.55,h,-4.95],[turn,h,-4.95]]);
                for(const z of [-7.55,-4.95]) links.tube('steel',[[-7.55,mid,z],[-7.55,h,z]],.018);
                if(b.group.name!=='B1') join([[-2.6,grip,-6.1],[-2.6+run,grip,-6.1],[-2.6+run,grip,-6.4]]);
            }
        }
        // 平台管須保留在獨立群組，切換細緻模型時兩版共用。
        b.group.add(links.done());
    }
    function landing(b,h,first,top) {
        // 首層客梯前已有完整地坪，上層補至井口前緣。
        b.plan('floor',13.55,2.7,15.45,2.95,-.35,.35);
        b.plan('steel',13.55,2.6,15.45,2.7,-.35,.35);
        if(!first) b.plan('steel',.48,5.1,2.42,5.2,-.35,.35);
        const frontHeight=top?h:h-.35;
        for(const x of [.48,2.38]) b.plan('glass',x,3.44,x+.04,5.1,0,h);
        b.plan('glass',.52,3.44,2.38,3.47,0,h);
        for(const [l,r] of [[.48,.9],[2,2.42]]) b.plan('steel',l,5.12,r,5.18,0,frontHeight);
        b.plan('steel',.9,5.12,2,5.18,2.3,frontHeight-2.3);
    }
    // 室內燈光：天花板柔光線條打底，重點區用筒燈和吊燈。暖光給客人區，中性白給工作區。
    function lighting(c,i,H) {
        const spot=(m,x,y,h=H-.045)=>c.cyl(m,x-8,h,y-8,.075,.03,.075,14);
        const line=(m,x0,y0,x1,y1,h=H-.04)=>c.plan(m,x0,y0,x1,y1,h,.025);
        const hang=(m,x,y,w,d,h)=>{                          // 細線吊燈
            c.plan('black',x-w/2,y-d/2,x+w/2,y+d/2,h+.03,.045);
            c.plan(m,x-w/2+.02,y-d/2+.02,x+w/2-.02,y+d/2-.02,h,.03);
            for(const s of [-1,1]) c.plan('black',x-.008+(w>d?s*w*.4:0),y-.008+(d>w?s*d*.4:0),x+.008+(w>d?s*w*.4:0),y+.008+(d>w?s*d*.4:0),h+.075,H-h-.075);
        };
        line('light',2.9,4.2,15.2,4.26); line('light',7.4,1.6,13,1.66);         // 後場走道
        for(const x of [.62,15.36]) line('lightWarm',x,5.8,x+.03,13.9,H-.47);   // 側梁下緣洗牆光
        if(i===1) {
            hang('lightWarm',5.75,8.35,2.5,.09,2.55);                           // 結帳取餐
            hang('lightWarm',9.35,8.35,4.3,.09,2.55);                           // 蛋糕櫃
            line('light',4.4,6.6,11.6,6.66);                                    // 製作區
            for(const x of [1.6,3.2,4.8,11.2,12.4,13.6,14.8]) spot('lightWarm',x,13.2);
            for(const y of [10,11,12]) { spot('lightWarm',1.35,y); spot('lightWarm',14.6,y); }
            for(const x of [11.4,12.1,12.8]) spot('lightWarm',x,10.7);
            for(const x of [7,8,9]) for(const y of [10.2,12.6]) spot('light',x,y);
        } else if(i===2) {
            for(const x of [5.05,8,10.95]) hang('lightWarm',x,10.8,.09,2.4,2.1);  // 三張長桌
            for(const x of [1.45,14.55]) for(const y of [8.05,9.4,10.75,12.1]) spot('lightWarm',x,y);
            for(const x of [4.85,6.05,7.25,8.45]) spot('lightWarm',x,6.3);
            for(const x of [11.1,11.8,12.5]) spot('light',x,6.3);
        } else {
            line('light',2.55,8.95,4.05,9.07);                                  // 辦公桌
            spot('lightWarm',3.5,11.9); spot('lightWarm',4.6,12.9); spot('lightWarm',3.4,13.4);
            for(const x of [7.2,8.7]) line('light',x,8.8,x+.12,13.4);           // 烘豆
            for(const x of [11.9,13.9]) line('light',x,8.8,x+.12,13.4);         // 烘焙
            line('light',6,6.7,13.4,6.82);
        }
    }
    const recessed=()=>rect(0,0,16,16);
    // 外觀、全景與細緻剖面共用同一份柱、玻璃、門楣及基座。
    function storefront(b,i) {
        const first=i===1, second=i===2, H=first?5.15:4.35;
        // 避開一樓貨架及二樓陽台桌椅。三樓設備到 14.2，柱心貼玻璃線。
        const line=[0,14.18,12.96,14.4][i];
        for(const x of COLS) b.cyl('wall',x-8,0,line-8,.18,H,.18,32);
        const doors=second?[[3.08,4.62],[11.38,12.92]]:[];
        const cuts=first?[[6.75,9.25,0,2.775,null]]:doors.map(([l,r])=>[l,r,0,2.7,null]);
        if(i===3) for(const x of COLS) cuts.push([x-.164,x+.164,0,H,null]);
        // 一樓固定片退到滑軌內側，開門時兩層玻璃不共面。
        const fixed=first?14.4:second?13.2:14.45;
        const jamb=second?.4:.54; // 一、三樓固定片止於側柱內緣
        panels(b,H)(jamb,16-jamb,fixed-.015,fixed+.015,cuts.sort((a,b)=>a[0]-b[0]),'glass');
        // 等距豎梃退在玻璃室內側；活動扇範圍只做上亮。
        for(let j=-5;j<=5;j+=2) {
            const x=8+j*1.25, low=(first && Math.abs(j)===1 || second && Math.abs(j)===3)?2.78:0;
            b.plan('steel',x-.014,fixed-.044,x+.014,fixed-.015,low,H-low);
        }
        if(first) {
            // 正門保留 4.2 公尺寬的平坦平台。
            for(const [l,r] of [[.4,5.9],[10.1,15.6]]) {
                // 柱腳佔去靠牆的 14 公分，基座沿柱邊折回。
                const a=Math.max(l,.54), d=Math.min(r,15.46);
                b.plan('wall',a,14.42,d,14.85,0,.38);
                b.plan('wall',l,14.85,r,15.88,0,.15);
                b.plan('wall',l,14.85,r,16,.15,.23);
            }
            for(const x of [-.65,.65]) b.box('steel',x,3.91,6.422,.045,.28,.02);
            b.plan('steel',6.72,14.39,9.28,14.51,2.7,.075);
        }
    }
    // 細緻檔保留牆內飾面、設備與原頂點編號，只移除已由共用店面取代的三角形。
    k.fitStorefront=(P,I,m,f)=>{
        if(!['wall','glass','steel','white','frost'].includes(m)) return;
        const first=f===1, z0=f===2?5.2:6.45;
        for(let j=0;j<I.length;j+=3) {
            let front=true, oldPost=true, trim=true;
            for(let n=j;n<j+3;n++) {
                const a=3*I[n], x=Math.abs(P[a]), z=P[a+2];
                front=front && Math.abs(z-z0)<.09 && x<7.61;
                oldPost=oldPost && z>6.18 && z<(first?7.96:6.70) && x<2.67 && (first || x>2.08);
                trim=trim && (x>7.95 && z> -4.55 && z<5.11 || z< -7.82 && (P[a]<-2.68 || P[a+1]>2.68));
            }
            if((front && (m==='glass'||m==='steel')) || (oldPost && (first || m==='wall')) || (trim && m==='steel'))
                I[j+1]=I[j+2]=I[j];
        }
        for(let a=0;a<P.length;a+=3) {
            const x=P[a], z=P[a+2];
            if(m==='glass'||m==='frost') {
                if(Math.abs(x)>7.95) P[a]-=Math.sign(x)*.25;
                if(z< -7.83) P[a+2]+=z< -7.95?.25:.13;
            }
            if(first && m==='steel' && x>3.09 && x<3.91 && z>7.23 && z<7.31) P[a+1]+=.38;
        }
    };
    k.addStorefront=(skin,i,walls)=>{
        const b=k.builder('店面');
        storefront(b,i);
        const front=b.done();
        front.traverse(o=>{ if(o.isMesh) o.material=walls.get(o.material)||o.material; });
        skin.add(front);
    };
    function storey(i,Y,rise) {
        const b=k.builder('F'+i), H=rise-.35, wall=panels(b,H);
        const first=i===1, second=i===2;
        // 室內樓板仍厚 35 公分。
        const outline=first?rect(0,0,16,16):recessed();
        plate(b,outline,first?wells:upper);
        const ceiling=k.builder('ceiling');
        ceiling.slab('ceil',rect(.4,.4,15.6,15.6),H-.025,.025,i===3?[hatch]:upper);
        beams(ceiling,H);
        lighting(ceiling,i,H);
        b.group.add(ceiling.done());
        structure(b,H,false);
        storefront(b,i);
        stair(b,rise,i===3);
        landing(b,i===3?H:rise,first,i===3);
        lift(b,false,first);
        // 背面與兩側窗洞
        const rear=[[.8,5.3,first?.3:0,H,'glass',.262]];
        if(first) rear.push([5.5,6.7,0,2.3,'white',.15],[13.95,15.05,0,2.3,'white',.15]);
        const windows=first?[[7.45,8.75],[11.5,12.8]]:second?
            [[7.45,8.65],[9.75,10.45],[10.9,11.6],[12.05,13]]:[[7.45,8.65],[9.8,10.85]];
        const sill=first?3.4:2.7;
        // 同一跨的門和高窗分高度切，避免窗台牆把門封住。
        rear.push([7.45,13,0,sill+.8,null]);
        panels(b,sill)(7.45,13,0,.4,first?[[9.75,10.75,0,2.3,'white',.15]]:[]);
        b.plan('frost',7.45,.25,13,.274,sill,.8);
        // 霧面帶後方僅在圖示窗位透光。
        let edge=7.45;
        for(const [l,r] of [...windows,[13,13]]) {
            if(l>edge) b.plan('dark',edge,.28,l,.4,sill,.8);
            edge=r;
        }
        wall(.4,15.6,0,.4,rear.sort((a,b)=>a[0]-b[0]));
        for(const x of [0,15.6]) {
            const p=x?15.738:.262;
            const gaps=[[3.5,4.85,first ? .3:0,H,'glass',p]];
            if(!first) gaps.push([6,13.05,i===3&&x?2.8:.9,3.8,'glass',p]);
            wall(0,16,x,x+.4,gaps,'wall',true);
            const a=x?15.55:.4;
            b.plan('wall',a,14.9,a+.05,16,first?.38:0,H-(first?.38:0));
        }
        if(first) {
            b.plan('steel',11.1,15.24,11.9,15.3,.38,.75);
            // 以細金屬筆畫拼出 Project.CD，局部座標由左上往下。
            const stroke=(u,v)=>[3.18+u*.014,.83-v*.018,7.305];
            const paths=['06 00 20 31 32 23 03','06 02 /03 12 22','12 22 33 35 26 16 05 03 12','10 11 /12 17 08','04 34 33 22 12 03 05 16 36','32 12 03 05 16 36','10 15 26 36 /02 32','05 06','31 20 10 01 05 16 26 35','00 06 26 35 31 20 00'];
            paths.forEach((path,i)=>{
                for(const line of path.split('/')) b.tube('black',line.trim().split(' ').map(([u,v])=>stroke(i*5+Number(u),Number(v))),.005,true);
            });
        }
        if(second) {
            b.plan('glass',.45,15.88,15.55,15.92,.025,1.075);
            // 欄杆底座前緣與板緣齊平，封住原本露出的 6 公分亮地坪。
            b.plan('steel',.45,15.87,15.55,15.93,0,.025);
        }
        const glassDoors=arr=>arr.map(([l,r])=>[l,r,0,2.3,null]);
        // 核心區及衛浴
        const partitions=[[6.8,.4,7.05,3.1],[2.5,3.35,2.7,5.3],[13.2,.4,13.4,3.1]];
        if(second) partitions.push([10.65,.4,10.75,3.1],[11.8,.4,11.9,3.1],[13.2,3.35,13.4,5.15]);
        else partitions.push([11.05,.4,11.25,3.1]);
        for(const q of partitions) b.plan('wall',...q,0,H);
        wall(.4,3.1,9.15,9.6,[],'wall',true);
        if(first) wall(3.35,5.15,9.15,9.6,[[3.6,4.45]],'wall',true);
        const rooms=first?[[7.3,8.3,0,2.3,null],[10.13,11,0,2.3,null],[12.25,13.1]]:
            second?[[7.3,8.3,0,2.3,null],[9.72,10.52,0,2.3,null],[10.87,11.67],[12.1,12.95,0,2.3,null]]:[[7.75,8.75,0,2.3,null],[9.8,10.7,0,2.3,null],[11.75,12.7,0,2.3,null]];
        wall(.4,15.6,3.1,3.35,[[first?5.7:5.8,6.7],...rooms,[13.95,15.05,0,2.3,null]]);
        wall(.54,2.7,5.3,5.6,[[.9,2,0,2.3,null]]);
        wall(4.2,15.46,5.15,5.6,first?[[12.25,13.35,0,2.3,null]]:[[13.65,14.65,0,2.3,null]]);
        if(first) {
            // 補貨門上方與兩側同軸。框深 54 mm，直框只做到上下橫框內緣。
            wall(11.75,15.6,8.78,8.82,glassDoors([[11.95,12.95]]),'glass');
            for(const [l,r,h] of [[11.75,11.95,0],[11.95,12.95,2.3],[12.95,15.6,0]]) {
                for(const y of [h,H-.035]) b.plan('steel',l,8.773,r,8.827,y,.035);
                for(const x of [l,r-.018]) b.plan('steel',x,8.773,x+.018,8.827,h+.035,H-h-.07);
            }
        }
        if(i===3) {
            wall(5.6,14.32,5.43,5.47,glassDoors([[6.35,7.35]]),'glass',true);
            wall(5.47,15.6,7.78,7.82,glassDoors([[6.4,7.6],[11.9,13.3]]),'glass');
            b.plan('glass',10.33,7.82,10.37,14.21,0,H);
        }
        return finish(b,Y);
    }
    function ramp(b) {
        // 距後牆 0、4、24、28 公尺，頭尾坡度為中段的一半。
        const profile=[[0,0],[4,3.8/12],[24,3.8*11/12],[28,3.8]];
        for(let i=1;i<profile.length;i++) {
            const [s,a]=profile[i-1], [t,d]=profile[i];
            const deck=k.builder('坡面');
            const long=Math.hypot(t-s,d-a);
            deck.box('asphalt',0,-.18,0,6.15,.18,long);
            // 雙線道：中間雙黃線、兩側白邊線（擁有者 2027-01-01：車庫是雙線道）
            for(const u of [-.11,.11]) deck.box('lineY',u,.002,0,.1,.008,long);
            for(const u of [-2.9,2.9]) deck.box('lineW',u,.002,0,.12,.008,long);
            const g=deck.done();
            g.rotation.x=Math.atan2(d-a,t-s);
            g.position.set(2.125,(a+d)/2,-8-(s+t)/2);
            b.group.add(g);
        }
        b.plan('wall',6.8,-28,7.05,0,0,3.8);
        b.plan('wall',13.2,-28,13.4,0,0,3.8);
        // 蓋板縮短至後牆外 2.5 公尺，接齊店後 2.3 公尺步道，蓋板下最低淨高約 3.39 公尺。
        const lid=k.builder('ceiling');
        lid.plan('ceil',7.05,-2.5,13.2,0,3.6,.2);
        lid.plan('paving',7.05,-2.5,13.2,-.01,3.8,.02);
        lid.plan('curb',7.05,-2.49,13.22,-2.32,3.81,1.03);
        // 店面以外的車庫頂板，頂面退到園區鋪面下。
        for(const q of [[-4,5.2,0,16],[16,5.2,20,16],[-4,16,20,21.2]])
            lid.plan('ceil',...q,3.45,.32);
        b.group.add(lid.done());
        // 延伸坡道兩側護欄，左右都接蓋板外緣。
        b.plan('curb',6.78,-10.1,6.96,-2.32,3.79,1.05);
        b.plan('curb',6.96,-2.49,7.04,-2.32,3.79,1.05);
        b.plan('curb',13.24,-10.1,13.42,-2.32,3.79,1.05);
        b.plan('dark',7.05,-.16,13.2,0,.025,.02);
        b.plan('grey',7.05,0,13.2,.4,3.05,.4);
        // 車庫門平常關著（擁有者 2026-12-29）；地下室沒顯示時，這片門和梯底的牆也擋住裡面，不會看穿。
        b.plan('steel',7.05,-.08,7.1,.02,0,3.1); b.plan('steel',13.15,-.08,13.2,.02,0,3.1);
        b.plan('light',7.3,-.09,12.95,-.05,3.0,.03);
        // 第二座逃生梯：從地下室左後方的門直上地面（擁有者：不要往店的右邊）。梯井平面 x −3.4～−1.6
        const X0=-3.4, X1=-1.6, LOW=4, TOP=LOW-5.05;
        b.plan('stone',X0,LOW,X1,5.2,-.35,.35);
        for(const x of [X0-.2,X1]) b.plan('wall',x,TOP,x+.2,5.2,0,3.79);
        b.plan('wall',X0-.2,5.0,X1+.2,5.2,2.4,1.39);
        // 梯底的門：門後那面牆擋住裡面，地下室沒顯示時也不會看穿
        b.plan('wall',X0,5.14,X1,5.18,0,3.79); b.plan('steel',-3.05,5.1,-1.95,5.14,0,2.35); b.plan('white',-3,5.07,-2,5.11,.01,2.29);
        b.plan('steel',-2.9,5.01,-2.1,5.05,1,.05);
        b.many('直梯',c=>c.box('grey',0,-.25,0,1.8,.25,5.05/20),
            seq(20,i=>[-10.5,.19*(i+1),LOW-8-(i+.5)*5.05/20]));
        b.many('直梯扶手',c=>{
            const run=5.05/20, grip=.87;
            const path=[[0,grip,.3],[0,grip,run],[0,3.8+grip,-19*run],[0,3.8+grip,-5.35]];
            c.tube('steel',path,.02,true);
            for(const p of path.slice(1,3)) c.ball('steel',...p,.02);
            for(let i=0;i<=5;i++) {
                const y=i*.76, z=-1.01*i+.055;
                c.tube('steel',[[0,y,z],[0,y+grip+(i===5?0:.19*(1-.055/run)),z]],.016);
            }
        },[-11.31,-9.69].map(x=>[x,0,LOW-8]));
        for(const x of [X0-.1,X1+.1]) b.plan('glass',x-.025,TOP,x+.025,5.2,3.8,1.1);
        b.plan('glass',X0-.1,5.15,X1+.1,5.2,3.8,1.1);
    }
    function garage() {
        const b=k.builder('B1'), H=3.45, wall=panels(b,H);
        b.slab('stone',rect(-4,5.2,20,21.2),-.35,.35,[rect(6.75,15,9.25,20.2)]);
        b.slab('stone',rect(0,0,16,5.2),-.35,.35,[rect(13.7,.9,15.3,2.6)]);
        for(const q of [[0,0,7.05,.4],[0,.4,.4,5.2],[15.6,.4,16,5.2],
            [15.6,5.2,20,5.6],[-4,5.6,-3.6,20.8],[19.6,5.6,20,20.8],
            [-4,20.8,20,21.2],[6.8,.4,7.05,3.1],[13.2,.4,13.4,5.2],
            [2.5,3.35,2.7,5.3],[.4,5.3,2.7,5.6]]) b.plan('wall',...q,0,H);
        wall(13.2,16,0,.4);
        wall(-4,.4,5.2,5.6,[[-3,-2,0,2.3,null]]);          // 第二座逃生梯的門，梯子在左後方
        // 自成一組，換成細緻模型時也留著：逃生門、坡道底截水溝（雨天車子帶進來的水在這裡排掉）、上貨暫放區白框
        k.garageNew=c=>{
            for(const x of [-3.026,-2]) c.plan('steel',x,5.53,x+.026,5.603,0,2.326);
            c.plan('steel',-3,5.53,-2,5.603,2.3,.026);
            c.plan('stone',-3,4,-2,5.2,-.12,.12);
            for(const x of [-3.1,-2]) c.plan('wall',x,4,x+.1,5.2,0,2.3);
            c.plan('dark',-3,3.95,-2,4,0,2.3);
            c.plan('dark',7.1,.5,13.15,.75,.002,.012); for(let x=7.16;x<13.12;x+=.1) c.plan('steel',x,.52,x+.035,.73,.014,.006);
            for(const q of [[17.7,10.85,19.5,10.9],[17.7,13.35,19.5,13.4],[17.7,10.85,17.75,13.4],[19.45,10.85,19.5,13.4]]) c.plan('lineW',...q,.012,.006);
            // 充電設備緊急斷電鈕：最後一格旁的牆上，伸手就按得到
            c.plan('white',19.5,12,19.6,12.3,1.1,.42); c.plan('red',19.46,12.08,19.5,12.22,1.2,.14);
        }; k.garageNew(b);
        // 每格車尾一對車輪擋（中間那格是升降機，不放）
        b.many('車輪擋',c=>c.round('curb',0,0,0,.6,.1,.16,.04),[1.67,4.17,11.83,14.33].flatMap(x=>[-.62,.62].map(u=>[x-8+u,.012,12])));
        wall(.4,7.05,3.1,3.35,[[5.8,6.7]]);
        wall(13.4,15.6,3.1,3.35,[[13.95,15.05,0,2.3,null]]);
        wall(13.4,15.6,5,5.2,[[13.95,15.05,0,2.3,null]]);       // 門片在 front.js，會開關
        b.plan('grey',.4,3.35,2.5,5.3,H-1,1);
        lift(b,false,false);
        structure(b,H,true);
        stair(b,3.8);
        // 背板連至牆柱，左後方避開設備櫃。
        b.many('滅火器',c=>{
            c.cyl('red',0,.32,0,.075,.43,undefined,16);
            c.cyl('red',0,.75,0,.075,.06,.025,16);
            c.box('black',0,.81,0,.15,.035,.04);
            c.box('white',0,.48,.073,.075,.13,.012);
            c.tube('black',[[.04,.82,0],[.1,.76,0],[.1,.46,0]],.012,true);
        },[[3,5],[15.35,6],[-.2,20.3],[16.3,20.3]].map(([x,y])=>[x-8,0,y-8]));
        for(const q of [[2.7,4.93,2.95,5.07],[15.28,5.53,15.65,5.94],
            [-.27,20.34,-.13,20.8],[15.98,20.34,16.37,20.46]])
            b.plan('steel',...q,.36,.33);
        b.many('側柱',c=>c.box('grey',0,0,0,.4,H,.9),
            [-7.8,7.8].flatMap(x=>[5.4,9.95,14.44].map(y=>[x,0,y-8])));
        b.many('尾柱',c=>c.box('grey',0,0,0,.4,H,.4),[.2,5.65,10.35,15.8].map(x=>[x-8,0,12.7]));
        const bays=[1.67,4.17,8,11.83,14.33];
        const lines=new Set();
        for(const x of bays) {
            const w=x===8?1.75:1.25;
            for(const u of [x-w,x+w]) lines.add(u.toFixed(2));
            for(const y of [14.75,20.75]) b.plan('lineW',x-w+.025,y-.025,x+w-.025,y+.025,.012,.01);
        }
        b.many('車格線',c=>c.box('lineW',0,0,0,.05,.01,6.05),Array.from(lines,x=>[+x-8,.012,9.75]));
        b.slab('grey',rect(6.75,15,9.25,20.2),-.08,.08,[rect(6.8,15.05,9.2,20.15)]);
        b.plan('steel',6.8,15.05,9.2,20.15,-.08,.08);
        b.many('充電座',c=>{
            c.box('white',0,0,0,.38,1.32,.23);
            c.box('dark',0,.88,-.125,.29,.32,.03);
            c.tube('black',[[.16,.95,0],[.34,.35,-.1],[.45,.95,-.1]],.024);
        },bays.map(x=>[x-8,0,12.65]));
        b.plan('black',5.475,5.55,5.825,5.61,1.78,.34);
        for(const [x,m] of [[5.57,'red'],[5.73,'green']]) b.ball(m,x-8,1.95,-2.38,.066);
        b.plan('white',-3.55,18.75,-.3,20.6,0,1.95);
        for(const [a,d] of [[5.75,7.7],[7.85,9.35],[9.45,10.65],[18.5,20.6]]) {
            b.plan('white',17.75,a,19.55,d,0,2.15);
            b.plan('dark',17.72,a+.12,17.75,a+.18,.92,.35);
        }
        b.many('輪胎架層板',c=>c.box('steel',0,0,0,1.8,.06,2.4),[0,.72,1.44].map(h=>[10.65,h,6.8]));
        for(const y of [13.6,15.94]) b.plan('dark',17.75,y,19.55,y+.06,0,2.2);
        b.many('輪胎',c=>{
            c.cyl('black',0,0,0,.34,.26);
            c.cyl('steel',0,.26,0,.19,.015);
            c.cyl('black',0,.275,0,.13,.012);
        },[.06,.78,1.5].flatMap(h=>[10.2,11.05].flatMap(x=>[6.08,6.8,7.52].map(z=>[x,h,z]))));
        b.plan('dark',17.85,16.1,19.55,18.4,0,.86);
        b.plan('steel',17.75,16.1,19.55,18.4,.86,.07);
        b.many('工具抽屜',c=>c.box('grey',0,0,0,.05,.15,2.2),seq(4,i=>[9.825,.06+i*.2,9.25]));
        return finish(b,-3.8);
    }
    function roof() {
        const b=k.builder('R');
        plate(b,recessed(),[hatch]);
        // 一圈共用內外角點，頂面四片梯形沿 45 度斜接，角內沒有封口面。
        const outer=rect(0,0,16,16), inner=rect(.4,.4,15.6,15.6), vertices=[];
        const corner=([x,z],h)=>[x,h,z];
        const face=(a,b,c,d)=>vertices.push(...a,...b,...c,...a,...c,...d);
        for(let i=0;i<4;i++) {
            const j=(i+1)%4;
            const [a,b,c,d]=[outer[i],outer[j],inner[j],inner[i]];
            face(corner(a,1.1),corner(d,1.1),corner(c,1.1),corner(b,1.1));
            face(corner(a,0),corner(a,1.1),corner(b,1.1),corner(b,0));
            face(corner(c,0),corner(c,1.1),corner(d,1.1),corner(d,0));
        }
        const ring=new T.BufferGeometry();
        ring.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
        ring.computeVertexNormals();
        b.geo('wall',ring);
        b.slab('grey',rect(.4,.4,15.6,15.6),.01,.01,[rect(.7,.7,15.3,15.3)]);
        b.many('落水口',c=>{
            c.cyl('dark',0,0,0,.13,.02);
            for(const x of [-.06,0,.06]) c.box('steel',x,.02,0,.012,.012,.2);
        },[-7.15,7.15].flatMap(x=>[-7.15,7.15].map(z=>[x,0,z])));
        b.cyl('matte',0,0,0,3.7,.035);
        b.ring('cyan',0,.048,0,3.45,3.55);
        b.ring('white',0,.048,0,.78,.86);
        for(let i=0;i<4;i++) b.box('white',1.25*Math.cos(i*Math.PI/2),.036,1.25*Math.sin(i*Math.PI/2),i%2?.08:.5,.012,i%2?.5:.08);
        b.many('坪燈',c=>{
            c.cyl('steel',0,0,0,.085,.025,undefined,12);
            c.cyl('light',0,.025,0,.07,.022,undefined,12);
        },seq(16,i=>[3.95*Math.cos(i*Math.PI/8),0,3.95*Math.sin(i*Math.PI/8)]));
        // 女兒牆內側低位洗牆光，朝地板、不直射眼睛
        for(const x of [.4,15.57]) b.plan('lightWarm',x,.43,x+.03,15.57,.3,.035);
        for(const y of [.4,15.57]) b.plan('lightWarm',.4,y,15.6,y+.03,.3,.035);
        // 原梯口的右端是最後一階。無人上屋頂，平移蓋板及側門停在關閉位置。
        for(const z of [1.70,3.15]) b.plan('wall',2.1,z,5.5,z+.1,0,1.02);
        b.plan('wall',2.1,1.8,2.2,3.15,0,1.02);
        b.plan('wall',5.4,1.8,5.5,3.15,0,.04);
        b.plan('wall',5.42,1.8,5.48,3.15,.04,.98);
        b.plan('wall',2.1,1.70,5.5,3.25,1.02,.08);
        b.plan('grey',5.58,1.7,5.65,3.25,.001,.003);
        // 右後角一個方箱收齊排氣、煙口（前半）和空調進風（後半），格柵凹在箱頂，最高 1.1。
        b.plan('wall',11.3,.8,14.9,4.4,0,.96);
        for(const z of [.8,2.54,4.28]) b.plan('wall',11.3,z,14.9,z+.12,.96,.14);
        for(const x of [11.3,14.78]) for(const [a,d] of [[.92,2.54],[2.66,4.28]])
            b.plan('wall',x,a,x+.12,d,.96,.14);
        for(const [a,d] of [[.92,2.54],[2.66,4.28]]) {
            b.plan('dark',11.42,a,14.78,d,.96,.02);
            for(let i=0;i<22;i++) b.plan('wall',11.46+i*.15,a,11.55+i*.15,d,1,.07);
        }
        return finish(b,14.9);
    }
    const surface=k.builder('地下室地面設施');
    ramp(surface);
    const yard=finish(surface,-3.8);
    // 車庫門單獨一片，有車進出才往上捲（life.js 控制高度）
    const gate=k.builder('車庫門');
    gate.plan('dark',7.05,.02,13.2,.1,-.02,3.07);
    for(let i=0;i<4;i++) gate.plan('white',7.1,-.05,13.15,.02,.03+i*.755,.735);
    gate.plan('steel',9.75,-.09,10.5,-.05,.36,.05);
    const door=gate.done(); door.name='車庫門'; yard.add(door); yard.userData.door=door;
    return {surface:yard, B1:garage(), F1:storey(1,0,5.5), F2:storey(2,5.5,4.7), F3:storey(3,10.2,4.7), R:roof()};
};

// kit 已合併一般零件。把小批次的靜態實例按材質併回去，保留大批商品和獨立天花板。
window.Shell105.batch = (T,group,limit=Infinity) => {
    const bins=new Map(), matrix=new T.Matrix4();
    group.traverse(o=>{
        if(!o.isMesh || o.parent.name==='樓梯平台扶手' || o.parent.name==='客梯車廂' || o.count>limit || o.parent.name==='ceiling') return;
        if(!bins.has(o.material)) bins.set(o.material,[]);
        bins.get(o.material).push(o);
    });
    group.updateMatrixWorld(true);
    const local=new T.Matrix4().copy(group.matrixWorld).invert();
    for(const list of bins.values()) {
        if(list.length<2) continue;
        const target=list.find(o=>!o.isInstancedMesh)||list[0];
        const size=list.reduce((n,o)=>n+o.geometry.attributes.position.count*(o.count||1),0);
        const pos=new Float32Array(size*3), norm=new Float32Array(size*3);
        let offset=0;
        for(const o of list) {
            const transform=new T.Matrix4().multiplyMatrices(local,o.matrixWorld);
            for(let i=0;i<(o.count||1);i++) {
                if(o.isInstancedMesh) o.getMatrixAt(i,matrix);
                else matrix.identity();
                matrix.premultiply(transform);
                const {position,normal}=o.geometry.attributes;
                pos.set(position.array,offset); norm.set(normal.array,offset);
                new T.BufferAttribute(pos.subarray(offset,offset+position.array.length),3).applyMatrix4(matrix);
                new T.BufferAttribute(norm.subarray(offset,offset+normal.array.length),3).applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix));
                offset+=position.array.length;
            }
            if(o!==target) o.removeFromParent();
        }
        target.geometry.setAttribute('position',new T.BufferAttribute(pos,3));
        target.geometry.setAttribute('normal',new T.BufferAttribute(norm,3));
        target.geometry.computeBoundingSphere();
        group.add(target);
        target.position.setScalar(0); target.rotation.set(0,0,0); target.scale.setScalar(1);
        if(target.isInstancedMesh) {
            target.count=1;
            target.setMatrixAt(0,matrix.identity());
            target.computeBoundingSphere();
        }
    }
    return group;
};
