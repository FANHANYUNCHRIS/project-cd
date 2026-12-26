/* 咖啡廳門口的空地、後面的車道、近處的樹和人。scene.js 呼叫。周圍的山、湖、山路、城市全部在 mountain.js。
   擁有者 2026-12-26：店是山腰上的隱密小店，外觀和全景是同一個地方；所以門口沒有大馬路，客人從樹林裡的石板小徑走進來，慕名而來才找得到。
   人：每個人有一串要做的事（todo），做完就決定下一步；走到店門口有機會進去排隊、結帳，外帶提袋子走，或坐下來吃完再走，有人會到湖邊散步。
   同樣形狀的零件全部一次畫完（InstancedMesh），人和車再多也只多畫幾次。
   店是線上咖啡廳，人物只是動畫；畫面上「沒有實體門市」那塊一定要留著。 */
window.cafeStreet = ({ T, scene, low, calm, small }) => {
    const PI = Math.PI, pick = a => a[Math.floor(Math.random() * a.length)], dice = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const free = [];   // 收拾時要一起丟掉的東西

    /* ── 路面、人行道、斑馬線 ── */
    const M = { road: new T.MeshStandardMaterial({ roughness: 1 }), walk: new T.MeshStandardMaterial({ roughness: 1 }), curb: new T.MeshStandardMaterial({ roughness: 0.9 }), land: new T.MeshStandardMaterial({ roughness: 1 }), grass: new T.MeshStandardMaterial({ roughness: 1 }), line: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }) };
    const sheet = {};   // 同一種材質的平面合成一塊：[x0, x1, z0, z1, 高度]
    const lay = (k, ...r) => (sheet[k] = sheet[k] || []).push(r);
    lay('road', -17, 17, -17.4, -11.5, 0.05);   // 後面的車道
    [[-12, 12, 4.9, 9.5], [-8.5, 8.5, -11.9, 5.2]].forEach(([x0, x1, z0, z1], i) => {   // 門口的石板空地、店的四周
        const c = new T.Mesh(new T.BoxGeometry(x1 - x0, 1.6, z1 - z0), M.curb); c.position.set((x0 + x1) / 2, -0.725 - i * 0.004, (z0 + z1) / 2); c.receiveShadow = true; scene.add(c);
    });
    { const c = new T.Mesh(new T.BoxGeometry(54, 1.2, 28.4), M.grass); c.position.set(0, -0.56, -4.8); c.receiveShadow = true; scene.add(c); }   // 整塊平台：底下包住，靠近看不會懸空
    // 兩座森林公園分列店面兩側，車位與行車線一起移到對岸。
    const lotZ = 36, parkingLine = (k,a,b,c,d,h) => lay(k,a,b,c+lotZ,d+lotZ,h);
    { const c = new T.Mesh(new T.BoxGeometry(9, 1.6, 11.8), M.curb); c.position.set(-30.7, -0.775, 32.5); c.receiveShadow = true; scene.add(c); }
    const BAYS = [-22.6, 20.6, -27.6, 25.6, -32.6]; for (let i = 0; i < 6; i++) parkingLine('line', -21.4 - i * 2.5, -21.31 - i * 2.5, -9, -3.9, 0.076);
    parkingLine('line', -19.95, -19.86, -9, -3.9, 0.076); parkingLine('line', -16.95, -16.86, -9, -3.9, 0.076); for (const z of [-3.62, -2.62]) for (let i = 0; i < 16; i++) parkingLine('line', -33.4 + i * 1.05, -32.75 + i * 1.05, z, z + 0.08, 0.076);   // 右邊第一格是無障礙車位；車格後面一條給人走的通道
    for (let i = 0; i < 4; i++) parkingLine('line', -16.8 + i * 0.24, -16.68 + i * 0.24, -3.5, -2.66, 0.076); parkingLine('line', -34.75, -34.45, -2.5, -0.85, 0.076); lay('road', -17, 17, -18.8, -17.4, 0.05);
    // 東側停車區。兩邊共用五部車，車格交錯分配。
    lay('road',16,31,26.8,33.4,0.062);
    for(let i=0;i<=5;i++) parkingLine('line',16.8+i*2.5,16.89+i*2.5,-9,-3.9,0.076);
    for(let i=0;i<5;i++) parkingLine('line',17.23+i*2.5,18.9+i*2.5,-8.5,-8.41,0.076);
    for(let i=0;i<12;i++) parkingLine('line',16.6+i*1.12,17.32+i*1.12,-3.6,-3.51,0.076);
    // 公車停靠區標線（台灣市區道路規範：寬 3m × 長 12m 專用白框，緊貼過橋對岸南側月台 x=3.6..15.6）
    lay('line', 3.6, 15.6, 33.85, 33.95, 0.078); lay('line', 3.6, 15.6, 36.75, 36.85, 0.078);
    lay('line', 3.6, 3.7, 33.85, 36.85, 0.078); lay('line', 15.5, 15.6, 33.85, 36.85, 0.078);

    lay('walk', -11.84, 11.84, 5.06, 9.34, 0.094); lay('walk', -8.34, 8.34, -11.74, 5.06, 0.094);
    for (const z of [-14.8, -12.25]) lay('line', 7.8, 14.2, z, z + 0.09, 0.062); for (const x of [7.8, 14.11]) lay('line', x, x + 0.09, -14.8, -12.16, 0.062);   // 卸貨車位
    for (const z of [-14.8, -12.25]) lay('line', -16, -9.7, z, z + 0.09, 0.062); for (const x of [-16, -9.79]) lay('line', x, x + 0.09, -14.8, -12.16, 0.062);   // 左後方：垃圾車的位置
    for (const x of [-1.36, 1.3, 3.76]) lay('line', x, x + 0.09, -11.4, -5.9, 0.112); lay('line', -1.36, 3.85, -5.99, -5.9, 0.112); for (let k = 0; k < 11; k++) lay('line', 3.98, 4.66, -11.3 + k * 0.56, -11.02 + k * 0.56, 0.112);   // 車庫裡兩個車位：每格寬 2.7、深 5.5 公尺（建築技術規則第 60 條）；車尾後面是走道，側門出來沿牆邊的斑馬線可以直接走到外面，車不會停到（擁有者 2026-12-26）
    for (let k = 0; k < 5; k++) lay('line', 4.9 + k * 0.52, 5.18 + k * 0.52, -13.0, -11.94, 0.062);   // 電梯到卸貨車位：給人走的斑馬線
    for (const z of [-13, -12.03]) lay('line', -3.25, -1.8, z, z + 0.09, 0.062); for (const x of [-3.25, -1.89]) lay('line', x, x + 0.09, -13, -11.94, 0.062); for (let k = 0; k < 3; k++) lay('line', -2.95 + k * 0.4, -2.85 + k * 0.4, -12.91, -12.03, 0.062);   // 逃生門前面禁止停車
    for (const [k, list] of Object.entries(sheet)) {
        const pos = [], nor = [], uv = [], idx = [];
        list.forEach(([x0, x1, z0, z1, y], i) => { for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, y, z); nor.push(0, 1, 0); uv.push(x / 0.75, z / 0.75); } idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        const m = new T.Mesh(g, M[k]); m.receiveShadow = true; scene.add(m);
    }
    /* 有弧度的路：一條中心線往兩邊展開，側面往下包住；high＝一個高度或 (x, z) => 高度 */
    const smooth = (pts, step = 0.4, shut = false) => { const l = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), shut, 'centripetal'); return l.getSpacedPoints(Math.max(4, Math.round(l.getLength() / step))).map(p => [p.x, p.z]); };
    // 依材質合併公園與橋頭步道。各段索引獨立，避免跨段連出三角形。
    const ribbons = new Map();
    function ribbon(C, w, high, mat, deep = 0.35) {
        const pos = [], nor = [], uv = [], idx = [], N = C.length, shut = Math.hypot(C[0][0] - C[N - 1][0], C[0][1] - C[N - 1][1]) < 0.01; let u = 0;
        C.forEach(([x, z], i) => { const a = C[i ? i - 1 : shut ? N - 2 : 0], b = C[i < N - 1 ? i + 1 : shut ? 1 : i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, y = typeof high === 'number' ? high : high(x, z); if (i) u += Math.hypot(x - C[i - 1][0], z - C[i - 1][1]);
            for (const [s, d, n] of [[-1, 0, 0], [1, 0, 0], [-1, 0, -1], [-1, deep, -1], [1, 0, 1], [1, deep, 1]]) { pos.push(x + nx * w * s, y - d, z + nz * w * s); nor.push(nx * n, n ? 0 : 1, nz * n); uv.push(u / 0.75, s * w / 0.75 + 0.5); }
            if (i < N - 1) { const k = i * 6, t = k + 6; idx.push(k, k + 1, t, k + 1, t + 1, t, k + 2, t + 2, k + 3, t + 2, t + 3, k + 3, k + 4, k + 5, t + 4, k + 5, t + 5, t + 4); } });
        if (!ribbons.has(mat)) ribbons.set(mat, { pos: [], nor: [], uv: [], idx: [] });
        const batch = ribbons.get(mat), base = batch.pos.length / 3;
        batch.pos.push(...pos); batch.nor.push(...nor); batch.uv.push(...uv);
        for (const i of idx) batch.idx.push(i + base);
    }
    // 角是圓的一片地：pts＝[x, z, 圓角半徑]，回傳外框
    function plate(pts, y, mat) {
        const o = pts.flatMap(([x, z, r = 0], i) => { if (!r) return [[x, z]]; const [a, b] = [pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]].map(p => { const d = Math.hypot(p[0] - x, p[1] - z); return [x + (p[0] - x) / d * r, z + (p[1] - z) / d * r]; }); return Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * x + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * z + t * t * b[1]]; }); });
        const g = new T.ShapeGeometry(new T.Shape(o.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-PI / 2).translate(0, y, 0), m = new T.Mesh(g, mat); m.receiveShadow = true; scene.add(m); free.push(g, mat); return o;
    }
    const decal = (list, y, color) => { const g = new T.ShapeGeometry(list.map(l => new T.Shape(l.map(([x, z]) => new T.Vector2(x, -z))))).rotateX(-PI / 2).translate(0, y, 0), m = new T.Mesh(g, color ? new T.MeshStandardMaterial({ color, roughness: 1 }) : M.line); m.receiveShadow = true; scene.add(m); free.push(g, m.material); };

    /* ── 一次畫很多個：把模型的每種材質做成一批 ── */
    function many(model, count, { paint, shadow = true } = {}) {
        const batch = []; model.updateMatrixWorld(true);
        model.traverse(o => {
            if (!o.isMesh) return; const m = new T.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material, count);
            m.castShadow = shadow; m.userData.shadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.userData.paint = o.material.name === paint; if (m.userData.paint) for (let i = 0; i < count; i++) m.setColorAt(i, new T.Color('#ffffff'));
            batch.push(m); scene.add(m); free.push(m);
        });
        return { batch, set(i, mx) { batch.forEach(m => { m.setMatrixAt(i, mx); m.instanceMatrix.needsUpdate = true; }); }, color(i, c) { batch.forEach(m => { if (m.userData.paint) { m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } }); }, count(n) { batch.forEach(m => { m.count = n; }); } };
    }
    const obj = new T.Object3D();
    function forest(model, spots, shadow = true) {   // spots：[x, z, 轉, 大小, 葉子顏色, 地面多高]
        const wood = many(model, spots.length, { paint: 'leaf', shadow }), list = spots.map(([x, z, ry, s, c, y = 0.05], i) => (c && wood.color(i, new T.Color(c)), { x, y, z, now: 1, set(v) { this.now = v; obj.position.set(x, y, z); obj.rotation.set(0, ry, 0); obj.scale.setScalar(s * Math.max(v, 0.0001)); obj.updateMatrix(); wood.set(i, obj.matrix); } }));
        list.forEach(t => t.set(1)); return list;
    }

    /* ── 森林：兩種樹（尖的、圓的）加矮樹叢，全部用簡單形狀 ── */
    const trunk = new T.MeshStandardMaterial({ color: '#7b6350', roughness: 1 }), pale = new T.MeshStandardMaterial({ color: '#eceae4', roughness: 0.9 }), leaf = new T.MeshStandardMaterial({ roughness: 0.95 }); leaf.name = 'leaf';
    function woods() {
        // 同材質的樹冠或樹幹合成一個原型，所有樹仍共用實例。
        const kind = list => {
            const group = new T.Group(), parts = new Map();
            for (const [geo, mat, x, y, z] of list) {
                if (!parts.has(mat)) parts.set(mat, { position: [], normal: [], uv: [], index: [] });
                const part = parts.get(mat), base = part.position.length / 3;
                geo.translate(x, y, z);
                for (const key of ['position','normal','uv']) part[key].push(...geo.attributes[key].array);
                for (const i of geo.index.array) part.index.push(i + base);
                geo.dispose();
            }
            for (const [mat, part] of parts) {
                const geo = new T.BufferGeometry();
                for (const key of ['position','normal','uv']) geo.setAttribute(key, new T.Float32BufferAttribute(part[key], key === 'uv' ? 2 : 3));
                geo.setIndex(part.index);
                if (mat === leaf) {
                    const colors = [], p = geo.attributes.position, n = geo.attributes.normal;
                    for (let i=0;i<p.count;i++) {
                        const t = Math.max(0,Math.min(1,0.44+0.49*n.getY(i)+0.14*n.getX(i)+0.05*p.getY(i)));
                        colors.push(0.36+1.23*t*t,0.52+0.76*t,1.12-0.33*t);
                    }
                    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
                }
                group.add(new T.Mesh(geo, mat));
            }
            return group;
        };
        const pine = kind([[new T.CylinderGeometry(0.1, 0.15, 0.9, 7), trunk, 0, 0.4, 0], [new T.ConeGeometry(1.15, 1.9, 10), leaf, 0, 1.7, 0], [new T.ConeGeometry(0.92, 1.7, 10), leaf, 0, 2.7, 0], [new T.ConeGeometry(0.62, 1.5, 10), leaf, 0, 3.7, 0]]);
        const round = kind([[new T.CylinderGeometry(0.09, 0.14, 1.6, 7), trunk, 0, 0.75, 0], [new T.SphereGeometry(1.1, 10, 8), leaf, 0, 2.3, 0], [new T.SphereGeometry(0.75, 9, 7), leaf, 0.5, 3.0, 0.25]]);
        const bush = kind([[new T.SphereGeometry(0.5, 8, 6), leaf, 0, 0.22, 0], [new T.SphereGeometry(0.34, 8, 5), leaf, 0.42, 0.14, 0.1]]);
        const birch = kind([...[[-0.16, -0.05, 0.07], [0.14, 0.1, -0.06], [0.02, -0.14, 0.02]].map(([x, z, t]) => [new T.CylinderGeometry(0.035, 0.06, 3, 7).rotateZ(t), pale, x, 1.5, z]), [new T.SphereGeometry(0.72, 9, 7).scale(1, 1.15, 1), leaf, -0.25, 3.1, 0], [new T.SphereGeometry(0.62, 9, 7), leaf, 0.4, 3.45, 0.2], [new T.SphereGeometry(0.55, 9, 7), leaf, 0.05, 4.1, -0.15]]);
        const GREEN = ['#2ea866', '#56c462', '#1f8f6e', '#40b55c', '#7cd45e', '#289968'], far = 26, spots = { pine: [[], []], round: [[], []], bush: [[], []], birch: [[], []] };
        const open = (x, z, r) => alps.VISIT.C.some((p, i, l) => (i < alps.VISIT.a + 2 || i > alps.VISIT.b - 2) && Math.hypot(p.x - x, p.z - z) < 6.5 + r) || alps.VISIT.gates.some(g => Math.hypot(g.x - g.dx * 5 - x, g.z - g.dz * 5 - z) < 8 + r) || alps.lot(x, z, 1.4 + r) || x > -27 - r && x < -10 + r && z > -10.5 && z < 9 || x > 11 && x < 27.4 && z > -11 && z < 10 || z > 3.9 - r && Math.abs(x) < 27 || Math.abs(x) < 8.8 + r && z > -12.3 && z < 10 || Math.abs(x) < 18 && z < -11 + r && z > -18 - r || Math.abs(x) > 15 && Math.abs(x) < 39 && z < -8 && z > rearZ(Math.sign(x), Math.abs(x)) + 1 || Math.abs(x) < 14.9 + r && z > -13.5 && z < -4.6 || Math.abs(x) < 9.9 + r && z > -29 && z < 0 || alps.yard(x, z) < 1.02 || alps.near(x, z)[0] < 5.5 + r || alps.rill(x, z)[0] < 5 || alps.TRAIL.some(([a, b], i, l) => { if (!i) return false; const [c, d] = l[i - 1], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) < 1.9 + r; });   // 店、正後方（不要擋到車和電梯）、門口、車道、湖邊、溪、小徑不種樹
        for (let i = -26; i <= 26; i++) for (let j = -25; j < 27; j++) {
            const n = i * 53 + j * 131, x = i * 2.7 + dice(n) * 1.9 - 0.95, z = 3 - j * 2.7 + dice(n + 1) * 1.9 - 0.95, r = dice(n + 2), d = Math.hypot(x, z), away = d > far ? 1 : 0; if (d > 68 || dice(n + 3) > (away ? 0.62 : 0.86)) continue;
            const k = r < 0.45 ? 'pine' : r < 0.85 ? 'round' : 'bush'; if (open(x, z, k === 'bush' ? 0.4 : 1)) continue;
            spots[k][away].push([x, z, r * 40, ((k === 'pine' ? 0.85 : 0.8) + dice(n + 4) * 0.45) * (1 + 0.45 * Math.max(0, Math.min(1, (d - 24) / 36))), GREEN[Math.floor(dice(n + 5) * GREEN.length)], Math.abs(x) < 27 && z > -19 && z < 9.4 ? 0.05 : alps.land(x, z) - 0.45]);
        }
        // 店前面兩側的矮樹叢：讓房子像長在山裡，不擋到店和門口
        [[-17.2, 10.3], [-18.3, 10.1], [-19.4, 10.2], [14, 9.1], [15.4, 9.0], [16.5, 9.1], [21, 9.2], [22.2, 9], [-31, 11.4], [-33, 11.3]].forEach(([x, z], i) => spots.bush[0].push([x, z, i * 1.9, 0.9 + 0.5 * dice(i + 70), GREEN[i % 6], Math.abs(x) < 27 && z < 9.4 ? 0.04 : alps.land(x, z) - 0.2]));
        // 土坡上兩排常綠樹、坡腳一排矮樹，把後面的車道遮起來；公園的樹：外圍高、裡面矮
        for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const n = i * 7 + (s > 0 ? 400 : 200), x = 17.2 + i * 0.96 + 0.3 * dice(n), [a, y, z] = bank(s, x, i % 2 ? 0.36 : 0.66); spots[i % 5 === 3 ? 'round' : 'pine'][0].push([a, z, n, 0.92 + 0.3 * dice(n + 1), GREEN[Math.floor(dice(n + 2) * 6)], y - 0.12]); const b = bank(s, x, 0.1); spots.bush[0].push([b[0], b[2], n, 1.1 + 0.5 * dice(n + 3), GREEN[Math.floor(dice(n + 4) * 6)], b[1]]); }
        // 左園林蔭環道、右園池畔、對岸草坪。沿用原樹種與實例批次。
        [[-25,-7],[-22,-8],[-19,-7],[-14,-7.4],[-11.6,-5.4],[-25.8,-3.8],[-26,0.7],[-20,-1],[-18.4,0],[-22.1,-1.4],[-16,5.1],
         [15,-8],[26,-7.6],[26.7,6.4],[10.5,2.1],[11,-4.5],
         [-12,28.3],[-14,28.1],[-11,39],[11,28],[13.8,28],[17,39],[21,39],[27,39],[-38,27],[-40,27]].forEach(([x,z],i)=>{
            const k=i%4===0?'pine':i%3?'birch':'round';
            spots[k][0].push([x,z,i*2.4,1.06+0.46*dice(i+26),GREEN[i%6],0.035]);
        });
        [[-19,11],[-17.6,15.3],[-6,10.15],[-23,13.8],[16.2,10.6],[21,13.2],[6.1,9.7],[23.8,15]].forEach(([x,z],i)=>{
            spots[i%3?'round':'birch'][0].push([x,z,2*i,1.05+0.4*dice(i),i===1||i===6?'#ffbac2':GREEN[(i+2)%6],0.03]);
        });
        // 低矮的水岸植栽與樹蔭，避開橋面及廣場。
        for(let i=0;i<36;i++){
            const x=(i%2?1:-1)*(4.1+dice(171+i)*15.8);
            if(x>7 && x<13) continue;
            const z=16.6+0.78*Math.sin(x*0.8)+dice(i)*0.4;
            spots.bush[0].push([x,z,i,0.68+0.68*dice(i+11),GREEN[i%6],0.015]);
        }
        for(const sign of [-1,1]) {
            for(let i=0;i<10;i++){
                const x=sign*(10.3+i*1.75), z=-8.65+0.58*dice(i);
                spots.pine[0].push([x,z,i,1.18+0.45*dice(40+i),GREEN[i%6],0.03]);
            }
            for(let i=0;i<7;i++){
                const x=sign*(5.5+i*1.37);
                spots.bush[0].push([x,26.95+dice(i)*0.28,i,0.7+dice(i)*0.5,GREEN[i%6],0.02]);
            }
        }
        [[18, -8, 1.05], [20.6, -8.7, 1.2], [23, -8.1, 1], [28.4, -3.2, 1.1], [28.6, 5.4, 1.05], [12.4, -2.4, 0.86]].forEach(([x, z, k], i) => spots.birch[0].push([x, z, i * 1.3, k, ['#68cc6a', '#82d96e', '#4ec068'][i % 3], 0.03])); [[12.6, -7.6, 0.95], [28.6, -8, 1.1], [30.2, 1.6, 1.15]].forEach(([x, z, k], i) => spots.round[0].push([x, z, i * 2, k, GREEN[i], 0.02])); [[30.6, -5, 1.05], [31, 6.6, 0.95]].forEach(([x, z, k], i) => spots.pine[0].push([x, z, i, k, GREEN[i + 2], 0]));
        [[17.3, -7.4], [19.3, -7.1], [21.9, -7.2], [23.9, -7.3], [27.4, -3.6], [27.5, -7], [13.1, -3.6], [12.7, -5.6], [27.6, 4.6], [23.2, 5.6], [24.4, 4.9], [13, 3.9], [12.4, 0.2], [17, 8.6], [-16.4, -7.6], [-16.4, -5.6]].forEach(([x, z], i) => spots.bush[0].push([x, z, i * 1.7, x < 0 ? 0.62 : 0.8 + 0.45 * dice(i + 31), GREEN[i % 6], 0.06]));
        const crownMat = leaf.clone(); crownMat.vertexColors = true; crownMat.name='leaf';
        alps.season(crownMat,'near');
        for(const g of [pine,round,birch,bush]) for(const mesh of g.children) if(mesh.material===leaf) mesh.material=crownMat;
        const all = Object.entries(spots).flatMap(([k, two]) => two.flatMap((list, i) => list.length ? forest({ pine, round, bush, birch }[k], list, !i).map(o => Object.assign(o, k === 'bush' ? { wild: false, h: 1, r: 0.7 } : { wild: true })) : [])); return all;
    }

    const HILL = new T.MeshStandardMaterial({ roughness: 1 }), ridge = { value: new T.Vector2(0, 1) };   // HILL.color＝現在的天光，整座山跟著亮暗；ridge 歸零＝正在看全景

    /* 各時段的人潮和車流（擁有者 2026-12-26：依照現實判斷）。0～23 點，最忙的時候＝100。
       尖峰照台北市政府交通調查：平日 7～9、17～19 點，假日 10～12、16～18 點；雨天行人少約 15%（國外實測）、車少約 9%。
       逐小時的完整數字沒有公開資料，尖峰以外是照這些尖峰和一般作息推估的 */
    const BUSY = {
        car: [[10, 6, 4, 4, 7, 20, 50, 90, 100, 76, 60, 58, 62, 60, 58, 62, 76, 97, 100, 76, 56, 44, 32, 19], [15, 10, 6, 5, 5, 9, 18, 32, 52, 72, 92, 96, 84, 78, 80, 86, 97, 100, 86, 70, 58, 48, 36, 24]],
        walk: [[3, 2, 1, 1, 2, 9, 34, 82, 90, 48, 38, 48, 86, 66, 40, 44, 60, 86, 94, 72, 56, 38, 20, 9], [5, 3, 2, 1, 1, 5, 14, 24, 40, 58, 76, 86, 88, 84, 88, 94, 98, 95, 82, 68, 52, 36, 22, 11]],
        shop: [[0, 0, 0, 0, 0, 0, 0, 0, 30, 45, 48, 50, 76, 82, 72, 84, 74, 56, 58, 64, 50, 26, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 30, 46, 68, 78, 80, 90, 100, 100, 92, 74, 64, 66, 54, 28, 0, 0]]
    };
    let gloom = 0;
    function busy(kind) { const n = new Date(window.cafeSky().now + 288e5), h = (n.getUTCHours() + n.getUTCMinutes() / 60 + 23.5) % 24, i = Math.floor(h), l = BUSY[kind][n.getUTCDay() % 6 ? 0 : 1], v = l[i] + (l[(i + 1) % 24] - l[i]) * (h - i); return v / 100 * (1 - Math.min(1, wet) * (kind === 'car' ? 0.09 : 0.15)); }
    /* 山跟天光：全景和外觀共用；全景時雨要下得範圍大一點 */
    let wideNow = null; const turf = new T.Color();
    function world(t) {
        if (!alps.ready) return; if (!alps.on) alps.show(true); const wide = ridge.value.lengthSq() < 0.5; if (wide !== wideNow) { wideNow = wide; rain.scale.setScalar(wide ? 14 : 1); look.hole.value = wide ? 0 : 1; }
        M.grass.color.copy(turf.set('#6ed468').multiply(HILL.color).multiplyScalar(1 + 2.4 * gloom)); if (!daylight && (supply(clock).x < 300 || refuse(clock).x < 300)) alps.taken();   // 天黑前就進店的貨車還沒走：比賽等它離開
        alps.run(t, !daylight, HILL.color, gloom, busy('car'));
    }
    // 車燈：地上一片往前照的光、車頭兩點白、車尾兩點紅（nose＝車頭離中心多遠）
    const dots = {}, dot = c => dots[c] = dots[c] || new T.MeshBasicMaterial({ color: c, fog: false });
    function lights(nose, wide, y, size = 0.09) {
        const g = new T.Group(), ground = new T.Mesh(new T.PlaneGeometry(9, 4.4), glow.clone()); ground.material.opacity = 0.75; ground.rotation.x = -PI / 2; ground.position.set(nose + 3.9, 0.16, 0); g.add(ground); free.push(ground.geometry, ground.material);
        for (const s of [-1, 1]) for (const [x, c] of [[nose, '#fff6e0'], [-nose, '#ff3b3b']]) { const m = new T.Mesh(G('Sphere', 1, 10, 8), dot(c)); m.scale.set(size * 0.5, size, size * 1.9); m.position.set(x, y, s * wide); g.add(m); }
        g.visible = false; scene.add(g); return g;
    }
    // 多種車放在同一個模型檔，左右隔 gap 公尺：照位置拆成 count 台，各自移到中間
    function split(model, count = 7, gap = 2.8) {
        const mid = (count - 1) / 2;
        model.updateMatrixWorld(true); return Array.from({ length: count }, (_, k) => {
            const out = new T.Group(); model.traverse(o => {
                if (!o.isMesh) return; const src = o.geometry.clone().applyMatrix4(o.matrixWorld), P = src.attributes.position, idx = src.index.array, map = new Map(), ids = [], from = [];
                for (let i = 0; i < idx.length; i += 3) if (Math.round((P.getZ(idx[i]) + P.getZ(idx[i + 1]) + P.getZ(idx[i + 2])) / (3 * gap) + mid) === k) for (let j = i; j < i + 3; j++) { if (!map.has(idx[j])) { map.set(idx[j], from.length); from.push(idx[j]); } ids.push(map.get(idx[j])); }
                if (!ids.length) return; const g = new T.BufferGeometry(); for (const [n, a] of Object.entries(src.attributes)) { const A = new Float32Array(from.length * a.itemSize); from.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) A[i * a.itemSize + c] = a.getComponent(v, c); }); g.setAttribute(n, new T.BufferAttribute(A, a.itemSize)); }
                g.setIndex(ids); g.translate(0, 0, (mid - k) * gap); src.dispose(); out.add(new T.Mesh(g, o.material));
            }); return out;
        });
    }

    /* ── 人 ── */
    const shapes = new Map(), G = (kind, ...a) => { const k = kind + a.join(); if (!shapes.has(k)) shapes.set(k, new T[kind + 'Geometry'](...a)); return shapes.get(k); };
    function person(o) {
        const root = new T.Group(), parts = [], arms = [], legs = [], skin = o.skin || '#f0c8a4', pants = o.pants || '#3a3f4b';
        const part = (to, geo, color, x = 0, y = 0, z = 0) => { const m = new T.Object3D(); m.position.set(x, y, z); to.add(m); parts.push({ m, geo, color }); return m; };
        const joint = (to, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; };
        for (const s of [-1, 1]) {
            const hip = joint(root, 0.11 * s, 0.74, 0), knee = joint(hip, 0, -0.38, 0); legs.push({ hip, knee });
            part(hip, G('Box', 0.17, 0.38, 0.19), pants, 0, -0.19).scale.set(o.skirt ? 1.25 : 1, 1, o.skirt ? 1.4 : 1); part(knee, G('Box', 0.16, 0.3, 0.18), o.skirt || o.shorts ? skin : pants, 0, -0.15).scale.set(o.skirt ? 0.8 : 0.95, 1, o.skirt ? 0.8 : 0.95); part(knee, G('Box', 0.18, 0.07, 0.27), '#24262d', 0, -0.325, 0.04);
        }
        const body = joint(root, 0, 0.74, 0); part(body, G('Box', 0.48, 0.6, 0.3), o.shirt, 0, 0.3).scale.set(o.slim ? 0.9 : 1, 1, o.belly ? 1.25 : 1); if (o.skirt) part(body, G('Box', 0.44, 0.14, 0.3), pants, 0, 0.0).scale.set(1.06, 1, 1.12); if (o.apron) part(body, G('Box', 0.42, 0.66, 0.02), o.apron, 0, 0.18, 0.16);
        for (const s of [-1, 1]) {
            const sh = joint(body, 0.31 * s, 0.55, 0), el = joint(sh, 0, -0.3, 0); sh.rotation.z = 0.08 * s; arms.push({ sh, el });
            part(sh, G('Box', 0.13, 0.3, 0.15), o.shirt, 0, -0.15); part(el, G('Box', 0.12, 0.26, 0.13), o.sleeve || skin, 0, -0.13); part(el, G('Sphere', 0.075, 10, 8), skin, 0, -0.29);
        }
        const head = joint(body, 0, 0.6, 0); part(head, G('Cylinder', 0.07, 0.07, 0.1, 10), skin, 0, 0.04); part(head, G('Sphere', 0.24, 20, 14), skin, 0, 0.29);
        part(head, G('Sphere', 0.255, 20, 14, 0, PI * 2, 0, PI * 0.55), o.hair || '#2a2320', 0, 0.31).rotation.x = o.bald ? -0.85 : -0.3;
        if (o.long) part(head, G('Box', 0.38, 0.36, 0.14), o.hair, 0, 0.12, -0.17);
        for (const s of [-1, 1]) { part(head, G('Sphere', 0.03, 8, 8), '#1a1a1a', 0.085 * s, 0.29, 0.222); part(head, G('Sphere', 0.035, 8, 8), '#f2a0a0', 0.14 * s, 0.22, 0.2).scale.set(1, 0.6, 0.4); }
        // 年紀和樣子：包頭、馬尾、捲髮、短髮、鬍子、眼鏡、帽子、背包、拐杖
        if (o.bun) part(head, G('Sphere', 0.11, 12, 8), o.hair, 0, 0.5, -0.17);
        if (o.tail) part(head, G('Box', 0.11, 0.36, 0.1), o.hair, 0, 0.14, -0.29).rotation.x = 0.2;
        if (o.bob) { part(head, G('Box', 0.46, 0.2, 0.2), o.hair, 0, 0.2, -0.13); }
        if (o.curl) for (const [x, y, z] of [[0, 0.52, 0], [0.17, 0.44, 0.02], [-0.17, 0.44, 0.02], [0.2, 0.28, -0.08], [-0.2, 0.28, -0.08], [0, 0.42, -0.2], [0.1, 0.24, -0.2], [-0.1, 0.24, -0.2]]) part(head, G('Sphere', 0.11, 12, 8), o.hair, x, y, z);
        if (o.beard) part(head, G('Sphere', 0.15, 14, 10), o.hair, 0, 0.16, 0.1).scale.set(1.1, 0.8, 0.85);
        if (o.glasses) { for (const s of [-1, 1]) part(head, G('Torus', 0.052, 0.009, 6, 16), '#1d1d1f', 0.085 * s, 0.29, 0.236); part(head, G('Box', 0.06, 0.012, 0.012), '#1d1d1f', 0, 0.3, 0.245); }
        if (o.cap) { part(head, G('Sphere', 0.255, 20, 14, 0, PI * 2, 0, PI * 0.55), o.cap, 0, 0.33).scale.set(1.04, 0.95, 1.04); part(head, G('Box', 0.28, 0.025, 0.2), o.cap, 0, 0.36, 0.3); }
        if (o.case) { root.userData.case = joint(arms[1].el, 0, 0, 0); part(root.userData.case, G('Box', 0.09, 0.26, 0.36), o.case, 0, -0.5, 0.02); part(root.userData.case, G('Box', 0.03, 0.09, 0.14), o.case, 0, -0.34, 0.02); }   // 上班族的公事包
        if (o.pack) part(body, G('Box', 0.34, 0.4, 0.16), o.pack, 0, 0.34, -0.23);
        if (o.big) head.scale.setScalar(o.big);
        if (o.hat === 'chef') { part(head, G('Cylinder', 0.2, 0.21, 0.2, 20), '#ffffff', 0, 0.58); part(head, G('Sphere', 0.25, 18, 12), '#ffffff', 0, 0.7).scale.y = 0.62; }
        const p = { root, body, head, arms, legs, parts };
        if (o.guest) {   // 客人的東西：提袋、盤子和杯子、雨傘。不用的時候縮到看不見
            const prop = to => { const g = joint(to, 0, 0, 0); g.scale.setScalar(0.0001); return g; };
            p.bag = prop(arms[0].el); part(p.bag, G('Box', 0.3, 0.32, 0.15), '#ffffff', 0, -0.56); part(p.bag, label, '#ffffff', 0, -0.56, 0.0765); part(p.bag, label, '#ffffff', 0, -0.56, -0.0765).rotation.y = PI;  part(p.bag, G('Box', 0.026, 0.13, 0.026), '#1d1d1f', -0.07, -0.345); part(p.bag, G('Box', 0.026, 0.13, 0.026), '#1d1d1f', 0.07, -0.345); part(p.bag, G('Box', 0.166, 0.026, 0.026), '#1d1d1f', 0, -0.28);   // 白紙袋、黑提把（擁有者 2026-12-25 指定）
            p.meal = prop(root); part(p.meal, G('Cylinder', 0.17, 0.17, 0.02, 24), '#ffffff', 0, 0.915, 0.66); part(p.meal, G('Box', 0.13, 0.1, 0.09), o.cake, 0, 0.975, 0.66); part(p.meal, G('Cylinder', 0.055, 0.04, 0.09, 16), '#ffffff', 0.27, 0.95, 0.6);
            if (!o.big) {   // 坐著時用的手機、筆電、書（擁有者 2026-12-26：吃東西時有時用手機、筆電、看書、聊天）
                const box = G('Box', 1, 1, 1), flat = (to, c, w, h, d, x, y, z, rx = 0) => { const m = part(to, box, c, x, y, z); m.scale.set(w, h, d); m.rotation.x = rx; return m; };
                p.phone = prop(arms[1].el); flat(p.phone, '#1d1d1f', 0.085, 0.16, 0.014, -0.02, -0.36, 0.05, -0.9); flat(p.phone, '#d8f3f5', 0.072, 0.14, 0.004, -0.02, -0.352, 0.041, -0.9);
                p.laptop = prop(root); flat(p.laptop, '#c9ccd2', 0.32, 0.014, 0.22, 0, 0.915, 0.6); flat(p.laptop, '#1d1d1f', 0.27, 0.004, 0.1, 0, 0.924, 0.62); flat(p.laptop, '#c9ccd2', 0.32, 0.21, 0.012, 0, 1.018, 0.735, 0.26); flat(p.laptop, '#eef4f6', 0.3, 0.19, 0.004, 0, 1.018, 0.727, 0.26);
                p.book = prop(root); for (const s of [-1, 1]) { const g = joint(p.book, 0, 1.1, 0.44); g.rotation.set(-0.75, 0, s * 0.16); flat(g, ['#3ccfd3', '#ff7eb3', '#46536b'][legs.length + (o.size * 100 | 0) & 1 ? 0 : o.slim ? 1 : 2], 0.135, 0.012, 0.2, s * 0.07, -0.01, 0); flat(g, '#ffffff', 0.125, 0.014, 0.185, s * 0.068, 0.004, 0); }
            }
            p.umbrella = prop(root); part(p.umbrella, G('Cylinder', 0.03, 0.66, 0.26, 10), o.umbrella, 0.2, 2.12, 0.12); part(p.umbrella, G('Cylinder', 0.014, 0.014, 1, 6), '#1d1d1f', 0.2, 1.62, 0.12);
        }
        if (o.cane) { p.cane = joint(arms[1].el, 0, -0.29, 0.03); part(p.cane, G('Cylinder', 0.014, 0.014, 1, 6), '#1d1d1f', 0, -0.33).scale.y = 0.68; part(p.cane, G('Box', 0.03, 0.03, 0.14), '#1d1d1f', 0, 0.01, 0.02); }
        return p;
    }
    const pole = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.5 }), bulb = new T.MeshStandardMaterial({ color: '#f4f4f2', emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.4 });
    const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const g = halo.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.25, 0.72], [0.55, 0.28], [0.8, 0.07], [1, 0]].forEach(([k, a]) => r.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
    const glow = new T.MeshBasicMaterial({ map: new T.CanvasTexture(halo), color: '#ffcf94', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: true });
    const alps = window.cafeAlps({ T, scene, many, split, lights, glow, pole, bulb, calm, small });
    alps.season(leaf, 'near'); alps.season(M.grass, 'grass');
    /* 停車場的柏油：出入口像喇叭一樣張開，跟山洞來的車道接成一片（擁有者 2026-12-26：路像斷掉） */
    const WALK = [[-14.9,32.9],[-9,32.7],[-5,31.4],[-1,29.8],[0,27],[0,9.4],[0,7.4]];
    const walkFor = x => x < 0 ? WALK : WALK.map(([a,z])=>[-a,z]);
    // 入口中軸保持淨空。左側穿花架，右側沿著水岸彎回店前。
    const west = [[-14,7.2],[-14.8,10],[-13.3,12.75],[-8,12.75],[-4.8,13.1],[-1.5,15.6]];
    const east = [[12,7.2],[11.8,10.4],[9,11.5],[6.5,11.8],[4.2,13.7],[1.5,15.6]];
    ribbon(smooth(west),0.97,0.103,M.walk);
    ribbon(smooth(east),0.92,0.103,M.walk);
    const gardenLoop = [[-13.6,1.5],[-15,-3],[-19,-5],[-23.3,-4],[-24,0],[-22.5,2],[-17,2],[-13.6,1.5]];
    {
        const { C, way } = alps.VISIT, edge = (i, o) => [C[i].x - Math.sin(way[i]) * o, C[i].z + Math.cos(way[i]) * o], N = edge(3, 2.7), S = edge(3, -1.05);
        const o = plate([N, ...[ [-34.3, -3.4, 2.6], [-34.3, -9.2, 0.8], [-15.9, -9.2, 0.6], [-15.9, 2.2, 1.2], [-33, 2.2, 4]].map(([x,z,r])=>[x,z+lotZ,r]), S], 0.062, M.road), at = o.findIndex(p => p[0] > -16 && p[1] > -8);
        ribbon([...o.slice(0, at), [-15.9,31.72]],0.09,0.17,M.curb);
        ribbon([[-15.9,37.3], ...o.filter(([x,z])=>z>38 && x < -17)],0.09,0.17,M.curb);
        const arrow = (x, z, s) => [[x - s * 1.1, z - 0.07], [x + s * 0.2, z - 0.07], [x + s * 0.2, z - 0.3], [x + s * 1.1, z], [x + s * 0.2, z + 0.3], [x + s * 0.2, z + 0.07], [x - s * 1.1, z + 0.07]].map(([a,b])=>[a,b+lotZ]); decal([arrow(-29.5, 0.9, 1), arrow(-21.5, 0.9, 1), arrow(-25.5, -1.5, 1), arrow(-32, -1.5, 1), arrow(19, -0.8, 1), arrow(27,-0.8,1), ...Array.from({ length: 8 }, (_, i) => { const z = 27.2 + i * 0.62; return [[-21.3, z], [-19.96, z + 0.55], [-19.96, z + 0.71], [-21.3, z + 0.16]]; })], 0.078);
        decal([-30.1, -32.6].map(x => [[0.12, -0.6], [-0.3, 0.1], [-0.03, 0.1], [-0.12, 0.6], [0.3, -0.12], [0.03, -0.12]].map(([a, b]) => [x + a, 31.25 + b * 0.9])), 0.078, '#3ccfd3');
        ribbon(smooth([[-16.3,32.9], ...WALK.slice(0,4)]), 1, 0.1, M.walk); ribbon(smooth(gardenLoop), 0.78, 0.099, M.walk); ribbon(smooth([[-13.6,1.5],[-13.4,5.2],[-11.9,7.1]]),0.86,0.1,M.walk); plate(Array.from({ length: 40 }, (_, i) => [-13.6 + 1.95 * Math.cos(i / 20 * PI), 1.5 + 1.95 * Math.sin(i / 20 * PI)]), 0.103, M.walk);
        ribbon(smooth([[16.3,32.9], ...walkFor(1).slice(0,4)]),1,0.1,M.walk);
        ribbon([[0,9.3],[0,17.5]],2.25,0.101,M.walk);

        ribbon(smooth(alps.TRAIL.slice(1, 4).reduce((l, p) => [...l, p], [[-11.7, 7.4]]).concat(alps.TRAIL.slice(4, 6)), 0.75), 1.17, (x, z) => x > -27 ? 0.1 : Math.max(alps.foot(x, z) + 0.02, x > -30 ? 0.1 + (x + 27) * 0.02 : -9), M.walk, 0.6);   // 從山洞走進來的步道：一路接到店門口，不再是一塊一塊
        ribbon([[-19.1,6.3],[-19.1,7.45]],0.83,0.104,M.walk);
        plate([[-20.6, 3.8, 0.4], [-17.6, 3.8, 0.4], [-17.6, 6.6], [-20.6, 6.6]], 0.101, M.walk);
    }
    /* 公園：一座小池塘，步道繞著它走一圈，四張桌子藏在樹旁邊的小空地 */
    const RING = Array.from({ length: 12 }, (_, k) => [20.4 + 4.6 * Math.cos(k * PI / 6), -0.9 + 4.3 * Math.sin(k * PI / 6)]), ENTRY = [[13, 7.4], [15, 7.1], [16.9, 5.4], RING[4]], TABLES = [[14.7, 1.9], [25.7, 2.6], [15.1, -5.3], [25.6, -5.4]];
    const pool = (t, k = 1) => { const d = Math.atan2(Math.sin(t - 1.3), Math.cos(t - 1.3)), r = (2.45 + 0.28 * Math.sin(3 * t + 0.6) + 3 * Math.exp(-((d / 0.36) ** 2))) * k; return [20.4 + r * 1.05 * Math.cos(t), -0.9 + r * 0.95 * Math.sin(t)]; };
    {
        ribbon(smooth([[11.7, 7.4], ...ENTRY]), 0.85, 0.1, M.walk); const loop = smooth(RING, 0.4, true); loop[loop.length - 1] = loop[0]; ribbon(loop, 0.72, 0.098, M.walk);
        TABLES.forEach(([x, z], i) => { plate(Array.from({ length: 36 }, (_, k) => [x + 1.55 * Math.cos(k / 18 * PI), z + 1.55 * Math.sin(k / 18 * PI)]), 0.103, M.walk); ribbon([RING[[5, 1, 7, 11][i]], [x, z]], 0.6, 0.096, M.walk); });
        plate(Array.from({ length: 72 }, (_, i) => pool(i / 36 * PI, 1.1)), 0.052, new T.MeshStandardMaterial({ color: '#b9bdb8', roughness: 1 })); plate(Array.from({ length: 72 }, (_, i) => pool(i / 36 * PI)), 0.066, alps.flow(new T.MeshStandardMaterial({ color: '#2ac4e2', roughness: 0.15, metalness: 0.1, emissive: '#1e8eb0', emissiveIntensity: 0.14 }), 'pool'));
    }
    /* 後面的土坡：擋在停車場、公園和進貨車道中間，上面種滿樹（擁有者 2026-12-26：不能看到後面的產業道路） */
    const rearZ = (s, x) => { const l = alps.SPUR[s < 0 ? 0 : 1].C, i = Math.max(1, l.findIndex(p => Math.abs(p.x) > x)), a = l[i - 1], b = l[i]; return x < 17 ? -14.6 : a.z + (b.z - a.z) * (x - Math.abs(a.x)) / (Math.abs(b.x) - Math.abs(a.x)); };
    const bank = (s, x, v) => { const z0 = -9.75, z1 = Math.min(-12.1, rearZ(s, x) + 3), z = z0 + (z1 - z0) * v, e = t => t * t * (3 - 2 * t), up = e(Math.min(1, (x - 15.6) / 4)) * e(Math.max(0, Math.min(1, (39 - x) / 6))); return [s * x, (x < 27 ? 0.02 : alps.land(s * x, z) - 0.42) + 2.1 * up * Math.sin(PI * v) ** 0.8, z]; };
    for (const s of [-1, 1]) { const pos = [], idx = [], A = 40, B = 8; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) pos.push(...bank(s, 15.6 + i / A * 23.4, j / B)); for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(...(s > 0 ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, b, a + 1, b + 1])); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, M.grass); m.receiveShadow = m.castShadow = true; scene.add(m); free.push(g); }
    /* 樹籬、店門口的白花、公園的桌椅和遮陽傘：白桌、黑腳、白傘 */
    {
        const all = (geo, mat, list, shade = true) => { const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(); list.forEach(([x, y, z, a = 1, b = 1, c = 1], i) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.castShadow = shade; m.receiveShadow = true; m.userData.shadow = shade; scene.add(m); free.push(m); };
        const paint = (color, roughness = 0.6) => new T.MeshStandardMaterial({ color, roughness }), green = paint('#40a858', 1), white = paint('#f7f8f8'), ink = paint('#1d1d1f', 0.5), cube = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
        all(cube, green, [[0, 0.03, -19.15, 34, 0.9, 0.6], [-7, 0.09, 9.08, 7.6, 0.4, 0.42], [7, 0.09, 9.08, 7.6, 0.4, 0.42], [-25.2, 0.03, 39, 15.2, 0.55, 0.6]]);
        all(new T.SphereGeometry(0.055, 8, 6), white, Array.from({ length: 64 }, (_, i) => { const s = i % 2 ? 1 : -1; return [s * (3.4 + 7.2 * dice(i + 5)), 0.49 + 0.03 * dice(i), 8.92 + 0.32 * dice(i + 90)]; }), false);
        all(new T.CylinderGeometry(0.62, 0.62, 0.04, 28), white, TABLES.map(([x, z]) => [x, 0.88, z])); all(new T.CylinderGeometry(0.03, 0.03, 1, 8), ink, TABLES.flatMap(([x, z], i) => [[x, 0.5, z, 1, 0.8, 1], ...(i < 2 ? [[x, 1.7, z, 0.8, 1.7, 0.8]] : [])])); all(new T.CylinderGeometry(0.28, 0.3, 0.03, 20), ink, TABLES.map(([x, z]) => [x, 0.11, z]));
        all(new T.ConeGeometry(1.45, 0.42, 8), white, TABLES.slice(0, 2).map(([x, z]) => [x, 2.6, z])); /* 後面兩桌在樹蔭下，不撐傘 */ all(new T.CylinderGeometry(0.21, 0.21, 0.05, 20), white, TABLES.flatMap(([x, z]) => [-0.85, 0.85].map(s => [x + s, 0.47, z]))); all(new T.CylinderGeometry(0.025, 0.12, 0.42, 10), ink, TABLES.flatMap(([x, z]) => [-0.85, 0.85].map(s => [x + s, 0.3, z])));
    }
    /* 停車場、公園和步道的配件（GPT 與 Gemini 2026-12-26 列的清單，照台灣小型停車場、生態公園常見的東西挑） */
    {
        const put = (geo, mat, list, shade = true) => { const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(); o.rotation.order = 'YXZ'; list.forEach(([x, y, z, a = 1, b = a, c = a, ry = 0, rx = 0, tint], i) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.set(rx, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (tint) m.setColorAt(i, new T.Color(tint)); }); m.frustumCulled = false; m.castShadow = shade; m.receiveShadow = true; m.userData.shadow = shade; scene.add(m); free.push(m); return m; };
        const fuse = list => { const pos = [], nor = []; list.forEach(g => { const f = g.index ? g.toNonIndexed() : g; pos.push(...f.attributes.position.array); nor.push(...f.attributes.normal.array); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; };
        const tone = (color, roughness = 0.7) => new T.MeshStandardMaterial({ color, roughness }), white = tone('#f7f8f8', 0.6), ink = tone('#1d1d1f', 0.5), stone = tone('#ffffff', 1), cyan = tone('#3ccfd3', 0.5), moss = tone('#4d5a4c', 1), deck = tone('#3a3d42', 0.9), cube = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), ball = new T.DodecahedronGeometry(0.5, 0), rod = new T.CylinderGeometry(0.5, 0.5, 1, 10);
        const wall = [-1, 1].map(s => [s * 13, 0.03, -9.9, 9.2, 2.2, 0.16]); put(cube, white, wall); put(cube, ink, [...wall.map(([x, , z]) => [x, 2.23, z, 9.2, 0.05, 0.2]),   // 店兩側的白牆：擋住後面的卸貨區
            ...[...BAYS, -18.4].map(x => [x, 0.06, 27.7, 1.7, 0.11, 0.15]), [-25, 0.063, 38.02, 15, 0.008, 0.14], ...[-31.75, -30.95].map(x => [x, 1.0, 27.21, 0.18, 0.26, 0.02]), [-36.3, 0, 39.7, 0.56, 1.75, 0.1, -PI / 4], ...[[16.1, 8.55], [16.55, 8.55]].map(([x, z]) => [x, 0.05, z, 0.38, 0.85, 0.38]),
            [17.5, 0.05, -6.75, 0.8, 1.2, 0.05, 0.5]]);
        put(cube, white, [...[-31.75, -30.95].map(x => [x, 0.06, 27.1, 0.28, 1.4, 0.2]), [20.4, 0.44, -6.35, 2.6, 0.08, 0.5], [16.1, 0.9, 8.55, 0.4, 0.04, 0.4]]); put(cube, ink, [[19.5, 0.09, -6.35, 0.08, 0.35, 0.4], [21.3, 0.09, -6.35, 0.08, 0.35, 0.4]]); put(cube, cyan, [...[-31.75, -30.95].map(x => [x, 0.8, 27.21, 0.18, 0.05, 0.02]), [16.55, 0.9, 8.55, 0.4, 0.04, 0.4]]);
        // 昆蟲旅館：黑框裡一格一格的竹管
        const c5 = Math.cos(0.5), s5 = Math.sin(0.5); put(rod, tone('#d8d4c8', 1), Array.from({ length: 40 }, (_, i) => { const u = -0.3 + (i % 5) * 0.15, v = 0.32 + Math.floor(i / 5) * 0.115; return [17.5 + u * c5 + 0.05 * s5, 0.05 + v, -6.75 - u * s5 + 0.05 * c5, 0.09, 0.12, 0.09, 0.5, PI / 2]; }), false);
        // 單車架和一台單車
        const hoop = new T.TorusGeometry(0.36, 0.025, 8, 20, PI).rotateY(PI / 2); put(hoop, ink, [-20.1, -19.4, -18.7].map(x => [x, 0.45, 4.7])); put(rod, ink, [-20.1, -19.4, -18.7].flatMap(x => [-0.36, 0.36].map(z => [x, 0.27, 4.7 + z, 0.05, 0.36, 0.05])));
        const wheel = new T.TorusGeometry(0.31, 0.022, 8, 26).rotateY(PI / 2); put(wheel, ink, [-0.52, 0.52].map(z => [-19.62, 0.44, 4.7 + z])); const pipe = (a, b, r = 0.035) => { const d = new T.Vector3().subVectors(b, a), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); return new T.CylinderGeometry(r / 2, r / 2, d.length(), 7).applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }, V = (y, z, x = 0) => new T.Vector3(x, y, z);
        put(fuse([pipe(V(0.44, 0.52), V(0.92, 0.38)), pipe(V(0.86, 0.36), V(0.42, -0.05)), pipe(V(0.86, 0.36), V(0.84, -0.2)), pipe(V(0.42, -0.05), V(0.92, -0.24)), pipe(V(0.42, -0.05), V(0.44, -0.52)), pipe(V(0.78, -0.18), V(0.44, -0.52)), pipe(V(0.93, 0.4, -0.22), V(0.93, 0.4, 0.22)), new T.BoxGeometry(0.1, 0.05, 0.24).translate(0, 0.94, -0.25)]), white, [[-19.62, 0, 4.7]]);
        // 地上的無障礙標誌、入口的 P
        const face = (w, h, draw) => { const c = document.createElement('canvas'); c.width = 256; c.height = 256 * h / w; draw(c.getContext('2d'), c.width, c.height); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.9 })); scene.add(m); free.push(m.geometry, m.material, t); return m; };
        const chair = face(1.7, 1.7, (g, w) => { const k = w / 100; g.fillStyle = '#2ba7ab'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 7 * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(44 * k, 20 * k, 7 * k, 0, 7); g.fill(); g.beginPath(); g.moveTo(44 * k, 33 * k); g.lineTo(45 * k, 55 * k); g.lineTo(64 * k, 55 * k); g.lineTo(72 * k, 76 * k); g.lineTo(79 * k, 73 * k); g.stroke(); g.beginPath(); g.moveTo(45 * k, 42 * k); g.lineTo(60 * k, 42 * k); g.stroke(); g.beginPath(); g.arc(44 * k, 63 * k, 19 * k, -0.2, 4.1); g.stroke(); }); chair.rotation.x = -PI / 2; chair.position.set(-18.4, 0.08, 30.1); chair.receiveShadow = true;
        const mark = face(0.5, 0.8, (g, w, h) => { g.fillStyle = '#1d1d1f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${w * 0.95}px "League Spartan",sans-serif`; g.fillText('P', w / 2, h * 0.5); }); mark.position.set(-36.3 - 0.052 * Math.SQRT1_2, 1.25, 39.7 + 0.052 * Math.SQRT1_2); mark.rotation.y = -PI / 4;
        // 台灣停車場法規補齊：室外無障礙立牌（高 2.0m、40×40cm 藍底輪椅）、電動車綠框、轉角凸面反射鏡、斑馬線前減速丘
        put(rod, ink, [[-18.4, 1.0, 27.05, 0.07, 2.0, 0.07], [-15.7, 1.15, 37.5, 0.07, 2.3, 0.07]]);
        const adaSign = face(0.45, 0.45, (g, w) => { const k = w / 100; g.fillStyle = '#1e77c9'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 7 * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(44 * k, 20 * k, 7 * k, 0, 7); g.fill(); g.beginPath(); g.moveTo(44 * k, 33 * k); g.lineTo(45 * k, 55 * k); g.lineTo(64 * k, 55 * k); g.lineTo(72 * k, 76 * k); g.lineTo(79 * k, 73 * k); g.stroke(); g.beginPath(); g.moveTo(45 * k, 42 * k); g.lineTo(60 * k, 42 * k); g.stroke(); g.beginPath(); g.arc(44 * k, 63 * k, 19 * k, -0.2, 4.1); g.stroke(); }); adaSign.position.set(-18.4, 2.02, 27.11);
        put(new T.CylinderGeometry(0.32, 0.32, 0.08, 16).rotateX(PI / 2), tone('#e86a24', 0.4), [[-15.7, 2.25, 37.5, 1, 1, 1, -PI / 4]]);
        put(new T.CylinderGeometry(0.26, 0.26, 0.09, 16).rotateX(PI / 2), tone('#d8e2ec', 0.12), [[-15.7, 2.25, 37.52, 1, 1, 1, -PI / 4]]);
        // 電動車充電位綠色識別邊線與斑馬線前黃黑減速丘
        put(cube, tone('#2fb888', 0.8), [[-31.35, 0.078, 27.05, 5.0, 0.008, 0.10], [-33.85, 0.078, 29.55, 0.10, 0.008, 5.1], [-28.85, 0.078, 29.55, 0.10, 0.008, 5.1]], false);
        for (let i = 0; i < 6; i++) put(cube, i % 2 ? tone('#e8b824', 0.7) : ink, [[-5.6, 0.072, 33.8 + i * 0.55, 0.34, 0.045, 0.54]]);
        // 台灣公車月台與候車亭（過橋對岸南側 x=3.6..15.6, z=37.0..39.4；高 20cm＋西側 1:12 無障礙斜坡＋鮮黃導盲磚＋紅線＋極簡候車亭＋站牌）
        put(cube, tone('#d8dce0', 0.85), [[9.6, 0.06, 38.2, 12.0, 0.20, 2.4]]);   // 20cm 高無障礙公車月台
        { const ramp = new T.Mesh(new T.BoxGeometry(2.0, 0.20, 2.4), tone('#d8dce0', 0.85)); ramp.position.set(2.6, 0.06, 38.2); ramp.rotation.z = 0.095; ramp.receiveShadow = true; scene.add(ramp); free.push(ramp.geometry, ramp.material); }   // 1:12 無障礙斜坡銜接斑馬線
        put(cube, tone('#d43636', 0.8), [[9.6, 0.078, 36.92, 14.2, 0.008, 0.12]], false);   // 禁止臨停紅線
        put(cube, tone('#f0c420', 0.85), [[9.6, 0.264, 37.16, 11.8, 0.008, 0.30], [2.6, 0.17, 37.9, 1.8, 0.008, 0.28, 0, 0], [3.75, 0.264, 38.1, 0.30, 0.008, 1.8]], false);   // CNS 鮮黃色導盲磚與月台警示帶
        const busMark = face(3.2, 1.2, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f0c420'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f0c420'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${h * 0.56}px "League Spartan",sans-serif`; g.fillText('BUS', w / 2, h * 0.52); }); busMark.rotation.x = -PI / 2; busMark.position.set(9.6, 0.082, 35.35);
        // 極簡現代候車亭（淨高 2.4m > 法規 2.1m，左側保留 >1.5×1.5m 輪椅迴轉區）
        put(cube, ink, [[6.8, 0.26, 39.15, 0.10, 2.45, 0.10], [10.0, 0.26, 39.15, 0.10, 2.45, 0.10], [13.2, 0.26, 39.15, 0.10, 2.45, 0.10], [10.0, 2.70, 38.35, 6.8, 0.10, 1.95]]);   // 黑鋼柱與遮雨頂棚
        put(cube, tone('#bfe3e8', 0.15), [[8.4, 0.42, 39.15, 3.05, 2.18, 0.03], [11.6, 0.42, 39.15, 3.05, 2.18, 0.03]], false);   // 玻璃背板
        put(cube, cyan, [[10.0, 2.66, 37.42, 6.6, 0.035, 0.035]], false);   // 候車亭青色品牌細光條
        put(cube, white, [[11.3, 0.68, 38.68, 2.7, 0.07, 0.46]]);   // 白色候車長椅（右側設施帶，左側空出輪椅區）
        put(cube, ink, [[10.2, 0.26, 38.68, 0.07, 0.42, 0.40], [12.4, 0.26, 38.68, 0.07, 0.42, 0.40]]);
        // 月台兩端安全護欄與公車站牌（Project.CD 站｜山林線）
        put(cube, ink, [[15.3, 0.26, 37.45, 0.06, 0.88, 0.06], [15.3, 0.26, 38.95, 0.06, 0.88, 0.06], [15.3, 1.08, 38.2, 0.06, 0.06, 1.56], [4.5, 0.26, 37.35, 0.07, 2.25, 0.07]]);
        const stopSign = face(0.68, 0.96, (g, w, h) => { g.fillStyle = '#1d1d1f'; g.fillRect(0, 0, w, h); g.fillStyle = '#3ccfd3'; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${w * 0.17}px sans-serif`; g.fillText('BUS', w / 2, h * 0.1); g.font = `700 ${w * 0.14}px sans-serif`; g.fillText('Project.CD', w / 2, h * 0.36); g.fillStyle = '#d8dce0'; g.fillRect(w * 0.14, h * 0.48, w * 0.72, h * 0.42); g.fillStyle = '#2f4566'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w * 0.3, h * (0.56 + i * 0.09), 5, 0, 7); g.fill(); g.fillRect(w * 0.38, h * (0.54 + i * 0.09), w * 0.4, 6); } }); stopSign.position.set(4.5, 1.98, 37.30); stopSign.rotation.y = PI;
        // 步道的中途：一圈白色弧形椅、一條細長的水道
        { const r = new T.Shape(); r.absarc(0, 0, 1.9, PI * 0.68, PI * 1.32, false); r.absarc(0, 0, 1.5, PI * 1.32, PI * 0.68, true); const g = new T.ExtrudeGeometry(r, { depth: 0.1, bevelEnabled: false, curveSegments: 24 }).rotateX(-PI / 2); put(g, white, [[-13.6, 0.42, 1.5]]); const u = new T.Shape(); u.absarc(0, 0, 1.8, PI * 0.72, PI * 1.28, false); u.absarc(0, 0, 1.62, PI * 1.28, PI * 0.72, true); put(new T.ExtrudeGeometry(u, { depth: 0.33, bevelEnabled: false, curveSegments: 24 }).rotateX(-PI / 2), ink, [[-13.6, 0.1, 1.5]]); }
        put(cube, white, [[-10.6, 0.03, -1.6, 0.8, 0.16, 8.4]]); put(cube, alps.flow(new T.MeshStandardMaterial({ color: '#34cce8', roughness: 0.15, metalness: 0.1, emissive: '#1e8eb0', emissiveIntensity: 0.12 }), 'canal'), [[-10.6, 0.186, -1.6, 0.6, 0.012, 8.2]], false);
        // 池塘：石頭收邊、深灰棧道、倒木
        const tan = Array.from({ length: 21 }, (_, i) => 0.82 + i * 0.05); ribbon(tan.map(t => [20.4 + 4.6 * Math.cos(t), -0.9 + 4.3 * Math.sin(t)]), 0.86, 0.125, deck); put(cube, deck, tan.map(t => [20.4 + 4.6 * Math.cos(t), 0.11, -0.9 + 4.3 * Math.sin(t), 1.75, 0.06, 0.2, -t]));
        const GREY = ['#b7bab6', '#9da19d', '#cfd1cc', '#8b8f8c']; put(ball, stone, Array.from({ length: 46 }, (_, i) => { const t = i / 23 * PI, [x, z] = pool(t, 1.06 + 0.05 * dice(i)); return Math.abs(Math.hypot((x - 20.4) / 4.6, (z + 0.9) / 4.3) - 1) < 0.24 ? null : [x, 0.07, z, 0.3 + 0.35 * dice(i + 3), 0.22 + 0.2 * dice(i + 5), 0.3 + 0.3 * dice(i + 7), i, 0, GREY[i % 4]]; }).filter(Boolean).concat([[18, 0.1, -3.2, 0.9, 0.6, 0.7, 1, 0, GREY[1]], [23.3, 0.1, -2.4, 0.7, 0.5, 0.8, 2, 0, GREY[2]], [27, 0.1, 0.4, 1.1, 0.7, 0.9, 0.4, 0, GREY[0]], [13, 0.1, 6, 0.7, 0.45, 0.6, 2, 0, GREY[2]], [12.2, 0.1, -1, 0.8, 0.5, 0.7, 1, 0, GREY[3]]]));
        put(rod, moss, [[22.6, 0.19, -7.4, 0.3, 2.3, 0.3, 1.2, PI / 2], [22.2, 0.16, -6.9, 0.2, 1.3, 0.2, 1.9, PI / 2]]); { const g = fuse([[18.7, -8, 1.6, 0.4, 1], [27.3, -2.4, 1.1, 0.35, 1.4], [23.6, 6.6, 1.5, 0.32, 0.9], [12.6, -4.8, 0.9, 0.3, 1.5]].map(([x, z, a, b, c]) => new T.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI / 2).scale(a, b, c).translate(x, 0.03, z))), m = new T.Mesh(g, M.grass); m.receiveShadow = true; scene.add(m); free.push(g); }
        // 蕨、草、白花：沿著池邊、步道和土坡腳
        const blade = (r, h, tilt, a, flat = 1) => new T.ConeGeometry(r, h, 4).scale(1, 1, flat).translate(0, h / 2, 0).rotateX(tilt).rotateY(a), fern = fuse(Array.from({ length: 6 }, (_, i) => blade(0.075, 0.62, 0.95 + 0.25 * (i % 2), i * PI * 2 / 6, 0.35))), tuft = fuse(Array.from({ length: 8 }, (_, i) => blade(0.022, 0.5 + 0.2 * dice(i), 0.12 + 0.35 * dice(i + 9), i * 2.4)));
        const F = [], G2 = [], W = [], leafy = ['#48b862', '#38a65c', '#6cd06a', '#56c264'], grow = (x, z, i, y = 0.05) => { const k = 0.75 + 0.6 * dice(i + 200), l = [x, y, z, k, k, k, i, 0, leafy[i % 4]]; (dice(i + 60) < 0.5 ? F : G2).push(l); if (dice(i + 77) < 0.4) W.push([x + 0.3, y + 0.3, z + 0.2, 0.09, 0.09, 0.09, 0, 0, i % 3 ? '#ffffff' : '#ff9cc4']); };
        for (let i = 0; i < 40; i++) { const t = i / 20 * PI, [x, z] = pool(t, 1.22 + 0.1 * dice(i)); if (Math.hypot((x - 20.4) / 4.6, (z + 0.9) / 4.3) < 0.8) grow(x, z, i); const o = 1.27 + 0.18 * dice(i + 40), a = 20.4 + 4.6 * o * Math.cos(t + 0.05), b = -0.9 + 4.3 * o * Math.sin(t + 0.05); if (!TABLES.some(([p, q]) => Math.hypot(p - a, q - b) < 2) && Math.hypot(a - 17.4, b - 4.4) > 1.9 && !TABLES.some(([p, q], n) => { const [r, s] = RING[[5, 1, 7, 11][n]]; return Math.hypot((p + r) / 2 - a, (q + s) / 2 - b) < 1.1; }) && Math.hypot(a - 20.4 - 1.5, b - 4.4) > 1.3) grow(a, b, i + 41); }
        smooth([[12.4, 7.4], ...ENTRY], 0.75).forEach(([x, z], i, l) => { if (!i || i > l.length - 4) return; const [p, q] = l[i - 1], d = Math.hypot(x - p, z - q), s = i % 2 ? 1 : -1; grow(x - (z - q) / d * 1.25 * s, z + (x - p) / d * 1.25 * s, i + 90); });
        smooth(gardenLoop, 0.55).forEach(([x, z], i, l) => { if (i < 2 || i > l.length - 4) return; const [p, q] = l[i - 1], d = Math.hypot(x - p, z - q), s = i % 2 ? 1 : -1, o = Math.abs(z - 1.5) < 2.3 ? 2.35 : 1.4, a = x - (z - q) / d * o * s, b = z + (x - p) / d * o * s; if (a > -15.5) grow(a, b, i + 120); });
        for (let i = 0; i < 26; i++) grow(-32.4 + i * 0.6, 39.75 + 0.3 * dice(i), i + 160); for (let i = 0; i < 14; i++) { grow(9.2 + i * 0.5, -9.4, i + 190); grow(-9.2 - i * 0.5, -9.4, i + 210); }
        // 池畔花葉沿用既有實例（紫藤花串已依擁有者 2026-12-26 要求隨花架一併刪除）
        for(let i=0;i<44;i++){
            const a=i*2.4,r=0.8+1.28*dice(55+i),x=20.4+r*Math.cos(a),z=-0.9+r*Math.sin(a);
            W.push([x,0.085,z,0.18,0.024,0.15,a,0,'#548c60']);
            if(i%5===0) W.push([x,0.14,z,0.08,0.08,0.08,a,0,'#ffe4ef']);
        }
        for(const [cx,cz,shade] of [[-5.1,15.7,'#f8abc2'],[-9.4,10.4,'#fff3ce'],[4.2,10.7,'#ffe5ea'],[5.6,16.2,'#aebcfc'],[14,12.2,'#f9dfff'],[-17,12,'#ccb2ff']]){
            for(let i=0;i<14;i++){
                const x=cx+2.1*(dice(i+cx)-0.5),z=cz+1.16*(dice(i+cz)-0.5),k=0.44+0.28*dice(i+8);
                F.push([x,0.03,z,k,k,k,i,0,'#579659']);
                W.push([x,k*0.49,z,0.13,0.12,0.13,i,0,shade]);
            }
        }
        put(fern, leaf, F); put(tuft, leaf, G2); put(new T.IcosahedronGeometry(1, 0), stone, W, false);
    }
    // 手提袋正反面印的標誌和品牌名（擁有者 2026-12-25 要的）：白底黑字，跟網站左上角同一個標誌
    const print = document.createElement('canvas'); print.width = 240; print.height = 256; const printed = new T.CanvasTexture(print); printed.colorSpace = T.SRGBColorSpace; printed.anisotropy = 8;
    { const c = print.getContext('2d'), draw = pic => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 240, 256); if (pic) { c.save(); c.filter = 'brightness(0)'; c.drawImage(pic, 52, 39, 136, 114); c.restore(); } c.fillStyle = '#1D1D1F'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 40px "League Spartan",sans-serif'; c.fillText('Project.CD', 120, 212); printed.needsUpdate = true; }; draw(); const pic = new Image(); pic.onload = () => draw(pic); pic.src = 'images/cd-logo-white.png'; }
    const logo = new T.MeshStandardMaterial({ map: printed, roughness: 0.8 }), label = new T.PlaneGeometry(0.29, 0.309), INK = new Map([[label, logo]]); free.push(label, logo, printed);
    function crowd(people, to) {   // 把一群人的零件按形狀分批
        const box = new T.Group(), group = new Map(), paper = new T.MeshStandardMaterial({ roughness: 0.8 }); people.forEach(p => { box.add(p.root); p.parts.forEach(q => { if (!group.has(q.geo)) group.set(q.geo, []); group.get(q.geo).push(q); }); });
        const batch = [...group].map(([geo, list]) => { const m = new T.InstancedMesh(geo, INK.get(geo) || paper, list.length); list.forEach((q, i) => m.setColorAt(i, new T.Color(q.color))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); free.push(m); return { m, list }; });
        return { box, group: batch.map(b => b.m), sync() { box.updateMatrixWorld(true); batch.forEach(({ m, list }) => { list.forEach((q, i) => m.setMatrixAt(i, q.m.matrixWorld)); m.instanceMatrix.needsUpdate = true; }); }, tint() { const c = new T.Color(); batch.forEach(({ m, list }) => { list.forEach((q, i) => m.setColorAt(i, c.set(q.color))); m.instanceColor.needsUpdate = true; }); } };
    }

    for (const [mat, { pos, nor, uv, idx }] of ribbons) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        const mesh = new T.Mesh(g, mat);
        mesh.receiveShadow = true;
        scene.add(mesh);
        free.push(g, mat);
    }
    ribbons.clear();
    // 走路的路口。S＝店門口，A＝空地左邊接石板小徑，E1＝小徑盡頭（樹林裡、山路旁），l 開頭＝往湖邊的小路，R 開頭＝繞湖一圈
    const NODE = { S: [0, 7.4], A: [-10.2, 7.4] }, ENDS = 1, LINK = {}, link = (a, b) => { (LINK[a] = LINK[a] || []).push([b, '']); (LINK[b] = LINK[b] || []).push([a, '']); };
    { const { TRAIL, shore } = alps, T1 = TRAIL.slice(1); T1.forEach(([x, z], i) => { NODE[i === T1.length - 1 ? 'E1' : 't' + i] = [x, z]; }); link('S', 'A'); link('A', 't0'); for (let i = 0; i < T1.length - 1; i++) link('t' + i, i === T1.length - 2 ? 'E1' : 't' + (i + 1));
        const RING = 24; for (let i = 0; i < RING; i++) NODE['R' + i] = shore(i / RING * 2 * PI, 1.34); for (let i = 0; i < RING; i++) link('R' + i, 'R' + (i + 1) % RING); [[0, 12], [0, 29], [0, 40]].forEach((p, i) => { NODE['l' + i] = p; }); link('S', 'l0'); link('l0', 'l1'); link('l1', 'l2'); link('l2', 'R18'); }
    const LEAVE = {}; { const seen = ['E1']; LEAVE.E1 = null; for (const n of seen) for (const [m] of LINK[n]) if (!(m in LEAVE)) { LEAVE[m] = n; seen.push(m); } }   // 從任何地方回家要往哪走
    const SIDE = 0.45;   // 靠右走的距離
    // 位子：坐的地方、面向、從走道走進去的路
    const SEAT = [...[-0.9, 1.1, 3.1].flatMap(z => { const turn = z < 0 ? [[-3.7, -0.35]] : []; return [{ x: -4.6, z, face: -PI / 2, way: [...turn, [-3.7, z - 0.55], [-4.5, z - 0.5]] }, { x: -6.3, z, face: PI / 2, way: [...turn, [-3.7, z - 0.95], [-5.8, z - 0.95]] }]; }), ...[1.1, 3.1].flatMap(z => [{ x: 4.6, z, face: PI / 2, way: [[0.7, 1.5], [3.7, z - 0.55], [4.5, z - 0.5]] }, { x: 6.3, z, face: -PI / 2, way: [[0.7, 1.5], [3.7, z - 0.95], [5.8, z - 0.95]] }])]   /* 後面四個是右邊窗下的位子（擁有者 2026-12-26：增加座位）；*/ /* 最裡面那桌要先繞過櫃台的轉角 */;
    const OUT = TABLES.flatMap(([x, z], n) => { const near = n < 2 ? z - 0.8 : z + 0.8, turn = [[5], [3, 2, 1], [5, 6, 7], [3, 2, 1, 0, 11]][n].map(k => RING[k]); return [-0.85, 0.85].map(o => ({ x: x + o, z, face: o < 0 ? PI / 2 : -PI / 2, way: [...ENTRY, ...turn, ...((n % 2 ? o > 0 : o < 0) ? [[x + (n % 2 ? -0.85 : 0.85), near]] : []), [x + o, near]] })); });   // 公園的八個位子：沿著池邊的步道走過去
    SEAT.concat(OUT).forEach(s => { s.who = null; });
    const LINE = [0, 0.95, 1.9, 2.85], queue = []; let clock = 15, wet = 0;
    /* 營業與休息（擁有者 2026-12-25）：休息時沒有人再進店，裡面的客人吃完離開，店員下班，貨車不來；路上照常有人和車 */
    /* 上班（擁有者 2026-12-25）：營業時間一到，兩個店員先開車來、倒車停進後面的車庫、走進店裡，才開燈開始營業。come.t＝從開始算的秒數，-1＝沒有在演。
       剛開門十分鐘內打開網頁也看得到；網址加 ?come=1 可以直接看 */
    const come = { t: -1, lit: 1e9, call: 0, up: 0, done: 0 }, fresh = !calm && window.cafeOpen() && (/[?&]come=1/.test(location.search) || (!/[?&](open|leave)=/.test(location.search) && window.cafeFresh && window.cafeFresh()));
    let open = window.cafeOpen() && !fresh, shut = -1, hush = -1; if (fresh) come.t = 0;
    const empty = () => !queue.length && SEAT.every(s => !s.who) && !guests.some(({ rest, root: { position: r } }) => !rest && r.z < 5.2 && r.z > -8.2 && Math.abs(r.x) < 7.1);
    function hours(v) { if (come.t >= 0) { if (!v) come.t = -1; return; } if (v === open) return; if (v && !calm && away.t === 999) { come.t = 0; return; } open = v; shut = Math.floor((clock + 18) / ROUND); if (!v) guests.forEach(p => p.todo.forEach(s => { if (s.seat) s.time = Math.min(s.time, 4); })); }
    const go = (x, z, fast) => ({ x, z, fast });

    const eager = () => Math.max(0.25, busy('shop'));   // 店裡現在有多熱門
    function street(p) {   // 決定下一段路：來的人都是為了這家店；吃完有人回家，有人先到湖邊散步
        const near = LINK[p.at].filter(([n]) => n !== p.from), inside = queue.length + SEAT.filter(s => s.who).length;
        if (open && p.at === 'S' && queue.length < 4 && inside < 1 + Math.round(10 * eager()) && !p.done && Math.random() < 0.3 + 0.65 * eager()) return shop(p);
        if (p.at === 'E1') p.done = false; else if (p.at === 'S' && p.stroll === undefined) p.stroll = Math.random() < 0.45; else if (p.at === 'R18' && p.from !== 'l2') { p.done = true; p.stroll = false; }
        const homeward = p.done || !open, n = p.at === 'E1' ? LINK.E1[0][0] : p.at === 'S' ? (p.stroll && open ? 'l0' : homeward ? 'A' : 'l0') : /^[lR]/.test(p.at) ? (p.stroll === false || !open ? LEAVE[p.at] : /^l/.test(p.at) ? near[0][0] : (pick(near) || LINK[p.at][0])[0]) : homeward || !near.length ? LEAVE[p.at] : near[0][0];
        const [x0, z0] = NODE[p.at], [x1, z1] = NODE[n], d = Math.hypot(x1 - x0, z1 - z0), side = p.side * (Math.abs(x1) > 11 || z1 > 11 ? 0.6 : 1), ox = -(z1 - z0) / d * side, oz = (x1 - x0) / d * side;
        if (p.car && n === 'A' && p.at === 'S') return drivesOff(p);
        if (!p.rest && !p.car && p.done && n === 'A' && p.at === 'S' && busMesh && busWait.length < 3 && Math.random() < 0.65) return boardBus(p);
        p.todo.push(go(x1 + ox, z1 + oz)); p.from = p.at; p.at = n; if (n === 'A' && p.from === 'S') p.stroll = undefined;
        if (n === 'E1') p.todo.push({ run() { p.rest = true; if (p.kid) p.kid.rest = true; const q = balance(p); if (q) enter(q, 'E1'); } });
    }
    function shop(p) {
        const nice = wet < 0.02 && !p.kid && Math.random() < 0.4 ? pick(OUT.filter(s => !s.who)) : null; if (nice) { nice.who = p; queue.push(p); const way = nice.way.map(([x, z]) => go(x, z)); p.act = null; p.turnAt = 0; return p.todo.push(go(SIDE, 6), go(SIDE, 3.2), go(1.5, 0.7), { line: true }, { run() { p.carry = true; } }, go(-SIDE, 0.3), go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), ...way, { run() { p.carry = false; } }, { seat: nice, time: 45 + Math.random() * 60 }, { run() { nice.who = null; } }, ...[...way].reverse(), go(3, 7.2), { run() { p.at = 'S'; p.from = null; p.done = true; p.stroll = Math.random() < 0.3; } }); }   // 天氣好：買好拿到公園吃（擁有者 2026-12-26）
        const seat = !p.kid && Math.random() < 0.6 ? pick(SEAT.filter(s => !s.who)) : null; if (seat) seat.who = p; queue.push(p);
        p.todo.push(go(SIDE, 6), go(SIDE, 3.2), go(1.5, 0.7), { line: true });
        if (seat) sit(p, seat); else p.todo.push({ run() { p.carry = true; } }, go(-SIDE, 0.3));
        p.todo.push(go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; p.stroll = Math.random() < 0.4; } });
    }
    /* 吃完把盤子拿去回收區分類，有些人順便上洗手間（擁有者 2026-12-26）。一間一次只進一個人，有人就在外面等。路線要對 shopfront.py 的 restroom()、washroom() */
    const HALL = [[-3.35, -0.4], [-2.62, -3], [-2.62, -0.2]], room = { bin: null, wc: null }, wait = { bin: [], wc: [] }, SPOT = { bin: i => [-3.35, -2.6 + i * 0.75], wc: i => [-6.4 + i * 0.75, -2.7] }, toilet = { shut: false }, take = (p, k) => ({ hall: k }), give = (p, k) => ({ run() { if (room[k] === p) room[k] = null; } });
    const recycle = p => [take(p, 'bin'), go(-4.14, -3.3), go(-4.1, -4.8), go(-4.02, -6.05), { stand: 2.6, face: -PI / 2 }, { run() { p.tray = false; } }, { stand: 1.2, face: -PI / 2 }, go(-4.1, -4.8), go(-4.14, -3.3), give(p, 'bin')];
    const relieve = p => [take(p, 'wc'), go(-5.9, -3.3), go(-5.9, -4.7), go(-5.62, -5.6), go(-5.68, -6.3), go(-5.72, -7.1), { run() { toilet.shut = true; } }, { stand: 9, face: PI / 2 }, { run() { toilet.shut = false; } }, go(-5.68, -6.3), go(-5.62, -5.6), go(-5.85, -5.02), { stand: 6, face: PI / 2, wash: true }, go(-5.9, -4.5), go(-5.9, -3.3), give(p, 'wc')];
    function sit(p, seat) { const way = seat.way.map(([x, z]) => go(x, z)); p.act = null; p.turnAt = 0; p.todo.push(go(-0.6, 0.45), ...way, { seat, time: 50 + Math.random() * 60 }, { run() { seat.who = null; p.tray = true; } }, ...[...way].reverse(), ...(seat.x > 0 ? [go(0.7, 0.5), go(-2.7, 0.3)] : []), go(...HALL[0]), ...recycle(p), ...(Math.random() < 0.4 || /[?&]trash=1/.test(location.search) ? relieve(p) : []), go(...HALL[1]), go(...HALL[2])); }

    const SHIRT = ['#ffffff', '#1d1d1f', '#8e939b', '#3ccfd3', '#ff7eb3', '#46536b', '#e4e6ea', '#5c6470'], PANTS = ['#3a3f4b', '#1d1d1f', '#5d6a80', '#c9ccd2'], HAIR = ['#2a2320', '#1a1a1c', '#4a352a', '#6e4c35'], SKIN = ['#f0c8a4', '#e8b78f', '#f5d5b8', '#c98f68'], CAKE = ['#d68a3c', '#5a3423', '#efc43f'];
    // 客人（擁有者 2026-12-25：「客人男女各種年齡都有」）：長輩、中年、年輕人、學生、帶小孩的爸媽。size＝身高，speed＝走路快慢；小孩一定跟著大人
    const GRAY = '#c4c6ca', SILVER = '#e9eaec', old = { speed: 0.68, lean: 0.13 }, teen = { size: 0.87, speed: 1.15 };
    const LOOK = [
        { size: 0.99, shirt: '#46536b' }, { size: 0.94, slim: 1, long: true, shirt: '#ffffff', pants: '#ff7eb3', skirt: 1 },
        { ...old, size: 0.93, hair: GRAY, bald: 1, glasses: 1, cane: 1, shirt: '#8e939b', pants: '#3a3f4b' }, { ...old, size: 0.87, slim: 1, hair: SILVER, bun: 1, shirt: '#ff7eb3', pants: '#5d6a80', skirt: 1 },
        { size: 0.93, slim: 1, bob: 1, shirt: '#3ccfd3', pants: '#1d1d1f', kid: { slim: 1, tail: 1, shirt: '#ff7eb3', pants: '#ffffff', skirt: 1, pack: '#3ccfd3' } }, { size: 1, beard: 1, shirt: '#e4e6ea', pants: '#3a3f4b', kid: { cap: '#3ccfd3', shirt: '#ffffff', pants: '#46536b', shorts: 1, pack: '#1d1d1f' } },
        { ...teen, slim: 1, tail: 1, shirt: '#ffffff', pants: '#46536b', skirt: 1, pack: '#ff7eb3' }, { ...teen, size: 0.91, cap: '#1d1d1f', shirt: '#3ccfd3', pants: '#5d6a80', pack: '#1d1d1f' },
        { size: 0.97, belly: 1, glasses: 1, hair: '#55565c', shirt: '#ffffff', pants: '#1d1d1f', speed: 0.9 }, { size: 0.91, belly: 1, curl: 1, hair: '#4a352a', shirt: '#5c6470', pants: '#1d1d1f', speed: 0.88 },
        { ...old, size: 0.89, slim: 1, hair: GRAY, curl: 1, glasses: 1, cane: 1, shirt: '#e4e6ea', pants: '#46536b' }, { ...old, size: 0.95, hair: SILVER, cap: '#46536b', beard: 1, shirt: '#3a3f4b', pants: '#8e939b', speed: 0.76 },
        { size: 0.95, slim: 1, bun: 1, hair: '#1a1a1c', shirt: '#1d1d1f', pants: '#c9ccd2' }, { size: 1.01, shirt: '#1d1d1f', pants: '#5d6a80', glasses: 1 },
        { size: 0.94, slim: 1, long: true, hair: '#6e4c35', glasses: 1, shirt: '#46536b', pants: '#c9ccd2', kid: { bob: 1, slim: 1, shirt: '#3ccfd3', pants: '#1d1d1f', shorts: 1 } }, { size: 0.98, belly: 1, beard: 1, hair: '#2a2320', shirt: '#ff7eb3', pants: '#1d1d1f' }
    ];
    // 每個時段出現哪些人（擁有者 2026-12-25）：上班族 w、學生 s、一般民眾 g 的比例和同時在外面走的人數。早上上班族和學生多；中午上班族和一般民眾；放學時學生多；接著下班的上班族；晚上一般民眾多一點；深夜很少人。假日學生和上班族少
    const ROLE = ['w', 'w', 'g', 'g', 'g', 'g', 's', 's', 'w', 'g', 'g', 'g', 'w', 'w', 'g', 'w'];   // 上面 16 種人的身分
    LOOK.forEach((o, i) => { o.role = ROLE[i]; });
    LOOK.push({ size: 1, role: 'w', slim: 1, shirt: '#e4e6ea', pants: '#1d1d1f', case: '#1d1d1f' }, { size: 0.95, role: 'w', slim: 1, tail: 1, shirt: '#8e939b', pants: '#1d1d1f', skirt: 1, case: '#46536b' }, { size: 0.99, role: 'w', shirt: '#3a3f4b', pants: '#3a3f4b', glasses: 1, case: '#1d1d1f' },
        { ...teen, role: 's', slim: 1, bob: 1, shirt: '#ffffff', pants: '#1d1d1f', skirt: 1, pack: '#46536b' }, { ...teen, role: 's', size: 0.9, shirt: '#ffffff', pants: '#46536b', glasses: 1, pack: '#1d1d1f' }, { ...teen, role: 's', size: 0.89, slim: 1, long: true, shirt: '#ffffff', pants: '#46536b', skirt: 1, pack: '#3ccfd3' }, { ...teen, role: 's', size: 0.92, shirt: '#ffffff', pants: '#1d1d1f', shorts: 1, pack: '#8e939b' }, { ...teen, role: 's', size: 0.86, bun: 1, slim: 1, shirt: '#ffffff', pants: '#5d6a80', pack: '#ff7eb3' });
    LOOK.forEach(o => { if (o.role === 'w' && !o.case && !o.long) o.case = '#1d1d1f'; });
    function mixNow() {
        const n = new Date(window.cafeSky().now + 288e5), h = n.getUTCHours() + n.getUTCMinutes() / 60, off = n.getUTCDay() % 6 === 0;
        const all = open ? 3 + 9 * busy('shop') : 0, [w, s, g] = h < 6 || h >= 23 ? [25, 0, 75] : off ? [15, 20, 65] : h < 9.5 ? [48, 36, 16] : h < 11 ? [20, 5, 75] : h < 14 ? [50, 5, 45] : h < 16 ? [20, 10, 70] : h < 17.5 ? [22, 45, 33] : h < 20 ? [55, 20, 25] : [35, 15, 50]; return { w: w * all / 100, s: s * all / 100, g: g * all / 100 };
    }
    // 走到很遠的地方才換人：照現在的比例，最缺哪種身分就讓那種人走進來，多的先休息（rest）
    function balance(p) {
        const want = mixNow(), have = { w: 0, s: 0, g: 0 }; guests.forEach(q => { if (!q.parent && !q.rest && q !== p) have[q.role]++; });
        const lack = Object.keys(want).map(k => [want[k] - have[k], k]).sort((a, b) => b[0] - a[0])[0]; if (lack[0] < 0.5) return null; if (p && p.role === lack[1]) return p;
        const pool = guests.filter(q => !q.parent && q.rest && !q.trip && q.role === lack[1]); return pool.length ? pick(pool) : p && want[p.role] - have[p.role] >= 0.5 ? p : null;
    }
    const enter = (p, e) => { p.rest = false; if (p.kid) p.kid.rest = false; p.at = e; p.from = null; p.done = false; p.stroll = undefined; p.carry = false; p.root.position.set(NODE[e][0], 0.1, NODE[e][1]); if (p.kid) p.kid.root.position.copy(p.root.position); };
    const born = (o, i, e) => {
        const p = person({ hair: HAIR[(i * 5) % 4], skin: SKIN[(i * 7) % 4], pants: PANTS[(i * 3 + 1) % 4], sleeve: i % 3 ? o.shirt : null, ...o, guest: true, cake: CAKE[i % 3], umbrella: ['#1d1d1f', '#3ccfd3', '#ffffff', '#ff7eb3'][i % 4] });
        Object.assign(p, { todo: [], at: e, from: null, side: 0.3 + Math.random() * 0.4, look: o, speed: (o.speed || 1) * (0.95 + Math.random() * 0.25), lean: o.lean || 0, role: o.role, rest: false,  beat: Math.random() * 6, yaw: 0, sitting: 0, slow: 1, pace: 0, hold: 0, open: 0, plate: 0 }); p.tall = o.size; p.root.scale.setScalar(o.size); return p;
    };
    const guests = LOOK.flatMap((o, i) => {
        const e = pick(['A', 'S', 't1', 't3', 'E1', 'R3', 'R9', 'R14']), p = born(o, i, e); p.root.position.set(NODE[e][0], 0.1, NODE[e][1]); if (e[0] === 'R') p.stroll = true; if (!o.kid) return [p];
        const k = born({ size: i % 2 ? 0.66 : 0.6, big: 1.28, ...o.kid }, i, e); k.parent = p; p.kid = k; k.root.position.copy(p.root.position); return [p, k];
    });
    { const want = mixNow(); guests.filter(p => !p.parent).sort(() => Math.random() - 0.5).forEach(p => { if (want[p.role] >= 0.5) want[p.role]--; else { p.rest = true; if (p.kid) p.kid.rest = true; } }); }   // 一打開就是現在這個時段的比例
    /* 開車來的客人（擁有者 2026-12-26：橋對岸設停車場）：車從山洞開出來、停好，人下車走到店裡；吃完走回來、倒車、開進山洞離開。一次只有一台車在動，有人在停車場走的時候車會等 */
    const lot = BAYS.map((x, i) => ({ x, i, state: '', who: null })); let mover = null, rides = null, beam = null, nextCar = 6; const WAYIN = alps.VISIT, walking = () => guests.some(p => p.lotWalk && !p.rest);
    const track = (bay, out) => {   // 走的路線：每個點 [x, y, z]，turn 之前是倒車
        const l = [], { C, way, a } = WAYIN, x = bay.x, arc = s => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * PI / 2; return [x + s * 4 * (1 - Math.sin(t)), 0.07, 35.2 - 4 * (1 - Math.cos(t))]; }), road = []; for (let i = a + 5; i >= (x < -31 ? 2 : 0); i--) { const o = 0.8; road.push([C[i].x - Math.sin(way[i]) * o, C[i].y + 0.01, C[i].z + Math.cos(way[i]) * o]); }
        const dock = [[x, 0.07, 30.5], [x, 0.07, 29.65]]; if (!out) l.push(...road, ...arc(-1), ...dock); else l.push(...[...dock].reverse(), ...[...arc(1)].reverse(), [60,0.07,35.2]); const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][2] - l[i - 1][2])); const j = l.findIndex(p => p[0] >= 0);
        const crossing = j > 0 ? d[j-1] - l[j-1][0] : Infinity;
        return { l, d, crossing, len: d[d.length - 1], back: out ? d[10] : 0 };
    };
    const seatCar = (bay, x, y, z, turn, size = 1) => { if (!rides || !rides[bay.i]) return; obj.rotation.set(0, turn, 0); obj.position.set(x, y, z); obj.scale.setScalar(size); obj.updateMatrix(); rides[bay.i].set(0, obj.matrix); };
    const settle = () => lot.forEach(b => { if (!mover || mover.bay !== b) seatCar(b, b.x, 0.07, 29.65, PI / 2, b.state ? 1 : 0.0001); });
    function drivesOff(p) { const b = p.car; p.todo.push(...[...walkFor(b.x)].reverse().slice(0, -1).map(([x, z]) => go(x, z)), { hold: () => !mover && (p.lotWalk = true) }, go(Math.sign(b.x)*14.9, 32.9), go(b.x - Math.sign(b.x)*1.25, 32.9), go(b.x - Math.sign(b.x)*1.25, 30.6), { run() { p.lotWalk = false; p.car = null; p.at = 'E1'; p.from = null; p.done = false; p.rest = true; if (p.kid) p.kid.rest = true; b.state = 'off'; } }); }
    // 公車月台班次與客人搭公車上下車動畫（沿用 traffic2.glb 的低底盤市區公車，零額外模型負擔）
    let busMesh = null, busLamp = null; const busWait = [], bus = { state: 'idle', x: -58, v: 0, stay: 0, timer: 14, dropped: false };
    function boardBus(p) {
        const slot = [0, 1, 2].find(i => !busWait.some(q => q.slot === i)); p.slot = slot; busWait.push(p); p.onBus = true;   // 先過馬路的人不能擋到公車：公車快到就在橋頭等
        p.todo.push(go(0, 10), go(0, 27), go(0, 30.2), { hold: () => !passing() }, go(0, 35.2), go(2.2, 38.0), go(7.2 + slot * 1.45, 38.0), { hold: () => bus.state === 'dwell' && bus.stay > 4.5 }, go(9.6, 36.8), { run() { p.onBus = false; p.at = 'E1'; p.from = null; p.done = false; p.rest = true; if (p.kid) p.kid.rest = true; busWait.splice(busWait.indexOf(p), 1); } });   // 上車後從遠處重新算，不然會馬上又被排進等車名單，三個位子很快塞滿
    }
    const passing = () => bus.state === 'in' && bus.x > -20 && bus.x < 7;   // 公車正要通過斑馬線
    function busService(dt) {
        if (!busMesh || calm) return;
        const hide = () => { obj.position.set(-900, -900, 0); obj.scale.setScalar(0.0001); obj.updateMatrix(); busMesh.set(0, obj.matrix); if (busLamp) busLamp.visible = false; };
        if (bus.state === 'idle') {
            hide(); bus.timer -= dt;
            if (bus.timer <= 0 && (open || busWait.length) && !mover && !walking()) { bus.state = 'in'; bus.x = -56; bus.v = 6.5; bus.dropped = false; }
            return;
        }
        const crossingBusy = guests.some(p => !p.rest && Math.abs(p.root.position.x) < 3.8 && Math.abs(p.root.position.z - 35.3) < 4.5);
        if (bus.state === 'in') {
            const stopX = 9.6, dist = stopX - bus.x;
            const yieldCross = bus.x < -6.8 && crossingBusy;   // 車頭在車身中心前面 4.6 公尺，要停在斑馬線外
            const want = Math.min(7.2, Math.max(0.4, dist * 0.48), yieldCross ? Math.max(0, (-7.2 - bus.x) * 0.8) : 9);
            bus.v += Math.max(-4.5 * dt, Math.min(2.2 * dt, want - bus.v)); bus.x += bus.v * dt;
            if (dist < 0.08) { bus.x = stopX; bus.v = 0; bus.state = 'dwell'; bus.stay = 9.0; }
        } else if (bus.state === 'dwell') {
            bus.stay -= dt;
            if (!bus.dropped && bus.stay < 7.5 && open) {
                bus.dropped = true;
                const q = balance(null);
                if (q && q.rest) {
                    enter(q, 'S'); q.done = false; q.todo.length = 0; q.root.position.set(10.0, 0.26, 37.3);
                    if (q.kid) q.kid.root.position.set(10.4, 0.26, 37.6);
                    q.todo.push(go(3.5, 38.0), go(0.4, 35.2), go(0, 27), go(0, 10), go(...NODE.S));
                }
            }
            if (bus.stay <= 0) { bus.state = 'out'; bus.v = 0; }
        } else if (bus.state === 'out') {
            bus.v = Math.min(8.5, bus.v + 2.4 * dt); bus.x += bus.v * dt;
            if (bus.x > 58) { bus.state = 'idle'; bus.timer = 32 + Math.random() * 14; hide(); return; }
        }
        obj.position.set(bus.x, 0.07, 35.35); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1.0); obj.updateMatrix();
        busMesh.set(0, obj.matrix);
        if (busLamp) { busLamp.visible = !daylight; busLamp.position.set(bus.x, 0.07, 35.35); busLamp.rotation.y = 0; }
    }
    function visitors(dt) {
        if (calm || !rides) return; nextCar -= dt;
        if (!mover && !walking() && bus.state === 'idle') {
            const off = lot.find(b => b.state === 'off'), free = lot.filter(b => !b.state);
            if (off) mover = { bay: off, way: track(off, true), s: 0, v: 0, out: true };
            else if (nextCar < 0 && byCar()) { nextCar = 9 + Math.random() * 14; const q = balance(null); if (q && q.rest) { q.trip = true; const b = pick(free); b.state = 'come'; mover = { bay: b, way: track(b, false), s: 0, v: 5, who: q }; } }
        }
        if (!mover) { beam.visible = false; return; }
        // 只在斑馬線前停讓，已過線的車繼續駛入右側山洞。
        if ((mover.out && mover.bay.x < 0 && mover.s >= mover.way.back) || (!mover.out && mover.bay.x > 0)) {
            const carX = mover.s - mover.way.crossing;
            if (carX > -7 && carX < -5 && guests.some(p => !p.rest && Math.abs(p.root.position.x)<4 && Math.abs(p.root.position.z-35.2)<5)) { mover.v=0; return; }
        }
        const m = mover, { l, d, len, back } = m.way, left = len - m.s, slow = m.out && m.s < back; m.v += Math.max(-4 * dt, Math.min(1.8 * dt, (slow ? Math.min(1.3, 0.25 + 1.2 * (back - m.s)) : m.out ? 5.5 : Math.min(5.5, 0.25 + 0.42 * left)) - m.v)); if (slow && back - m.s < 0.05) { m.s = back; m.v = 0; m.wait = (m.wait || 0) + dt; if (m.wait > 0.7) m.s += 0.02; } else m.s += m.v * dt;
        let i = 1; while (i < d.length - 1 && d[i] < m.s) i++; const f = Math.min(1, (m.s - d[i - 1]) / (d[i] - d[i - 1])), p = l[i - 1], q = l[i], u = Math.max(0, m.s - 1.3), w = Math.min(len, m.s + 1.3), pt = v => { let j = 1; while (j < d.length - 1 && d[j] < v) j++; const k = (v - d[j - 1]) / (d[j] - d[j - 1]); return [l[j - 1][0] + (l[j][0] - l[j - 1][0]) * k, l[j - 1][2] + (l[j][2] - l[j - 1][2]) * k]; }, cap = v => m.out ? (m.s < back ? Math.min(v, back) : Math.max(v, back)) : v, A = pt(cap(u)), B = pt(cap(w));
        let a = Math.atan2(B[1] - A[1], B[0] - A[0]); if (slow) a += PI; const goal = -a; m.turn = m.turn === undefined ? goal : turnTo(m.turn, goal, Math.min(1, dt * 7)); const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, z = p[2] + (q[2] - p[2]) * f; seatCar(m.bay, x, y, z, m.turn);
        beam.visible = !daylight; beam.position.set(x, y, z); beam.rotation.y = m.turn;
        if (m.s >= len - 0.03) {
            mover = null; beam.visible = false; if (m.out) { m.bay.state = ''; settle(); return; } m.bay.state = 'here'; settle(); const g = m.who; g.trip = false; enter(g, 'S'); g.car = m.bay; g.todo.length = 0; g.sitting = 0; g.root.position.set(m.bay.x - Math.sign(m.bay.x)*1.25, 0.1, 30.4); if (g.kid) g.kid.root.position.set(m.bay.x - Math.sign(m.bay.x)*1.25, 0.1, 31); g.lotWalk = true;
            g.todo.push(go(m.bay.x - Math.sign(m.bay.x)*1.25, 32.9), go(Math.sign(m.bay.x)*14.9, 32.9), { run() { g.lotWalk = false; } }, ...walkFor(m.bay.x).slice(1).map(([x, z]) => go(x, z)), go(...NODE.S));
        }
    }
    function shower() { if (wet > 0.04) OUT.forEach(s => { if (s.who && s.who.todo[0] && s.who.todo[0].seat === s) s.who.todo[0].time = Math.min(s.who.todo[0].time, 2.5); }); }   // 下雨了：外面的客人收一收離開
    const byCar = () => open && rides && !calm && lot.some(b => !b.state) && lot.filter(b => b.state).length < Math.round(4.6 * busy('shop'));   // 還有車位、這個時段該有車：下一位客人開車來
    let muster = 0; const recruit = dt => { muster += dt; if (muster < 2.5) return; muster = 0; if (byCar() && nextCar < 6) return; const q = balance(null); if (q && q.rest) enter(q, 'E1'); };   // 時段換了、人不夠時從遠處補進來
    if (open) guests.filter(p => !p.rest && !p.parent && !p.kid).slice(0, Math.round(5 * eager())).map((p, i) => [p, [0, 6, 3, 9, 4][i]]).forEach(([p, s]) => { const q = SEAT[s]; p.at = 'S'; q.who = p; p.root.position.set(q.x, 0.12, q.z); sit(p, q); p.todo.splice(0, 1 + q.way.length); if (/[?&]trash=1/.test(location.search)) p.todo[0].time = 42 + s; p.todo.push(go(-0.6, 0.45), go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; p.stroll = Math.random() < 0.4; } }); });

    if (open) { guests.filter(p => p.todo.length && !p.kid && !p.parent).slice(0, Math.round(4.6 * busy('shop'))).forEach((p, i) => { p.car = lot[i]; lot[i].state = 'here'; });
        guests.filter(p => !p.rest && !p.parent && !p.kid && !p.todo.length).slice(0, 3).forEach((p, i) => { const s = OUT[[0, 1, 5][i]], back = [...s.way.map(([x, z]) => go(x, z))].reverse(); s.who = p; p.at = 'S'; p.root.position.set(s.x, 0.12, s.z); p.todo.push({ seat: s, time: 50 + 20 * i }, { run() { s.who = null; } }, ...back, go(3, 7.2), { run() { p.at = 'S'; p.from = null; p.done = true; p.stroll = Math.random() < 0.3; } }); }); }

    /* 坐著的時候：吃幾口、做一下別的事、再回來吃。同桌對面有人比較常聊天，一個人就用手機、筆電或看書；帶筆電來的人大多是上班族和學生 */
    const MATE = new Map([...SEAT.map(s => [s, SEAT.find(q => q !== s && q.z === s.z && Math.sign(q.x) === Math.sign(s.x))]), ...OUT.map((s, i) => [s, OUT[i ^ 1]])]), KEEP = { phone: 0, laptop: 0, book: 0, chat: 0 };
    function pastime(p, seat, dt) {
        if (!p.act) { const r = Math.random(); p.act = { ...KEEP, now: 'eat', left: 5 + Math.random() * 8, love: r < 0.42 ? 'phone' : r < (p.role === 'g' ? 0.52 : 0.78) ? 'laptop' : 'book' }; }
        const a = p.act, mate = MATE.get(seat).who, near = mate && mate.sitting > 0.9 ? mate : null; a.left -= dt;
        if (a.now === 'chat' && !near) a.left = 0;
        if (a.left <= 0) {
            if (a.now !== 'eat') { a.now = 'eat'; a.left = 6 + Math.random() * 7; }
            else if (near && near.act && Math.random() < 0.6) { a.now = near.act.now = 'chat'; a.left = near.act.left = 10 + Math.random() * 10; a.first = 1; near.act.first = 0; }   // 兩個人一起開始聊
            else { a.now = a.love; a.left = 14 + Math.random() * 16; }
        }
        return a;
    }
    const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, ease = (v, to, dt, s = 5) => calm ? to : v + (to - v) * Math.min(1, dt * s);
    function pose(p, v, a, b) {   // 四種樣子的手和頭；v＝每一種現在的程度 0～1，慢慢換
        const small = k => Math.max(0.0001, k), to = (g, x, k) => { g.rotation.x += (x - g.rotation.x) * k; }, beat = clock + p.beat; p.phone.scale.setScalar(small(v.phone)); p.laptop.scale.setScalar(small(v.laptop)); p.book.scale.setScalar(small(v.book)); p.meal.position.x += (0.3 * Math.max(v.laptop, v.book) - p.meal.position.x) * (p.sitting > 0.5 ? 1 : 0);
        if (v.phone > 0.01) { to(b.sh, -0.85, v.phone); to(b.el, -1.15 + 0.05 * Math.sin(beat * 2.2), v.phone); to(a.sh, -0.6, v.phone); to(p.head, 0.36, v.phone); }
        if (v.laptop > 0.01) { const t = Math.sin(beat * 0.7) > -0.3 ? 0.05 : 0; to(a.sh, -0.72 + t * Math.sin(beat * 11), v.laptop); to(b.sh, -0.72 - t * Math.sin(beat * 13), v.laptop); to(a.el, -0.75, v.laptop); to(b.el, -0.75, v.laptop); to(p.head, 0.2, v.laptop); }
        if (v.book > 0.01) { const flip = Math.max(0, Math.sin(beat * 0.55) - 0.93) * 6; to(a.sh, -0.78, v.book); to(b.sh, -0.78 - flip, v.book); to(a.el, -0.95, v.book); to(b.el, -0.95 + flip, v.book); to(p.head, 0.34, v.book); }
        if (v.chat > 0.01) { const mine = Math.sin(clock * 0.8) > 0 === !!p.act.first, m = mine ? 1 : 0; to(b.sh, -0.7 - m * (0.25 + 0.2 * Math.sin(beat * 3.1)), v.chat); to(b.el, -0.7 - m * 0.35 * (1 + Math.sin(beat * 2.3)), v.chat); to(a.sh, -0.55, v.chat); to(p.head, m ? 0.04 * Math.sin(beat * 4) : 0.07 * Math.max(0, Math.sin(beat * 3)), v.chat); }
        p.head.rotation.y = v.chat * 0.12 * Math.sin(beat * 0.9);
    }
    function act(p, dt) {
        if (p.rest) { p.root.scale.setScalar(0.0001); return; } p.root.scale.setScalar(p.tall);
        const r = p.root.position; let s = p.parent ? {} : p.todo[0], face = p.yaw, pace = 0, seat = 0;
        if (p.parent) {   // 小孩：在路上走大人旁邊，進店走大人後面
            const m = p.parent, o = m.root.position, inn = o.z < 6.2 && Math.abs(o.x) < 6.2, b = inn ? 0.62 : 0.12, h = inn ? 0 : 0.52, x = o.x - Math.sin(m.yaw) * b + Math.cos(m.yaw) * h, z = o.z - Math.cos(m.yaw) * b - Math.sin(m.yaw) * h, dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz);
            if (d > 4) { r.x = x; r.z = z; } else if (d > (p.moving ? 0.04 : 0.22)) { const v = Math.min(m.pace + d * 1.6, 2.2), k = Math.min(d, v * dt); r.x += dx / d * k; r.z += dz / d * k; pace = v; p.moving = true; face = m.pace && d < 0.4 ? m.yaw : Math.atan2(dx, dz); } else { p.moving = false; face = m.yaw; }
        } else while (!s || s.run) { if (s) { s.run(); p.todo.shift(); } else street(p); s = p.todo[0]; }
        const walk = (x, z, fast) => {
            const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d < 0.06) return true; let v = fast ? Math.max(1.22, p.speed * 1.3) : p.speed;
            for (const q of guests) if (q !== p && q !== p.kid && !q.sitting && !q.rest) { const ax = q.root.position.x - r.x, az = q.root.position.z - r.z, f = (ax * dx + az * dz) / d; if (f > 0 && f < 0.85 && Math.abs(ax * dz - az * dx) / d < 0.3 && Math.cos(q.yaw - Math.atan2(dx, dz)) > 0.3) v = Math.min(v, q.pace * 0.9); }   // 前面有同方向的人就慢下來
            if (v < 0.05) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 3) v = p.speed; } else p.stuck = 0;   // 卡住太久就直接走
            const m = Math.min(d, v * dt); r.x += dx / d * m; r.z += dz / d * m; face = Math.atan2(dx, dz); pace = v; return d - m < 0.06;
        };
        if (p.parent) { /* 已經走好了 */ } else if (s.x !== undefined) { if (walk(s.x, s.z, s.fast)) p.todo.shift(); }
        else if (s.line) { const i = queue.indexOf(p); if (walk(LINE[i], -0.3)) { face = PI; if (!i) { p.pay = (p.pay || 0) + dt; if (p.pay > 6.5) { p.pay = 0; queue.shift(); p.todo.shift(); } } } }
        else if (s.seat) { if (walk(s.seat.x, s.seat.z)) { face = s.seat.face; seat = 1; pastime(p, s.seat, dt); s.time -= dt; if (s.time <= 0) p.todo.shift(); } }
        else if (s.hold) { if (s.hold()) p.todo.shift(); }
        else if (s.stand) { face = s.face; s.stand -= dt; if (s.stand <= 0) p.todo.shift(); }
        else if (s.hall) { const l = wait[s.hall]; if (!l.includes(p)) l.push(p); const i = l.indexOf(p); if (walk(...SPOT[s.hall](i))) { face = PI; if (!i && !room[s.hall]) { room[s.hall] = p; l.shift(); p.todo.shift(); } } }
        p.pace = pace; p.yaw = turnTo(p.yaw, face, Math.min(1, dt * 8)); p.root.rotation.y = p.yaw; p.sitting = seat ? Math.min(1, p.sitting + dt * 3) : Math.max(0, p.sitting - dt * 4);
        // 姿勢
        p.beat += pace * dt * 6.2; const w = pace ? Math.sin(p.beat) : 0, [L, R] = p.legs, [a, b] = p.arms, q = p.sitting;
        L.hip.rotation.x = 0.45 * w * (1 - q) - PI / 2 * q; R.hip.rotation.x = -0.45 * w * (1 - q) - PI / 2 * q; L.knee.rotation.x = Math.max(0, -w) * 0.5 + PI / 2 * q; R.knee.rotation.x = Math.max(0, w) * 0.5 + PI / 2 * q;
        const wash = s && s.wash, inShop = r.z < 4.3 && r.z > -8.2 && Math.abs(r.x) < 7.1, out = r.z > 9.4 || Math.abs(r.x) > 11.9;
        if (out) { if (!p.step || Math.hypot(r.x - p.step[0], r.z - p.step[1]) > 0.3) p.step = [r.x, r.z, alps.foot(r.x, r.z) + 0.02]; } p.high = ease(p.high ?? 0.1, out ? (r.z < 9.4 && Math.abs(r.x) < 27 ? 0.12 : p.step[2]) : inShop ? 0.12 : 0.1, dt, 8); r.y = p.high + Math.abs(w) * 0.025 - 0.13 * q;
        const sheltered = r.z < 5.6 && r.z > -8.2 && Math.abs(r.x) < 7.1; p.hold = ease(p.hold, p.carry ? 1 : 0, dt); p.open = ease(p.open, wet > 0.03 && !sheltered ? 1 : 0, dt, 4); p.plate = ease(p.plate, q > 0.9 || p.tray ? 1 : 0, dt, 6); p.serve = ease(p.serve || 0, p.tray && q < 0.1 ? 1 : 0, dt, 6); p.meal.position.set(0, 0.14 * p.serve, -0.2 * p.serve); p.meal.children[1].scale.setScalar(p.tray ? 0.0001 : 1);
        [[p.bag, p.hold], [p.umbrella, p.open], [p.meal, p.plate]].forEach(([g, v]) => g.scale.setScalar(Math.max(0.0001, v)));
        const do_ = p.act, idle = {}; if (do_) { for (const k in KEEP) idle[k] = do_[k] = ease(do_[k], q > 0.9 && do_.now === k ? 1 : 0, dt, 5); } const busyHand = do_ ? Math.max(idle.phone, idle.laptop, idle.book, idle.chat) : 0, bite = q * (1 - busyHand) * Math.max(0, Math.sin(p.beat + clock * 0.9)); a.sh.rotation.x = -0.4 * w * (1 - p.hold) - 0.55 * q; a.el.rotation.x = (pace ? -0.25 : 0) * (1 - p.hold) - 0.5 * q;
        b.sh.rotation.x = 0.4 * w * (1 - p.open) - 0.9 * p.open - q * (0.6 + bite * 0.5); b.el.rotation.x = -1.3 * p.open - q * (0.6 + bite * 1.2) - (s.line && !pace ? 0.5 : 0); p.head.rotation.x = q * (0.18 - bite * 0.12) + (s.line && !pace ? 0.15 : 0) - p.lean * 0.7; p.body.rotation.x = p.lean; if (p.root.userData.case) p.root.userData.case.scale.setScalar(q > 0.1 || p.open > 0.1 ? 0.0001 : 1); if (p.serve > 0.01 || wash) { const v = wash ? 1 : p.serve, m = wash ? Math.sin(clock * 7) * 0.08 : 0; a.sh.rotation.x += (-0.75 + m - a.sh.rotation.x) * v; b.sh.rotation.x += (-0.75 - m - b.sh.rotation.x) * v; a.el.rotation.x += (-0.6 - a.el.rotation.x) * v; b.el.rotation.x += (-0.6 - b.el.rotation.x) * v; if (wash) p.head.rotation.x = 0.25; } if (do_ && p.phone) pose(p, idle, a, b); if (p.cane) p.cane.scale.setScalar(p.serve > 0.05 || p.open > 0.1 || q > 0.1 ? 0.0001 : 1);
    }

    /* 店員（擁有者 2026-12-25：一樓女生、二樓男生）。一樓櫃台的女生：有客人就先拿蛋糕、再去收銀台；沒客人就煮咖啡、整理蛋糕櫃 */
    const baker = person({ shirt: '#ffffff', sleeve: '#ffffff', apron: '#ff7eb3', pants: '#1d1d1f', hair: '#3a2a22', long: true }); baker.root.scale.setScalar(0.97); baker.root.position.set(1.4, 0.12, -2.05); baker.yaw = 0; baker.beat = 0;
    function serve(dt) {
        baker.root.scale.setScalar(open || !empty() ? 0.97 : 0.0001); const r = baker.root.position, first = queue[0], waiting = first && first.todo[0].line && first.root.position.x < 0.35, [job, x, z] = waiting ? first.pay < 2.8 ? ['cake', 1.7, -2.05] : ['till', -0.3, -2.05] : clock % 18 < 9 ? ['mix', -1.35, -2.72] : ['cake', 2.6, -2.05];
        const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz), move = d > 0.05, m = Math.min(d, 1.5 * dt); if (move) { r.x += dx / d * m; r.z += dz / d * m; baker.beat += dt * 9; }
        baker.yaw = turnTo(baker.yaw, move ? Math.atan2(dx, dz) : job === 'mix' ? PI : 0, Math.min(1, dt * 8)); baker.root.rotation.y = baker.yaw;
        const w = move ? Math.sin(baker.beat) : 0, h = Math.sin(clock * 5), [A, B] = baker.arms, [L, R] = baker.legs; L.hip.rotation.x = 0.4 * w; R.hip.rotation.x = -0.4 * w; r.y = 0.12 + Math.abs(w) * 0.02;
        A.sh.rotation.x = move ? -0.4 * w : -0.75 + (job === 'mix' ? 0 : h * 0.08); B.sh.rotation.x = move ? 0.4 * w : -0.75 + (job === 'mix' ? h * 0.12 : -h * 0.08); A.el.rotation.x = B.el.rotation.x = move ? -0.25 : -0.65; baker.head.rotation.set(move ? 0 : 0.17, move ? 0 : Math.sin(clock) * 0.2, 0);
    }
    /* 照著固定路線工作的店員（二樓的男生）：steps＝[x, z, 停幾秒, 面向, 做什麼]。貓、狗、掃地機器人擁有者 2026-12-25 看過後都刪掉了 */
    function worker(look, size, y, steps) {
        const p = person(look); p.root.scale.setScalar(size); p.root.position.set(steps[0][0], y, steps[0][1]); Object.assign(p, { i: 0, left: steps[0][2] || 0, yaw: steps[0][3] || 0, beat: 0, sitting: 0, job: '' });
        p.work = dt => {
            const r = p.root.position; let s = steps[p.i], face = p.yaw; const dx = s[0] - r.x, dz = s[1] - r.z, d = Math.hypot(dx, dz), move = d > 0.03 && p.sitting < 0.1;
            if (d > 0.03) { if (move) { const m = Math.min(d, 1.05 * dt); r.x += dx / d * m; r.z += dz / d * m; face = Math.atan2(dx, dz); p.beat += dt * 7.5; } p.job = 'walk'; }
            else { p.job = s[4] || ''; if (s[3] !== undefined) face = s[3]; p.left -= dt; if (p.left <= 0) { p.i = (p.i + 1) % steps.length; p.left = steps[p.i][2] || 0; } }
            const sit = p.job === 'type'; p.sitting = Math.max(0, Math.min(1, p.sitting + (sit ? 3 : -4) * dt)); if (calm && sit) p.sitting = 1;
            p.yaw = turnTo(p.yaw, face, Math.min(1, dt * 8)); p.root.rotation.y = p.yaw;
            const w = move ? Math.sin(p.beat) : 0, h = Math.sin(clock * 5), slow = Math.sin(clock * 0.9), q = p.sitting, [A, B] = p.arms, [L, R] = p.legs; r.y = y + Math.abs(w) * 0.02 - 0.13 * q;
            L.hip.rotation.x = 0.4 * w - PI / 2 * q; R.hip.rotation.x = -0.4 * w - PI / 2 * q; L.knee.rotation.x = R.knee.rotation.x = PI / 2 * q; p.body.rotation.y = 0;
            A.sh.rotation.set(-0.4 * w - (move ? 0 : 0.75) + (p.job === 'type' ? h * 0.03 : 0), 0, -0.08); B.sh.rotation.set(0.4 * w - (move ? 0 : 0.75) - (p.job === 'make' ? h * 0.1 : 0), 0, 0.08); A.el.rotation.x = B.el.rotation.x = move ? -0.25 : -0.6; p.head.rotation.set(move ? 0 : 0.14, move ? 0 : slow * 0.2, 0);
            if (p.job === 'taste') { const eat = Math.max(0, slow); B.sh.rotation.x = -0.6 - eat * 0.5; B.el.rotation.x = -0.6 - eat * 1.2; }
        };
        return p;
    }
    /* ── 進貨：貨車從後面的林間道路開進來、停在房子右後方的卸貨車位，再往前開走，沒有倒車。不停在車庫、逃生門、電梯和側門的正前方（擁有者 2026-12-25：停車庫前面會擋動線） ──
       送貨員（擁有者 2026-12-25）：抱著箱子搭電梯上二樓，放進走廊牆邊的金屬收納櫃，再搭電梯下來離開。秒數從車停好開始算；電梯的門和升降在 scene.js 的 ride()，照 LIFT 的秒數走 */
    const DOCK = { in: 20, stay: 41, out: 20, gap: 14 }, ROUND = DOCK.in + DOCK.stay + DOCK.out + DOCK.gap, LX = 6, LIFT = { up: 9.2, down: 26 }, PUT = 19.4;
    const TRIP = [[[1, 8.4], [[8.5, -13.5], [7.3, -12.2], [LX, -12.2], [LX, -10.5]]], [[13.9, 18.6], [[LX, -10.5], [LX, -5.95], [1.12, -5.95], [1.12, -5.52]]], [[20.3, 25], [[1.12, -5.52], [1.12, -5.95], [LX, -5.95], [LX, -10.5]]], [[30.4, 37.8], [[LX, -10.5], [LX, -12.2], [7.3, -12.2], [8.5, -13.5]]]];
    let trip = null, sent = true, told = false;   // 晚上山路封起來比賽，貨車和垃圾車只在白天出車
    function supply(t) {   // 貨車現在在哪裡
        const turn = Math.floor((t + 18) / ROUND); if (turn !== trip) { trip = turn; sent = daylight; } const k = !sent || (!open && turn > shut) || turn <= hush ? ROUND - 1 : calm ? DOCK.in + 5 : (t + 18) % ROUND, a = 1 - Math.min(1, k / DOCK.in), b = Math.max(0, (k - DOCK.in - DOCK.stay) / DOCK.out), x = k > ROUND - DOCK.gap ? 400 : -168 * Math.pow(a, 1.9) + 168 * Math.pow(b, 1.9);
        const at = x => { const s = Math.max(0, Math.min(1, (Math.abs(x) - 1.5) / 11)); return -13.5 - 1.2 * s * s * (3 - 2 * s); }; return { x: x + 11, z: at(x), turn: -Math.atan2(at(x + 0.1) - at(x - 0.1), 0.2), stay: k - DOCK.in, busy: k > DOCK.in && k < DOCK.in + DOCK.stay, put: k > DOCK.in + PUT };
    }
    const porter = person({ shirt: '#3ccfd3', pants: '#1d1d1f', hair: '#2a2320' }), load = new T.Group(); porter.root.add(load); for (const [g, c, y] of [[G('Box', 0.5, 0.36, 0.4), '#c8a374', 1.12], [G('Box', 0.06, 0.364, 0.404), '#e6d6b8', 1.12]]) { const m = new T.Object3D(); m.position.set(0, y, 0.42); load.add(m); porter.parts.push({ m, geo: g, color: c }); }
    const spot = { y: 0.12, low: false };   // 電梯現在的高度、是不是在看一樓（二樓那段就不畫）
    function haul(t) {
        const s = supply(t), k = s.stay, leg = TRIP.findIndex(([[a, b]]) => k >= a && k < b), show = s.busy && k > TRIP[0][0][0] && k < TRIP[3][0][1]; let x = LX, z = -10.5, dir = k < 20 ? 0 : PI, w = 0;
        if (leg >= 0) {
            const [[a, b], way] = TRIP[leg], len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])); let left = (k - a) / (b - a) * len.reduce((m, n) => m + n), i = 0; while (i < len.length - 1 && left > len[i]) left -= len[i++];
            const [p, q] = [way[i], way[i + 1]], f = Math.min(1, left / len[i]); x = p[0] + (q[0] - p[0]) * f; z = p[1] + (q[1] - p[1]) * f; dir = Math.atan2(q[0] - p[0], q[1] - p[1]); w = calm ? 0 : Math.sin(t * 7.5);
        } else if (k >= TRIP[1][0][1] && k < TRIP[2][0][0]) { [x, z] = [1.12, -5.52]; dir = 0; }
        const inside = Math.abs(x - LX) < 0.9 && z < -9.7 && z > -11.3, upper = k > LIFT.up && k < LIFT.down + 4.4, y = inside ? spot.y + 0.06 : upper ? 4.14 : z > -11.9 ? 0.1 : 0, bend = Math.max(0, 1 - Math.abs(k - PUT) / 0.7), full = k < PUT;
        porter.root.scale.setScalar(show && !(spot.low && y > 0.5) ? 0.97 : 0.0001); load.scale.setScalar(full ? 1 : 0.0001); porter.root.position.set(x, y, z); porter.root.rotation.y = porter.turn = turnTo(porter.turn || dir, dir, 0.15);
        porter.body.rotation.x = bend * 0.35; porter.legs.forEach((l, n) => { l.hip.rotation.x = 0.42 * w * (n ? -1 : 1); l.knee.rotation.x = Math.max(0, n ? w : -w) * 0.5; }); porter.arms.forEach((l, n) => { l.sh.rotation.x = full ? -0.75 : 0.4 * w * (n ? 1 : -1); l.el.rotation.x = full ? -0.75 : -0.25; });
    }

    /* ── 垃圾車（擁有者 2026-12-26）：營業時定時來，停在左後方的車位，不擋逃生門、車庫和電梯；清潔員從逃生門進去、經過樓梯間到回收間的後門，提兩袋垃圾出來，丟進車尾再開走。
       兩趟送貨車來一趟垃圾車，兩台錯開。網址加 ?trash=1 可以馬上看 ── */
    const HAUL = { in: 20, stay: 37, out: 20 }, WEEK = ROUND * 2, SOON = /[?&]trash=1/.test(location.search) ? 0 : 1, BAY = -12.8, FETCH = [[-10.2, -12.5], [-3.2, -12.6], [-2.62, -12.2], [-2.62, -11], [-2.72, -8.75], [-4.05, -8.65], [-4.05, -7.1]], DUMP = [...[...FETCH].reverse().slice(0, -1), [-10.4, -12.3], [-15.7, -12.3], [-15.7, -13.4]], walkLen = way => way.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0), STEPS = 1.45; let shift0 = null, turnOn = -1;
    function refuse(t) {
        if (shift0 === null) shift0 = SOON ? 4 : -t - 2; const u = t + shift0, c = Math.floor(u / WEEK), k = u - c * WEEK; if (calm) return { x: 400, z: -14.7, turn: 0, stay: -9, busy: false }; if (k < 0.5 && open && come.t < 0 && daylight) turnOn = c;
        const a = 1 - Math.min(1, k / HAUL.in), b = Math.max(0, (k - HAUL.in - HAUL.stay) / HAUL.out), x = turnOn !== c || b > 1 ? 400 : -168 * Math.pow(a, 1.9) + 168 * Math.pow(b, 1.9), at = x => { const s = Math.max(0, Math.min(1, (Math.abs(x) - 1.5) / 11)); return -13.5 - 1.2 * s * s * (3 - 2 * s); };
        return { x: x + BAY, z: at(x), turn: -Math.atan2(at(x + 0.1) - at(x - 0.1), 0.2), stay: k - HAUL.in, busy: turnOn === c && k > HAUL.in && k < HAUL.in + HAUL.stay };
    }
    const cleaner = person({ shirt: '#d9e85a', sleeve: '#3a3f4b', pants: '#3a3f4b', hair: '#2a2320', cap: '#1d1d1f' }), sacks = cleaner.arms.map(l => { const g = new T.Group(); l.el.add(g); for (const [geo, y, w, h] of [[G('Sphere', 1, 16, 12), -0.56, 0.17, 0.21], [G('Sphere', 1, 10, 8), -0.35, 0.04, 0.05]]) { const m = new T.Object3D(); m.position.set(0, y, 0); m.scale.set(w, h, w); g.add(m); cleaner.parts.push({ m, geo, color: '#3b3e46' }); } return g; });
    function collect(t) {
        const s = refuse(t), k = s.stay, t1 = 1 + walkLen(FETCH) / STEPS, t2 = t1 + 2.5, t3 = t2 + walkLen(DUMP) / STEPS, t4 = t3 + 1.2, show = s.busy && k > 1 && k < t4 + 0.8 + 5.2 / STEPS; let x = 0, z = 0, dir = 0, w = 0, full = 0, toss = 0;
        cleaner.root.scale.setScalar(show ? 0.98 : 0.0001); if (!show) { cleaner.root.position.set(-10, 0, -12.5); return; }
        if (k < t1) { [x, z, dir] = along(FETCH, (k - 1) * STEPS); w = 1; } else if (k < t2) { [x, z] = FETCH[FETCH.length - 1]; dir = -PI / 2; } else if (k < t3) { [x, z, dir] = along(DUMP, (k - t2) * STEPS); w = full = 1; } else if (k < t4) { [x, z] = DUMP[DUMP.length - 1]; dir = PI / 2; toss = Math.min(1, (k - t3) / 0.7); full = +(toss < 0.95); } else { [x, z, dir] = along([[-15.7, -13.4], [-15.7, -12.3], [-11.2, -12.3]], Math.max(0, k - t4 - 0.2) * STEPS); w = 1; }
        const r = cleaner.root.position, inn = z > -11.6, b = w * Math.sin(t * 8.5), [L, R] = cleaner.legs; r.set(x, (inn ? z > -8.2 ? 0.12 : 0.09 : 0) + Math.abs(b) * 0.02, z); cleaner.root.rotation.y = cleaner.turn = turnTo(cleaner.turn ?? dir, dir, 0.16);
        L.hip.rotation.x = 0.42 * b; R.hip.rotation.x = -0.42 * b; L.knee.rotation.x = Math.max(0, -b) * 0.5; R.knee.rotation.x = Math.max(0, b) * 0.5; cleaner.body.rotation.x = k > t1 && k < t2 ? 0.35 : 0;
        cleaner.arms.forEach((l, i) => { l.sh.rotation.x = toss ? -1.25 * Math.sin(toss * PI / 2) : full ? 0 : k > t1 && k < t2 ? -0.8 : 0.4 * b * (i ? 1 : -1); l.sh.rotation.z = (i ? 1 : -1) * (full ? 0.2 : 0.08); l.el.rotation.x = full || toss ? 0 : -0.2; sacks[i].scale.setScalar(full ? 1 : 0.0001); });
    }

    /* ── 衣服跟著台北現在的氣溫換（擁有者 2026-12-26：天氣熱穿得少、天氣冷穿得多）：26 度以上短袖短褲、20～26 度一般、14～20 度長袖長褲、14 度以下外套圍巾毛帽。
       每個人怕冷的程度差一點，長輩多穿一件，所以同一天路上不會穿得一模一樣。只換顏色和加減配件，人的長相（person）不動 ── */
    const COAT = ['#2f3440', '#8d7f70', '#46536b', '#d8d3ca', '#1d1d1f', '#6b7480'], WOOL = ['#3ccfd3', '#ff7eb3', '#f4f4f2', '#8e939b', '#c9ccd2']; let felt = null;
    function dress(temp) {
        const n = new Date(window.cafeSky().now + 288e5), h = n.getUTCHours(), feel = temp ?? [16, 17, 19, 23, 26, 29, 31, 30, 28, 25, 22, 18][n.getUTCMonth()] - (h < 7 || h > 19 ? 2 : 0), key = Math.round(feel * 2); if (key === felt) return; felt = key;
        guests.forEach((p, i) => {
            const o = p.look, w = p.wear, t = feel + ((i * 7) % 5 - 2) * 1.1 - (o.lean ? 2.5 : 0) - (p.parent ? 1 : 0), v = t >= 26 ? 0 : t >= 20 ? 1 : t >= 14 ? 2 : 3, coat = COAT[(i * 5) % COAT.length]; p.warm = v;
            const top = v === 3 ? coat : w.torso.was, leg = v > 1 ? (o.skirt ? '#2b2d33' : w.thigh.was) : v === 0 && !o.skirt && o.role !== 'w' && !o.lean && i % 2 ? w.hand.color : null;
            w.torso.color = top; w.torso.m.scale.set((o.slim ? 0.9 : 1) * (v === 3 ? 1.1 : 1), 1, (o.belly ? 1.25 : 1) * (v === 3 ? 1.18 : 1)); w.upper.forEach(q => { q.color = top; q.m.scale.set(v === 3 ? 1.18 : 1, 1, v === 3 ? 1.18 : 1); }); w.lower.forEach(q => { q.color = v === 0 ? w.hand.color : v > 1 ? top : q.was; q.m.scale.set(v === 3 ? 1.15 : 1, 1, v === 3 ? 1.15 : 1); }); w.shin.forEach(q => { q.color = leg || q.was; });
            w.hem.scale.setScalar(v === 3 ? 1 : 0.0001); w.scarf.scale.setScalar(v === 3 && i % 3 ? 1 : 0.0001); w.hat.scale.setScalar(v === 3 && i % 3 === 1 && !o.cap && !o.bun && !o.curl ? 1 : 0.0001); w.hemPart.color = coat;
        }); all.tint();
    }
    function wardrobe(p, i) {   // 先把會換的零件記下來、把外套下擺、圍巾、毛帽掛好（平常縮到看不見）
        const of = m => { const q = p.parts.find(q => q.m === m); q.was = q.color; return q; }, add = (to, geo, color, x, y, z) => { const g = new T.Group(), m = new T.Object3D(); g.position.set(x, y, z); to.add(g); g.add(m); const q = { m, geo, color }; p.parts.push(q); return [g, q]; }, wool = WOOL[i % WOOL.length];
        const [hem, hemPart] = add(p.body, G('Box', 0.5, 0.26, 0.36), '#2f3440', 0, -0.06, 0), [scarf, sq] = add(p.body, G('Torus', 0.12, 0.055, 8, 20), wool, 0, 0.62, 0), [hat, hq] = add(p.head, G('Sphere', 0.262, 20, 14, 0, PI * 2, 0, PI * 0.5), wool, 0, 0.34, -0.01); sq.m.rotation.x = PI / 2; hq.m.rotation.x = -0.12;
        p.wear = { torso: of(p.body.children[0]), upper: p.arms.map(l => of(l.sh.children.find(c => c.type === 'Object3D'))), lower: p.arms.map(l => of(l.el.children.find(c => c.type === 'Object3D'))), hand: p.parts.find(q => q.m === p.arms[0].el.children.filter(c => c.type === 'Object3D')[1]), thigh: of(p.legs[0].hip.children.find(c => c.type === 'Object3D')), shin: p.legs.map(l => of(l.knee.children.find(c => c.type === 'Object3D'))), hem, hemPart, scarf, hat };
    }

    /* ── 貓、狗：偶爾沿著人行道走過（擁有者 2026-12-25：路上有時候會有貓跟狗）。四隻腳、照真的貓狗比例，不是人的身體 ── */
    const L4 = [[0, 1], [PI, -1], [PI, 1], [0, -1]];   // 對角的腳一起動
    function pet(o) {
        const root = new T.Group(), parts = [], legs = [], add = (to, geo, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => { const m = new T.Object3D(); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; to.add(m); parts.push({ m, geo, color: c }); return m; };
        const joint = (to, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; }, S = G('Sphere', 1, 20, 14), C = G('Cylinder', 1, 0.72, 1, 12), h = o.leg, L = o.long, w = o.wide, body = joint(root, 0, h, 0), a = o.coat, b = o.belly;
        add(body, S, a, 0, w * 0.55, L * 0.2, w * 0.92, w * 1.08, L * 0.36); add(body, S, a, 0, w * 0.6, -L * 0.16, w * 0.88, w * 0.98, L * 0.38); add(body, S, b, 0, w * 0.22, L * 0.12, w * 0.7, w * 0.75, L * 0.36);   // 胸、腰、肚子
        [[1, L * 0.34], [-1, L * 0.34], [1, -L * 0.36], [-1, -L * 0.36]].forEach(([s, z], i) => { const hip = joint(body, s * w * 0.55, w * 0.3, z), len = h + w * 0.3, knee = joint(hip, 0, -len * 0.5, 0); add(hip, S, a, 0, -len * 0.12, 0, w * 0.42, len * 0.36, w * (i > 1 ? 0.62 : 0.46)); add(hip, C, a, 0, -len * 0.32, 0, w * 0.26, len * 0.4, w * 0.27); add(knee, C, o.sock || a, 0, -len * 0.23, 0, w * 0.2, len * 0.46, w * 0.2); add(knee, S, o.sock || a, 0, -len * 0.46, w * 0.1, w * 0.23, w * 0.15, w * 0.32); legs.push({ hip, knee }); });
        const neck = joint(body, 0, w * 0.95, L * 0.44), head = joint(neck, 0, o.neck, o.neck * 0.62), r = o.head; add(neck, S, a, 0, o.neck * 0.3, o.neck * 0.2, w * 0.52, o.neck * 0.95, w * 0.55, 0.55);
        add(head, S, a, 0, 0, 0, r, r * 0.94, r); add(head, S, b, 0, -r * 0.3, r * 0.72 + o.nose * 0.35, r * 0.46, r * 0.36, o.nose); add(head, S, o.tip, 0, -r * 0.14, r * 0.72 + o.nose * 1.28, r * 0.15, r * 0.11, r * 0.11);
        for (const s of [-1, 1]) { add(head, S, '#17171a', s * r * 0.42, r * 0.2, r * 0.84, r * 0.13, r * 0.16, r * 0.1); if (o.cat) add(head, G('Cone', 1, 1, 4), a, s * r * 0.55, r * 1.02, -r * 0.05, r * 0.34, r * 0.72, r * 0.2).rotation.z = -s * 0.22; else add(head, S, o.ear, s * r * 0.92, r * 0.05, -r * 0.1, r * 0.2, r * 0.66, r * 0.4).rotation.z = s * 0.16; }
        if (o.collar) add(neck, G('Torus', 1, 0.16, 8, 24), o.collar, 0, o.neck * 0.3, o.neck * 0.26, w * 0.55, w * 0.55, w * 0.5, PI / 2 + 0.55);
        const tail = []; let to = body; for (let i = 0; i < 5; i++) { const g = joint(to, 0, i ? 0 : w * 0.85, i ? -o.tail : -L * 0.5); add(g, S, i === 4 && o.sock ? o.sock : a, 0, 0, -o.tail * 0.5, o.fur * (1 - i * 0.12), o.fur * (1 - i * 0.12), o.tail * 0.95); tail.push(g); to = g; }
        root.scale.setScalar(0.0001); return Object.assign(o, { root, parts, legs, neck, head, tails: tail, body, x: 0, beat: 0, sit: 0 });
    }
    const pets = [
        pet({ cat: 1, coat: '#e39a4f', belly: '#fbf3e6', sock: '#fbf3e6', tip: '#e58a8a', leg: 0.17, long: 0.42, wide: 0.09, head: 0.088, neck: 0.085, nose: 0.028, tail: 0.085, fur: 0.026, speed: 0.75, z: 6.5, every: 74, from: 6, way: 1, rest: [2.9, 9] }),
        pet({ coat: '#dcb27a', belly: '#f3dfbf', ear: '#b98a52', tip: '#1d1d1f', leg: 0.3, long: 0.72, wide: 0.145, head: 0.125, neck: 0.15, nose: 0.085, tail: 0.08, fur: 0.04, speed: 1.25, z: 8.7, every: 61, from: 22, way: -1, rest: [-1, 6], collar: '#3ccfd3' }),
        pet({ cat: 1, coat: '#3a3b40', belly: '#ffffff', sock: '#ffffff', tip: '#d98a8a', leg: 0.17, long: 0.4, wide: 0.088, head: 0.087, neck: 0.085, nose: 0.026, tail: 0.085, fur: 0.025, speed: 0.7, z: 8.6, every: 97, from: 50, way: 1, rest: [5.4, 8] }),
        pet({ coat: '#ffffff', belly: '#ffffff', ear: '#2a2a2e', tip: '#1d1d1f', leg: 0.2, long: 0.5, wide: 0.115, head: 0.108, neck: 0.11, nose: 0.06, tail: 0.055, fur: 0.03, speed: 1.05, z: 6.55, every: 103, from: 64, way: -1, rest: [-3.1, 5], collar: '#ff7eb3' })
    ];
    const FAR = 25;   // 從多遠走進來；前面有人就停下來讓路
    function roam(dt) {
        pets.forEach(p => {
            const k = (clock + p.from) % p.every; if (!p.on && k < 1 && dt) Object.assign(p, { on: true, x: -p.way * FAR, left: p.rest[1], sit: 0 }); const r = p.root;
            if (calm) { p.on = true; p.x = p.rest[0]; p.sit = 1; } if (!p.on) { r.scale.setScalar(0.0001); return; }
            const block = guests.some(g => { if (g.rest) return false; const q = g.root.position, d = (q.x - p.x) * p.way; return d > -0.3 && d < 0.95 && Math.abs(q.z - p.z) < 0.5; }), here = p.left > 0 && (p.rest[0] - p.x) * p.way < 0.05, stop = here || block; if (here) p.left -= dt;
            p.go = ease(p.go || 0, stop ? 0 : 1, dt, 5); p.sit = ease(p.sit, here && p.left > 0.6 ? 1 : 0, dt, 4); p.x += p.way * p.speed * p.go * (1 - p.sit) * dt; if (p.x * p.way > FAR) p.on = false;
            p.beat += p.speed * p.go * dt * (p.cat ? 11 : 8.5); const s = p.sit, amp = 0.5 * p.go * (1 - s);
            r.scale.setScalar(1.12); r.position.set(p.x, (Math.abs(p.x) < 11.9 ? 0.1 : 0.05) + Math.abs(Math.sin(p.beat)) * 0.008 * p.go - s * p.leg * 0.1, p.z); r.rotation.y = p.way > 0 ? PI / 2 : -PI / 2;
            p.body.rotation.x = -0.62 * s; p.body.position.y = p.leg - s * p.leg * 0.42;   // 坐下：屁股往下、前腳撐直
            p.legs.forEach((l, i) => { const w = Math.sin(p.beat + L4[i][0]); l.hip.rotation.x = w * amp + (i > 1 ? -0.85 : 0.62) * s; l.knee.rotation.x = Math.max(0, -Math.cos(p.beat + L4[i][0])) * amp * 1.3 + (i > 1 ? 1.45 : 0) * s; });
            p.neck.rotation.x = 0.5 * s; p.head.rotation.set(Math.sin(clock * 1.3) * 0.06 * s, Math.sin(clock * 0.7) * 0.55 * s, 0);
            p.tails.forEach((g, i) => { g.rotation.set(p.cat ? (i ? 0.26 : 0.5) * (1 - s) - 0.05 * s : i ? 0.2 : 0.75, Math.sin(clock * (p.cat ? 2 : 9) - i * 0.5) * (p.cat ? 0.12 + s * 0.2 : i ? 0.05 : 0.45), 0); });
        });
    }
    /* ── 小鳥：白天偶爾一小群飛過去 ── */
    const FLOCK = 5, wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.09, 0, 0, -0.09, 0.2, 0.015, 0.05, 0.2, 0.015, 0.05, 0, 0, -0.09, 0.21, 0.015, -0.05, 0.2, 0.015, 0.05, 0.21, 0.015, -0.05, 0.42, 0, -0.07], 3)); wing.computeVertexNormals();
    const feather = new T.MeshStandardMaterial({ color: '#3f4652', roughness: 0.9, side: T.DoubleSide }), birdBody = new T.SphereGeometry(1, 10, 8), tailGeo = new T.ConeGeometry(0.05, 0.16, 4), sky = [[birdBody, FLOCK], [wing, FLOCK * 2], [tailGeo, FLOCK], [birdBody, FLOCK]].map(([g, n]) => { const m = new T.InstancedMesh(g, feather, n); m.frustumCulled = false; m.visible = false; scene.add(m); free.push(m); return m; });
    let daylight = true; const base = new T.Matrix4(), bit = new T.Matrix4(), put = (m, i, x, y, z, rx, ry, rz, a, b, c) => { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); obj.scale.set(a, b, c); obj.updateMatrix(); m.setMatrixAt(i, bit.multiplyMatrices(base, obj.matrix)); };
    function birds(t) {
        const every = 46, k = t % every, lap = Math.floor(t / every), way = dice(lap) < 0.5 ? 1 : -1, show = !calm && daylight && wet < 0.05 && k < 17 && dice(lap + 0.3) < 0.85; sky.forEach(m => { m.visible = show; }); if (!show) return;
        const z0 = -13 + dice(lap + 0.6) * 14, high = 10.6 + dice(lap + 0.8) * 2;
        for (let i = 0; i < FLOCK; i++) {
            const s = Math.ceil(i / 2), x = way * (-34 + k * 4.1 - s * 0.95 + Math.sin(t * 0.7 + i) * 0.2), z = z0 + (i % 2 ? 1 : -1) * s * 0.8 + Math.sin(k * 0.35) * 2, y = high + Math.sin(t * 0.9 + i * 1.7) * 0.25, beat = t * 11 + i * 1.9, glide = Math.sin(t * 0.8 + i) > 0.55 ? 0.15 : 1, f = Math.sin(beat) * 0.75 * glide + 0.12;
            obj.position.set(x, y, z); obj.rotation.set(0, way * PI / 2 - Math.cos(k * 0.35) * 0.17 * way, 0); obj.scale.setScalar(1.15); obj.updateMatrix(); base.copy(obj.matrix);
            put(sky[0], i, 0, 0, 0, 0, 0, 0, 0.06, 0.058, 0.17); put(sky[3], i, 0, 0.035, 0.17, 0, 0, 0, 0.045, 0.045, 0.055); put(sky[2], i, 0, 0.005, -0.21, PI / 2, 0, 0, 1, 1, 0.35);
            put(sky[1], i * 2, 0.03, 0.02, 0.02, 0, 0, f, 1, 1, 1); put(sky[1], i * 2 + 1, -0.03, 0.02, 0.02, 0, 0, -f, -1, 1, 1);
        }
        sky.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }

    /* ── 路燈（擁有者 2026-12-25：晚上周圍也要有燈光）：黑色細桿、扁的燈頭；地上的光是一片淡淡的圓，真的光源只放三盞，才不會變慢 ── */
    const LAMPS = [[-21.35, -9.5, 0], [27.3, -0.9, -PI / 2], [-37.2, 4.4, PI], [8.65, 5.35, 0], [-8.65, 5.35, 0], [-11.4, 9, PI], [11.4, 9, PI], [-19.5, 9.1, PI], [-7.95, -11.4, -PI / 2], [7.95, -11.4, PI / 2], [-16.4, -18.3, 0], [16.4, -18.3, 0]];
    function lampposts() {
        const g = new T.Group(); [[new T.CylinderGeometry(0.035, 0.055, 4.4, 10), pole, 0, 2.2, 0], [new T.CylinderGeometry(0.12, 0.14, 0.12, 14), pole, 0, 0.1, 0], [new T.BoxGeometry(0.06, 0.05, 0.85), pole, 0, 4.4, 0.38], [new T.BoxGeometry(0.24, 0.07, 0.62), pole, 0, 4.42, 0.95], [new T.BoxGeometry(0.19, 0.03, 0.54), bulb, 0, 4.375, 0.95]].forEach(([geo, m, x, y, z]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); });
        return forest(g, LAMPS.map(([x, z, r]) => [x, z, r, 1])).map(o => Object.assign(o, { r: 0.3, h: 4.6 })).map((o, i) => { const set = o.set; o.set = function (v) { set.call(this, v); const c = aura.geometry.attributes.color; c.setXYZ(i, v, v, v); c.needsUpdate = true; }; return o; });
    }
    // 步道旁的矮燈
    const LOW = [[-15.3, -0.6], [-12.2, -0.9], [-15.2, 4.2], [-12.3, 4], [14.2, 8.4], [15.6, 5.2], [18.6, 5.2], [24.2, 3.9], [15.2, -1.6], [18.3, -6], [23.2, -5.8], [26.1, -1.6]]; [[new T.CylinderGeometry(0.045, 0.045, 0.5, 10).translate(0, 0.3, 0), pole], [new T.CylinderGeometry(0.047, 0.047, 0.07, 10).translate(0, 0.585, 0), bulb], [new T.CylinderGeometry(0.06, 0.06, 0.03, 10).translate(0, 0.635, 0), pole]].forEach(([g, m]) => { const k = new T.InstancedMesh(g, m, LOW.length); LOW.forEach(([x, z], i) => k.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 0.03, z))); k.frustumCulled = false; scene.add(k); free.push(k); });
    const POOL = [...LOW.map(([x, z]) => [x, z, 3, 3]), ...LAMPS.map(([x, z, r]) => [x + Math.sin(r) * 0.95, z + Math.cos(r) * 0.95, 8.6, 8.6]), [0, 6.6, 14, 5], [8.3, -12.7, 9, 4.6]];
    const pools = new T.InstancedMesh(new T.PlaneGeometry(1, 1), glow, POOL.length); POOL.forEach(([x, z, w, d], i) => { obj.position.set(x, 0.135 + i * 0.001, z); obj.rotation.set(-PI / 2, 0, 0); obj.scale.set(w, d, 1); obj.updateMatrix(); pools.setMatrixAt(i, obj.matrix); }); pools.frustumCulled = false; pools.visible = false; scene.add(pools); free.push(pools);
    // 每盞燈頭外面一圈光暈，遠遠就看得出燈是亮的（擁有者 2026-12-26：晚上路燈很不亮）；燈收起來時光暈跟著收
    const halos = (at, size) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at.flat(), 3)); g.setAttribute('color', new T.Float32BufferAttribute(at.flatMap(() => [1, 1, 1]), 3)); const m = new T.Points(g, new T.PointsMaterial({ map: glow.map, color: '#ffc26e', size, transparent: true, opacity: 0, depthWrite: false, vertexColors: true, blending: T.AdditiveBlending, fog: false })); m.frustumCulled = false; m.visible = false; scene.add(m); free.push(m.geometry, m.material); return m; };
    const aura = halos(LAMPS.map(([x, z, r]) => [x + Math.sin(r) * 0.95, 4.4, z + Math.cos(r) * 0.95]), 3.2);
    const real = [[8.5, 3.7, 7.6], [-8.5, 3.7, 7.6], [-0.5, 5.2, -15.1]].map(p => { const l = new T.PointLight('#ffd9a6', 0, 22, 1.5); l.position.set(...p); scene.add(l); return l; });
    const dusk = n => { gloom = n; bulb.emissiveIntensity = 3 * n; glow.opacity = 0.85 * n; aura.material.opacity = 0.9 * n; aura.visible = n > 0.02; pools.visible = n > 0.02; real.forEach(l => { l.intensity = 12 * n; }); daylight = n < 0.6; if (!told) { told = true; trip = null; } };   // n＝天有多黑（柔和打亮門口不讓店過曝）

    /* ── 下班（擁有者 2026-12-25）：客人走光、關燈後，兩個店員從二樓走廊搭電梯下來，走側門進車庫，各自開車回家；男生開休旅車、女生開跑車。隔天開店車才會在。
       away.t＝從關店開始算的秒數：-1 還沒下班、999 已經回家了。網址加 ?leave=1 可以直接看這一段 */
    const show = /[?&]leave=1/.test(location.search), away = { t: open ? -1 : show && !calm ? -5 : 999, ready: false }, fleet = [];
    const mate = [person({ shirt: '#ffffff', sleeve: '#ffffff', pants: '#1d1d1f', hair: '#3a2a22', long: true }), person({ shirt: '#1d1d1f', sleeve: '#1d1d1f', pants: '#3a3f4b' })], HOMEWARD = [
        { up: 1.2, down: 11, way: [[6, -4.7], [6, -9.2], [5.55, -10.5]], out: [[5.55, -10.5], [6, -9.2], [6, -5.45], [4.3, -5.2], [1.4, -4.9], [1.4, -8.6]] },
        { up: 2.3, down: 12.3, way: [[6, -4.7], [6, -9.2], [6.45, -10.5]], out: [[6.45, -10.5], [6, -9.2], [6, -5.45], [4.3, -5.2], [-1.45, -4.9], [-1.45, -8.4]] }];
    const far = way => way.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0), PACE = 1.45;
    function along(way, d) { let i = 0, l = 0; for (; i < way.length - 1; i++) { l = Math.hypot(way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1]); if (d <= l || i === way.length - 2) break; d -= l; } const [p, q] = [way[i], way[i + 1]], f = Math.max(0, Math.min(1, d / l)); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, Math.atan2(q[0] - p[0], q[1] - p[1])]; }
    // 車庫側門的玻璃門片：往車庫那邊開
    const side = new T.Group(); side.position.set(4.8, 0.1, -4.8); { const bar = (w, h, d, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(0, y, z); side.add(b); return b; }, ink = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.5 }); bar(0.02, 2.1, 1.16, 1.12, -0.64, new T.MeshStandardMaterial({ color: '#bfe3e8', roughness: 0.3, transparent: true, opacity: 0.26, depthWrite: false })); for (const z of [-0.05, -1.23]) bar(0.04, 2.18, 0.05, 1.1, z, ink); for (const y of [0.035, 2.165]) bar(0.04, 0.05, 1.23, y, -0.64, ink); bar(0.09, 0.7, 0.03, 1.15, -1.1, ink); } side.visible = false; scene.add(side);
    let swing = 0;
    function leave(dt) {
        if (open) { if (away.t !== -1) { away.t = -1; fleet.forEach(c => { c.s = c.v = 0; }); } } else if (away.t === -1 && come.t < 0) { if (calm) away.t = 999; else if (empty() && supply(clock).x > 300 && refuse(clock).x > 300 && (daylight || alps.clear())) away.t = 0; }   // 晚上等這場比賽跑完，店員才開車回家
        if (away.t !== -1 && away.t < 999 && away.ready) away.t += dt; const t = away.t; if (t !== -1 && t < 999) alps.taken(); let near = 0;
        mate.forEach((p, i) => {
            const plan = HOMEWARD[i], r = p.root.position, end = plan.down + far(plan.out) / PACE; let x, z, dir, move = 0, y = 4.14, k = 0;
            if (t < plan.up || t > end + 0.9) { p.root.scale.setScalar(0.0001); return; } p.root.scale.setScalar(0.97);
            if (t < plan.down) { const d = (t - plan.up) * PACE, L = far(plan.way); [x, z, dir] = along(plan.way, d); move = +(d < L); if (!move) dir = 0; if (z < -9.75) y = spot.y + 0.06; }
            else { const d = (t - plan.down) * PACE; [x, z, dir] = along(plan.out, d); move = +(t < end); y = z < -9.75 ? spot.y + 0.06 : 0.1; k = Math.max(0, Math.min(1, (t - end) / 0.8)); if (k) { x += k * 0.75; dir = PI / 2; y -= k * 0.62; } if (t < end && x < 6.4 && x > 3.6 && z > -7.2 && z < -4.6) near = 1; }
            p.beat = (p.beat || 0) + dt * (move ? 9 : 0); const w = move ? Math.sin(p.beat) : 0, [L, R] = p.legs, [A, B] = p.arms; r.set(x, y + Math.abs(w) * 0.02, z); p.turn = turnTo(p.turn ?? dir, dir, Math.min(1, dt * 8)); p.root.rotation.y = p.turn;
            L.hip.rotation.x = 0.42 * w - k * 1.2; R.hip.rotation.x = -0.42 * w - k * 1.2; L.knee.rotation.x = Math.max(0, -w) * 0.5 + k; R.knee.rotation.x = Math.max(0, w) * 0.5 + k; A.sh.rotation.x = -0.4 * w; B.sh.rotation.x = 0.4 * w; A.el.rotation.x = B.el.rotation.x = -0.25; p.body.rotation.x = 0.3 * k;
        });
        swing += ((near ? 1 : 0) - swing) * Math.min(1, dt * 4); side.rotation.y = -1.5 * swing;
        // 車：直直開出車庫，左轉進林間道路，再加速開走
        fleet.forEach((c, i) => {
            const plan = HOMEWARD[i], ready = plan.down + far(plan.out) / PACE + 1.6, L = c.z + 11.9, bend = 4 * PI / 2; if (t === 999) { c.g.visible = c.lamp.visible = false; return; }
            if (t > ready) { const want = c.s < L + bend ? 2.7 : 12; c.v += Math.max(-3 * dt, Math.min(1.7 * dt, want - c.v)); c.s += c.v * dt; } let x = c.x, z = c.z, a = 0; if (c.s < L) z -= c.s; else if (c.s < L + bend) { a = (c.s - L) / 4; x = c.x - 4 + 4 * Math.cos(a); z = -11.9 - 4 * Math.sin(a); } else { a = PI / 2; x = c.x - 4 - (c.s - L - bend); z = -15.9; }
            const out = Math.max(0, Math.min(1, (c.z - 2.4 - z) / 0.6)); c.g.visible = alps.ride(c.g, x, z, PI / 2 + a, -1); if (x > -alps.TURN) c.g.position.y = 0.05 + 0.05 * (1 - out); c.lamp.visible = c.g.visible && !daylight && t > ready - 1; c.lamp.position.copy(c.g.position); c.lamp.rotation.copy(c.g.rotation);
        });
        if (t < 999 && t > 40 && fleet.length && fleet.every(c => !c.g.visible)) away.t = 999;
    }

    /* 上班：車從右邊沿林間道路開來，開過車庫一點再倒車進去，所以車頭朝外；男生搭電梯上二樓，女生從一樓的門進店裡 */
    const DRIVE = 9, WAIT = 0.7, BACK = 7, PARK = DRIVE + WAIT + BACK, START = [8, 0], INN = [{ way: [[1.4, -8.6], [1.4, -4.9], [4.3, -5.2], [6, -5.45], [6, -4.35]] }, { way: [...HOMEWARD[1].out].reverse(), up: [...HOMEWARD[1].way].reverse() }];
    INN.forEach((q, i) => { q.out = START[i] + PARK + 1; q.end = q.out + far(q.way) / PACE; }); come.lit = START[1] + PARK; come.call = INN[1].end - 3.2; come.up = INN[1].end + 1.6; come.off = come.up + 4.4; come.done = come.off + far(INN[1].up) / PACE; come.over = Math.max(come.done, INN[0].end) + 0.8;
    function arrive(dt) {
        if (come.t < 0 || !away.ready || !fleet.length) return; come.t += dt; const t = come.t; let near = 0;
        fleet.forEach((c, i) => {
            const u = t - START[i], L = c.z + 11.9, bend = 2 * PI, stop = L + bend + 1.2; let s = stop, x, z, a;
            if (u > DRIVE + WAIT) { const f = Math.min(1, (u - DRIVE - WAIT) / BACK); s = stop * (1 - f * f * (3 - 2 * f)); }
            if (s < L) { x = c.x; z = c.z - s; a = 0; } else if (s < L + bend) { a = (s - L) / 4; x = c.x - 4 + 4 * Math.cos(a); z = -11.9 - 4 * Math.sin(a); } else { a = PI / 2; x = c.x - 4 - (s - L - bend) + 125 * Math.pow(1 - Math.max(0, Math.min(1, u / DRIVE)), 2.2); z = -15.9; }
            const out = Math.max(0, Math.min(1, (c.z - 2.4 - z) / 0.6)); const there = alps.ride(c.g, x, z, PI / 2 + a, -1); if (x < alps.TURN) c.g.position.y = 0.05 + 0.05 * (1 - out); c.g.visible = there && u > 0; c.lamp.visible = there && u > 0 && u < PARK + 0.6 && !daylight; c.lamp.position.copy(c.g.position); c.lamp.rotation.copy(c.g.rotation);
        });
        mate.forEach((p, i) => {
            const q = INN[i], r = p.root.position; let x, z, dir, move = 1, y = 0.1, k = 0;
            if (t < q.out - 0.8 || t > (q.up ? come.done : q.end)) { p.root.scale.setScalar(0.0001); return; } p.root.scale.setScalar(0.97);
            if (q.up && t > q.end) { const d = Math.max(0, t - come.off) * PACE; [x, z, dir] = along(q.up, d); move = +(t > come.off); if (!move) dir = 0; y = z < -9.75 ? spot.y + 0.06 : 4.14; }
            else { [x, z, dir] = along(q.way, Math.max(0, t - q.out) * PACE); if (z < -9.75) y = spot.y + 0.06; k = Math.max(0, (q.out - t) / 0.8); if (k) { x += k * 0.75; y -= k * 0.62; dir = PI / 2; move = 0; } if (x < 6.4 && x > 3.6 && z > -7.2 && z < -4.6) near = 1; }
            p.beat = (p.beat || 0) + dt * (move ? 9 : 0); const w = move ? Math.sin(p.beat) : 0, [L, R] = p.legs, [A, B] = p.arms; r.set(x, y + Math.abs(w) * 0.02, z); p.turn = turnTo(p.turn ?? dir, dir, Math.min(1, dt * 8)); p.root.rotation.y = p.turn;
            L.hip.rotation.x = 0.42 * w - k * 1.2; R.hip.rotation.x = -0.42 * w - k * 1.2; L.knee.rotation.x = Math.max(0, -w) * 0.5 + k; R.knee.rotation.x = Math.max(0, w) * 0.5 + k; A.sh.rotation.x = -0.4 * w; B.sh.rotation.x = 0.4 * w; A.el.rotation.x = B.el.rotation.x = -0.25; p.body.rotation.x = 0.3 * k;
        });
        swing += ((near ? 1 : 0) - swing) * Math.min(1, dt * 4); side.rotation.y = -1.5 * swing;
        if (t > come.over) { come.t = -1; open = true; hush = Math.floor((clock + 18) / ROUND); }
    }

    guests.forEach(wardrobe); const all = crowd([...guests, baker, porter, cleaner, ...mate, ...pets], scene);
    // 會開的四扇門：洗手間、裡面的小間、回收間的後門、一樓逃生門。有人靠近才開
    const flaps = [[0.9, 2.17, -6.35, 0.13, -4.06, 1.4, low, p => Math.abs(p.x + 5.9) < 0.5 && p.z < -2.9 && p.z > -5.3], [0.8, 1.95, -6.09, 0.17, -6.47, -1.5, low, p => !toilet.shut && Math.abs(p.x + 5.7) < 0.5 && p.z < -5.75 && p.z > -7.6], [0.94, 2.1, -4.52, 0.13, -8.05, 1.5, low, p => Math.abs(p.x + 4.05) < 0.6 && p.z < -7 && p.z > -9.2], [1.1, 2.12, -3.17, 0.1, -11.33, 1.5, scene, p => Math.abs(p.x + 2.6) < 0.8 && p.z < -10.2 && p.z > -13]].map(([w, h, x, y, z, turn, to, near]) => {
        const g = new T.Group(), white = new T.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.4 }), dark = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.45 }), leaf = new T.Mesh(new T.BoxGeometry(w, h, 0.04).translate(w / 2, h / 2, 0), white); leaf.castShadow = leaf.receiveShadow = true; g.add(leaf); for (const s of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(w > 1 ? 0.34 : 0.14, 0.03, 0.04), dark); b.position.set(w - (w > 1 ? 0.27 : 0.15), 0.98, s * 0.035); g.add(b); } g.position.set(x, y, z); to.add(g); return { g, near, turn, k: 0 };
    });
    function swingers(dt) { const who = [...guests.filter(p => !p.rest), cleaner].map(p => p.root.position); flaps.forEach(f => { f.k = ease(f.k, who.some(f.near) ? 1 : 0, dt, 5); f.g.rotation.y = f.turn * f.k; }); }

    /* ── 自動玻璃門：左邊藍色把手、右邊粉紅色把手 ── */
    const pane = new T.MeshStandardMaterial({ color: '#bfe3e8', roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false }), black = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.45 }); let gap = 0;
    const doors = [-1, 1].map(s => {
        const g = new T.Group(), bar = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = m !== pane; g.add(b); };
        bar(1, 2.5, 0.02, 0, 1.38, 0, pane); bar(0.08, 2.55, 0.05, s * 0.495, 1.375, 0, black); bar(0.05, 2.55, 0.05, -s * 0.48, 1.375, 0, black); bar(1, 0.09, 0.05, 0, 2.61, 0, black); bar(1, 0.14, 0.05, 0, 0.17, 0, black);
        bar(0.07, 1.5, 0.07, -s * 0.36, 1.35, 0.08, new T.MeshStandardMaterial({ color: s < 0 ? '#3ccfd3' : '#ff7eb3', emissive: s < 0 ? '#3ccfd3' : '#ff7eb3', emissiveIntensity: 0.25, roughness: 0.4 })); low.add(g); return { g, s };
    });
    function door(dt) { const near = guests.some(p => !p.rest && Math.abs(p.root.position.x) < 1 && p.root.position.z > 2.4 && p.root.position.z < 5.8); gap = ease(gap, near ? 0.86 : 0, dt, 4); doors.forEach(({ g, s }) => g.position.set(s * (0.505 + gap), 0, 4.0)); }

    /* ── 雨 ── */
    const DROPS = 2600, drop = new T.BufferGeometry(), look = { time: { value: 0 }, wind: { value: 0.1 }, tint: { value: new T.Color('#8fa0b5') }, strong: { value: 0.5 }, hole: { value: 1 } };
    { const at = [], end = []; for (let i = 0; i < DROPS; i++) { const x = Math.random() * 56 - 28, y = Math.random() * 16, z = Math.random() * 56 - 26; for (const e of [0, 1]) { at.push(x, y, z); end.push(e); } } drop.setAttribute('position', new T.Float32BufferAttribute(at, 3)); drop.setAttribute('end', new T.Float32BufferAttribute(end, 1)); }
    const rain = new T.LineSegments(drop, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: look,
        vertexShader: 'attribute float end; uniform float time, wind, hole; varying float show; void main(){ vec3 p = position; p.y = mod(p.y - time * 15.0, 16.0); p.x += p.y * wind; show = (hole > 0.5 && abs(p.x) < 7.35 && p.z > -11.5 && p.z < 5.7) ? 0.0 : 1.0; p.y += end * 0.55; p.x += end * 0.55 * wind; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform vec3 tint; uniform float strong; varying float show; void main(){ if (show < 0.99) discard; gl_FragColor = vec4(tint, strong); }' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

    function update(t, dt) { clock = t; guests.forEach(p => act(p, dt)); serve(dt); haul(t); collect(t); leave(dt); arrive(dt); recruit(dt); visitors(dt); busService(dt); shower(); world(t); door(dt); swingers(dt); roam(dt); birds(t); all.sync(); look.time.value = t; }
    for (let i = 0; i < 400; i++) { clock += 0.1; guests.forEach(p => act(p, 0.1)); serve(0.1); }   dress(null);   // 先在背後走 40 秒，一打開就有人在店裡和路上
    return {
        M, HILL, ridge, forest, woods, lampposts, dusk, pets, birds: sky, supply, refuse, cleaner, dress, flaps, room, porter, spot, LIFT, worker, crowd, update, girl: baker, doors, guests, queue, start: clock,
        /* 車庫的兩台車：女生的跑車在靠側門那格、男生的休旅車在另一格，車頭都朝外 */
        garage(sport, suv) { [[sport, 2.67, -8.85, 2.2, 0.62, 0.62], [suv, 0, -8.7, 2.36, 0.66, 0.79]].forEach(([m, x, z, nose, wide, y]) => { const g = new T.Group(); g.add(m); g.position.set(x, 0.1, z); g.rotation.y = PI / 2; scene.add(g); m.traverse(o => { if (o.isMesh) o.castShadow = !o.material.transparent; }); fleet.push({ g, x, z, s: 0, v: 0, lamp: lights(nose, wide, y, 0.075) }); }); side.visible = true; leave(0); },
        fleet, side, away, come, alps, bagSide: () => new T.Mesh(label, logo), ready() { away.ready = true; }, crowdMix: () => guests.filter(p => !p.parent && !p.rest).reduce((m, p) => (m[p.role]++, m), { w: 0, s: 0, g: 0 }),
        drive(model) {
            const own = alps.cars(model), TINT = ['#f4f5f6', '#2f4566', '#7d848a', '#7a2f35', '#2d4a3e'];
            rides = [0, 1, 2, 0, 1].map((k, i) => { const g = many(own[k], 1, { paint: 'paint' }); g.color(0, new T.Color(TINT[i])); return g; });
            beam = lights(2.15, 0.62, 0.68, 0.075); settle();
        }, drive2(model) {
            const own2 = alps.cars2(model), TINT = ['#f4f5f6', '#2f4566', '#7d848a', '#7a2f35', '#2d4a3e'];
            if (rides) [[1, 2], [3, 3], [4, 4]].forEach(([slot, k]) => { rides[slot].count(0); const g = many(own2[k], 1, { paint: 'paint' }); g.color(0, new T.Color(TINT[slot])); rides[slot] = g; });
            // 單車架旁停 2 台白牌速克達（台灣街頭常見）
            const sc = many(own2[0], 2, { paint: 'paint' });
            [[-18.0, 4.75, PI * 0.52, '#d5d9df'], [-17.35, 4.75, PI * 0.48, '#f4f5f6']].forEach(([x, z, ry, c], i) => {
                obj.position.set(x, 0.1, z); obj.rotation.set(0, ry, 0); obj.scale.setScalar(1); obj.updateMatrix(); sc.set(i, obj.matrix); sc.color(i, new T.Color(c));
            });
            // 公車月台班次用低底盤市區公車（own2[6]，白青清爽塗裝）
            busMesh = many(own2[6], 1, { paint: 'paint' }); busMesh.color(0, new T.Color('#eef2f5')); busLamp = lights(4.6, 0.8, 0.7, 0.11);
            obj.position.set(-900, -900, 0); obj.scale.setScalar(0.0001); obj.updateMatrix(); busMesh.set(0, obj.matrix);
            settle();
        }, lot, get mover() { return mover; }, OUT,
        shadows(on) { all.group.forEach(m => { m.castShadow = on; }); doors.forEach(({ g }) => g.children.forEach(m => { m.castShadow = on && m.material !== pane; })); free.forEach(m => { if (m.userData.shadow !== undefined) m.castShadow = on && m.userData.shadow; }); },
        weather(amount, wind, night, level) { wet = amount; rain.visible = amount > 0; drop.setDrawRange(0, Math.round(DROPS * Math.min(1, 0.25 + amount) * (level > 1 ? 0.4 : 1)) * 2); look.wind.value = 0.03 + Math.min(wind, 14) * 0.012; look.tint.value.set(night ? '#aab8cc' : '#7f8fa6'); look.strong.value = night ? 0.4 : 0.55; if (calm) look.time.value = 1; },
        hours, closed: () => !open && empty(),
        dispose() { free.forEach(m => m.dispose()); }
    };
};
