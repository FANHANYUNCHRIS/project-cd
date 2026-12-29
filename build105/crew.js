/* 105 新店人物走動與單台補貨機器人：約 3.1 頭身極簡造型，全由 kit.builder().many() 建立共用實例批次。 */
window.Crew105 = function (T, opts) {
    const cfg = opts || {};
    const floors = cfg.floors || {};
    const k = cfg.kit || window.Kit105(T);
    const calmDefault = !!cfg.calm;

    const PI = Math.PI, Q = PI / 2;
    const BASE_Y = { 1: 0, 2: 5.5, 3: 10.2 };
    const MAX_GUESTS = 14;
    const MAX_PEOPLE = 16; // 2 位店員 + 最多 14 位客人

    // 取得樓層群組（同時相容 {1,2,3} 與 {F1,F2,F3} 鍵名）
    const floorGroup = lv => floors[lv] || floors[String(lv)] || floors['F' + lv] || null;

    // 移除 inside.js 在 1 樓 (12.255, 6.995) 合併的靜態重複機器人，確保全店只有一台補貨機器人
    (function hideStaticRobot() {
        const f1 = floorGroup(1);
        if (!f1 || !f1.traverse) return;
        f1.traverse(o => {
            if (o.name === '補貨機器人') { o.visible = false; return; }
            if (!o.isMesh || !/^一樓-(black|white|screen|steel|dark)$/.test(o.name)) return;
            const g = o.geometry, p = g && g.attributes && g.attributes.position, n = g && g.attributes && g.attributes.normal;
            if (!p || g.index) return;
            const arr = p.array, narr = n ? n.array : null;
            const inside = idx => {
                const x = arr[idx], y = arr[idx + 1], z = arr[idx + 2];
                return x > 3.94 && x < 4.57 && y > -0.005 && y < 0.90 && z > -1.32 && z < -0.69;
            };
            let hit = 0;
            for (let i = 0; i < arr.length; i += 9) {
                if (inside(i) && inside(i + 3) && inside(i + 6)) hit++;
            }
            if (!hit) return;
            const keepCount = arr.length - hit * 9;
            const np = new Float32Array(keepCount), nn = narr ? new Float32Array(keepCount) : null;
            let w = 0;
            for (let i = 0; i < arr.length; i += 9) {
                if (inside(i) && inside(i + 3) && inside(i + 6)) continue;
                for (let j = 0; j < 9; j++) {
                    np[w + j] = arr[i + j];
                    if (nn) nn[w + j] = narr[i + j];
                }
                w += 9;
            }
            g.setAttribute('position', new T.BufferAttribute(np, 3));
            if (nn) g.setAttribute('normal', new T.BufferAttribute(nn, 3));
            g.computeBoundingSphere();
        });
    })();

    /* ==================== 一、各樓層避障路線與定點陣列（平面座標 x,y 皆為 0～16，0 為後牆） ==================== */

    // 1 樓女店員：全程在吧台內員工走道（x=5.15..10.0, y=6.86..7.52，前後櫃檯間距 1.6m）巡迴工作
    // 欄位：[x, y, 面向角 yaw, 停留秒數]
    const BARISTA_1F_SPOTS = [
        [6.40, 7.52, 0, 4.2],   // 結帳台後（面向客人收銀點餐）
        [6.55, 6.86, PI, 3.8],  // 義式咖啡機前（轉身萃取濃縮咖啡）
        [5.15, 7.50, 0, 3.2],   // 拿餐出餐台後（裝盤出餐給等候客人）
        [8.60, 7.50, 0, 3.5],   // 冷藏蛋糕櫃後（整理與取出切片蛋糕）
        [9.90, 6.86, PI, 2.8]   // 吧台水槽前（沖洗器具）
    ];

    // 3 樓男店員：在烘焙區與咖啡烘豆區之間輪流，經工作走道兩扇玻璃拉門（x=12.60 與 x=7.00，避開 x=10.35 玻璃隔牆）
    // 欄位：[x, y, 面向角(省略則依行走方向), 停留秒數(0 為路過點)]
    const BAKER_3F_ROUTE = [
        [11.88, 10.20, Q, 4.5],   // 烘焙區：整型工作桌左側揉麵整型
        [11.88, 8.42, 0, 0],      // 烘焙區：繞過整型工作桌北端（工作桌 x=12.40..13.30, y=9.00..11.40）
        [13.88, 8.42, 0, 0],      // 烘焙區：轉入右側設備走道
        [13.90, 12.45, Q, 4.6],   // 烘焙區：大型專業烤箱前巡視烤況（烤箱 x=14.46..15.57）
        [13.92, 10.15, Q, 3.5],   // 烘焙區：大型攪拌機與秤料台操作
        [13.88, 8.42, 0, 0],      // 烘焙區：退回北側橫走道
        [11.75, 8.42, 0, 0],      // 烘焙區：轉往左側裝飾台走道
        [11.72, 9.05, -Q, 4.0],   // 烘焙區：裝飾與包裝台前擠花裝盒（檯面 x=10.45..11.15）
        [11.75, 8.42, 0, 0],      // 烘焙區：離開裝飾台
        [12.60, 8.42, 0, 0],      // 對準烘焙區玻璃拉門（開口 x=11.90..13.30）
        [12.60, 6.95, 0, 0],      // 穿出烘焙玻璃門進入 3 樓工作走道（y=6.22..7.78）
        [12.15, 6.74, PI, 3.0],   // 工作走道：成品冷藏櫃前放入蛋糕備貨
        [12.15, 6.95, 0, 0],      // 退回工作走道中線
        [7.00, 6.95, 0, 0],       // 沿工作走道往左至烘豆區玻璃拉門（開口 x=6.40..7.60）
        [7.00, 8.35, 0, 0],       // 穿進烘豆區玻璃門
        [6.80, 8.35, 0, 0],       // 對準烘豆區左走道（生豆桶 x<=6.25 與分裝桌 x>=7.30 之間）
        [6.80, 13.25, 0, 0],      // 沿左走道通過烘豆機旁（避開集塵桶 6.05, 13.78 與烘豆機 7.20..8.50）
        [7.85, 13.35, PI, 5.0],   // 咖啡烘豆區：大型落地烘豆機正面顧爐冷卻
        [6.80, 13.25, 0, 0],      // 退回左前走道
        [6.80, 9.50, Q, 4.4],     // 咖啡烘豆區：咖啡分裝桌旁秤重封口
        [6.80, 8.35, 0, 0],       // 往北至烘豆區門口
        [7.00, 8.35, 0, 0],       // 對準烘豆區玻璃拉門
        [7.00, 6.95, 0, 0],       // 穿出玻璃門回工作走道
        [12.60, 6.95, 0, 0],      // 沿工作走道回烘焙區玻璃門前
        [12.60, 8.42, 0, 0],      // 穿進烘焙區玻璃門
        [11.88, 8.42, 0, 0]       // 接回整型工作桌走道循環
    ];

    // 單台補貨機器人路線：3 樓充電位 → 3 樓裝貨 → 員工電梯 → 1 樓吧台旁卸貨 → 員工電梯 → 回 3 樓充電位
    const ROBOT_PATHS = {
        // 3 樓停放充電位 (15.255, 4.775) 穿過 3 樓員工門 (x=13.65..14.65) 到成品冷藏旁裝貨位 (13.295, 5.975)
        chargeToLoad3F: [[15.255, 4.775], [14.15, 4.775], [14.15, 5.975], [13.295, 5.975]],
        // 3 樓裝貨位穿回員工門到 3 樓員工電梯門口 (開口 x=13.95..15.05, y=3.35)
        loadToLift3F: [[13.295, 5.975], [14.15, 5.975], [14.15, 4.30], [14.50, 4.30], [14.50, 3.68]],
        // 1 樓員工電梯門口經服務走道（避開置物櫃 x<=12.19）穿過 1 樓員工門 (x=12.25..13.35) 到吧台旁卸貨位 (12.255, 6.995)
        liftToBar1F: [[14.50, 3.68], [14.50, 4.40], [12.80, 4.40], [12.80, 6.20], [12.255, 6.995]],
        // 1 樓吧台旁卸貨位原路返回 1 樓員工電梯門口
        barToLift1F: [[12.255, 6.995], [12.80, 6.20], [12.80, 4.40], [14.50, 4.40], [14.50, 3.68]],
        // 3 樓員工電梯門口返回 3 樓充電位
        liftToCharge3F: [[14.50, 3.68], [14.50, 4.775], [15.255, 4.775]]
    };

    // 2 樓清潔機器人路線：餐具回收區東側靠牆充電位（避開 x=13.65..14.65 門扇與回收區動線）→ 二樓主走道環線（不去陽台）
    const CLEANER_DOCK = [15.10, 6.08];
    // 不走階梯座前的主橫走道（只有 1.2 公尺寬、客人最多），只掃右側、靠陽台和左側，再原路回來
    const CLEANER_OUT = [
        [15.10, 6.08], // 充電位
        [15.10, 6.90],
        [13.55, 6.90], // 繞過回收檯東南側
        [13.20, 7.40], // 右側走道靠雙人桌這邊，讓出客人走的 x=12.80
        [13.20, 12.20],
        [12.50, 12.78],// 靠陽台的橫走道，不進陽台
        [3.50, 12.78],
        [2.80, 12.20], // 左側走道靠雙人桌這邊
        [2.80, 9.60]
    ];
    const CLEANER_ROUTE = [...CLEANER_OUT, ...CLEANER_OUT.slice(0, -1).reverse()];

    // 1 樓客人路線：正中央（x=6.8..9.6, y=10.3..13.2）保持淨空，並避開大門兩側黑柱 (5.65, 14.44) 與 (10.35, 14.44)
    const F1_ENTRY = [[8.30, 21.75], [8.30, 13.95]]; // 從大門右半扇進店（開口 x=6.75..9.25）
    const F1_BROWSE_TOURS = [
        // 逛商品路線 0：前麵包矮台 → 右麵包牆 → 後麵包牆 → 右側蛋糕櫃
        [
            { path: [[9.65, 12.72], [12.55, 12.72]], yaw: 0, wait: 3.2 },   // 前麵包矮台（y=13.35..13.95）前看麵包
            { path: [[14.25, 12.65], [14.25, 11.25]], yaw: Q, wait: 3.0 },  // 右麵包牆（x=14.98..15.55）前挑吐司
            { path: [[14.25, 10.15], [13.85, 10.15]], yaw: PI, wait: 2.6 }, // 後麵包牆（y=8.88..9.45）前看麵包
            { path: [[11.45, 10.15], [10.65, 9.45]], yaw: PI, wait: 3.0 }   // 右台冷藏蛋糕櫃前看蛋糕
        ],
        // 逛商品路線 1：今日出爐麵包中島 → 繞中島東側走道 → 中台冷藏蛋糕櫃
        [
            { path: [[9.65, 12.72], [12.05, 12.72]], yaw: PI, wait: 3.4 },  // 出爐麵包中島（x=10.95..13.20, y=10.88..11.93）南側
            { path: [[12.55, 12.72], [14.25, 12.65], [14.25, 10.15], [11.45, 10.15], [10.65, 9.45], [9.35, 9.45]], yaw: PI, wait: 3.2 } // 中台冷藏蛋糕櫃前
        ],
        // 逛商品路線 2：左區伴手禮禮盒矮台 → 咖啡豆牆 → 左台冷藏蛋糕櫃
        [
            { path: [[8.30, 12.75], [6.35, 12.75], [3.45, 12.75]], yaw: 0, wait: 3.2 }, // 伴手禮矮台（x=0.45..5.80, y=13.35..13.95）前
            { path: [[1.75, 12.60], [1.75, 11.55]], yaw: -Q, wait: 3.2 },               // 左側咖啡豆牆（x=0.45..1.02）前看豆袋
            { path: [[1.75, 12.15], [8.9, 12.15], [8.9, 10.10]], yaw: PI, wait: 2.8 }  // 左台冷藏蛋糕櫃前
        ]
    ];
    // 1 樓結帳排隊位（沿蛋糕櫃排向 x=6.40 收銀機）
    const F1_QUEUE = [
        { pos: [6.40, 9.35], yaw: PI, taken: -1 }, // 結帳台正前方收銀位
        { pos: [7.25, 9.42], yaw: -1.9, taken: -1 }, // 排隊第 2 位
        { pos: [8.10, 9.46], yaw: -1.8, taken: -1 }  // 排隊第 3 位
    ];
    // 1 樓左側淨空等候飲料區與拿餐台位
    const F1_WAIT = [
        { pos: [5.95, 10.60], yaw: PI, taken: -1 },
        { pos: [3.30, 11.10], yaw: 2.7, taken: -1 },
        { pos: [4.75, 11.15], yaw: PI, taken: -1 }
    ];
    const F1_PICKUP = [5.05, 9.35]; // 拿餐台（x=4.35..5.75, y=7.98..8.77）正前方
    // 1 樓外帶離開路線（繞正中央左側，由大門左半扇 x=7.30 出店，避開 5.65, 14.44 黑柱）
    const F1_EXIT_TAKEOUT = [[5.05, 11.55], [7.30, 11.55], [7.30, 14.00], [7.30, 21.75]];
    // 1 樓拿餐後前往客人電梯門口（x=0.90..2.00, y=5.60）
    const F1_TO_LIFT = [[3.20, 9.30], [2.30, 8.60]];
    // 1 樓由客人電梯下樓後沿左區走道出大門（避開伴手禮矮台 x<=5.80, y>=13.35 與正中央淨空區）
    const F1_LIFT_TO_EXIT = [[1.15, 5.90], [1.15, 8.60], [2.60, 9.85], [4.4, 11.55], [7.30, 11.55], [7.30, 14.00], [7.30, 21.75]];

    // 2 樓主幹道：客梯口 (1.45, 5.75) → 電梯前轉角 (3.20, 6.75) → 東西向主橫走道 y=8.75（介於階梯座 y<=8.18 與長桌 y>=9.40 之間）
    const F2_LIFT_TO_HALL = [[1.15, 5.90], [1.15, 7.25], [2.85, 7.25], [2.85, 8.48]];
    const F2_HALL_TO_LIFT = [[3.55, 9.06], [3.55, 6.50]];
    // 客梯：在叫車鈕旁等，門前留給出來的人；車廂內站兩人
    const LIFT_WAIT = [[2.15, 6.20], [2.15, 7.00], [2.15, 7.80]];
    const LIFT_CAR = [1.15, 1.75];

    // 2 樓自助回收區（位於 x=10.75..13.35, y=5.63..6.20 正前方 y=6.68，設 3 個並排回收位避免重疊）
    const F2_RETURN_SLOTS = [
        { pos: [11.15, 6.68, 0], hallX: 11.15, taken: -1 },
        { pos: [11.80, 6.68, 0], hallX: 11.80, taken: -1 },
        { pos: [12.45, 6.68, 0], hallX: 12.45, taken: -1 }
    ];

    // 2 樓三類座位表（階梯座 6 席、三張長桌 8 席、左右雙人桌 4 席，共 18 席，座標含高度 dh）
    const F2_SEATS = [
        // ① 階梯座兩排：前排腳踩二樓地板，後排平台高 .6，每排前面都有自己放腳的地方
        ...[4.85, 6.05, 7.25, 8.45].map(x => ({ kind: 'step', pos: [x, 7.22, 0], yaw: 0, table: [x + .53, 7.20, .575],
            toSeat: [[x, 8.48, 0], [x, 7.75, 0], [x, 7.22, 0]], taken: -1 })),
        ...[4.85, 6.05, 7.25, 8.45].map(x => ({ kind: 'step', pos: [x, 5.99, .6], yaw: 0, table: [x + .53, 5.97, 1.175],
            toSeat: [[9.70, 8.48, 0], [9.70, 7.92, 0], [9.70, 7.62, .15], [9.70, 7.32, .3], [9.70, 7.02, .45], [9.70, 6.62, .6], [x, 6.62, .6], [x, 5.99, .6]], taken: -1 })),

        // ② 三張長桌，每側三張椅；從走道經兩張椅子中間側身入座
        ...[[5.05, -1, 9.9], [5.05, -1, 11.7], [5.05, 1, 10.8], [8, -1, 9.9], [8, -1, 11.7], [8, 1, 10.8], [10.95, -1, 10.8], [10.95, 1, 9.9], [10.95, 1, 11.7]].map(([cx, side, y]) => {
            const x = cx + side * .72, lane = cx + side * 1.48, aisle = lane < 4 ? 3.20 : lane > 12 ? 12.80 : lane;
            return { kind: 'long', pos: [x, y, 0], yaw: -side * Q, table: [cx + side * .29, y, .75],
                toSeat: [[aisle, 8.48, 0], [aisle, y - .42, 0], [x, y - .42, 0], [x, y, 0]], taken: -1 };
        }),

        // ③ 左右靠窗雙人圓桌（桌中心 x=1.45 與 x=14.55，由走道 x=3.20 / x=12.80 經兩桌間隙側入座，不穿椅背）
        { kind: 'pair', pos: [2.07, 9.40, 0], yaw: -Q, table: [1.58, 9.40, 0.75],
          toSeat: [[3.20, 8.75, 0], [2.07, 8.75, 0], [2.07, 9.40, 0]], taken: -1 },
        { kind: 'pair', pos: [2.07, 10.75, 0], yaw: -Q, table: [1.58, 10.75, 0.75],
          toSeat: [[3.20, 8.75, 0], [3.20, 10.08, 0], [2.07, 10.08, 0], [2.07, 10.75, 0]], taken: -1 },
        { kind: 'pair', pos: [13.93, 12.10, 0], yaw: Q, table: [14.42, 12.10, 0.75],
          toSeat: [[12.80, 8.75, 0], [12.80, 11.43, 0], [13.93, 11.43, 0], [13.93, 12.10, 0]], taken: -1 },
        { kind: 'pair', pos: [13.93, 10.75, 0], yaw: Q, table: [14.42, 10.75, 0.75],
          toSeat: [[12.80, 8.75, 0], [12.80, 10.08, 0], [13.93, 10.08, 0], [13.93, 10.75, 0]], taken: -1 }
    ];
    // 主走道去回分流。沿階梯座前緣走到座位再轉入，避開每席右側的小几。
    for (const s of F2_SEATS) {
        s.toSeat[0][1] = 8.48;
        s.fromSeat = s.toSeat.slice(0, -1).reverse();
    }

    /* ==================== 二、kit.builder().many() 共用實例池（共 27 批、無自建 Mesh／材質） ==================== */

    const b = k.builder('人物與機器人');
    const pools = [];
    function makePool(label, cap, draw) {
        const start = b.group.children.length;
        const dummy = Array.from({ length: cap }, () => [0, -99, 0, 0, 0.0001]);
        b.many(label, draw, dummy);
        const meshes = b.group.children.slice(start);
        for (const m of meshes) {
            m.frustumCulled = m.castShadow = false;
            k.fadeInstances(m, cap);
        }
        const p = {
            n: 0,
            reset() { p.n = 0; },
            add(mat4) {
                if (p.n >= cap) return;
                for (let i = 0; i < meshes.length; i++) {
                    const m = meshes[i];
                    m.setMatrixAt(p.n, mat4);
                    m.geometry.attributes.visibility105.setX(p.n, opacity);
                }
                p.n++;
            },
            flush() {
                for (let i = 0; i < meshes.length; i++) {
                    const m = meshes[i];
                    m.count = p.n;
                    m.visible = p.n > 0;
                    if (p.n > 0) m.instanceMatrix.needsUpdate = m.geometry.attributes.visibility105.needsUpdate = true;
                }
            }
        };
        pools.push(p);
        return p;
    }

    // 1. 頭部（約 3.1 頭身大頭：臉、脖子、耳朵、小鼻、雙眼與眉毛，共 2 批）
    const headPool = makePool('人物頭部', MAX_PEOPLE, c => {
        c.cyl('cream', 0, -0.02, 0, 0.056, 0.10, 0.052, 12);
        c.ball('cream', 0, 0.245, 0, 0.222, 0.97);
        for (const s of [-1, 1]) {
            c.round('cream', s * 0.218, 0.195, -0.01, 0.046, 0.068, 0.042, 0.018);
            c.round('black', s * 0.082, 0.212, 0.206, 0.034, 0.046, 0.024, 0.011, s * 0.28);
            c.box('black', s * 0.084, 0.288, 0.202, 0.042, 0.011, 0.018, s * 0.28);
        }
        c.round('cream', 0, 0.195, 0.212, 0.026, 0.024, 0.032, 0.011);
    });

    // 2. 四款髮型（包頭短鮑伯、深棕俐落短髮、栗棕長髮、霧黑短髮，共 4 批）
    const hairPools = [
        makePool('髮型包頭', 10, c => {
            c.ball('black', 0, 0.272, -0.032, 0.238, 0.96);
            c.round('black', 0, 0.325, 0.115, 0.28, 0.085, 0.18, 0.04);
            for (const s of [-1, 1]) c.round('black', s * 0.195, 0.09, 0.025, 0.068, 0.21, 0.12, 0.028);
            c.ball('black', 0, 0.465, -0.105, 0.082);
        }),
        makePool('髮型深棕短', 10, c => {
            c.ball('coffee', 0, 0.276, -0.030, 0.236, 0.95);
            c.round('coffee', 0.025, 0.33, 0.11, 0.27, 0.08, 0.17, 0.038, -0.08);
            c.round('coffee', 0, 0.08, -0.12, 0.26, 0.14, 0.14, 0.05);
        }),
        makePool('髮型栗棕長', 10, c => {
            c.ball('trunk', 0, 0.272, -0.032, 0.239, 0.96);
            c.round('trunk', -0.06, 0.325, 0.112, 0.16, 0.082, 0.17, 0.035, 0.12);
            c.round('trunk', 0.07, 0.33, 0.11, 0.15, 0.078, 0.17, 0.035, -0.12);
            c.round('trunk', 0, -0.06, -0.125, 0.37, 0.30, 0.16, 0.065);
            for (const s of [-1, 1]) c.round('trunk', s * 0.198, 0.04, 0.02, 0.068, 0.26, 0.12, 0.028);
        }),
        makePool('髮型霧黑短', 10, c => {
            c.ball('matte', 0, 0.278, -0.028, 0.235, 0.94);
            c.round('matte', -0.02, 0.335, 0.108, 0.25, 0.072, 0.16, 0.034);
        })
    ];

    // 3. 圓潤小手（1 批）
    const handPool = makePool('人物小手', MAX_PEOPLE * 2, c => {
        c.round('cream', 0, -0.042, 0, 0.082, 0.084, 0.086, 0.038);
    });

    // 4. 極簡服裝與四肢膠囊池（白、黑、淺灰、深灰、深咖、牛皮色，共 6 批；青粉絕不用於衣服）
    const pill = {};
    for (const [m, cap] of [['white', 80], ['black', 96], ['grey', 72], ['dark', 72], ['coffee', 48], ['kraft', 48]]) {
        pill[m] = makePool('軀幹肢體-' + m, cap, c => c.round(m, 0, -0.5, 0, 1, 1, 1, 0.35));
    }

    // 5. 咖啡杯（白杯白蓋＋青色杯套，2 批）與內用托盤蛋糕組（鋼托盤＋白盤奶油蛋糕＋粉紅莓果點綴，3 批）
    const cupPool = makePool('外帶內用杯', 20, c => {
        c.cyl('white', 0, 0, 0, 0.034, 0.115, 0.044, 12);
        c.cyl('cyan', 0, 0.032, 0, 0.038, 0.048, 0.043, 12);
        c.cyl('white', 0, 0.115, 0, 0.047, 0.018, 0.045, 12);
    });
    const trayPool = makePool('內用托盤蛋糕', 14, c => {
        c.round('steel', 0, 0, 0, 0.34, 0.016, 0.24, 0.04);
        c.cyl('white', 0.075, 0.016, 0, 0.072, 0.014, 0.078, 12);
        c.round('white', 0.075, 0.030, 0, 0.076, 0.044, 0.062, 0.018);
        c.round('pink', 0.075, 0.074, 0, 0.078, 0.016, 0.064, 0.018);
    });

    // 6. 單台補貨機器人（造型尺寸與 inside.js 一致，共 5 批）
    const robotPool = makePool('動態補貨機器人', 1, c => {
        for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) c.cyl('black', x, 0, z, 0.059, 0.105, 0.059, 12);
        c.round('white', 0, 0.105, 0, 0.54, 0.74, 0.54, 0.075);
        c.box('screen', 0, 0.62, 0.278, 0.34, 0.105, 0.02);
        c.round('steel', 0, 0.845, 0, 0.51, 0.035, 0.51, 0.055);
        for (const y of [0.31, 0.50]) c.box('dark', 0, y, 0.277, 0.42, 0.016, 0.014);
    });

    // 7. 2 樓清潔機器人（0.50 寬 × 0.55 深 × 0.70 高白色圓角矮箱、黑底收邊與前感應窗、上緣細青色狀態線，共 3 批）
    const cleanerPool = makePool('二樓清潔機器人', 1, c => {
        for (const x of [-0.15, 0.15]) for (const z of [-0.16, 0.16]) c.cyl('black', x, 0, z, 0.022, 0.022, 0.022, 10);
        c.round('black', 0, 0.006, 0, 0.38, 0.016, 0.40, 0.09);
        c.round('black', 0, 0.014, 0, 0.494, 0.056, 0.544, 0.137);
        c.round('white', 0, 0.068, 0, 0.50, 0.584, 0.55, 0.14);
        c.round('black', 0, 0.210, 0.105, 0.42, 0.026, 0.35, 0.10);
        c.round('black', 0, 0.650, 0, 0.490, 0.014, 0.540, 0.135);
        c.round('white', 0, 0.662, 0, 0.50, 0.034, 0.55, 0.14);
        c.round('white', 0, 0.695, 0, 0.484, 0.005, 0.534, 0.132);
    });
    const cleanerLedPool = makePool('清潔機器人狀態線', 1, c => {
        c.round('lightCyan', 0, 0.652, 0, 0.501, 0.010, 0.551, 0.1405);
    });

    const feet = makePool('腳下淡影', MAX_PEOPLE, c => c.ring('footShade', 0, 0, 0, 0, .32));
    let opacity = 1;
    const root = b.done();
    const hostScene = (floorGroup(1) || floorGroup(2) || floorGroup(3) || {}).parent;
    if (hostScene && hostScene.add) hostScene.add(root);

    /* ==================== 三、零配置的矩陣組裝與人物姿態繪製 ==================== */

    const _v = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, 'YXZ'), _s = new T.Vector3();
    const _rootM = new T.Matrix4(), _j1 = new T.Matrix4(), _j2 = new T.Matrix4(), _m = new T.Matrix4();

    function setJoint(out, parent, x, y, z, rx, ry, rz) {
        _v.set(x, y, z); _e.set(rx, ry, rz); _q.setFromEuler(_e); _s.set(1, 1, 1);
        return out.compose(_v, _q, _s).premultiply(parent);
    }
    function emitPart(pool, parent, x, y, z, rx, ry, rz, sx, sy, sz) {
        _v.set(x, y, z); _e.set(rx, ry, rz); _q.setFromEuler(_e); _s.set(sx, sy, sz);
        _m.compose(_v, _q, _s).premultiply(parent);
        pool.add(_m);
    }
    function emitWorld(pool, wx, wy, wz, ry, sc) {
        _v.set(wx, wy, wz); _e.set(0, ry, 0); _q.setFromEuler(_e); _s.setScalar(sc);
        _m.compose(_v, _q, _s);
        pool.add(_m);
    }

    // 繪製一位人物（含行走擺臂邁步、端托盤／拿杯袋、坐姿屈膝與工作微動作）
    function emitPerson(p, clock) {
        if (p.fade <= 0.01) return;
        opacity = p.fade;
        const sc = p.size;
        const sit = p.sit;
        const walk = p.walk * (1 - sit);
        const beat = p.beat;
        const bob = Math.abs(Math.sin(beat)) * 0.026 * walk;
        const ground = BASE_Y[p.floor] + (p.dh || 0) + (p.floor === 1 && p.y >= 16 ? .02 : 0);
        const wy = ground + bob;
        const wx = p.x - 8, wz = p.y - 8;
        emitWorld(feet, wx, ground + .012, wz, 0, sc);

        _v.set(wx, wy, wz); _e.set(0, p.yaw, 0); _q.setFromEuler(_e); _s.setScalar(sc);
        _rootM.compose(_v, _q, _s);

        // 骨盆與上身（坐姿時臀部底面恰貼於 0.455~0.46m 椅墊）
        const py = 0.50 + 0.025 * sit, pz = -0.025 * sit;
        emitPart(pill[p.pants], _rootM, 0, py, pz, 0, 0, 0, p.skirt ? 0.34 : 0.30, p.skirt ? 0.19 : 0.15, p.skirt ? 0.24 : 0.20);
        emitPart(pill[p.shirt], _rootM, 0, 0.74 + 0.02 * sit, -0.02 * sit, 0, 0, 0, 0.33, 0.42, 0.22);

        // 店員圍裙（與上衣外擴錯開 >= 0.012m 防閃爍）
        if (p.apron) {
            emitPart(pill[p.apron], _rootM, 0, 0.67 + 0.02 * sit, 0.098 - 0.02 * sit, 0, 0, 0, 0.25, 0.44, 0.055);
            emitPart(pill[p.apron], _rootM, 0, 0.60 + 0.02 * sit, -0.02 * sit, 0, 0, 0, 0.346, 0.074, 0.236);
        }

        // 雙腿（大腿 → 膝蓋 → 小腿＋圓頭鞋；站立鞋底恰貼 y=0，坐姿屈膝不穿地或階梯）
        for (const s of [-1, 1]) {
            const ph = Math.sin(beat) * s;
            const hipRx = sit > 0.5 ? -1.42 : ph * 0.45 * walk;
            const kneeRx = sit > 0.5 ? 1.48 : Math.max(0, -ph * 0.52 + 0.12) * walk;
            setJoint(_j1, _rootM, s * 0.084, 0.50 + 0.015 * sit, -0.02 * sit, hipRx, 0, 0);
            emitPart(pill[p.pants], _j1, 0, -0.122, 0, 0, 0, 0, 0.116, 0.255, 0.118);
            setJoint(_j2, _j1, 0, -0.245, 0, kneeRx, 0, 0);
            emitPart(pill[p.pants], _j2, 0, -0.110, 0, 0, 0, 0, 0.096, 0.220, 0.098);
            emitPart(pill[p.shoes], _j2, 0, -0.218, 0.024, 0, 0, 0, 0.108, 0.074, 0.162);
        }

        // 雙臂與小手
        const workWave = p.work ? Math.sin(clock * 3.4 + p.id) : 0;
        for (const s of [-1, 1]) {
            let armRx = -s * Math.sin(beat) * 0.36 * walk;
            let armRz = s * 0.12;
            if (p.carry === 'tray') {
                armRx = -1.08;
                armRz = -s * 0.22;
            } else if ((p.carry === 'cup' || p.carry === 'cupBag') && s === -1) {
                armRx = -1.02;
                armRz = 0.20;
            } else if (p.carry === 'cupBag' && s === 1) {
                armRx = -0.22;
                armRz = 0.18;
            } else if (p.work > 0) {
                armRx = -0.78 + s * workWave * 0.16;
                armRz = -s * 0.14;
            } else if (sit > 0.5) {
                const sip = s === -1 ? Math.max(0, Math.sin(clock * 0.9 + p.id * 2.1) - 0.55) * 0.9 : 0;
                armRx = -0.58 - sip;
                armRz = -s * 0.10;
            }
            setJoint(_j1, _rootM, s * 0.205, 0.89 + 0.02 * sit, -0.02 * sit, armRx, 0, armRz);
            emitPart(pill[p.shirt], _j1, 0, -0.135, 0, 0, 0, 0, 0.095, 0.270, 0.095);
            emitPart(handPool, _j1, 0, -0.275, 0, 0, 0, 0, 1, 1, 1);
        }

        // 頭部、髮型與烘焙師白帽
        const lookYaw = (1 - walk) * Math.sin(clock * 0.85 + p.id * 1.7) * (p.work ? 0.10 : 0.14);
        const lookPitch = p.work ? 0.14 : sit > 0.5 ? 0.08 : 0.02;
        setJoint(_j1, _rootM, 0, 0.96 + 0.02 * sit, -0.02 * sit, lookPitch, lookYaw, 0);
        emitPart(headPool, _j1, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        emitPart(hairPools[p.hair], _j1, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        if (p.bakerHat) {
            emitPart(pill.white, _j1, 0, 0.51, -0.02, -0.10, 0, 0, 0.29, 0.17, 0.29);
        }

        // 手持物品或入座後放在桌上的杯盤
        if (p.carry === 'tray') {
            emitPart(trayPool, _rootM, 0, 0.74, 0.28, 0, 0, 0, 1, 1, 1);
            emitPart(cupPool, _rootM, -0.085, 0.756, 0.28, 0, 0, 0, 1, 1, 1);
        } else if (p.carry === 'cup' || p.carry === 'cupBag') {
            emitPart(cupPool, _rootM, -0.12, 0.75, 0.24, 0, 0, 0, 1, 1, 1);
            if (p.carry === 'cupBag') {
                emitPart(pill.white, _rootM, 0.22, 0.55, 0.06, 0, 0, 0, 0.085, 0.22, 0.18);
                for (const z of [.01, .11]) emitPart(pill.black, _rootM, .22, .63, z, 0, 0, 0, .014, .085, .014);
                emitPart(pill.black, _rootM, .22, .64, .06, 0, 0, 0, .015, .015, .115);
            }
        } else if (sit > 0.5 && p.seatIdx >= 0) {
            const tb = F2_SEATS[p.seatIdx].table;
            const ty = BASE_Y[2] + tb[2];
            const a = p.yaw + PI;
            const tx = tb[0] - 8, tz = tb[1] - 8;
            emitWorld(trayPool, tx, ty, tz, a, p.fade);
            emitWorld(cupPool, tx - 0.085 * Math.cos(a), ty + 0.016, tz + 0.085 * Math.sin(a), a, p.fade);
        }
    }

    /* ==================== 四、店員、單台補貨機器人與客人狀態機 ==================== */

    // 平滑角度插值
    function turnToward(cur, target, rate) {
        let d = (target - cur) % (PI * 2);
        if (d > PI) d -= PI * 2;
        if (d < -PI) d += PI * 2;
        return Math.abs(d) <= rate ? target : cur + Math.sign(d) * rate;
    }

    // 外觀樣板（全用黑白灰咖牛皮極簡色系）
    const OUTFITS = [
        { hair: 0, shirt: 'white', pants: 'black', shoes: 'black', skirt: 1, size: 0.98 },
        { hair: 1, shirt: 'grey', pants: 'dark', shoes: 'black', skirt: 0, size: 1.02 },
        { hair: 2, shirt: 'kraft', pants: 'black', shoes: 'white', skirt: 0, size: 0.97 },
        { hair: 3, shirt: 'dark', pants: 'grey', shoes: 'white', skirt: 0, size: 1.03 },
        { hair: 2, shirt: 'white', pants: 'grey', shoes: 'white', skirt: 1, size: 0.96 },
        { hair: 1, shirt: 'black', pants: 'kraft', shoes: 'black', skirt: 0, size: 1.01 },
        { hair: 0, shirt: 'grey', pants: 'black', shoes: 'white', skirt: 0, size: 0.99 },
        { hair: 3, shirt: 'white', pants: 'dark', shoes: 'black', skirt: 0, size: 1.02 },
        { hair: 2, shirt: 'coffee', pants: 'white', shoes: 'black', skirt: 1, size: 0.97 },
        { hair: 1, shirt: 'kraft', pants: 'dark', shoes: 'white', skirt: 0, size: 1.00 }
    ];

    // 1 樓女店員與 3 樓男店員
    const barista = {
        id: 1, floor: 1, x: 6.40, y: 7.52, dh: 0, yaw: 0, fade: 1, size: 0.98,
        hair: 0, shirt: 'white', pants: 'black', shoes: 'white', apron: 'black', skirt: 0, bakerHat: 0,
        spotIdx: 0, timer: 3.5, walk: 0, beat: 0, sit: 0, work: 1, carry: ''
    };
    const baker = {
        id: 2, floor: 3, x: 11.88, y: 10.20, dh: 0, yaw: Q, fade: 1, size: 1.03,
        hair: 1, shirt: 'white', pants: 'dark', shoes: 'black', apron: 'coffee', skirt: 0, bakerHat: 1,
        nodeIdx: 0, timer: 4.0, walk: 0, beat: 0, sit: 0, work: 1, carry: ''
    };

    /* 電梯：門全關才會動，到樓才開門；沒人叫車就回一樓待命。level 用樓層小數，open 0～1 */
    const liftY = lv => lv <= 2 ? (lv - 1) * 5.5 : 5.5 + (lv - 2) * 4.7;
    function makeLift(level, home) {
        return { level, open: 0, up: { 1: false, 2: false, 3: false }, down: { 1: false, 2: false, 3: false }, target: level, home, linger: 0, idle: 0, lock: null };
    }
    function runLift(e, dt, calls, hold) {
        const here = Math.abs(e.level - e.target) < 1e-6; if (here) e.level = e.target;
        if (!here) {                                        // 移動中，門一定是關的
            const step = dt / 2.2;
            e.level = Math.abs(e.target - e.level) <= step ? e.target : e.level + Math.sign(e.target - e.level) * step;
            return;
        }
        const wantOpen = hold || calls.has(e.level);
        if (wantOpen) { e.linger = 1; e.idle = 0; }
        if (wantOpen || (e.open > 0 && (e.linger -= dt) > 0)) { e.open = Math.min(1, e.open + dt / .7); return; }
        if (e.open > 0) { e.open = Math.max(0, e.open - dt / .7); return; }
        const next = [...calls].sort((a, b2) => Math.abs(a - e.level) - Math.abs(b2 - e.level))[0];
        if (next) e.target = next;
        else if ((e.idle += dt) > 3) e.target = e.home;
    }
    const lift = makeLift(1, 1), staffLift = makeLift(3, 3);
    const live = { people: Array.from({ length: MAX_PEOPLE + 4 }, () => ({ floor: 1, x: 0, y: 0 })), count: 0, lift, staff: staffLift };
    const CARGO = [14.50, 1.90];                            // 機器人在員工梯內的位置

    // 單台補貨機器人狀態（3 樓裝貨開始，隨即搭員工電梯下 1 樓卸貨再回 3 樓充電）
    const robot = {
        floor: 3, x: 13.295, y: 5.975, yaw: PI, fade: 1, loaded: true,
        phase: 'loading3F', path: null, wp: 0, timer: 2.2, inLift: false, boarding: false
    };

    function startRobotPath(pts, nextPhase) {
        robot.path = pts;
        robot.wp = 1;
        robot.x = pts[0][0];
        robot.y = pts[0][1];
        robot.nextPhase = nextPhase;
        robot.phase = 'move';
    }

    function updateRobot(dt, isOpen) {
        if (!isOpen) {
            robot.floor = 3; robot.x = 15.255; robot.y = 4.775; robot.yaw = -Q;
            robot.fade = 1; robot.loaded = false; robot.inLift = false;
            robot.phase = 'charging3F'; robot.timer = 3.0; robot.boarding = false;
            Object.assign(staffLift, { level: 3, target: 3, open: 0, linger: 0 });
            return;
        }
        const spd = 1.05, calls = new Set();
        if (robot.phase === 'enterLiftTo1F') calls.add(3);
        else if (robot.phase === 'enterLiftTo3F' || robot.phase === 'ridingTo1F') calls.add(1);
        else if (robot.phase === 'ridingTo3F') calls.add(3);
        if (robot.boarding && robot.y > 3.6 && robot.path && robot.path[0] === CARGO) robot.boarding = false;
        runLift(staffLift, dt, calls, !!robot.boarding);
        if (robot.phase === 'charging3F') {
            robot.yaw = turnToward(robot.yaw, -Q, dt * 4);
            if ((robot.timer -= dt) <= 0) startRobotPath(ROBOT_PATHS.chargeToLoad3F, 'loading3F');
        } else if (robot.phase === 'loading3F') {
            robot.yaw = turnToward(robot.yaw, PI, dt * 4);
            robot.timer -= dt;
            if (robot.timer < 1.8) robot.loaded = true;
            if (robot.timer <= 0) startRobotPath(ROBOT_PATHS.loadToLift3F, 'enterLiftTo1F');
        } else if (robot.phase === 'enterLiftTo1F' || robot.phase === 'enterLiftTo3F') {
            robot.yaw = turnToward(robot.yaw, PI, dt * 5);      // 門前叫車，門全開才進去
            const to = robot.phase === 'enterLiftTo1F' ? 'ridingTo1F' : 'ridingTo3F';
            if (staffLift.level === robot.floor && staffLift.open >= 1) { startRobotPath([[14.50, 3.68], CARGO], to); robot.boarding = true; }
        } else if (robot.phase === 'ridingTo1F' || robot.phase === 'ridingTo3F') {
            const to = robot.phase === 'ridingTo1F' ? 1 : 3;
            robot.inLift = true; robot.boarding = false;
            if (staffLift.level === to && staffLift.open >= 1) {
                robot.floor = to; robot.inLift = false; robot.boarding = true;
                startRobotPath([CARGO, ...(to === 1 ? ROBOT_PATHS.liftToBar1F : ROBOT_PATHS.liftToCharge3F)], to === 1 ? 'unloading1F' : 'charging3F');
            }
        } else if (robot.phase === 'unloading1F') {
            robot.yaw = turnToward(robot.yaw, -Q, dt * 4);
            robot.timer -= dt;
            if (robot.timer < 2.2) robot.loaded = false;
            if (robot.timer <= 0) startRobotPath(ROBOT_PATHS.barToLift1F, 'enterLiftTo3F');
        } else if (robot.phase === 'move') {
            const tgt = robot.path[robot.wp];
            const dx = tgt[0] - robot.x, dy = tgt[1] - robot.y, dist = Math.hypot(dx, dy);
            if (dist > 0.001) robot.yaw = turnToward(robot.yaw, Math.atan2(dx, dy), dt * 6);
            if (dist <= spd * dt) {
                robot.x = tgt[0]; robot.y = tgt[1]; robot.wp++;
                if (robot.wp >= robot.path.length) {
                    robot.phase = robot.nextPhase;
                    robot.timer = robot.phase === 'charging3F' ? 6.0 : robot.phase === 'loading3F' ? 4.2 : 5.0;
                }
            } else {
                robot.x += (dx / dist) * spd * dt;
                robot.y += (dy / dist) * spd * dt;
            }
        }
    }

    // 2 樓清潔機器人狀態（僅在 2 樓主走道巡迴，速度 0.35m/s，前方 1.2m 有客人停讓，停滿 12 秒原路退回）
    const CLEANER_SPEED = 0.35;
    const CLEANER_REST = 15.0;
    const cleaner = {
        floor: 2, x: CLEANER_DOCK[0], y: CLEANER_DOCK[1], yaw: 0,
        phase: 'charging', wp: 0, timer: 1.5, waitTimer: 0,
        extraAfterHoursLap: false, afterHoursDone: false
    };

    function dockCleaner(restTime, snapYaw) {
        cleaner.x = CLEANER_DOCK[0];
        cleaner.y = CLEANER_DOCK[1];
        if (snapYaw) cleaner.yaw = 0;
        cleaner.phase = 'charging';
        cleaner.wp = 0;
        cleaner.waitTimer = 0;
        cleaner.timer = restTime !== undefined ? restTime : CLEANER_REST;
    }

    // 偵測行進方向前方 1.2m 走道範圍內是否有非入座客人（入座客人位於走道外椅位，不誤觸停機）
    function cleanerBlocked(ux, uy) {
        for (let i = 0; i < guests.length; i++) {
            const g = guests[i];
            if (!g.active || g.inLift || g.floor !== 2) continue;
            if (g.state === 'seated2F' || g.state === 'sitDown2F') continue;
            const dx = g.x - cleaner.x, dy = g.y - cleaner.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 1.44) continue;
            const along = dx * ux + dy * uy;
            if (along < -0.18) continue;
            const lat = Math.abs(dx * uy - dy * ux);
            if ((along >= 0 && lat <= 0.40) || d2 < 0.16) return true;
        }
        return false;
    }

    function updateCleaner(dt, isOpen) {
        if (cleaner.phase === 'charging') {
            cleaner.x = CLEANER_DOCK[0];
            cleaner.y = CLEANER_DOCK[1];
            cleaner.yaw = turnToward(cleaner.yaw, 0, dt * 4.5);
            if (!isOpen && cleaner.afterHoursDone) return;
            if ((cleaner.timer -= dt) <= 0) {
                cleaner.phase = 'patrol';
                cleaner.wp = 1;
                cleaner.waitTimer = 0;
            }
            return;
        }

        const retreating = cleaner.phase === 'retreat';
        const tgt = CLEANER_ROUTE[cleaner.wp];
        const dx = tgt[0] - cleaner.x, dy = tgt[1] - cleaner.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 0.0001) {
            if (!retreating) {
                cleaner.wp++;
                if (cleaner.wp >= CLEANER_ROUTE.length) {
                    if (!isOpen && cleaner.extraAfterHoursLap) {
                        cleaner.extraAfterHoursLap = false;
                        dockCleaner(2.0, false);
                    } else {
                        if (!isOpen) cleaner.afterHoursDone = true;
                        dockCleaner(CLEANER_REST, false);
                    }
                }
            } else {
                cleaner.wp--;
                if (cleaner.wp < 0) {
                    if (!isOpen && !cleaner.extraAfterHoursLap) cleaner.afterHoursDone = true;
                    dockCleaner(10.0, false);
                }
            }
            return;
        }

        const ux = dx / dist, uy = dy / dist;
        if (isOpen && cleanerBlocked(ux, uy)) {
            cleaner.waitTimer += dt;
            if (cleaner.waitTimer >= 12.0) {
                cleaner.waitTimer = 0;
                if (!retreating) {
                    cleaner.phase = 'retreat';
                    cleaner.wp = Math.max(0, cleaner.wp - 1);
                } else {
                    cleaner.phase = 'patrol';
                    cleaner.wp = Math.min(CLEANER_ROUTE.length - 1, cleaner.wp + 1);
                }
            }
            return;
        }

        cleaner.waitTimer = Math.max(0, cleaner.waitTimer - dt * 2);
        // 南側橫走道 (y=12.65, x=4.15..11.85) 退回時維持平行直線倒退，確保與桌邊及玻璃皆 >=0.20m
        if (retreating && cleaner.y > 12.50 && cleaner.x > 4.15 && cleaner.x < 11.85) {
            cleaner.yaw = turnToward(cleaner.yaw, Math.sin(cleaner.yaw) >= 0 ? Q : -Q, dt * 4.5);
        } else {
            cleaner.yaw = turnToward(cleaner.yaw, Math.atan2(dx, dy), dt * 4.5);
        }

        const stepDist = CLEANER_SPEED * dt;
        if (dist <= stepDist) {
            cleaner.x = tgt[0];
            cleaner.y = tgt[1];
            if (!retreating) {
                cleaner.wp++;
                if (cleaner.wp >= CLEANER_ROUTE.length) {
                    if (!isOpen && cleaner.extraAfterHoursLap) {
                        cleaner.extraAfterHoursLap = false;
                        dockCleaner(2.0, false);
                    } else {
                        if (!isOpen) cleaner.afterHoursDone = true;
                        dockCleaner(CLEANER_REST, false);
                    }
                }
            } else {
                cleaner.wp--;
                if (cleaner.wp < 0) {
                    if (!isOpen && !cleaner.extraAfterHoursLap) cleaner.afterHoursDone = true;
                    dockCleaner(10.0, false);
                }
            }
        } else {
            cleaner.x += ux * stepDist;
            cleaner.y += uy * stepDist;
        }
    }

    function updateBarista(dt) {
        const tgt = BARISTA_1F_SPOTS[barista.spotIdx];
        const dx = tgt[0] - barista.x, dy = tgt[1] - barista.y, dist = Math.hypot(dx, dy);
        if (dist > 0.03) {
            barista.work = 0;
            barista.walk = Math.min(1, barista.walk + dt * 6);
            barista.beat += dt * 7.2;
            barista.yaw = turnToward(barista.yaw, Math.atan2(dx, dy), dt * 7);
            const step = Math.min(dist, 0.95 * dt);
            barista.x += (dx / dist) * step;
            barista.y += (dy / dist) * step;
        } else {
            barista.x = tgt[0]; barista.y = tgt[1];
            barista.walk = Math.max(0, barista.walk - dt * 6);
            barista.yaw = turnToward(barista.yaw, tgt[2], dt * 6);
            barista.work = 1;
            if ((barista.timer -= dt) <= 0) {
                barista.spotIdx = (barista.spotIdx + 1) % BARISTA_1F_SPOTS.length;
                barista.timer = BARISTA_1F_SPOTS[barista.spotIdx][3];
            }
        }
    }

    function updateBaker(dt) {
        const tgt = BAKER_3F_ROUTE[baker.nodeIdx];
        const dx = tgt[0] - baker.x, dy = tgt[1] - baker.y, dist = Math.hypot(dx, dy);
        if (dist > 0.03) {
            baker.work = 0;
            baker.walk = Math.min(1, baker.walk + dt * 6);
            baker.beat += dt * 7.4;
            baker.yaw = turnToward(baker.yaw, Math.atan2(dx, dy), dt * 7);
            const step = Math.min(dist, 1.08 * dt);
            baker.x += (dx / dist) * step;
            baker.y += (dy / dist) * step;
            if (dist <= step + 0.01 && !tgt[3]) {
                baker.nodeIdx = (baker.nodeIdx + 1) % BAKER_3F_ROUTE.length;
                baker.timer = BAKER_3F_ROUTE[baker.nodeIdx][3] || 0;
            }
        } else {
            baker.x = tgt[0]; baker.y = tgt[1];
            baker.walk = Math.max(0, baker.walk - dt * 6);
            if (tgt[3] > 0) {
                baker.yaw = turnToward(baker.yaw, tgt[2], dt * 6);
                baker.work = 1;
                if ((baker.timer -= dt) <= 0) {
                    baker.nodeIdx = (baker.nodeIdx + 1) % BAKER_3F_ROUTE.length;
                    baker.timer = BAKER_3F_ROUTE[baker.nodeIdx][3] || 0;
                }
            } else {
                baker.nodeIdx = (baker.nodeIdx + 1) % BAKER_3F_ROUTE.length;
                baker.timer = BAKER_3F_ROUTE[baker.nodeIdx][3] || 0;
            }
        }
    }

    /* ==================== 五、客人池（最多 14 位，涵蓋 1 樓逛商品結帳外帶與 2 樓三種座位回收下樓） ==================== */

    let seed = 10509;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    const guests = Array.from({ length: MAX_GUESTS }, (_, i) => {
        const look = OUTFITS[i % OUTFITS.length];
        return Object.assign({
            id: 10 + i, active: false, floor: 1, x: 8.3, y: 15.5, dh: 0, yaw: PI, fade: 0,
            walk: 0, beat: i * 1.3, sit: 0, work: 0, carry: '', speed: 1.05 + (i % 4) * 0.06,
            state: 'idle', path: null, wp: 0, timer: 0, tourIdx: 0, stepIdx: 0,
            qSlot: -1, wSlot: -1, seatIdx: -1, retSlot: -1, liftSlot: -1, carSlot: -1, dest: 0, inLift: false
        }, look);
    });

    function freeGuestReservations(g) {
        if (lift.lock === g) lift.lock = null;
        g.liftSlot = g.carSlot = -1; g.dest = 0; g.inLift = false;
        if (g.qSlot >= 0 && F1_QUEUE[g.qSlot].taken === g.id) F1_QUEUE[g.qSlot].taken = -1;
        if (g.wSlot >= 0 && F1_WAIT[g.wSlot].taken === g.id) F1_WAIT[g.wSlot].taken = -1;
        if (g.seatIdx >= 0 && F2_SEATS[g.seatIdx].taken === g.id) F2_SEATS[g.seatIdx].taken = -1;
        if (g.retSlot >= 0 && F2_RETURN_SLOTS[g.retSlot].taken === g.id) F2_RETURN_SLOTS[g.retSlot].taken = -1;
        g.qSlot = g.wSlot = g.seatIdx = g.retSlot = -1;
    }

    // 優先挑選目前人數最少的座位類別（階梯座／長桌／雙人桌），讓三類座位都有人坐
    function reserveBalancedSeat2F(gid) {
        const counts = { step: 0, long: 0, pair: 0 };
        const free = { step: [], long: [], pair: [] };
        for (let i = 0; i < F2_SEATS.length; i++) {
            const s = F2_SEATS[i];
            if (s.taken >= 0) counts[s.kind]++;
            else free[s.kind].push(i);
        }
        const kinds = ['step', 'long', 'pair'].filter(k2 => free[k2].length > 0)
            .sort((a, b2) => counts[a] - counts[b2]);
        if (!kinds.length) return -1;
        const list = free[kinds[0]];
        const pick = list[Math.floor(rnd() * list.length)];
        F2_SEATS[pick].taken = gid;
        return pick;
    }

    function setGuestPath(g, pts, nextState) {
        g.path = pts;
        g.wp = 0;
        g.state = 'walk';
        g.nextState = nextState;
    }

    // 走道交會時先到者先走，後到者停步。
    const crossing = p => p.nextState === 'browsing' && p.tourIdx === 2 && p.y >= 12 && p.y <= 12.8;
    function blocked(g, x, y) {
        for (const o of guests) {
            if (o === g || !o.active || o.inLift || o.floor !== g.floor) continue;
            const dx = x - o.x, dy = y - o.y;
            if (g.floor === 1 && o.state === 'walk') {
                // 拿餐與電梯兩股離店人流，進入匯流點前先讓行。
                if (g.nextState === 'despawn' && o.nextState === 'despawn' &&
                    Math.max(Math.abs(g.x-5.05), Math.abs(g.y-11.55)) > .68 &&
                    Math.max(Math.abs(x-5.05), Math.abs(y-11.55)) <= .68 &&
                    Math.max(Math.abs(o.x-5.05), Math.abs(o.y-11.55)) <= .68) return true;
                // 左區逛街橫越出店線，先進入交叉口者優先。
                if (crossing(g) && Math.abs(g.x-7.3) > .7 && Math.abs(x-7.3) <= .7 &&
                    o.nextState === 'despawn' && o.x > 6.55 && o.y < 13.28) return true;
                if (g.nextState === 'despawn' && g.x <= 6.55 && x > 6.55 && crossing(o) && Math.abs(o.x-7.3) <= .7) return true;
            }
            if (dx * dx + dy * dy < .46 ** 2) return true;
        }
        return false;
    }

    function spawnEnteringGuest(g) {
        freeGuestReservations(g);
        const look = OUTFITS[Math.floor(rnd() * OUTFITS.length)];
        Object.assign(g, look);
        g.active = true; g.floor = 1; g.inLift = false;
        g.x = F1_ENTRY[0][0]; g.y = F1_ENTRY[0][1]; g.dh = 0;
        g.timer = 0; g.yaw = PI; g.fade = 1; g.walk = 0; g.sit = 0; g.carry = '';
        g.tourIdx = Math.floor(rnd() * F1_BROWSE_TOURS.length);
        if (g.tourIdx === 2 && guests.some(o => o !== g && o.active && o.floor === 1 && o.tourIdx === 2)) g.tourIdx = 0;
        g.stepIdx = 0;
        setGuestPath(g, [F1_ENTRY[1]], 'startBrowse');
    }

    // 開場預先配置場內客人，使 calm 靜止模式與剛載入首幀時 1、2 樓皆有自然生動的營業畫面
    function seedInitialGuests() {
        // 2 樓預置 7 位客人（階梯座 2 位、三張長桌 3 位、左右雙人桌 2 位）
        const presetSeats = [1, 6, 8, 11, 14, 18, 19];
        for (let k2 = 0; k2 < presetSeats.length; k2++) {
            const g = guests[k2], si = presetSeats[k2], s = F2_SEATS[si];
            s.taken = g.id;
            g.active = true; g.floor = 2; g.seatIdx = si; g.inLift = false;
            g.x = s.pos[0]; g.y = s.pos[1]; g.dh = s.pos[2];
            g.yaw = s.yaw; g.fade = 1; g.sit = 1; g.walk = 0; g.carry = '';
            g.state = 'seated2F'; g.timer = 12 + k2 * 9;
        }
        // 1 樓預置 5 位客人（3 位逛麵包／伴手禮／蛋糕櫃、1 位結帳、1 位等候拿餐）
        const f1Init = [
            { x: 12.55, y: 12.72, yaw: 0, state: 'browsing', tour: 0, step: 0, t: 2.2 },
            { x: 3.45, y: 12.75, yaw: 0, state: 'browsing', tour: 2, step: 0, t: 2.8 },
            { x: 9.35, y: 9.45, yaw: PI, state: 'browsing', tour: 1, step: 1, t: 1.8 },
            { x: 6.40, y: 9.35, yaw: PI, state: 'atCheckout', q: 0, t: 2.4 },
            { x: 5.95, y: 10.60, yaw: PI, state: 'waitingDrink', w: 0, t: 1.9 }
        ];
        for (let j = 0; j < f1Init.length; j++) {
            const g = guests[presetSeats.length + j], st = f1Init[j];
            g.active = true; g.floor = 1; g.inLift = false; g.nextState = '';
            g.x = st.x; g.y = st.y; g.dh = 0; g.yaw = st.yaw;
            g.fade = 1; g.sit = 0; g.walk = 0; g.carry = '';
            g.tourIdx = st.tour || 0; g.stepIdx = st.step || 0;
            g.state = st.state; g.timer = st.t;
            if (st.q !== undefined) { g.qSlot = st.q; F1_QUEUE[st.q].taken = g.id; }
            if (st.w !== undefined) { g.wSlot = st.w; F1_WAIT[st.w].taken = g.id; }
        }
    }
    seedInitialGuests();

    // 階梯座與回收區共用窄道，上一人走完才放行，等候時留在座位或電梯內。
    function hallBusy(g) {
        return guests.some(o => o !== g && o.active && o.floor === 2 && !o.inLift && o.state !== 'seated2F' &&
            o.state !== 'waitLift' && o.nextState !== 'riding');
    }
    const riders = () => guests.filter(o => o.active && o.carSlot >= 0);
    // 走去等電梯：選最前面的空位
    function goWaitLift(g, dest, lead) {
        const used = guests.filter(o => o.active && o !== g && o.floor === g.floor).map(o => o.liftSlot);
        g.liftSlot = Math.max(0, [0, 1, 2].findIndex(i => !used.includes(i)));
        g.dest = dest;
        setGuestPath(g, [...lead, LIFT_WAIT[g.liftSlot]], 'waitLift');
    }
    function updateLift(dt) {
        const calls = new Set(), inCar = riders(), L = lift.lock;
        for (const f of [1, 2]) lift.up[f] = lift.down[f] = false;
        for (const g of guests) if (g.active && g.state === 'waitLift') {
            lift[g.dest > g.floor ? 'up' : 'down'][g.floor] = true;
            if (inCar.length < LIFT_CAR.length) calls.add(g.floor);
        }
        for (const g of inCar) if (g.inLift) calls.add(g.dest);
        // 走出門口就放開，下一位才動
        if (L && (!L.active || (L.carSlot < 0 && L.y >= 5.9))) lift.lock = null;
        runLift(lift, dt, calls, !!lift.lock);
        for (const g of inCar) if (g.inLift) {
            g.floor = Math.round(lift.level); g.dh = liftY(lift.level) - BASE_Y[g.floor];
        }
    }
    // 已搭梯或拿到內用托盤的客人也算預約，避免同時補兩次。
    function upstairs() {
        let n = 0;
        for (const g of guests) if (g.active && (g.floor === 2 || g.seatIdx >= 0)) n++;
        return n;
    }
    // 只看一樓很久再切回來，先在剛顯示的空位補足底數，之後一律從電梯進場。
    let shown2 = false;
    function restoreDiningRoom() {
        let n = upstairs();
        for (const g of guests) {
            if (n >= 7) break;
            if (g.active) continue;
            const si = reserveBalancedSeat2F(g.id);
            if (si < 0) break;
            const seat = F2_SEATS[si];
            if (blocked({floor:2}, seat.pos[0], seat.pos[1])) {
                seat.taken = -1;
                continue;
            }
            Object.assign(g, {active:true, floor:2, inLift:false, seatIdx:si, state:'seated2F',
                x:seat.pos[0], y:seat.pos[1], dh:seat.pos[2], yaw:seat.yaw, walk:0, sit:1,
                fade:1, carry:'', timer:12+n*9});
            n++;
        }
    }
    let liftTimer = 0;
    let spawnTimer = 1.6;
    let wasOpen = true;

    function updateGuest(g, dt, vis2) {
        {
            g.fade = g.floor === 1 && g.nextState === 'despawn' ?
                Math.min(1, Math.max(0, (21.75 - g.y) / 1.5)) : Math.min(1, g.fade + dt * 6);
        }

        if (g.state === 'walk') {
            const tgt = g.path[g.wp];
            const dx = tgt[0] - g.x, dy = tgt[1] - g.y, dist = Math.hypot(dx, dy);
            const tz = tgt.length > 2 ? tgt[2] : 0;
            g.sit = Math.max(0, g.sit - dt * 6);
            const advance = Math.min(1, dt * g.speed / (dist || 1));
            if (blocked(g, g.x + dx * advance, g.y + dy * advance)) { g.walk = 0; return; }
            if (dist > 0.001) {
                const spd = g.speed;
                g.walk = Math.min(1, g.walk + dt * 6);
                g.beat += dt * spd * 6.4;
                g.yaw = turnToward(g.yaw, Math.atan2(dx, dy), dt * 8);
                const step = Math.min(dist, spd * dt);
                g.x += (dx / dist) * step;
                g.y += (dy / dist) * step;
                g.dh += (tz - g.dh) * Math.min(1, step / Math.max(0.05, dist));
            } else {
                g.x = tgt[0]; g.y = tgt[1]; g.dh = tz;
                g.wp++;
                if (g.wp >= g.path.length) {
                    g.walk = 0;
                    g.state = g.nextState;
                }
            }
            return;
        }

        g.walk = Math.max(0, g.walk - dt * 6);

        if (g.state === 'startBrowse') {
            const st = F1_BROWSE_TOURS[g.tourIdx][0];
            setGuestPath(g, st.path, 'browsing');
        } else if (g.state === 'browsing') {
            const tour = F1_BROWSE_TOURS[g.tourIdx], st = tour[g.stepIdx];
            if (g.timer <= 0) g.timer = st.wait;
            g.yaw = turnToward(g.yaw, st.yaw, dt * 6);
            g.timer -= dt;
            if (g.timer <= 0) {
                g.stepIdx++;
                if (g.stepIdx < tour.length) {
                    setGuestPath(g, tour[g.stepIdx].path, 'browsing');
                } else {
                    g.state = 'seekQueue';
                }
            }
        } else if (g.state === 'seekQueue') {
            // 尋找最前面的可用結帳排隊位
            let pick = -1;
            for (let i = F1_QUEUE.length - 1; i >= 0; i--) {
                if (F1_QUEUE[i].taken >= 0) break;
                pick = i;
            }
            if (pick >= 0 && !guests.some(o => o !== g && o.active && o.floor === 1 &&
                o.qSlot >= 0 && o.x > 8.35)) {
                F1_QUEUE[pick].taken = g.id;
                g.qSlot = pick;
                setGuestPath(g, [F1_QUEUE[pick].pos], pick === 0 ? 'arriveCheckout' : 'inQueue');
            } else {
                g.yaw = turnToward(g.yaw, PI, dt * 4);
            }
        } else if (g.state === 'inQueue') {
            g.yaw = turnToward(g.yaw, F1_QUEUE[g.qSlot].yaw, dt * 5);
            const front = g.qSlot - 1;
            if (front >= 0 && F1_QUEUE[front].taken < 0) {
                F1_QUEUE[g.qSlot].taken = -1;
                F1_QUEUE[front].taken = g.id;
                g.qSlot = front;
                setGuestPath(g, [F1_QUEUE[front].pos], front === 0 ? 'arriveCheckout' : 'inQueue');
            }
        } else if (g.state === 'arriveCheckout') {
            g.timer = 2.6 + rnd() * 1.2;
            g.state = 'atCheckout';
        } else if (g.state === 'atCheckout') {
            g.yaw = turnToward(g.yaw, PI, dt * 6);
            if ((g.timer -= dt) <= 0) {
                if (guests.some(o => o.active && o !== g && o.floor === 1 &&
                    (o.wSlot >= 0 || o.state === 'atPickup' || (o.state === 'walk' && o.nextState === 'atPickup')))) return;
                let wPick = -1;
                for (let i = 0; i < F1_WAIT.length; i++) {
                    if (F1_WAIT[i].taken < 0) { wPick = i; break; }
                }
                if (wPick >= 0) {
                    if (g.qSlot >= 0) { F1_QUEUE[g.qSlot].taken = -1; g.qSlot = -1; }
                    F1_WAIT[wPick].taken = g.id;
                    g.wSlot = wPick;
                    setGuestPath(g, [F1_WAIT[wPick].pos], 'arriveWait');
                }
            }
        } else if (g.state === 'arriveWait') {
            g.timer = 2.4 + rnd() * 1.6;
            g.state = 'waitingDrink';
        } else if (g.state === 'waitingDrink') {
            g.yaw = turnToward(g.yaw, F1_WAIT[g.wSlot].yaw, dt * 5);
            if ((g.timer -= dt) <= 0) {
                if (g.wSlot >= 0) { F1_WAIT[g.wSlot].taken = -1; g.wSlot = -1; }
                setGuestPath(g, [F1_PICKUP], 'atPickup');
                g.timer = 1.1;
            }
        } else if (g.state === 'atPickup') {
            g.yaw = turnToward(g.yaw, PI, dt * 6);
            if ((g.timer -= dt) <= 0) {
                // 2 樓可見且有空位時約 60% 客人端托盤搭客梯上 2 樓內用，其餘拿外帶杯／紙袋離開
                const wantUp = vis2 && upstairs() < 9 && rnd() < .62;
                const si = wantUp ? reserveBalancedSeat2F(g.id) : -1;
                if (si >= 0) {
                    g.seatIdx = si;
                    g.carry = 'tray';
                    goWaitLift(g, 2, F1_TO_LIFT);
                } else {
                    g.carry = rnd() < 0.5 ? 'cupBag' : 'cup';
                    setGuestPath(g, F1_EXIT_TAKEOUT, 'despawn');
                }
            }
        } else if (g.state === 'waitLift') {
            g.yaw = turnToward(g.yaw, -2.5, dt * 5);
            const inCar = riders();
            // 先出後進：車裡有人要在這層下，就等他們出來
            if (!lift.lock && lift.level === g.floor && lift.open >= 1 && inCar.length < LIFT_CAR.length &&
                !inCar.some(o => o.dest === g.floor) &&
                !guests.some(o => o.active && o !== g && o.state === 'waitLift' && o.floor === g.floor && o.liftSlot < g.liftSlot)) {
                lift.lock = g; g.liftSlot = -1;
                g.carSlot = inCar.some(o => o.carSlot === 0) ? 1 : 0;
                setGuestPath(g, [[1.45, 5.95], [1.45, 5.00], [LIFT_CAR[g.carSlot], 4.30]], 'riding');
            }
        } else if (g.state === 'riding') {
            if (!g.inLift) { g.inLift = true; if (lift.lock === g) lift.lock = null; }
            g.yaw = turnToward(g.yaw, 0, dt * 5);
            if (!lift.lock && lift.level === g.dest && lift.open >= 1 && !(g.dest === 2 && hallBusy(g))) {
                lift.lock = g; g.inLift = false; g.carSlot = -1; g.dh = 0; g.floor = g.dest; g.dest = 0;
                const out = [[1.45, 5.00], [1.45, 5.95]];
                if (g.floor === 2) setGuestPath(g, [...out, ...F2_LIFT_TO_HALL.slice(1), ...F2_SEATS[g.seatIdx].toSeat], 'sitDown2F');
                else setGuestPath(g, [...out, ...F1_LIFT_TO_EXIT.slice(1)], 'despawn');
            }
        } else if (g.state === 'sitDown2F') {
            g.carry = '';
            g.sit = 1;
            g.yaw = F2_SEATS[g.seatIdx].yaw;
            g.timer = 40 + rnd() * 35;
            g.state = 'seated2F';
        } else if (g.state === 'seated2F') {
            g.sit = 1;
            g.yaw = F2_SEATS[g.seatIdx].yaw;
            if ((g.timer -= dt) <= 0) {
                // 依用餐結束時間輪流離席，避免編號靠後的客人一直等。
                if (hallBusy(g) || guests.some(o => o.active && ((o.inLift && o.dest === 2) ||
                    (o.state === 'seated2F' && o.timer < g.timer)))) return;
                let rPick = -1;
                for (let i = 0; i < F2_RETURN_SLOTS.length; i++) {
                    if (F2_RETURN_SLOTS[i].taken < 0) { rPick = i; break; }
                }
                if (rPick >= 0) {
                    const seat = F2_SEATS[g.seatIdx];
                    seat.taken = -1; g.seatIdx = -1;
                    F2_RETURN_SLOTS[rPick].taken = g.id; g.retSlot = rPick;
                    const rs = F2_RETURN_SLOTS[rPick];
                    g.sit = 0; g.carry = 'tray';
                    setGuestPath(g, [...seat.fromSeat, [rs.hallX, 8.48, 0], rs.pos], 'atReturn2F');
                    g.timer = 1.6;
                } else {
                    g.timer = 1.5;
                }
            }
        } else if (g.state === 'atReturn2F') {
            g.yaw = turnToward(g.yaw, PI, dt * 6);
            g.timer -= dt;
            if (g.timer < 0.7) g.carry = ''; // 將杯盤放到回收檯上
            if (g.timer <= 0) {
                const rx = F2_RETURN_SLOTS[g.retSlot].hallX;
                F2_RETURN_SLOTS[g.retSlot].taken = -1; g.retSlot = -1;
                goWaitLift(g, 1, [[rx + .55, 7.25], [rx + .55, 9.06], ...F2_HALL_TO_LIFT]);
            }
        } else if (g.state === 'despawn') {
            freeGuestReservations(g);
            g.active = false; g.fade = 0; g.carry = '';
        }
    }

    function clearAllGuests() {
        for (let i = 0; i < guests.length; i++) {
            freeGuestReservations(guests[i]);
            guests[i].active = false;
            guests[i].fade = 0;
            guests[i].carry = '';
        }
        Object.assign(lift, { level: 1, target: 1, open: 0, linger: 0, lock: null });
    }

    /* ==================== 六、每幀更新與樓層可見度裁剪 ==================== */

    let clock = 0;

    function resolveVisible(info) {
        const fv = info && info.floor;
        if (fv === 'B1' || fv === 'park' || fv === 0 || fv === '0') {
            return { 1: false, 2: false, 3: false };
        }
        const f1 = floorGroup(1), f2 = floorGroup(2), f3 = floorGroup(3);
        let v1 = f1 ? f1.visible !== false : true;
        let v2 = f2 ? f2.visible !== false : true;
        let v3 = f3 ? f3.visible !== false : true;
        if (fv === 1 || fv === '1' || fv === 'F1') { v2 = false; v3 = false; }
        else if (fv === 2 || fv === '2' || fv === 'F2') { v3 = false; }
        return { 1: v1, 2: v2, 3: v3 };
    }

    function update(dt, info) {
        const st = info || {};
        const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
        const isOpen = st.open !== undefined ? !!st.open : (st.hour !== undefined ? (st.hour >= 6 && st.hour < 22) : true);
        const isCalm = st.calm !== undefined ? !!st.calm : calmDefault;
        const vis = resolveVisible(st);

        if (!vis[1] && !vis[2] && !vis[3]) {
            root.visible = false;
            return;
        }
        root.visible = true;
        if (!isCalm) clock += step;

        // 打烊時清空所有客人，清潔機器人可再掃一圈後回充電位；重新開門時在場內補回初始客人並持續從大門進客
        if (!isOpen) {
            if (wasOpen) {
                clearAllGuests();
                cleaner.afterHoursDone = false;
                if (cleaner.phase === 'charging') {
                    cleaner.extraAfterHoursLap = false;
                    cleaner.timer = Math.min(cleaner.timer, 1.5);
                } else if (cleaner.phase === 'patrol') {
                    cleaner.extraAfterHoursLap = cleaner.wp > 5;
                } else {
                    cleaner.extraAfterHoursLap = true;
                }
            }
            wasOpen = false;
        } else {
            if (!wasOpen) {
                seedInitialGuests();
                spawnTimer = 1.0;
                cleaner.afterHoursDone = false;
                cleaner.extraAfterHoursLap = false;
                if (cleaner.phase === 'charging') cleaner.timer = Math.min(cleaner.timer, 2.0);
            }
            wasOpen = true;
        }

        if (isOpen && vis[2] && !shown2) restoreDiningRoom();
        shown2 = vis[2];

        if (isCalm) {
            if (!isOpen) cleaner.afterHoursDone = true;
            dockCleaner(2.0, true);
        }

        // 店員按可見樓層更新，客人跨樓持續周轉；calm 為 true 時不走動，只站或坐
        const moveDt = isCalm ? 0 : step;
        if (moveDt > 0) {
            if (vis[1]) updateBarista(moveDt);
            if (vis[3]) updateBaker(moveDt);
            if (robot.inLift || vis[robot.floor]) updateRobot(moveDt, isOpen);
            else if (!isOpen) updateRobot(0, false);
            if (vis[2]) updateCleaner(moveDt, isOpen);

            if (isOpen && (vis[1] || vis[2])) {
                let activeCount = 0;
                for (let i = 0; i < guests.length; i++) if (guests[i].active) activeCount++;
                if (vis[2] && (liftTimer -= moveDt) <= 0 && upstairs() < 9 && activeCount < MAX_GUESTS &&
                    lift.level === 1 && lift.target === 1 && !lift.open && !lift.lock && !riders().length) {   // 從停在一樓的空車廂上來
                    const g = guests.find(o => !o.active);
                    g.seatIdx = reserveBalancedSeat2F(g.id);
                    Object.assign(g, { active:true, inLift:true, floor:1, sit:0, walk:0, fade:1, dh:0, yaw:0,
                        x:LIFT_CAR[0], y:4.30, carSlot:0, dest:2, state:'riding', nextState:'', carry:'tray' });
                    liftTimer = 5;
                    activeCount++;
                }
                if (vis[1] && activeCount < MAX_GUESTS && activeCount - upstairs() < 6) {
                    if ((spawnTimer -= moveDt) <= 0) {
                        const slot = guests.find(g => !g.active);
                        if (slot) spawnEnteringGuest(slot);
                        spawnTimer = 2.6 + rnd() * 2.4;
                    }
                }
                updateLift(moveDt);
                for (let i = 0; i < guests.length; i++) {
                    const g = guests[i];
                    if (!g.active) continue;
                    updateGuest(g, moveDt, vis[2]);
                    if (!vis[1] && g.floor === 1 && !g.inLift && g.nextState === 'despawn') {
                        freeGuestReservations(g);
                        g.active = false;
                    }
                }
            }
        } else if (!isOpen) {
            updateRobot(0, false);
        }

        live.count = 0;
        const report = p => { const q = live.people[live.count++]; q.floor = p.floor; q.x = p.x; q.y = p.y; };
        for (const g of guests) if (g.active) report(g);
        report(barista); report(baker); report(robot); report(cleaner);

        if (cfg.sample) return cfg.sample(guests, barista, baker, robot, cleaner);
        // 重建可見樓層的實例矩陣（隱藏樓層與電梯內均不繪製）
        for (let i = 0; i < pools.length; i++) pools[i].reset();

        if (vis[1]) emitPerson(barista, clock);
        if (vis[3]) emitPerson(baker, clock);

        if (isOpen) {
            for (let i = 0; i < guests.length; i++) {
                const g = guests[i];
                if (g.active && vis[g.floor]) emitPerson(g, clock);
            }
        }

        if (!(robot.inLift && !staffLift.open) && vis[robot.floor] && robot.fade > 0.01) {
            opacity = robot.fade;
            const rx = robot.x - 8, ry = BASE_Y[robot.floor], rz = robot.y - 8;
            emitWorld(robotPool, rx, ry, rz, robot.yaw, 1);
            if (robot.loaded) {
                emitWorld(trayPool, rx, ry + 0.882, rz, robot.yaw, 1);
                emitWorld(cupPool, rx - 0.085 * Math.cos(robot.yaw), ry + 0.898, rz + 0.085 * Math.sin(robot.yaw), robot.yaw, 1);
            }
        }

        if (vis[2]) {
            const cx = cleaner.x - 8, cy = BASE_Y[2], cz = cleaner.y - 8;
            opacity = 1;
            emitWorld(cleanerPool, cx, cy, cz, cleaner.yaw, 1);
            opacity = isOpen ? 1 : (cleaner.phase === 'charging' ? 0.20 : 0.45);
            emitWorld(cleanerLedPool, cx, cy, cz, cleaner.yaw, 1);
        }

        for (let i = 0; i < pools.length; i++) pools[i].flush();
    }

    // 初始化首幀矩陣，確保未呼叫 update 前畫面即完整正確
    update(0, { open: true });

    return { update, root, live };
};
