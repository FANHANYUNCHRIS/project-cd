/* 全景專用的一座山（擁有者 2026-12-26：店在山腰正中間；後面的山越來越高、前面的越來越低；看得到完整的山；只有一條上山下山的路）。
   擁有者 2026-12-26 晚上：山要錯綜複雜、有高低起伏、有山洞；公路一樣只有一條，但要穿梭整片山林，不要集中在中間。
   做法：路的坡度平緩（不貼著地面），碰到山脊高出路面很多就自動變山洞，碰到溪谷就自動變橋（HEAD 那段）。要改路線只改 WAY，山洞和橋會跟著重算。
   只有第一次按「全景」才做出來，平常不佔效能。整座山只有一條路：山下的小廣場 → 繞過店的後面 → 山頂的小廣場，兩線道，車子上去再下來。
   車是自己畫的一般車型；不做任何真實車款、車隊、店名、角色，也不放別人的音樂和字樣。單位是公尺，店在原點，山頂在店的正後方。 */
window.cafeAlps = function ({ T, scene, many, split, lights, glow, pole, bulb, calm, small }) {
    const PI = Math.PI, S = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, dice = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
    const STEP = 3, WIDE = 2.7, all = new T.Group(); all.visible = false; let ready = false, haze = null, shed = [0, 0];
    // 平滑的隨機高低，疊三層、取稜線，像水沖出來的山脊和山溝
    const rnd = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10); return (rnd(i, j) * (1 - a) + rnd(i + 1, j) * a) * (1 - b) + (rnd(i, j + 1) * (1 - a) + rnd(i + 1, j + 1) * a) * b; };
    const edge = v => 1 - Math.sqrt((v * 2 - 1) ** 2 + 0.006), fold = (x, z) => { const a = x + 40 * noise(x / 90 + 7, z / 90), b = z + 40 * noise(x / 90, z / 90 + 31); return 0.62 * edge(noise(a / 118, b / 150)) + 0.27 * edge(noise(a / 58 + 19, b / 70)) + 0.11 * edge(noise(a / 27, b / 30 + 5)); };
    const TOWN = -210;   // 山腳下的城市比店低多少
    /* 整條公路（擁有者 2026-12-27：店在山頂，是整條公路的起點，一路開下去到城市；坡度漸進、不要太陡；不要再看到山的後半部）。
       由山下往山上排：城市 → 左邊大彎 → 順著山形往右、右邊大迴轉、再往左 → 左上角 → 繞過店後面 → 右上角休息站（擁有者 2026-12-31 選「一號順山大彎」，每一段彎都不一樣，不要圓圈迴旋）。改路線只改這裡，山的高低會跟著路走。
       2026-12-31 擁有者要「距離跟真的山路一樣長、山不要太陡」：整條加長到約 7.9 公里（真的那種山路約 7.5 公里），高低差一樣，所以平均坡度只剩百分之三左右；城市因此往前移 400 公尺 */
    const LOOP = 6.5, WAY = [[-78, 952], [-140, 949], [-200, 935], [-265, 890], [-325, 852], [-390, 848], [-445, 822], [-480, 765], [-455, 708], [-395, 682], [-340, 690], [-290, 725], [-220, 790], [-130, 810], [-50, 785], [30, 785], [110, 820], [190, 800], [235, 740], [310, 710], [390, 735], [450, 780], [515, 765], [545, 705], [515, 645], [450, 625], [370, 630], [290, 600], [215, 625], [140, 665], [60, 645], [-20, 650], [-90, 695], [-165, 700], [-215, 645], [-180, 580], [-110, 535], [-30, 525], [50, 570], [130, 560], [200, 515], [280, 505], [350, 530], [420, 555], [485, 530], [500, 465], [450, 410], [370, 385], [290, 408], [215, 450], [140, 456], [60, 456], [-30, 440], [-120, 455], [-215, 455], [-300, 480], [-365, 530], [-420, 582], [-480, 600], [-530, 570], [-535, 512], [-485, 468], [-425, 440], [-372, 395], [-356, 342], [-310, 314], [-240, 343], [-165, 361], [-100, 344], [-50, 332], [20, 336], [70, 350], [140, 358], [215, 314], [270, 283], [340, 289], [392, 249], [396, 188], [355, 143], [290, 143], [215, 188], [140, 213], [70, 217], [20, 249], [-40, 244], [-90, 202], [-150, 192], [-210, 222], [-286, 235], [-322, 224], [-336, 200], [-320, 176], [-286, 165], [-216, 156], [-198, 109], [-235, 80], [-300, 87], [-370, 70], [-415, 10], [-425, -70], [-380, -135], [-300, -160], [-220, -160], [-140, -162], [-60, -150], [20, -158], [100, -148], [180, -132], [226, -108], [256, -80]];
    const ROAD = (() => {   // 路的高低：從山頂到城市一路均勻往下，頭尾慢慢變平，沒有突然的陡坡
        const line = new T.CatmullRomCurve3(WAY.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'); line.arcLengthDivisions = 4000; const C = line.getSpacedPoints(Math.round(line.getLength() / STEP)), top = C.reduce((m, p, i) => Math.hypot(p.x + 150, p.z + 34) < Math.hypot(C[m].x + 150, C[m].z + 34) ? i : m, 0), ease = t => t < 0.06 ? t * t / 0.12 : t > 0.94 ? 0.94 - (1 - t) ** 2 / 0.12 : t - 0.03;
        C.forEach((p, i) => { p.y = TOWN + 0.86 + (-4 - TOWN - 0.86) * ease(Math.min(1, i / top)) / 0.94; if (p.z > 300 && p.z < 345) p.y += 0.22 * Math.sin(p.x / 5.7) * S(-165, -140, p.x) * S(25, 0, p.x); }); return C; })();   // 林蔭那段路面微微起伏
    /* 兩個大停車場（擁有者 2026-12-31：右上角休息站、左上角大型停車場）：[中心 x, z, 長, 寬]，地面跟山路最高的地方一樣高 */
    const LOTS = [[318, -70, 132, 96], [-300, -72, 116, 92]], FLAT = -3.95;
    /* 園區隧道外面接到停車場的雙向道路（擁有者 2026-12-31：要規劃可以進出的路線）：[左邊, 右邊]，從隧道口開到停車場正面中間，最後用綠島分成右邊進、左邊出 */
    const LINKS = [[[-145, 36], [-185, 36], [-222, 28], [-255, 18], [-280, 12], [-294, 3], [-300, -12], [-300, -26.8]], [[145, 36], [185, 36], [222, 30], [262, 24], [298, 20], [312, 11], [318, -4], [318, -22.8]]].map(l => { const line = new T.CatmullRomCurve3(l.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(line.getLength() / 3), C = line.getSpacedPoints(n); C.forEach((p, i) => { p.y = 0.06 + (FLAT + 0.46 - 0.06) * S(2, n - 8, i); }); return C; });
    /* 停車場生態公園的配置（擁有者 2026-12-31：要漂亮、像山林裡的停車場生態公園、有店面；GPT 畫設計圖）：u＝左右、f＝離正面幾公尺。
       單行道逆時針繞：正面進 → C 車道往右 → 右側 → A 車道（公車站）→ 左側 → C 車道 → 正面出 */
    const PARKS = LOTS.map(([cx, cz, l, w], n) => {
        const in0 = l / 2 - 10.5, walk = n ? -20 : -10, X = u => cx + u, Z = f => cz + w / 2 - f, trees = [], slots = [], isles = [], through = [];
        for (const row of [0, 1]) { const f = row ? 39 : 20; let k = 0; for (let u = -in0 + 5 + 1.6; u < in0 - 5; u += 3.2) { if (Math.abs(u - walk) < 4) continue; if (row && u > in0 - 17.5) continue; k++; if (k % 9 === 0) { isles.push([u, f]); trees.push([u, f + 3, 0.95], [u, f + 9, 1.05]); continue; } if (row && u > 0 && through.length < 3 && k % 2) { through.push(u); continue; } slots.push([u, f, row]); }
            for (const e of row ? [-1] : [-1, 1]) trees.push([e * (in0 - 2.5), f + 2.5, 1], [e * (in0 - 2.5), f + 9, 1.1]); for (const e of [-1, 1]) trees.push([walk + e * 3, f + 6, 0.9]); }
        for (let u = -l / 2 + 5; u < l / 2 - 3; u += 7.5) if (Math.abs(u) > 13) trees.push([u, 5 + 2 * dice(u + n), 0.9 + 0.25 * dice(u * 3 + n)]);
        if (n) trees.push([-55, 70, 1.2], [-54, 84, 1.1], [-9, 86, 1.2], [-10, 70, 1], [9, 86, 1.1], [24, 88, 1.1], [55, 68, 1.1], [56, 86, 1.3], [40, 89, 1.1]); else trees.push([-50, 91, 1.2], [-39, 92.5, 0.9], [-49, 73, 0.9], [13, 90, 1.1], [52, 90, 1.1], [63, 68, 1.1], [62, 90, 1.2]);
        return { n, cx, cz, l, w, X, Z, in0, side: l / 2 - 6, walk, trees, slots, isles, through, bay: n ? [12, 38] : [-31, -1] };
    });
    // 左邊停車場接後面公路的一小段；右邊停車場接山路終點的喇叭口
    const JOIN = ROAD.reduce((m, p) => Math.hypot(p.x - LOTS[1][0], p.z + 160) < Math.hypot(m.x - LOTS[1][0], m.z + 160) ? p : m), BACK = Array.from({ length: 15 }, (_, i) => new T.Vector3(LOTS[1][0], JOIN.y + (FLAT - JOIN.y) * S(2, 34, (-117 - JOIN.z) * i / 14), JOIN.z + (-117 - JOIN.z) * i / 14));
    // 山坡：每個地方的高度由附近的路決定（越近影響越大），再加幾個離路很遠的控制點，所以路永遠貼著山，不用大挖大填。先算好一張 12 公尺一格的底圖
    const LAY = (() => {
        const pts = ROAD.filter((_, i) => i % 3 === 0).map(p => [p.x, p.z, p.y, 1]); [...LINKS, BACK].forEach(C => C.forEach(p => pts.push([p.x, p.z, p.y, 1]))); for (const u of [-150, -100, -50, 0, 50, 100]) { const p = ROAD.reduce((m, q) => q.z > 300 && q.z < 372 && Math.abs(q.x - u) < Math.abs(m.x - u) ? q : m, { x: 1e9 }); pts.push([u, p.z + 45, p.y - 8, 4]); } for (const [a, b, l, w] of LOTS) for (const u of [-0.45, 0, 0.45]) for (const v of [-0.45, 0, 0.45]) pts.push([a + u * l, b + v * w, FLAT, 3]); pts.push([425, -75, -52, 16], [425, -30, -52, 12], [420, -115, -46, 10]); for (const s of [-1, 1]) pts.push([s * 560, -150, -80, 5], [s * 560, 0, -66, 5], [s * 560, 150, -78, 5], [s * 580, 300, -98, 5], [s * 660, 480, -128, 5], [s * 680, 660, -165, 5], [s * 680, 840, -198, 5], [s * 150, -215, -45, 4], [s * 300, -190, -60, 4], [s * 250, -350, -112, 5]); pts.push([0, -235, -45, 4], [0, -390, -112, 5], [0, 0, 0, 9], [-50, 40, 0, 9], [50, 40, 0, 9]);
        const A = 12, X0 = -900, Z0 = -700, NX = 151, NZ = 146, h = new Float32Array(NX * NZ), far = new Float32Array(NX * NZ); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = X0 + i * A, z = Z0 + j * A; let s = 0, w = 0, d = 1e9; for (const [a, b, y, k] of pts) { const q = (a - x) ** 2 + (b - z) ** 2, u = k / (q + 60) ** 1.6; s += y * u; w += u; if (k === 1 && q < d) d = q; } h[i * NZ + j] = s / w; far[i * NZ + j] = Math.sqrt(d); }
        return (l, x, z) => { const u = Math.max(0, Math.min(NX - 1.001, (x - X0) / A)), v = Math.max(0, Math.min(NZ - 1.001, (z - Z0) / A)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = l ? far : h, k = i * NZ + j; return (q[k] * (1 - f) + q[k + NZ] * f) * (1 - g) + (q[k + 1] * (1 - f) + q[k + NZ + 1] * f) * g; }; })();
    // 小山頭 [x, z, 高, 半徑]：前三個剛好在路上，路會自動變成山洞穿過去
    const KNOLL = [[60, 517, 38, 66], [90, 352, 32, 44], [-222, 438, 30, 50], [-470, 210, 30, 80], [500, 160, 34, 90], [470, 420, 26, 80]];
    const hump = (x, z) => { let s = 0; for (const [a, b, h, r] of KNOLL) { const d = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (d < 1) s += h * (1 - d) ** 2; } return s; };
    /* 後面、左後、右後的高山（擁有者 2026-12-31）：[x, z, 高, 半徑]；離公路 25 公尺以內不長高，路不會被蓋住 */
    const PEAK = [[-40, -470, 185, 240], [-215, -400, 103, 170], [165, -390, 116, 175], [-470, -350, 194, 260], [480, -350, 202, 260], [-700, -130, 129, 230], [710, -140, 129, 230], [300, -560, 129, 260]];
    const crest = (x, z) => { if (z > 140) return 0; let s = 0; for (const [a, b, h, r] of PEAK) { const d = Math.hypot(x - a, z - b) / r; if (d < 1) { const v = h * (1 - d) ** 1.25 * (0.72 + 0.62 * fold(x * 1.3 + a, z * 1.3)); s = Math.max(s, v) + 0.18 * Math.min(s, v); } } const room = Math.min(...LOTS.map(([a, b, l, w]) => Math.hypot(Math.max(0, Math.abs(x - a) - l / 2), Math.max(0, Math.abs(z - b) - w / 2)))); return s * S(20, 150, Math.min(room - 18, LAY(1, x, z))) * S(140, 20, z); };
    const base = (x, z) => {
        const r = Math.hypot(x, z), d = LAY(1, x, z), wild = Math.max(S(520, 850, Math.abs(x)), S(-260, -520, z)), low = S(890, 952, z + 14 * Math.sin(x / 70)) * S(1500, 1050, Math.abs(x));   // 越遠的山越低，店這座最高
        let y = LAY(0, x, z) + (fold(x, z) - 0.42) * (10 + 30 * S(25, 75, d)) * S(110, 200, r) + hump(x, z); y += (-135 + fold(x / 2.2, z / 2.2) * 120 + 30 * S(900, 1700, r) - y) * wild; y += crest(x, z);
        return y + (TOWN - y) * low;
    };
    // 溪谷：從右後方的山溝一路往下切到前面，兩邊是陡的岩壁
    const BROOK = (() => { const line = new T.CatmullRomCurve3([[232, 34], [262, 88], [248, 150], [272, 212], [262, 264], [238, 330], [264, 400], [246, 470], [222, 545], [250, 625], [232, 700], [262, 780], [235, 860], [222, 945], [236, 1020], [250, 1100]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'); line.arcLengthDivisions = 800; const l = line.getSpacedPoints(Math.round(line.getLength() / 5)); let y = 1e9; l.forEach((p, i) => { y = Math.min(y - 0.25, base(p.x, p.z) - (26 - 23 * S(830, 945, p.z)) * S(0, 22, i)); p.y = Math.max(y, TOWN - 1); }); return l; })();
    const wet = new Map(); BROOK.forEach(p => { const a = Math.floor(p.x / 40), b = Math.floor(p.z / 40); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (a + i) * 4096 + b + j; if (!wet.has(k)) wet.set(k, []); wet.get(k).push(p); } });
    const raw = (x, z) => { let h = base(x, z); for (const p of wet.get(Math.floor(x / 40) * 4096 + Math.floor(z / 40)) || []) { const d = Math.hypot(x - p.x, z - p.z); if (d < 46) h = Math.min(h, p.y - 0.8 + Math.max(0, d - 5) * 1.15 + 60 * S(30, 46, d)); } return h; };

    /* 環繞的山（擁有者 2026-12-26：「幫我用山環繞」「後面也要被山環繞，等於是一圈」）：店、停車場、湖坐在一個山谷裡，四面都是山，一整圈連在一起。一整圈差不多一樣高，約 20 公尺（擁有者 2026-12-26：「圍一圈的高度基本上要相同」），正前方只留一個小谷口讓瀑布流出去；
       後面那一段是長滿樹的緩坡（不用擋土牆），公路在這座山的背後，店這邊看不到也比較安靜。以 (0, 38) 為中心的橢圓，e＝1 是稜線（前半深 76、後半深 118 公尺）。回傳這一點新的高度 */
    /* 山谷是一個正圓（擁有者 2026-12-26：照 CD 標誌轉 90 度，D 在上圍住店、C 在下圍住湖，中間的空隙是公車路；整圈一樣高，只有左右兩個隧道進出） */
    /* 三個同心正圓（擁有者 2026-12-27：山一圈、河一圈、車道一圈都是正圓；車道的 12 點鐘在店的正後方；橫的公路左邊剛好 9 點鐘、右邊剛好 3 點鐘）。
       圓心在公路正中間 (0, 36)；車道半徑 76、河 88、山的稜線 124 公尺。GATE_IN／GATE_OUT＝隧道裡外兩個洞口離圓心多遠 */
    const CIRCLE = { z: 36, r: 124, river: 88, lane: 76, half: 3.5, drive: 77.625 }, GATE_IN = 97, GATE_OUT = 150, RING = (x, z, h) => { const e = 1 + (Math.hypot(x, z - CIRCLE.z) - CIRCLE.r) / 100; if (e < 0.6 || e > 3.6) return h; h += (0.32 - h) * S(1, 0.7, e); const top = 19.5 + (noise(x / 27 + 9, z / 27 + 4) - 0.5) * 2, u = Math.max(0, Math.min(1, (e - 0.7) / 0.3)), t = e < 1 ? -1.5 + (top + 1.5) * (u + (u * u * (3 - 2 * u) - u) * 0.7) : top - 74 * Math.max(0, e - 1.03) + 9 * (noise(x / 38 + 21, z / 38 + 13) - 0.5) * S(1.08, 1.4, e), d = Math.max(0, t - h); return h + d * d / (d + 1.5 + 7 * S(1.05, 1.5, e)); };   // 外側整圈都是約 33 度的緩坡，不會有一邊特別陡（擁有者 2026-12-27：前面太陡、右下角像被削掉）
    const COURSE = [WAY].map(() => {
        const C = ROAD, N = C.length;
        const way = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); });
        // HEAD：哪一段是山洞（1）、哪一段是橋（2）、其他是一般路面（0）
        const kind = new Array(N).fill(0), over = C.map((p, i) => [-7, 0, 7].map(s => raw(p.x - Math.sin(way[i]) * s, p.z + Math.cos(way[i]) * s) - p.y)), mark = (type, seed, keep, least) => { for (let i = type === 2 ? 34 : 6; i < N - 6; i++) if (!kind[i] && seed(over[i])) { let a = i, b = i; while (a > (type === 2 ? 34 : 6) && !kind[a - 1] && keep(over[a - 1])) a--; while (b < N - 7 && !kind[b + 1] && keep(over[b + 1])) b++; if (b - a >= least) for (let j = a; j <= b; j++) kind[j] = type; i = b; } };
        mark(1, o => Math.min(...o) > 13, o => Math.min(...o) > 9.5, 9); mark(2, o => Math.max(...o) < -7, o => Math.max(...o) < -3, 7);
        const gates = []; for (let i = 1; i < N; i++) if ((kind[i] === 1) !== (kind[i - 1] === 1)) { const into = kind[i] === 1, j = into ? i : i - 1, d = way[j] + (into ? 0 : PI); gates.push({ x: C[j].x, y: C[j].y, z: C[j].z, dx: Math.cos(d), dz: Math.sin(d) }); }
        // 車子走的一圈：靠右上山 → 山頂廣場繞一圈 → 靠右下山 → 山下廣場繞一圈
        // 彎道加寬：彎越急，路面兩側各多寬一點（最多 1.4 公尺），對向的大車才不會擦到
        const tight = C.map((_, i) => { const d = way[Math.min(N - 1, i + 4)] - way[Math.max(0, i - 4)]; return 1.4 * S(0.003, 0.045, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / (8 * STEP)); }), grow = tight.map((_, i) => { let s = 0, m = 0; for (let j = Math.max(0, i - 5); j <= Math.min(N - 1, i + 5); j++) { s += tight[j]; m++; } return s / m; });
        const side = 1.3, lane = (i, w) => { const s = w + Math.sign(w) * grow[i] * 0.88; return new T.Vector3(C[i].x - Math.sin(way[i]) * s, C[i].y, C[i].z + Math.cos(way[i]) * s); }, round = (i, back) => { const d = way[i] + (back ? PI : 0), cx = C[i].x + Math.cos(d) * LOOP, cz = C[i].z + Math.sin(d) * LOOP, l = []; for (let a = 150; a >= -150; a -= 25) { const t = d + a * PI / 180; l.push(new T.Vector3(cx + Math.cos(t) * LOOP * 0.68, C[i].y, cz + Math.sin(t) * LOOP * 0.68)); } return l; };
        const ring = new T.CatmullRomCurve3([...C.map((_, i) => i).filter(i => i % 3 === 0 && i < N - 4).map(i => lane(i, side)), ...round(N - 1), ...C.map((_, i) => N - 1 - i).filter(i => i % 3 === 0 && i > 3 && i < N - 4).map(i => lane(i, -side)), ...round(0, true)], true, 'centripetal'); ring.arcLengthDivisions = 9000;
        const n = Math.round(ring.getLength() / STEP), P = ring.getSpacedPoints(n).slice(0, n), at = i => P[(i % n + n) % n];
        // 每一點的方向、彎的程度（正負＝往哪邊彎）、車速；彎越急開越慢，換算成跑到那一點要幾秒
        const dir = P.map((p, i) => { const a = at(i - 1), b = at(i + 1); return Math.atan2(b.z - a.z, b.x - a.x); }), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let bend = dir.map((_, i) => wrap(dir[(i + 2) % n] - dir[(i - 2 + n) % n]) / (4 * STEP)); const soft = (l, w) => l.map((_, i) => { let s = 0; for (let j = -w; j <= w; j++) s += l[(i + j + n) % n]; return s / (2 * w + 1); }); bend = soft(bend, 1);
        const speed = soft(bend.map(b => Math.max(8, Math.min(27, Math.sqrt(8 / Math.max(0.004, Math.abs(b)))))), 4), time = [0]; for (let i = 0; i < n; i++) time.push(time[i] + STEP / speed[i]);
        const broad = P.map(p => { let b = 1e9, g = 0; C.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < b) { b = d; g = grow[i]; } }); return g; });
        return { C, way, N, kind, gates, grow, broad, P, n, dir, bend, time, lap: time[n], ends: [[C[0], way[0] + PI], [C[N - 1], way[N - 1]]].map(([p, d]) => new T.Vector3(p.x + Math.cos(d) * LOOP, p.y, p.z + Math.sin(d) * LOOP)) };
    });
    /* 客人走的路（擁有者 2026-12-26：進來、出去都要經過山洞）：從山路岔出來 → 穿過一座小山的山洞 → 店左邊的停車場。車道靠裡面、人行道靠湖這邊，一起穿過山洞。
       車和走路的客人都從山洞裡出現、走進山洞才離開，不會開到山路上，所以晚上比賽也不會撞在一起 */
    const VISIT = (() => { const c = COURSE[0].C, J = c.reduce((m, p) => Math.hypot(p.x + 168, p.z + 27) < Math.hypot(m.x + 168, m.z + 27) ? p : m), line = new T.CatmullRomCurve3([[-35, 36], [-55, 36], [-75, 36], [-100, 36], [-125, 36], [-150, 36], [-160, 32], [-167, 18], [-169, 0], [J.x, J.z]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), N = Math.round(line.getLength() / 2) + 1, C = line.getSpacedPoints(N - 1), way = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); });
        const at = x => C.findIndex(p => p.x < x), a = at(-GATE_IN), b = at(-GATE_OUT); C.forEach((p, i) => { p.y = 0.06 + (J.y - 0.09) * S(b, N - 4, i); }); const gate = (i, s) => ({ x: C[i].x, y: C[i].y, z: C[i].z, dx: Math.cos(way[i]) * s, dz: Math.sin(way[i]) * s }); return { C, way, N, a, b, gates: [gate(a, 1), gate(b, -1), { x: GATE_IN, y: 0.06, z: 36, dx: 1, dz: 0 }, { x: GATE_OUT, y: 0.06, z: 36, dx: -1, dz: 0 }] }; })();
    // 右邊隧道的另一頭：從山外面出來，接到右邊的山路，跟左邊對稱
    const EAST = (() => { const J = COURSE[0].C.reduce((m, p) => Math.hypot(p.x - 174, p.z + 39) < Math.hypot(m.x - 174, m.z + 39) ? p : m), line = new T.CatmullRomCurve3([[138, 36], [150, 36], [160, 32], [168, 18], [172, 0], [J.x, J.z]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), N = Math.round(line.getLength() / 2) + 1, C = line.getSpacedPoints(N - 1), way = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); }), b = C.findIndex(p => p.x > GATE_OUT); C.forEach((p, i) => { p.y = 0.06 + (J.y - 0.09) * S(b, N - 4, i); }); return { C, way, N, b }; })();
    /* 環園車道（擁有者 2026-12-27：車道也是正圓，12 點鐘方向在店的正後方，停車場從那裡進去）：雙線道、靠右走，總寬 7 公尺（兩線各 3.25 公尺＋兩側路肩各 0.25 公尺；市區道路及附屬工程設計標準第 11 條：服務道路每線最少 2.8、主次要道路 3.0 公尺）。
       貨車、垃圾車、店員的車：右邊山洞進來 → 右轉進車道 → 12 點鐘 → 左邊接回公路 → 左邊山洞出去。
       SPUR[0]＝12 點到 9 點、[1]＝12 點到 3 點、[2]＝9 點經過 6 點到 3 點；out＝哪一邊是圓的外側 */
    const arc = (a, b, N, out) => { const C = Array.from({ length: N }, (_, i) => { const t = a + (b - a) * i / (N - 1); return new T.Vector3(CIRCLE.lane * Math.sin(t), 0.1, CIRCLE.z - CIRCLE.lane * Math.cos(t)); }), way = C.map((_, i) => { const t = a + (b - a) * i / (N - 1), s = Math.sign(b - a); return Math.atan2(s * Math.sin(t), s * Math.cos(t)); }); return { C, way, N, out }; };
    const EDGE0 = Math.acos(3.45 / CIRCLE.lane), SPUR = [arc(0, -EDGE0, 70, 1), arc(0, EDGE0, 70, -1), arc(-PI + EDGE0, -2 * PI + PI - EDGE0, 140, 1)];
    // 店對面：左邊汽車停車場、右邊機車腳踏車停車場、中間的廣場、雙線馬路（擁有者 2026-12-26：要整合漂亮、路寬一點、雙向都有公車）。路的中心線 z=36、寬 7 公尺；兩邊的公車站以 (0, 36) 對稱
    const LOT = [[-42, -23, 39, 61], [23, 42, 39, 61], [-29.6, 29.6, 26.8, 39.5], [-30, 30, 39, 45.4], [-97, 97, 32, 40], [-20, 20, -37, -15]], lot = (x, z, r = 0) => LOT.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);
    // 公車月台比廣場高 16 公分、長 25 公尺，靠斑馬線那頭是 1:12 的斜坡
    const kerb = (x, z) => { if (Math.abs(z - 36) < 3.45 || Math.abs(z - 36) > 6.25) return 0; const u = Math.abs(x); return 0.16 * Math.max(0, Math.min(1, (u - 1.98) / 1.92, (28.95 - u) * 50)); };
    const onVisit = (x, z) => { if (x > -34 || x < -126 || z < 20 || z > 46) return null; let d = 1e9, y = 0; for (const p of VISIT.C) { const k = Math.hypot(p.x - x, p.z - z); if (k < d) { d = k; y = p.y; } } return d < 11 ? [y, S(11, 5.8, d), d < 5.8] : null; };
    /* 貨車、垃圾車、店員的車走的線：u＝離 12 點鐘多遠（右正左負，公尺），從右往左開；side＝往圓心那邊靠多少（停靠格）；turn＝多轉一點角度 */
    const RIDE = [-1, 1].map(s => { const R = CIRCLE.drive, t1 = Math.acos(10.5 / R), l = Array.from({ length: 81 }, (_, i) => { const t = t1 * i / 80; return new T.Vector3(s * R * Math.sin(t), 0.06, CIRCLE.z - R * Math.cos(t)); }), x0 = l[80].x + s * 8.75; for (let i = 1; i <= 14; i++) { const t = i / 28 * PI; l.push(new T.Vector3(x0 - s * 8.75 * Math.cos(t), 0.06, 25.5 + 8.75 * Math.sin(t))); } l.push(new T.Vector3(s * (GATE_IN + 18), 0.08, 34.25)); const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + l[i].distanceTo(l[i - 1])); return { l, d, len: d[d.length - 1] }; });
    const taken = () => {}, clear = () => true;   // 工作車不再開上山路，不用等比賽
    let used = false, wait = 0, before = 0;
    const spotAt = u => { const { l, d, len } = RIDE[u > 0 ? 1 : 0], v = Math.min(len, Math.abs(u)); let i = 0; while (i < d.length - 2 && d[i + 1] < v) i++; const f = (v - d[i]) / (d[i + 1] - d[i]); return [l[i].x + (l[i + 1].x - l[i].x) * f, l[i].y, l[i].z + (l[i + 1].z - l[i].z) * f]; };
    function ride(g, u, side = 0, turn = 0) {
        g.rotation.order = 'YZX'; if (Math.abs(u) > RIDE[0].len) return false; const [x, y, z] = spotAt(u), A = spotAt(u + 1.4), B = spotAt(u - 1.4), dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1;
        g.position.set(x + dz / l * side, y, z - dx / l * side); g.rotation.set(0, turn - Math.atan2(dz, dx), 0); return true;
    }
    const LINK = (() => { const p = COURSE[0].ends[0], l = []; for (let i = 0; i <= 8; i++) l.push(new T.Vector3(p.x, p.y + (TOWN + 0.5 - p.y) * S(1, 8, i), p.z + 5 + (969 - p.z - 5) * i / 8)); return l; })();   // 山路起點到市區大馬路的一小段
    const GATE = COURSE.flatMap(c => c.gates), SPAN = COURSE.flatMap(c => c.C.flatMap((p, i) => c.kind[i] === 2 ? [p] : [])), cells = new Map(), CELL = 32, key = (a, b) => a * 4096 + b; [...COURSE, { C: LINK, ends: [] }, { C: LOTS.flatMap(([a, b, l, w]) => { const g = []; for (let u = -l / 2 + 5; u <= l / 2 - 4; u += 9) for (let v = -w / 2 + 5; v <= w / 2 - 4; v += 9) g.push(new T.Vector3(a + u, FLAT + 0.45, b + v)); return g; }), ends: [] }, { C: LINKS.flatMap(C => C.map(p => new T.Vector3(p.x, p.y + 0.3, p.z))), ends: [], door: VISIT.gates }, { C: BACK.map(p => new T.Vector3(p.x, p.y + 0.3, p.z)), ends: [] }, ...SPUR.map(s => ({ C: s.C.map(p => new T.Vector3(p.x, p.y + 0.42, p.z)), ends: [], door: VISIT.gates })), { C: VISIT.C.filter((_, i) => i <= VISIT.a).map(p => new T.Vector3(p.x, p.y + 0.42, p.z)), ends: [], door: VISIT.gates }, { C: [[-38, 43], [-32, 43], [-26, 46], [-38, 51], [-32, 51], [-26, 51], [-38, 59], [-32, 59], [-26, 59], [38, 43], [32, 43], [26, 46], [38, 51], [32, 51], [26, 51], [38, 59], [32, 59], [26, 59], [-15, -34], [-9, -34], [9, -34], [15, -34]].map(([x, z]) => new T.Vector3(x, 0.45, z)), ends: [] }].forEach(c => [...c.C.filter((_, i) => !c.kind || !c.kind[i]), ...c.ends].forEach(p => { p.gate = (c.door || GATE).filter(g => Math.hypot(g.x - p.x, g.z - p.z) < 34); const k = key(Math.floor(p.x / CELL), Math.floor(p.z / CELL)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }));
    function near(x, z) {   // 最近的山道有多遠、那附近的路面多高
        const a = Math.floor(x / CELL), b = Math.floor(z / CELL); let best = 1e9, sum = 0, w = 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of cells.get(key(a + i, b + j)) || []) { if (p.gate.length && p.gate.some(g => (x - g.x) * g.dx + (z - g.z) * g.dz > 5 && Math.abs((x - g.x) * g.dz - (z - g.z) * g.dx) < 40)) continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; const k = 1 / (d + 4) ** 3; sum += p.y * k; w += k; } return [Math.sqrt(best), w ? sum / w : 0];
    }
    const under = new Map(); SPAN.forEach(p => { const a = Math.floor(p.x / 16), b = Math.floor(p.z / 16); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(a + i, b + j); if (!under.has(k)) under.set(k, []); under.get(k).push(p); } });
    const below = (x, z, r) => { let y = 1e9; for (const p of under.get(key(Math.floor(x / 16), Math.floor(z / 16))) || []) if (Math.hypot(p.x - x, p.z - z) < r) y = Math.min(y, p.y); return y; };   // 上面有橋：地面不能高過橋面
    /* 店周圍的世外桃源（擁有者 2026-12-26：我的店要像山林間的世外桃源）：店前面一塊平緩的園子，中間一座湖；
       後山岩壁一道瀑布，溪水從路底下過去、繞過店的右邊流進湖裡，再從園子前緣落下去。湖面比店低，樹都不會擋到店 */
    const yard = (x, z) => Math.hypot(x / 110, (z - 41) / (z < 41 ? 53 : 80)), POND = { x: 0, z: 61, a: 30, b: 11, y: -0.1 }, wave = () => 1,   // 湖刪掉了（擁有者 2026-12-27），這裡變成一片綠地，步道還是繞著它走
         pond = (x, z) => { const u = (x - POND.x) / POND.a, v = (z - POND.z) / POND.b; return Math.hypot(u, v) * wave(Math.atan2(v, u)); }, shore = (t, k) => [POND.x + Math.cos(t) * POND.a * k / wave(t), POND.z + Math.sin(t) * POND.b * k / wave(t)];
    /* 山路沿途的茶園、土地公廟、老水泥橋、纜車與溫泉村；
       位置和造型都是自己設計的，不照任何一座真的山，也不寫地名 */
    const KEEP = [[-70, 270, 11], [-150, 310, 24], [130, 398, 24], [-285, 124, 18], [-460, 500, 14], [-432, 110, 16], [-560, 130, 62], [-600, 360, 84], [520, 330, 26]], PYLONS = [[-690, 60], [-745, 170], [-790, 290]];
    /* 左上、右上兩片山林（擁有者 2026-12-26 晚上：沒有設計）：樹長滿、梯田茶園、點著燈的步道、林間小屋、山頂觀景台 */
    const corner = (x, z) => S(300, 430, Math.abs(x)), FARM = [[-118, 262, 24], [-196, 282, 24], [60, 402, 30], [-70, 610, 26], [330, 668, 24], [-300, 640, 26]], LODGE = [[126, 240], [-16, 362], [-136, 396], [300, 306], [-334, 546], [12, 707], [462, 666], [-384, 728]];
    const plain = (x, z) => { const h = RING(x, z, raw(x, z)); return h + (0.32 - h) * S(96, 90, Math.hypot(x, z - CIRCLE.z)); };
    const land0 = (x, z) => { const [d, y] = near(x, z), h = plain(x, z); const w = z > 120 && z < 240 && Math.abs(x) < 170 ? 33 : 25; return Math.min(d > w + 1 ? h : y - 0.55 + (h - y + 0.55) * S(LOOP + (w > 25 ? 0 : 3), w, d), below(x, z, 8) - 1.4); };

    const beside = i => { const p = VISIT.C[i], a = VISIT.way[i]; return [p.x - Math.sin(a) * 4.7, p.z + Math.cos(a) * 4.7]; }, TRAIL = [[-10.5, 7.4], [-20, 7.5], [-30, 7.7], [-41, 9.4], [-43.1, 13], [-43.1, 24], [-44.2, 28.4], [-47.5, 30.2], [-62, 28], [-71, 26.6], [-80, 26.6], beside(VISIT.a - 3), beside(VISIT.a), beside(VISIT.a + 4)];   // 客人走進來的石板路：從山洞裡走出來，知道的人才找得到（擁有者 2026-12-26：店是隱密的，會來的都是慕名而來）
    /* 河：12 點鐘從後山流下來 → 分成左右兩條，沿著山的內側各繞半圈（正圓）→ 6 點鐘合起來，從山底下的水道流出去 */
    const RILL = (() => { const { z: cz, r: cr, river: R } = CIRCLE, half = s => Array.from({ length: 101 }, (_, i) => { const t = i / 100 * PI; return [s * R * Math.sin(t), cz - R * Math.cos(t), -0.45 - 1.25 * i / 100]; }), spaced = l => { const line = new T.CatmullRomCurve3(l.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'); return line.getSpacedPoints(Math.round(line.getLength() / 2)); };
        const V = ([x, z, y]) => Object.assign(new T.Vector3(x, y, z), { wide: 2.6, hide: false }), src = spaced([[0, -84], [0, -74], [0, cz - R - 1]]); let y = 1e9;
        const under = p => { const [d, r] = near(p.x, p.z); p.hide = d < 6.5; p.road = r; return d < 13 ? r - 2.5 : 1e9; };   // 過馬路走箱涵：水面一定比路低，路底下才有空間讓水過
        src.forEach((p, i) => { y = Math.max(-0.42, Math.min(y - 0.03, land0(p.x, p.z) - 0.5, under(p))); p.y = y; p.wide = 2.6; });
        // 園區裁切線在 z=-55.48，將跌水落點留在上游，潭尾接回原河線。
        for (const p of src) {
            if (p.z < -70 || p.z > -55) continue;
            const pool = Math.max(0, 1 - ((p.z + 61) / 5) ** 2);
            p.wide = 2.6 + 2.6 * pool;
            if (!p.hide && p.z < -65) p.y = Math.max(p.y, 2.45);
            if (p.z > -65) p.y = -.42;
        }
        const out = spaced([[0, cz + R], [0, 140], [0, 170], [-3, 194], [-2, 222], [2, 248], [12, 270], [50, 284], [110, 288], [180, 280], [258, 272]]); y = -1.7; out.forEach(p => { const h = land0(p.x, p.z) - 0.5, r = under(p); if (h > y + 2.4 && p.z < 192) p.hide = true; else if (p.z > cz + cr) y = Math.min(y - 0.03, h, r); p.y = y; p.wide = 2.6; });
        return [[...src, ...half(1).map(V)], half(-1).map(V), out]; })();
    const REACH = RILL.map(l => { const v = l.filter(p => !p.hide && p.wide > 0.3); return { v, a: Math.min(...v.map(p => p.x)) - 14, b: Math.max(...v.map(p => p.x)) + 14, c: Math.min(...v.map(p => p.z)) - 14, d: Math.max(...v.map(p => p.z)) + 14 }; });
    const rill = (x, z) => { let d = 1e9, y = 0; for (const l of REACH) if (x > l.a && x < l.b && z > l.c && z < l.d) for (const p of l.v) { const k = Math.hypot(x - p.x, z - p.z); if (k < d) { d = k; y = p.y; } } return [d, y]; };
    const foot = (x, z) => { if (lot(x, z) || (Math.abs(x) < 5 && z >= 9 && z < 46) || (Math.abs(x) < 17 && z > 27 && z < 34)) return 0.08 + kerb(x, z); const v = onVisit(x, z); if (v) { const h = land(x, z) - 0.08; return v[2] ? v[0] + 0.12 : h + (v[0] + 0.12 - h) * v[1]; } const u = pond(x, z); if (u < 1.75) return Math.max(land(x, z) - 0.1, POND.y + 0.4); const h = land(x, z) - 0.08; return h; };   // 走路的人腳踩多高
    const land = (x, z) => { let h = land0(x, z); const [d, y] = rill(x, z), out = Math.hypot(Math.max(0, Math.abs(x) - 27), Math.max(0, z - 9.4, -19 - z)); if (out < 9) h += (0.33 - h) * S(9, 0.5, out) * S(4, 8, near(x, z)[0]);   // 店的草地邊緣接到山坡，不會有一道落差
        // 兩岸與店面齊平。橋下切出一條淺水道，東側車道架過溪谷。
        if (z > 8 && z < 47 && Math.abs(x) < 54) {
            const edge = Math.max(Math.abs(x) - 44, z - 40, 10 - z);
            h += (0.32 - h) * S(6, 0, edge);
            if (Math.abs(x) < 25) {
                const bend = 1.7*Math.sin(x*0.43)*S(4,13,Math.abs(x));
                h -= 2.6 * S(25, 15, Math.abs(x)) * S(17, 20.5+bend, z) * S(27, 23.5+bend, z);
            }
        }
        if (x > 42 && x <= GATE_IN + 2 && Math.abs(z-36)<12)
            h += (0.18-h)*S(12,6,Math.abs(z-36));
        if (z > -66 && z < -56 && Math.abs(x)<8) {
            const r = Math.hypot(x/5.6,(z+61)/5);
            h = Math.min(h, -1.3 + 2.6 * S(.82,1.32,r));
        }
        return d < 14 ? Math.min(h, y - 0.7 + Math.max(0, d - 1.8) * 0.8) : h; };

    /* 客人山洞上面蓋的山坡（擁有者 2026-12-26：把山洞埋進山裡）：從洞口門框往後長成一座小丘，兩側斜斜落到地面，只露出洞口。t＝往山裡多深、s＝離路中心多遠；回傳比原本地面高多少 */
    const PORTAL = VISIT.gates.map((g, i) => ({ ...g, far: i % 2 ? 15 : 30 }));
    const cover = (g, t, s, x, z) => { const a = Math.abs(s); if (t < 0 && a < 7.3) return 0; const top = g.y + (8.4 + 2 * S(0, 8, t)) * (1 - S(6.6, 19, a)) * (1 - S(g.far * 0.4, g.far, t)) * (t < 0 ? Math.max(0, 1 + t / (0.75 * (a - 7.3) + 0.01)) : 1), d = top - land(x, z) + 0.3; return d > 0 ? d * d / (d + 1.4) : 0; };
    const buried = (x, z) => Math.max(...PORTAL.map(g => { const u = x - g.x, v = z - g.z, t = u * g.dx + v * g.dz, s = v * g.dx - u * g.dz; return t > -10 && t < g.far && Math.abs(s) < 20 ? cover(g, t, s, x, z) : 0; }));

    const CITY = { x: COURSE[0].ends[0].x, z: 966, b: 64, nx: 17, nz: 20 }, urban = (i, j) => { const x = (i + 0.5) * 64, z = (j + 0.5) * 64, edge = 0.34 * (noise(i / 2.3 + 60, j / 2.3 + 8) - 0.5); return i >= -CITY.nx && i < CITY.nx && j >= 0 && j < CITY.nz && Math.hypot(x / 1060, (z - 820) / 900) + edge < 0.86 && (j > 1 || Math.abs(i + 0.5) < 2 || noise(i / 1.9 + 11, j + 3) > 0.32 + 0.16 * (1 - j)); }, inCity = (x, z) => urban(Math.floor((x - CITY.x) / 64), Math.floor((z - CITY.z) / 64));   // 哪幾格是市區：邊緣有進有出，不是一個方塊
    const INNS = (() => { const k = COURSE[0], l = []; for (let i = 12; i < k.N && l.length < 11; i += 4) if (!k.kind[i]) for (const s of [-1, 1]) { const x = k.C[i].x - Math.sin(k.way[i]) * 15 * s, z = k.C[i].z + Math.cos(k.way[i]) * 15 * s; if (near(x, z)[0] > 13 && !l.some(p => Math.hypot(p[0] - x, p[1] - z) < 17) && Math.abs(land(x + 5, z) - land(x - 5, z)) < 7) l.push([x, z, k.way[i], l.length]); } return l; })();
    const ROPE = [[-460, 500], [-454, 400], [-448, 300], [-440, 200], [-432, 110]].map(([x, z], i, l) => new T.Vector3(x, land(x, z) + (i && i < l.length - 1 ? 20 : 9), z));
    const ground = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), leaf = new T.MeshStandardMaterial({ roughness: 1 }), tar = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), smoke = new T.PointsMaterial({ color: '#ffffff', map: glow.map, size: 5, transparent: true, opacity: 0.3, depthWrite: false }), petal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide, emissive: '#5d8a66', emissiveIntensity: 0 }), obj = new T.Object3D(); obj.rotation.order = 'YZX';
    // 山嵐：離店很遠的低谷裡一層淡淡的霧，越低越濃；店附近和公路完全沒有
    const eye = { value: new T.Vector4(0, 0, 0, 0) };   // 鏡頭在哪裡；w＝要不要讓開
    const AWAY = '\n #ifdef USE_INSTANCING\n { vec3 o = instanceMatrix[3].xyz; float far = length(uEye.xz); vec2 to = uEye.xz / max(far, 1.0); float u = dot(o.xz, to), v = abs(dot(o.xz, vec2(-to.y, to.x))); if (uEye.w > 0.5 && u > 9.0 && u < far + 14.0 && v < 21.0 && o.y + 9.0 > uEye.y * u / far * 0.8 - 1.5) transformed *= 0.0; }\n #endif\n';
    // 柏油路面：近看有細細的石粒和輪子壓過的深淺，遠看是平的；只算路面那種灰色，不多花一次繪製
    tar.onBeforeCompile = q => { q.vertexShader = 'varying vec3 vRoad;\n' + q.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vRoad = (modelMatrix * vec4(transformed, 1.0)).xyz;'); q.fragmentShader = 'varying vec3 vRoad;\nfloat grit(vec2 p) { p = fract(floor(p) * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract(p.x * p.y * 17.0); }\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float on = step(distance(vColor.rgb, vec3(0.147, 0.162, 0.188)), 0.012) * (1.0 - smoothstep(14.0, 60.0, distance(cameraPosition, vRoad))); if (on > 0.0) { vec2 p = mat2(0.82, 0.57, -0.57, 0.82) * mod(vRoad.xz, 512.0) + 700.0; diffuseColor.rgb *= 1.0 + on * (0.12 * (grit(p * 13.0) - 0.5) + 0.12 * (grit(p.yx * 29.0) - 0.5)); } }'); };
    [ground, leaf, petal].forEach(m => { m.onBeforeCompile = q => { q.uniforms.uEye = eye; q.vertexShader = 'uniform vec4 uEye;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + AWAY); if (m === petal) return; q.vertexShader = 'varying vec3 vFar;\n' + q.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vec4 far4 = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n far4 = instanceMatrix * far4;\n #endif\n vFar = (modelMatrix * far4).xyz;');
        q.fragmentShader = 'varying vec3 vFar;\n' + q.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n #ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.7 * smoothstep(800.0, 1250.0, length(vec2(vFar.x, vFar.z > 0.0 ? vFar.z * 0.6 : vFar.z))) * (1.0 - smoothstep(-40.0, 130.0, vFar.y + 30.0 * sin(vFar.x * 0.006) + 24.0 * sin(vFar.z * 0.008 + 1.0))));\n #endif'); }; });
    const river = z => 222 + 34 * Math.sin((z - 966) / 210) + 0.05 * (z - 966);   // 市區的河：從山裡的溪接下來
    /* 一到十二月（擁有者 2026-12-26：模擬春夏秋冬）：不多加任何模型，只在上色時調整。HUE＝整片綠的偏色、turn＝幾成的樹轉黃綠、bloom＝幾成的樹開淡花、snow＝高山頂的薄雪 */
    // 日系動漫四季鮮明色盤：四季都有清透漂亮的色彩層次，不灰暗枯髒
    const YEAR = [
        [[1.02, 1.08, 1.06], 0.08, 0, 0.85], [[1.05, 1.12, 1.04], 0.04, 0.08, 0.45],
        [[1.14, 1.22, 0.98], 0, 0.28, 0], [[1.16, 1.25, 0.96], 0, 0.16, 0],
        [[1.10, 1.24, 0.96], 0, 0, 0], [[1.02, 1.22, 0.98], 0, 0, 0],
        [[0.98, 1.20, 0.96], 0, 0, 0], [[1.00, 1.18, 0.94], 0, 0, 0],
        [[1.08, 1.14, 0.92], 0.08, 0, 0], [[1.14, 1.08, 0.90], 0.24, 0, 0],
        [[1.12, 1.04, 0.90], 0.42, 0, 0], [[1.04, 1.14, 1.02], 0.14, 0, 0.28]
    ];
    const sea = { hue: { value: new T.Color(1, 1, 1) }, mix: { value: new T.Vector3() } }, timeU = { value: 0 }, nightU = { value: 0 }, skyRefU = { value: new T.Color('#7cd8ff') }, skyTmp = new T.Color(), month = m => { const [h, a, b, s] = YEAR[m]; sea.hue.value.setRGB(...h); sea.mix.value.set(a, b, s); };
    // 細膩流動水面＋偽鏡面天空倒影著色器（GPU 直接算波紋、瀑布水絲與菲涅爾天空倒影，0 新增模型／繪製次數）
    function flow(mat, key = 'w') {
        const was = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'flow-' + key;
        mat.onBeforeCompile = (q, r) => {
            if (was) was.call(mat, q, r);
            q.uniforms.uTime = timeU; q.uniforms.uSkyRef = skyRefU; q.uniforms.uNight = nightU;
            q.vertexShader = 'uniform float uTime; varying vec3 vWat;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWat = wp; transformed.y += 0.022 * sin(wp.x * 0.55 + uTime * 2.1) * cos(wp.z * 0.45 - uTime * 1.7); }\n');
            q.fragmentShader = 'uniform float uTime, uNight; uniform vec3 uSkyRef; varying vec3 vWat;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float t = uTime; float warp = sin(vWat.x * 0.22 + vWat.z * 0.19 - t * 0.85) * 1.4 + cos(vWat.x * 0.13 - vWat.z * 0.27 + t * 0.65) * 1.1; float w1 = sin(vWat.z * 0.85 + vWat.x * 0.18 + warp - t * 1.65); float w2 = sin(vWat.z * 1.45 - vWat.x * 0.34 - warp * 0.7 + t * 1.25); float ripple = 0.5 + 0.5 * (w1 * 0.6 + w2 * 0.4); float crest = smoothstep(0.86, 0.99, w1 * 0.65 + w2 * 0.35) * 0.18; float white = smoothstep(0.68, 0.94, dot(diffuseColor.rgb, vec3(0.333))); float rush = 0.5 + 0.5 * sin(vWat.y * 1.45 + vWat.z * 0.65 + t * 7.2 + sin(vWat.x * 0.8)); vec3 vDir = normalize(cameraPosition - vWat); float fres = pow(1.0 - max(0.0, vDir.y), 2.35); diffuseColor.rgb *= 0.94 + 0.11 * ripple; diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSkyRef, vec3(0.95, 0.99, 1.0), 0.24), fres * mix(0.46, 0.28, uNight) * (1.0 - white * 0.72)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 1.0, 1.0), crest + white * rush * 0.24); }\n');
            if (key !== 'stream') return;
            /* 河和瀑布（擁有者 2026-12-27：水沒有流動感，像一片紙）：水紋順著河道往下跑。aRun＝沿河多遠、離中心幾公尺、多陡（-1 是湖面） */
            q.vertexShader = 'attribute vec3 aRun; varying vec3 vRun;\n' + q.vertexShader.replace('#include <begin_vertex>', 'vRun = aRun;\n#include <begin_vertex>');
            q.fragmentShader = 'varying vec3 vRun;\nfloat h21(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract(p.x * p.y * 17.0); }\nfloat vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vRun.z > -0.5) { float s = vRun.x, c = vRun.y, k = smoothstep(0.08, 0.7, vRun.z), t = uTime, far = smoothstep(90.0, 260.0, length(cameraPosition - vWat)); c += 0.5 * (vn(vec2(s * 0.35 - t * 0.6, 3.0)) - 0.5);\nfloat fall = 0.55 * vn(vec2(c * 2.6 + 40.0, (s - t * 6.5) * 0.32)) + 0.3 * vn(vec2(c * 5.5 + 90.0, (s - t * 8.5) * 0.55)) + 0.15 * vn(vec2(c * 1.1, (s - t * 5.0) * 1.3));\nfloat calm = 0.6 * vn(vec2(c * 1.5 + 11.0, (s - t * 1.9) * 0.42)) + 0.4 * vn(vec2(c * 3.2 + 70.0, (s - t * 2.6) * 0.9));\nvec3 deepC = vec3(0.02, 0.27, 0.46), midC = vec3(0.05, 0.47, 0.66), foamC = vec3(0.93, 0.99, 1.0);\nvec3 slow = mix(deepC, midC, smoothstep(0.3, 0.62, calm)); slow = mix(slow, foamC, 0.55 * smoothstep(0.66, 0.78, calm)); float bank = smoothstep(1.7, 2.7, abs(c) + 1.1 * (calm - 0.5)) * step(abs(vRun.y), 3.4); slow = mix(slow, foamC, 0.6 * bank);\nvec3 fast = mix(vec3(0.10, 0.50, 0.68), foamC, smoothstep(0.30, 0.62, fall)); vec3 w = mix(slow, fast, k); w = mix(w, foamC, smoothstep(0.0, 0.5, k) * smoothstep(1.0, 0.5, k) * smoothstep(0.42, 0.62, 0.5 * calm + 0.5 * fall) * 0.8);\nvec3 flat3 = mix(vec3(0.05, 0.43, 0.62), vec3(0.72, 0.89, 0.95), k); w = mix(w, flat3, far * 0.55); diffuseColor.rgb = w * diffuse; }\n'); 
        };
        return mat;
    }
    const gale = window.Kit105 && window.Kit105.wind;    // 即時風力，沒風時幾乎不動
    function season(m, key) {
        const was = m.onBeforeCompile, own = m.customProgramCacheKey, isGround = key === 'ground' || key === 'grass';
        m.customProgramCacheKey = () => 'sea-' + key; m.onBeforeCompile = (q, r) => {
            was.call(m, q, r); if (gale) q.uniforms.uGale = gale.power; q.uniforms.uHue = sea.hue; q.uniforms.uSea = sea.mix; q.uniforms.uTime = timeU; q.uniforms.uSkyRef = skyRefU; q.uniforms.uNight = nightU;
            // 山風吹拂（GPU 頂點微擺，樹根固定、樹梢隨陣風波浪搖曳；岩石與倒木不擺動）＋樹梢高度傳遞供逆光金邊使用
            const wind = isGround ? '\nvTop = 0.0;\n' : '\nvTop = clamp((transformed.y - 0.7) * 0.28, 0.0, 1.0);\n#ifdef USE_INSTANCING\n{ vec3 wo = instanceMatrix[3].xyz; float sway = ' + (key === 'leaf' ? '0.0;\n#ifdef USE_INSTANCING_COLOR\nsway = smoothstep(0.01, 0.06, instanceColor.g - instanceColor.r);\n#endif\n' : '1.0; ') + 'vTop *= sway; float gust = sin(uTime * 1.15 + wo.x * 0.032 + wo.z * 0.024) + 0.45 * sin(uTime * 2.35 + wo.x * 0.09 - wo.z * 0.07); float flex = max(0.0, transformed.y - 0.35) * ' + (gale ? '(0.008 + uGale * 0.05)' : '0.055') + ' * sway; transformed.x += gust * flex; transformed.z += gust * flex * 0.45; }\n#endif\n';
            // 0 負擔細膩質感：草地／岩壁程序化微紋理（地面）＋動態飄過山頭的雲影（全山）＋日系樹葉逆光暖金邊（樹梢）
            const detail = isGround
                ? 'float gr = sin(vSea.x * 2.1 + sin(vSea.z * 1.7)) * cos(vSea.z * 2.3 - sin(vSea.x * 1.9)); float rb = sin(vSea.y * 1.85 + 2.2 * sin(vSea.x * 0.14 + vSea.z * 0.14)); float rk = 1.0 - smoothstep(0.02, 0.12, k.g - max(k.r, k.b * 0.92)); diffuseColor.rgb *= 1.0 + gr * mix(0.055, 0.035, rk) + rb * rk * 0.065; '
                : 'float rim = vTop * (1.0 - uNight) * (1.0 - cSh * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.16 + uSkyRef * 0.17, rim * 0.36); ';
            q.vertexShader = (gale ? 'uniform float uGale;\n' : '') + 'uniform float uTime; varying vec3 vSea; varying float vDie, vTop;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + wind).replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 s4 = vec4(transformed, 1.0); vDie = -1.0;\n#ifdef USE_INSTANCING\ns4 = instanceMatrix * s4; vDie = fract(sin(dot(floor(instanceMatrix[3].xz * 3.0), vec2(12.98, 78.23))) * 43758.5);\n#endif\nvSea = (modelMatrix * s4).xyz; }\n');
            q.fragmentShader = 'varying vec3 vSea; varying float vDie, vTop; uniform vec3 uHue, uSea, uSkyRef; uniform float uTime, uNight;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 k = diffuseColor.rgb, to = k * uHue; float green = smoothstep(0.0, 0.04, k.g - k.r) * smoothstep(-0.05, 0.02, k.g - k.b * 0.9), lum = dot(k, vec3(0.25, 0.6, 0.15)), part = 0.5 + 0.5 * sin(vSea.x * 0.021 + 2.0 * sin(vSea.z * 0.017)), odd = fract(vDie * 37.0);\nif (vDie >= 0.0) { if (vDie < uSea.x * (0.3 + 1.4 * part)) to = mix(to, lum * mix(vec3(0.82, 1.26, 0.42), vec3(0.52, 1.21, 0.62), odd), 0.7); else if (1.0 - vDie < uSea.y * (0.3 + 1.4 * part)) to = mix(to, lum * vec3(2.5, 2.2, 2.2), 0.75); } else to = mix(to, lum * vec3(0.86, 1.13, 0.58), uSea.x * 0.8);\nk = mix(k, to, green); float line = mix(200.0, 62.0, uSea.z), snow = step(0.01, uSea.z) * smoothstep(line, line + 75.0, vSea.y + 16.0 * sin(vSea.x * 0.05) + 12.0 * sin(vSea.z * 0.07 + 1.0)); diffuseColor.rgb = mix(k, diffuse * vec3(0.92, 0.96, 1.0), snow * (vDie >= 0.0 ? 0.34 : 0.7)); float c1 = sin(vSea.x * 0.0055 - uTime * 0.08 + sin(vSea.z * 0.0042 + uTime * 0.04)), c2 = cos(vSea.z * 0.0062 - uTime * 0.06 - sin(vSea.x * 0.0038)), cSh = smoothstep(0.32, 0.88, c1 * 0.55 + c2 * 0.45); diffuseColor.rgb *= 1.0 - cSh * 0.16 * (1.0 - uNight); ' + detail + '}\n'); };
        return m;
    }
    season(ground, 'ground'); season(leaf, 'leaf'); season(petal, 'petal');
    let ember = null, trail = null, flag = null, spark = null, fans = null, mouth = null, stream = null, lamps = [], rally = null, beams = [], puffs = null, cabins = null, steam = null, town = null, clouds = null, stars = null, breeze = null, mist = null, extra = [], parked = [];
    function* build() {
        scene.add(all);
        // 路口：左邊停車場接後面公路的那一段，靠停車場那側不畫邊線、水溝、護欄
        const FORK = (() => { const k = K0, x = LOTS[1][0], j = k.C.reduce((m, p, i) => Math.hypot(p.x - x, p.z + 160) < Math.hypot(k.C[m].x - x, k.C[m].z + 160) ? i : m, 0); return { j, s: Math.sign(Math.cos(k.way[j])), a: j - 4, b: j + 4 }; })();
        // 避難車道的入口：從路邊慢慢分出去
        const RAMP = (() => { const k = K0, m = k.C.reduce((q, p, i) => Math.hypot(p.x + 268, p.z - 85) < Math.hypot(k.C[q].x + 268, k.C[q].z - 85) ? i : q, 0), o = s => plain(k.C[m].x - Math.sin(k.way[m]) * 34 * s, k.C[m].z + Math.cos(k.way[m]) * 34 * s); return { m, s: o(1) > o(-1) ? 1 : -1, n: 7 }; })();
        const open = (i, s) => s === FORK.s && i >= FORK.a && i < FORK.b, lead = (i, s) => s === RAMP.s && i >= RAMP.m - 1 && i < RAMP.m + RAMP.n;
        const walk = [];   // 繞湖步道、涼亭、白鳥都拿掉了，道路下方是一整片綠地（擁有者 2026-12-27），不要加回來
        const stones = (() => { const line = new T.CatmullRomCurve3(TRAIL.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), C = line.getSpacedPoints(60); C.forEach(p => { p.y = Math.abs(p.x) < 27 ? 0.1 : foot(p.x, p.z); }); return C; })(), lane = (() => { const line = new T.CatmullRomCurve3([[-0.9, 44.6], [-1.3, 45.6], [-2, 47]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), C = line.getSpacedPoints(20); C.forEach(p => { p.y = 0.096; }); return C; })();
        const PATH = [...walk, ...lane, ...stones.filter(p => p.x < -28)];   // 小路底下的地面壓低一點，石板才不會被斜坡埋住一角
        const CAP = small ? 60 : 30, HOLE = (x, z) => (x > 2.8 && x < 8.4 && z > -33 && z < -7) || (x > 8.5 && x < 12.8 && z > -10.2 && z < -0.4), axis = (a, b, end, s, m, n) => { const l = [], grow = (g, v) => Math.abs(v) < 1750 ? Math.min(CAP, g * 1.075) : g * 1.3; for (let v = a; v <= b; v += v >= m && v < n ? s / 2 : s) l.push(v); for (let g = s * 1.3; l[l.length - 1] < end; g = grow(g, l[l.length - 1])) l.push(l[l.length - 1] + g); for (let g = s * 1.3; l[0] > -end; g = grow(g, l[0])) l.unshift(l[0] - g); return l; }, D = small ? 6 : 4, X = axis(-484, 484, 2300, D, -104, 104), Z = axis(-190, 980, 2500, D, -120, 132), J = Z.length;
        const pos = [], col = [], idx = [], c = new T.Color(), c2 = new T.Color(), H = []; for (const x of X) { for (const z of Z) { let y = land(x, z) - 0.3; if (HOLE(x, z)) y = -7; if (Math.abs(x) < 100 && z > -4 && z < 82) { let d = 1e9, at = 0; for (const p of PATH) { const k = Math.hypot(p.x - x, p.z - z); if (k < d) { d = k; at = p.y; } } if (d < 2.9) y = Math.min(y, at - 0.24); if (d < 1.6) y = Math.max(y, at - 0.36); } H.push(y); pos.push(x, y, z); } yield; }
        for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < J - 1; j++) { const a = i * J + j, b = a + J; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        yield;
        // 顏色：日系動漫新海誠風鮮艷清透四層透視（陽光嫩翠草坡 → 鮮明青翠森林 → 高海拔清透孔雀青藍遠山 → 青苔岩壁）
        const N = g.attributes.normal, MEADOW = ['#6cc455', '#4cc958', '#2aa88c'].map(k => new T.Color(k)), WOOD = ['#229954', '#167d64', '#175e8a'].map(k => new T.Color(k)), wood = (x, z, y) => { const n = 0.6 * noise(x / 85 + 3, z / 85 + 9) + 0.4 * noise(x / 34, z / 34 + 17), r = Math.hypot(x, z - CIRCLE.z), e = 1 + (r - CIRCLE.r) / 100; return S(0.25, 0.37, n + (e < 2.2 ? 0.42 * S(0.74, 0.82, e) * S(2.2, 1.9, e) - (Math.abs(x) > 92 && e < 1.1 ? S(12, 8, Math.abs(z - 36)) : 0) : 0) + 0.16 * S(-60, 60, y) + 0.12 * S(300, 520, Math.hypot(x, z * (z > 0 ? 0.75 : 1.1))) + 0.13 * S(180, 300, Math.abs(x)) + 0.17 * corner(x, z) - 0.5 * Math.max(S(96, 74, r), S(1.12, 0.96, yard(x, z)))); };
        const paint = (out, x, y, z, m, shade) => { const t = S(-215, 0, y), u = S(5, 105, y); out.copy(MEADOW[0]).lerp(MEADOW[1], t).lerp(MEADOW[2], u); c2.copy(WOOD[0]).lerp(WOOD[1], t).lerp(WOOD[2], u); out.lerp(c2, m).multiplyScalar(shade); }, STONE = new T.Color('#58646e'), STONE2 = new T.Color('#787061'), MOSS = new T.Color('#357a4f'), LAWN = new T.Color('#74d468'), BLOOM = new T.Color('#b6e088'), SNOW = new T.Color('#f5f9fa'), SAND = new T.Color('#e2e6dc'), SOIL = new T.Color('#9c8562'), cliff = k => S(0.54, 0.30, N.getY(k));   // 僅真正懸崖（>57°）才露岩壁，一般陡坡維持鮮翠植披，避免大片死灰水泥坡
        const span = l => l.map((v, i) => { let a = i, b = i; while (a > 0 && (v - l[a] < 3 * D - 0.1 || i - a < 3 && l[a + 1] - l[a] > D)) a--; while (b < l.length - 1 && (l[b] - v < 3 * D - 0.1 || b - i < 3 && l[b] - l[b - 1] > D)) b++; return [a, b]; }), SX = span(X), SZ = span(Z), tone = (i, j) => { const k = i * J + j, [i0, i1] = SX[i], [j0, j1] = SZ[j], a = H[i0 * J + j], b = H[i1 * J + j], d = H[i * J + j0], e = H[i * J + j1], w = X[i1] - X[i0], hump = (H[k] - (a + b + d + e) / 4) / w; return Math.max(0.56, Math.min(1.28, 0.68 + 0.48 * Math.max(0, N.getX(k) * -0.55 + N.getY(k) * 0.62 + N.getZ(k) * 0.42) + 1.65 * hump)); }, shades = [];
        // 店後兩側的箭竹坡，邊緣用地形雜訊打散，留出公路與園區。
        const meadow = (x, z, y) => z < -82 && z > -208 && Math.abs(x) < 230 && y > -63
            ? S(1.1, 0.62, Math.hypot((Math.abs(x) - 146) / 68, (z + 145) / 46) + 0.22 * noise(x / 16, z / 16)) * S(10, 19, LAY(1, x, z)) : 0;
        for (const [i, x] of X.entries()) { if (i % 6 === 0) yield; Z.forEach((z, j) => { const k = i * J + j, m = tone(i, j); shades.push(m); paint(c, x, H[k], z, wood(x, z, H[k]) * 0.9, m); c.lerp(c2.copy(SOIL).multiplyScalar(m), 0.24 * S(0.54, 0.76, 0.65 * noise(x / 17 + 40, z / 17) + 0.35 * noise(x / 6, z / 6 + 80)) * S(0.25, 0.7, wood(x, z, H[k])));   // 樹林底下露出的土和落葉
             const ck = cliff(k); if (ck > 0.01) { const rk = noise(x / 18 + 12, z / 18 + H[k] / 12), rmk = noise(x / 7, z / 7 + 33); c.lerp(c2.copy(STONE).lerp(STONE2, rk).lerp(MOSS, 0.48 * rmk).multiplyScalar(m), 0.78 * ck * (1 - 0.5 * corner(x, z))); } const e = yard(x, z); if (e < 1.5) { const p = pond(x, z); c.lerp(c2.copy(LAWN).multiplyScalar(m), 0.55 * S(1.15, 0.8, e) * (1 - ck)); const n = noise(x / 9 + 70, z / 7 + 4), o = S(0.6, 0.72, n) * S(1.6, 1.8, p) * S(1.05, 0.9, e) * S(84, 90, Math.hypot(x, z - CIRCLE.z)) * (1 - ck) * S(16, 24, z); c.lerp(c2.copy(noise(x / 16 + 9, z / 16) > 0.5 ? BLOOM : SNOW).multiplyScalar(m), 0.6 * o);  }
             const grass = meadow(x, z, H[k]);
             if (grass) c.lerp(c2.set('#86bd58').multiplyScalar(m), grass * 0.88);
             const broad = noise(x / 92 + 23, z / 92 + 41), gully = S(0.61, 0.76, noise(x / 21 + 8, z / 21 + 17) - 0.12 * noise(x / 73, z / 73));
             c.lerp(c2.set(broad > 0.53 ? '#426c55' : '#8bae65').multiplyScalar(m), 0.12 * S(0.48, 0.72, broad));
             c.multiplyScalar(1 - 0.14 * gully * (1 - ck));
             col.push(c.r, c.g, c.b); }); }
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); const hill = new T.Mesh(g, ground); hill.frustumCulled = false; hill.receiveShadow = true; all.add(hill);
        { const cp = [], cc = [], ci = [], A = [-9, -7.5, -6, -4.5, -3, -2, -1, -0.4, 0.05, 0.1, 1.5, 3, 5, 7, 9.5, 12, 15, 18, 21, 24, 27, 30, 32], B = [-20, -18, -16, -14, -12.5, -11, -9.8, -8.6, -7.6, -7.3, -5, -2.5, 0, 2.5, 5, 7.3, 7.6, 8.6, 9.8, 11, 12.5, 14, 16, 18, 20];
            PORTAL.forEach(q => { const o = cp.length / 3; A.forEach(v => B.forEach(s => { const t = v > 3 ? 3 + (v - 3) * (q.far - 3) / 29 : v, x = q.x + q.dx * t - q.dz * s, z = q.z + q.dz * t + q.dx * s, up = cover(q, t, s, x, z), base = land(x, z) - 0.3; cp.push(x, t === 0.05 && Math.abs(s) < 7.5 ? q.y + 5.6 : up > 0.02 ? base + up - 0.4 * Math.max(0, 1 - up) : Math.min(base, q.y + 7) - 5, z); }));   // 0.05 那一排垂到門框後面，門框和山坡之間不留縫
                const n = B.length; for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (A[i] < 0.05 && Math.abs(B[j] + B[j + 1]) < 14.6) continue; const a = o + i * n + j, b = a + n; ci.push(a, a + 1, b, b, a + 1, b + 1); } });
            const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); cg.setIndex(ci); cg.computeVertexNormals(); const cn = cg.attributes.normal;
            for (let i = 0; i < cp.length / 3; i++) { const [x, y, z] = cp.slice(i * 3, i * 3 + 3), v = Math.max(0.6, Math.min(1.2, 0.68 + 0.48 * Math.max(0, cn.getX(i) * -0.55 + cn.getY(i) * 0.62 + cn.getZ(i) * 0.42))); const out = Math.abs(x) > 124; paint(c, x, y, z, out ? wood(x, z, y) : 0.25 * noise(x / 9, z / 9), v); if (!out) c.lerp(c2.copy(LAWN).multiplyScalar(v), 0.45); cc.push(c.r, c.g, c.b); }
            cg.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); const lid = new T.Mesh(cg, ground); lid.frustumCulled = false; lid.receiveShadow = true; all.add(lid); }
        // 樹：排得均勻、長成一片一片的樹林，中間留乾淨的草坡；顏色跟著所在的山坡走，遠看是整片柔順的綠，不會一點一點很碎（擁有者 2026-12-26：樹看起來很破爛）
        const spots = [[], []], find = (l, v) => { let a = 0, b = l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l[m] <= v) a = m; else b = m; } return v - l[a] < l[b] - v ? a : b; };
        // 只在已有兩種樹的分區換樹，避免多開繪製批次。闊葉每棵多六個三角形。
        const forestCells = new Map(), changes = [];
        let extraBroadleaf = 0;
        const plant = function* (x0, x1, z0, z1, gap, size, skip) { for (let x = x0, i = 0; x < x1; x += gap, i++, yield) for (let z = z0, j = 0; z < z1; z += gap, j++) { const q = i * 517 + j * 3.3 + gap, clustered = gap <= 8.4, span = gap * 0.68, px = clustered ? x0 + Math.floor(i / 3) * gap * 3 + (i % 3) * span + (dice(Math.floor(i / 3) * 71 + Math.floor(j / 3)) - 0.5) * gap * .65 + (dice(q + .15) - .5) * gap * .55 : x + (dice(q) - 0.5) * gap * 0.8 + (j % 2) * gap * 0.5, pz = clustered ? z0 + Math.floor(j / 3) * gap * 3 + (j % 3) * span + (dice(Math.floor(j / 3) * 91 + Math.floor(i / 3)) - 0.5) * gap * .65 + (dice(q + .47) - .5) * gap * .55 : z + (dice(q + 1) - 0.5) * gap * 0.8; if (skip && skip(px, pz)) continue; const y = land(px, pz), m = wood(px, pz, y); const wild = corner(px, pz) > 0.6; if (m < 0.35 + 0.4 * dice(q + 2)) continue; if ((FARM.some(([a, b, r]) => Math.hypot(px - a, pz - b) < r + 4) || LODGE.some(([a, b]) => Math.hypot(px - a, pz - b) < 10))) continue; const d = near(px, pz)[0]; if (pz > 950 && (inCity(px, pz) || inCity(px + 9, pz) || inCity(px - 9, pz) || inCity(px, pz + 9) || inCity(px, pz - 9) || Math.abs(px - CITY.x) < 24 && pz < 980) || pz > 940 && Math.abs(px - river(pz)) < 24 || d < 14 || cliff(find(X, px) * J + find(Z, pz)) > (wild ? 2 : 0.55) || below(px, pz, 12) < 1e8 || GATE.some(g => Math.hypot(g.x - px, g.z - pz) < 13) || BROOK.some(p => Math.abs(p.x - px) < 9 && Math.abs(p.z - pz) < 9) || Math.hypot(px, pz) < 64 || yard(px, pz) < 0.98 || (Math.abs(px) < 80 && pz > -15 && pz < 60) || rill(px, pz)[0] < 9 || COURSE[0].ends.some(p => Math.hypot(p.x - px, pz - p.z) < 14) || KEEP.some(([a, b, q]) => Math.hypot(px - a, pz - b) < q) || PYLONS.some(([a, b]) => Math.hypot(px - a, pz - b) < 14) || INNS.some(p => Math.hypot(p[0] - px, p[1] - pz) < 13) || px > 186 && px < 316 && Math.abs(pz - 133) < 15) continue;
            if (meadow(px, pz, y) > 0.25) continue;
            // 只調主山林相，保留遠山與園區的配置。低處偏闊葉，中段偏柳杉。
            const band = inner(px, pz) && Math.hypot(px, pz) > 150;
            const chance = band ? 0.14 + 0.69 * S(-165, -113, y) : 0.5 + 0.12 * S(0, 75, y);
            const value = noise(px / 60 + 50, pz / 60) + 0.25 * (dice(q + 3) - 0.5);
            const old = value + 0.12 * S(0, 75, y) > 0.5 ? 0 : 1;
            if (band) {
                const cell = Math.floor(px / 300) * 10 + Math.floor(pz / 300);
                forestCells.set(cell, (forestCells.get(cell) || 0) | (1 << old));
                const next = value > 1 - chance ? 0 : 1;
                if (next !== old) changes.push([cell, old, spots[old].length]);
            }
            spots[old].push([px, y - 0.5, pz, size * (0.82 + 0.36 * dice(q + 4)) * (0.7 + 0.3 * S(0.35, 0.9, m)) * (0.6 + 0.4 * S(14, 40, d)), q, m, shades[find(X, px) * J + find(Z, pz)]]); } };
        const inner = (x, z) => Math.abs(x) < 440 && z > -200 && z < 960, G = small ? 8.4 : 6.8; yield* plant(-440, 440, -200, 960, G, G / 5.2);
        for (const [cell, old, i] of changes) {
            if (forestCells.get(cell) !== 3 || (!old && extraBroadleaf >= 2000)) continue;
            spots[1-old].push(spots[old][i]);
            spots[old][i] = null;
            extraBroadleaf += old ? -1 : 1;
        }
        for (const t of [0,1]) spots[t] = spots[t].filter(Boolean);
        yield* plant(-900, 900, -520, 1100, G * 1.8, G / 2.9, inner); const mid = spots.map(l => l.length); yield* plant(-1800, 1800, -1300, 1600, G * 3.1, G / 3.4, (x, z) => Math.abs(x) < 900 && z > -520 && z < 1100); const FAR = spots.flatMap((l, t) => l.splice(mid[t]));
        // 兩段林蔭路：山下一段高高的杉木夾道、湖下面一段圓樹搭成的綠色隧道
        K0.C.forEach((p, i) => { const cedar = p.x > -235 && p.x < 215 && p.z < -100, green = p.x > -262 && p.x < -92 && p.z > 315 && p.z < 372; if (i % 3 || !(cedar || green) || K0.kind[i]) return; for (const s of [-1, 1]) { const o = s * (cedar ? 8.6 : 6.6), x = p.x - Math.sin(K0.way[i]) * o, z = p.z + Math.cos(K0.way[i]) * o; if (near(x, z)[0] < 5.8 || GATE.some(g => Math.hypot(g.x - x, g.z - z) < 12) || BROOK.some(q => Math.hypot(q.x - x, q.z - z) < 9) || rill(x, z)[0] < 6 || INNS.some(q => Math.hypot(q[0] - x, q[1] - z) < 10)) continue; spots[cedar ? 0 : 1].push([x, land(x, z) - 0.5, z, (cedar ? 2 : 1.5) * (0.92 + 0.16 * dice(i + s)), i + s, 0.9, 1]); } });
        // 兩個停車場的外圈種一排樹，正面留開看得到裡面
        for (let i = 0; i < 700; i++) { const low = i > 620, x = low ? -105 + 175 * dice(i + 0.7) : -345 + 590 * dice(i + 0.7), z = low ? 326 + 26 * dice(i + 0.2) : 246 + 56 * dice(i + 0.2); if (near(x, z)[0] < 9 || rill(x, z)[0] < 7 || BROOK.some(p => Math.hypot(p.x - x, p.z - z) < 12) || FARM.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 3) || Math.hypot(x + 70, z - 270) < 14 || Math.hypot(x - 150, z - 272) < 13 || GATE.some(g => Math.hypot(g.x - x, g.z - z) < 13)) continue; spots[i % 3 ? 0 : 1].push([x, land(x, z) - 0.6, z, 1 + 0.5 * dice(i), i, 0.9, 1]); }   // 兩段橫路中間的陡坡也種滿
        LOTS.forEach(([a, b, l, w], n) => { for (let u = -l / 2; u <= l / 2; u += 8.5) if (!n || Math.abs(u) > 8) spots[1].push([a + u, land(a + u, b - w / 2 - 7) - 0.4, b - w / 2 - 7, 1.5 + 0.4 * dice(u + n), u, 0.9, 1]); for (const e of [-1, 1]) for (let v = -w / 2 + 6; v < w / 2 - 2; v += 8.5) { if (!n && (e > 0 || v < 18) || Math.hypot(a + e * l / 2, b + v - 36) < 100) continue; const x = a + e * (l / 2 + 7), z = b + v; spots[0].push([x, land(x, z) - 0.4, z, 1.3 + 0.4 * dice(v), v, 0.9, 1]); } PARKS[n].trees.forEach(([u, f, k], q) => spots[(n * 3 + q) % 5 === 4 ? 0 : 1].push([PARKS[n].X(u), FLAT + 0.75, PARKS[n].Z(f), k, q * 1.7 + n, 0.9, 1])); });
        // 店後面的進貨車道（擁有者 2026-12-26：很隱密，一般人不會發現）：兩側種樹，但不蓋住路面，才看得出是一個正圓
        SPUR.forEach(s => s.C.forEach((p, i) => { if (Math.abs(p.x) < 27 || p.z > -9 || i % 6) return; for (const e of [-1, 1]) { const o = e * 6.8, x = p.x - Math.sin(s.way[i]) * o, z = p.z + Math.cos(s.way[i]) * o; if (K0.C.some(q => Math.hypot(q.x - x, q.z - z) < 6.2) || rill(x, z)[0] < 4.5) continue; spots[1].push([x, land(x, z) - 0.5, z, 0.95 + 0.2 * dice(i * 3 + e), i + e, 0.9, 1]); } }));
        const profile = (l, n) => { const g = new T.LatheGeometry(l.map(([r, y]) => new T.Vector2(r, y)), n); const P = g.attributes.position, N = g.attributes.normal, k = []; for (let i = 0; i < P.count; i++) { const v = new T.Vector3(N.getX(i) * 0.55, Math.abs(N.getY(i)) * 0.5 + 0.8, N.getZ(i) * 0.55).normalize(); N.setXYZ(i, v.x, v.y, v.z); const h = Math.max(0, Math.min(1, P.getY(i) / l[l.length - 1][1])); // 日系動漫樹冠明暗：頂端陽光暖金嫩綠、底部清透青翠陰影
            k.push(0.48 + 0.72 * h * h, 0.74 + 0.42 * h, 1.02 - 0.34 * h); } g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); return g; };
        const merge = list => { const g = new T.BufferGeometry(), l = list.map(q => q.index ? q.toNonIndexed() : q); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new T.Float32BufferAttribute(l.flatMap(q => [...q.attributes[n].array]), 3)); return g; };
        // 合併枝幹和分層冠幅，每一分區仍各用一批。葉色隨季節在青綠和黃綠之間變化。
        const tintPart=(g,k)=>{
            const a=[];
            for(let j=0;j<g.attributes.position.count;j++)a.push(...k);
            g.setAttribute('color',new T.Float32BufferAttribute(a,3)); return g;
        };
        const stem=(h,r=.22)=>tintPart(new T.CylinderGeometry(r*.65,r,h,3,1,true).translate(0,h*.5-.6,0),[2.7,.24,.16]);
        const tier=(r,h,y,a,n=6)=>{
            // 每條裙邊只需一個面，避免圓錐頂部重複零面積三角形。
            const g=new T.BufferGeometry(), pos=[], rgb=[];
            for(let i=0;i<n;i++){
                const theta=a+i*2*PI/n, next=a+(i+1)*2*PI/n;
                pos.push(r*Math.cos(theta),y,r*Math.sin(theta), .08*a,y+h,0, r*Math.cos(next),y,r*Math.sin(next));
                rgb.push(.67+.18*a,.76+.12*a,.82,1.18,1.24,.72,.67+.18*a,.76+.12*a,.82);
            }
            g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
            g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
            g.computeVertexNormals();return g;
        };
        const pine=merge([stem(3.8),tier(2.05,2.42,1.54,0),tier(1.68,2.4,2.62,.66),tier(1.24,2.4,3.82,1.31)]);
        const broadTree=(w,h)=>merge([stem(4,.26),...[[0,3.65,0,1.65],[-1,2.77,.39,1.4],[.92,3,.52,1.3],[.2,3.22,-1,1.29]].map(([x,y,z,r],j)=>{
            const g=new T.OctahedronGeometry(1).scale(w*r,r*h,r).rotateY(j*1.72).translate(x*w,y,z);
            const a=[];
            for(let i=0;i<g.attributes.position.count;i++){
                const q=g.attributes.position.getY(i)*.2;
                a.push(.49+.53*q,.53+.54*q,.78-.1*q);
            }
            g.setAttribute('color',new T.Float32BufferAttribute(a,3));return g;
        })]);
        const ball=broadTree(1,.9), acacia=broadTree(1.2,.64);
        const bamboo=merge([-1,0,1].flatMap(i=>[stem(5,.12),tier(1,2.7,3.12,.8,4)].map(g=>g.rotateZ(i*.17).translate(-i*.36,0,i*.55))));
        const fern=merge([stem(4.33,.18),...Array.from({length:8},(_,i)=>{
            const g=new T.BufferGeometry(), y=4.16+.34*Math.sin(i*4);
            g.setAttribute('position',new T.Float32BufferAttribute([0,3.64,0,1,y,.45,1,y,-.45,2.26,y-.88,0],3));
            g.setIndex([0,1,2,2,1,3]);g.computeVertexNormals();
            return tintPart(g.rotateY(i*2.4),[.95,1.15,.64]);
        })]);
        leaf.vertexColors=true; leaf.side=T.DoubleSide;
        const zone = (l, cell) => { const g = new Map(); l.forEach(q => { const k = Math.floor(q[0] / cell) + ',' + Math.floor(q[2] / cell); if (!g.has(k)) g.set(k, []); g.get(k).push(q); }); return [...g.values()]; }; for (const t of [0,1]) for (const part of zone(spots[t], 360)) {
            yield;
            const ix=Math.floor(part[0][0]/360), iz=Math.floor(part[0][2]/360);
            const geo = t===0 ? (ix===-1 && iz===0 ? bamboo : pine)
                              : ix===0 && iz===0 ? fern : iz>=1 ? acacia : ball;
            const m = new T.InstancedMesh(geo, leaf, part.length); for (const [n, [x, y, z, s, i, w, k]] of part.entries()) { const w1 = 0.84 + 0.32 * dice(i + 0.7); obj.position.set(x, y, z); obj.rotation.set(0.13 * (dice(i + 0.8) - 0.5), i, 0.13 * (dice(i + 0.9) - 0.5)); obj.scale.set(s * w1, s * (0.8 + dice(i + 0.2) * 0.5) * (!t && y > -145 && y < -45 && inner(x, z) && Math.hypot(x, z) > 150 ? 1.48 : 1), s * (1.95 - w1) * 0.98); obj.updateMatrix(); m.setMatrixAt(n, obj.matrix); paint(c, x, y, z, 1, k * (1.02 + 0.14 * (dice(i + 0.4) - 0.5) + (t ? 0.07 : -0.03))); m.setColorAt(n, c); } m.computeBoundingSphere(); all.add(m); }
        yield;
        {   // 左右和後面的遠山：一叢五棵，省效能又看得出是樹林（擁有者 2026-12-26：這邊也要設計）
            const one = profile([[1.75, 0.2], [1.2, 2.6], [0, 6]], 4), two = profile([[1.8, 0.3], [2, 2], [0, 4]], 4), clump = merge([[0, 0, 1.1, one], [3, 1.3, 0.9, two], [-2.6, 2, 0.95, one], [1.4, -3, 1, one], [-2.4, -1.9, 0.85, two]].map(([x, z, k, g]) => g.clone().scale(k, k, k).translate(x, 0, z))); for (const part of zone(FAR, 900)) { yield; const m = new T.InstancedMesh(clump, leaf, part.length); part.forEach(([x, y, z, k, i, , sh], n) => { obj.position.set(x, y - 1.5, z); obj.rotation.set(0, i, 0); obj.scale.set(k, k * (0.9 + dice(i + 0.2) * 0.35), k); obj.updateMatrix(); m.setMatrixAt(n, obj.matrix); paint(c, x, y, z, 1, sh * (1 + 0.16 * (dice(i + 0.4) - 0.5))); m.setColorAt(n, c); }); m.computeBoundingSphere(); all.add(m); } }
        yield;
        // 湖邊、溪邊、店兩側的大樹：幾乎全是綠的，只有幾棵淡淡的花（擁有者 2026-12-26：不要花花綠綠）；店正前方留空
        { const at = [], put = (x, z, k, q) => { if (Math.abs(x) < 100 && z > 28 && z < 42 || Math.abs(x) < 54 && z > 8 && z < 41 || Math.abs(x) < 31 && z > 8 && z < 46.5 || (onVisit(x, z) || [])[2] || VISIT.gates.some((g, i) => Math.hypot(g.x - g.dx * 7 - x, g.z - g.dz * 7 - z) < (i ? 9 : 12)) || VISIT.C.some((p, i) => i < VISIT.a && Math.hypot(p.x - x, p.z - z) < 7) || yard(x, z) > 1.05 && z > 0 || pond(x, z) < 1.17 || rill(x, z)[0] < 4.2 || near(x, z)[0] < 9 || lot(x, z, 1.8) || Math.abs(x) < 29 && z < 21 || Math.abs(x) < 24 && z < 41 || walk.some(p => Math.hypot(p.x - x, p.z - z) < 2.6) || at.some(p => Math.hypot(p[0] - x, p[2] - z) < 4.4)) return; at.push([x, land(x, z) + buried(x, z) - 0.35, z, k, q]); };
            PORTAL.forEach((g, n) => [[4, -3, 0.8], [5, 4, 0.95], [10, -9, 1.1], [9, 10, 1], [13, 0, 1.2], [3, 12, 0.85], [2.5, -12.5, 0.9], [g.far - 2, 8, 1.2], [g.far - 1, -8, 1.15]].forEach(([t, s, k], i) => { const x = g.x + g.dx * t - g.dz * s, z = g.z + g.dz * t + g.dx * s; at.push([x, land(x, z) + buried(x, z) - 0.5, z, k, i + 300 + n * 10]); }));   // 洞口上面和兩側的樹
            for (let i = 0; i < 90; i++) { const [x, z] = shore(dice(i + 400) * 2 * PI, 1.5 + 0.75 * dice(i + 500)); put(x, z, 0.85 + 0.45 * dice(i + 600), i); } for (let i = 0; i < 90; i++) put((i % 2 ? 1 : -1) * (31 + 44 * dice(i + 700)), -10 + 46 * dice(i + 800), 0.9 + 0.5 * dice(i + 900), i + 90); RILL[0].forEach((p, i) => { if (i % 4 === 0 && p.z > -51) for (const e of [-1, 1]) put(p.x + e * (5.6 + 2 * dice(i)), p.z, 0.8 + 0.4 * dice(i + 3), i + 200 + e); });
            const puff = profile([[0, 1.1], [1.6, 1.7], [2.05, 2.8], [1.6, 3.9], [0, 4.6]], 8), crown = merge([[0, 0, 0, 1], [1.5, 0.2, 0.5, 0.62], [-1.2, 0.5, 0.9, 0.66], [-0.3, 0.3, -1.4, 0.6]].map(([x, y, z, k]) => puff.clone().scale(k, k, k).translate(x, y + (1 - k) * 1.6, z))), bark = new T.CylinderGeometry(0.16, 0.26, 2.4, 6).translate(0, 1.1, 0); bark.setAttribute('color', new T.Float32BufferAttribute(new Array(bark.attributes.position.count * 3).fill(1), 3));
            const PETAL = ['#4dc46a', '#34ad62', '#6bd46e', '#eaf7dc', '#3eb87a'].map(v => new T.Color(v)), dark = new T.Color('#685648'); [crown, bark].forEach((geo, t) => { const m = new T.InstancedMesh(geo, t ? leaf : petal, at.length); at.forEach(([x, y, z, k, q], i) => { obj.position.set(x, y, z); obj.rotation.set(0, q * 1.7, 0); obj.scale.setScalar(k); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, t ? dark : PETAL[q % 5]); }); m.frustumCulled = false; all.add(m); });
            // 湖邊、溪邊、瀑布底下的石頭
            const rocks = [];
            for (const side of [-1,1]) for (let i=0;i<6;i++)
                rocks.push([side*(3.35+2.25*S(0,4,i)), -68+1.45*i, 1.15+.72*dice(827+i+side), i]);
            for (let i=0;rocks.length<36&&i<360;i++) {
                const a=dice(70+i)*2*PI, r=124+96*dice(170+i), x=Math.cos(a)*r, z=36+Math.sin(a)*r;
                if(near(x,z)[0]<12||rill(x,z)[0]<10||yard(x,z)<1.08||onVisit(x,z))continue;
                rocks.push([x,z,0.33+0.45*dice(212+i),i]);
            }
            for(let i=0;rocks.length<36;i++)rocks.push([(i%2?1:-1)*(6+18*dice(70+i)),i%4<2?18+0.6*dice(i):25.65+0.45*dice(i),0.33+0.45*dice(212+i),i]);
             for (let i = 0; i < 0; i++) { const [x, z] = shore(i / 46 * 2 * PI + 0.1 * dice(i), 1.08 + 0.05 * dice(i + 40)); if (dice(i + 60) > 0.35 && rill(x, z)[0] > 3) rocks.push([x, z, 0.5 + 0.7 * dice(i + 80), i]); } RILL.forEach(l => l.forEach((p, i) => { if (p.wide < 0.8 || p.hide) return; const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], w = Math.hypot(b.x - a.x, b.z - a.z); for (const e of [-1, 1]) if (dice(i * 3 + e) > 0.45) { const o = e * (3.1 + 0.9 * dice(i + 7 * e)); const x = p.x - (b.z - a.z) / w * o, z = p.z + (b.x - a.x) / w * o; if (!(x>29 && Math.abs(z-36)<5) && near(x, z)[0] > 4.5) rocks.push([x, z, 0.5 + 0.8 * dice(i + 9 * e), i]); } }));
            const stone = new T.IcosahedronGeometry(1, 0); stone.setAttribute('color', new T.Float32BufferAttribute(new Array(stone.attributes.position.count * 3).fill(1), 3)); const m = new T.InstancedMesh(stone, leaf, rocks.length); rocks.forEach(([x, z, k, q], i) => { obj.position.set(x, land(x, z) - 0.25, z); obj.rotation.set(q, q * 2.3, 0); obj.scale.set(k * 1.3, k * 0.8, k); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, c.set(['#b9bfba', '#a3aaa4', '#cdd2cd'][q % 3])); }); m.frustumCulled = false; all.add(m); }
        yield;
        /* 真實山林會有的東西（擁有者 2026-12-26 請 ChatGPT 看過，Claude 挑對的做）：林緣和路邊的矮灌木、溪邊湖邊的水草、樹林裡的倒木。每種一次畫完 */
        { const sit = [], reed = [], log = [], keep = [...walk, ...lane, ...stones].filter((_, i) => i % 2 === 0), ok = (x, z, r) => !(Math.abs(x) < 55 && z > -40 && z < 40) && near(x, z)[0] > 4.4 + r && !(onVisit(x, z) || [])[2] && !lot(x, z, 3) && !keep.some(p => Math.hypot(p.x - x, p.z - z) < 1.8 + r) && !(Math.abs(x) < 24 && z > 0 && z < 42) && pond(x, z) > 1.65 && below(x, z, 9) > 1e8 && !GATE.some(g => Math.hypot(g.x - x, g.z - z) < 10) && !VISIT.gates.some(g => Math.hypot(g.x - g.dx * 5 - x, g.z - g.dz * 5 - z) < 9) && !INNS.some(p => Math.hypot(p[0] - x, p[1] - z) < 9);
            K0.C.forEach((p, i) => { if (K0.kind[i] || i % 2) return; for (const s of [-1, 1]) { const q = i * 7 + s; if (noise(i / 9 + 5, s * 3 + 2) < 0.42 || s === FORK.s && Math.abs(i - FORK.j) < 7 || s === RAMP.s && i > RAMP.m - 9 && i < RAMP.m + 9) continue; const o = s * (5.4 + 5 * dice(q)), x = p.x - Math.sin(K0.way[i]) * o, z = p.z + Math.cos(K0.way[i]) * o; if (ok(x, z, 0.4)) sit.push([x, z, 0.7 + 0.8 * dice(q + 2), q]); } });
            for (let i = 0; i < (small ? 200 : 520); i++) { const a = dice(i + 1000) * 2 * PI, r = 34 + 62 * Math.sqrt(dice(i + 2000)), x = Math.cos(a) * r, z = Math.sin(a) * r - 6; if (ok(x, z, 0.8) && rill(x, z)[0] > 4 && noise(x / 11, z / 11 + 60) > 0.42) (i % 19 ? sit : log).push([x, z, 0.6 + 0.7 * dice(i + 3000), i]); }
            RILL.concat([BROOK]).forEach((l, n) => l.forEach((p, i) => { for (const s of [-1, 1]) { const q = i * 11 + s + n * 500; if (dice(q) < 0.45 || p.hide) continue; const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], w = Math.hypot(b.x - a.x, b.z - a.z) || 1, o = s * ((n === 2 ? 6.6 : 3.6) + 1.6 * dice(q + 1)), x = p.x - (b.z - a.z) / w * o, z = p.z + (b.x - a.x) / w * o; if (!(x>29 && Math.abs(z-36)<5) && near(x, z)[0] > 5 && z < 350 && below(x, z, 9) > 1e8) reed.push([x, z, 0.7 + 0.6 * dice(q + 2), q]); } })); for (let i = 0; i < 0; i++) { if (noise(i / 7, 33) < 0.45) continue; const [x, z] = shore(i / 90 * 2 * PI, 1.13); if (rill(x, z)[0] > 3 && Math.hypot(x + 25, z - 39) > 9) reed.push([x, z, 0.6 + 0.4 * dice(i), i]); }
            const dome = new T.IcosahedronGeometry(1, 0), tinted = g => { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, k = []; for (let i = 0; i < P.count; i++) { const v = 0.74 + 0.3 * Math.max(0, Math.min(1, P.getY(i))); k.push(v, v, v); } g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); return g; }, shrub = merge([[0, 0, 0, 1], [0.95, -0.1, 0.35, 0.68], [-0.7, -0.1, 0.65, 0.6]].map(([x, y, z, k], i) => tinted(dome.clone().rotateY(i * 1.3).scale(k, k * 0.78, k).translate(x, 0.35 + y, z)))), blades = merge([0, 1, 2, 3, 4, 5].map(i => tinted(new T.ConeGeometry(0.07, 1.5, 3, 1, true).translate(0, 0.7, 0).rotateZ(0.18 + 0.2 * dice(i)).rotateY(i * 1.1).translate(0.16 * Math.cos(i * 1.1), 0, -0.16 * Math.sin(i * 1.1))))), trunk = merge([new T.CylinderGeometry(0.26, 0.36, 5.4, 7).rotateZ(PI / 2 - 0.05).translate(0, 0.2, 0), new T.CylinderGeometry(0.07, 0.1, 1.1, 5).rotateX(0.7).translate(0.9, 0.55, 0.3)].map(g => { g.setAttribute('color', new T.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3)); return g; }));
            for (const [geo, list, sink, tint, cell] of [[shrub, sit, 0.42, ['#48b862', '#5ec968', '#349c5e', '#76d66e'], 360], [blades, reed, 0.4, ['#76cc68', '#5ec066', '#94dc74'], 360], [trunk, log, 0.32, ['#7a6d5e', '#6b6154'], 900]]) for (const part of zone(list, cell)) { const m = new T.InstancedMesh(geo, leaf, part.length); part.forEach(([x, z, k, q, y], i) => { obj.position.set(x, (y ?? land(x, z)) - sink, z); obj.rotation.set(0, q * 1.9, 0); obj.scale.set(k, k * (0.85 + 0.4 * dice(q + 0.3)), k); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, c.set(tint[q % tint.length] || tint[0])); }); m.computeBoundingSphere(); all.add(m); } }
        yield;
        // 路面、白邊線、中間虛線、護欄；兩側往下包住，不會露出空隙
        const rp = [], rc = [], rn = [], strip = (k, i, a0, ya, b0, yb, tint) => { const q = [0, 1].flatMap(e => { const j = Math.min(i + e, k.N - 1), p = k.C[j], s = -Math.sin(k.way[j]), t = Math.cos(k.way[j]), g = k.grow ? k.grow[j] : 0, a = Math.abs(a0) > 2 ? a0 + Math.sign(a0) * g : a0, b = Math.abs(b0) > 2 ? b0 + Math.sign(b0) * g : b0; return [[p.x + s * a, p.y + ya, p.z + t * a], [p.x + s * b, p.y + yb, p.z + t * b]]; }); c.set(tint); for (const v of [0, 1, 2, 2, 1, 3]) { rp.push(...q[v]); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } };
        yield;
        // 沿著路畫一條標線：f 是第幾點，可以有小數，虛線長短才會準；o＝離中線多遠
        const node = (k, f) => { const i = Math.max(0, Math.min(k.N - 2, Math.floor(f))), t = f - i, a = k.C[i], b = k.C[i + 1], d = k.way[i + 1] - k.way[i], w = k.way[i] + Math.atan2(Math.sin(d), Math.cos(d)) * t; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, -Math.sin(w), Math.cos(w), k.grow[i] + (k.grow[i + 1] - k.grow[i]) * t]; };
        const line = (k, f0, f1, o, w, tint, h = 0.07) => { const F = [f0]; for (let i = Math.floor(f0) + 1; i < f1; i++) F.push(i); F.push(f1); c.set(tint); const at = (f, e) => { const n = node(k, f), v = o + (Math.abs(o) > 2 ? Math.sign(o) * n[5] : 0) + e * w / 2; return [n[0] + n[3] * v, n[1] + h, n[2] + n[4] * v]; }; for (let i = 1; i < F.length; i++) { const q = [at(F[i - 1], -1), at(F[i - 1], 1), at(F[i], -1), at(F[i], 1)]; for (const v of [0, 1, 2, 2, 1, 3]) { rp.push(...q[v]); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } } };
        // 護欄：彎道兩側、橋頭前後 15 公尺；頭尾往下斜進地面，接橋的那頭直接接到橋的護欄
        const reflectors = [];
        COURSE.forEach(k => { const curve = k.way.map((_, i) => { const a = k.way[Math.max(0, i - 3)], b = k.way[Math.min(k.N - 1, i + 3)]; return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / (6 * STEP); });
            for (const s of [-1, 1]) {
                const on = Array.from({ length: k.N - 1 }, (_, i) => i > 2 && i < k.N - 12 && !k.kind[i] && !k.kind[i + 1] && !open(i, s) && !lead(i, s) && (Math.max(...curve.slice(Math.max(0, i - 5), i + 6)) > 0.018 || k.kind.slice(Math.max(0, i - 5), i + 7).includes(2)));
                for (let i = 1; i < k.N - 1; i++) if (!k.kind[i] && k.kind[i + 1] === 2 && !open(i, s) && !lead(i, s)) on[i] = true;      // 接到橋頭，不留空隙
                const full = i => on[i - 1] && on[i] || k.kind[i] === 2 || k.kind[i - 1] === 2 ? 1 : 0, O = s * (WIDE + 0.86);
                const beam = (i, a, b, o0, o1, tint) => { const q = [0, 1].flatMap(e => { const n = node(k, i + e), h = full(i + e), at = (y, o) => [n[0] + n[3] * (o + s * n[5]), n[1] + (h ? y : y * 0.42 - 0.3), n[2] + n[4] * (o + s * n[5])]; return [at(a, o0), at(b, o1)]; }); c.set(tint); for (const v of [0, 1, 2, 2, 1, 3]) { rp.push(...q[v]); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } };
                on.forEach((v, i) => { if (!v) return; beam(i, 0.42, 1, O, O, '#eef0f2'); beam(i, 1, 1, O, O + s * 0.14, '#ffffff'); beam(i, 0.66, 0.76, O - s * 0.02, O - s * 0.02, '#b4babf');
                    if (i % 2 === 0 && full(i)) { const n = node(k, i), o = O + s * (0.12 + n[5]), x = n[0] + n[3] * o, z = n[2] + n[4] * o; c.set('#9aa1a7'); for (const [u, w] of [[0.06, 0], [0, 0.06]]) { const q = [[x - u, n[1] - 0.9, z - w], [x - u, n[1] + 0.9, z - w], [x + u, n[1] - 0.9, z + w], [x + u, n[1] + 0.9, z + w]]; for (const v of [0, 1, 2, 2, 1, 3]) { rp.push(...q[v]); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } } }
                    if (k === K0 && reflectors.length < 320 && i % 4 === 0 && full(i) && Math.hypot(k.C[i].x, k.C[i].z) > 205) reflectors.push([i, s]); });
            } });
        // 起跑線、終點線：黑白方格
        for (const q of [LINE, GOAL]) { const p = K0.P[q], a = K0.dir[q], n = [-Math.sin(a), Math.cos(a)], u = [Math.cos(a), Math.sin(a)]; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { c.set((i + j) % 2 ? '#1d1d1f' : '#ffffff'); const o = -1.3 - 2.6 + i * 0.65, l = 3.4 + j * 0.65, at = (x, z) => [p.x + n[0] * (o + x) + u[0] * (l + z), p.y + 0.1, p.z + n[1] * (o + x) + u[1] * (l + z)]; for (const [x, z] of [[0, 0], [0, 0.65], [0.65, 0], [0.65, 0], [0, 0.65], [0.65, 0.65]]) { rp.push(...at(x, z)); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } } }
        // 一個方塊：站在 (x, y, z)，沿著路的方向 long、高 h、橫的 w
        const block = (x, y, z, a, long, h, w, tint, from = -long / 2) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], at = (l, t, s) => [x + u[0] * l + v[0] * s, y + t, z + u[1] * l + v[1] * s], f = from, g = from + long, m = w / 2; c.set(tint); for (const [q, n] of [[[at(f, 0, -m), at(f, h, -m), at(f, 0, m), at(f, h, m)], [-u[0], 0, -u[1]]], [[at(g, 0, -m), at(g, h, -m), at(g, 0, m), at(g, h, m)], [u[0], 0, u[1]]], [[at(f, 0, -m), at(f, h, -m), at(g, 0, -m), at(g, h, -m)], [-v[0], 0, -v[1]]], [[at(f, 0, m), at(f, h, m), at(g, 0, m), at(g, h, m)], [v[0], 0, v[1]]], [[at(f, h, -m), at(f, h, m), at(g, h, -m), at(g, h, m)], [0, 1, 0]]]) for (const i of [0, 1, 2, 2, 1, 3]) { rp.push(...q[i]); rn.push(...n); rc.push(c.r, c.g, c.b); } };
        yield;
        // 山洞口：淺灰水泥門框，中間是黑的圓拱；晚上洞裡透出暖光
        const cave = []; GATE.forEach(g => { const a = Math.atan2(g.dz, g.dx); block(g.x, g.y - 3, g.z, a, 12, 12.6, 13, '#d9dde1', -1.6); block(g.x, g.y + 9.2, g.z, a, 12.6, 0.9, 14.4, '#f1f3f4', -2.2); const pts = [[-3.9, 0], [3.9, 0]]; for (let i = 0; i <= 14; i++) { const t = i / 14 * PI; pts.push([3.9 * Math.cos(t), 3.2 + 3.7 * Math.sin(t)]); } const P = pts.map(([s, y]) => [g.x - g.dx * 1.68 - g.dz * s, g.y + 0.03 + y, g.z - g.dz * 1.68 + g.dx * s]); for (let i = 1; i < P.length - 1; i++) cave.push(...P[0], ...P[i], ...P[i + 1]); });

        // 客人山洞：乾淨的白色門框、黑色圓拱，上面種一排綠
        PORTAL.forEach(g => { const a = Math.atan2(g.dz, g.dx), n = [-g.dz, g.dx]; block(g.x, g.y - 2, g.z, a, 1.3, 8.5, 14.4, '#e9ebed', -1.2); block(g.x, g.y + 6.5, g.z, a, 1.8, 0.35, 15, '#ffffff', -1.6); const pts = [[-5.8, 0], [5.8, 0]]; for (let i = 0; i <= 18; i++) { const t = i / 18 * PI; pts.push([5.8 * Math.cos(t), 1.7 + 3.8 * Math.sin(t)]); } const P = pts.map(([s, y]) => [g.x - g.dx * 1.27 + n[0] * s, g.y + 0.02 + y, g.z - g.dz * 1.27 + n[1] * s]); for (let i = 1; i < P.length - 1; i++) cave.push(...P[0], ...P[i], ...P[i + 1]); });
        mouth = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(cave, 3)), new T.MeshBasicMaterial({ color: '#15181b', side: T.DoubleSide })); mouth.frustumCulled = false; all.add(mouth);
        yield;
        // 起跑線上方的門架和燈號：紅燈等、綠燈跑
        { const p = K0.P[LINE], a = K0.dir[LINE], n = [-Math.sin(a), Math.cos(a)], g = [p.x - n[0] * 1.3 + Math.cos(a) * 5.4, p.z - n[1] * 1.3 + Math.sin(a) * 5.4]; for (const s of [-1, 1]) block(g[0] + n[0] * s * 4.3, p.y - 1, g[1] + n[1] * s * 4.3, a, 0.4, 7.4, 0.4, '#1d1d1f'); block(g[0], p.y + 6, g[1], a, 0.5, 1.5, 9, '#1d1d1f');
            flag = new T.Mesh(new T.BoxGeometry(0.6, 0.9, 0.9), new T.MeshBasicMaterial({ color: '#5a5f68' })); flag.position.set(0, 0, 0); const five = [-2, -1, 0, 1, 2].map(i => flag.geometry.clone().translate(0, 0, i * 1.6)), one = new T.BufferGeometry(), pos = five.flatMap(q => [...q.toNonIndexed().attributes.position.array]); one.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); flag.geometry.dispose(); flag.geometry = one; flag.position.set(g[0], p.y + 6.75, g[1]); flag.rotation.y = -a; flag.frustumCulled = false; all.add(flag);
            spark = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([g[0], p.y + 6.75, g[1]], 3)), new T.PointsMaterial({ map: glow.map, size: 44, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); spark.frustumCulled = false; all.add(spark); }
        yield;
        // 兩台車後面的紅色尾燈光痕：從遠處也看得出誰在前面
        { const idx = [], tint = []; for (let e = 0; e < 2; e++) for (let j = 0; j < TAIL; j++) { const o = (e * TAIL + j) * 2, f = (1 - j / (TAIL - 1)) ** 1.6; tint.push(f, f * 0.12, f * 0.1, f, f * 0.12, f * 0.1); if (j < TAIL - 1) idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(TAIL * 12), 3)); g.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); g.setIndex(idx); trail = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); trail.frustumCulled = false; all.add(trail); ember = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), new T.PointsMaterial({ map: glow.map, color: '#ff3a2a', size: 74, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); ember.frustumCulled = false; all.add(ember); }
        yield;
        // 看比賽的人：站在髮夾彎外側的護欄後面、起跑線旁邊；只有晚上比賽時才在
        { const at = [], k = K0; let last = -99; for (let i = 8; i < k.N - 8; i++) { const a = k.way[i - 5], b = k.way[i + 5], turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (Math.abs(turn) > 1.15 && !k.kind[i] && i - last > 14) { last = i + 2; for (let q = 0; q < 7; q++) { const j = Math.min(k.N - 1, i + 2 + Math.floor(q / 2) - 1), o = -Math.sign(turn) * (5.6 + k.grow[j] + 1.3 * (q % 2) + 0.5 * dice(i + q)), x = k.C[j].x - Math.sin(k.way[j]) * o + dice(i * 3 + q) * 1.2, z = k.C[j].z + Math.cos(k.way[j]) * o + dice(i * 5 + q) * 1.2; at.push([x, z]); } } }
            const p = k.C[k.N - 10], w = k.way[k.N - 10]; for (let q = 0; q < 14; q++) { const o = (q % 2 ? 1 : -1) * (4.8 + 0.9 * dice(q)), l = (q >> 1) * 1.7 - 6; at.push([p.x - Math.sin(w) * o + Math.cos(w) * l, p.z + Math.cos(w) * o + Math.sin(w) * l]); }
            fans = new T.Group(); const coat = ['#f4f4f2', '#1d1d1f', '#3ccfd3', '#ff7eb3', '#5a5f68'].map(v => new T.Color(v)), skin = new T.Color('#e8bd9b'), mat = new T.MeshStandardMaterial({ roughness: 0.9, emissive: '#6b5a48', emissiveIntensity: 0.5 }); [[new T.CylinderGeometry(0.2, 0.27, 1.35, 7), 0.68], [new T.SphereGeometry(0.2, 8, 6), 1.55]].forEach(([geo, up], t) => { const m = new T.InstancedMesh(geo, mat, at.length); at.forEach(([x, z], i) => { obj.position.set(x, land(x, z) - 0.3 + up * 1.15, z); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1.15); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, t ? skin : coat[i * 7 % 5]); }); m.frustumCulled = false; fans.add(m); }); all.add(fans); }
        yield;
        // 溪水與湖泊：日系動漫清透湛藍／翡翠水色、越陡越白、帶水光反射
        { const wp = [], wc = [], wr = [], run = l => { let s = 0; return l.map((p, i) => s += i ? p.distanceTo(l[i - 1]) : 0); }, BR = run(BROOK), deep = new T.Color('#22b4dc'), foam = new T.Color('#f4feff'); for (let i = 0; i < BROOK.length - 1 && BROOK[i].z < 974; i++) { if (BROOK[i].z < 252) continue; /* 上游被園區外圍的山蓋住，只會露出斷掉的一截，從小溪匯進來的地方才畫 */ const q = [0, 1].flatMap(e => { const j = i + e, p = BROOK[j], o = BROOK[Math.max(0, j - 1)], n = BROOK[Math.min(BROOK.length - 1, j + 1)], l = Math.hypot(n.x - o.x, n.z - o.z), w = 4.4 * S(0, 14, j) + 1.2, u = BROOK[Math.max(0, j - 5)], v = BROOK[Math.min(BROOK.length - 1, j + 5)], k = S(0.15, 0.95, (u.y - v.y) / Math.hypot(u.x - v.x, u.z - v.z)); c.copy(deep).lerp(foam, k); return [-1, 1].map(s => [p.x - (n.z - o.z) / l * w * s, p.y + 0.9, p.z + (n.x - o.x) / l * w * s, c.r, c.g, c.b, BR[j], s * w, k]); }); for (const v of [0, 1, 2, 2, 1, 3]) { wp.push(...q[v].slice(0, 3)); wc.push(...q[v].slice(3, 6)); wr.push(...q[v].slice(6)); } }
            RILL.forEach(l => { const LR = run(l); for (let i = 0; i < l.length - 1; i++) { if (l[i].hide && l[i + 1].hide) continue; const q = [i, i + 1].flatMap(j => { const p = l[j], a = l[Math.max(0, j - 1)], b = l[Math.min(l.length - 1, j + 1)], w = Math.hypot(b.x - a.x, b.z - a.z), u = l[Math.max(0, j - 2)], v = l[Math.min(l.length - 1, j + 2)], k = S(0.12, 0.7, (u.y - v.y) / Math.hypot(u.x - v.x, u.z - v.z)), o = p.wide; c.copy(deep).lerp(foam, k); return [-1, 1].map(s => [p.x - (b.z - a.z) / w * o * s, p.z < -54 && p.z > -66 && Math.abs(p.x)<1 ? -.07 + .12*S(-56,-64,p.z) : p.y - 0.28 + 0.75 * k, p.z + (b.x - a.x) / w * o * s, c.r, c.g, c.b, LR[j], s * o, k]); }); for (const v of [0, 1, 2, 2, 1, 3]) { wp.push(...q[v].slice(0, 3)); wc.push(...q[v].slice(3, 6)); wr.push(...q[v].slice(6)); } } });
            // 舊店橋下水片已完全位在新版園區內，改由 park.js 繪製。
            while (wr.length < wp.length) wr.push(0, 0, -1); const g = new T.BufferGeometry(); g.setAttribute('aRun', new T.Float32BufferAttribute(wr, 3)); g.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); g.setAttribute('color', new T.Float32BufferAttribute(wc, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(wp.map((_, i) => +(i % 3 === 1)), 3)); stream = new T.Mesh(g, flow(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.12, side: T.DoubleSide }), 'stream')); stream.frustumCulled = false; all.add(stream); }
        yield;
        // 園子裡的小路：從店門口走到湖邊，再繞湖一圈；湖邊一座白色的薄頂涼亭
        { const path = (C, w) => { const N = C.length, k = { C, N, way: C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); }) }; for (let i = 0; i < N - 1; i++) { strip(k, i, -w, 0, w, 0, '#d8d6ce'); strip(k, i, w, 0, w, -0.7, '#c9cdc8'); strip(k, i, -w, -0.7, -w, 0, '#c9cdc8'); } };
            // 橋對岸連續水泥步道接環湖路。
            // 濱水平台下方的支柱
            for(const x of [7.8,12.2]) block(x,-2,19.1,0,0.3,2.1,0.3,'#594536');
            // 東園觀水台（西園紫藤花架已依擁有者 2026-12-26 要求刪除，不要加回來）
            block(10,-0.24,15.65,0,5,0.35,7.56,'#805334');
            for(let i=0;i<21;i++) block(10,0.045,12.05+i*0.36,0,5,0.095,0.35,'#ae8058');
            block(10,-1.2,18.78,0,5,1.25,1.1,'#55453c');
            block(10,0.14,16.9,0,2.8,0.39,0.46,'#805334');
            block(10,0.53,16.9,0,2.94,0.09,0.53,'#dab687');
            // 兩岸不規則的細碎水光
            for(let i=0;i<85;i++){
                const x=(i%2?1:-1)*(3.6+14*dice(i+16)),z=20.8+2.9*dice(i+66);
                block(x,-0.834,z,0,0.13+0.76*dice(i+120),0.004,0.035,i%3?'#8cf4f8':'#ffffff');
            }
            // 清水模石橋、橋頭廣場與出場車道共用原有靜態批次。
            // 以原有靜態批次畫板縫、石材壓頂、清水模拉桿孔與橋墩。
            block(0,-0.54,22.3,0,6.44,0.62,10.1,'#999b98');
            for(let i=0;i<5;i++) block(0,0.08,18.34+i*1.99,0,6.4,0.025,1.976,i%2 ? '#d7d7d2' : '#d2d3cf');
            for(const s of [-1,1]){
                for(let i=0;i<5;i++) {
                    const z=18.34+i*1.99;
                    block(s*3.02,0.09,z,0,0.37,0.62,1.975,i%2 ? '#babcb9' : '#bfc1bf');
                    block(s*3.02,0.71,z,0,0.42,0.09,1.98,'#828682');
                    for(const offset of [-0.57,0.57]) for(const face of [-1,1])
                        block(s*3.02+face*0.186,0.388,z+offset,0,0.004,0.038,0.038,'#888b89');
                }
                for(let i=0;i<=5;i++) block(s*3.02,0.8,17.4+i*1.96,0,0.06,0.37,0.06,'#545957');
                block(s*3.02,1.15,22.3,0,0.094,0.064,9.88,'#484d4c');   // 扶手離橋面 1.1 公尺
                for(const z of [18.4,26.2]) block(s*2.85,-2.4,z,0,0.68,1.89,1.95,'#858985');
            }
            for(const side of [-1,1]) for(const z of [28.5]){
                block(side>0?7:-3.9,0.09,z,0,2.35,0.39,0.62,'#555853');
                block(side>0?7:-3.9,0.48,z,0,2.45,0.09,0.66,'#f4f5f5');
            }
            // 路面、廣場、斑馬線都在 street.js 一次畫成一整片，這裡只有溪上那段橋的欄杆
            // 河從山路底下過：箱涵，兩頭有擋牆和洞口，路邊加護欄
            for (const l of [RILL[0], RILL[2]]) for (let i = 1; i < l.length; i++) { if (l[i].hide === l[i - 1].hide || near(l[i].x, l[i].z)[0] > 9) continue; const p = l[i].hide ? l[i - 1] : l[i], q = l[i].hide ? l[i] : l[i - 1], a = Math.atan2(q.z - p.z, q.x - p.x), n = [Math.cos(a), Math.sin(a)], up = p.road - 0.35, at = (d, y, w, h, k, col) => block(p.x + n[0] * d, y, p.z + n[1] * d, a - PI / 2, w, h, k, col);
                at(0.9, p.y - 1.8, 10.5, up - p.y + 1.8, 0.7, '#d9dcdc'); at(0.8, up, 11, 0.28, 1.1, '#f1f3f3'); at(0.45, p.y - 1.4, 5.4, 1.4 + Math.min(1.75, up - p.y - 0.35), 0.3, '#14171a'); for (const s of [-1, 1]) block(p.x - n[1] * s * 5.1 - n[0] * 1.2, p.y - 1.8, p.z + n[0] * s * 5.1 - n[1] * 1.2, a - PI / 2 - s * 0.35, 0.5, Math.max(1, up - p.y + 1), 4.2, '#cfd3d3');
                const k = K0, c0 = k.C.reduce((b, v, j) => Math.hypot(v.x - p.x, v.z - p.z) < Math.hypot(k.C[b].x - p.x, k.C[b].z - p.z) ? j : b, 0), side = Math.sign(-Math.sin(k.way[c0]) * (p.x - k.C[c0].x) + Math.cos(k.way[c0]) * (p.z - k.C[c0].z)); for (let j = c0 - 5; j <= c0 + 5; j++) { const v = k.C[j], w = k.C[j + 1], o = side * (WIDE + 0.9), f = [v.x - Math.sin(k.way[j]) * o, v.z + Math.cos(k.way[j]) * o], g = [w.x - Math.sin(k.way[j + 1]) * o, w.z + Math.cos(k.way[j + 1]) * o]; block(f[0], v.y - 1, f[1], k.way[j], 0.12, 1.95, 0.12, '#8b9199'); if (j < c0 + 5) for (const y of [0.45, 0.78]) block((f[0] + g[0]) / 2, (v.y + w.y) / 2 + y, (f[1] + g[1]) / 2, Math.atan2(g[1] - f[1], g[0] - f[0]), Math.hypot(g[0] - f[0], g[1] - f[1]) + 0.05, 0.2, 0.08, '#e4e7ea'); } }
            // 6 點鐘：河從山底下的水道流出去，裡外各一個水道口
            { const l = RILL[2], a = l.findIndex(p => p.hide), b = l.findIndex((p, i) => i > a && !p.hide); for (const [p, s] of [[l[a], -1], [l[b], 1]]) if (p) { block(p.x, p.y - 1.6, p.z, 0, 9.4, 5.4, 0.9, '#eceeea'); block(p.x, p.y + 3.8, p.z + s * 0.1, 0, 10, 0.3, 1.3, '#ffffff'); block(p.x, p.y - 1.5, p.z + s * 0.3, 0, 6.2, 4.4, 0.5, '#14171a'); if (s < 0) for (let i = 0; i < 13; i++) block(p.x - 3 + i * 0.5, p.y - 1.5, p.z - 0.75, 0, 0.07, 4.5, 0.09, '#8d979c'); } }
            // 河從路底下過：左右各一座橋（白色橋面側邊、兩側欄杆）
            for (const s of [-1, 1]) for (const z of [s < 0 ? 30.1 : 32.2, 39.8]) {
                block(s * 88, -0.36, z, 0, 9.4, 0.47, 0.3, '#eceeea');
                for (let i = 0; i < 8; i++) block(s * (83.45 + i * 1.3), 0.07, z, 0, 0.1, 1.02, 0.1, '#566566');
                for (const y of [0.55, 1.07]) block(s * 88, y, z, 0, 9.3, 0.11, 0.12, '#ebece7');
            }
        }
        yield;
        const quad = (q, n, tint) => { c.set(tint); for (const i of [0, 1, 2, 2, 1, 3]) { rp.push(...q[i]); rn.push(...n); rc.push(c.r, c.g, c.b); } };
        // 環園車道的路面和路緣在 street.js，跟門口的馬路用同一種材質，晚上顏色才會一樣
        // 客人的車道：淺灰路面、白色細邊，旁邊一條高一點的白色人行道
