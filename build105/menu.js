/* 一樓櫃檯後的品項螢幕、麵包名牌、二樓自助檯的牌子。字都在 menu.webp（menu-art.cjs 產生），整層只多兩次繪圖。
   名牌只寫品名不寫價錢：陳列的麵包沒有在賣。 */
(() => {
    const NAMES = ['山形吐司','貝果','紅豆麵包','蔥花麵包','肉鬆麵包','鄉村麵包','扭結麵包','法國長棍','奶油捲','磅蛋糕','甜甜圈','肉桂捲','水果丹麥','可頌','菠蘿麵包','請自行取用'];
    if (typeof module !== 'undefined') { module.exports = { NAMES }; return; }
    const W = 2048, H = 512, here = document.currentScript.src;
    window.Menu105 = (T, k, F1, F2) => {
        const tex = new T.TextureLoader().load(new URL('menu.webp' + new URL(here).search, here).href);
        tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
        const card = new T.MeshStandardMaterial({ map: tex, emissive: 0, emissiveMap: tex, roughness: .6 }); card.name = '名牌';
        const menu = k.mat.menu = new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: tex, roughness: .35 }); menu.name = '品項螢幕';
        const sheet = () => {
            const P = [], N = [], U = [];
            return {
                // 平面圖座標 x,z 是中心，y 是中心高；a=0 朝店前、-90 度朝左
                add(x, y, z, w, h, a, [u, v, uw, vh]) {
                    const c = Math.cos(a), s = Math.sin(a), at = (r, t) => { P.push(x - 8 + r*c, y + t, z - 8 - r*s); N.push(s, 0, c); };
                    const l = u/W, q = (u + uw)/W, t = 1 - v/H, b = 1 - (v + vh)/H;
                    at(-w/2, -h/2); at(w/2, -h/2); at(w/2, h/2); at(-w/2, -h/2); at(w/2, h/2); at(-w/2, h/2);
                    U.push(l, b, q, b, q, t, l, b, q, t, l, t);
                },
                done(m, name, to) {
                    const g = new T.BufferGeometry();
                    for (const [key, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(key, new T.Float32BufferAttribute(list, n));
                    const e = new T.Mesh(g, m); e.name = name; e.receiveShadow = m === card; to.add(e); return e;
                }
            };
        };
        const cell = name => { const i = NAMES.indexOf(name); return [i % 8 * 256, 352 + (i >> 3) * 80, 256, 72]; }, Q = Math.PI/2;
        const screen = sheet(); screen.add(8, 2.72, 5.618, 6.8, 6.8*340/W, 0, [0, 0, W, 340]); screen.done(menu, '品項螢幕', F1);
        const tags = sheet(), w = .4, h = w*72/256, level = [.29, .64, .99, 1.34, 1.69];
        ['山形吐司','貝果','紅豆麵包','蔥花麵包','肉鬆麵包'].forEach((n, j) => tags.add(13.31, level[j] - .05, 9.456, w, h, 0, cell(n)));
        ['鄉村麵包','扭結麵包','法國長棍','奶油捲','磅蛋糕'].forEach((n, j) => tags.add(14.974, level[j] - .05, 11.8, w, h, -Q, cell(n)));
        // 桌上的立牌，兩面都有字
        for (const [n, x, z, y] of [['可頌',11.65,11.89,.85],['菠蘿麵包',12.65,11.89,.85],['甜甜圈',10.925,13.385,.75],['肉桂捲',12.114,13.385,.75],['水果丹麥',13.302,13.385,.75]])
            for (const a of [0, Math.PI]) tags.add(x, y + h/2, z + (a ? -.004 : .004), w, h, a, cell(n));
        tags.done(card, '麵包名牌', F1);
        /* 黑螢幕下方的透明管：咖啡 32 支、茶 28 支，每支直徑 7 公分、長 40 公分，密封展示（擁有者 2027-01-01 同意的設計圖）。
           豆子、茶葉、分類名稱和收銀畫面都畫在同一張圖，整面牆只多幾次繪圖 */
        const pic = document.createElement('canvas'); pic.width = 1024; pic.height = 512; const c = pic.getContext('2d');
        let seed = 7; const rnd = () => (seed = seed*16807 % 2147483647)/2147483647;
        const KINDS = [['淺焙','#8a5a30','#b07a45','#6f4522'],['中焙','#6b4022','#8a5632','#4d2b15'],['中深焙','#492a18','#65402a','#2f1a0e'],['深焙','#2a1a13','#43302a','#170d09'],
            ['綠茶','#5c7a35','#8fae58','#3f5824'],['花草茶','#c99a78','#d9718a','#e8cf8e'],['烏龍茶','#4c5532','#747c4c','#333a21'],['紅茶','#5a2a1c','#83442c','#371610']];
        KINDS.forEach(([name, base, hi, lo], i) => {
            const x0 = i*128; c.save(); c.beginPath(); c.rect(x0, 0, 128, 256); c.clip(); c.fillStyle = lo; c.fillRect(x0, 0, 128, 256);
            for (let n = 0; n < (i < 4 ? 420 : 900); n++) { c.save(); c.translate(x0 + rnd()*128, rnd()*256); c.rotate(rnd()*7); c.fillStyle = [base, base, hi, lo][n & 3];
                if (i < 4) { c.beginPath(); c.ellipse(0, 0, 8.5, 5.8, 0, 0, 7); c.fill(); c.strokeStyle = lo; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(0, 2.5, 7, 0); c.stroke(); }
                else if (i === 5 && n % 5 === 0) { c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); }
                else if (i === 6) { c.beginPath(); c.ellipse(0, 0, 5.5, 4.2, 0, 0, 7); c.fill(); }
                else c.fillRect(-8, -1.6, 16, 3.2);
                c.restore(); }
            c.restore();
            c.fillStyle = '#1a1b1e'; c.font = '600 30px "LINE Seed TW","Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x0 + 64, 284);
        });
        // 收銀：店員那面是點餐格，客人那面是明細。只畫圖形，不寫字也不寫價錢
        const pane = (x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
        c.fillStyle = '#101418'; c.fillRect(0, 312, 300, 200); for (let i = 0; i < 12; i++) pane(12 + i % 4*48, 326 + (i >> 2)*58, 42, 50, 6, ['#e9edf0','#c98a45','#4a2f20','#F5B8C9'][(i*5 + (i >> 2)) % 4]);
        pane(210, 326, 78, 112, 6, '#262c33'); for (let i = 0; i < 4; i++) pane(220, 338 + i*22, 58 - i % 2*16, 7, 3, '#aeb6bd'); pane(210, 448, 78, 44, 8, '#3CCFD3');
        c.fillStyle = '#101418'; c.fillRect(320, 312, 300, 200); for (let i = 0; i < 4; i++) { pane(342, 336 + i*28, 120 - i % 2*34, 10, 5, '#aeb6bd'); pane(548, 336 + i*28, 50, 10, 5, '#aeb6bd'); } pane(342, 462, 256, 30, 8, '#3CCFD3');
        const art1 = new T.CanvasTexture(pic); art1.colorSpace = T.SRGBColorSpace; art1.anisotropy = 8;
        const fill = k.mat.tubes = new T.MeshStandardMaterial({ map: art1, emissive: 0, emissiveMap: art1, roughness: .7 }); fill.name = '豆茶';
        const till = k.mat.till = new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: art1, emissiveIntensity: .9, roughness: .35 }); till.name = '收銀畫面';
        const PU = 1024, PV = 512, sheetOf = list => { const P = [], N = [], U = []; for (const [x, y, z, w, h, back, [u, v, uw, vh]] of list) { const d = back ? -1 : 1, q = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]; for (const [a, b] of q) { P.push(x - 8 + a*w/2*d, y + b*h/2, z - 8); N.push(0, 0, d); U.push((u + (a + 1)/2*uw)/PU, 1 - (v + (1 - b)/2*vh)/PV); } } return [P, N, U]; };
        const meshOf = ([P, N, U], m, name) => { const g = new T.BufferGeometry(); for (const [key, l, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(key, new T.Float32BufferAttribute(l, n)); const o = new T.Mesh(g, m); o.name = name; o.receiveShadow = true; F1.add(o); return o; };
        meshOf(sheetOf([[6.4, 1.14, 8.2835, .39, .25, true, [0, 312, 300, 200]], [6.4, 1.125, 8.3945, .31, .19, false, [320, 312, 300, 200]]]), till, '收銀畫面').receiveShadow = false;
        // 管子：從左邊 4.915 起每 10 公分一支，咖啡和茶之間空 30 公分
        const at = i => 4.95 + i*.1 + (i > 31 ? .2 : 0), Z = 5.668, LOW = 1.55, LONG = .4, SEG = 12, b = k.builder('豆茶管'), P0 = [], N0 = [], U0 = [], names = sheetOf(KINDS.map((_, i) => { const a = i < 4 ? i*8 : 32 + (i - 4)*7, z = i < 4 ? a + 7 : a + 6; return [(at(a) + at(z))/2, 2.062, 5.612, .34, .1115, false, [i*128, 262, 128, 42]]; }));
        for (let i = 0; i < 60; i++) {
            const kind = i < 32 ? i >> 3 : 4 + ((i - 32)/7 | 0), x = at(i), full = LONG - .055 - rnd()*.03, r = .0305, shift = rnd()*.4;
            for (let s = 0; s < SEG; s++) for (const [e, t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) { const a = (s + e)/SEG*Math.PI*2, px = Math.sin(a), pz = Math.cos(a); P0.push(x - 8 + px*r, LOW + .012 + t*full, Z - 8 + pz*r); N0.push(px, 0, pz); U0.push((kind*128 + 2 + (s + e)/SEG*124)/PU, 1 - (4 + (1 - t)*205 + shift*100*(1))/PV); }
            for (let s = 0; s < SEG; s++) for (const [q, e] of [[0,0],[1,0],[1,1]]) { const a = (s + e)/SEG*Math.PI*2; P0.push(x - 8 + q*Math.sin(a)*r, LOW + .012 + full, Z - 8 + q*Math.cos(a)*r); N0.push(0, 1, 0); U0.push((kind*128 + 64 + q*Math.sin(a)*18)/PU, 1 - (128 + q*Math.cos(a)*18)/PV); }
            b.cyl('glass', x - 8, LOW, Z - 8, .035, LONG, .035, SEG); for (const y of [LOW - .012, LOW + LONG - .014]) b.cyl('black', x - 8, y, Z - 8, .037, .026, .037, SEG);
            b.box('white', x - 8, LOW - .05, Z - 8 + .034, .052, .026, .003);
        }
        meshOf([P0, N0, U0], fill, '豆茶管內容');
        const word = k.mat.tubeNames = new T.MeshStandardMaterial({ map: art1, emissive: 0, emissiveMap: art1, transparent: true, depthWrite: false, roughness: .8 }); word.name = '豆茶分類'; meshOf(names, word, '豆茶分類');
        for (const y of [LOW - .008, LOW + LONG - .01]) b.box('black', 0, y, 5.622 - 8, 6.3, .018, .03);
        const wall = b.done(); wall.traverse(o => { if (o.isMesh) o.castShadow = false; }); F1.add(wall);
        const self = sheet(); self.add(.842, 5.5 + .74, 6.7, .5, .5*72/256, Q, cell('請自行取用')); self.done(card, '自助檯牌', F2);

        // 二樓階梯座後面的白牆：咖啡、麵包、蛋糕三個單色線條圖示，每條線是 [點…, 是否封口]
        const P = [], S = 1.5, thick = .035, WALL = [7.2, 8.75, 5.615];
        const stroke = (x, a, b) => {
            const dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx,dy), ux = dx/l*thick/2, uy = dy/l*thick/2;
            const c = (p, e, n) => [x-8 + p[0]*S + ux*e - uy*n, WALL[1] + p[1]*S + uy*e + ux*n, WALL[2]-8], q = [c(a,-1,1), c(a,-1,-1), c(b,1,-1), c(b,1,1)];
            for (const n of [0,1,2,0,2,3]) P.push(...q[n]);
        };
        const icons = [
            [[[-.26,.14],[.26,.14],[.2,-.24],[-.2,-.24],1], [[.25,.07],[.37,.05],[.35,-.1],[.225,-.12]], [[-.1,.22],[-.06,.28],[-.1,.34]], [[.08,.22],[.12,.28],[.08,.34]]],
            [[[-.36,-.2],[-.36,.02],[-.26,.16],[-.1,.22],[.1,.22],[.26,.16],[.36,.02],[.36,-.2],1], [[-.2,.1],[-.12,-.04]], [[-.04,.12],[.04,-.02]], [[.12,.1],[.2,-.04]]],
            [[[-.32,-.24],[.32,-.24],[.32,.1],[-.32,.1],1], [[-.32,-.07],[.32,-.07]], [[0,.1],[0,.2]], [[-.05,.2],[.05,.2],[.05,.3],[-.05,.3],1]]
        ];
        icons.forEach((paths, n) => { for (const p of paths) { const closed = p[p.length-1] === 1, pts = closed ? [...p.slice(0,-1), p[0]] : p; for (let i = 1; i < pts.length; i++) stroke(WALL[0] + (n-1)*1.7, pts[i-1], pts[i]); } });
        const art = new T.BufferGeometry(); art.setAttribute('position',new T.Float32BufferAttribute(P,3)); art.computeVertexNormals();
        const wallIcons = new T.Mesh(art,k.mat.dark); wallIcons.name = '二樓牆面線條圖示'; F2.add(wallIcons);
    };
})();
