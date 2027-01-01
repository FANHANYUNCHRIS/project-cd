/* 架上的商品：貨架、客人手上、補貨托盤都用同一份造型。原點在底面中央，尺寸照實物再放大約三成才看得清楚。
   麵包挑台灣和世界上最常見、外形一眼分得出來的；禮盒和豆袋各兩款：黑白、藍粉。 */
// 倉庫的貨和送貨員的推車：生豆麻袋、麵粉袋、包材紙箱（kitchen.js、crew.js、life.js 共用）
window.Stores105 = k => ({
    raw: c => { c.round('kraft',0,0,0,.38,.22,.27,.07); c.round('kraft',0,.17,0,.3,.07,.2,.04); c.box('black',0,.06,.136,.16,.08,.003); },
    flour: c => { c.round('white',0,0,0,.38,.21,.27,.06); c.round('white',0,.17,0,.32,.05,.21,.03); c.box('grey',0,.05,.136,.2,.1,.003); },
    box: c => { c.box('kraft',0,0,0,.38,.26,.27); c.box('white',0,.26,0,.06,.003,.272); c.box('white',0,.17,.136,.06,.09,.002); },
    cold: c => { c.round('white',0,0,0,.38,.24,.27,.02); c.box('cream',0,.24,0,.39,.025,.28); c.box('lightCyan',0,.07,.137,.2,.07,.003); },
    // 推車：後面把手、底板、兩個輪子；貨疊在底板上
    truck: c => { c.box('steel',0,.06,.02,.44,.025,.36); for (const s of [-1,1]) { c.tube('steel',[[s*.17,.07,-.15],[s*.17,1.02,-.2]],.014,true); c.box('black',s*.2,.0,-.17,.05,.17,.17); } c.tube('black',[[-.17,1.02,-.2],[.17,1.02,-.2]],.017,true); for (const y of [.35,.65]) c.box('steel',0,y,-.18,.34,.02,.012); }
});
window.Goods105 = k => {
    const more = {crust:[0xdba55c,.6], pale:[0xf3deb0,.75], rye:[0x7d4e2b,.75]};
    for (const n in more) if (!k.mat[n]) { const m = k.mat.bread.clone(); m.color.setHex(more[n][0]); m.roughness = more[n][1]; m.name = n; k.mat[n] = m; }
    const cakes = window.CakeBox105 || (window.CakeBox105 = window.Cakes105(window.THREE));         // 十二款蛋糕在 cakes.js
    for (const n in cakes.palette) if (!k.mat['cake_'+n]) { const m = k.mat.bread.clone(); m.color.setHex(cakes.palette[n][0]); m.roughness = cakes.palette[n][1]; m.name = 'cake_'+n; k.mat['cake_'+n] = m; }
    const T = window.THREE, tube = (c,m,pts,r) => c.tube(m,pts,r,true);
    const ring = (c,m,r,t,y,sy=1,arc) => c.geo(m,new T.TorusGeometry(r,t,6,arc?12:16,arc).rotateX(Math.PI/2).scale(1,sy,1).translate(0,y,0));
    const dome = (c,m,rx,h,rz,y=0,x=0,z=0,top=1) => c.geo(m,new T.SphereGeometry(1,14,4,0,Math.PI*2,0,Math.PI/2*top).scale(rx,h,rz).translate(x,y,z));
    const gift = (a,b,d) => (c,x=0,y=0,z=0,s=1) => {
        c.box(a,x,y,z,.32,.1*s,.22); c.box(b,x,y+.1*s,z,.33,.025*s,.23);
        c.box(d,x,y+.125*s,z,.05,.012*s,.23); c.box(d,x,y,z+.112,.05,.1*s,.004);
    };
    const bean = (a,b,d) => c => { c.box(a,0,0,0,.156,.224,.094); c.box(b,0,.224,0,.16,.032,.045); c.box(d,0,.075,.05,.095,.093,.012); c.box(a,0,.112,.058,.053,.014,.004); };
    return {
        '麵包-可頌': c => { tube(c,'crust',[[-.034,.045,.012],[.034,.045,.012]],.045); for (const s of [-1,1]) {
            tube(c,'bread',[[s*.03,.041,.012],[s*.072,.038,-.008]],.039); tube(c,'crust',[[s*.068,.034,-.006],[s*.098,.03,-.034]],.029); tube(c,'bread',[[s*.095,.026,-.03],[s*.112,.022,-.055]],.018); } },
        '麵包-菠蘿': c => { c.cyl('bread',0,0,0,.08,.022,.086,14); dome(c,'pale',.088,.062,.088,.02);
            for (const i of [-1,0,1]) { tube(c,'crust',[[i*.034,.066,-.05],[i*.034,.08,0],[i*.034,.066,.05]],.004); tube(c,'crust',[[-.05,.066,i*.034],[0,.08,i*.034],[.05,.066,i*.034]],.004); } },
        '麵包-甜甜圈': c => { ring(c,'bread',.052,.031,.027); ring(c,'pink',.052,.0325,.032,.93);
            for (let i=0;i<9;i++) c.box(i%2?'white':'coffee',(.045+.014*(i%3)/2)*Math.cos(i*.7),.059,(.045+.014*(i%3)/2)*Math.sin(i*.7),.013,.005,.005,i); },
        '麵包-肉桂捲': c => { c.cyl('bread',0,0,0,.077,.05,.074,16); ring(c,'crust',.062,.012,.05); ring(c,'coffee',.045,.008,.05); ring(c,'crust',.03,.011,.05);
            dome(c,'cream',.03,.02,.03,.05); ring(c,'cream',.052,.009,.056,1,4.4); },
        '麵包-水果丹麥': c => { c.box('crust',0,0,0,.146,.026,.146); for (const s of [-1,1]) { c.box('bread',s*.062,.026,0,.024,.022,.146); c.box('bread',0,.026,s*.062,.1,.022,.024); }
            c.box('pale',0,.026,0,.1,.012,.1); for (const [x,z] of [[-.024,-.02],[.026,-.014],[0,.026]]) c.cyl('red',x,.038,z,.02,.022,.008,8); },
        '麵包-山形吐司': c => { c.box('crust',0,0,0,.21,.08,.11); for (const x of [-.07,0,.07]) dome(c,'bread',.037,.06,.057,.078,x); },
        '麵包-貝果': c => { ring(c,'bread',.05,.03,.026,.9); ring(c,'crust',.05,.031,.031,.85); },
        '麵包-紅豆': c => { c.cyl('bread',0,0,0,.07,.02,.08,14); dome(c,'crust',.081,.045,.081,.018); dome(c,'matte',.017,.008,.017,.06); },
        '麵包-蔥花': c => { dome(c,'bread',.1,.06,.056); dome(c,'crust',.086,.02,.042,.047,0,0);
            for (let i=0;i<13;i++) c.box('green',-.062+.0104*i,.058,.024*Math.sin(i*2.4),.013,.012,.011,i); },
        '麵包-肉鬆': c => { dome(c,'crust',.096,.05,.054); for (let i=0;i<14;i++) c.box(i%3?'rye':'bread',-.062+.0096*i,.036,.022*Math.sin(i*1.9),.026,.024,.034,i*.7); },
        '麵包-法國長棍': c => { tube(c,'crust',[[0,.036,-.2],[0,.036,.2]],.036); for (const s of [-1,1]) tube(c,'crust',[[0,.034,s*.2],[0,.032,s*.25]],.024);
            for (let i=0;i<5;i++) c.box('pale',0,.066,-.15+.075*i,.012,.009,.062,.55); },
        '麵包-鄉村圓麵包': c => { c.cyl('rye',0,0,0,.1,.025,.112,16); dome(c,'rye',.114,.075,.114,.022);
            for (const a of [.78,-.78]) c.geo('pale',new T.TorusGeometry(.075,.007,4,10,1.7).rotateZ(.72).scale(1.12,1,1).rotateY(a).translate(0,.022,0)); },
        '麵包-扭結': c => { const q=[[.0,.05],[.045,.0],[.08,-.035],[.07,-.075],[.03,-.06],[0,-.02],[-.03,.03],[-.05,.055]];
            for (const s of [-1,1]) tube(c,'rye',q.map(([x,z],i)=>[s*x,.018+(i===5?.01*(s+1):0),z]),.014);
            for (let i=0;i<6;i++) c.box('white',.06*Math.cos(i*1.05),.032,.05*Math.sin(i*1.05)-.02,.007,.005,.007); },
        '麵包-奶油捲': c => { for (const [a,b,q,m] of [[-.09,-.045,.022,'crust'],[-.05,0,.032,'bread'],[-.005,.045,.042,'crust'],[.04,.085,.05,'bread']]) tube(c,m,[[a,.05,0],[b,.05,0]],q);
            tube(c,'white',[[.08,.05,0],[.098,.05,0]],.038); },
        '麵包-磅蛋糕': c => { c.box('bread',0,0,0,.21,.074,.145); c.cyl('kraft',0,.074,0,.098,.047,.069,8); for (const u of [-.036,.036]) c.box('cream',u,.121,0,.015,.012,.084,.3); },
        '豆袋0': bean('matte','black','white'), '豆袋1': bean('cyan','cyan','pink'),
        '禮盒0': gift('white','black','white'), '禮盒1': gift('pink','cyan','white'),
        ...Object.fromEntries(cakes.names.map((_, v) => ['蛋糕'+v, c => { for (const [m, g] of cakes.make(v, false)) c.geo('cake_'+m, g); }]))
    };
};
/* 平面圖座標以左後角為原點，高度從各層地板算起。 */
window.Inside105 = (T, k) => {
    const Q = Math.PI / 2;
    const range = n => Array.from({length:n}, (_, i) => i), goods = window.Goods105(k);
    function floor(name, base, furnish) {
        const b = k.builder(name), batches = new Map();
        const shelf = [];
        // 同款零件共用幾何，轉向以面向店前為零。
        function add(id, draw, x, z, h=0, angle=0, scale=1, single) {
            if (goods[id]) { shelf.push([id,x,z,h,angle]); return; }
            if (!batches.has(id)) batches.set(id, {draw, single, spots:[]});
            batches.get(id).spots.push([x-8, base+h, z-8, angle, scale]);
        }
        function box(m,x,z,w,d,h,y=0,r=0) {
            const id = [m,w,d,h,r].join('/');
            const draw = (c,u=0,v=0,t=0) => r ? c.round(m,u,v,t,w,h,d,r) : c.box(m,u,v,t,w,h,d);
            add(id,draw,x,z,y,0,1,draw);
        }
        function cyl(m,x,z,r,h,y=0,top=r) {
            const draw = (c,u=0,v=0,t=0)=>c.cyl(m,u,v,t,r,h,top,16);
            add([m,r,h,top].join('/'),draw,x,z,y,0,1,draw);
        }
        function counter(x,z,w,d,h=.9,m='steel',r=0) {
            box('dark',x,z,w-.09,d-.09,.09,0,Math.min(r,(d-.1)/2,(w-.1)/2));
            box('white',x,z,w-.03,d-.03,h-.14,.09,r);
            box(m==='white'?'grey':m,x,z,w,d,.05,h-.05,r);
        }
        function sink(x,z,a=0,y=.9,s=1) {
            add('洗手盆', c=>{
                c.box('steel',0,0,0,.48,.025,.36);
                c.cyl('dark',0,.025,.02,.14,.012,.14,16);
                c.cyl('steel',0,.037,.02,.035,.012);
                c.tube('steel',[[0,.025,-.15],[0,.24,-.15],[0,.24,0],[0,.19,0]],.016,true);
            },x,z,y,a,s);
        }
        function wash(x,z,a=0,y=.9) {
            add('洗手用品', c=>{
                c.cyl('white',-.11,0,0,.035,.116,.033,14);
                c.cyl('black',-.11,.116,0,.014,.032,.009,10);
                c.box('black',-.11,.148,.012,.02,.012,.046);
                c.box('white',.045,0,0,.2,.1,.11);
                c.box('dark',.045,.1,0,.13,.002,.024);
                c.box('cream',.045,.102,0,.11,.038,.008);
            },x,z,y,a);
        }
        function table(x,z,w,d,r=.14) {
            add('餐桌'+[w,d],c=>{
                c.round('white',0,.705,0,w,.045,d,r);
                for(const i of [-1,1]) for(const j of [-1,1])
                    c.box('black',i*(w/2-.12),0,j*(d/2-.12),.04,.705,.04);
            },x,z);
        }
        function chair(x,z,a) {
            add('圓背椅',c=>{
                c.cyl('black',0,.415,0,.19,.045,.19,16);
                for(const i of [-1,1]) for(const j of [-1,1])
                    c.box('black',i*.122,0,j*.12,.026,.415,.026);
                for(const i of [-1,1]) c.box('black',i*.12,.46,-.13,.024,.19,.024);
                c.arc('black',0,0,.158,.194,-2.85,-.29,.65,.17);
            },x,z,0,a);
        }
        function cupboard(x,z,w,d,a=0,h=1.9) {
            add('櫃'+[w,d,h],c=>{
                c.box('dark',0,0,0,w-.07,.09,d-.09);
                c.box('grey',0,.09,0,w-.02,h-.09,d-.04);
                c.box('white',0,.09,d/2-.014,w-.035,h-.125,.028);
                c.box('black',w*.3,.85,d/2+.012,.024,.21,.024);
                for(let i=0;i<3;i++) c.box('steel',0,h-.15-i*.045,d/2+.006,w*.5,.012,.012);
            },x,z,0,a);
        }
        function gift(x,z,y,i=0) {
            add('禮盒'+i,goods['禮盒'+i],x,z,y);
        }
        function bag(x,z,y,a,i) {
            add('豆袋'+i,goods['豆袋'+i],x,z,y,a);
        }
        function rack(x,z,w,d,levels,fill) {
            for(const i of [-1,1]) for(const j of [-1,1])
                box('steel',x+i*(w/2-.024),z+j*(d/2-.024),.036,.036,2);
            levels.forEach((y,i)=>{
                box('white',x,z,w,d,.04,y-.04);
                fill(y,i);
            });
        }
        function waste(x,z) {
            add('分類桶',c=>{
                c.box('steel',0,0,0,.45,.77,.51);
                c.box('matte',0,.77,0,.46,.04,.52);
                c.box('dark',0,.81,0,.31,.012,.2);
            },x,z);
        }
        // 一、二樓共用親子廁所，一樓套用圖中的 dx = -0.15。
        for(const x of base===0?[8.7]:base===5.5?[8.7,10.12,11.27,12.8]:[8.65]) {
            add('馬桶',c=>{
                c.box('white',0,0,.1,.43,.78,.17);
                c.cyl('white',0,0,.37,.135,.4,.21,20);
                c.cyl('white',0,.4,.37,.211,.014);
                c.cyl('grey',0,.414,.37,.133,.012);
                c.cyl('steel',0,.78,.1,.032,.013);
            },x,.4);
        }
        if(base<10) {
            box('white',7.4,.675,.6,.45,.11,.69);
            box('steel',7.4,.45,.45,.1,.17,.57);
            sink(7.4,.675,0,.8);
            box('white',7.21,1.325,.3,.65,.1,.81,.04);
            box('steel',7.09,1.325,.08,.58,.16,.65);
            for(const x of [8.32,9.09]) b.tube('steel',[[x-8,base+.75,-7.6],[x-8,base+.75,-6.79],[x-8,base+.57,-6.79]],.025,true);
        }
        // 滅火器掛在牆上（x, z, 朝向），底離地約 80 公分，不放地上、不擋門
        const safety=base===0?[[2.7,4.6,Q],[11.6,3.35,0],[15.6,14.16,-Q]]:
            base===5.5?[[2.7,4.6,Q],[10.42,5.6,0]]:
            [[2.7,4.6,Q],[15.15,5.6,0],[15.6,13.85,-Q]];
        for(const [x,z,a] of safety) add('滅火器',c=>{
            c.box('white',0,.72,.012,.26,.78,.024);                 // 背板
            c.box('steel',0,1.05,.04,.12,.05,.06);                  // 掛勾
            c.box('steel',0,.79,.07,.17,.02,.13);                   // 托架
            c.cyl('red',0,.81,.115,.075,.4,.075,16);
            c.cyl('red',0,1.21,.115,.075,.05,.028,16);
            c.box('black',0,1.26,.125,.045,.05,.13);
            c.tube('black',[[.03,1.27,.12],[.1,1.2,.12],[.1,.9,.12]],.012,true);
            c.box('white',0,.93,.188,.075,.13,.008);
            c.box('red',0,1.4,.028,.2,.07,.008);                    // 標示
        },x,z,0,a);
        furnish({b,add,box,cyl,counter,sink,wash,table,chair,cupboard,gift,bag,rack,waste});
        for(const [id,{draw,single,spots}] of batches) {
            if(single && spots.length===1) single(b,...spots[0]);
            else b.many(id,draw,spots);
        }
        const group=b.done();
        // 與外殼共用合併程序，大量重複的商品、座椅仍保留實例。
        const out = window.Shell105?.batch?.(T,group,12) ?? group;
        if (shelf.length) stockShelves(out, shelf, base);
        return out;
    }
    // 架上所有商品按材質合成幾大塊，每件記住自己佔哪一段，客人拿走時只收掉那一段；比一種一批省很多次繪製
    function stockShelves(group, list, base) {
        const shapes = {}, bins = new Map(), items = [], v = new T.Vector3(), up = new T.Vector3(0,1,0);
        for (const [id,x,z,h,a] of list) {
            if (!shapes[id]) { const c = k.builder(id); goods[id](c); shapes[id] = c.done().children; }
            const it = {name:id, x, y:z, h:base+h, parts:[]}; items.push(it);
            for (const o of shapes[id]) {
                if (!bins.has(o.material)) bins.set(o.material, {P:[], N:[], mesh:new T.Mesh(new T.BufferGeometry(), o.material)});
                const b = bins.get(o.material), p = o.geometry.attributes.position, n = o.geometry.attributes.normal;
                it.parts.push([b.mesh, b.P.length, p.count*3]);
                for (let i=0;i<p.count;i++) {
                    v.fromBufferAttribute(p,i).applyAxisAngle(up,a); b.P.push(v.x+x-8, v.y+base+h, v.z+z-8);
                    v.fromBufferAttribute(n,i).applyAxisAngle(up,a); b.N.push(v.x,v.y,v.z);
                }
            }
        }
        for (const [m,{P,N,mesh}] of bins) {
            const g = mesh.geometry;
            g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
            g.computeBoundingSphere(); mesh.userData.full = g.attributes.position.array.slice();
            mesh.name = '商品-'+m.name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
        }
        group.userData.goods = items;
    }

    const F1 = floor('一樓',0,({b,add,box,cyl,counter,sink,wash,table,chair,cupboard,gift,bag,rack,waste})=>{
        for(const i of range(2)) waste(9.865,1.225+i*.6);
        counter(9.865,2.425,.46,.54,.83);
        box('steel',10.103,2.425,.024,.49,.66,.11);
        box('screen',10.123,2.425,.016,.24,.062,.68);
        for(const i of range(4)) cupboard(10.93+i*.36,4.91,.36,.44,2*Q);
        table(11.915,.68,1.27,.48,.05);
        for(const x of [11.57,12.2]) chair(x,1.17,2*Q);
        counter(12.88,.87,.6,.86);
        box('white',12.88,.69,.52,.4,.33,.9);
        box('screen',12.84,.9,.36,.024,.22,.96);
        cyl('steel',12.88,1.11,.115,.32,.9);
        box('frost',12.16,2.83,.04,.46,2,.1);
        box('frost',11.72,2.09,.9,.035,2,.1);
        box('steel',11.72,2.09,.94,.04,.04,2.1);
        box('steel',12.16,2.6,.045,.98,.04,2.1);
        box('steel',12.16,3.094,.045,.03,.04,2.1);


        /* 後檯由左到右（擁有者 2027-01-01 同意的設計圖）：成品交接、封杯、義式機、磨豆填壓、沖杯（下方牛奶冷藏）、冰槽（下方製冰機）、
           調茶、泡茶機和熱水、清洗水槽、洗手、髒杯回收。拿鐵由沖杯一路往左，茶由泡茶機一路往左，都在最左邊交出去。櫃體、檯面、水槽細緻版共用同一份 */
        k.backbar=c=>{
            const units=[.7,.55,.95,.55,.6,.65,.75,.9,.8,.45,.45], HOLES={4:[.36,.3],5:[.48,.38],8:[.56,.4],9:[.28,.26]};
            let x0=4.3, front=x0, back=x0;
            units.forEach((w,i)=>{
                const x1=x0+w, m=x0+w/2, h=HOLES[i], cold=i===4||i===5;
                c.plan('dark',x0,5.65,x1,6.32,.09,h?.55:.75);
                const n=w>.72?2:1;
                for(let j=0;j<n;j++) {
                    const a=x0+w/n*j+.003, b=x0+w/n*(j+1)-.003;
                    c.plan(cold?'steel':'white',a,6.33,b,6.36,.09,.7);
                    if(cold) c.plan('dark',b-.07,6.36,b-.05,6.385,.45,.28);
                }
                if(i===10) { c.plan('black',m-.12,6.36,m+.12,6.366,.56,.1); }                       // 髒杯回收口
                if(h) {
                    const [hw,hd]=h, l=m-hw/2, r=m+hw/2, f=6.17, t=f-hd, deep=i===5?.12:.2, y=.9-deep;
                    c.plan('steel',front,5.62,l,6.37,.85,.05); c.plan('steel',l,5.62,r,t,.85,.05); c.plan('steel',l,f,r,6.37,.85,.05); front=r;
                    c.plan('steel',l,t,r,f,y-.01,.01);
                    for(const q of [[l-.008,t,l,f],[r,t,r+.008,f],[l,t-.008,r,t],[l,f,r,f+.008]]) c.plan('steel',...q,y,deep-.05);
                    if(i!==5) {
                        c.cyl('dark',m-8,y,(t+f)/2-8,.028,.003);
                        const z=t-.07-8, H=i===9?.2:.3, g=m-8;
                        c.cyl('steel',g,.9,z,.026,.02); c.tube('steel',[[g,.9,z],[g,.9+H-.04,z],[g,.9+H,z+.04],[g,.9+H,z+.16],[g,.9+H-.03,z+.19],[g,.9+H-.07,z+.19]],.011,true);
                        c.box('steel',g+.055,.9,z,.014,.05,.014); c.box('steel',g+.055,.95,z+.02,.014,.01,.055);
                    }
                }
                x0=x1;
            });
            c.plan('steel',front,5.62,11.65,6.37,.85,.05);
            c.plan('dark',4.3,5.63,11.65,6.29,0,.09); c.plan('steel',4.3,6.335,11.65,6.35,.795,.025); c.plan('steel',4.3,5.605,11.65,5.62,.9,.09);
        };
        k.backbar(b);
        {
            const x=6.025, z=5.995, g=.655;
            add('咖啡機',c=>{
                c.box('black',0,0,0,.72,.055,.49);
                c.box('steel',0,.055,-.16,.7,.35,.15);
                c.box('steel',0,.375,0,.74,.19,.48);
                c.box('screen',0,.41,.25,.58,.11,.024);
                for(const u of [-.18,.18]) {
                    c.cyl('black',u,.285,.12,.058,.09);
                    c.cyl('white',u,.055,.12,.046,.124,.061);
                    c.cyl('coffee',u,.179,.12,.05,.011);
                }
            },x,z,.9);
            add('磨豆機',c=>{
                c.box('black',0,0,0,.21,.32,.25);
                c.cyl('coffee',0,.32,0,.065,.19,.113);
                c.cyl('black',0,.51,0,.12,.025);
                c.box('steel',0,.2,.15,.1,.05,.05);
            },x+g,z,.9);
        }
        for(const x of [9.56,9.83]) {
            cyl('steel',x,6.0,.124,.36,.9);
            cyl('black',x,6.0,.13,.035,1.26);
            box('black',x,6.15,.044,.065,.04,1.04);
        }
        // 兩版共用。檯面整片成形，踢腳分兩段讓接地影沿著 L 形走。
        k.packing=c=>{
            c.plan('dark',13.71,5.62,15.58,6.12,0,.09);
            c.plan('dark',15.08,6.12,15.58,8.56,0,.09);
            c.plan('white',13.67,5.6,15.6,6.18,.09,.76);
            c.plan('white',15.02,6.18,15.6,8.6,.09,.76);
            c.slab('grey',[[13.65,5.6],[15.6,5.6],[15.6,8.62],[15,8.62],[15,6.2],[13.65,6.2]].map(([x,z])=>[x-8,z-8]),.85,.05);
            for(const x of [14.12,14.57]) c.plan('dark',x-.003,6.18,x+.003,6.188,.12,.7);
            c.plan('dark',13.67,6.18,15.02,6.188,.60,.006);
            for(const z of [6.6,7.1,7.6,8.1]) c.plan('dark',15.012,z-.003,15.02,z+.003,.12,.7);
            c.plan('dark',15.012,6.188,15.02,8.6,.60,.006);
            // 外帶袋轉向 +z，和 crew.js 一樣用品牌輪廓，不另載圖片。
            const mark = new T.ShapeGeometry(window.SIGN105.mark.s.map(rings=>{
                const pts=r=>r.map(([x,y])=>new T.Vector2(x*.095,y*.095));
                const shape=new T.Shape(pts(rings[0]));
                for(const r of rings.slice(1)) shape.holes.push(new T.Path(pts(r)));
                return shape;
            }));
            const paperBag=(x,y,z)=>{
                c.box('white',x,y,z,.25,.28,.12);
                c.box('grey',x,y+.279,z,.23,.004,.1);
                for(const v of [z-.045,z+.045]) c.tube('black',[[x-.06,y+.27,v],[x-.035,y+.355,v],[x+.035,y+.355,v],[x+.06,y+.27,v]],.007,true);
                c.geo('black',mark.clone().translate(x,y+.135,z+.0615));
            };
            for(const h of [1.4,1.85]) c.plan('white',13.8,5.6,15.45,5.9,h-.03,.03);
            for(const x of [14.125,14.625,15.125]) paperBag(x-8,1.4,5.75-8);
            for(const [i,x] of [14.125,14.625,15.125].entries()) goods['禮盒'+(i%2)](c,x-8,1.85,5.75-8);
            for(let i=0;i<4;i++) goods['禮盒0'](c,14.125-8,.9+i*.0137,5.89-8,.1);
            paperBag(14.625-8,.9,5.89-8);
            c.plan('black',15.16,7.4,15.5,7.84,.9,.11); c.plan('steel',15.2,7.43,15.27,7.81,1.01,.012); c.plan('black',15.19,7.42,15.26,7.82,1.075,.035);
            for(const y of [7.41,7.8]) c.plan('black',15.2,y,15.48,y+.03,1.01,.085);
        };
        k.packing(b);
        // 取餐和結帳是同一座櫃檯（左取餐、右結帳），直接接到蛋糕櫃
        counter(5.725,8.375,2.75,.79,.85,'white',.14);
        // 短線離地 1.2 公分，對齊 crew.js F1_QUEUE.
        for(const [x,z] of [[6.40,9.72],[6.4,10.57],[6.4,11.42]]) box('grey',x,z,.34,.018,.012,.012);
        box('dark',5.1,8.4,.8,.42,.016,.85,.05);
        // 員工出入口：櫃檯左端的白色矮門
        add('員工矮門',c=>{
            c.box('white',0,.06,-.755,.05,.86,.56);                 // 固定片
            c.box('steel',0,.92,-.755,.07,.03,.56);
            c.box('steel',0,0,-.45,.07,.98,.05);                    // 轉軸柱
            c.box('white',0,.12,.06,.04,.78,.94);                   // 門片
            c.box('steel',0,.90,.06,.06,.03,.94);
            c.box('steel',.045,.62,.4,.03,.05,.2); c.box('steel',-.045,.62,.4,.03,.05,.2);
            c.box('lightCyan',-.026,.8,.38,.008,.025,.1);           // 感應燈
        },4.35,7.45);
        for(const [x,z,a] of [[6.4,8.37,0]])
            add('收銀機',c=>{
                c.box('steel',0,0,0,.11,.16,.1);
                c.box('black',0,.16,0,.35,.23,.045);
            },x,z,a?.9:.85,a);
        // 收銀前後兩面螢幕：後面大的給店員，前面小的給客人（擁有者 2027-01-01）。畫面內容在 menu.js
        k.register=c=>{ c.plan('steel',6.37,8.28,6.43,8.335,.86,.19); c.plan('black',6.19,8.285,6.61,8.31,1,.28); };
        k.register(b);
        // 三台各三層，玻璃正面留出展示視線。每層左三排、右兩排各一款，十二款都看得到
        const CAKES = [[[2,9],[10,6],[0,1]],[[8,11],[5,7],[4,3]],[[11,2],[1,5],[7,4]]];      // [哪一台][由下到上][左,右]
        for(const x of [7.85,9.35,10.85]) {
            add('冷藏展示櫃',c=>{
                c.box('dark',0,0,0,1.4,.09,.62);
                c.box('white',0,.09,0,1.49,.22,.7);
                c.box('glass',0,.31,.34,1.48,.86,.02);
                c.box('steel',0,1.17,0,1.49,.03,.7);
                c.box('light',0,1.15,-.22,1.4,.02,.04);
                for(const u of [-.725,.725]) c.box('glass',u,.31,0,.02,.86,.64);
                for(const y of [.31,.59,.87]) c.box('white',0,y,0,1.42,.025,.63);
            },x,8.37);
            for(const j of range(3)) for(const i of range(5)) for(const z of [8.22,8.52]) {
                const v=CAKES[Math.round((x-7.85)/1.5)][j][i<3?0:1];
                add('蛋糕'+v,goods['蛋糕'+v],x+(i-2)*.27,z,.335+.28*j);
            }
        }
        // 同一種麵包放在一起：中島兩種、前矮台三種、兩座麵包牆一層一種
        const loaf=(kind,x,z,y,a=0)=>add('麵包-'+kind,goods['麵包-'+kind],x,z,y,a);
        const levels=[.29,.64,.99,1.34,1.69];
        rack(14.3,9.165,2.4,.57,levels,(y,j)=>{
            for(const i of range(9)) for(const z of [9.06,9.28]) loaf(['山形吐司','貝果','紅豆','蔥花','肉鬆'][j],13.33+i*.25,z,y);      // 延伸到玻璃門邊
        });
        // 麵包架僅留後側玻璃，夾取面與兩端保持開放.
        box('glass',14.3,8.885,2.4,.014,1.86);
        // 右邊架子從 10.35 開始，轉角空出 90 公分好拿東西（擁有者 2027-01-01）
        rack(15.265,11.8,.57,2.9,levels,(y,j)=>{
            for(const i of range(10)) {
                if(j===2) { loaf('法國長棍',15.265,10.53+i*.28,y,Q); continue; }      // 長的一格放一條
                for(const x of [15.16,15.37]) loaf(['鄉村圓麵包','扭結','','奶油捲','磅蛋糕'][j],x,10.53+i*.28,y,Q);
            }
        });
        box('glass',15.545,11.8,.014,2.9,1.86);
        rack(.735,11.725,.57,3.05,levels,(y,j)=>{
            for(const i of range(13)) bag(.86,10.39+i*.22,y,Q,i>6?1:0);
        });
        // 兩座矮檯靠架子那頭各縮短，留 90 公分走道（擁有者 2027-01-01）
        for(const x of [3.875,12.125]) counter(x,13.65,3.85,.6,.75,'white',.24);
        for(const z of [13.52,13.78]) {
            for(const i of range(9)) gift(2.3+i*.394,z,.75,i>4?1:0);
            for(const i of range(12)) loaf(i<4?'甜甜圈':i<8?'肉桂捲':'水果丹麥',10.48+i*.297,z,.75);
        }
        counter(12.075,11.405,2.25,1.05,.85,'white',.35);
        // 麵包中島不放玻璃，四面都開放，補貨機器人好放麵包（擁有者 2026-12-31）
        for(const i of range(7)) for(const j of range(4)) loaf(i<4?'可頌':'菠蘿',11.22+i*.285,11.08+j*.21,.85);
        counter(10.575,11.405,.55,.55,.75,'steel',.1);
        // 餐盤和夾子：一疊托盤，右邊架子插一排夾子
        for(const i of range(7)) add('麵包餐盤',c=>{ c.round('dark',0,0,0,.34,.012,.25,.03); c.round('grey',0,.012,0,.31,.004,.22,.025); },10.5,11.405,.75+i*.018,Q);
        add('夾子架',c=>{
            c.box('steel',0,0,0,.1,.02,.4); for(const z of [-.18,.18]) c.box('steel',0,.02,z,.016,.17,.016); c.box('steel',0,.19,0,.016,.016,.38);
            for(const i of range(5)) for(const s of [-1,1]) c.tube('mirror',[[s*.006,.02,-.13+i*.065],[s*.016,.24,-.13+i*.065]],.006,true);
        },10.77,11.405,.75);
    });

    // 兩種模型用同一套平面座標，直接併入各層的材質批次。
    k.serviceTrim=(c,key)=>{
        const second=key==='F2', base=second?5.5:10.2, x=second?12.065:9.38;
        c.plan('white',x-.015,5.6,x+.015,6.2,base,1.35);
        if(!second) return;
        for(let i=0;i<3;i++) {
            const z=7.77-i*.3;
            // 覆住細緻版原有兩道窄槽，避免變成三條並排。
            c.plan('dark',9.31,z-.0645,10.09,z-.0295,base+.15*(i+1),.004);
        }
        // 玻璃高於握把，扶手裝在內側，兩端彎回玻璃，踏鼻至管心 87 公分。
        const p=(z,h,x=10.055)=>[x-8,base+h,z-8];
        c.tube('steel',[p(7.747,1.0315,10.115),p(7.747,1.0315),p(6.87,1.47),p(5.73,1.47),p(5.73,1.47,10.115)],.019,true);
        for(const [z,h] of [[7.747,1.0315],[6.87,1.47],[5.73,1.47]]) c.ball('steel',...p(z,h),.019);
        c.tube('steel',[p(6.81,1.47),p(6.81,1.47,10.115)],.012);
    };
    const F2 = floor('二樓',5.5,({b,add,box,cyl,counter,sink,wash,table,chair,waste})=>{
        box('white',12.07,1.625,.28,.45,.52,.35,.1);
        box('steel',11.94,1.625,.08,.3,.31,.43);
        cyl('grey',12.1,1.625,.095,.015,.87);
        counter(11.3,4.885,2.8,.47,.8,'white');
        // 自助檯：電梯旁靠窗，放水、杯子、紙巾、叉子湯匙。乾淨的跟右邊回收檯分開
        counter(.625,6.7,.42,1.5,.9,'white',.08);
        add('自助檯用品',c=>{
            c.round('dark',0,0,-.48,.24,.014,.3,.03);                                                  // 接水盤和水龍頭
            c.tube('black',[[-.1,0,-.48],[-.1,.34,-.48],[.03,.34,-.48],[.03,.27,-.48]],.018,true);
            for(const z of [-.24,-.13]) { c.cyl('white',-.03,0,z,.036,.2,.044,14); c.cyl('grey',-.03,.2,z,.044,.006,.044,14); }
            c.round('white',0,0,.1,.2,.13,.24,.03); c.box('dark',0,.13,.1,.03,.002,.17); c.box('cream',0,.13,.1,.008,.05,.13);
            c.round('steel',0,0,.44,.22,.1,.34,.03);
            for(let i=0;i<8;i++) { const x=i%2?.045:-.045, z=.33+.032*i; c.box('mirror',x,.08,z,.008,.13,.012); c.box('mirror',x,.2,z,.009,.05,.026); }
        },.625,6.7,.9);
        for(const x of [10.4,11.3,12.2]) sink(x,4.88,2*Q,.8);
        for(const x of [10.85,11.75]) wash(x,4.88,2*Q,.8);
        box('mirror',11.3,5.128,2.7,.024,.94,1.06);
        for(const i of range(4)) {
            const x=11.075+i*.65;
            if(i===3) continue;                              // 這格是回收機器人的位置（crew.js）
            if(i===2) waste(x,5.915);
            else {
                counter(x,5.915,.635,.57);
                for(const j of range(6)) {
                    if(i) cyl('white',x-.105,5.915,.14,.026,.9+j*.026);
                    else box('grey',x,5.915,.45,.35,.022,.9+j*.022);
                }
            }
        }
        for(const z of [5.81,6.02]) {
            cyl('white',11.9,z,.06,.12,.9,.078);
            cyl('grey',11.9,z,.065,.012,1.02);
        }
        k.serviceTrim(b,'F2');
        // 兩排階梯座：每排前面各有放腳的地方，後排不會踩到前排的椅子。
        box('grey',7.2,6.25,5.8,1.24,.6);                            // 後排平台
        box('grey',6.775,5.93,4.95,.6,.395,.6);                      // 後排長椅
        box('grey',6.775,5.665,4.95,.07,.85,.6);
        box('grey',6.775,7.22,4.95,.5,.395);                         // 前排長椅
        box('white',6.775,6.92,4.95,.1,.95);                         // 前排靠背兼後排護欄
        box('light',6.775,6.976,4.75,.012,.02,.885);
        for(const [z,h] of [[5.97,.6],[7.2,0]]) for(const i of range(4)) add('階梯座',c=>{
            c.round('black',0,.395,0,.52,.06,.46,.08);
            c.round('black',0,.52,-.215,.5,.3,.07,.03);               // 靠墊
            c.box('white',.6,.395,0,.3,.18,.36);                      // 兩席中間的小几
        },4.85+1.2*i,z,h);
        for(const i of range(3)) {
            const z=7.62-i*.3;
            box('white',9.7,z,.79,.3,.15*(i+1));
            box('light',9.7,z+.154,.64,.01,.02,.15*(i+1)-.045);
        }
        box('light',9.7,6.874,.64,.01,.02,.555);
        box('glass',4.27,6.27,.03,1.28,1.6);
        box('glass',10.13,6.25,.03,1.24,1.05,.6);
        for(const i of range(3)) box('glass',10.13,7.62-i*.3,.03,.3,1,.15*(i+1));
        for(const x of [5.05,8,10.95]) {
            table(x,10.8,1,2.8,.3);
            for(const z of [9.9,11.7]) { chair(x-.72,z,Q); chair(x+.72,z,-Q); }
        }
        function cafe(x,z,r) {
            add('圓桌'+r,c=>{
                c.cyl('black',0,0,0,r*.69,.035);
                c.cyl('black',0,.035,0,.036,.67);
                c.cyl('white',0,.705,0,r,.045);
            },x,z);
        }
        for(const x of [1.45,14.55]) for(const z of [8.05,9.4,10.75,12.1]) {
            cafe(x,z,.32);
            chair(x-.62,z,Q); chair(x+.62,z,-Q);
        }
        for(const a of [.55,13.05]) {
            box('grey',a+1.2,13.61,2.4,.48,.4,0,.12);
            for(const j of range(4)) box('black',a+.35+j*.57,13.6,.41,.4,.06,.4,.06);
            for(const j of [0,1]) cafe(a+.62+j*1.14,14.53,.2);
        }
        for(const x of [5.65,10.35]) {
            cafe(x,13.75,.27);
            chair(x-.6,13.75,Q); chair(x+.6,13.75,-Q);
        }
        table(8,13.975,1,1.25,.3);
        for(const z of [13.68,14.25]) {
            chair(7.22,z,Q); chair(8.78,z,-Q);
        }
    });

    const F3 = floor('三樓',10.2,({b,add,box,cyl,counter,sink,wash,table,chair,cupboard,gift,bag,rack,waste})=>{
        // 浴廁、更衣、原料庫和走道。
        counter(8.915,2.13,.45,.45,.8,'white');
        sink(8.915,2.13,-Q,.8,.84);
        box('grey',7.58,.975,1,1.05,.045);
        cyl('steel',7.58,.55,.024,2.12,.045);
        box('steel',7.58,.69,.04,.31,.04,2.125);
        cyl('steel',7.58,.83,.125,.04,2.085);
        cyl('dark',7.58,1.3,.05,.012,.045);
        box('glass',8.115,.97,.012,1.1,1.95,.02);
        for(const i of range(5)) {
            cupboard(7.23+i*.46,4.9,.46,.44,2*Q);
        }
        rack(11.475,1.675,.35,2.45,[.2,.65,1.1,1.55],()=>{});
        rack(12.43,.65,1.46,.42,[.2,.58,.96,1.34,1.72],()=>{});
        rack(10.325,.65,1.38,.42,[.2,.58,.96,1.34,1.72],()=>{});       // 冷凍室；側邊的架子和冷氣在 kitchen.js
        counter(10.25,4.9,1.3,.44);
        for(const x of [9.95,10.55]) sink(x,4.9,2*Q);
        counter(6.1,5.875,1,.49); sink(6.1,5.875);
        // 6.7～9.3 是咖啡豆、麵包、禮盒三個櫃子，在 kitchen.js
        // 成品冷藏櫃：玻璃門，看得到蛋糕剩幾個（蛋糕由 kitchen.js 照數量畫）
        box('dark',11.77,5.925,2.12,.55,.10); box('white',11.77,5.66,2.12,.05,1.9,.1); box('steel',11.77,5.925,2.13,.6,.16,1.9);
        for(const x of [10.725,11.42,12.115,12.815]) box('steel',x,5.925,.03,.58,1.8,.1);
        for(const y of [.10,.50,.94,1.38]) box('white',11.77,5.93,2.08,.5,.04,y);
        box('light',11.77,6.19,2.04,.02,.02,1.87); box('glass',11.77,6.215,2.1,.012,1.78,.12);
        for(const x of [11.37,11.47,12.17]) box('black',x,6.235,.018,.024,.3,.95);
        k.serviceTrim(b,'F3');
        for(const x of [9.7,10.3]) waste(x,5.89);
        for(const [x,z] of [[13.295,5.975],[15.255,4.775]]) {
            box('dark',x,z,.55,.55,.035,0,.07);
            cyl('steel',x,z,.12,.015,.035);
        }
        box('steel',15.56,4.775,.06,.46,.46,0);
        // 辦公環境的休息室：茶水檯、四個座位、轉角沙發。
        counter(.75,8.65,.6,2.5);
        sink(.75,7.85,Q);
        cyl('steel',.75,8.65,.17,.42,.9);
        cyl('black',.75,8.65,.18,.04,1.32);
        box('steel',1.06,9.32,.024,.85,.71,.11);
        // 桌組一律朝局部 +Z 坐人，螢幕在 -Z 側。
        function desk(x,z,a,kind) {
            add('升降桌',c=>{
                c.round('white',0,.71,0,1.6,.035,.74,.07);
                for(const u of [-.6,.6]) {
                    c.box('steel',u,0,0,.07,.03,.62);
                    c.box('steel',u,.03,0,.09,.68,.06);
                }
                c.box('steel',0,.62,-.02,1.14,.05,.05);
                c.box('dark',0,.55,-.3,1,.08,.1);                     // 收線槽
                c.box('black',.58,.7,.35,.12,.012,.03);               // 升降鈕
                c.round('dark',0,.746,.17,.86,.006,.34,.04);          // 桌墊
            },x,z,0,a);
            add('曲面螢幕',c=>{
                // 弧面朝人：圓心在人那側
                c.arc('black',0,.62,.86,.89,-Q-.5,-Q+.5,.93,.37);
                c.arc('screen',0,.62,.848,.858,-Q-.485,-Q+.485,.945,.34);
                c.arc('lightCyan',0,.62,.84,.846,-Q-.42,-Q-.1,1.2,.012);
                c.arc('light',0,.62,.84,.846,-Q-.42,-Q-.2,1.14,.012);
                c.arc('light',0,.62,.84,.846,-Q+.08,-Q+.4,1.1,.12);
                c.box('steel',0,.746,-.3,.06,.36,.03);
                c.round('steel',0,.746,-.25,.3,.012,.2,.03);
            },x,z,0,a);
            add('鍵盤組',c=>{
                c.round('steel',-.06,.752,.17,.42,.012,.13,.02);
                c.box('white',-.06,.764,.17,.39,.005,.105);
                c.round('white',.28,.752,.17,.15,.01,.12,.02);        // 觸控板
                c.round('dark',.58,.746,.06,.1,.01,.1,.045);          // 充電座與手機
                c.box('black',.58,.758,.06,.075,.009,.15);
            },x,z,0,a);
            if(kind===1) add('筆電',c=>{
                c.box('steel',-.6,.746,-.05,.03,.12,.2);
                c.box('steel',-.6,.866,-.05,.3,.014,.21);
                c.box('steel',-.6,.88,-.17,.3,.2,.012);
                c.box('screen',-.6,.888,-.161,.28,.18,.006);
                c.box('light',-.6,.99,-.155,.16,.03,.004);
            },x,z,0,a);
            else add('小主機',c=>{
                c.round('steel',-.6,.746,-.12,.19,.09,.19,.04);
                c.box('light',-.54,.77,-.022,.012,.008,.004);
                c.box('steel',-.6,.746,.12,.02,.13,.02);              // 平板與立架
                c.box('black',-.6,.8,.135,.2,.15,.012);
                c.box('screen',-.6,.806,.142,.184,.137,.004);
            },x,z,0,a);
        }
        function taskChair(x,z,a) {
            add('人體工學椅',c=>{
                for(const i of range(5)) {
                    const t=i*Math.PI*.4+.3, X=.27*Math.sin(t), Z=.27*Math.cos(t);
                    c.tube('steel',[[0,.09,0],[X,.075,Z]],.02);
                    c.cyl('black',X,0,Z,.032,.06,.032,10);
                }
                c.cyl('steel',0,.08,0,.03,.33,.03,10);
                c.round('black',0,.41,.01,.48,.06,.46,.12);
                c.box('steel',0,.4,-.24,.06,.62,.03);
                c.arc('dark',0,.12,.33,.36,-Q-.68,-Q+.68,.55,.46);    // 網背
                c.arc('steel',0,.12,.362,.372,-Q-.5,-Q+.5,.62,.07);   // 腰靠
                c.round('dark',0,1.09,-.225,.26,.13,.05,.02);         // 頭枕
                for(const u of [-.28,.28]) {
                    c.box('steel',u,.44,-.02,.025,.2,.05);
                    c.round('black',u,.64,.02,.07,.025,.25,.03);
                }
            },x,z,0,a);
        }
        // 一張桌、一套電腦，坐著面向前方
        desk(3.3,9.05,2*Q,1); taskChair(3.3,8.35,0);
        // 矮櫃、列表機與落地燈
        box('white',5.08,8.9,.4,1.5,.72); box('steel',5.08,8.9,.42,1.52,.02,.72);
        for(const z of [8.53,9.27]) box('dark',4.876,z,.006,.02,.5,.12);
        box('white',5.08,8.55,.34,.42,.2,.74,.05); box('screen',4.905,8.55,.01,.14,.05,.84);
        for(const i of range(5)) box(['grey','white','dark','white','grey'][i],5.1,9.1+i*.05,.2,.04,.24-.02*(i%3),.74);
        add('落地燈',c=>{
            c.cyl('steel',0,0,0,.14,.02); c.tube('steel',[[0,.02,0],[0,1.62,0]],.012);
            c.cyl('lightWarm',0,1.5,0,.12,.24,.1,20);
        },2.72,11.2);
        box('dark',4.1,11.35,2.4,.9,.32,0,.15);
        box('dark',4.85,12.96,.9,2.28,.32,0,.15);
        box('grey',4.1,11.01,2.38,.2,.49,.32,.085);
        box('grey',5.19,12.61,.2,2.96,.49,.32,.085);
        for(const x of [3.35,4.05]) box('grey',x,11.46,.68,.65,.14,.32,.07);
        for(const z of [12.3,12.95,13.6]) box('grey',4.75,z,.65,.63,.14,.32,.07);
        for(const [x,z,a] of [[3.12,11.24,.12],[5.02,13.75,-1.45]]) add('抱枕',c=>c.round('white',0,.47,0,.4,.36,.12,.05),x,z,0,a);
        cyl('dark',3.5,12.75,.27,.035);
        cyl('steel',3.5,12.75,.036,.36,.035);
        cyl('grey',3.5,12.75,.45,.04,.395);
        // 挑豆、分裝、封口與烘豆。
        for(const z of [8.32,9.03]) {
            cyl('steel',5.9,z,.28,.8,0,.32);
        }
        counter(5.9,10.2,.7,1.4);
        box('dark',5.9,10.2,.49,1.15,.15,.9);
        cyl('steel',5.9,9.87,.12,.45,1.05,.24);
        counter(7.9,9.5,1.2,1.6,.9,'steel',.24);
        for(const [x,z] of [[7.9,9.09],[15.1,9.275]]) {
            box('grey',x,z,.43,.38,.09,.9);
            cyl('steel',x,z,.165,.036,.99);
            box('screen',x,z+.197,.21,.016,.048,.922);
        }
        box('black',7.9,9.85,.64,.12,.15,.9);
        counter(9.925,8.225,.65,.55); sink(9.925,8.225,-Q); wash(10.18,8.225,-Q,.9);
        for(const [z,d] of [[9.45,1.7],[11.35,1.9]])
            rack(9.925,z,.65,d,[.28,.7,1.12,1.54],()=>{});
        box('matte',7.85,12.15,1.3,1.5,.18,0,.16);
        box('black',7.85,11.83,1.08,.78,1.22,.18,.13);
        cyl('steel',7.85,11.83,.13,.48,1.4,.37);
        cyl('steel',7.85,12.45,.41,.57,.18);
        cyl('dark',7.85,12.45,.38,.01,.745);
        box('screen',8.09,12.235,.28,.035,.21,.98);
        cyl('steel',6.05,13.775,.38,1.85);
        add('集塵煙管',c=>{
            c.tube('steel',[[0,1.35,0],[0,2.7,0],[-1.5,2.7,0],[-1.5,2.7,1.945],[-1.5,1.8,1.945]],.11,true);
            c.cyl('steel',-1.7,1.85,1.945,.095,2.5);
        },7.55,11.83);
        // 烘焙線，機台操作面朝中央工作島。
        cupboard(15.1,8.4,.9,.9,-Q,2.05);
        counter(15.1,9.275,.9,.75);
        box('grey',15.1,10.15,.84,.82,.14,0,.1);
        box('white',15.4,10.15,.2,.56,1.22,.14);
        box('white',15.12,10.15,.75,.55,.24,1.23,.08);
        cyl('steel',14.99,10.15,.19,.59,.14,.32);
        cyl('dark',14.99,10.15,.29,.014,.73);
        cyl('steel',14.99,10.15,.04,.2,1.05);
        cupboard(15.1,11.025,.75,.9,-Q,1.72);
        box('screen',14.633,11.025,.025,.43,.92,.34);
        box('steel',15.04,12.45,1,1.7,1.95);
        for(const i of range(4)) {
            const h=.23+.41*i;
            box('black',14.52,12.45,.04,1.53,.365,h);
            box('screen',14.49,12.55,.024,1.17,.22,h+.045);
            box('steel',14.464,12.55,.03,1.18,.037,h+.29);
            box('light',14.49,11.82,.024,.08,.045,h+.13);
        }
        box('steel',14.98,12.45,1.15,1.88,.23,2.18);
        box('dark',14.98,12.45,1.04,1.77,.025,2.155);
        box('steel',15.12,12.45,.5,.74,1.94,2.41);
        counter(12.85,10.2,.9,2.4,.9,'steel',.28);
        box('cream',12.85,10.2,.65,1.65,.024,.9);
        counter(10.8,8.975,.7,2.05);
        counter(10.8,10.3,.7,.5); sink(10.8,10.3,Q,.9,.85); wash(10.55,10.3,Q,.9);
        counter(10.8,11.675,.7,2.15);
        for(const z of [10.94,11.61,12.28]) sink(10.85,z,Q,.9,1.24);
        // 三格水槽的靠牆側留瀝水條。
        for(const i of range(4)) box('steel',10.48+.036*i,11.675,.017,2.04,.02,.9);
        for(const z of [13.175,13.875]) {
            add('冷卻車',c=>{
                for(const x of [-.28,.28]) for(const u of [-.26,.26]) {
                    c.cyl('black',x,0,u,.042,.09);
                    c.box('steel',x,.09,u,.03,1.62,.03);
                }
                for(const i of range(10)) c.box('steel',0,.14+i*.165,0,.6,.027,.55);
            },10.8,z);
        }
        box('dark',12.9,13.975,1.9,.35,.09,0,.1);
        box('white',12.9,13.975,2,.45,.35,.09,.15);
    });
    if(window.Menu105) window.Menu105(T,k,F1,F2);
    return {F1,F2,F3};
};
