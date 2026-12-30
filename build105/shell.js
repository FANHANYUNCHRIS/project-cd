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
        b.plan(guest || loading?'glass':b.group.name==='B1'?'steel':'mirror',x+.03,y,u-.03,y+.03,0,2.48);
        b.plan(guest?'steel':'dark',u-.06,v-.35,u-.03,v-.15,1,.46);
    }
    // 柱線 x=0.2、5.65、10.35、15.8；y=0.2、5.4、9.9（只有兩側）、14.44。
    // 店面梁柱沿用同一個牆色，從玻璃看得到完整骨架。僅示意，實際斷面要由結構技師計算。
    const COLS=[5.65,10.35];
    function structure(b,H,garage) {
        if(garage) {
            b.many('前柱',c=>c.cyl('white',0,0,0,.25,H),COLS.map(x=>[x-8,0,6.44]));
            b.many('暗柱',c=>c.box('grey',0,0,0,.35,H,.35),COLS.map(x=>[x-8,0,-2.605]));
            return;
        }
        b.many('前柱',c=>c.cyl('wall',0,0,0,.25,H,.25,32),COLS.map(x=>[x-8,0,6.44]));
        b.many('核心柱',c=>c.box('wall',0,0,0,.5,H,.46),COLS.map(x=>[x-8,0,-2.62]));
        // 角柱和側柱略凸出牆面
        b.many('側柱',c=>c.box('wall',0,0,0,.14,H,.5),[-1,1].flatMap(s=>[5.4,14.6].map(y=>[s*7.53,0,y-8])));
        if(b.group.name!=='F1') for(const x of [.2,15.68]) b.plan('wall',x,9.65,x+.12,10.05,0,H);   // 長窗中間的柱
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
        const step=rise/total, mid=lower*step;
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
            // 扶手沿踏鼻連線，一路到平台。
            const last=n-1;
            for(const railZ of [rail,rail+(rail<z?1.15:-1.15)]) {
                const point=i=>[start+dir*edge(i),base+i*step+.9,railZ];
                b.tube('steel',split?[point(0),point(2),point(n)]:[point(0),point(n)],.026,true);
                for(let i=0;i<=4;i++) {
                    const [x,y]=point(Math.round(n*i/4));
                    b.tube('steel',[[x,y-.94,railZ],[x,y,railZ]],.018);
                }
            }
        }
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
    function storey(i,Y,rise) {
        const b=k.builder('F'+i), H=rise-.35, wall=panels(b,H);
        const first=i===1, second=i===2, front=second?13.2:14.45;
        // 只退縮玻璃前的板邊，室內樓板仍厚 35 公分。
        const outline=first?rect(0,0,16,16):recessed();
        plate(b,outline,first?wells:upper);
        if(!first) {
            b.plan('wall',.8,0,5.3,.19,-.06,.06);
            b.plan('glass',.8,.12,5.3,.144,-.35,.29);
            for(const x of [0,15.6]) {
                b.plan('wall',x,3.5,x+.19,4.85,-.06,.06);
                const p=x?15.988:.012;
                b.plan('glass',p-.012,3.5,p+.012,4.85,-.35,.29);
            }
        }
        const ceiling=k.builder('ceiling');
        ceiling.slab('ceil',rect(.4,.4,15.6,15.6),H-.025,.025,i===3?[hatch]:upper);
        beams(ceiling,H);
        lighting(ceiling,i,H);
        b.group.add(ceiling.done());
        structure(b,H,false);
        stair(b,rise,i===3);
        landing(b,i===3?H:rise,first,i===3);
        lift(b,false,first);
        // 背面與兩側窗洞
        const rear=[[.8,5.3,0,H,'glass',.012]];
        if(first) rear.push([5.5,6.7,0,2.3,'white',.04],[13.95,15.05,0,2.3,'white',.04]);
        const windows=first?[[7.45,8.75],[11.5,12.8]]:second?
            [[7.45,8.65],[9.75,10.45],[10.9,11.6],[12.05,13]]:[[7.45,8.65],[9.8,10.85]];
        const sill=first?3.4:2.7;
        // 同一跨的門和高窗分高度切，避免窗台牆把門封住。
        rear.push([7.45,13,0,sill+.8,null]);
        panels(b,sill)(7.45,13,0,.4,first?[[9.75,10.75,0,2.3,'white',.04]]:[]);
        b.plan('frost',7.45,.12,13,.144,sill,.8);
        // 霧面帶後方僅在圖示窗位透光。
        let edge=7.45;
        for(const [l,r] of [...windows,[13,13]]) {
            if(l>edge) b.plan('dark',edge,.16,l,.4,sill,.8);
            edge=r;
        }
        wall(.4,15.6,0,.4,rear.sort((a,b)=>a[0]-b[0]));
        for(const x of [0,15.6]) {
            const p=x?15.988:.012;
            const gaps=[[3.5,4.85,first ? .3:0,H,'glass',p]];
            if(first && x) gaps.push([6.6,9.3,.75,2.6,'glass',p]);
            if(!first) gaps.push([6,13.05,i===3&&x?2.8:.9,3.8,'glass',p]);
            wall(0,16,x,x+.4,gaps,'wall',true);
            b.plan('light',x ? 15.57 : .4,15.83,x?15.6:.43,15.88,0,H);
        }
        b.plan('light',.43,15.83,15.57,15.88,H-.03,.03);
        if(first) {
            b.plan('steel',11.1,15.24,11.9,15.3,0,.75);
            // 以細金屬筆畫拼出 Project.CD，局部座標由左上往下。
            const stroke=(u,v)=>[3.18+u*.014,.45-v*.018,7.305];
            const paths=['06 00 20 31 32 23 03','06 02 /03 12 22','12 22 33 35 26 16 05 03 12','10 11 /12 17 08','04 34 33 22 12 03 05 16 36','32 12 03 05 16 36','10 15 26 36 /02 32','05 06','31 20 10 01 05 16 26 35','00 06 26 35 31 20 00'];
            paths.forEach((path,i)=>{
                for(const line of path.split('/')) b.tube('black',line.trim().split(' ').map(([u,v])=>stroke(i*5+Number(u),Number(v))),.005,true);
            });
        }
        const doors=second?[[3.08,4.62],[11.38,12.92]]:first?[[6.75,9.25]]:[];
        const glassDoors=arr=>arr.map(([l,r])=>[l,r,0,second?2.7:2.3,second?'glass':null]);
        // 正面玻璃在圓柱處斷開
        const cuts=first?[[6.75,9.25,0,2.7,null]]:glassDoors(doors);
        if(!second) for(const x of [5.65,10.35]) cuts.push([x-.22,x+.22,0,H,null]);
        wall(.4,15.6,front-.015,front+.015,cuts.sort((a,b)=>a[0]-b[0]),'glass');
        if(first) {
            b.plan('steel',6.72,14.39,9.28,14.51,2.7,.075);
            b.many('防撞點',c=>c.tube('white',[[0,0,0],[0,0,.012]],.026),
                seq(14,i=>[(i-6.5)*.17,1.35,6.462]));
        }
        if(second) {
            b.plan('glass',.4,15.88,15.6,15.92,0,1.1);
            b.plan('wall',.4,15.86,15.6,15.94,0,.065);
        }
        // 核心區及衛浴
        const partitions=[[6.8,.4,7.05,3.1],[2.5,3.35,2.7,5.3],[13.2,.4,13.4,3.1]];
        if(second) partitions.push([10.65,.4,10.75,3.1],[11.8,.4,11.9,3.1],[13.2,3.35,13.4,5.15]);
        else partitions.push([11.05,.4,11.25,3.1]);
        if(i===3) partitions.push([11.05,3.35,11.25,5.15]);
        for(const q of partitions) b.plan('wall',...q,0,H);
        wall(.4,3.1,9.15,9.6,[],'wall',true);
        if(first) wall(3.35,5.15,9.15,9.6,[[3.6,4.45]],'wall',true);
        const rooms=first?[[7.3,8.3,0,2.3,null],[10.13,11,0,2.3,null],[12.25,13.1]]:
            second?[[7.3,8.3,0,2.3,null],[9.72,10.52,0,2.3,null],[10.87,11.67],[12.1,12.95,0,2.3,null]]:[[7.75,8.75],[9.8,10.7,0,2.3,null],[11.75,12.7,0,2.3,null]];
        wall(.4,15.6,3.1,3.35,[[first?5.7:5.8,6.7],...rooms,[13.95,15.05,0,2.3,null]]);
        wall(.4,2.7,5.3,5.6,[[.9,2,0,2.3,null]]);
        wall(4.2,15.6,5.15,5.6,first?[[12.25,13.35,0,2.3,null]]:[[13.65,14.65,0,2.3,null]]);
        if(first) {
            // 補貨門依圖上偏移量退後，右端轉折避開較長的外帶低檯。
            wall(11.75,14.98,8.78,8.82,glassDoors([[11.95,12.95]]),'glass');
            b.plan('glass',14.94,8.82,14.98,9.48,0,H);
            b.plan('glass',14.94,9.48,15.6,9.52,0,H);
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
            deck.box('asphalt',0,-.18,0,4.15,.18,Math.hypot(t-s,d-a));
            const g=deck.done();
            g.rotation.x=Math.atan2(d-a,t-s);
            g.position.set(1.125,(a+d)/2,-8-(s+t)/2);
            b.group.add(g);
        }
        b.plan('wall',6.8,-28,7.05,0,0,3.8);
        b.plan('wall',11.2,-28,11.4,0,0,3.8);
        // 蓋板縮短至後牆外 2.5 公尺，接齊店後 2.3 公尺步道，蓋板下最低淨高約 3.39 公尺。
        const lid=k.builder('ceiling');
        lid.plan('ceil',7.05,-2.5,11.2,0,3.6,.2);
        lid.plan('paving',7.05,-2.5,11.2,-.01,3.8,.02);
        lid.plan('curb',7.05,-2.49,11.265,-2.32,3.81,1.03);
        // 店面以外的車庫頂板，頂面退到園區鋪面下。
        for(const q of [[-4,5.2,0,16],[16,5.2,20,16],[-4,16,20,21.2]])
            lid.plan('ceil',...q,3.45,.32);
        b.group.add(lid.done());
        // 延伸坡道兩側護欄，左接蓋板外緣、右接第二逃生梯玻璃欄杆。
        b.plan('curb',6.78,-10.1,6.96,-2.32,3.79,1.05);
        b.plan('curb',6.96,-2.49,7.04,-2.32,3.79,1.05);
        b.plan('curb',11.29,-10.1,11.47,-6.51,3.79,1.05);
        b.plan('dark',7.05,-.16,11.2,0,.025,.02);
        b.plan('grey',7.05,0,11.2,.4,3.05,.4);
        // 車庫門平常關著（擁有者 2026-12-29）；地下室沒顯示時，這片門和梯底的牆也擋住裡面，不會看穿。
        b.plan('steel',7.05,-.08,7.1,.02,0,3.1); b.plan('steel',11.15,-.08,11.2,.02,0,3.1);
        b.plan('light',7.3,-.09,10.95,-.05,3.0,.03);
        b.plan('wall',11.4,-.05,13.2,-.01,0,3.6);
        b.plan('white',11.8,-.09,12.8,-.05,0,2.2);
        b.plan('dark',12.65,-.13,12.69,-.09,.95,.22);
        // 後方直梯，頂部留可通行的玻璃門。
        b.plan('stone',11.4,-1.45,13.2,0,-.35,.35);
        b.plan('wall',13.2,-6.5,13.4,0,0,3.8);
        b.many('直梯',c=>c.box('grey',0,-.25,0,1.8,.25,5.05/20),
            seq(20,i=>[4.3,.19*(i+1),-9.45-(i+.5)*5.05/20]));
        // 兩側各內縮 9 公分，淨寬 1.58 公尺。
        b.many('直梯扶手',c=>{
            c.tube('steel',[[0,.9,.3],[0,.9,0],[0,4.7,-5.05],[0,4.7,-5.35]],.02,true);
            for(let i=0;i<=5;i++) {
                const y=i*.76, z=-1.01*i;
                c.tube('steel',[[0,y,z],[0,y+.9,z]],.016);
            }
        },[3.49,5.11].map(x=>[x,0,-9.45]));
        for(const x of [11.3,13.3]) b.plan('glass',x-.025,-6.5,x+.025,0,3.8,1.1);
        b.plan('glass',11.325,-.05,13.275,0,3.8,1.1);
        for(const [a,d] of [[11.325,11.8],[12.8,13.275]]) b.plan('glass',a,-6.5,d,-6.46,3.8,1.1);
        b.plan('glass',11.8,-6.45,12.8,-6.41,3.8,1.1);
    }
    function bikes(b) {
        function draw(c,motor) {
            const r=motor ? .24:.31, L=motor ? .62:.5;
            const bar=(m,x,y,u,v,w)=>c.tube(m,[[x,y,0],[u,v,0]],w);
            for(const x of [-L,L]) {
                const pts=seq(17,i=>[x+(r-.025)*Math.cos(i*Math.PI/8),r+(r-.025)*Math.sin(i*Math.PI/8),0]);
                c.tube('black',pts,motor ? .06:.025,true);
                for(let i=0;i<8;i++) c.tube('steel',[[x,r,0],pts[i*2]],motor ? .018:.007);
            }
            bar('dark',-L,r,0,.29,.032);
            bar('steel',0,.29,-.18,.78,.03);
            bar('steel',-L,r,-.18,.71,.025);
            bar('dark',-.18,.71,.32,.73,.028);
            bar('dark',0,.29,.32,.73,.028);
            bar('steel',L,r,.29,.98,.035);
            c.box('black',.29,.96,0,.06,.055,motor ? .72:.52);
            c.box('black',-.18,.78,0,motor ? .78:.24,.07,motor ? .36:.15);
            if(motor) {
                c.box('white',-.12,.34,0,1,.44,.4);
                c.box('grey',.42,.55,0,.22,.4,.38);
                c.box('light',.54,.77,0,.03,.11,.22);
            }
        }
        b.many('機車',c=>draw(c,true),seq(6,i=>[-10.55,.035,-1.75+1.05*i]));
        b.many('腳踏車',c=>draw(c,false),seq(8,i=>[-10.6,0,5.3+.62*i]));
    }
    function garage() {
        const b=k.builder('B1'), H=3.45, wall=panels(b,H);
        b.slab('stone',rect(-4,5.2,20,21.2),-.35,.35,[rect(6.75,15,9.25,20.2)]);
        b.slab('stone',rect(0,0,16,5.2),-.35,.35,[rect(13.7,.9,15.3,2.6)]);
        for(const q of [[0,0,7.05,.4],[0,.4,.4,5.2],[15.6,.4,16,5.2],
            [-4,5.2,.4,5.6],[15.6,5.2,20,5.6],[-4,5.6,-3.6,20.8],[19.6,5.6,20,20.8],
            [-4,20.8,20,21.2],[6.8,.4,7.05,3.1],[11.2,.4,11.4,5.2],[13.2,.4,13.4,5.2],
            [2.5,3.35,2.7,5.3],[.4,5.3,2.7,5.6]]) b.plan('wall',...q,0,H);
        wall(11.2,16,0,.4,[[11.8,12.8]]);
        wall(.4,7.05,3.1,3.35,[[5.8,6.7]]);
        wall(13.4,15.6,3.1,3.35,[[13.95,15.05,0,2.3,null]]);
        wall(13.4,15.6,5,5.2,[[13.95,15.05]]);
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
        b.plan('black',5.475,5.57,5.825,5.63,1.78,.34);
        for(const [x,m] of [[5.57,'red'],[5.73,'green']]) b.ball(m,x-8,1.95,-2.36,.066);
        bikes(b);
        b.plan('white',-3.55,18.75,-.3,20.6,0,1.95);
        for(const [a,d] of [[5.75,7.7],[7.85,9.35],[9.45,10.65],[10.75,12.05],[12.15,13.3],[18.5,20.6]]) {
            b.plan('white',17.75,a,19.55,d,0,2.15);
            b.plan('dark',17.72,a+.12,17.75,a+.18,.92,.35);
        }
        b.plan('dark',17.61,5.7,17.65,13.35,0,2.3);
        b.many('格柵',c=>c.box('white',0,0,0,.06,2.3,.06),seq(76,i=>[9.58,0,-2.25+i*.1]));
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
        b.plan('glass',.8,.12,5.3,.144,-.35,.15);
        b.plan('wall',.8,0,5.3,.19,-.2,.2);
        for(const x of [0,15.6]) {
            const p=x?15.988:.012;
            b.plan('glass',p-.012,3.5,p+.012,4.85,-.35,.05);
            b.plan('wall',x,3.5,x+.19,4.85,-.3,.3);
        }
        for(const x of [0,15.6]) {
            b.plan('wall',x,0,x+.4,16,0,1.1);
            b.plan('wall',.4,x,15.6,x+.4,0,1.1);
        }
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
        for(const x of [.4,15.57]) b.plan('lightWarm',x,.7,x+.03,15.3,.3,.035);
        for(const y of [.4,15.57]) b.plan('lightWarm',.7,y,15.3,y+.03,.3,.035);
        b.plan('white',9.1,.8,15.1,3,0,1.1);
        // Roof stair opening side guards; the exit edge stays clear.
        for(const y of [1.8,3.15]) {
            b.plan('steel',2.2,y,5.4,y+.06,.02,1.08);
            b.many('railing post',c=>c.box('steel',0,0,0,.04,1.08,.04),
                [2.2,3,3.8,4.6,5.4].map(x=>[x-8,.56,y-8+.03]));
        }
        b.many('散熱',c=>{
            c.cyl('dark',0,0,0,.62,.015);
            c.cyl('white',0,.015,0,.12,.03);
            for(let i=0;i<12;i++) {
                const a=i*Math.PI/6;
                c.box('grey',.36*Math.cos(a),.015,-.36*Math.sin(a),.46,.015,.035,a);
            }
        },[1.88,3.3].map(x=>[x,1.1,-6.3]));
        b.many('排氣',c=>{
            c.cyl('white',0,0,0,.24,.68);
            c.cyl('dark',0,.68,0,.21,.02);
        },[[4.55,1.1,-6.3],[5.35,1.1,-6.3],[6.45,1.1,-6.65],[6.45,1.1,-5.95]]);
        return finish(b,14.9);
    }
    const surface=k.builder('地下室地面設施');
    ramp(surface);
    const yard=finish(surface,-3.8);
    // 車庫門單獨一片，有車進出才往上捲（life.js 控制高度）
    const gate=k.builder('車庫門');
    gate.plan('dark',7.05,.02,11.2,.1,-.02,3.07);
    for(let i=0;i<4;i++) gate.plan('white',7.1,-.05,11.15,.02,.03+i*.755,.735);
    gate.plan('steel',8.75,-.09,9.5,-.05,.36,.05);
    const door=gate.done(); door.name='車庫門'; yard.add(door); yard.userData.door=door;
    return {surface:yard, B1:garage(), F1:storey(1,0,5.5), F2:storey(2,5.5,4.7), F3:storey(3,10.2,4.7), R:roof()};
};

// kit 已合併一般零件。把小批次的靜態實例按材質併回去，保留大批商品和獨立天花板。
window.Shell105.batch = (T,group,limit=Infinity) => {
    const bins=new Map(), matrix=new T.Matrix4();
    group.traverse(o=>{
        if(!o.isMesh || o.parent.name==='客梯車廂' || o.count>limit || o.parent.name==='ceiling') return;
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
