/* 107 店門口與會動的部分：入口門框、店招、自動門、兩座電梯、叫車鈕、頂樓樓梯間、獨立雨棚。
   用法：const f = Front105(T, 店內 kit, 園區 kit, shell, park); 每格呼叫 f.update(dt, crew.live, 目前看的樓層, 靜止)。
   座標：門用平面圖公尺（左後角 0,0），其他用店中心座標。 */
window.Front105 = function (T, k, out, shell, park) {
    const BASE = {1:0, 2:5.5, 3:10.2, R:14.9};
    const group = f => typeof f === 'string' ? shell[f] : shell['F'+f];
    const seq = (n, fn) => Array.from({length:n}, (_, i) => fn(i));
    // 門框和窗框的燈共用一種材質：營業時亮，打烊後只留一圈暗暗的保全光
    const frameLights = [], frameMat = k.mat.light.clone(); frameMat.name = 'frameLight'; frameMat.emissiveIntensity = 1.4;
    const useFrame = o => { if (o.isMesh && o.material === k.mat.light) { o.material = frameMat; frameLights.push(o); } };

    /* ---------- 店招：立體字與標誌 ---------- */
    function sign(kind, height, m='black', depth=.05) {
        const src = window.SIGN105[kind], shapes = src.s.map(rings => {
            const pts = r => r.map(([x,y]) => new T.Vector2(x*height, y*height));
            const s = new T.Shape(pts(rings[0]));
            rings.slice(1).forEach(r => s.holes.push(new T.Path(pts(r))));
            return s;
        });
        const mesh = new T.Mesh(new T.ExtrudeGeometry(shapes, {depth, bevelEnabled:false, curveSegments:1}), k.mat[m]);
        mesh.name = '店招'; mesh.userData.w = src.w*height;
        return mesh;
    }
    function entrance() {
        const b = k.builder('入口門框');
        // 兩側門柱包住一樓黑柱，門楣往外推，入口自然退縮、不淋雨。
        for (const x of [-2.36, 2.36]) {
            b.box('wall', x, 0, 7.09, .56, 5.15, 1.7);
            b.box('light', x - Math.sign(x)*.29, .08, 7.86, .02, 2.86, .03);
        }
        b.box('wall', 0, 2.95, 7.2, 4.16, 2.2, 1.48);
        b.box('light', 0, 2.925, 7.86, 4.1, .025, .03);
        b.box('light', 0, 2.925, 6.85, 2.6, .02, .1);
        const g = b.done();
        g.traverse(o => {
            o.castShadow = false;
            useFrame(o);
        });                                                          // 門框燈打烊時改為保全光
        shell.F1.add(g);
        const mark = sign('mark', 1.3);
        mark.position.set(0, 3.4, 7.94);
        shell.F1.add(mark);
        const top = sign('word', .86, 'black', .06);
        top.position.set(0, .02, 8.0);
        shell.R.add(top);
    }

    /* ---------- 自動門 ----------
       f 樓層，a–z 門洞，p 門的位置，v 直向牆，h 門高，n 片數，m 材質，去向：往兩側滑 */
    const doors = [
        {id:'main',  f:1, a:6.75, z:9.25,  p:14.45, h:2.68, n:2, m:'glass', reach:1.7},
        {id:'side',  f:1, a:11.95,z:12.95, p:8.8,   h:2.3,  n:1, m:'glass', reach:1.1},
        {id:'staff1',f:1, a:12.25,z:13.35, p:5.375, h:2.3,  n:1, m:'white', reach:1.2},
        {id:'waste', f:1, a:10.13,z:11,    p:3.225, h:2.3,  n:1, m:'white', reach:1.2},
        // 廁所拉門收進牆裡，dir 是往哪邊收
        {id:'wc1',   f:1, a:7.3,  z:8.3,   p:3.225, h:2.3,  n:1, m:'white', reach:.95, dir:1},
        {id:'wc2a',  f:2, a:7.3,  z:8.3,   p:3.225, h:2.3,  n:1, m:'white', reach:.95, dir:1},
        {id:'wc2b',  f:2, a:9.72, z:10.52, p:3.225, h:2.3,  n:1, m:'white', reach:.95},
        {id:'wc2c',  f:2, a:12.1, z:12.95, p:3.225, h:2.3,  n:1, m:'white', reach:.95, dir:1},
        {id:'wc3',   f:3, a:9.8,  z:10.7,  p:3.225, h:2.3,  n:1, m:'white', reach:.95},
        {id:'store3',f:3, a:11.75,z:12.7,  p:3.225, h:2.3,  n:1, m:'white', reach:.95},          // 三樓倉庫
        {id:'staff2',f:2, a:13.65,z:14.65, p:5.375, h:2.3,  n:1, m:'white', reach:1.2},
        {id:'staff3',f:3, a:13.65,z:14.65, p:5.375, h:2.3,  n:1, m:'white', reach:1.2},
        {id:'lounge',f:3, a:6.35, z:7.35,  p:5.45,  h:2.3,  n:1, m:'glass', reach:1.1, v:1},
        {id:'roast', f:3, a:6.4,  z:7.6,   p:7.8,   h:2.3,  n:2, m:'glass', reach:1.1},
        {id:'bake',  f:3, a:11.9, z:13.3,  p:7.8,   h:2.3,  n:2, m:'glass', reach:1.1},
        ...[1,2,3].map(f => ({id:'lift', f, a:.9, z:2, p:5.15, h:2.3, n:2, m:'glass', lift:'lift'})),
        ...[1,2,3].map(f => ({id:'cargo', f, a:13.95, z:15.05, p:3.2, h:2.3, n:2, m:'steel', lift:'staff'})),
        {id:'cargo', f:'B1', lv:0, a:13.95, z:15.05, p:3.2, h:2.3, n:2, m:'steel', lift:'staff'},
        {id:'roof',  f:'R', a:5.75, z:6.95, p:3.3, h:2.2, n:2, m:'glass', manual:1}
    ];
    const M = new T.Matrix4(), box = new T.BoxGeometry(1, 1, 1), batches = [], laterDoors = [];
    for (const f of [1, 2, 3, 'B1', 'R']) for (const m of ['glass', 'white', 'steel']) {
        const parts = [];
        for (const d of doors.filter(d => d.f === f)) for (let i = 0; i < d.n; i++) {
            const w = (d.z - d.a)/d.n, c = d.a + w*(i + .5), dir = d.n === 2 ? (i ? 1 : -1) : d.dir || -1;
            const add = (u, y, pw, ph, t) => parts.push({d, c:c + u, y, w:pw, h:ph, t, slide:dir*(w - .04)});
            if (d.m === m) add(0, .02, w - .012, d.h - .02, d.m === 'glass' ? .024 : .05);
            if (m === 'steel' && d.m !== 'steel') {
                add(0, .02, w - .012, .07, .04);                        // 下緣
                add(0, d.h - .06, w - .012, .06, .04);                  // 上緣
                if (d.m === 'glass') add(-dir*(w/2 - .02), .09, .025, d.h - .15, .04);   // 對開邊
            }
        }
        if (!parts.length) continue;
        const mesh = new T.InstancedMesh(box, k.mat[m], parts.length);
        mesh.name = '自動門'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
        laterDoors.push([f, mesh]);
        batches.push({mesh, parts, f});
    }
    function place() {
        for (const {mesh, parts} of batches) {
            parts.forEach((q, i) => {
                const u = q.c + q.slide*q.d.open - 8, p = q.d.p - 8;
                M.makeScale(q.d.v ? q.t : q.w, q.h, q.d.v ? q.w : q.t);
                M.setPosition(q.d.v ? p : u, q.y + q.h/2, q.d.v ? u : p);
                // 樓層外殼 group 自己有高度，這裡只放相對高度
                mesh.setMatrixAt(i, M);
            });
            mesh.instanceMatrix.needsUpdate = true;
        }
    }
    doors.forEach(d => { d.open = 0; });

    /* ---------- 窗簾：打烊從上面捲下來，開店前升起（擁有者 2026-12-25：正面和側邊，一樓二樓都要） ---------- */
    const blinds = [];
    for (const [f, list] of [
        [1, [[.45, 5.4, 14.33, .02, 4.9], [5.9, 6.7, 14.33, .02, 4.9], [6.74, 9.26, 14.27, .02, 2.72], [9.3, 10.1, 14.33, .02, 4.9], [10.6, 15.55, 14.33, .02, 4.9], [6.55, 9.35, 15.56, .7, 2.65, 1]]],
        [2, [[.45, 3.05, 13.08, .02, 4.2], [3.08, 4.62, 13.08, .02, 4.2], [4.65, 8, 13.08, .02, 4.2], [8.03, 11.35, 13.08, .02, 4.2], [11.38, 12.92, 13.08, .02, 4.2], [12.95, 15.55, 13.08, .02, 4.2], [5.95, 13, .44, .85, 3.85, 1], [5.95, 13, 15.56, .85, 3.85, 1]]],
        [3, [[.45, 5.4, 14.33, .02, 4.2], [5.9, 10.1, 14.33, .02, 4.2], [10.6, 15.55, 14.33, .02, 4.2], [5.95, 13.1, .44, .85, 3.85, 1], [5.95, 13.1, 15.56, 2.75, 3.85, 1]]]
    ]) for (const [m, bar] of [['white', 0], ['steel', 1]]) {
        const mesh = new T.InstancedMesh(box, k.mat[m], list.length);
        mesh.name = '窗簾'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.visible = false;
        blinds.push({mesh, list, bar}); laterDoors.push([f, mesh]);
    }
    let shut = -1;
    function blind(v) {
        if (v === shut) return; shut = v;
        for (const {mesh, list, bar} of blinds) {
            list.forEach(([a, z, p, lo, hi, side], i) => {
                const y = hi - (hi - lo)*Math.max(.002, v), w = z - a - .02, t = bar ? .035 : .012, h = bar ? .04 : hi - y;
                M.makeScale(side ? t : w, h, side ? w : t); M.setPosition((side ? p : (a + z)/2) - 8, y + h/2, (side ? (a + z)/2 : p) - 8);
                mesh.setMatrixAt(i, M);
            });
            mesh.instanceMatrix.needsUpdate = true; mesh.visible = v > 0;
        }
    }

    /* ---------- 客梯車廂與叫車鈕 ---------- */
    const car = new T.Group(); car.name = '客梯車廂';
    {
        const b = k.builder('客梯車廂');
        b.plan('steel', .55, 3.5, 2.35, 5.08, -.07, .08);
        b.plan('steel', .55, 3.5, 2.35, 5.08, 2.48, .08);
        b.plan('light', .8, 3.75, 2.1, 4.8, 2.455, .02);
        b.plan('glass', .55, 3.5, .58, 5.08, .01, 2.47);
        b.plan('steel', 2.32, 3.5, 2.35, 5.08, .01, 2.47);
        b.plan('glass', .58, 3.5, 2.32, 3.53, .01, 2.47);
        b.plan('steel', 2.27, 4.55, 2.31, 4.8, .95, .46);
        b.tube('steel', [[-7.4, .9, -4.4], [-5.72, .9, -4.4]], .018);
        car.add(b.done());
        const m = new T.InstancedMesh(box, k.mat.glass, 2);
        m.name = '車廂門'; m.frustumCulled = false; car.add(m); car.userData.doors = m;
    }
    shell.car = car;
    const lamps = [], later = [];
    {
        const tri = new T.Shape([new T.Vector2(-.05, -.035), new T.Vector2(.05, -.035), new T.Vector2(0, .05)]);
        const arrow = new T.ExtrudeGeometry(tri, {depth:.012, bevelEnabled:false});
        for (const f of [1, 2, 3]) {
            const b = k.builder('叫車鈕');
            b.box('steel', -5.72, .92, -2.385, .2, .44, .03);          // 客梯：門右邊
            b.box('black', -6.55, 2.4, -2.385, .62, .2, .03);          // 門上樓層燈
            b.box('steel', 7.32, .92, -4.635, .2, .44, .03);           // 員工梯
            group(f).add(b.done());
            const ways = f === 1 ? ['up'] : f === 2 ? ['up', 'down'] : ['down'];
            for (const [x, z, set] of [[-5.72, -2.37, 'lift'], [7.32, -4.62, 'staff']]) ways.forEach((way, i) => {
                const y = ways.length === 1 ? 1.14 : i ? 1.03 : 1.25;
                for (const on of [0, 1]) {
                    if (on && set !== 'lift') continue;
                    const a = new T.Mesh(arrow, k.mat[on ? 'lightCyan' : 'dark']);
                    a.position.set(x, y, z + on*.004); a.rotation.z = way === 'down' ? Math.PI : 0;
                    a.scale.setScalar(1.35); a.name = '叫車鈕'; a.visible = !on;
                    if (on) { later.push([f, a]); lamps.push({mesh:a, f, way, set}); }
                    else group(f).add(a);
                }
            });
            for (const way of ['up', 'down']) {
                const a = new T.Mesh(arrow, k.mat.lightCyan);
                a.position.set(-6.55, 2.5, -2.366); a.rotation.z = way === 'down' ? Math.PI : 0;
                a.scale.setScalar(1.3); a.visible = false; a.name = '叫車鈕'; later.push([f, a]);
                lamps.push({mesh:a, f, way, set:'move'});
            }
        }
    }

    /* ---------- 頂樓樓梯間：玻璃小屋，門朝停機坪 ---------- */
    function pavilion() {
        const b = k.builder('頂樓樓梯間'), x0 = 1.75, x1 = 7.15, z0 = 1.35, z1 = 3.35, H = 2.42;
        b.plan('wall', x0, z0, x1, z0 + .12, 0, H);                   // 後面實牆，擋風擋雨
        b.plan('wall', x0, z0 + .12, x0 + .12, z1, 0, H);
        b.plan('steel', x0 + .12, z1 - .1, 5.75, z1, 0, .1);           // 玻璃下框，擋水
        b.plan('glass', x0 + .12, z1 - .065, 5.75, z1 - .035, .1, H - .1);
        b.plan('steel', x1 - .1, z0 + .12, x1, z1, 0, .1);
        b.plan('glass', x1 - .065, z0 + .12, x1 - .035, z1 - .1, .1, H - .1);
        for (const x of [3.05, 4.4, 5.72, 6.97]) b.plan('wall', x, z1 - .09, x + .06, z1 - .01, 0, H);
        b.plan('wall', x1 - .1, z1 - .1, x1, z1, 0, H);
        b.plan('wall', 5.75, z1 - .1, 6.97, z1, 2.22, H - 2.22);
        b.round('wall', (x0 + x1)/2 - 8, H, (z0 + z1)/2 - 8 + .1, x1 - x0 + .5, .14, z1 - z0 + .7, .22);
        b.plan('light', x0 + .3, z1 + .1, x1 - .2, z1 + .14, H - .02, .02);
        b.plan('light', 2.4, 2.2, 6.6, 2.26, H - .02, .02);
        b.plan('green', 6.05, z1 - .115, 6.65, z1 - .101, 2.25, .13);
        b.plan('grey', 5.62, z0 + .14, x1 - .1, z1 - .1, .012, .018);  // 門內平台
        b.plan('grey', 5.6, z1, 7.1, 4.35, .012, .015);                // 門外防滑踏面
        shell.R.add(b.done());
    }

    /* ---------- 獨立雨棚：單邊細柱，跟大樓分開 ---------- */
    const shelters = new T.Group();
    // 黑色金屬雨棚在 canopy.js（Antigravity 做的）
    const shelter = (name, x0, x1, z0, z1, post, h=2.86) => shelters.add(window.Canopy105(T, out, {name, x0, x1, z0, z1, post, h}));

    pavilion();
    // 靜態零件跟樓層外殼併成同一批，會動的和不投影子的才另外放。
    for (const f of [1, 2, 3, 'R']) window.Shell105.batch(T, group(f));
    for (const [f, m] of [...laterDoors, ...later]) group(f).add(m);
    /* 外牆兩側與後窗的細燈框，外表面不超出齊平玻璃。 */
    for (const f of [1, 2, 3]) {
        const b = k.builder('外窗燈框'), H = f === 1 ? 5.15 : 4.35;
        const sides = f === 1 ? [[-1, 3.5, 4.85, .3, H], [1, 6.6, 9.3, .75, 2.6]] :
            [[-1, 6, 13.05, .9, 3.8], [1, 6, 13.05, f === 3 ? 2.8 : .9, 3.8]];
        for (const [side, a, z, lo, hi] of sides) {
            const x = side * 8.006, mid = (a + z) / 2 - 8;
            for (const edge of [a, z]) b.box('light', x, lo, edge - 8, .012, hi - lo, .025);
            for (const y of [lo - .013, hi + .013]) b.box('light', x, y, mid, .012, .025, z - a + .025);
        }
        const a = .8, z = 5.3, xmid = (a + z) / 2 - 8;
        b.box('light', xmid, H + .013, -8.006, z - a + .025, .025, .012);
        for (const x of [a, z]) b.box('light', x - 8, 0, -8.006, .025, H, .012);
        const sill = f === 1 ? 3.4 : 2.7, backMid = (7.45 + 13) / 2 - 8;
        for (const y of [sill - .013, sill + .813]) b.box('light', backMid, y, -8.006, 5.575, .025, .012);
        for (const x of [7.45, 13]) b.box('light', x - 8, sill, -8.006, .025, .8, .012);
        const trim = b.done(); trim.name = '外窗燈框'; trim.traverse(useFrame);
        group(f).add(trim);
    }
    /* 廁所燈牌和逃生燈：圖案全部畫在同一張圖，每層樓合成一片，狀態改變時只換那一塊的圖案位置 */
    const toiletSigns = [], artBoxes = {}, ART = 512;
    const artMap = (() => {
        const c = document.createElement('canvas'); c.width = c.height = ART; const x = c.getContext('2d');
        x.fillStyle = '#111316'; x.fillRect(0, 0, ART, ART);
        const cell = (name, u, v, w, h, draw) => { artBoxes[name] = [u/ART, 1 - (v + h)/ART, (u + w)/ART, 1 - v/ART]; x.save(); x.translate(u, v); x.beginPath(); x.rect(0, 0, w, h); x.clip(); draw(w, h); x.restore(); };
        for (const [name, v, color, word] of [['free', 0, '#32b56d', '可使用'], ['busy', 64, '#e23b43', '使用中']]) cell(name, 0, v, 256, 64, () => {
            x.fillStyle = color; x.beginPath(); x.arc(31, 32, 13, 0, 7); x.fill();
            x.fillStyle = '#fff'; x.font = 'bold 29px sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(word, 58, 32);
        });
        cell('wc', 256, 0, 128, 128, () => {
            x.fillStyle = '#fff';
            for (const [m, skirt] of [[38, 0], [90, 1]]) {
                x.beginPath(); x.arc(m, 28, 11, 0, 7); x.fill(); x.beginPath();
                if (skirt) { x.moveTo(m - 7, 44); x.lineTo(m + 7, 44); x.lineTo(m + 20, 84); x.lineTo(m - 20, 84); } else x.rect(m - 14, 44, 28, 40);
                x.fill(); x.fillRect(m - 9, 82, 7, 30); x.fillRect(m + 2, 82, 7, 30);
            }
            x.fillRect(63, 16, 2, 96);
        });
        // 綠底、白色跑動的人和門；left 是帶左箭頭的指路用
        const run = (o, X) => {
            x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
            const line = (w, ...q) => { x.lineWidth = w; x.beginPath(); q.forEach(([u, v], n) => x[n ? 'lineTo' : 'moveTo'](o + X(u), v)); x.stroke(); };
            line(7, [118, 112], [118, 18], [172, 18], [172, 112]); x.beginPath(); x.arc(o + X(92), 27, 11, 0, 7); x.fill();
            line(15, [82, 46], [70, 74]); line(9, [84, 46], [102, 60], [114, 52]); line(9, [80, 46], [58, 50], [48, 66]);
            line(10, [71, 76], [92, 88], [88, 110]); line(10, [69, 76], [56, 96], [34, 98]);
        };
        cell('exit', 0, 144, 192, 128, (w, h) => { x.fillStyle = '#0f8f4c'; x.fillRect(0, 0, w, h); run(0, u => u); });
        cell('left', 0, 288, 320, 128, (w, h) => {
            x.fillStyle = '#0f8f4c'; x.fillRect(0, 0, w, h); run(128, u => 192 - u);
            x.lineWidth = 13; x.beginPath(); x.moveTo(108, 64); x.lineTo(24, 64); x.moveTo(54, 34); x.lineTo(24, 64); x.lineTo(54, 94); x.stroke();
        });
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    })();
    const artMat = new T.MeshStandardMaterial({color:0, emissive:0xffffff, emissiveMap:artMap, roughness:1}); artMat.name = '燈牌';
    k.mat.green.emissive.set(0x22915a); k.mat.green.emissiveIntensity = 1.5;
    const wcDoors = doors.filter(v => v.id.startsWith('wc'));
    for (const f of [1, 2, 3, 'B1']) {
        const b = k.builder('燈牌底'), P = [], N = [], U = [], signs = [], geo = new T.BufferGeometry();
        const uvs = name => { const [a, c, d, e] = artBoxes[name]; return [a, c, d, c, d, e, a, c, d, e, a, e]; };
        // 一塊牌面：中心 x,y、牆面 z、寬高、face 1 朝前 -1 朝後
        const art = (name, x, y, z, w, h, face = 1) => {
            const l = x - face*w/2, r = x + face*w/2, d = y - h/2, t = y + h/2, at = U.length;
            P.push(l, d, z, r, d, z, r, t, z, l, d, z, r, t, z, l, t, z); for (let i = 0; i < 6; i++) N.push(0, 0, face); U.push(...uvs(name)); return at;
        };
        const list = wcDoors.filter(d => d.f === f);
        for (const d of list) {                                          // 走道牆面 y=3.35：門正上方一塊
            const x = (d.a + d.z)/2 - 8; b.box('black', x, d.h + .06, 3.365 - 8, .78, .22, .025);
            signs.push([d, art('free', x, d.h + .17, 3.3785 - 8, .72, .18)]);
        }
        if (list.length) {                                               // 廁所在牆後面，走道口朝店裡的牆（y=5.6）再放一塊
            const u = f === 3 ? .68 : 1, w = .46 + list.length*1.12*u, x0 = (f === 3 ? 4.23 : 4.45) - 8, z = 5.6 - 8;
            b.box('black', x0 + w/2, 2.54, z + .016, w, .42, .03); art('wc', x0 + .23, 2.75, z + .0335, .36, .36);
            list.forEach((d, n) => signs.push([d, art('free', x0 + .44 + (n + .5)*1.12*u, 2.75, z + .0335, 1.08*u, .27*u)]));
        }
        // 逃生燈 [x, 底高, y, 有沒有箭頭, 朝向]：逃生梯門上、走道口指路、一樓大門內側、後門外。打烊、晚上都亮
        const exits = f === 'B1' ? [[6.25, 2.5, 3.365, 0, 1]] : [[6.25, 2.5, 3.4, 0, 1], [f === 3 ? 4.76 : 4.95, 3.08, 5.615, 1, 1], ...(f === 1 ? [[8, 2.85, 14.36, 0, -1], [6.1, 2.51, -.045, 0, -1]] : [])];
        for (const [px, py, pz, arrow, face] of exits) {
            const h = arrow ? .38 : .3, w = h*(arrow ? 2.5 : 1.5), z = pz - 8;
            b.box('green', px - 8, py - .02, z, w + .04, h + .04, .025); art(arrow ? 'left' : 'exit', px - 8, py + h/2, z + face*.0145, w, h, face);
        }
        geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
        const face = new T.Mesh(geo, artMat), back = b.done(); face.name = '燈牌面'; back.name = '燈牌底'; back.traverse(o => { o.castShadow = false; });
        group(f).add(back, face);
        for (const [d, at] of signs) toiletSigns.push({d, used:false, set(used) { geo.attributes.uv.array.set(uvs(used ? 'busy' : 'free'), at); geo.attributes.uv.needsUpdate = true; }});
    }
    entrance();
    shelter('外帶雨棚', 8.45, 10.95, -2.5, 8.3, 10.8);
    shelter('後門雨棚', 5.35, 7.75, -17.3, -8.45, 7.6);
    window.Shell105.batch(T, shelters);
    park.add(shelters);

    /* ---------- 每格更新 ---------- */
    let first = true, wantRoof = 0, last = -1, lastOpen = -1;
    const near = (d, p) => {
        const u = d.v ? p.y : p.x, w = d.v ? p.x : p.y;
        return p.floor === d.f && u > d.a - .35 && u < d.z + .35 && Math.abs(w - d.p) < d.reach;
    };
    const height = lv => lv <= 1 ? 0 : lv <= 2 ? (lv - 1)*5.5 : 5.5 + (lv - 2)*4.7;
    function update(dt, live, room, still, close) {
        let moved = first;
        const curtain = close ? 1 : 0;
        for (const m of frameLights) m.material.emissiveIntensity = close ? .12 : 1.4;
        if (shut !== curtain) { blind(first || still ? curtain : shut < curtain ? Math.min(1, shut + dt/4.5) : Math.max(0, shut - dt/4.5)); moved = true; }
        const speed = still ? 1 : Math.min(1, dt/.55);
        for (const d of doors) {
            let want = 0;
            if (d.manual) want = wantRoof;
            else if (live && d.lift) {
                const e = live[d.lift];
                want = Math.abs(e.level - (d.lv ?? d.f)) < .02 ? e.open : 0;
                if (want !== d.open) { d.open = want; moved = true; }
                continue;
            } else if (live) for (let i = 0; i < live.count; i++) if (near(d, live.people[i])) { want = 1; break; }
            if (d.open !== want) {
                d.open = d.open < want ? Math.min(want, d.open + speed) : Math.max(want, d.open - speed*.7);
                moved = true;
            }
        }
        for (const s of toiletSigns) {
            const used = !!(live && live[s.d.id]);
            if (used !== s.used) {
                s.set(used); s.used = used;
            }
        }
        if (moved) place();
        const lv = live ? live.lift.level : 1, open = live ? live.lift.open : 0;
        const Y = height(lv);
        car.visible = room !== 'B1' && room !== 'park' && !(room > 0 && Math.abs(Y - BASE[room]) > 3.2);
        if (first || lv !== last || open !== lastOpen) {
            car.position.y = Y;
            const m = car.userData.doors;
            for (const i of [0, 1]) {
                M.makeScale(.86, 2.44, .024); M.setPosition(-7 + i*.87 + (i ? .7 : -.7)*open*.6 - .0, 1.24, -2.95 - i*.0);
                m.setMatrixAt(i, M);
            }
            m.instanceMatrix.needsUpdate = true;
        }
        for (const l of lamps) l.mesh.visible = !!live && (l.set === 'move' ?
            (l.way === 'up' ? lv > last : lv < last) && last >= 0 : l.set === 'lift' && !!live.lift[l.way][l.f]);
        last = lv; lastOpen = open; first = false;
        return moved;
    }
    return {update, car, roof(){ wantRoof = wantRoof ? 0 : 1; }, get roofOpen(){ return wantRoof; }};
};