// 園區到兩個停車場走地下通道，地面上看不到路
        COURSE.forEach(k => {
            for (let i = 0; i < k.N - 1; i++) { const W = WIDE; if (k.kind[i] === 1 && k.kind[i + 1] === 1) continue; strip(k, i, -W, 0, W, 0, '#6b7078');
                if (k.kind[i] === 2) { for (const s of [-1, 1]) { strip(k, i, s * W, 1.1, s * (W + 0.7), 1.1, '#e4e7ea'); strip(k, i, s * (W + 0.7), 1.1, s * (W + 0.7), -2.2, '#d0d5da'); strip(k, i, s * W, 0, s * W, 1.1, '#c3c9cf'); } strip(k, i, -W - 0.7, -2.2, W + 0.7, -2.2, '#8b9199'); } else { if (!open(i, 1)) strip(k, i, W, 0, W + 1.5, -0.45, '#a19c8b'); if (!open(i, -1)) { strip(k, i, -W - 0.75, -0.01, -W, 0, '#8a9097'); strip(k, i, -W - 0.55, 0.025, -W - 0.2, 0.025, '#565b63'); strip(k, i, -W - 1.75, -0.45, -W - 0.75, -0.01, '#a19c8b'); } } const u = !k.kind[i] && k.way[Math.max(0, i - 3)], v = k.way[Math.min(k.N - 1, i + 3)], q = u === false ? 0 : Math.atan2(Math.sin(v - u), Math.cos(v - u)); if (Math.abs(q) > 0.3 && !open(i, Math.sign(q))) { const s = Math.sign(q); strip(k, i, s * W, 0.05, s * (W + 0.36), 0.05, '#3c4046'); strip(k, i, s * (W + 0.36), 0.08, s * (W + 0.62), 0.08, '#dfe3e6'); } }
            // 標線：白色邊線（路口斷開）、中間黃線——直路畫虛線（4 公尺線、6 公尺空），彎道、橋、山洞前後畫雙黃線
            { const top = k.N - 1; for (const s of [-1, 1]) { const o = s * (WIDE - 0.3), cutAt = s === FORK.s ? [[0, FORK.a], [FORK.b, top]] : [[0, top]]; for (const [a, b] of cutAt) for (let i = a; i < b; i++) if (!(k.kind[i] === 1 && k.kind[i + 1] === 1)) line(k, i || 0.27, i + 1, o, 0.2, '#ffffff'); }
                const hard = k.way.map((_, i) => { const a = k.way[Math.max(0, i - 4)], b = k.way[Math.min(top, i + 4)]; return k.kind[i] || Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / (8 * STEP) > 0.0125; }), wide = hard.map((_, i) => hard.slice(Math.max(0, i - 5), i + 6).some(Boolean));
                for (let i = 0, n = 0; i < top; i = n) { for (n = i + 1; n < top && wide[n] === wide[i]; n++); if (!wide[i] && n - i < 14) for (let j = i; j < n; j++) wide[j] = true; }
                for (let i = 0, n = 0; i < top; i = n) { for (n = i + 1; n < top && wide[n] === wide[i]; n++); if (wide[i]) { for (let j = i; j < n; j++) if (!(k.kind[j] === 1 && k.kind[j + 1] === 1) && !(j >= FORK.j - 2 && j < FORK.j + 2)) for (const o of [-0.13, 0.13]) line(k, j, j + 1, o, 0.12, '#f0b430'); } else for (let f = i + 1; f + 4 / STEP < n; f += 10 / STEP) line(k, f, f + 4 / STEP, 0, 0.16, '#f0b430'); } }
            // 路肩外面如果比山坡高，補一道斜的護坡接到地面
            for (let i = 1; i < k.N - 12; i++) if (!k.kind[i]) for (const s of [-1, 1]) { if (open(i, s)) continue; const in0 = WIDE + (s > 0 ? 1.5 : 1.75), q = [0, 1].map(e => { const n = node(k, i + e), at = (o, h) => [n[0] + n[3] * s * (o + n[5]), n[1] + h, n[2] + n[4] * s * (o + n[5])], g = land(...[0, 2].map(j => at(in0 + 0.7, 0)[j])) - n[1], d = Math.max(0, -0.8 - g); return [at(in0, -0.45), at(in0 + 0.05 + Math.min(1.4, d * 3), -0.45 - Math.min(1.2, d * 3) - d * 1.4), d]; }); if (q[0][2] || q[1][2]) quad([q[0][0], q[0][1], q[1][0], q[1][1]], [0, 1, 0], '#a19c8b'); }
            // 橋頭：護欄的斷面封起來、立一根端柱，路面接一條深色伸縮縫
            for (let i = 1; i < k.N; i++) if ((k.kind[i] === 2) !== (k.kind[i - 1] === 2)) { const n = node(k, i), W = WIDE, a = k.way[i]; for (const s of [-1, 1]) { const o = s * (W + 0.35 + n[5]); block(n[0] + n[3] * o, n[1] - 2.6, n[2] + n[4] * o, a, 0.7, 3.85, 0.7, '#e4e7ea'); } block(n[0], n[1] - 2.6, n[2], a, 0.5, 2.55, 2 * (W + n[5]) + 1.4, '#c3c9cf'); line(k, i - 0.03, i + 0.03, 0, 2 * (W + n[5]) - 0.1, '#3c4046', 0.075); }
            // 橋墩：每 24 公尺一根，從橋面下插到地面
            k.C.forEach((p, i) => { const y0 = raw(p.x, p.z) - 2, y1 = p.y - 2; if (k.kind[i] === 2 && i % 8 === 4 && y1 - y0 > 5) block(p.x, y0, p.z, k.way[i], 1.8, y1 - y0, 4.4, '#c3c9cf'); });
            // 急彎：前面一排橫的減速標線、彎的外側一排黑白方向板；連續短線的音樂路面在山下的直路
            { let last = -99; const bar = (i, a, b, l) => { const p = k.C[i], s = -Math.sin(k.way[i]), t = Math.cos(k.way[i]), u = t, v = -s, at = (o, m) => [p.x + s * o + u * m, p.y + 0.075, p.z + t * o + v * m]; quad([at(a, 0), at(b, 0), at(a, l), at(b, l)], [0, 1, 0], '#f4f5f6'); }; for (let i = 24; i < k.N - 24; i++) { const u = k.way[i - 5], v = k.way[i + 5], turn = Math.atan2(Math.sin(v - u), Math.cos(v - u)); if (Math.abs(turn) < 1 || k.kind[i] || i - last < 16) continue; last = i + 4; for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const n = i + s * (9 + j); if (!k.kind[n]) bar(n, 0.25 * -s, -s * (WIDE - 0.5), 0.45); }
                for (let j = -1; j < 8; j += 2) { const n = i + j, o = -Math.sign(turn) * (WIDE + 1.15 + k.grow[n]), x = k.C[n].x - Math.sin(k.way[n]) * o, z = k.C[n].z + Math.cos(k.way[n]) * o, y = k.C[n].y; if (k.kind[n]) continue; block(x, y - 1, z, k.way[n], 0.1, 2, 0.1, '#8b9199'); block(x, y + 1, z, k.way[n], 0.14, 1.25, 1.25, '#1d1d1f'); block(x, y + 1.42, z, k.way[n], 0.2, 0.42, 0.9, '#ffffff'); } }
                k.C.forEach((p, i) => { if (p.x > 10 && p.x < 200 && p.z > 225 && p.z < 255 && !k.kind[i] && i % 2) for (const s of [-1, 1]) bar(i, s * 0.5, s * 2.1, 0.22); }); }
            k.ends.forEach((p, e) => { const R = LOOP + 1.6, M = 96, toRoad = e ? k.way[k.N - 1] + PI : k.way[0], gap = a => { const d = b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); return e ? 1 : d(toRoad) < 0.33 || d(PI / 2) < 0.52 ? 0 : 1; }, at = (a, q, h) => [p.x + Math.cos(a) * q, p.y + h, p.z + Math.sin(a) * q];
                for (let i = 0; i < M; i++) { const a = i / M * 2 * PI, b = (i + 1) / M * 2 * PI, m = (a + b) / 2; quad([at(a, 0, 0.04), at(a, R, 0.04), at(b, 0, 0.04), at(b, R, 0.04)], [0, 1, 0], '#6b7078'); if (!e && (gap(m) || Math.abs(m - PI / 2) > 0.48 && Math.abs(m - PI / 2) < 0.7)) quad([at(a, R - 0.05, gap(m) ? 0.02 : -0.08), at(a, R + 1.4, -0.45), at(b, R - 0.05, gap(m) ? 0.02 : -0.08), at(b, R + 1.4, -0.45)], [0, 1, 0], '#a19c8b'); if (e || !gap(m)) continue; quad([at(a, R - 0.4, 0.07), at(a, R - 0.2, 0.07), at(b, R - 0.4, 0.07), at(b, R - 0.2, 0.07)], [0, 1, 0], '#ffffff'); }
                if (!e) { for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, b = a + PI / 8; quad([at(a, 0, 0.34), at(a, 1.9, 0.34), at(b, 0, 0.34), at(b, 1.9, 0.34)], [0, 1, 0], '#63b061'); quad([at(a, 1.9, 0.36), at(a, 2.2, 0.36), at(b, 1.9, 0.36), at(b, 2.2, 0.36)], [0, 1, 0], '#e6e7e6'); quad([at(a, 2.2, 0), at(a, 2.2, 0.36), at(b, 2.2, 0), at(b, 2.2, 0.36)], [Math.cos(a), 0.3, Math.sin(a)], '#cdd1d3'); } } });   // 山下的迴轉小廣場：圓形路面、白邊線、中間小綠島
        });
        yield;
        const gable = (x, y, z, a, long, h, w, tint) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], at = (l, t, s) => [x + u[0] * l + v[0] * s, y + t, z + u[1] * l + v[1] * s], m = w / 2, e = long / 2, k = Math.hypot(h, m); for (const s of [-1, 1]) quad([at(-e, 0, s * m), at(-e, h, 0), at(e, 0, s * m), at(e, h, 0)], [v[0] * s * h / k, m / k, v[1] * s * h / k], tint); for (const s of [-1, 1]) quad([at(s * (e - 0.5), 0, -m), at(s * (e - 0.5), h, 0), at(s * (e - 0.5), 0, m), at(s * (e - 0.5), h, 0)], [u[0] * s, 0, u[1] * s], '#e9e7e2'); };
        // 圓潤的樹冠、爐身和雲團共用分圈曲面，直接寫入靜態批次。
        const oval = (x, y, z, rx, ry, rz, color, n = 8) => {
            const point = (i, j) => {
                const a = i * 2 * PI / n, b = (j - 2) * PI / 4;
                return [x + rx * Math.cos(a) * Math.cos(b), y + ry * Math.sin(b), z + rz * Math.sin(a) * Math.cos(b)];
            };
            for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
                const a = (i + 0.5) * 2 * PI / n, b = (j - 1.5) * PI / 4;
                quad([point(i,j), point(i,j+1), point(i+1,j), point(i+1,j+1)],
                    [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], color);
            }
        };
        for (const [i, s] of reflectors) {
            const p = K0.C[i], a = K0.way[i], d = s * (WIDE + 0.93 + K0.grow[i]);
            block(p.x - Math.sin(a) * d, p.y + 0.98, p.z + Math.cos(a) * d, a, 0.09, 0.2, 0.17, '#ffc558');
        }
        {   // 土地公廟：石埕、紅瓦翹脊、神龕與香爐，老榕樹垂下氣根。
            const x = -285, z = 124, y = land(x,z) + 0.8, red = '#a74230';
            block(x,y-5,z,0,9,5,8,'#aaa99b');
            block(x,y,z-0.6,0,4,2.7,3.2,'#dfd6bc');
            block(x,y,z+1.03,0,2.2,2.3,0.12,'#472e24');
            block(x,y+0.45,z+1.16,0,2,0.5,0.42,red);
            block(x,y+2.22,z+1.12,0,1.4,0.38,0.15,'#b98941');
            gable(x,y+2.7,z-0.3,0,5.6,1.18,4.8,red);
            block(x,y+3.8,z-0.3,0,5.8,0.22,0.3,'#c05b39');
            for (const s of [-1,1]) {
                block(x+s*1.75,y,z+1.68,0,0.28,2.75,0.28,red);
                block(x+s*2.8,y+3.94,z-0.3,0,0.32,0.42,0.3,red);
                block(x+s*0.53,y+0.87,z+2.8,0,0.14,0.27,0.17,'#806039');
            }
            block(x,y,z+2.8,0,0.52,0.65,0.52,'#75634b');
            oval(x,y+0.79,z+2.8,0.55,0.37,0.48,'#977342');
            for (let i=-1;i<=1;i++) block(x+i*0.12,y+1,z+2.8,0,0.035,0.56,0.035,red);
            const b = x-7, h = land(b,z);
            block(b,h-2,z,0,1.9,9,1.7,'#625342');
            for (let i=0;i<9;i++) {
                const u=b+3.1*Math.cos(i*2.4), v=z+3*Math.sin(i*2.4);
                oval(u,h+7+dice(i)*2,v,4,2.7,3.7,i%2?'#31754b':'#428751');
                block(u,h-3,v,0,0.15,10,0.15,'#6c5c47');
            }
        }
        const pane = [], warm = (x, y, z, a, long, h, o) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]]; for (const s of [-1, 1]) { const q = [[-long / 2, 0], [-long / 2, h], [long / 2, 0], [long / 2, h]].map(([l, t]) => [x + u[0] * l + v[0] * s * o, y + t, z + u[1] * l + v[1] * s * o]); for (const i of [0, 1, 2, 2, 1, 3]) pane.push(...q[i]); quad(q, [v[0] * s, 0, v[1] * s], '#4b535c'); } };
        INNS.forEach(([x, z, a, i]) => { const y = land(x, z), two = i % 3 === 0, l = 11 + 3 * (i % 2), h = two ? 7.4 : 4.2; block(x, y - 5, z, a, l + 1, 5.4, 9, '#b9beba'); block(x, y + 0.4, z, a, l, h, 7.6, i % 2 ? '#f4f2ec' : '#e6e2d9'); gable(x, y + 0.4 + h, z, a, l + 2.4, 3.2, 10.6, i % 4 === 1 ? '#4a5560' : '#30353a'); warm(x, y + 1.6, z, a, l * 0.72, 1.7, 3.86); if (two) warm(x, y + 5, z, a, l * 0.72, 1.6, 3.86); });
        {   // 纜車：左邊山腳到奇岩旁邊，兩個白色車站、三根柱子
            for (const [i, p] of ROPE.entries()) { const end = i === 0 || i === ROPE.length - 1, g = land(p.x, p.z); if (end) { block(p.x, g - 4, p.z, PI / 2, 14, p.y - g + 2.6, 9, '#f4f4f2'); block(p.x, p.y + 2.4, p.z, PI / 2, 17, 0.7, 12, '#1d1d1f'); } else { block(p.x, g - 3, p.z, PI / 2, 1, p.y - g + 3, 1, '#c3c9cf'); block(p.x, p.y, p.z, PI / 2, 0.8, 0.6, 7, '#c3c9cf'); } }
            for (let i = 0; i < ROPE.length - 1; i++) for (const o of [-2.8, 2.8]) for (let j = 0; j < 8; j++) { const at = t => { const a = ROPE[i], b = ROPE[i + 1]; return [a.x + (b.x - a.x) * t + o, a.y + (b.y - a.y) * t - 16 * t * (1 - t) * 0.6, a.z + (b.z - a.z) * t]; }, p = at(j / 8), q = at((j + 1) / 8); quad([p, [p[0], p[1] + 0.22, p[2]], q, [q[0], q[1] + 0.22, q[2]]], [1, 0, 0], '#2a2d31'); }
            const parts = [new T.BoxGeometry(3.4, 3.2, 4.4).translate(0, -4.6, 0), new T.BoxGeometry(0.24, 3.2, 0.24).translate(0, -1.6, 0), new T.BoxGeometry(3.5, 1.3, 4.5).translate(0, -4.3, 0)].map((q, i) => { q.setAttribute('color', new T.Float32BufferAttribute(new Array(q.attributes.position.count).fill(i ? [0.13, 0.15, 0.17] : [1, 1, 1]).flat(), 3)); return q; }); cabins = new T.InstancedMesh(merge(parts), tar, 8); cabins.frustumCulled = false; all.add(cabins); }
        {   // 奇岩：左後方一排尖尖的岩峰
            const cone = new T.CylinderGeometry(0.16, 1, 1, 6, 3).translate(0, 0.5, 0), P = cone.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 1 + 0.4 * (dice(Math.round(Math.atan2(P.getZ(i), P.getX(i)) * 3) + Math.round(y * 3) * 9) - 0.5); P.setX(i, P.getX(i) * k + 0.16 * Math.sin(y * 5)); P.setZ(i, P.getZ(i) * k); } cone.computeVertexNormals(); cone.setAttribute('color', new T.Float32BufferAttribute(new Array(P.count * 3).fill(1), 3)); const m = new T.InstancedMesh(cone, leaf, 34);
            for (let i = 0; i < 34; i++) { const u = dice(i + 21) * 2 - 1, x = -560 + u * 62, z = 130 + (dice(i + 55) - 0.5) * 44, h = (30 + 44 * dice(i + 88)) * (1 - 0.55 * u * u); obj.position.set(x, land(x, z) - 8, z); obj.rotation.set(0.12 * (dice(i) - 0.5), i * 2.1, 0.16 * (dice(i + 5) - 0.5)); obj.scale.set(7 + 6 * dice(i + 3), h, 7 + 6 * dice(i + 9)); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, c.set(['#9aa29f', '#8a928f', '#aab1ad'][i % 3])); } m.frustumCulled = false; all.add(m); }
        // 遠山稜線的高壓電塔與茶園
        const surf = (x, z) => { let i = find(X, x), j = find(Z, z); if (X[i] > x) i--; if (Z[j] > z) j--; const u = (x - X[i]) / (X[i + 1] - X[i]), v = (z - Z[j]) / (Z[j + 1] - Z[j]), a = H[i * J + j], b = H[i * J + J + j], d = H[i * J + j + 1], e = H[i * J + J + j + 1]; return u + v < 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); };
        // 塔身四面交叉斜撐，電線的垂度只在建山時算一次。
        const beam = (p,q,w,color) => {
            for (const d of [[w,0,0],[0,0,w],[0,w,0]]) {
                const shift = (v,s) => v.map((u,i) => u+s*d[i]);
                quad([shift(p,-1),shift(p,1),shift(q,-1),shift(q,1)],[0,1,0],color);
            }
        };
        const steel = '#788583';
        PYLONS.forEach(([x,z],i) => {
            const y=surf(x,z), cornerAt=(j,h) => {
                const r=6-4.8*h/52;
                return [x+(j%4<2?r:-r),y+h,z+((j+1)%4<2?r:-r)];
            };
            for (let j=0;j<4;j++) {
                const [u,,v]=cornerAt(j,0);
                beam([u,Math.min(y-1,surf(u,v)-1),v],cornerAt(j,0),0.32,steel);
                for (let h=0;h<52;h+=6.5) {
                    const a=cornerAt(j,h), b=cornerAt(j+1,h), c=cornerAt(j,h+6.5), d=cornerAt(j+1,h+6.5);
                    beam(a,c,0.28,steel); beam(a,d,0.13,steel); beam(b,c,0.13,steel); beam(c,d,0.16,steel);
                }
            }
            for (const h of [36,43,50]) {
                const span=h===43?11:8;
                block(x,y+h,z,0,2*span,0.55,0.7,steel);
                for (const s of [-1,1]) {
                    beam([x,y+h-4,z],[x+s*span,y+h,z],0.18,steel);
                    block(x+s*span,y+h-2,z,0,0.4,2,0.4,'#485854');
                    if (!i) continue;
                    const [u,v]=PYLONS[i-1], dy=surf(u,v)-y;
                    const wire=t=>[x+(u-x)*t+s*span,y+h-2+dy*t-24*t*(1-t),z+(v-z)*t];
                    for(let j=0;j<10;j++) beam(wire(j/10),wire((j+1)/10),0.065,'#495655');
                }
            }
        });
        // 遠谷雲海只在後山，雲頂低於店面，實體曲面靠深度測試互相遮蔽。
        for (const side of [-1,1]) for (let i=0;i<38;i++) {
            const q=i+side*90, x=side*(210+490*dice(q)), z=-430-170*dice(q+0.3);
            oval(x,-62+9*dice(q+0.4),z,70+50*dice(q+0.1),15+10*dice(q+0.5),68,'#e2efec',12);
        }
        // 山腳檳榔的折葉、竹叢與山頂箭竹都以地表三角網定位。
        const leaves=(x,y,z,r,h,n,seed,palm)=>{
            for(let j=0;j<n;j++) {
                const a=seed+j*2*PI/n, u=Math.cos(a), v=Math.sin(a);
                const tip=[x+r*u,y+(palm?-0.48:0.8)*h,z+r*v], w=r*0.19;
                const mid=s=>[x+r*0.48*u+s*w*v,y+h*(palm?0.48:0.55),z+r*0.48*v-s*w*u];
                quad([[x,y,z],mid(-1),mid(1),tip],[0,1,0],palm?'#30824c':j%2?'#7fb649':'#629d46');
            }
        };
        for (const [cx,cz,palm] of [[-150,310,true],[130,398,false]]) {
            for(let i=0;i<64;i++) {
                const x=cx+(i%8-3.5)*4.6+dice(i), z=cz+(Math.floor(i/8)-3.5)*4+dice(i+0.5);
                if (near(x,z)[0]<14 || below(x,z,14)<1e8 || INNS.some(([a,b])=>Math.hypot(x-a,z-b)<12)) continue;
                for(let j=0;j<(palm?1:3);j++) {
                    const u=x+j*0.64, v=z+Math.sin(j*4), y=surf(u,v), h=(palm?9:5)+5*dice(i+j*0.2);
                    block(u,y-0.5,v,0,palm?0.29:0.14,h+0.5,palm?0.29:0.14,palm?'#999481':'#647e3e');
                    leaves(u,y+h,v,palm?2.35:1.7,palm?1.6:2.6,7,i+j,palm);
                    if(!palm) leaves(u,y+h-2,v,1.45,2.1,5,i,false);
                }
            }
        }
        for (let i=0;i<850;i++) {
            const x=(i%2?1:-1)*(85+122*dice(i)), z=-101-90*dice(i+0.1), y=surf(x,z);
            if(meadow(x,z,y)>0.3 && near(x,z)[0]>12) leaves(x,y-0.12,z,1.3,1.65,5,i,false);
        }
        {   // 茶園西側鐵皮農舍和開放式攤棚，鍋具、檯面與矮凳不掛招牌。
            const x=-70,z=270,y=Math.max(...[-6,6].flatMap(u=>[-4,4].map(v=>surf(x+u,z+v))))+0.2;
            block(x,y-9,z,0,14,9,9,'#929789');
            block(x-2.5,y,z,0,7,3.7,6,'#d4d4bf');
            gable(x-2.5,y+3.7,z,0,8,1.25,7,'#778d8c');
            for(let i=-6;i<=1;i++) beam([x+i,y+5,z],[x+i,y+3.75,z+3.5],0.045,'#acb8ae');
            block(x-4,y,z+3.03,0,2,2.75,0.12,'#545e59');
            block(x-1,y+1.3,z+3.03,0,2,1.3,0.12,'#64747a');
            for(const u of [2,6]) for(const v of [-2,2]) block(x+u,y,z+v,0,0.14,2.8,0.14,steel);
            block(x+4,y+2.8,z,0,5.4,0.22,5.3,'#537b68');
            block(x+4,y,z+1.6,0,4,1,0.8,'#a38a65');
            for(const u of [3,5]) {
                oval(x+u,y+1.2,z+1.6,0.39,0.31,0.36,'#c4cbc8');
                block(x+u,y,z+3,0,0.46,0.5,0.46,'#94523a');
            }
        }
        {   // 溪谷攔砂壩，兩翼嵌進岸坡，中間留低槽讓原水面穿過。
            const i=BROOK.findIndex(p=>p.z>=423), p=BROOK[i], q=BROOK[i+1];
            const a=Math.atan2(p.x-q.x,q.z-p.z);
            block(p.x,p.y-3,p.z,a,18,3.65,2.4,'#828d86');
            for(const s of [-1,1]) {
                const x=p.x+s*5.7*Math.cos(a), z=p.z+s*5.7*Math.sin(a);
                block(x,p.y-2,z,a,7,4.5,2.4,'#a5aca2');
                block(x,p.y+2.5,z,a,7,0.23,2.65,'#c1c5b8');
            }
        }
        { const rows = []; for (let n = 0; n < 9; n++) { const R = 16 + n * 7.4, m = Math.round(2 * PI * R / 5.2); for (let i = 0; i < m; i++) { if (i % 17 === n % 5) continue; const a = i / m * 2 * PI, x = -600 + Math.cos(a) * R, z = 360 + Math.sin(a) * R; rows.push([x, surf(x, z), z, a]); } }
            // 山坡上的梯田茶園：一排一排沿著等高線走
            for (const [fx, fz, r] of FARM) { const gx = surf(fx + 12, fz) - surf(fx - 12, fz), gz = surf(fx, fz + 12) - surf(fx, fz - 12), g = Math.hypot(gx, gz) || 1, u = [-gz / g, gx / g], v = [gx / g, gz / g]; for (let s = -r; s <= r; s += 5.6) for (let t = -r; t <= r; t += 4) { if (Math.hypot(s, t) > r || Math.abs(t) < 2.4) continue; const w = s + 5 * Math.sin(t / 15 + fx), x = fx + u[0] * t + v[0] * w, z = fz + u[1] * t + v[1] * w; rows.push([x, surf(x, z), z, Math.atan2(u[1], u[0]) - PI / 2]); } } const q = new T.IcosahedronGeometry(1, 0); q.setAttribute('color', new T.Float32BufferAttribute(new Array(q.attributes.position.count * 3).fill(1), 3)); const m = new T.InstancedMesh(q, leaf, rows.length); rows.forEach(([x, y, z, a], i) => { obj.position.set(x, y + 0.5, z); obj.rotation.set(0, -a, 0); obj.scale.set(1.7, 1.9, 3.3); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, c.set(i % 3 ? '#3eb858' : '#64d462')); }); m.frustumCulled = false; all.add(m); const y = surf(-560, 40); block(-560, y - 2, 40, 0, 8, 5.6, 6.5, '#f4f2ec'); gable(-560, y + 3.6, 40, 0, 10.4, 3, 9, '#30353a'); }
        { const [x, z] = [520, 330], y = surf(x, z); block(x, y - 6, z, 0, 20, 7.4, 20, '#cfd3d0'); for (let n = 0; n < 5; n++) { const w = 10.5 - n * 1.1, b = y + 1.4 + n * 6.4; block(x, b, z, 0, w, 6.4, w, '#efeae0'); warm(x, b + 1.4, z, 0, w * 0.6, 2.2, w / 2 + 0.08); block(x, b + 4.9, z, 0, w + 6.6, 0.8, w + 6.6, '#2b3034'); block(x, b + 5.7, z, 0, w + 3.4, 0.7, w + 3.4, '#3a4046'); } block(x, y + 33, z, 0, 0.7, 11, 0.7, '#1d1d1f'); }
        LODGE.forEach(([x, z], i) => { const y = Math.max(surf(x, z), surf(x + 5, z), surf(x - 5, z), surf(x, z + 4)), a = (dice(i + 5) - 0.5) * 0.7; block(x, y - 9, z, a, 11, 9.4, 9, '#b9beba'); block(x, y + 0.4, z, a, 10, 4.6, 7.6, i % 3 ? '#f4f4f1' : '#30353a'); gable(x, y + 5, z, a, 12, 4.4, 10, i % 3 ? '#30353a' : '#f4f4f1'); warm(x, y + 1.5, z, a, 7, 2.6, 3.86); });
        yield;
        {   // 山頂湖的水面、窗戶的燈、溫泉的熱氣
            const e = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pane, 3)), new T.MeshBasicMaterial({ color: '#ffc673', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); e.frustumCulled = false; all.add(e); lamps.push(e);
            steam = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(STEAM * 3), 3)), new T.PointsMaterial({ color: '#ffffff', map: glow.map, size: 13, transparent: true, opacity: 0.22, depthWrite: false })); steam.frustumCulled = false; all.add(steam); }
        yield;
        /* 山腳下的城市（擁有者 2026-12-26：店在山腰正中間，後面是高山，往下是山，再下去是城市）。
           棋盤格的街道、越往中間越高的大樓、穿過市區的河；山路的起點直接接到一條大馬路。都是方塊，不是任何一座真的城市 */
        {
            const E = K0.ends || COURSE[0].ends, CX = E[0].x, Z0 = 966, B = 64, Y = TOWN + 0.5, NX = 17, NZ = 20, paper = f => { const v = document.createElement('canvas'); v.width = v.height = 256; f(v.getContext('2d')); const t = new T.CanvasTexture(v); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
            const day = paper(g => { g.fillStyle = '#d3d8d6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#b9cdb2'; g.fillRect(44, 44, 168, 168); g.fillStyle = '#767c85'; g.fillRect(0, 0, 28, 256); g.fillRect(228, 0, 28, 256); g.fillRect(0, 0, 256, 20); g.fillRect(0, 236, 256, 20); g.fillStyle = '#eef0f2'; for (let i = 32; i < 226; i += 24) { g.fillRect(0, i, 2, 12); g.fillRect(254, i, 2, 12); g.fillRect(i, 0, 12, 2); g.fillRect(i, 254, 12, 2); } });
            const dusk = paper(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#3a2814'; g.fillRect(0, 0, 28, 256); g.fillRect(228, 0, 28, 256); g.fillRect(0, 0, 256, 20); g.fillRect(0, 236, 256, 20); for (let i = 0; i < 4; i++) for (const [x, y] of [[26, 32 + i * 64], [230, 32 + i * 64], [32 + i * 64, 18], [32 + i * 64, 238]]) { const r = g.createRadialGradient(x, y, 0, x, y, 15); r.addColorStop(0, '#ffd08a'); r.addColorStop(0.3, '#b9782f'); r.addColorStop(1, 'rgba(60,36,12,0)'); g.fillStyle = r; g.fillRect(x - 15, y - 15, 30, 30); } });
            const ground = new T.MeshStandardMaterial({ map: day, emissiveMap: dusk, emissive: '#ffffff', emissiveIntensity: 0, roughness: 1 }), flat = new T.BufferGeometry(), gp = [], gu = [];
            for (let i = -NX; i < NX; i++) for (let j = 0; j < NZ; j++) if (urban(i, j)) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { gp.push(CX + (i + a) * B, Y, Z0 + (j + b) * B); gu.push(a, b); } flat.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); flat.setAttribute('uv', new T.Float32BufferAttribute(gu, 2)); flat.setAttribute('normal', new T.Float32BufferAttribute(gp.map((_, i) => +(i % 3 === 1)), 3));
            const sheet = new T.Mesh(flat, ground); sheet.frustumCulled = false; all.add(sheet);
            const homes = [], green = [];
            for (let i = -NX; i < NX; i++) for (let j = 0; j < NZ; j++) if (urban(i, j)) for (let e = 0; e < 4; e++) {
                const q = i * 37 + j * 131 + e * 7, x = CX + (i + 0.5) * B + (e % 2 ? 1 : -1) * 12.6, z = Z0 + (j + 0.5) * B + (e > 1 ? 1 : -1) * 12.6; if (Math.abs(x - river(z)) < 34 || Math.hypot(x - E[0].x, z - E[0].z) < 24) continue;
                if (dice(i * 7 + j * 19 + 5) < (urban(i - 1, j) && urban(i + 1, j) && urban(i, j - 1) && urban(i, j + 1) ? 0.12 : 0.4)) { for (let n = 0; n < 4; n++) green.push([x + 9 * (dice(q + n) - 0.5) * 2, z + 9 * (dice(q + n + 9) - 0.5) * 2, 1.1 + 0.6 * dice(q + n + 3)]); continue; }
                const mid = Math.exp(-(((x + 60) / 420) ** 2 + ((z - 1500) / 330) ** 2)), h = 6 + 9 * dice(q + 1) + mid * (16 + 96 * dice(q + 2) ** 2); homes.push([x, z, 15 + 8 * dice(q + 3), h, 15 + 8 * dice(q + 4), q]); }
            const night = { value: 0 }, house = new T.MeshStandardMaterial({ roughness: 0.9 }); house.onBeforeCompile = q => { q.uniforms.uNight = night; q.vertexShader = 'varying vec3 vSpot, vWay;\n' + q.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vSpot = (instanceMatrix * vec4(transformed, 1.0)).xyz; vWay = normal;');
                q.fragmentShader = 'varying vec3 vSpot, vWay; uniform float uNight;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float wall = step(abs(vWay.y), 0.5); vec2 cell = vec2((abs(vWay.x) > 0.5 ? vSpot.z : vSpot.x) / 4.2, vSpot.y / 3.7), part = fract(cell); float soft = 1.0 - smoothstep(0.25, 0.8, max(fwidth(cell.x), fwidth(cell.y))), pane = step(0.18, part.x) * step(part.x, 0.82) * step(0.3, part.y) * step(part.y, 0.82); diffuseColor.rgb *= 1.0 - 0.42 * wall * mix(0.33, pane, soft);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float lit = step(0.56, fract(sin(dot(floor(cell), vec2(12.98, 78.23)) + floor(vWay.x) * 3.1) * 43758.5)); totalEmissiveRadiance += uNight * wall * vec3(1.0, 0.77, 0.47) * mix(0.16, pane * lit * 0.95, soft);'); };
            const box = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), m = new T.InstancedMesh(box, house, homes.length), HUES = ['#f3f4f5', '#e3e6e9', '#d2d7db', '#f0ece4', '#b9c1c8', '#fafafa', '#8f98a1']; homes.forEach(([x, z, w, h, d, q], i) => { obj.position.set(x, Y, z); obj.rotation.set(0, 0, 0); obj.scale.set(w, h, d); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, c.set(HUES[Math.floor(dice(q + 6) * 6.99)])); }); m.frustumCulled = false; all.add(m);
            const tree = new T.InstancedMesh(ball, leaf, green.length); green.forEach(([x, z, k], i) => { obj.position.set(x, Y, z); obj.rotation.set(0, i, 0); obj.scale.setScalar(k); obj.updateMatrix(); tree.setMatrixAt(i, obj.matrix); tree.setColorAt(i, c.set(i % 2 ? '#58c468' : '#3eb064')); }); tree.frustumCulled = false; all.add(tree);
            // 河和河上的橋
            const wp = [], wc = [], deep = new T.Color('#3cc4e4'); for (let z = 962; z < Z0 + NZ * B; z += 16) { const a = z, b = z + 16, v = [[river(a) - 13, a], [river(a) + 13, a], [river(b) - 13, b], [river(b) + 13, b]]; for (const n of [0, 2, 1, 1, 2, 3]) { wp.push(v[n][0], Y + 0.35, v[n][1]); wc.push(deep.r, deep.g, deep.b); } }
            { const g = stream.geometry, add = { position: wp, color: wc, normal: wp.map((_, i) => +(i % 3 === 1)) }; for (const q in add) g.setAttribute(q, new T.Float32BufferAttribute([...g.attributes[q].array, ...add[q]], 3)); }
            for (let j = 1; j < NZ; j++) { const z = Z0 + j * B, x = river(z), n = Math.floor((x - CX) / B); if (![-1, 0, 1].every(o => urban(n + o, j) && urban(n + o, j - 1))) continue; block(x, Y + 0.4, z, 0, 40, 0.9, 11, '#767c85'); for (const s of [-1, 1]) block(x, Y + 1.3, z + s * 5.6, 0, 40, 0.9, 0.4, '#eef0f2'); }
            // 山路起點接到市區的大馬路
{ const x = LINK[0].x, z0 = LINK[0].z + 1.5, z1 = Z0 + 0.6, M = 30, h = z => { const t = Math.max(0, Math.min(7.999, (z - LINK[0].z) / (LINK[8].z - LINK[0].z) * 8)), i = Math.floor(t); return LINK[i].y + (LINK[i + 1].y - LINK[i].y) * (t - i) + 0.03; }, Z = t => z0 + (z1 - z0) * t, w = t => 3.5 + 0.93 * Math.max(0, 1 - t / 0.16) ** 2 + 3 * S(0.4, 1, t), at = (t, o, y = 0) => [x + o, h(Z(t)) + y, Z(t)];
              for (let i = 0; i < M; i++) { const a = i / M, b = (i + 1) / M, band = (e, u, v, y0, y1, col) => quad([at(a, e * (w(a) + u), y0), at(a, e * (w(a) + v), y1), at(b, e * (w(b) + u), y0), at(b, e * (w(b) + v), y1)], [0, 1, 0], col); quad([at(a, -w(a)), at(a, w(a)), at(b, -w(b)), at(b, w(b))], [0, 1, 0], '#6b7078'); for (const e of [-1, 1]) { band(e, 0, 1.4, 0, -0.45, '#a19c8b'); band(e, -0.4, -0.2, 0.05, 0.05, '#ffffff'); if (i > 3) for (const o of [0.13]) quad([at(a, e * o - 0.06, 0.05), at(a, e * o + 0.06, 0.05), at(b, e * o - 0.06, 0.05), at(b, e * o + 0.06, 0.05)], [0, 1, 0], '#f0b430'); } }
              quad([at(0.9, -w(0.9) + 0.5, 0.055), at(0.9, -0.3, 0.055), at(0.94, -w(0.94) + 0.5, 0.055), at(0.94, -0.3, 0.055)], [0, 1, 0], '#ffffff'); }
            town = { ground, house, night };
        }
        yield;
        {   // 右上角休息站、左上角大型停車場（擁有者 2026-12-31：照山路方案一右上角的造型）
            const y = FLAT + 0.5, WOOD1 = '#b98a5e', WOOD2 = '#8a623f';
            LINKS.forEach(C => { const n = C.length - 1, dir = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)], w = Math.hypot(b.x - a.x, b.z - a.z); return [(b.x - a.x) / w, (b.z - a.z) / w]; }), at = (i, o, h) => { const k = 1 + 1.1 * S(n - 7, n, i); return [C[i].x - dir[i][1] * o * k, C[i].y + h, C[i].z + dir[i][0] * o * k]; };
                // 每 3 公尺再切成三小段，彎的地方才不會看到折角；路口慢慢變寬，兩邊路緣剛好接到停車場的路緣
                const D = 3, curve = new T.CatmullRomCurve3(C, false, 'centripetal'), spot = f => { const i = Math.min(n - 1, Math.floor(f)), t = f - i, q = curve.getPoint(f / n), a = dir[i], b = dir[i + 1], u = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], w = Math.hypot(...u); return [q.x, C[i].y + (C[i + 1].y - C[i].y) * t, q.z, u[0] / w, u[1] / w]; }, half = f => 3.9 + 6.6 * S(n - 7, n - 0.4, f), mid = f => 0.8 + 0.8 * S(n - 5, n, f), put = (q, o, h) => [q[0] - q[4] * o, q[1] + h, q[2] + q[3] * o];
                for (let i = 0; i < n * D; i++) { const f = i / D, g = (i + 1) / D, A = spot(f), B = spot(g), ha = half(f), hb = half(g), band = (a, b, a2, b2, h0, h1, col) => quad([put(A, a, h0), put(A, b, h1), put(B, a2, h0), put(B, b2, h1)], [0, 1, 0], col); band(-ha, ha, -hb, hb, 0.08, 0.08, '#6b7078');
                    for (const e of [-1, 1]) { band(e * ha, e * ha, e * hb, e * hb, 0.08, 0.2, '#b9bec2'); band(e * ha, e * (ha + 0.7), e * hb, e * (hb + 0.7), 0.2, 0.2, '#e0e3e5'); band(e * (ha + 0.7), e * (ha + 1.9), e * (hb + 0.7), e * (hb + 1.9), 0.2, -1.7, '#a19c8b'); if (g <= n - 1) band(e * (ha - 0.4), e * (ha - 0.2), e * (hb - 0.4), e * (hb - 0.2), 0.12, 0.12, '#ffffff'); if (g <= n - 5) band(e * 0.13 - 0.06, e * 0.13 + 0.06, e * 0.13 - 0.06, e * 0.13 + 0.06, 0.12, 0.12, '#f0b430'); }
                    if (f >= n - 5 - 1e-6) { const a = mid(f), b = mid(g); band(-a + 0.25, a - 0.25, -b + 0.25, b - 0.25, 0.42, 0.42, '#63b061'); for (const e of [-1, 1]) { band(e * (a - 0.25), e * a, e * (b - 0.25), e * b, 0.42, 0.38, '#e6e7e6'); band(e * a, e * a, e * b, e * b, 0.08, 0.38, '#cdd1d3'); } } }
                { const q = spot(n - 5), a = mid(n - 5); for (let i = 0; i < 6; i++) { const u = i / 6 * PI - PI / 2, v = u + PI / 6, tip = (t, k, h) => { const m = put(q, Math.sin(t) * k, h); return [m[0] - q[3] * Math.cos(t) * k, m[1], m[2] - q[4] * Math.cos(t) * k]; }; quad([put(q, 0, 0.42), tip(u, a - 0.25, 0.42), put(q, 0, 0.42), tip(v, a - 0.25, 0.42)], [0, 1, 0], '#63b061'); quad([tip(u, a - 0.25, 0.42), tip(u, a, 0.38), tip(v, a - 0.25, 0.42), tip(v, a, 0.38)], [0, 1, 0], '#e6e7e6'); quad([tip(u, a, 0.38), tip(u, a, 0.08), tip(v, a, 0.38), tip(v, a, 0.08)], [-q[3], 0.3, -q[4]], '#cdd1d3'); } }
                // 進、出的地面箭頭：靠右走，右邊進停車場、左邊出來
                const arrow = (i, o, e) => { const [x, y, z] = at(i, o, 0.15), u = [dir[i][0] * e, dir[i][1] * e], p = (f, s) => [x + u[0] * f - u[1] * s, y, z + u[1] * f + u[0] * s]; quad([p(-1.9, -0.17), p(-1.9, 0.17), p(0.3, -0.17), p(0.3, 0.17)], [0, 1, 0], '#ffffff'); quad([p(0.3, -0.75), p(0.3, 0.75), p(1.9, -0.02), p(1.9, 0.02)], [0, 1, 0], '#ffffff'); };
                for (const i of [6, n - 14, n - 3]) { arrow(i, 2.1, 1); arrow(i, -2.1, -1); } });
            const deck = (x0, z0, r) => {   // 懸空觀景台：半圓木平台、外圈欄杆、下面斜撐
                const n = 14; for (let i = 0; i < n; i++) { const a = -PI / 2 + PI * i / n, b = a + PI / n, p = t => [x0 + r * Math.cos(t), y + 0.25, z0 + r * Math.sin(t)]; quad([[x0, y + 0.25, z0], p(b), [x0, y + 0.25, z0], p(a)], [0, 1, 0], i % 2 ? WOOD1 : '#c4966a'); const q = p(a), m = [(p(a)[0] + p(b)[0]) / 2, (p(a)[2] + p(b)[2]) / 2], L = 2 * r * Math.sin(PI / n / 2) + 0.2, t = (a + b) / 2 + PI / 2; block(m[0], y - 0.9, m[1], t, L, 1.15, 0.5, WOOD2); for (const h of [0.75, 1.3]) block(m[0], y + h, m[1], t, L, 0.14, 0.16, WOOD2); block(q[0], y, q[2], t, 0.3, 1.6, 0.3, WOOD2); if (i % 2 === 0) block(x0 + r * 0.72 * Math.cos(a), y - 34, z0 + r * 0.72 * Math.sin(a), 0, 0.9, 34, 0.9, WOOD2); }
                block(x0 + r * 0.45, y + 0.25, z0, 0, 6, 0.9, 1.2, '#f4f4f1'); for (const [u, v] of [[-3, -2.4], [3, -2.4], [-3, 2.4], [3, 2.4]]) block(x0 + r * 0.45 + u, y + 0.2, z0 + v, 0, 0.22, 3.1, 0.22, WOOD2); gable(x0 + r * 0.45, y + 3.3, z0, 0, 7.6, 1.5, 6.4, '#f4f4f1');
            };
            const cx0 = LOTS[0][0];
            // 每一片都朝外，受光才會正確
            const tile = (q, n, k) => { const [a, b, c1] = q, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c1[0] - a[0], c1[1] - a[1], c1[2] - a[2]], w = u[0] || u[1] || u[2] ? [u, v] : [[q[1][0] - a[0], q[1][1] - a[1], q[1][2] - a[2]], v]; let m = [w[0][1] * w[1][2] - w[0][2] * w[1][1], w[0][2] * w[1][0] - w[0][0] * w[1][2], w[0][0] * w[1][1] - w[0][1] * w[1][0]]; if (Math.hypot(...m) < 1e-6) { const x = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]], z = [a[0] - q[1][0], a[1] - q[1][1], a[2] - q[1][2]]; m = [z[2] * x[1] - z[1] * x[2], z[0] * x[2] - z[2] * x[0], z[1] * x[0] - z[0] * x[1]]; } quad(m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0 ? [q[2], q[3], q[0], q[1]] : q, n, k); };
            const flat = (g, u0, u1, f0, f1, h, k) => tile([[g.X(u0), y + h, g.Z(f0)], [g.X(u0), y + h, g.Z(f1)], [g.X(u1), y + h, g.Z(f0)], [g.X(u1), y + h, g.Z(f1)]], [0, 1, 0], k);
            const slab = (g, u0, u1, f0, f1, h, k, b = 0) => block(g.X((u0 + u1) / 2), y + b, g.Z((f0 + f1) / 2), 0, u1 - u0, h, f1 - f0, k);
            const GREEN = ['#63b061', '#57a45a', '#74bd68'], BLOOM = ['#ffffff', '#f5b8c9', '#f7e08a'];
            const bush = (x, h, z, r, k) => { for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 + x, b = a + PI * 0.4, p = (t, s, v) => [x + Math.cos(t) * r * s, h + r * v, z + Math.sin(t) * r * s], n = [Math.cos((a + b) / 2) * 0.6, 0.7, Math.sin((a + b) / 2) * 0.6]; tile([p(a, 0.85, 0), p(a, 0.95, 0.5), p(b, 0.85, 0), p(b, 0.95, 0.5)], n, k); tile([p(a, 0.95, 0.5), p(a, 0, 1), p(b, 0.95, 0.5), p(b, 0, 1)], [n[0] * 0.5, 1, n[2] * 0.5], k); } };
            const isle = (g, u0, u1, f0, f1, n = 0) => { slab(g, u0, u1, f0, f1, 0.3, '#e6e7e6'); slab(g, u0 + 0.3, u1 - 0.3, f0 + 0.3, f1 - 0.3, 0.12, '#63b061', 0.3); for (let i = 0; i < n; i++) { const s = i * 7.3 + u0 * 3.1 + f0, r = 0.45 + 0.45 * dice(s), u = u0 + 1 + (u1 - u0 - 2) * dice(s + 1), f = f0 + 1 + (f1 - f0 - 2) * dice(s + 2); bush(g.X(u), y + 0.38, g.Z(f), r, i % 4 === 3 ? BLOOM[Math.floor(3 * dice(s + 3))] : GREEN[i % 3]); } };
            const arrow = (g, u, f, a) => { const c1 = Math.cos(a), s1 = Math.sin(a), p = (q, r) => [g.X(u) + c1 * q - s1 * r, y + 0.09, g.Z(f) + s1 * q + c1 * r]; tile([p(-1.9, -0.17), p(-1.9, 0.17), p(0.3, -0.17), p(0.3, 0.17)], [0, 1, 0], '#ffffff'); tile([p(0.3, -0.75), p(0.3, 0.75), p(1.9, -0.02), p(1.9, 0.02)], [0, 1, 0], '#ffffff'); };
            const cross = (g, u, f0, f1) => { for (let f = f0 + 0.6; f < f1 - 0.3; f += 1.1) flat(g, u - 1.8, u + 1.8, f, f + 0.55, 0.09, '#ffffff'); };
            const roof = (g, u, f, h, L, rise, D) => { for (const e of [-1, 1]) { tile([[g.X(u - L / 2), y + h, g.Z(f + e * D / 2)], [g.X(u - L / 2), y + h + rise, g.Z(f)], [g.X(u + L / 2), y + h, g.Z(f + e * D / 2)], [g.X(u + L / 2), y + h + rise, g.Z(f)]], [0, 1, -e * 0.5], '#ffffff'); const x = g.X(u + e * (L / 2 - 0.4)); tile([[x, y + h, g.Z(f - D / 2)], [x, y + h + rise, g.Z(f)], [x, y + h, g.Z(f + D / 2)], [x, y + h + rise, g.Z(f)]], [e, 0, 0], WOOD1); } };
            const bench = (g, u, f, b = 0.35) => { slab(g, u - 1.1, u + 1.1, f - 0.3, f + 0.3, 0.12, WOOD1, b + 0.4); for (const e of [-0.8, 0.8]) slab(g, u + e - 0.08, u + e + 0.08, f - 0.25, f + 0.25, 0.4, '#565b63', b); };
            const shade = (g, u, f, k) => { const x = g.X(u), z = g.Z(f), h = y + 3; block(x, y, z, 0, 0.14, 3.88, 0.14, '#565b63'); block(x, y + 0.8, z, 0, 1.5, 0.1, 1.5, '#ffffff'); for (const [a, b] of [[-1.3, 0], [1.3, 0], [0, 1.3], [0, -1.3]]) block(x + a, y + 0.2, z + b, 0, 0.5, 0.45, 0.5, '#30353a'); for (let a = 0; a < 6; a++) { const p = a * PI / 3, q = p + PI / 3, r = 2.4; tile([[x, h + 0.9, z], [x + r * Math.cos(q), h, z + r * Math.sin(q)], [x, h + 0.9, z], [x + r * Math.cos(p), h, z + r * Math.sin(p)]], [Math.cos(p + 0.5) * 0.4, 0.9, Math.sin(p + 0.5) * 0.4], k); } };
            // 遊客中心：正面整片玻璃、白色屋簷、種草的屋頂；front／back 是沿著左右的弧線
            const hall = (g, u0, u1, front, back, H) => {
                const N = 12, P = (t, f, h) => [g.X(u0 + (u1 - u0) * t), y + h, g.Z(f)], up = [0, 1, 0], fwd = [0, 0.25, 1];
                for (let i = 0; i < N; i++) {
                    const a = i / N, b = (i + 1) / N, m = (a + b) / 2, F = [front(a), front(b)], B = [back(a), back(b)], face = (f0, f1, h0, h1, n, k) => tile([P(a, f0, h0), P(a, f0, h1), P(b, f1, h0), P(b, f1, h1)], n, k);
                    tile([P(a, F[0] - 1.2, 0.2), P(a, B[0], 0.2), P(b, F[1] - 1.2, 0.2), P(b, B[1], 0.2)], up, '#efeae0'); face(B[0], B[1], 0.2, H, fwd, '#ead6b4'); face(B[0] + 0.05, B[1] + 0.05, 0, H, [0, 0.2, -1], '#f4f4f1');
                    glassy.push([P(a, F[0], 0.2), P(a, F[0], H), P(b, F[1], 0.2), P(b, F[1], H)]); for (const h of [0.2, H * 0.72, H - 0.12]) face(F[0] - 0.05, F[1] - 0.05, h, h + 0.1, fwd, '#30353a');
                    const p = P(a, F[0] - 0.08, 0.2); block(p[0], p[1], p[2], 0, 0.14, H - 0.2, 0.14, '#30353a');
                    const o = [F[0] - 2.6, F[1] - 2.6], q = [B[0] + 0.7, B[1] + 0.7]; tile([P(a, o[0], H), P(a, q[0], H), P(b, o[1], H), P(b, q[1], H)], [0, 0.35, 0.6], '#f6eee0'); face(o[0], o[1], H, H + 0.9, fwd, '#ffffff'); face(q[0], q[1], H, H + 0.9, [0, 0.2, -1], '#ffffff');
                    tile([P(a, o[0], H + 0.9), P(a, q[0], H + 0.9), P(b, o[1], H + 0.9), P(b, q[1], H + 0.9)], up, '#ffffff'); tile([P(a, o[0] + 0.9, H + 1), P(a, q[0] - 0.8, H + 1), P(b, o[1] + 0.9, H + 1), P(b, q[1] - 0.8, H + 1)], up, i % 2 ? '#74bd68' : '#69b562');
                    for (let j = 0; j < 2; j++) { const s = i * 5 + j + u0; bush(g.X(u0 + (u1 - u0) * (a + dice(s) / N)), y + H + 0.95, g.Z(F[0] + (B[0] - F[0]) * (0.15 + 0.7 * dice(s + 1))), 0.4 + 0.35 * dice(s + 2), GREEN[(i + j) % 3]); }
                    if (B[0] - F[0] > 4 && B[1] - F[1] > 4) { const x = g.X(u0 + (u1 - u0) * m), z = g.Z(F[0] + 2); block(x, y + 0.9, z, 0, 1.3, 0.1, 0.9, WOOD1); block(x, y + 0.2, z, 0, 0.16, 0.7, 0.16, '#30353a'); for (const e of [-1, 1]) block(x + e, y + 0.2, z, 0, 0.45, 0.55, 0.45, WOOD2); block(x, y + 0.2, g.Z(B[0] - 1.2), 0, (u1 - u0) / N, 1.1, 0.8, i % 3 ? '#ffffff' : WOOD1); }
                }
                for (const [t, s] of [[0, -1], [1, 1]]) { tile([P(t, front(t), 0.2), P(t, front(t), H), P(t, back(t), 0.2), P(t, back(t), H)], [s, 0.1, 0], '#f4f4f1'); tile([P(t, front(t) - 2.6, H), P(t, front(t) - 2.6, H + 0.9), P(t, back(t) + 0.7, H), P(t, back(t) + 0.7, H + 0.9)], [s, 0.1, 0], '#ffffff'); }
            };
            // 小店：白牆、玻璃門面、條紋遮陽棚、門口小花箱
            const shop = (g, u, f, L, k) => { const H = 3.6, x = g.X(u); slab(g, u - L / 2, u + L / 2, f + 6.6, f + 7, H, '#ead6b4'); for (const e of [-1, 1]) slab(g, u + e * (L / 2 - 0.15) - 0.15, u + e * (L / 2 - 0.15) + 0.15, f, f + 7, H, '#f4f4f1'); slab(g, u - L / 2, u + L / 2, f - 0.4, f + 7.4, 0.5, '#ffffff', H); flat(g, u - L / 2 + 0.6, u + L / 2 - 0.6, f + 0.2, f + 6.8, H + 0.55, '#69b562'); slab(g, u - L / 2 + 0.8, u + L / 2 - 2.6, f + 0.6, f + 1.4, 1, '#ffffff', 0.15); slab(g, u - L / 2 + 0.8, u + L / 2 - 2.6, f + 0.5, f + 1.5, 0.1, WOOD1, 1.15); for (let i = 0; i < 4; i++) slab(g, u - L / 2 + 1.1 + i * 1.1, u - L / 2 + 1.8 + i * 1.1, f + 0.7, f + 1.2, 0.35, ['#e0a35c', '#f5b8c9', '#fff3d6', '#8a623f'][(i + Math.round(u)) & 3], 1.25); for (const h of [1.6, 2.4]) slab(g, u - L / 2 + 0.8, u + L / 2 - 0.8, f + 6, f + 6.5, 0.1, WOOD2, h);
                glassy.push([[g.X(u - L / 2 + 0.3), y + 0.15, g.Z(f + 5.8)], [g.X(u - L / 2 + 0.3), y + H, g.Z(f + 5.8)], [g.X(u + L / 2 - 0.3), y + 0.15, g.Z(f + 5.8)], [g.X(u + L / 2 - 0.3), y + H, g.Z(f + 5.8)]]);
                glassy.push([[g.X(u + L / 2 - 2.4), y + 0.15, g.Z(f)], [g.X(u + L / 2 - 2.4), y + H, g.Z(f)], [g.X(u + L / 2 - 0.3), y + 0.15, g.Z(f)], [g.X(u + L / 2 - 0.3), y + H, g.Z(f)]]); const n = Math.floor(L / 0.8), d = L / n; for (let i = 0; i < n; i++) { const a = x - L / 2 + i * d; tile([[a, y + 3.5, g.Z(f - 0.4)], [a, y + 2.7, g.Z(f - 2.4)], [a + d, y + 3.5, g.Z(f - 0.4)], [a + d, y + 2.7, g.Z(f - 2.4)]], [0, 1, 0.25], i % 2 ? '#ffffff' : k); tile([[a, y + 2.7, g.Z(f - 2.4)], [a, y + 2.4, g.Z(f - 2.4)], [a + d, y + 2.7, g.Z(f - 2.4)], [a + d, y + 2.4, g.Z(f - 2.4)]], [0, 0.4, 1], i % 2 ? '#ffffff' : k); } };
            const kiosk = (g, u, f, k) => { slab(g, u - 2, u + 2, f - 1.6, f + 1.6, 0.2, '#efeae0'); for (const a of [-1.8, 1.8]) for (const b of [-1.4, 1.4]) slab(g, u + a - 0.1, u + a + 0.1, f + b - 0.1, f + b + 0.1, 2.98, WOOD2, 0.2); slab(g, u - 1.8, u + 1.8, f - 1.5, f - 0.7, 0.9, WOOD1, 0.2); for (let i = 0; i < 5; i++) slab(g, u - 1.6 + i * 0.66, u - 1.1 + i * 0.66, f - 1.4, f - 0.85, 0.28, ['#e2574c', '#f7c04a', '#74bd68', '#f08a3c'][(i + k) & 3], 1.1); roof(g, u, f, 2.9, 4.8, 1.2, 4); };
            // 生態池：石頭邊、荷葉、水草，木棧道彎彎地從上面走過去
            const marsh = (g, u, f, a, b) => { const N = 20, R = t => 1 + 0.13 * Math.sin(3 * t + u) + 0.08 * Math.sin(5 * t), P = (t, s, h) => [g.X(u + a * R(t) * s * Math.cos(t)), y + h, g.Z(f + b * R(t) * s * Math.sin(t))], c0 = [g.X(u), y + 0.42, g.Z(f)];
                for (let i = 0; i < N; i++) { const p = i * 2 * PI / N, q = p + 2 * PI / N; tile([c0, P(p, 0.7, 0.42), c0, P(q, 0.7, 0.42)], [0, 1, 0], '#2f9fc0'); tile([P(p, 0.7, 0.42), P(p, 1, 0.42), P(q, 0.7, 0.42), P(q, 1, 0.42)], [0, 1, 0], '#58bccd'); tile([P(p, 1, 0.42), P(p, 1.09, 0.6), P(q, 1, 0.42), P(q, 1.09, 0.6)], [0, 1, 0], '#d3cfc2'); tile([P(p, 1.09, 0.6), P(p, 1.14, 0.2), P(q, 1.09, 0.6), P(q, 1.14, 0.2)], [Math.cos(p), 0.6, -Math.sin(p)], '#bdb8aa');
                    const s = i * 3.7 + u, e = P(p, 1.1, 0.4); if (i % 3 === 0) bush(e[0], e[1], e[2], 0.6 + 0.5 * dice(s), '#c9c5b8'); else bush(e[0], e[1], e[2], 0.5 + 0.5 * dice(s), i % 5 === 1 ? '#f5b8c9' : GREEN[i % 3]); if (i % 2) for (let j = 0; j < 4; j++) { const v = P(p + 0.09 * j, 0.88, 0.42); block(v[0], v[1], v[2], j, 0.09, 1 + 0.7 * dice(s + j), 0.09, '#7fb649'); }
                    if (i % 2 === 0) { const v = P(p + 0.3, 0.25 + 0.4 * dice(s), 0.45), r = 0.45 + 0.3 * dice(s + 1); for (let j = 0; j < 5; j++) { const t = j * PI * 0.4, w = t + PI * 0.4; tile([v, [v[0] + r * Math.cos(t), v[1], v[2] + r * Math.sin(t)], v, [v[0] + r * Math.cos(w), v[1], v[2] + r * Math.sin(w)]], [0, 1, 0], '#4fa65a'); } } } };
            const walkway = l => { const C = new T.CatmullRomCurve3(l.map(([x, z]) => new T.Vector3(x, y + 0.95, z)), false, 'centripetal').getSpacedPoints(Math.round(l.length * 6)); C.forEach((p, i) => { p.y = y + 0.3 + 0.65 * S(0, 6, Math.min(i, C.length - 1 - i)); }); for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], d = Math.atan2(b.z - a.z, b.x - a.x), L = Math.hypot(b.x - a.x, b.z - a.z) + 0.12, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; block(x, a.y - 0.25, z, d, L, 0.25, 2.2, i % 2 ? WOOD1 : '#c4966a'); for (const e of [-1, 1]) { const u = x - Math.sin(d) * e * 1.05, v = z + Math.cos(d) * e * 1.05; block(u, a.y + 0.85, v, d, L, 0.1, 0.12, WOOD2); if (i % 2 === 0) block(u, a.y - 0.7, v, d, 0.12, 1.6, 0.12, WOOD2); } } };
            const glassy = [];
            PARKS.forEach(g => {
                const { cx, cz, l, w, n, in0, side, walk, bay } = g, half = l / 2, gate = 10.5;
                block(cx, y - 3, cz, 0, l, 3, w, '#c9cdd1'); flat(g, -half + 0.5, half - 0.5, 0.5, w - 0.5, 0.03, '#6b7078');
                // 前面和兩側的綠帶、人行道；路口的地方留開
                for (const e of [-1, 1]) { const a = Math.min(e * gate, e * (half - 0.4)), b = Math.max(e * gate, e * (half - 0.4)); isle(g, a, b, 0.4, 11.4, 26); for (let u = a + 6; u < b - 4; u += 14) bench(g, u, 9.8); }
                for (const [e, f0, f1] of n ? [[-1, 11.4, 64], [1, 11.4, 64]] : [[-1, 11.4, 50.7], [1, 11.4, 44], [1, 52, 64]]) isle(g, e > 0 ? half - 1.9 : -half + 0.4, e > 0 ? half - 0.4 : -half + 1.9, f0, f1);
                // 停車格、樹島、中間綠帶、人行步道
                for (const f of [20, 39]) { const last = f === 39 ? in0 - 16 : in0; flat(g, -in0 + 5, last, f - 0.1, f + 0.1, 0.07, '#ffffff'); flat(g, -in0 + 5, last, f + 11.9, f + 12.1, 0.07, '#ffffff'); for (const e of f === 39 ? [-1] : [-1, 1]) isle(g, e > 0 ? in0 - 5 : -in0, e > 0 ? in0 : -in0 + 5, f, f + 12, 8); slab(g, walk - 1.6, walk + 1.6, f, f + 12, 0.3, '#dcd8cc'); for (const e of [-1, 1]) { isle(g, walk + (e > 0 ? 1.7 : -4), walk + (e > 0 ? 4 : -1.7), f, f + 12, 4); bench(g, walk + e * 2.6, f + 2.4); } }
                g.isles.forEach(([u, f]) => isle(g, u - 1.6, u + 1.6, f, f + 12, 5)); for (const [u, f] of [...g.slots, ...g.through.map(u => [u, 39, 2])]) for (const e of [-1.6, 1.6]) flat(g, u + e - 0.07, u + e + 0.07, f, f + 12, 0.07, '#ffffff'); g.slots.forEach(([u, f], i) => { isle(g, u - 1.6, u + 1.6, f + 5.4, f + 6.6); if (i % 3 === 0) bush(g.X(u), y + 0.4, g.Z(f + 6), 0.5, i % 6 ? GREEN[1] : BLOOM[i % 3]); }); g.through.forEach(u => arrow(g, u, 41, -PI / 2));
                for (let i = 0; i <= 3; i++) flat(g, in0 - 15.5, in0, 39 + i * 4 - 0.08, 39 + i * 4 + 0.08, 0.07, '#ffffff'); flat(g, in0 - 15.6, in0 - 15.4, 39, 51, 0.07, '#ffffff'); isle(g, in0 - 17, in0 - 15.7, 39, 51);
                // 行車方向、斑馬線
                for (const u of [-side + 14, 20, side - 14]) arrow(g, u, 16, 0); for (const u of [-side + 14, -26, 22, side - 12]) arrow(g, u, 35.5, 0); for (const u of [side - 10, 4, -side + 10]) arrow(g, u, 55.5, PI); for (const f of [28, 46]) { arrow(g, side, f, -PI / 2); arrow(g, -side, f, PI / 2); } arrow(g, 4.6, 7, -PI / 2); arrow(g, -4.6, 7, PI / 2);
                cross(g, walk, 32, 39); cross(g, walk, 51, 60); isle(g, -1.6, 1.6, 0.4, 10.5, 3);
                // 後面的廣場；左邊停車場中間留給接公路的路
                for (const [a, b] of n ? [[-half + 0.4, -6], [6, half - 0.4]] : [[-half + 13, half - 0.4]]) { slab(g, a, b, 64, w - 0.4, 0.15, '#ddd9ce'); for (let u = a + 4; u < b; u += 4) flat(g, u - 0.05, u + 0.05, 64.3, w - 0.6, 0.17, '#cbc6b8'); }
                if (n) for (const e of [-1, 1]) isle(g, e > 0 ? 5 : -7.5, e > 0 ? 7.5 : -5, 60.5, w - 0.4, 10);
                for (const [a, b] of [[n ? -half + 2 : -half + 14, bay[0] - 9], [bay[1] + 9, half - 10]]) if (b - a > 6 && !(n && a < 0)) isle(g, a, b, 60.2, 63.8, 8); if (n) { isle(g, -half + 10, walk - 3, 60.2, 63.8, 10); isle(g, walk + 3, -8, 60.2, 63.8, 5); }
                // 公車停靠區：專用格、候車亭、長椅
                flat(g, bay[0], bay[1], 60.2, 60.4, 0.08, '#f7c04a'); flat(g, bay[0], bay[1], 63.6, 63.8, 0.08, '#f7c04a'); for (let u = bay[0] + 0.5; u < bay[1]; u += 2) flat(g, u, u + 1, 60.2, 60.45, 0.09, '#ffffff'); const m = (bay[0] + bay[1]) / 2; for (const u of [-7, -2.4, 2.4, 7]) for (const f of [65, 67.4]) slab(g, m + u - 0.1, m + u + 0.1, f - 0.1, f + 0.1, 2.9, WOOD1, 0.15); slab(g, m - 8, m + 8, 64.3, 68, 0.25, '#ffffff', 3.05); flat(g, m - 7.6, m + 7.6, 64.7, 67.6, 3.33, '#69b562'); glassy.push([[g.X(m - 7), y + 0.3, g.Z(67.4)], [g.X(m - 7), y + 2.9, g.Z(67.4)], [g.X(m + 7), y + 0.3, g.Z(67.4)], [g.X(m + 7), y + 2.9, g.Z(67.4)]]); for (const u of [-4.7, 0, 4.7]) bench(g, m + u, 66.6, 0.15);
            });
            {   // 右上角：長長的遊客中心、四間小店、露天座位、生態池、觀景台
                const g = PARKS[0]; hall(g, -34, 11, t => 80 - 4.5 * Math.sin(PI * t), t => 91, 5); for (const [u, k] of [[17.2, '#e2574c'], [26.2, '#35b58a'], [35.2, '#3ccfd3'], [44.2, '#e2574c']]) shop(g, u, 80, 8.6, k);
                for (let i = 0; i < 10; i++) shade(g, 15.5 + (i % 5) * 7.4, 69 + (i > 4 ? 5 : 0), ['#ffffff', '#ffffff', '#3ccfd3', '#ffffff', '#f5b8c9'][(i + (i > 4 ? 2 : 0)) % 5]); isle(g, 49.8, 65.4, 64.4, 94, 18); isle(g, -53, -36, 66, 94.5, 26); marsh(g, -44.5, 79, 6.6, 8.6); walkway([[g.X(-35), g.Z(72)], [g.X(-40), g.Z(76)], [g.X(-46), g.Z(76)], [g.X(-47), g.Z(82)], [g.X(-41), g.Z(84)], [g.X(-35), g.Z(86)]]);
                deck(cx0 + LOTS[0][2] / 2 - 0.5, g.Z(48), 30); cross(g, PARKS[0].side, 46.4, 49.6);
                // 山路終點接進停車場：喇叭口路面，兩邊有路緣石和路肩，跟停車場同高
                { const k = K0, X0 = g.X(-g.l / 2) + 0.6, m = k.C.reduce((q, p, i) => i > k.N - 30 && p.x < X0 - 15 ? i : q, k.N - 12), p = k.C[m], a = k.way[m], d = [Math.cos(a), Math.sin(a)], M = 14, edge = (s, f, len) => { const o = s * (WIDE + k.grow[m] + 0.55), A = [p.x - d[1] * o, p.z + d[0] * o], B = [X0, g.Z(f)], q = [A[0] + d[0] * len, B[1]]; return t => { const n = 1 - t; return [n * n * A[0] + 2 * n * t * q[0] + t * t * B[0], n * n * A[1] + 2 * n * t * q[1] + t * t * B[1]]; }; }, L = edge(-1, 72, 11), R = edge(1, 51, 9), h = t => p.y + 0.12 + (y + 0.05 - p.y - 0.12) * S(0, 0.85, t);
                    for (let i = 0; i < M; i++) { const a = i / M, b = (i + 1) / M, at = (E, t, o, v) => { const e = E(t), c1 = [(L(t)[0] + R(t)[0]) / 2, (L(t)[1] + R(t)[1]) / 2], w = Math.hypot(e[0] - c1[0], e[1] - c1[1]); return [e[0] + (e[0] - c1[0]) / w * o, h(t) + v, e[1] + (e[1] - c1[1]) / w * o]; }; tile([at(L, a, 0, 0), at(R, a, 0, 0), at(L, b, 0, 0), at(R, b, 0, 0)], [0, 1, 0], '#6b7078');
                        for (const E of [L, R]) { tile([at(E, a, -0.35, 0.12), at(E, a, 0.15, 0.12), at(E, b, -0.35, 0.12), at(E, b, 0.15, 0.12)], [0, 1, 0], '#e6e7e6'); tile([at(E, a, 0.15, 0.12), at(E, a, 1, -3), at(E, b, 0.15, 0.12), at(E, b, 1, -3)], [0, 1, 0], '#a19c8b'); } if (i < 11) for (const e of [-1, 1]) { const m = t => [(L(t)[0] + R(t)[0]) / 2, h(t) + 0.04, (L(t)[1] + R(t)[1]) / 2], u = m(a), v = m(b), w = Math.hypot(v[0] - u[0], v[2] - u[2]), d = [-(v[2] - u[2]) / w, (v[0] - u[0]) / w], q = (p, o) => [p[0] + d[0] * o, p[1], p[2] + d[1] * o]; tile([q(u, e * 0.13 - 0.06), q(u, e * 0.13 + 0.06), q(v, e * 0.13 - 0.06), q(v, e * 0.13 + 0.06)], [0, 1, 0], '#f0b430'); } } }
                isle(g, -65.6, -53.4, 72.2, 95.6, 16); }
            {   // 左上角：半月形遊客中心、市集木屋、生態池木棧道、涼亭
                const g = PARKS[1]; hall(g, -53, -13, t => 78 - 5 * Math.sin(PI * t), t => 80.5 + 7.5 * Math.sin(PI * t), 5); for (let i = 0; i < 5; i++) shade(g, -48 + i * 7, 67.8 + (i % 2) * 1.2, ['#ffffff', '#3ccfd3', '#ffffff', '#f5b8c9', '#ffffff'][i]); [12, 18, 24].forEach((u, i) => kiosk(g, u, 73.5, i)); isle(g, 9, 25, 78, 90.6, 18); isle(g, 27, 57.4, 69.4, 91, 34); marsh(g, 41, 80, 11.5, 7.6);
                walkway([[g.X(27), g.Z(71)], [g.X(32), g.Z(77)], [g.X(38), g.Z(82)], [g.X(43), g.Z(78)], [g.X(49), g.Z(80)], [g.X(54), g.Z(87)]]); for (const a of [-2, 2]) for (const b of [-2, 2]) slab(g, 54 + a - 0.12, 54 + a + 0.12, 86 + b - 0.12, 86 + b + 0.12, 3.3, WOOD1, 0.4); roof(g, 54, 86, 3.4, 6, 1.3, 5.6);
                // 接到後面公路的路：雙向、兩頭喇叭口、路緣石、中間分隔島
                const k = K0, j = k.C.reduce((m, p, i) => Math.hypot(p.x - g.cx, p.z + 160) < Math.hypot(k.C[m].x - g.cx, k.C[m].z + 160) ? i : m, 0), z0 = k.C[j].z, z1 = g.Z(59), M = 12, e0 = [-1, 1].map(s => { const i = [j - 4, j + 4].sort((a, b) => k.C[a].x - k.C[b].x)[s > 0 ? 1 : 0], p = k.C[i], a = k.way[i], t = Math.cos(a) > 0 ? 1 : -1, o = t * (WIDE + k.grow[i] - 0.12); return [p.x - Math.sin(a) * o, p.z + Math.cos(a) * o, p.y, Math.tan(a)]; });
                const side = s => { const A = e0[s > 0 ? 1 : 0], x = g.cx + s * 4.4, zb = z0 + 15; return [...Array.from({ length: M }, (_, i) => { const t = i / M, n = 1 - t; return [n * n * A[0] + 2 * n * t * x + t * t * x, n * n * A[1] + 2 * n * t * (A[1] + A[3] * (x - A[0])) + t * t * zb, A[2] * n + k.C[j].y * t]; }), ...Array.from({ length: 11 }, (_, i) => [x, zb + (z1 - zb) * i / 10, k.C[j].y])]; }, L = side(-1), R = side(1), up = q => [q[0], q[2] + 0.02 + (y + 0.06 - q[2] - 0.02) * S(6, 34, q[1] - z0), q[1]], mv = (q, o, h) => { const p = up(q); return [p[0] + o, p[1] + h, p[2]]; };
                { const e = Math.sign(z1 - z0) * 2.4, a = up(L[0]), b = up(R[0]); tile([[a[0], a[1] - 0.012, a[2] - e], [b[0], b[1] - 0.012, b[2] - e], a, b], [0, 1, 0], '#6b7078'); }
                for (let i = 0; i < L.length - 1; i++) { tile([up(L[i]), up(R[i]), up(L[i + 1]), up(R[i + 1])], [0, 1, 0], '#6b7078'); if (L[i][1] < g.Z(g.w)) for (const [E, s] of [[L, -1], [R, 1]]) { tile([mv(E[i], -s * 0.4, 0.12), mv(E[i], s * 0.12, 0.12), mv(E[i + 1], -s * 0.4, 0.12), mv(E[i + 1], s * 0.12, 0.12)], [0, 1, 0], '#e6e7e6'); const lo = n => { const t = Math.min(1, n / 5), w = up(E[n]), z = 1.6 * (1 - t); return [w[0] + s * (0.9 * t + 0.1), w[1] - 0.45 - 2.5 * t, w[2] + z]; }; tile([mv(E[i], s * 0.12, 0.12), lo(i), mv(E[i + 1], s * 0.12, 0.12), lo(i + 1)], [0, 1, 0], '#a19c8b'); } if (i > 9 && i < 20) { const a = up([g.cx, L[i][1], L[i][2]]), b = up([g.cx, L[i + 1][1], L[i + 1][2]]), t = i === 10 ? 0.45 : 0, q = a.map((v, n) => v + (b[n] - v) * t); for (const e of [-0.13, 0.13]) tile([[q[0] + e - 0.06, q[1] + 0.04, q[2]], [q[0] + e + 0.06, q[1] + 0.04, q[2]], [b[0] + e - 0.06, b[1] + 0.04, b[2]], [b[0] + e + 0.06, b[1] + 0.04, b[2]]], [0, 1, 0], '#f0b430'); if (i === 10) tile([[q[0] + 0.3, q[1] + 0.045, q[2]], [q[0] + 3.9, q[1] + 0.045, q[2]], [q[0] + 0.3, q[1] + 0.045, q[2] + 0.4], [q[0] + 3.9, q[1] + 0.045, q[2] + 0.4]], [0, 1, 0], '#ffffff'); } } arrow(g, 2.3, 68, -PI / 2); arrow(g, -2.3, 74, PI / 2); }
            // 玻璃：整批一個透明模型；晚上同一批玻璃透出暖光
            { const p = []; glassy.forEach(q => { for (const i of [0, 1, 2, 2, 1, 3]) p.push(...q[i]); }); const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const pane = new T.Mesh(e, new T.MeshBasicMaterial({ color: '#cfeaf0', transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide })), warm = new T.Mesh(e, new T.MeshBasicMaterial({ color: '#ffb861', transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); all.add(pane, warm); lamps.push(warm); }
        }
        {   // 山路旁走進店的小徑口：只有一塊矮矮的黑石板，知道的人才會注意到
            const [x, z] = TRAIL[TRAIL.length - 1], y = foot(x, z); block(x + 2.2, y - 1, z + 1.7, 0.9, 0.16, 2.5, 0.8, '#1d1d1f'); block(x + 2.2, y + 1.18, z + 1.7, 0.9, 0.2, 0.05, 0.5, '#3ccfd3'); }
        { const e = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 5, 6], 3)), new T.PointsMaterial({ map: glow.map, color: '#ffdca8', size: 120, transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending, fog: false })); e.frustumCulled = false; e.onBeforeRender = () => { e.material.opacity = eye.value.w > 0.5 ? 0 : 0.75; }; all.add(e); lamps.push(e); }   // 晚上看全景：店是整座山最亮的地方 }
        /* 各種山路的考驗（擁有者 2026-12-28：收集各條山路的特色與關卡，整合到這座山）：只用道路工程常見的做法，位置、造型自己設計，不用任何作品的地名、車、車隊。
           由上往下：落石棚 → 高速直線＋避車彎 → 越轉越急的大彎 → 落石網 → 山洞 → 林蔭濕路面 → 山壁夾道 → 五連髮夾彎（路線在 WAY）→ 山洞 → 起霧的連續 S 彎 → 跨溪長橋 → 大迴轉 → 終點直線。整段都併進原有的路面模型 */
        { const k = K0, idx = (x, z) => k.C.reduce((m, p, i) => Math.hypot(p.x - x, p.z - z) < Math.hypot(k.C[m].x - x, k.C[m].z - z) ? i : m, 0), pos = (i, o) => [k.C[i].x - Math.sin(k.way[i]) * o, k.C[i].z + Math.cos(k.way[i]) * o], up = i => plain(...pos(i, 34)) > plain(...pos(i, -34)) ? 1 : -1;
            // 護坡：貼著路邊一道牆，牆頂往外斜斜接回山坡，牆面有格子
            const bank = (a, b, s, h, face, line) => { const o = s * (WIDE + 1.7), q = s * (WIDE + 2.1), far = s * (WIDE + 11); for (let i = a; i < b; i++) { const t = Math.min(1, (i - a) / 3, (b - i) / 3), u = Math.min(1, (i + 1 - a) / 3, (b - i - 1) / 3), g = [0, 1].map(e => land(...pos(i + e, far)) - k.C[i + e].y + 0.1), at = (e, d, y) => { const [x, z] = pos(i + e, d); return [x, k.C[i + e].y + y, z]; }, H = [0.35 + (h - 0.35) * Math.max(0, t), 0.35 + (h - 0.35) * Math.max(0, u)], n = [Math.sin(k.way[i]) * s * 0.8, 0.6, -Math.cos(k.way[i]) * s * 0.8];
                quad([at(0, o, -0.8), at(0, q, H[0]), at(1, o, -0.8), at(1, q, H[1])], n, face); quad([at(0, q, H[0]), at(0, far, g[0]), at(1, q, H[1]), at(1, far, g[1])], [0, 1, 0], '#3f9a5c'); quad([at(0, q - s * 0.12, H[0]), at(0, q + s * 0.35, H[0] + 0.02), at(1, q - s * 0.12, H[1]), at(1, q + s * 0.35, H[1] + 0.02)], [0, 1, 0], '#e4e7e8');
                for (let r = 1; r * 1.15 < Math.min(...H); r++) { const w = y => o + (q - o) * (y + 0.8) / (h + 0.8) - s * 0.05, y = r * 1.15; quad([at(0, w(y), y - 0.06), at(0, w(y + 0.12), y + 0.06), at(1, w(y), y - 0.06), at(1, w(y + 0.12), y + 0.06)], n, line); } if (H[0] > 1.2) { const [x, z] = pos(i, (o + q) / 2 - s * 0.12); block(x, k.C[i].y - 0.6, z, k.way[i], 0.14, H[0] + 0.55, 0.3, line); } } };
            // 落石棚：靠山一道牆、靠谷一排柱子、上面一片斜頂，車子從底下穿過去，外面看得到
            { const m = idx(180, 336), s = up(m); shed = [m - 10, m + 10]; for (let i = m - 9; i < m + 9; i++) { strip(k, i, s * 4.5, -0.6, s * 4.5, 6.2, '#b9bfc3'); strip(k, i, s * 5, 6.7, -s * 4.9, 5.5, '#e6e9ea'); strip(k, i, s * 5, 6.2, -s * 4.9, 5, '#9aa1a7'); strip(k, i, -s * 4.9, 4.9, -s * 4.9, 5.75, '#f4f5f5'); strip(k, i, s * 5, 6.7, s * 13, land(...pos(i, s * 13)) - k.C[i].y + 0.1, '#3f9a5c'); if ((i - m + 9) % 2 === 0) { const [x, z] = pos(i, -s * 4.4); block(x, k.C[i].y - 1.2, z, k.way[i], 0.55, 6.3, 0.55, '#dfe3e5'); } } for (const [i, e] of [[m - 9, -1], [m + 9, 1]]) { const [x, z] = pos(i, s * 0.05), y = k.C[i].y; block(x, y + 4.9, z, k.way[i], 0.5, 1.75, 10, '#f4f5f5'); } }
            // 避車彎：直線旁邊多一塊鋪面，讓慢車靠邊
            { const m = idx(-25, 334), s = -up(m); for (let i = m - 7; i < m + 7; i++) { const w = j => 3 * Math.min(1, (7 - Math.abs(j - m)) / 3), a = w(i), b = w(i + 1), at = (e, d, y) => { const [x, z] = pos(i + e, d); return [x, k.C[i + e].y + y, z]; }; quad([at(0, s * WIDE, 0.03), at(0, s * (WIDE + a), 0.03), at(1, s * WIDE, 0.03), at(1, s * (WIDE + b), 0.03)], [0, 1, 0], '#747a83'); quad([at(0, s * (WIDE + a - 0.2), 0.05), at(0, s * (WIDE + a), 0.05), at(1, s * (WIDE + b - 0.2), 0.05), at(1, s * (WIDE + b), 0.05)], [0, 1, 0], '#ffffff'); quad([at(0, s * (WIDE + a), 0.03), at(0, s * (WIDE + a + 0.7), -0.6), at(1, s * (WIDE + b), 0.03), at(1, s * (WIDE + b + 0.7), -0.6)], [0, 1, 0], '#a19c8b'); } }
            { const m = idx(-240, 226); bank(m - 11, m + 11, up(m), 4.4, '#8f9a94', '#c9d0cd'); }   // 落石網護坡
            // 灰岩掛網沿用護坡斷面，在格梁間另拉交叉鋼索。
            {
                const m=idx(98,216), s=up(m), h=6.4;
                bank(m-9,m+9,s,h,'#929992','#606e68');
                const anchor=(i,t)=>{
                    const [x,z]=pos(i,s*(WIDE+1.7+0.4*(t+0.8)/(h+0.8)-0.09));
                    return [x,k.C[i].y+t,z];
                };
                for(let i=m-6;i<m+6;i++) for(let j=0;j<5;j++) {
                    const y=j*1.15;
                    for(const d of [0,1]) beam(anchor(i,y+d*1.15),anchor(i+1,y+(1-d)*1.15),0.035,'#55625e');
                }
            }
            // 避難車道：下坡旁邊一條往上坡的碎石路，煞車失靈的車衝上去就會停住
            { const m = idx(-268, 85), s = up(m), a0 = k.way[m] + PI, [px, pz] = pos(m, s * (WIDE + 3.6 + k.grow[m])), y = k.C[m].y, turn = [0.2, -0.2].reduce((q, r) => { const g = t => plain(px + Math.cos(a0 + t) * 50, pz + Math.sin(a0 + t) * 50); return g(r) > g(q) ? r : q; }), a = a0 + turn, u = [Math.cos(a), Math.sin(a)];
                for (let i = 0; i < 12; i++) { const t = 5 * i, h = 0.1 + 0.0032 * t * t; const at = (t, h, w, d) => [px + u[0] * t - u[1] * w, y + h - d, pz + u[1] * t + u[0] * w], h2 = 0.1 + 0.0032 * (t + 5) ** 2; quad([at(t, h, -2.7, 0), at(t, h, 2.7, 0), at(t + 5, h2, -2.7, 0), at(t + 5, h2, 2.7, 0)], [0, 1, 0], i % 2 ? '#d9d2c1' : '#cfc7b4'); for (const e of [-1, 1]) { const w0 = 0.8 * S(2, 14, t), w1 = 0.8 * S(2, 14, t + 5); quad([at(t, h + w0, e * 2.7, 0), at(t, h + w0, e * 3.2, 0), at(t + 5, h2 + w1, e * 2.7, 0), at(t + 5, h2 + w1, e * 3.2, 0)], [0, 1, 0], '#eef0ee'); quad([at(t, h, e * 2.7, 0), at(t, h + w0, e * 2.7, 0), at(t + 5, h2, e * 2.7, 0), at(t + 5, h2 + w1, e * 2.7, 0)], [u[1] * e, 0.2, -u[0] * e], '#d5d9d7'); quad([at(t, h + w0, e * 3.2, 0), at(t, h, e * 3.2 + e * 0.6 * (t < 10), t < 10 ? 1.6 : 9), at(t + 5, h2 + w1, e * 3.2, 0), at(t + 5, h2, e * 3.2 + e * 0.6 * (t < 5), t < 5 ? 1.6 : 9)], [-u[1] * e, 0.2, u[0] * e], '#c3c8c6'); } }
                // 入口：從路邊慢慢變寬，柏油接碎石，中間畫斜紋，沒有牆擋在路邊
                const N = RAMP.n, edgeAt = (j, f, h) => { const [x, z] = pos(j, s * (WIDE + k.grow[j] + f)); return [x, k.C[j].y + h, z]; }, far = [-2.7, 2.7].map(w => [px - u[1] * w, pz + u[0] * w]).sort((a, b) => Math.hypot(b[0] - k.C[m].x, b[1] - k.C[m].z) - Math.hypot(a[0] - k.C[m].x, a[1] - k.C[m].z))[0], wide = Math.hypot(far[0] - pos(m, s * (WIDE + k.grow[m]))[0], far[1] - pos(m, s * (WIDE + k.grow[m]))[1]), out = j => wide * S(m + N, m, j);
                { const [v, w] = [-2.7, 2.7].map(w => [px - u[1] * w, y + 0.09, pz + u[0] * w]).sort((a, b) => Math.hypot(b[0] - far[0], b[2] - far[1]) - Math.hypot(a[0] - far[0], a[2] - far[1])); quad([edgeAt(m, -0.05, 0.03), edgeAt(m, wide, 0.09), v, w], [0, 1, 0], '#747a83'); }
                for (let j = m; j < m + N; j++) { quad([edgeAt(j, -0.05, 0.03), edgeAt(j, out(j), 0.09), edgeAt(j + 1, -0.05, 0.03), edgeAt(j + 1, out(j + 1), 0.09)], [0, 1, 0], '#747a83'); quad([edgeAt(j, out(j), 0.09), edgeAt(j, out(j) + 1.2, -0.7), edgeAt(j + 1, out(j + 1), 0.09), edgeAt(j + 1, out(j + 1) + 1.2, -0.7)], [0, 1, 0], '#a19c8b'); if (j < m + N - 2) quad([edgeAt(j, 0.5, 0.11), edgeAt(j, out(j) * 0.9, 0.12), edgeAt(j + 0, 0.5, 0.11).map((v, n) => v + (edgeAt(j + 1, 0.5, 0.11)[n] - v) * 0.16), edgeAt(j, out(j) * 0.9, 0.12).map((v, n) => v + (edgeAt(j + 1, out(j) * 0.9, 0.12)[n] - v) * 0.16)], [0, 1, 0], '#f0b430'); }
            }
            // 牌面朝行車方向，避開洞口、橋與加寬路面。里程以白色刻度表示。
            // Tight bends: cement inside drains and outer reflectors stay in the shared road mesh.
            for (const [x, z] of [[-198, 109], [-333, 197], [396, 215], [-366, 370]]) { const m = idx(x, z), a = k.way[m - 4], b = k.way[m + 4], turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)), s = Math.sign(turn); for (let i = m - 4; i < m + 4; i++) { const o = s * (WIDE + 0.34); strip(k, i, o, 0.02, o, 0.13, '#aeb4b8'); strip(k, i, o + s * 0.18, 0.04, o + s * 0.18, 0.1, '#dfe3e5'); } }
            // Drainage outlets and restrained moss tint on the existing creek-side retaining wall.
            { const m = idx(182, 200), s = up(m); for (let j = 0; j < 9; j++) { const i = m - 9 + j * 2, [x, z] = pos(i, s * (WIDE + 2.05)); block(x, k.C[i].y + 0.7, z, k.way[i], 0.26, 0.14, 0.07, '#323a38'); if (j % 2 === 0) strip(k, i, s * (WIDE + 2.15), 0.12, s * (WIDE + 2.22), 0.14, '#526b55'); } }
            [[180,-125],[0,-150],[-350,76],[-215,155],[-320,180],[-280,230],[-90,201],[-60,333],[215,188],[340,142],[310,287],[-365,345]].forEach(([u,v],j)=>{
                const i=idx(u,v), p=k.C[i], a=k.way[i], s=-up(i);
                if(k.kind.slice(i-3,i+4).some(Boolean) || Math.hypot(p.x,p.z)<210) return;
                const [x,z]=pos(i,s*(WIDE+k.grow[i]+2.2)), y=p.y, warn=j%2===0;
                block(x,y-1.6,z,a,0.11,warn?3.6:2.85,0.11,steel);
                const at=(w,h,d)=>[x-Math.sin(a)*w+Math.cos(a)*d,y+h,z+Math.cos(a)*w+Math.sin(a)*d];
                const n=[Math.cos(a),0,Math.sin(a)];
                const rect=(l,r,b,t,d,color)=>quad([at(l,b,d),at(l,t,d),at(r,b,d),at(r,t,d)],n,color);
                if(warn) {
                    const triangle=(r,h,d,color)=>quad([at(-r,h,d),at(0,h+1.73*r,d),at(r,h,d),at(0,h+1.73*r,d)],n,color);
                    triangle(0.69,1.85,0.09,'#a84232');
                    triangle(0.53,1.94,0.11,'#ffcf45');
                    rect(-0.055,0.055,2.24,2.61,0.13,'#262a26');
                    rect(-0.055,0.055,2.06,2.17,0.13,'#262a26');
                } else {
                    rect(-0.43,0.43,1.16,1.88,0.09,'#f1f4e9');
                    rect(-0.39,0.39,1.2,1.84,0.11,'#217454');
                    for(const w of [-0.2,0,0.2]) rect(w-0.04,w+0.04,1.34,w?1.52:1.7,0.13,'#f7faf3');
                }
            });
            { const m = idx(182,200); const s = up(m); bank(m - 13, m + 13, s, 3.6, '#a4abb0', '#d9dde0'); for (let i = m - 12; i < m + 12; i++) { strip(k, i, -s * 4.3, -0.9, -s * 4.3, 1.5, '#a4abb0'); strip(k, i, -s * 4.8, -1.6, -s * 4.8, 1.5, '#b4babe'); strip(k, i, -s * 4.2, 1.5, -s * 4.9, 1.5, '#e4e7e8'); } for (const i of [m - 12, m + 12]) { const [x, z] = pos(i, -s * 4.55); block(x, k.C[i].y - 1.6, z, k.way[i], 0.5, 3.35, 0.8, '#e4e7e8'); } }   // 山壁夾道：靠山高牆、靠谷矮石牆，看起來最窄
            // 林蔭路：補過的路面、濕掉的深色塊、幾片落葉；都平貼路面
            { const m = idx(-165,361), flat = (i, o, l, w, tint, y) => { const [x, z] = pos(i, o), a = k.way[i], u = [Math.cos(a) * l / 2, Math.sin(a) * l / 2], v = [-Math.sin(a) * w / 2, Math.cos(a) * w / 2], g = (k.C[i + 1].y - k.C[i - 1].y) / (2 * STEP) * l / 2, e = k.C[i].y + y; quad([[x - u[0] - v[0], e - g, z - u[1] - v[1]], [x - u[0] + v[0], e - g, z - u[1] + v[1]], [x + u[0] - v[0], e + g, z + u[1] - v[1]], [x + u[0] + v[0], e + g, z + u[1] + v[1]]], [0, 1, 0], tint); };
                for (let j = 0; j < 9; j++) flat(m - 16 + j * 4, (j % 2 ? 1 : -1) * 1.25, 3 + 2.4 * dice(j + 3), 1.5 + 0.5 * dice(j + 9), j % 3 ? '#565c66' : '#7b8089', 0.035); for (let j = 0; j < 46; j++) flat(m - 18 + Math.floor(dice(j + 40) * 37), (dice(j + 77) < 0.5 ? -1 : 1) * (1.5 + 1.15 * dice(j + 5)), 0.34, 0.24, ['#b98a4a', '#8f7a3e', '#6f8a48'][j % 3], 0.09); }
            // 反光鏡：每個急彎外側一面，看得到彎後面有沒有車
            { let last = -99; for (let i = 24; i < k.N - 24; i++) { const turn = Math.atan2(Math.sin(k.way[i + 6] - k.way[i - 6]), Math.cos(k.way[i + 6] - k.way[i - 6])); if (Math.abs(turn) < 1.25 || k.kind[i] || i - last < 16) continue; last = i + 4; const j = i + 3, [x, z] = pos(j, -Math.sign(turn) * (WIDE + 1.9 + k.grow[j])), y = k.C[j].y; block(x, y - 1, z, k.way[j], 0.12, 4.1, 0.12, '#e8862e'); block(x, y + 2.7, z, k.way[j], 1.25, 1.25, 0.12, '#e8862e'); block(x, y + 2.8, z, k.way[j], 1.02, 1.05, 0.2, '#dfeef5'); } }
            // 連續 S 彎的低處：一層很淡的薄霧，不動、不蓋住路
            { const a = idx(-240, 343), b = idx(-90, 341), at = []; for (let i = Math.min(a, b); i < Math.max(a, b); i += 5) { const [x, z] = pos(i, (i % 2 ? 1 : -1) * (9 + 5 * dice(i))); at.push(x, k.C[i].y + 1.5, z); } haze = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.PointsMaterial({ map: glow.map, color: '#ffffff', size: 46, transparent: true, opacity: 0.16, depthWrite: false, fog: false })); haze.frustumCulled = false; all.add(haze); } }
        {   // 路邊的反光貓眼：晚上沿著路兩側一點一點
            const at = []; K0.C.forEach((p, i) => { if (i % 3 || K0.kind[i] === 1) return; for (const s of [-1, 1]) at.push(p.x - Math.sin(K0.way[i]) * s * (WIDE - 0.05 + K0.grow[i]), p.y + 0.2, p.z + Math.cos(K0.way[i]) * s * (WIDE - 0.05 + K0.grow[i])); }); const e = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.PointsMaterial({ map: glow.map, color: '#ffffff', size: 1.5, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); e.frustumCulled = false; all.add(e); lamps.push(e); }
        yield;
        for (let i = 0; i < rp.length; i += 9) { const ax = rp[i + 3] - rp[i], ay = rp[i + 4] - rp[i + 1], az = rp[i + 5] - rp[i + 2], bx = rp[i + 6] - rp[i], by = rp[i + 7] - rp[i + 1], bz = rp[i + 8] - rp[i + 2], d = (ay * bz - az * by) * rn[i] + (az * bx - ax * bz) * rn[i + 1] + (ax * by - ay * bx) * rn[i + 2]; if (d < -1e-6) for (let j = 0; j < 3; j++) for (const l of [rp, rn, rc]) { const t = l[i + 3 + j]; l[i + 3 + j] = l[i + 6 + j]; l[i + 6 + j] = t; } }
        const r = new T.BufferGeometry(); [['position', rp], ['normal', rn], ['color', rc]].forEach(([n, v]) => r.setAttribute(n, new T.Float32BufferAttribute(v, 3))); tar.side = T.DoubleSide; const roads = new T.Mesh(r, tar); roads.frustumCulled = false; all.add(roads);
        yield;
        // 路燈：從山下到山頂每 24 公尺一盞，兩頭的小廣場和進貨車道也有；只在晚上畫
        const posts = COURSE.flatMap(k => { const l = []; for (let i = 0; i < k.N; i += 8) { const p = k.C[i]; const o = (k.kind[i] === 2 ? 3.05 : 4) + k.grow[i]; if (k.kind[i] !== 1 && (i < shed[0] || i > shed[1]) && i && !open(i, 1) && !open(i - 1, 1) && !lead(i, 1) && i < k.N - 10) l.push([p.x - Math.sin(k.way[i]) * o, p.y, p.z + Math.cos(k.way[i]) * o]); } { const p = k.ends[0]; for (const a of [1.05, 2.4, 3.75]) l.push([p.x + Math.sin(a) * 9, p.y, p.z + Math.cos(a) * 9]); } return l; }); LINKS.forEach(C => { for (let i = 5; i < C.length - 3; i += 8) { const a = C[i], b = C[i + 1], w = Math.hypot(b.x - a.x, b.z - a.z); const o = 4.25 + 6.6 * S(C.length - 8, C.length - 1.4, i); posts.push([a.x - (b.z - a.z) / w * o, a.y, a.z + (b.x - a.x) / w * o]); } }); LOTS.forEach(([a, b, l, w]) => { }); PARKS.forEach(g => { for (const u of [-0.36, -0.16, 0.16, 0.36]) for (const f of [10.4, 64.8]) posts.push([g.X(u * g.l), FLAT + 0.6, g.Z(f)]); g.isles.forEach(([u, f]) => posts.push([g.X(u), FLAT + 0.6, g.Z(f + 6)])); }); SPUR.forEach(s => { for (let i = 16; i < s.N - 8; i += 18) { const p = s.C[i], o = s.out * 2.7; posts.push([p.x - Math.sin(s.way[i]) * o, p.y - 0.1, p.z + Math.cos(s.way[i]) * o]); } });
        [[new T.CylinderGeometry(0.1, 0.13, 6, 5), pole], [new T.BoxGeometry(0.9, 0.3, 0.9), bulb]].forEach(([geo, m], t) => { const e = new T.InstancedMesh(geo, m, posts.length); posts.forEach(([x, y, z], i) => { obj.position.set(x, y + [2.8, 5.8][t], z); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1); obj.updateMatrix(); e.setMatrixAt(i, obj.matrix); }); e.frustumCulled = false; all.add(e); lamps.push(e); });
        // 每盞燈外面一圈暖光，遠遠看得出整條山路的樣子（擁有者 2026-12-26：晚上整座山要有路燈，現在有點暗）
        const halo = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(posts.flatMap(([x, y, z]) => [x, y + 5.6, z]), 3)), new T.PointsMaterial({ map: glow.map, color: '#ffb85c', size: 24, transparent: true, opacity: 1, depthWrite: false, blending: T.AdditiveBlending, fog: false })); halo.frustumCulled = false; all.add(halo); lamps.push(halo);
        yield;
        // 園燈：石板小徑旁的矮燈
        { const at = [...stones.filter((p, i) => i % 9 === 4 && p.x < -28)].map(p => [p.x + 1.25, p.y, p.z]); [[new T.CylinderGeometry(0.06, 0.06, 0.9, 5), pole, 0.4], [new T.BoxGeometry(0.34, 0.16, 0.34), bulb, 0.92]].forEach(([geo, m, up]) => { const e = new T.InstancedMesh(geo, m, at.length); at.forEach(([x, y, z], i) => { obj.position.set(x, y + up, z); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1); obj.updateMatrix(); e.setMatrixAt(i, obj.matrix); }); e.frustumCulled = false; all.add(e); lamps.push(e); });
            const soft = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at.flatMap(([x, y, z]) => [x, y + 1, z]), 3)), new T.PointsMaterial({ map: glow.map, color: '#ffb85c', size: 11, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending, fog: false })); soft.frustumCulled = false; all.add(soft); lamps.push(soft); }
        yield;
        // 路燈照在路上的光：跟著路面一格一格由亮到暗，不會切到路面（兩側再往外淡掉）
        const lp = [], lc = [], bright = i => { const a = i % 8, d = Math.min(a, 8 - a) / 4; return 0.13 + 0.34 * (1 - d * d * (3 - 2 * d)); }, last = (k, j) => S(0, 6, k.N - 1 - j) * (k === K0 ? S(0, 6, j) : 1);
        [...COURSE, ...LINKS.map(C => ({ C, N: C.length, kind: C.map(() => 0), way: C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); }) }))].forEach(k => { const fade = k.kind.map((_, i) => { let d = 7; for (let j = -7; j <= 7; j++) if (k.kind[i + j]) d = Math.min(d, Math.abs(j)); return d / 7; }); for (let i = 0; i < k.N - 1; i++) for (const [a, b, u, v] of [[-WIDE - 6, -WIDE, 0, 1], [-WIDE, WIDE, 1, 1], [WIDE, WIDE + 6, 1, 0]]) { if (k.kind[i] === 1 || (k.kind[i] === 2 && (!u || !v))) continue; const q = [0, 1].flatMap(e => { const j = Math.min(i + e, k.N - 1), p = k.C[j], s = -Math.sin(k.way[j]), t = Math.cos(k.way[j]), w = bright(i + e) * (u && v ? 1 : fade[j]) * last(k, j); return [[p.x + s * a, p.y + 0.14, p.z + t * a, w * u], [p.x + s * b, p.y + 0.14, p.z + t * b, w * v]]; }); for (const n of [0, 1, 2, 2, 1, 3]) { lp.push(q[n][0], q[n][1], q[n][2]); lc.push(q[n][3], q[n][3] * 0.72, q[n][3] * 0.42); } } });
        { const p = K0.ends[0], ring = [[0, 0.24], [8, 0.2], [13, 0.07], [20, 0]], put = (a, [q, w]) => { lp.push(p.x + Math.cos(a) * q, p.y + 0.12, p.z + Math.sin(a) * q); lc.push(w, w * 0.72, w * 0.42); }; for (let i = 0; i < 32; i++) for (const n of [0, 1, 2]) { const a = i / 16 * PI, b = a + PI / 16; for (const [t, m] of [[a, n], [a, n + 1], [b, n], [b, n], [a, n + 1], [b, n + 1]]) put(t, ring[m]); } }   // 山下圓環：一圈柔柔的光，跟路上的光接起來
        const l = new T.BufferGeometry(); l.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); l.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); const shine = new T.Mesh(l, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); shine.frustumCulled = false; all.add(shine); lamps.push(shine);
        // 日系動畫新海誠風「雄偉立體入道雲」：單一 InstancedMesh（1 Draw Call），底部清透藍紫陰影、頂部高聳暖金白亮邊，黃昏自動染玫瑰金，晚上自動隱藏
        { const puff = new T.IcosahedronGeometry(1, 1), tinted = (g, s, x, y, z) => { g = (g.index ? g.toNonIndexed() : g).scale(s * 1.55, s * 0.85, s * 1.15).translate(x, y, z); const P = g.attributes.position, k = []; for (let i = 0; i < P.count; i++) { const f = S(-0.35, 1.85, P.getY(i)); k.push(0.66 + 0.34 * f, 0.76 + 0.24 * f, 0.92 + 0.07 * f); } g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); return g; };
          const geo = merge([tinted(puff.clone(), 1.15, 0, 0.25, 0), tinted(puff.clone(), 0.92, -1.65, 0.05, 0.12), tinted(puff.clone(), 0.88, 1.6, 0.08, -0.1), tinted(puff.clone(), 0.82, -0.45, 0.95, 0.08), tinted(puff.clone(), 0.72, 0.65, 1.12, -0.05), tinted(puff.clone(), 0.56, 0.05, 1.72, 0)]);
          const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.90, depthWrite: false, fog: false }); mat.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= smoothstep(850.0, 1450.0, length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz));'); }; // 拉遠看整座山時，鏡頭前面的雲縮掉，不擋住畫面
          const N_CLOUDS = small ? 12 : 22, m = new T.InstancedMesh(geo, mat, N_CLOUDS); m.frustumCulled = false;
          m.userData.at = Array.from({ length: N_CLOUDS }, (_, i) => { const a = (i / N_CLOUDS) * 2 * PI + 0.16 * dice(i + 11), R = 1120 + 580 * dice(i + 23), y = 185 + 175 * dice(i + 37), s = 54 + 56 * dice(i + 49); return [a, R, y, s, 0.0009 + 0.0006 * dice(i + 61)]; });
          all.add(m); clouds = m; }
        // 山風飄浮光點（白天柔白微塵）／夜晚湖畔與公園草叢螢火蟲（共用單一 Points，0 新增物件）
        { const NB = small ? 56 : 108, bp = new Float32Array(NB * 3), seed = [];
          for (let i = 0; i < NB; i++) { const a = dice(i * 5 + 1) * 2 * PI, r = 8 + 165 * Math.sqrt(dice(i * 5 + 2)), y = 1.6 + 24 * dice(i * 5 + 3), fr = 12 + 48 * Math.sqrt(dice(i * 5 + 6)); seed.push([Math.cos(a) * r, y, Math.sin(a) * r + 10, 0.7 + 0.9 * dice(i * 5 + 4), dice(i * 5 + 5) * 6.28, Math.cos(a) * fr, 0.9 + 4.4 * dice(i * 5 + 7), Math.sin(a) * fr + 22]); }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(bp, 3));
          breeze = new T.Points(g, new T.PointsMaterial({ map: glow.map, color: '#fffbe6', size: 1.45, transparent: true, opacity: 0.62, depthWrite: false, blending: T.AdditiveBlending }));
          breeze.userData.seed = seed; breeze.frustumCulled = false; all.add(breeze); }
        // 瀑布底部細微水霧（單一 Points，36 顆柔霧點，1 Draw Call）
        { const NM = small ? 20 : 36, mp = new Float32Array(NM * 3), mseed = [], fEnd = [0, -63], rEnd = RILL[1][RILL[1].length - 1], fBase = .08, rBase = land(rEnd.x, rEnd.z);
          for (let i = 0; i < NM; i++) { const isLong = i % 2 === 0, cx = isLong ? fEnd[0] : rEnd.x, cz = isLong ? fEnd[1] : rEnd.z, cy = isLong ? fBase : rBase; mseed.push([cx + (dice(i * 3 + 1) - 0.5) * 8, cy, cz + (dice(i * 3 + 2) - 0.5) * 8, dice(i * 3 + 3), 8]); }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(mp, 3));
          mist = new T.Points(g, new T.PointsMaterial({ map: glow.map, color: '#eefcff', size: 14, transparent: true, opacity: 0.24, depthWrite: false }));
          mist.userData.seed = mseed; mist.frustumCulled = false; all.add(mist); }
        // 夜晚新海誠風「繁星＋斜跨銀河星海」：單一 Points（1 Draw Call，420 顆星點），只在晚上顯示，不吃效能
        { const N_STAR = small ? 160 : 240, N_BAND = small ? 90 : 180, sp = [], sc = [];
          for (let i = 0; i < N_STAR; i++) { const th = dice(i + 701) * 2 * PI, phi = 0.12 + 0.62 * dice(i + 809), R = 1880; sp.push(Math.cos(th) * Math.cos(phi) * R, Math.sin(phi) * R + 50, Math.sin(th) * Math.cos(phi) * R); const b = 0.55 + 0.45 * dice(i + 907), warm = i % 5 === 0 ? 1 : 0, cool = i % 3 === 0 ? 1 : 0; sc.push(b * (1 - 0.15 * cool), b * (1 - 0.05 * warm), b * (1 - 0.2 * warm)); }
          // 斜跨主峰上空的微光銀河帶
          for (let i = 0; i < N_BAND; i++) { const u = (dice(i + 1103) - 0.5) * 2.2, spread = (dice(i + 1201) - 0.5) * 0.24, th = -PI / 2 + u * 0.95 + spread, phi = Math.max(0.14, Math.min(0.85, 0.42 + u * 0.28 + (dice(i + 1307) - 0.5) * 0.14)), R = 1860; sp.push(Math.cos(th) * Math.cos(phi) * R, Math.sin(phi) * R + 40, Math.sin(th) * Math.cos(phi) * R); const b = 0.45 + 0.55 * dice(i + 1409); sc.push(b * 0.85, b * 0.93, b); }
          const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
          stars = new T.Points(sg, new T.PointsMaterial({ map: glow.map, size: 17, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, blending: T.AdditiveBlending, fog: false })); stars.frustumCulled = false; stars.visible = false; all.add(stars); }
        visitors(); ready = true; puffs = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(2 * PUFF * 3), 3)), smoke); puffs.frustumCulled = false; all.add(puffs);
    }

    // 整個網站只有這一座山：外觀、一樓、二樓、全景看到的都是同一個地方（擁有者 2026-12-26）。開店載入時一小段一小段做，畫面不會卡住
    let job = null; async function prep() { job ??= build(); for (;;) { const t = performance.now(); while (performance.now() - t < 14) if (job.next().done) return; await new Promise(r => setTimeout(r, 0)); } }

    /* 晚上的比賽（擁有者 2026-12-26：想像山道賽車的場景，店在半山腰，平常會有賽車比賽）：封路，整座山只有兩台。
       山頂起跑線並排 → 紅燈轉綠燈 → 一路下山、互相超車 → 山下終點；休息幾秒再比下一場。彎越急車尾甩得越開，輪胎冒白煙。
       只取「山道比賽」的氣氛，山名、車款、車隊、角色、音樂都不用別人的 */
    const TEAM = [0], DOWN = (x, z) => { const k = COURSE[0]; let b = k.n - 1; for (let i = Math.round(k.n * 0.5); i < k.n; i++) if (Math.hypot(k.P[i].x - x, k.P[i].z - z) < Math.hypot(k.P[b].x - x, k.P[b].z - z)) b = i; return b; }, K0 = COURSE[0], LINE = DOWN(K0.C[K0.N - 9].x, K0.C[K0.N - 9].z), GOAL = DOWN(K0.C[12].x, K0.C[12].z), T0 = K0.time[LINE], LONG = K0.time[GOAL] - T0, HOLD = 6, REST = 6, ROUND = HOLD + LONG + 1.5 + REST, SEEN = [[-370, 70], [0, 249], [396, 215], [-362, 370]].map(([x, z]) => K0.time[DOWN(x, z)] - T0 + HOLD), PUFF = 9, STEAM = 20, TAIL = 18, SIZE = 1.35, FAST = 1.2, HUE = ['#f4f4f2', '#1d1d1f'].map(k => new T.Color(k));
    function cars(model) {
        const own = split(model, 7, 2.8); rally = [own[0], own[1]].map((m, k) => { const g = many(m, TEAM.length, { paint: 'paint', shadow: false }); TEAM.forEach((_, i) => g.color(i, HUE[(i * 2 + k) % HUE.length])); g.batch.forEach(b => { b.visible = false; }); return g; });
        daily = own.map((m, i) => { const g = many(m, i < 3 ? 14 : 6, { paint: 'paint', shadow: false }); g.count(0); return g; }); beams = TEAM.flatMap(() => [0, 1]).map(() => { const b = lights(2.15, 0.62, 0.68, 0.2); b.scale.setScalar(FAST); return b; }); return own;
    }
    let daily2 = null;
    function cars2(model) {
        const own2 = split(model, 15, 3.2);
        daily2 = own2.map((m, i) => { const g = many(m, (i >= 8 && i <= 11) ? 2 : i < 2 ? 8 : 5, { paint: 'paint', shadow: false }); g.count(0); return g; }); return own2;
    }
    const WHITE = new T.Color('#ffd9d2'), spot = {}; function where(k, t) {   // 跑了 t 秒會在哪裡
        t = (t % k.lap + k.lap) % k.lap; let a = 0, b = k.n; while (b - a > 1) { const m = (a + b) >> 1; if (k.time[m] <= t) a = m; else b = m; } const f = (t - k.time[a]) / (k.time[a + 1] - k.time[a]), p = k.P[a], q = k.P[(a + 1) % k.n], j = (a + 1) % k.n, d = Math.atan2(Math.sin(k.dir[j] - k.dir[a]), Math.cos(k.dir[j] - k.dir[a]));
        spot.x = p.x + (q.x - p.x) * f; spot.y = p.y + (q.y - p.y) * f; spot.z = p.z + (q.z - p.z) * f; spot.dir = k.dir[a] + d * f; spot.rise = Math.atan2(q.y - p.y, STEP); spot.wide = k.broad[a] + (k.broad[j] - k.broad[a]) * f; spot.bend = k.bend[a] + (k.bend[j] - k.bend[a]) * f; return spot;
    }
    const slide = b => Math.sign(b) * 0.95 * S(0.01, 0.045, Math.abs(b));
    let on = false, daily = null;
    // 比賽第 e 秒：state＝等紅燈、比賽中、跑完；t0、t1＝兩台在路線上的時間；near＝並排的程度（0～1），並排時後面那台走對向車道
    let trip = -1, zero = null; const heat = {}; function race(t) {
        const dt = Math.max(0, Math.min(1, t - before)); before = t; wait = used ? 1.5 : Math.max(0, wait - dt); used = false; if (zero === null) zero = wait ? t : t - SEEN[++trip % SEEN.length]; if (wait && (t - zero) % ROUND < HOLD) zero = Math.min(t, zero + dt); const u = t - zero, c = Math.floor(u / ROUND), e = u - c * ROUND - HOLD, g = Math.max(0, e), run = g < 3 ? g * g / 6 : g - 1.5;
        const gap = 2.5 * Math.sin(g * 0.075 + 0.2 + c * 2.1) * S(1, 12, g); heat.e = e; heat.gap = gap; heat.near = S(1.9, 1.2, Math.abs(gap)); heat.t0 = T0 + Math.max(0, run + gap / 2); heat.t1 = T0 + Math.max(0, run - gap / 2); heat.off = run > LONG + 5; return heat;
    }
    function show(v) { if (v && !on) zero = null; on = v; if (v && !ready) return; all.visible = v; if (rally) rally.forEach(g => g.batch.forEach(b => { b.visible = v; })); if (!v) beams.forEach(b => { b.visible = false; }); if (!v && daily) daily.forEach(g => g.count(0)); if (!v && daily2) daily2.forEach(g => g.count(0)); }
    /* 白天：一般車流，慢慢開，台數照這個時段（擁有者 2026-12-26：飆車只有晚上）；台灣現實常見 11 種收斂車色 */
    const TINT = ['#f4f5f6', '#1d1d1f', '#d5d9df', '#8e939b', '#3a3f48', '#2f4566', '#7a2f35', '#c8bfa8', '#7d848a', '#2d4a3e', '#594b42'].map(k => new T.Color(k));
    // 白天多幾種車：公車、貨車、廂型車、機車，都是簡單的方塊造型
    function fleet() {
        const box = (l, h, w, x, y, z, k) => { const q = new T.BoxGeometry(l, h, w).translate(x, y + h / 2, z).toNonIndexed(), c = new T.Color(k); q.setAttribute('color', new T.Float32BufferAttribute(new Array(q.attributes.position.count).fill([c.r, c.g, c.b]).flat(), 3)); return q; }, wheel = (...xs) => xs.flatMap(x => [-1, 1].map(s => box(0.7, 0.7, 0.24, x, 0, s * 0.86, '#17181a'))), W = '#ffffff', D = '#1b1f24', join = l => { const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new T.Float32BufferAttribute(l.flatMap(q => [...q.attributes[n].array]), 3)); return g; };
        return [[box(8.4, 2.3, 2, 0, 0.4, 0, W), box(8.5, 0.8, 2.04, 0, 1.5, 0, D), ...wheel(-2.7, 2.7)], [box(1.6, 1.8, 1.9, 2.3, 0.4, 0, W), box(0.9, 0.6, 1.94, 2.7, 1.4, 0, D), box(4, 2.1, 2, -0.7, 0.55, 0, '#e9ebed'), ...wheel(-1.7, 2.1)], [box(4.4, 1.55, 1.8, 0, 0.35, 0, W), box(4, 0.55, 1.84, 0.1, 1.15, 0, D), ...wheel(-1.4, 1.4)], [box(1.7, 0.5, 0.36, 0, 0.45, 0, W), box(0.5, 0.85, 0.5, -0.15, 0.9, 0, '#4b535c'), box(0.36, 0.36, 0.36, -0.1, 1.75, 0, W), box(0.6, 0.6, 0.14, -0.7, 0, 0, '#17181a'), box(0.6, 0.6, 0.14, 0.7, 0, 0, '#17181a')]].map(l => { const m = new T.InstancedMesh(join(l), tar, 8); m.frustumCulled = false; m.count = 0; for (let i = 0; i < 8; i++) m.setColorAt(i, TINT[0]); all.add(m); return m; });
    }
    const BIG = ['#f0f2f4', '#c9ced4', '#a3abb5'].map(k => new T.Color(k)), TAXI = new T.Color('#e5b82e');   // 大車用淺色、計程車用黃色
    function usual(t, busy) {
        const k = COURSE[0], n = Math.round(32 * busy), slow = 0.5, each = new Array(7).fill(0), each2 = new Array(15).fill(0);
        const put1 = (g, tint) => { const cap = g < 3 ? 13 : 5; if (each[g] > cap) return; const j = each[g]++; obj.updateMatrix(); daily[g].set(j, obj.matrix); daily[g].color(j, g === 6 ? TAXI : tint); };
        const put2 = (g, tint) => { const cap = (g >= 8 && g <= 11) ? 0 : g < 2 ? 7 : 4; if (each2[g] > cap) return; const j = each2[g]++; obj.updateMatrix(); daily2[g].set(j, obj.matrix); daily2[g].color(j, tint); };
        // 山路白天：舊 7 種＋台灣新 15 種共 22 種真模型輪流上路，總台數維持最多 32 台不增加；特種車（警/救護/消防/回收）同時最多 1 台
        const MIX = [0, 7, 1, 2, 9, 6, 8, 3, 10, 4, 11, 21, 0, 7, 5, 12, 19, 1, 13, 2, 14, 20, 7, 8, 3, 9, 6];
        const spec = 15 + (Math.floor(t / 140) % 4);
        for (let i = 0; i < n; i++) {
            const w = where(k, t * slow + (i * 7 % 32 + 0.4 * dice(i)) / 32 * k.lap);
            let idx = (daily2 && i === 11) ? spec : MIX[i % MIX.length];
            if (!daily2 && idx >= 7) idx = idx % 7;
            obj.position.set(w.x, w.y + 0.1, w.z); obj.rotation.set(0, -w.dir, w.rise);
            if (idx < 7) { obj.scale.setScalar(idx === 5 ? 1.15 : SIZE); put1(idx, idx >= 4 && idx !== 6 ? BIG[i % 3] : TINT[(i * 3) % TINT.length]); }
            else { const j = idx - 7; obj.scale.setScalar(j < 2 ? 1.45 : (j >= 5 && j <= 7) || j === 12 || j === 13 ? 1.12 : SIZE); put2(j, (j >= 5 && j <= 7) ? BIG[i % 3] : TINT[(i * 3) % TINT.length]); }
        }
        parked.forEach(([x, y, z, a], i) => { obj.position.set(x, y, z); obj.rotation.set(0, a, 0); obj.scale.setScalar(SIZE); put1(i % 3, TINT[i * 2 % 7]); });
        daily.forEach((g, i) => g.count(each[i])); if (daily2) daily2.forEach((g, i) => g.count(each2[i]));
        if (extra.length) extra.forEach(m => { m.count = 0; });
    }
    function idle(t) {   // 纜車來回走、溫泉冒煙、山風流水時間同步
        timeU.value = t;
        const n = ROPE.length - 1; for (let i = 0; i < 8; i++) { const u = ((t * 0.011 + i / 8) % 1 + 1) % 1, back = u > 0.5, v = (back ? 2 - 2 * u : 2 * u) * n, a = Math.min(n - 1, Math.floor(v)), f = v - a, p = ROPE[a], q = ROPE[a + 1]; obj.position.set(p.x + (q.x - p.x) * f + (back ? 2.8 : -2.8), p.y + (q.y - p.y) * f - 9.6 * f * (1 - f), p.z + (q.z - p.z) * f); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1.25); obj.updateMatrix(); cabins.setMatrixAt(i, obj.matrix); } cabins.instanceMatrix.needsUpdate = true; obj.scale.setScalar(1);
        if (clouds) { clouds.userData.at.forEach(([a, R, y, s, sp], i) => { const th = a + t * sp; obj.position.set(Math.cos(th) * R, y, Math.sin(th) * R - 160); obj.rotation.set(0, -th, 0); obj.scale.set(s * 1.6, s * 0.72, s); obj.updateMatrix(); clouds.setMatrixAt(i, obj.matrix); }); clouds.instanceMatrix.needsUpdate = true; }
        if (breeze) { const P = breeze.geometry.attributes.position, S0 = breeze.userData.seed, isNight = nightU.value > 0.5; for (let i = 0; i < S0.length; i++) { const [bx, by, bz, sp, ph, fx, fy, fz] = S0[i]; if (isNight) { P.setXYZ(i, fx + 2.4 * Math.sin(t * 0.65 * sp + ph), fy + 1.1 * Math.sin(t * 1.1 + ph * 1.7), fz + 2.4 * Math.cos(t * 0.55 * sp + ph)); } else { const dx = ((t * 2.6 * sp + bx + 180) % 360 + 360) % 360 - 180, dz = bz + 3.5 * Math.sin(t * 0.45 + ph), dy = by + 1.4 * Math.sin(t * 0.85 + ph * 1.7); P.setXYZ(i, dx, dy, dz); } } P.needsUpdate = true; }
        if (mist) { const P = mist.geometry.attributes.position, S0 = mist.userData.seed; for (let i = 0; i < S0.length; i++) { const [mx, my, mz, ph, h] = S0[i], u = (t * 0.24 + ph) % 1; P.setXYZ(i, mx + 2.6 * Math.sin(u * 4 + ph * 6), my + u * h, mz + 2.6 * u); } P.needsUpdate = true; }
        const P = steam.geometry.attributes.position; for (let i = 0; i < STEAM; i++) { const p = INNS[(i % 4) * 2 % INNS.length], u = (t * 0.06 + dice(i)) % 1; P.setXYZ(i, p[0] + 6 + 5 * dice(i + 9) + 6 * u, STEAMY[i % 4] + 3 + 17 * u, p[1] + 5 * (dice(i + 4) - 0.5)); } P.needsUpdate = true;
    }
    /* 公車和遊客的車：從園區左右隧道開出來 → 進停車場 → 停車或靠站上下客 → 繞出來 → 開回隧道（擁有者 2026-12-31）。
       路線先算好「幾秒在哪裡」，每 H 秒發一台，同一條單行道、同樣的速度，所以不會撞在一起 */
    const TRIP = (() => {
        const H = 21, lines = PARKS.flatMap(g => {
            const C = LINKS[g.n ? 0 : 1], e = C.length - 1, link = o => C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(e, i + 1)], w = Math.hypot(b.x - a.x, b.z - a.z), k = o * (1 + 1.2 * S(e - 7, e, i)); return [p.x - (b.z - a.z) / w * k, p.y + 0.09, p.z + (b.x - a.x) / w * k]; }), go = link(2.1), back = link(-2.1).reverse(), y = FLAT + 0.57, s = g.side, [b0, b1] = g.bay;
            return [0, 1, 2, 3].map(k => {
                const u = g.through[k], mid = (b0 + b1) / 2, l = k === 3 ? [[4.6, 16], [s, 16], [s, 55.5], [b1 + 8, 55.5], [b1 - 1, 61.8], [b0 + 1, 61.8], [b0 - 8, 55.5], [-s, 55.5], [-s, 16], [-4.6, 16]] : [[4.6, 16], [s, 16], [s, 55.5], [-s, 55.5], [-s, 35.5], [u, 35.5], [u, 55.5], [-s, 55.5], [-s, 16], [-4.6, 16]];
                const raw = [...go, ...l.flatMap(([a, f], i) => { const p = i ? l[i - 1] : [4.6, 2], q = l[i + 1] || [-4.6, 2], A = Math.hypot(p[0] - a, p[1] - f), B = Math.hypot(q[0] - a, q[1] - f), r = Math.min(6.5, A * 0.48, B * 0.48), v = [a + (p[0] - a) / A * r, f + (p[1] - f) / A * r], w = [a + (q[0] - a) / B * r, f + (q[1] - f) / B * r]; return Array.from({ length: 9 }, (_, j) => { const t = j / 8, m = 1 - t; return [g.X(m * m * v[0] + 2 * m * t * a + t * t * w[0]), y, g.Z(m * m * v[1] + 2 * m * t * f + t * t * w[1])]; }); }), ...back];
                const P = [raw[0]]; { let acc = 0; for (let i = 1; i < raw.length; i++) { const a = raw[i - 1], b = raw[i], d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (d < 1e-6) continue; for (; acc + 1 <= d + 1e-9; acc += 1) { const t = (acc + 1) / d; P.push(a.map((v, j) => v + (b[j] - v) * t)); } acc -= d; } }
                const N = P.length, dir = P.map((_, i) => { const a = P[Math.max(0, i - 3)], b = P[Math.min(N - 1, i + 3)]; return Math.atan2(b[2] - a[2], b[0] - a[0]); }), stop = P.reduce((m, p, i) => { const d = Math.hypot(p[0] - g.X(k === 3 ? mid : u), p[2] - g.Z(k === 3 ? 61.8 : 47.5)); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
                const v = P.map((p, i) => { const d = dir[Math.min(N - 1, i + 2)] - dir[Math.max(0, i - 2)], c = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / 4; return i === stop ? 0.3 : Math.min(i < go.length * 3 - 12 || i > N - back.length * 3 + 12 ? 8.5 : 5.5, Math.sqrt(1.7 / Math.max(c, 1e-3))); }); for (let i = 1; i < N; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2.6)); for (let i = N - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2.6));
                const T0 = [0]; for (let i = 1; i < N; i++) T0.push(T0[i - 1] + 2 / (v[i] + v[i - 1]) + (i === stop + 1 ? k === 3 ? 13 : 30 : 0)); return { P, dir, time: T0, end: T0[N - 1], bus: k === 3, at: k * H + g.n * H / 2, hold: [T0[stop], T0[stop + 1]] };
            }); });
        return { lines, lap: 4 * H };
    })();
    const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: '#4a5060', emissiveIntensity: 0 });   // 不能跟路面共用材質，路面在園區中間會被裁掉
    let coach = null, sedan = null, eyes = null, gateOn = -1e9, gateOff = 1e9, wasOpen = null; const still = [[], []];
    function traffic(t, each) {   // 現在每一台車在哪裡
        TRIP.lines.forEach((r, q) => { for (let m = Math.floor((t - r.at - r.end) / TRIP.lap); m <= Math.floor((t - r.at) / TRIP.lap); m++) { const go = m * TRIP.lap + r.at, e = t - go; if (e < 0 || e >= r.end || go < gateOn || go > gateOff) continue; let a = 0, b = r.time.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (r.time[c] <= e) a = c; else b = c; } const long = r.time[b] - r.time[a], f = long > 5 ? 0 : (e - r.time[a]) / long, p = r.P[a], n = r.P[b], d = Math.atan2(Math.sin(r.dir[b] - r.dir[a]), Math.cos(r.dir[b] - r.dir[a])); each(r.bus, p[0] + (n[0] - p[0]) * f, p[1] + (n[1] - p[1]) * f, p[2] + (n[2] - p[2]) * f, r.dir[a] + d * f, q * 5 + m, -Math.atan2(p[1] - n[1], 1), a + f); } });
    }
    const PAINT = ['#f4f5f6', '#1d1d1f', '#c9ced4', '#8e939b', '#f4f5f6', '#2f4566', '#7a2f35'].map(k => new T.Color(k));
    let wheelsOf = null; const spun = new T.Matrix4();
    function visitors() {
        const box = (l, h, w, x, y, z, k, top = 1) => { const q = new T.BoxGeometry(l, h, w), P = q.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setXYZ(i, P.getX(i) * top, P.getY(i), P.getZ(i) * (1 - (1 - top) * 0.45)); q.translate(x, y + h / 2, z); const g = q.toNonIndexed(), c = new T.Color(k); g.computeVertexNormals(); g.setAttribute('color', new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill([c.r, c.g, c.b]).flat(), 3)); return g; }, join = l => { const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new T.Float32BufferAttribute(l.flatMap(q => [...q.attributes[n].array]), 3)); return g; }, W = '#ffffff', D = '#20262c';
        const bus = join([box(11, 1.5, 2.5, 0, 0.45, 0, W), box(10.96, 1.05, 2.46, 0, 1.95, 0, D), box(11, 0.4, 2.5, 0, 3, 0, W), box(3, 0.25, 1.7, -1.5, 3.4, 0, '#dfe3e6'), box(0.1, 1.6, 2.2, 5.5, 1.35, 0, D), ...[-3.4, -1.1, 1.2, 3.5].map(x => box(0.14, 1.05, 2.5, x, 1.95, 0, W)), box(0.08, 0.2, 1.9, 5.53, 0.75, 0, '#fff6d8'), box(0.08, 0.2, 1.9, -5.52, 0.9, 0, '#c33a34')]);
        const car = join([box(4.5, 0.72, 1.82, 0, 0.35, 0, W, 0.97), box(2.7, 0.62, 1.66, -0.2, 1.05, 0, D, 0.74), box(1.75, 0.05, 1.3, -0.2, 1.66, 0, W), box(0.06, 0.16, 1.5, 2.21, 0.72, 0, '#fff6d8'), box(0.06, 0.16, 1.5, -2.21, 0.75, 0, '#c33a34')]);
        const y = FLAT + 0.55; PARKS.forEach(g => { g.slots.forEach(([u, f], i) => { for (const e of [0, 1]) if (dice(i * 7 + e * 3 + g.n * 101) < 0.33) still[1].push([g.X(u), y, g.Z(f + (e ? 9.4 : 2.7)), (e ? -PI / 2 : PI / 2) + (dice(i + e) < 0.3 ? PI : 0), i * 3 + e]); }); for (const i of g.n ? [0, 1] : [0, 2]) still[0].push([g.X(g.in0 - 8), y, g.Z(41 + i * 4), PI, i]); });
        [coach, sedan] = [[bus, 14], [car, 34]].map(([geo, n], k) => { const m = new T.InstancedMesh(geo, metal, still[k].length + n); m.frustumCulled = false; still[k].forEach(([x, h, z, a, i], j) => { obj.position.set(x, h, z); obj.rotation.set(0, -a, 0); obj.scale.setScalar(1); obj.updateMatrix(); m.setMatrixAt(j, obj.matrix); m.setColorAt(j, k ? PAINT[i % 7] : PAINT[0]); }); for (let j = still[k].length; j < still[k].length + n; j++) m.setColorAt(j, PAINT[0]); m.count = still[k].length; all.add(m); return m; });
        // 輪子另外一批：路徑每一點剛好隔 1 公尺，開到第幾公尺就滾多少
        wheelsOf = [[0.48, 1.13, [-3.3, 3.5], coach], [0.33, 0.8, [-1.4, 1.4], sedan]].map(([r, w, xs, body]) => { const cyl = (R, l, k, n) => { const q = new T.CylinderGeometry(R, R, l, n).rotateX(PI / 2).toNonIndexed(), c = new T.Color(k); q.setAttribute('color', new T.Float32BufferAttribute(new Array(q.attributes.position.count).fill([c.r, c.g, c.b]).flat(), 3)); return q; }, spokes = [0, 1, 2, 3, 4].map(i => { const q = box(r * 0.2, r * 0.26, 0.29, 0, r * 0.3, 0, '#2a2d31'); return q.rotateZ(i * PI * 0.4); }), m = new T.InstancedMesh(join([cyl(r, 0.24, '#17181a', 18), cyl(r * 0.62, 0.27, '#c9ced4', 14), ...spokes]), metal, body.instanceMatrix.count * 4); m.frustumCulled = false; m.name = '輪子'; all.add(m); const set = (n, body, go) => { let i = n * 4; for (const x of xs) for (const z of [-w, w]) { spun.makeRotationZ(-(go / r) % (2 * PI)).setPosition(x, r, z).premultiply(body); m.setMatrixAt(i++, spun); } }; return { m, set, end(n) { m.count = n * 4; m.instanceMatrix.needsUpdate = true; } }; });
        still.forEach((l, k) => { l.forEach(([x, h, z, a], j) => { obj.position.set(x, h, z); obj.rotation.set(0, -a, 0); obj.scale.setScalar(1); obj.updateMatrix(); wheelsOf[k].set(j, obj.matrix, 0); }); wheelsOf[k].end(l.length); });
        eyes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(48 * 3), 3)), new T.PointsMaterial({ map: glow.map, color: '#fff0c4', size: 9, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, fog: false })); eyes.frustumCulled = false; all.add(eyes); lamps.push(eyes);
    }
    function guests(t, open, night) {
        if (!coach) return; metal.emissiveIntensity = night ? 0.3 : 0; if (wasOpen === null) { if (!open) gateOff = -1e9; } else if (open !== wasOpen) { if (open) { gateOn = t; gateOff = 1e9; } else gateOff = t; } wasOpen = open;
        const n = [still[0].length, still[1].length], P = eyes.geometry.attributes.position; let j = 0; traffic(t, (bus, x, y, z, a, i, tilt, go) => { const k = bus ? 0 : 1, m = k ? sedan : coach; if (n[k] >= m.instanceMatrix.count) return; obj.position.set(x, y, z); obj.rotation.set(0, -a, tilt); obj.scale.setScalar(1); obj.updateMatrix(); m.setMatrixAt(n[k], obj.matrix); wheelsOf[k].set(n[k], obj.matrix, go); m.setColorAt(n[k], k ? PAINT[(i % 7 + 7) % 7] : PAINT[0]); n[k]++; if (j < 48) { const r = bus ? 5.9 : 2.6; P.setXYZ(j++, x + Math.cos(a) * r, y + 0.8, z + Math.sin(a) * r); } });
        coach.count = n[0]; sedan.count = n[1]; wheelsOf[0].end(n[0]); wheelsOf[1].end(n[1]); eyes.geometry.setDrawRange(0, j); P.needsUpdate = coach.instanceMatrix.needsUpdate = sedan.instanceMatrix.needsUpdate = coach.instanceColor.needsUpdate = sedan.instanceColor.needsUpdate = true;
    }
    const STEAMY = [0, 1, 2, 3].map(i => { const p = INNS[i * 2 % INNS.length]; return land(p[0], p[1]); });
    function run(t, night, tint, dark = 0, busy = 0.5, visit = true) {
        if (!on) return; guests(calm ? 40 : t, visit, night); nightU.value = night ? 1 : 0; skyRefU.value.set(night ? '#1c3258' : '#78d4ff').multiply(tint).lerp(skyTmp.set(night ? '#264470' : '#a8e6ff'), night ? 0.3 : 0.35); idle(calm ? 0 : t); ground.color.copy(tint).multiplyScalar(1 + 2.4 * dark); leaf.color.copy(ground.color); tar.emissive.set('#4a5060'); tar.emissiveIntensity = night ? 0.45 : 0; lamps.forEach(m => { m.visible = night; }); if (haze) haze.material.color.set(night ? '#5d7690' : '#ffffff'); mouth.material.color.set(night ? '#d99a4e' : '#15181b'); stream.material.color.copy(tint).multiplyScalar(1 + 1.2 * dark); stream.material.emissive.set(night ? '#287a96' : '#2ea8cc'); stream.material.emissiveIntensity = night ? 0.36 : 0.16; petal.color.copy(night ? WHITE : tint); petal.emissiveIntensity = night ? 0.25 : 0; town.ground.color.copy(tint).multiplyScalar(1 + 1.2 * dark); town.ground.emissiveIntensity = night ? 1.9 : 0; town.house.color.copy(town.ground.color); town.night.value = night ? 1 : 0; if (clouds) { clouds.visible = !night; if (!night) clouds.material.color.copy(tint).lerp(WHITE, 0.35); } if (breeze) { breeze.visible = true; breeze.material.color.set(night ? '#e6ff6e' : '#fffbe6'); breeze.material.size = night ? 2.1 : 1.45; breeze.material.opacity = night ? 0.46 + 0.44 * Math.abs(Math.sin(t * 2.1)) : 0.58; } if (mist) mist.material.opacity = night ? 0.10 : 0.24; if (stars) { stars.visible = night && dark > 0.35; stars.material.opacity = Math.min(0.92, Math.max(0, (dark - 0.35) * 1.4)); } if (!rally) return; if (!rally[0].batch[0].visible) show(true); let n = 0; puffs.visible = trail.visible = ember.visible = flag.visible = spark.visible = fans.visible = night; rally.forEach(g => g.count(night ? TEAM.length : 0)); if (!night) { zero = null; beams.forEach(b => { b.visible = false; }); return usual(t, busy); } daily.forEach(g => g.count(0)); if (daily2) daily2.forEach(g => g.count(0)); extra.forEach(m => { m.count = 0; });
        const h = race(t), k = K0, red = h.e < 0, tp = trail.geometry.attributes.position; flag.material.color.set(red ? '#ff4a3d' : h.e < 6 ? '#4dff9a' : '#5a5f68'); spark.material.color.copy(flag.material.color); spark.visible = h.e < 6; let v = 0;
        for (const e of [0, 1]) {
            const mine = e ? h.t1 : h.t0, w = where(k, mine), side = e ? -(2.75 + 1.76 * w.wide) * h.near : 0.3 * h.near, turn = red ? 0 : slide(w.bend) * S(0, 4, h.e) * (1 - h.near), sx = -Math.sin(w.dir), sz = Math.cos(w.dir);
            obj.position.set(w.x + sx * side, h.off ? -900 : w.y + 0.1, w.z + sz * side); obj.rotation.set(0, -w.dir - turn, w.rise); obj.scale.setScalar(FAST); obj.updateMatrix(); rally[e].set(0, obj.matrix); ember.geometry.attributes.position.setXYZ(e, w.x + sx * side - Math.cos(w.dir) * 3.4, h.off ? -900 : w.y + 1.4, w.z + sz * side - Math.sin(w.dir) * 3.4); const b = beams[e]; b.visible = !h.off; b.position.copy(obj.position); b.rotation.copy(obj.rotation);
            for (let j = 0; j < PUFF; j++) { const age = ((t * 9 + e * 0.5) % 1 + j) / 9, q = where(k, Math.max(T0, mine - age)), skid = !calm && !red && !h.off && h.e > 3 && Math.abs(slide(q.bend)) > 0.22, off = side - Math.sign(q.bend) * 1.2; puffs.geometry.attributes.position.setXYZ(n++, q.x - Math.sin(q.dir) * off - Math.cos(q.dir) * 1.9, skid ? q.y + 0.8 + age * 2.4 : -900, q.z + Math.cos(q.dir) * off - Math.sin(q.dir) * 1.9); }
            for (let j = 0; j < TAIL; j++) { const q = where(k, Math.max(T0, mine - 0.1 - j * 0.12)), c = Math.cos(q.dir), d = Math.sin(q.dir); for (const m of [-1, 1]) { const o = side + m * 1.15; tp.setXYZ(v++, q.x - d * o - c * 2.6, h.off || red ? -900 : q.y + 1, q.z + c * o - d * 2.6); } }
        }
        { const q = ember.geometry.attributes.position, v = eye.value; ember.material.size = Math.max(3, Math.min(74, (Math.hypot(q.getX(0) - v.x, q.getY(0) - v.y, q.getZ(0) - v.z) - 40) * 0.11)); }   // 遠看紅點大一點才找得到，近看就縮小，不會把車染紅
        tp.needsUpdate = ember.geometry.attributes.position.needsUpdate = true; puffs.geometry.attributes.position.needsUpdate = true; smoke.opacity = night ? 0.3 : 0.75;
    }
    // 105 沒載入賽車模型，連同起跑燈、觀眾和特效一起隱藏。
    function hideRace() {
        for (const o of [puffs, trail, ember, flag, spark, fans, ...beams]) if (o) o.visible = false;
    }
    return { buried, PARKS, TRIP, traffic,  show, hideRace, run, prep, ride, taken, clear, season, flow, month, foot, pond, near, rill, yard, eye, shore, CIRCLE, SPUR, TRAIL, VISIT, LOT, lot, RIDE, POND, get ready() { return ready; }, cars, cars2, COURSE, land, where, race, ROUND, get fans() { return fans; }, get on() { return on; } };
};
