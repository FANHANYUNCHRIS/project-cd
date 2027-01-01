/* 105 新店人物走動與單台補貨機器人：約 3.1 頭身極簡造型，全由 kit.builder().many() 建立共用實例批次。 */
window.Crew105 = function (T, opts) {
    const cfg = opts || {};
    const floors = cfg.floors || {};
    const k = cfg.kit || window.Kit105(T);
    const calmDefault = !!cfg.calm;

    const PI = Math.PI, Q = PI / 2;
    const BASE_Y = { 1: 0, 2: 5.5, 3: 10.2, B1: -3.8 };
    const MAX_GUESTS = 68;
    const MAX_PEOPLE = 160;                                  // 5 位店員、客人、跟著大人的小孩、園區裡走路的人
    const PACE = cfg.pace || 1;                             // 測試用：把停留時間縮短幾倍
    const drinkOrders = [], allDrinkOrders = [], checkoutStats={last:null,maxGap:0,count:0,orders:0,visits:0,idle:0,maxIdle:0}; let drinkSeq = 0, activeDrink = null, secondDrink = null, drinkStage = 0, drinkTimer = 0;

    let seed = 10509;                                       // 測試固定用這個；網站每次開頁給不同的
    if (cfg.seed !== undefined) seed = cfg.seed >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    /* 人潮：看星期幾、幾點、是不是節日、下不下雨。
       台灣咖啡店沒有公開的每小時人數統計，曲線是參考一般上班日和假日作息估的；停留 30～75 分鐘、廁所時間有研究數字。 */
    const curve = (pts, h) => {
        if (h <= pts[0][0]) return pts[0][1];
        for (let i = 1; i < pts.length; i++) if (h <= pts[i][0]) {
            const [a, u] = pts[i - 1], [b2, v] = pts[i]; return u + (v - u) * (h - a) / (b2 - a);
        }
        return pts[pts.length - 1][1];
    };
    // 二樓坐滿幾成：平常至少七成，午後最滿，八點後越晚越少
    const SEAT_WEEKDAY = [[9, .30], [10, .70], [11.5, .72], [12.5, .80], [14, .82], [15, .85], [16.5, .80], [17.5, .72], [19, .76], [20, .70], [21, .46], [21.8, .38], [22, .28], [22.25, 0]];
    const SEAT_WEEKEND = [[9, .38], [10, .74], [11, .80], [13, .86], [14.5, .90], [16.5, .90], [17.5, .82], [19, .82], [20, .72], [21, .5], [21.8, .4], [22, .3], [22.25, 0]];
    // 一樓進門的多寡，1 是平日午後
    const DOOR_WEEKDAY = [[9, .7], [10, .5], [11.5, .65], [12.3, 1], [13.5, .8], [15, 1], [16.5, .8], [18, 1], [19.5, .6], [21, .3], [21.8, .1]];
    const DOOR_WEEKEND = [[9, .5], [10.5, .85], [12, 1], [14, 1.15], [16, 1.2], [18, 1], [19.5, .7], [21, .35], [21.8, .1]];
    const DAY = [1.2, .82, .85, .88, .92, 1.08, 1.25];      // 日、一、二…六
    const SOLAR = { '1-1': '元旦', '2-14': '情人節', '2-28': '和平紀念日', '3-14': '白色情人節', '4-4': '兒童節', '4-5': '清明', '5-1': '勞動節',
        '8-8': '父親節', '10-10': '國慶', '12-24': '平安夜', '12-25': '聖誕節', '12-31': '跨年' };
    const LUNAR = { '1-1': '春節', '1-2': '春節', '1-3': '春節', '1-4': '春節', '1-5': '春節', '1-15': '元宵', '5-5': '端午', '7-7': '七夕', '8-15': '中秋' };
    let lunar = null; try { lunar = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric', timeZone: 'UTC' }); } catch {}
    function festival(d) {
        const m = d.getUTCMonth() + 1, n = d.getUTCDate();
        if (SOLAR[m + '-' + n]) return SOLAR[m + '-' + n];
        if (m === 5 && d.getUTCDay() === 0 && n > 7 && n < 15) return '母親節';
        if (!lunar) return '';
        const q = {}; for (const t of lunar.formatToParts(d)) q[t.type] = t.value;
        return LUNAR[q.month + '-' + q.day] || '';          // 閏月會帶字尾，對不到就不算
    }
    const LAST_CALL = 21.84;             // 九點五十分左右最後一位進門
    const crowd = { day: '', dow: 2, fest: '', hour: 12, seats: .8, door: 1 };
    let terraceWet = false, firstWeather = true;
    function readCrowd(st) {
        terraceWet = st.rain > 0;
        if (st.hour !== undefined) crowd.hour = st.hour;
        if (st.now !== undefined) {
            const d = new Date(st.now), key = d.toISOString().slice(0, 10);
            if (key !== crowd.day) Object.assign(crowd, { day: key, dow: d.getUTCDay(), fest: festival(d) });
        }
        const off = crowd.dow === 0 || crowd.dow === 6 || !!crowd.fest, wet = st.rain > .6 ? 2 : st.rain > .02 ? 1 : 0, h = crowd.hour;
        let seats = curve(off ? SEAT_WEEKEND : SEAT_WEEKDAY, h) + (crowd.fest ? .03 : 0) - (crowd.dow === 1 && !crowd.fest ? .02 : 0) - wet * .03;
        if (h >= 10 && h <= 20) seats = Math.max(.7, seats);
        crowd.last = h >= LAST_CALL || shift.closing;          // 打烊前十分鐘不再進客，店裡的人照樣坐到自己想走
        crowd.seats = Math.max(crowd.last ? 0 : .05, Math.min(.9, seats));
        crowd.door = curve(off ? DOOR_WEEKEND : DOOR_WEEKDAY, h) * DAY[crowd.dow] * (crowd.fest ? 1.2 : 1) * [1, .8, .6][wet];
    }
    const seatGoal = () => Math.min(30, Math.round((terraceWet ? indoorSeats : F2_SEATS.length) * crowd.seats)); // 留兩人給交替進出
    const shopCap = () => crowd.last ? 0 : Math.max(2, Math.min(8, Math.round(1.5 + 5.5 * crowd.door)));

    // 取得樓層群組（同時相容 {1,2,3} 與 {F1,F2,F3} 鍵名）
    const floorGroup = lv => floors[lv] || floors[String(lv)] || floors['F' + lv] || null;

    /* ==================== 一、各樓層避障路線與定點陣列（平面座標 x,y 皆為 0～16，0 為後牆） ==================== */

    // 店員路線。欄位：[x, y, 面向角 yaw(省略則依行走方向), 停留秒數(0 為路過點), 坐下]
    const ROUTES = {
        // 1 樓結帳：櫃檯內側前排，結帳和左邊取餐
        cashier: [[6.40, 7.52, 0, 9]],
        // 1 樓咖啡製作：後排機器和蛋糕櫃後面，不走進結帳的位置
        barista: [[6.03, 6.86, PI, 6], [8.68, 6.86, PI, 3.2], [10.35, 6.86, PI, 3], [9.40, 6.86, PI, 3.4], [7.90, 6.86, 0, 0]],
        // 乙負責飲料與補貨；3 樓三位走哪裡由 kitchen.js 照流程決定
        baker: [[14.35, 8.42, Q, 3]], roaster: [[6.50, 8.70, -Q, 3]], office: [[3.30, 8.33, 0, 3, 1]]
    };

    // 單台補貨機器人路線：3 樓充電位 → 3 樓裝貨 → 員工電梯 → 1 樓自己把貨放上架 → 員工電梯 → 回 3 樓充電位
    const ROBOT_PATHS = {
        meetToLift1F: [[12.45, 7.35], [12.80, 6.20], [12.80, 4.40], [14.50, 4.40], [14.50, 3.68]],
        // 3 樓停放充電位 (15.255, 4.775) 穿過 3 樓員工門 (x=13.65..14.65) 到成品冷藏旁裝貨位 (13.295, 5.975)
        chargeToLoad3F: [[15.255, 4.775], [14.15, 4.775], [14.15, 5.975], [13.295, 5.975]],
        // 3 樓裝貨位穿回員工門到 3 樓員工電梯門口 (開口 x=13.95..15.05, y=3.35)
        loadToLift3F: [[13.295, 5.975], [14.15, 5.975], [14.15, 4.30], [14.50, 4.30], [14.50, 3.68]],
        // 1 樓員工電梯門口穿過員工門 (x=12.25..13.35)，到前台玻璃門後
        liftToMeet1F: [[14.50, 3.68], [14.50, 4.40], [12.80, 4.40], [12.80, 6.20], [12.45, 7.35]],
        // 穿過玻璃門 (x=11.95..12.95) 到前台，停在蛋糕櫃右端前面
        meetToFront1F: [[12.45, 7.35], [12.45, 9.20], [11.55, 9.20]],
        frontToLift1F: [[11.55, 9.20], [12.45, 9.20], [12.45, 7.35], [12.80, 6.20], [12.80, 4.40], [14.50, 4.40], [14.50, 3.68]],
        // 3 樓員工電梯門口返回 3 樓充電位
        liftToCharge3F: [[14.50, 3.68], [14.50, 4.775], [15.255, 4.775]]
    };
    // 補貨機器人自己放貨（擁有者 2026-12-31）：從等候點沿 path 走到架子前，再沿架子一段一段放。at 是貼著架子走的直線，span 是能走的範圍
    const SHELF = {
        cake: { path: [[11.75, 7.40]], axis: 'x', at: 7.50, span: [7.85, 10.85], yaw: 0 },            // 蛋糕從櫃檯裡面補
        island: { path: [[12.35, 9.90]], axis: 'x', at: 10.50, span: [11.30, 13.40], yaw: 0 },
        rear: { path: [[12.90, 10.10]], axis: 'x', at: 9.80, span: [13.45, 14.60], yaw: PI },
        right: { path: [[13.20, 10.20]], axis: 'y', at: 14.42, span: [10.60, 12.90], yaw: Q },
        front: { path: [[11.30, 9.90], [9.95, 10.35], [9.15, 10.70], [9.15, 12.10], [10.20, 12.72]], axis: 'x', at: 12.88, span: [10.70, 13.60], yaw: 0 },
        gifts: { path: [[11.30, 9.90], [9.95, 10.35], [8.60, 12.00], [6.00, 12.30]], axis: 'x', at: 12.88, span: [2.40, 5.30], yaw: 0 },
        beans: { path: [[11.30, 9.90], [9.95, 10.35], [8.60, 12.00], [2.60, 12.00]], axis: 'y', at: 1.60, span: [10.70, 12.70], yaw: -Q }
    };
    const DOOR_BACK = [12.45, 7.35], DOOR_FRONT = [11.55, 9.20];
    // 2 樓回收機器人：平常停在回收檯最右格當回收桶，滿了走員工門、員工電梯到 1 樓廚餘間倒掉再回來
    const BIN_DOCK = [13.025, 5.93];
    const BIN_PATHS = {
        dockToLift2F: [BIN_DOCK, [13.025, 6.85], [14.15, 6.85], [14.15, 4.50], [14.50, 4.25], [14.50, 3.68]],
        liftToWaste1F: [[14.50, 3.68], [14.50, 4.25], [10.565, 4.25], [10.565, 1.75]],
        wasteToLift1F: [[10.565, 1.75], [10.565, 4.25], [14.50, 4.25], [14.50, 3.68]],
        liftToGate2F: [[14.50, 3.68], [14.50, 4.25], [14.15, 4.50]],
        gateToDock2F: [[14.15, 4.50], [14.15, 6.85], [13.025, 6.85], BIN_DOCK]
    };
    const BIN_FULL = 4;                                     // 收滿幾份餐盤就去倒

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
    // 每一站：path 走過去的路、yaw 面向、wait 停多久、zone 拿哪一區的貨、need 機器人正在補這幾區時先不過去。站的位置每個人不一樣
    const span = (a, b2) => a + rnd() * (b2 - a);
    const STOP1 = {
        front: () => { const x = span(10.95, 13.1); return { path: [[9.65, 12.72], [10.95, 12.98], [x, 12.98]], yaw: 0, wait: 3.2, zone: 'front', need: ['front'] }; },
        right: () => { const y = span(10.95, 12.3); return { path: [[14.25, 12.65], [14.25, y]], yaw: Q, wait: 3.0, zone: 'right', need: ['right', 'rear'] }; },
        rear: () => ({ path: [[14.25, 10.15], [13.85, 10.15]], yaw: PI, wait: 2.6, zone: 'rear', need: ['island'] }),
        island: () => { const x = span(11.4, 12.9); return { path: [[9.65, 12.72], [x, 12.27]], yaw: PI, wait: 3.4, zone: 'island', need: ['front'] }; },
        gifts: () => { const x = span(2.7, 5.2); return { path: [[8.30, 12.75], [6.35, 12.75], [x, 12.75]], yaw: 0, wait: 3.4, zone: 'gifts', left: true, need: ['gifts', 'beans'] }; },
        beans: () => { const y = span(10.95, 12.2); return { path: [[8.30, 12.75], [6.35, 12.35], [2.60, 12.35], [1.75, y]], yaw: -Q, wait: 3.4, zone: 'beans', left: true, need: ['gifts', 'beans'] }; },
        cake0: () => ({ path: [[8.9, 12.15], [8.9, 9.45]], yaw: PI, wait: 2.6 }),            // 三台冷藏櫃前看蛋糕
        cake1: () => ({ path: [[8.9, 12.15], [9.15, 10.70], [9.77, 9.45]], yaw: PI, wait: 2.8 }),
        cake2: () => ({ path: [[8.9, 12.15], [9.15, 10.70], [10.65, 9.45]], yaw: PI, wait: 3.0 })
    };
    /* 進店要買什麼，每位都隨機：只買麵包／麵包再帶豆子或禮盒／直接買豆子禮盒／外帶蛋糕／點蛋糕飲料上二樓 */
    const PLANS = [['bread', .24], ['both', .20], ['gift', .19], ['cake', .19], ['dine', .18]];
    function makeRoute(g, noLeft) {
        let u = rnd(), plan = 'dine'; for (const [name, p] of PLANS) if ((u -= p) < 0) { plan = name; break; }
        if (noLeft && (plan === 'both' || plan === 'gift')) plan = plan === 'both' ? 'bread' : pickOf(['bread', 'cake', 'dine']);
        const keys = [], bread = plan === 'bread' || plan === 'both', east = bread && rnd() < .5;
        if (bread) keys.push(...(east ? rnd() < .35 ? ['front'] : ['front', 'right', 'rear'] : ['island']));
        if (plan === 'both') keys.push(pickOf(['gifts', 'beans']));
        if (plan === 'gift') keys.push(...pickOf([['gifts'], ['beans'], ['gifts', 'beans']]));
        const last = keys[keys.length - 1], fromRear = last === 'rear';
        keys.push(fromRear ? 'cake2' : last === 'gifts' || last === 'beans' ? 'cake0' : pickOf(['cake0', 'cake1', 'cake2']));
        g.plan = plan; g.shopper = bread; g.stepIdx = 0;
        g.route = []; for (const key of keys) addStop(g, key); return g.route;
    }
    function addStop(g, key) {                               // 接在最後一站後面，補上從那一站走過去的路
        const s = Object.assign({ key, need: [] }, STOP1[key]()), was = g.route.length && g.route[g.route.length - 1].key, end = s.path[s.path.length - 1];
        if (was === 'rear') s.path = [[11.45, 10.15], ...(s.left ? [[9.95, 10.35], [9.15, 10.70], [8.60, 12.15], ...s.path.slice(1)] : [end])];
        else if (was === 'gifts' && key === 'beans') { s.path = [[1.75, 12.60], end]; s.need = []; }
        else if (was === 'gifts' || was === 'beans') s.path = [[was === 'beans' ? 1.75 : 3.45, 12.15], ...s.path];
        else if (key.startsWith('cake') && was) s.path = [[9.65, 12.72], [9.15, 12.10], ...s.path.slice(1)];
        g.route.push(s);
    }
    const stopAt = g => g.route && g.route[g.stepIdx], inLeft = g => !!(g.route && g.route.some((s, i) => s.left && i >= g.stepIdx));
    // 要買麵包的先到餐盤架拿餐盤和夾子，再開始逛
    const TRAY_IN = [[9.20, 12.10], [9.92, 11.40]], TRAY_OUT = [[9.92, 12.10], [10.30, 12.72]];
    // 廁所：一樓一間（走客人電梯旁的走道進去），二樓三間，出來再到洗手台洗手
    // 以隔間內側為界，離開門檻才恢復綠燈。
    function occupied(p) {
        if (p.y <= .4 || p.y >= 3.225) return;
        if (p.floor === 1 && p.x > 7.05 && p.x < 9.15) live.wc1 = true;
        if (p.floor === 2) {
            if (p.x > 7.05 && p.x < 9.15) live.wc2a = true;
            if (p.x > 9.6 && p.x < 10.65) live.wc2b = true;
            if (p.x > 11.9 && p.x < 13.2) live.wc2c = true;
        }
        if (p.floor === 3 && p.x > 7.05 && p.x < 9.15) live.wc3 = true;
    }
    const WC1 = { in: [[3.45, 9.20], [3.45, 4.20], [7.80, 4.20], [7.80, 2.45]], out: [[7.80, 4.20], [3.15, 4.20], [3.10, 9.60], [4.40, 11.55], ...[[7.30, 11.55], [7.30, 14.00], [7.30, 21.75]]] };
    const WC2 = { hall: [[3.55, 9.06], [3.55, 6.50], [3.45, 4.10]], doors: [7.80, 10.12, 12.52], back: [[3.10, 4.10], [2.85, 7.25], [2.85, 8.48]], sinks: [10.40, 11.30, 12.20] };
    const wcUser = [-1, -1, -1];                            // 二樓每間目前是誰
    // 1 樓結帳排隊位（沿 x=6.40 往店門方向排，讓出蛋糕櫃）
    const F1_QUEUE = [
        { pos: [6.40, 9.35], yaw: PI, taken: -1 }, // 結帳台正前方收銀位
        { pos: [6.40, 10.20], yaw: PI, taken: -1 }, // 排隊第 2 位
        { pos: [6.40, 11.05], yaw: PI, taken: -1 }  // 排隊第 3 位
    ];
    // 1 樓左側淨空等候飲料區與拿餐台位
    const F1_WAIT = [
        { pos: [4.30, 10.10], yaw: PI, taken: -1 },
        { pos: [3.00, 10.25], yaw: 2.7, taken: -1 },
        { pos: [1.65, 10.35], yaw: PI, taken: -1 }
    ];
    const F1_PICKUP = [5.05, 9.35]; // 拿餐台（x=4.35..5.75, y=7.98..8.77）正前方
    const F1_PICKUP_ROUTE = [[5.68, 9.35], F1_PICKUP]; // 收銀後往左走，讓出下一位的排隊動線
    // 1 樓外帶離開路線（繞正中央左側，由大門左半扇 x=7.30 出店，避開 5.65, 14.44 黑柱）
    const F1_EXIT_TAKEOUT = [[5.05, 10.15], [5.05, 11.55], [7.30, 11.55], [7.30, 14.00], [7.30, 21.75]];
    // 1 樓拿餐後前往客人電梯門口（x=0.90..2.00, y=5.60）
    const F1_TO_LIFT = [[3.20, 9.30], [2.30, 8.60]];
    // 1 樓由客人電梯下樓後沿左區走道出大門（避開伴手禮矮台 x<=5.80, y>=13.35 與正中央淨空區）
    const F1_LIFT_TO_EXIT = [[1.15, 5.90], [1.15, 8.60], [2.60, 9.85], [4.4, 11.55], [7.30, 11.55], [7.30, 14.00], [7.30, 21.75]];

    // 2 樓主幹道：客梯口 (1.45, 5.75) → 電梯前轉角 (3.20, 6.75) → 東西向主橫走道 y=8.75（介於階梯座 y<=8.18 與長桌 y>=9.40 之間）
    const F2_LIFT_TO_HALL = [[1.15, 5.90], [1.15, 7.25], [2.85, 7.25], [2.85, 8.48]];
    const F2_SELF_SERVE = [1.15, 6.70];
    const F2_HALL_TO_LIFT = [[3.55, 9.06], [3.55, 6.50]];
    // 客梯：在叫車鈕旁等，門前留給出來的人；車廂內站四人（先站裡面兩格，外面的先出）
    const LIFT_WAIT = [[2.15, 6.20], [2.15, 6.95], [2.15, 7.70]];
    const LIFT_CAR = [[1.15, 3.92], [1.75, 3.92], [1.15, 4.62], [1.75, 4.62]];

    // 2 樓自助回收區（位於 x=10.75..13.35, y=5.63..6.20 正前方 y=6.68，設 3 個並排回收位避免重疊）
    const F2_RETURN_SLOTS = [
        { pos: [11.15, 6.68, 0], hallX: 11.15, taken: -1 },
        { pos: [11.80, 6.68, 0], hallX: 11.80, taken: -1 },
        { pos: [12.45, 6.68, 0], hallX: 12.45, taken: -1 }
    ];

    // 2 樓三類座位表：階梯座 8 席、三張長桌 12 席、靠窗雙人桌 14 席（左後那張讓給等電梯的人），共 34 席（和 inside.js 的椅子一致）；mate 是對面或隔壁那一席
    const F2_SEATS = [
        // ① 階梯座兩排：前排腳踩二樓地板，後排平台高 .6，每排前面都有自己放腳的地方
        ...[4.85, 6.05, 7.25, 8.45].map(x => ({ kind: 'step', pos: [x, 7.22, 0], yaw: 0, table: [x + .53, 7.20, .575],
            toSeat: [[x, 8.48, 0], [x, 7.75, 0], [x, 7.22, 0]], taken: -1 })),
        ...[4.85, 6.05, 7.25, 8.45].map(x => ({ kind: 'step', pos: [x, 5.99, .6], yaw: 0, table: [x + .53, 5.97, 1.175],
            toSeat: [[9.70, 8.48, 0], [9.70, 7.92, 0], [9.70, 7.62, .15], [9.70, 7.32, .3], [9.70, 7.02, .45], [9.70, 6.62, .6], [x, 6.62, .6], [x, 5.99, .6]], taken: -1 })),

        // ② 三張長桌，每側兩張椅；從走道側身入座
        ...[5.05, 8, 10.95].flatMap(cx => [9.9, 11.7].flatMap(y => [-1, 1].map(side => {
            const x = cx + side * .72, lane = cx + side * 1.48, aisle = lane < 4 ? 3.20 : lane > 12 ? 12.80 : lane;
            return { kind: 'long', pos: [x, y, 0], yaw: -side * Q, table: [cx + side * .29, y, .75],
                toSeat: [[aisle, 8.48, 0], [aisle, y - .42, 0], [x, y - .42, 0], [x, y, 0]], taken: -1 };
        }))),

        // ③ 左右靠窗雙人圓桌（桌中心 x=1.45 與 x=14.55，由走道 x=3.20 / x=12.80 經兩桌間隙側入座，不穿椅背）
        ...[[1.45, 9.4], [1.45, 10.75], [1.45, 12.1], [14.55, 8.05], [14.55, 9.4], [14.55, 10.75], [14.55, 12.1]].flatMap(([cx, y]) => [1, -1].map(near => {
            const right = cx > 8, side = right ? -near : near, x = cx + side * .62;      // near 靠走道那席
            return { kind: 'pair', pos: [x, y, 0], yaw: -side * Q, table: [cx + side * .135, y, .75],
                toSeat: [[right ? 12.80 : 3.20, 8.48, 0], [right ? 12.80 : 3.20, y - .65, 0], [x, y - .65, 0], [x, y, 0]], taken: -1 };
        }))
    ];
    const indoorSeats = F2_SEATS.length;
    // 左右各一扇門，桌後通道繞過前柱。每兩席相鄰或面對面。
    function terraceSeat(x, z, yaw, tx, tz, via) {
        const left = x < 8, aisle = left ? 3.2 : 12.8, door = left ? 3.85 : 12.15;
        F2_SEATS.push({kind:'terrace', pos:[x,z,0], yaw, table:[tx,tz,.75], taken:-1,
            toSeat:[[aisle,8.48],[aisle,12.75],[door,12.75],[door,13.8],...via,[x,z]].map(([u,v])=>[u,v,0])});
    }
    for (const a of [.55,13.05]) for (let j=0;j<4;j++) {
        const x=a+.35+j*.57, lane=x+(j%2?.15:-.15);
        terraceSeat(x,14.04,0,a+.62+Math.floor(j/2)*1.14+(j%2?.09:-.09),14.53,
            [[a<8?3.85:12.15,15.15],[lane,15.15],[lane,14.37],[x,14.18]]);
    }
    for (const cx of [5.65,10.35]) for (const side of [-1,1]) {
        const x=cx+side*.6, door=cx<8?3.85:12.15;
        terraceSeat(x,13.75,-side*Q,cx+side*.13,13.75,
            (cx-8)*side>0 ? [[x+side*.48,13.75]] : [[door,15.15],[x+side*.48,15.15],[x+side*.48,13.75]]);
    }
    for (const z of [13.68,14.25]) for (const side of [-1,1]) {
        const lane=8+side*1.27;
        terraceSeat(8+side*.78,z,-side*Q,8+side*.30,z,[[8+side*4.15,15.15],[lane,15.15],[lane,z]]);
    }
    // 主走道去回分流。沿階梯座前緣走到座位再轉入，避開每席右側的小几。
    for (const [i, s] of F2_SEATS.entries()) {
        s.mate = i ^ 1;
        s.toSeat[0][1] = 8.48;
        s.fromSeat = s.toSeat.slice(0, -1).reverse();
    }

    /* ==================== 二、kit.builder().many() 共用實例池（共 27 批、無自建 Mesh／材質） ==================== */

    const b = k.builder('人物與機器人');
    const pools = [];
    function makePool(label, cap, draw, extra) {
        const start = b.group.children.length;
        const dummy = Array.from({ length: cap }, () => [0, -99, 0, 0, 0.0001]);
        b.many(label, draw, dummy);
        const more = extra && extra();
        if (more) { more.name = label; b.group.add(more); }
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
        makePool('髮型包頭', 40, c => {
            c.ball('black', 0, 0.272, -0.032, 0.238, 0.96);
            c.round('black', 0, 0.325, 0.115, 0.28, 0.085, 0.18, 0.04);
            for (const s of [-1, 1]) c.round('black', s * 0.195, 0.09, 0.025, 0.068, 0.21, 0.12, 0.028);
            c.ball('black', 0, 0.465, -0.105, 0.082);
        }),
        makePool('髮型深棕短', 40, c => {
            c.ball('coffee', 0, 0.276, -0.030, 0.236, 0.95);
            c.round('coffee', 0.025, 0.33, 0.11, 0.27, 0.08, 0.17, 0.038, -0.08);
            c.round('coffee', 0, 0.08, -0.12, 0.26, 0.14, 0.14, 0.05);
        }),
        makePool('髮型栗棕長', 40, c => {
            c.ball('trunk', 0, 0.272, -0.032, 0.239, 0.96);
            c.round('trunk', -0.06, 0.325, 0.112, 0.16, 0.082, 0.17, 0.035, 0.12);
            c.round('trunk', 0.07, 0.33, 0.11, 0.15, 0.078, 0.17, 0.035, -0.12);
            c.round('trunk', 0, -0.06, -0.125, 0.37, 0.30, 0.16, 0.065);
            for (const s of [-1, 1]) c.round('trunk', s * 0.198, 0.04, 0.02, 0.068, 0.26, 0.12, 0.028);
        }),
        makePool('髮型霧黑短', 40, c => {
            c.ball('matte', 0, 0.278, -0.028, 0.235, 0.94);
            c.round('matte', -0.02, 0.335, 0.108, 0.25, 0.072, 0.16, 0.034);
        }),
        makePool('髮型灰白短', 24, c => {                    // 長輩，額頭高一點
            c.ball('grey', 0, 0.280, -0.045, 0.232, 0.93);
            for (const s of [-1, 1]) c.round('grey', s * 0.2, 0.13, 0.0, 0.05, 0.13, 0.13, 0.024);
        }),
        makePool('髮型灰白捲', 24, c => {
            c.ball('grey', 0, 0.285, -0.035, 0.243, 0.96);
            for (const [x, y, z] of [[-.12, .4, .13], [0, .43, .15], [.12, .4, .13], [-.21, .25, .03], [.21, .25, .03], [-.2, .13, -.05], [.2, .13, -.05]]) c.ball('grey', x, y, z, .075);
        }),
        makePool('髮型馬尾', 40, c => {
            c.ball('black', 0, 0.274, -0.032, 0.237, 0.96);
            c.round('black', 0.03, 0.33, 0.112, 0.25, 0.08, 0.17, 0.038, -0.1);
            c.round('black', 0, -0.05, -0.285, 0.11, 0.34, 0.10, 0.045);
            c.ball('dark', 0, 0.30, -0.27, 0.055);
        }),
        makePool('髮型雙馬尾', 24, c => {
            c.ball('coffee', 0, 0.274, -0.030, 0.237, 0.96);
            c.round('coffee', 0, 0.33, 0.112, 0.28, 0.08, 0.17, 0.038);
            for (const s of [-1, 1]) { c.ball('pink', s * 0.235, 0.27, -0.06, 0.045); c.round('coffee', s * 0.265, 0.02, -0.07, 0.10, 0.25, 0.10, 0.045); }
        })
    ];
    const glassesPool = makePool('眼鏡', 40, c => {
        for (const s of [-1, 1]) { for (const y of [.196, .262]) c.box('black', s * .083, y, .226, .088, .009, .01);
            for (const x of [.039, .127]) c.box('black', s * x, .196, .226, .009, .075, .01); c.box('black', s * .2, .24, .11, .008, .012, .22); }
        c.box('black', 0, .235, .232, .07, .01, .01);
    });
    const canePool = makePool('拐杖', 10, c => { c.cyl('black', 0, 0, 0, .012, .56, .012, 8); c.round('black', 0, .56, .02, .026, .026, .12, .01); });
    // 客人在二樓用的東西：手機、平板、筆電、書、功課
    const phonePool = makePool('手機', 40, c => { c.box('black', 0, -.075, 0, .075, .15, .010); c.box('screen', 0, -.066, -.006, .066, .132, .002); });
    const tabletPool = makePool('平板', 24, c => { c.box('dark', 0, -.09, 0, .25, .18, .011); c.box('screen', 0, -.08, -.0065, .23, .16, .002); });
    const laptopPool = makePool('筆電', 30, c => {
        c.box('steel', 0, 0, 0, .32, .014, .22); c.box('dark', 0, .014, .02, .28, .002, .10); c.box('grey', 0, .014, -.065, .09, .002, .055);
        c.box('steel', 0, .012, .118, .32, .21, .010); c.box('screen', 0, .022, .112, .30, .19, .002);
    });
    const bookPool = makePool('書', 24, c => { for (const s of [-1, 1]) { c.box('cream', s * .062, 0, 0, .12, .016, .17); c.box('dark', s * .064, -.006, 0, .126, .006, .18); } });
    const workPool = makePool('作業本', 24, c => {
        for (const s of [-1, 1]) { c.box('white', s * .088, 0, 0, .172, .01, .235); for (let i = 0; i < 6; i++) c.box('grey', s * .088, .01, -.085 + i * .032, .13, .001, .005); }
        c.box('kraft', .245, 0, .02, .11, .034, .16);
    });
    const penPool = makePool('筆', 24, c => c.cyl('black', 0, 0, 0, .006, .13, .006, 6));

    // 3. 圓潤小手（1 批）
    const handPool = makePool('人物小手', MAX_PEOPLE * 2, c => {
        c.round('cream', 0, -0.042, 0, 0.082, 0.084, 0.086, 0.038);
    });

    // 4. 極簡服裝與四肢膠囊池（白、黑、淺灰、深灰、深咖、牛皮色，共 6 批；青粉絕不用於衣服）
    const pill = {};
    for (const [m, cap] of [['white', 560], ['black', 560], ['grey', 560], ['dark', 560], ['coffee', 340], ['kraft', 340]]) {
        pill[m] = makePool('軀幹肢體-' + m, cap, c => c.round(m, 0, -0.5, 0, 1, 1, 1, 0.35));
    }

    // 5. 咖啡杯（白杯白蓋＋青色杯套，2 批）與內用托盤蛋糕組（鋼托盤＋白盤奶油蛋糕＋粉紅莓果點綴，3 批）
    const cupPool = makePool('外帶內用杯', 84, c => {
        c.cyl('white', 0, 0, 0, 0.034, 0.115, 0.044, 12);
        c.cyl('cyan', 0, 0.032, 0, 0.038, 0.048, 0.043, 12);
        c.cyl('white', 0, 0.115, 0, 0.047, 0.018, 0.045, 12);
    });
    const trayPool = makePool('內用托盤蛋糕', 74, c => {
        c.round('steel', 0, 0, 0, 0.34, 0.016, 0.24, 0.04);
        c.cyl('white', 0.075, 0.016, 0, 0.072, 0.014, 0.078, 12);
    });
    // 十二款蛋糕各一池，顏色在頂點上，一款只多畫一次；桌上、手上、補貨盤都用這個
    const cakeMat = window.CakeShape105 && T.MeshStandardMaterial ? new T.MeshStandardMaterial({ color: 0xffffff, roughness: .62, vertexColors: true }) : null;
    const cakePools = cakeMat ? Array.from({ length: 12 }, (_, i) => makePool('手上的蛋糕' + i, 40, () => {}, () => {
        const s = window.CakeShape105(T, i, false), g = new T.BufferGeometry();
        for (const [n, a] of [['position', s.P], ['normal', s.N], ['color', s.C]]) g.setAttribute(n, new T.BufferAttribute(a, 3));
        const m = new T.InstancedMesh(g, cakeMat, 40); m.instanceMatrix.setUsage(T.DynamicDrawUsage); return m;
    })) : [];
    const cakeBoxPool = makePool('外帶蛋糕盒', 12, c => {
        c.box('white', 0, 0, 0, .17, .13, .24); c.box('grey', 0, .13, 0, .15, .004, .22);
        for (const x of [-.03, .03]) c.tube('black', [[x, .13, -.06], [x, .2, -.03], [x, .2, .03], [x, .13, .06]], .006, true);
    });

    // 6. 單台補貨機器人（造型尺寸與 inside.js 一致，共 5 批）
    const robotPool = makePool('動態補貨機器人', 1, c => {
        for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) c.cyl('black', x, 0, z, 0.059, 0.105, 0.059, 12);
        c.round('white', 0, 0.105, 0, 0.54, 0.74, 0.54, 0.075);
        c.round('dark', 0, 0.098, 0, 0.55, 0.06, 0.55, 0.08);          // 深色底座和腰線，白牆前也看得出來
        c.round('dark', 0, 0.80, 0, 0.548, 0.022, 0.548, 0.079);
        c.box('screen', 0, 0.62, 0.278, 0.34, 0.105, 0.02);
        c.round('steel', 0, 0.845, 0, 0.51, 0.035, 0.51, 0.055);
        for (const y of [0.31, 0.50]) c.box('dark', 0, y, 0.277, 0.42, 0.016, 0.014);
        c.cyl('dark', 0, .88, -.19, .075, .03, .07, 20); c.cyl('white', 0, .91, -.19, .045, .24, .045, 20); c.cyl('dark', 0, 1.15, -.19, .05, .05, .05, 20);     // 手臂底座
    });
    const armPools = ['white', 'white'].map((m, i) => makePool('機器人手臂' + i, 1, c => { c.box(m, 0, -.5, 0, i ? .045 : .058, 1, i ? .045 : .058); }));
    const elbowPool = makePool('機器人關節', 2, c => { c.ball('dark', 0, 0, 0, .042); });
    const clawPool = makePool('機器人夾爪', 1, c => { c.box('dark', 0, .0, 0, .11, .025, .05); for (const s of [-1, 1]) c.box('steel', s * .055, -.09, 0, .012, .1, .045); });

    // 補貨托盤、客人買麵包用的餐盤和夾子；上面放的東西跟架上同一份造型，每一款一池，有人拿才畫
    const loadPool = makePool('補貨托盤', 3, c => { c.round('steel', 0, 0, 0, 0.48, 0.016, 0.34, 0.03); c.round('dark', 0, 0.016, 0, 0.45, 0.003, 0.31, 0.025); });
    const shopTrayPool = makePool('麵包餐盤', 20, c => { c.round('dark', 0, 0, 0, .36, .014, .27, .03); c.round('grey', 0, .014, 0, .33, .003, .24, .025); });
    const tongsPool = makePool('麵包夾', 20, c => { for (const s of [-1, 1]) c.tube('mirror', [[s * .004, .02, -.02], [s * .022, 0, .11], [s * .008, 0, .2]], .006, true); });
    const wares = window.Goods105 ? window.Goods105(k) : {}, warePools = {};
    for (const n in wares) { const q = /^蛋糕(\d+)$/.exec(n); warePools[n] = q ? cakePools[+q[1]] : makePool('手上的' + n, 40, wares[n]); }
    const KIND = { cake: 'cake', beans: 'bean', gifts: 'gift' }, kindOf = key => KIND[key] || 'bread';
    const SPARE = { cake: ['蛋糕0'], bean: ['豆袋0'], gift: ['禮盒0'], bread: ['麵包-可頌'] };       // 沒有接到貨架時的預設
    const kindsOf = key => goods[key].kinds || SPARE[kindOf(key)];
    // 把幾樣東西擺到托盤上，一列兩個；長棍打橫放
    function emitWares(list, parent, y, z, sx, sz, sc) {
        for (let i = 0; i < list.length && i < 4; i++) {
            const long = /長棍/.test(list[i]);
            if (warePools[list[i]]) emitPart(warePools[list[i]], parent, long ? 0 : (i % 2 ? 1 : -1) * sx, y, z + (i > 1 ? 1 : -1) * sz, 0, long ? Q : 0, 0, sc, sc, sc);
        }
    }
    function emitLoad(zone, parent, y, z, n = 4) {
        emitPart(loadPool, parent, 0, y, z, 0, 0, 0, 1, 1, 1);
        const ks = kindsOf(zone);
        if (zone === 'gifts') for (let i = 0; i < Math.ceil(n / 2); i++) { if (warePools[ks[i % ks.length]]) emitPart(warePools[ks[i % ks.length]], parent, 0, y + .019 + i * .137, z, 0, 0, 0, 1, 1, 1); }
        else emitWares([0, 1, 2, 3].slice(0, n).map(i => ks[(i * 3 + (robot.trip || 0)) % ks.length]), parent, y + .019, z, .115, .08, .8);
    }
    // 外帶購物袋：白袋黑提把，兩面都有標誌和品牌名稱。寬 25、高 28、厚 12 公分，放得下兩條磅蛋糕或一個禮盒
    // 三樓師傅手上拿的：生豆桶、熟豆桶、一托盤豆袋、原料袋、鋼盆、麵糰、進烤箱的盤、麵包、蛋糕、紙箱
    const tubOf = (c, fill) => { c.cyl('steel', 0, 0, 0, .13, .15, .155, 18); c.cyl(fill, 0, .13, 0, .14, .035, .10, 18); }, plate = c => c.box('steel', 0, 0, 0, .44, .018, .30);
    if (k.mat && !k.mat.rawBean) { k.mat.rawBean = k.mat.kraft.clone(); k.mat.rawBean.color.setHex(0xa7ad83); k.mat.rawBean.name = 'rawBean'; }
    const loaf = (c, m, n) => { plate(c); for (let i = 0; i < 6; i++) c.cyl(m, -.14 + (i % 3) * .14, .018, i < 3 ? -.07 : .07, .055, n, .035, 10); };
    const chefPools = Object.fromEntries(Object.entries({
        k_beans: c => tubOf(c, 'rawBean'), k_brown: c => tubOf(c, 'coffee'), k_bowl: c => tubOf(c, 'white'), k_dough: c => tubOf(c, 'cream'),
        k_pick: c => { c.cyl('steel',0,0,0,.018,.23); c.cyl('steel',0,.20,0,.065,.025,undefined,12); }, k_bucket: c => { c.cyl('steel',0,0,0,.11,.14,.09,14); c.cyl('steel',0,.07,0,.12,.018,.10,14); },
        k_bags: c => { plate(c); for (let i = 0; i < 6; i++) { c.box(i % 2 ? 'cyan' : 'matte', -.14 + (i % 3) * .14, .018, i < 3 ? -.07 : .07, .11, .17, .07); c.box(i % 2 ? 'pink' : 'white', -.14 + (i % 3) * .14, .075, (i < 3 ? -.07 : .07) + .037, .07, .06, .006); } },
        k_sack: c => { c.round('kraft', 0, 0, 0, .34, .16, .24, .06); c.round('kraft', 0, .15, 0, .28, .05, .19, .05); c.box('white', 0, .05, .122, .16, .07, .004); },
        k_raw: c => loaf(c, 'cream', .045), k_bread: c => loaf(c, 'bread', .07), k_cakes: c => { plate(c); for (let i = 0; i < 4; i++) { const x = i % 2 ? .1 : -.1, z = i < 2 ? -.07 : .07; c.cyl(i % 3 ? 'cream' : 'coffee', x, .018, z, .062, .06, .062, 10); c.cyl(i % 3 ? 'pink' : 'white', x, .078, z, .064, .02, .064, 10); } },
        k_box: c => { c.box('kraft', 0, 0, 0, .34, .22, .26); c.box('white', 0, .22, 0, .06, .004, .262); }
    }).map(([n, draw]) => [n, makePool('三樓' + n, 3, draw)]));
    Object.assign(chefPools, Object.fromEntries(Object.entries({
        filter: c => { c.cyl('steel', 0, 0, 0, .12, .025, .12, 12); c.cyl('black', 0, .035, 0, .105, .012, .105, 12); },
        handle: c => { c.cyl('steel', 0, .035, 0, .09, .028, .09, 12); c.box('black', .15, .035, 0, .20, .035, .04); },
        pitcher: c => { c.cyl('steel', 0, .09, 0, .10, .11, .08, 12); c.tube('steel', [[.08,.16,0],[.16,.18,0],[.18,.04,0],[.08,.02,0]], .012, true); },
        cloth: c => { c.box('white', 0, .025, 0, .19, .04, .15); c.box('grey', .02, .05, .01, .13, .012, .10); }
    }).map(([n, draw]) => [n, makePool('飲料' + n, 1, draw)])));
    const bagPool = makePool('外帶購物袋', 20, c => {
        c.box('white', 0, 0, 0, .12, .28, .25);
        c.box('grey', 0, .279, 0, .1, .004, .23);
        for (const x of [-.045, .045]) c.tube('black', [[x, .27, -.06], [x, .355, -.035], [x, .355, .035], [x, .27, .06]], .007, true);
    }, () => {
        if (!window.SIGN105 || !T.ShapeGeometry) return null;
        const P = [], N = [];
        for (const [kind, h, y] of [['mark', .095, .135], ['word', .041, .07]]) {
            const shapes = window.SIGN105[kind].s.map(rings => {
                const pts = q => q.map(([x, v]) => new T.Vector2(x * h, v * h + y)), sh = new T.Shape(pts(rings[0]));
                rings.slice(1).forEach(q => sh.holes.push(new T.Path(pts(q))));
                return sh;
            });
            for (const side of [Q, -Q]) {
                const g = new T.ShapeGeometry(shapes, 1).toNonIndexed();
                g.translate(0, 0, .0615); g.rotateY(side);
                P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
            }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
        return new T.InstancedMesh(g, k.mat.black, 20);
    });
    // 2 樓回收機器人：跟旁邊分類桶同寬同高，正面一個投入口，滿了才亮燈
    const binPool = makePool('二樓回收機器人', 1, c => {
        for (const x of [-0.15, 0.15]) for (const z of [-0.15, 0.15]) c.cyl('black', x, 0, z, 0.045, 0.08, 0.045, 12);
        c.round('steel', 0, 0.07, 0, 0.47, 0.70, 0.48, 0.05);
        c.round('matte', 0, 0.77, 0, 0.48, 0.045, 0.49, 0.05);
        c.box('dark', 0, 0.815, 0, 0.31, 0.012, 0.2);
        c.box('screen', 0, 0.60, 0.236, 0.30, 0.09, 0.016);
        c.box('dark', 0, 0.36, 0.238, 0.36, 0.012, 0.012);
    });
    const binLedPool = makePool('回收機器人滿載燈', 1, c => c.box('lightCyan', 0, 0.635, 0.246, 0.22, 0.014, 0.006));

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

    /* 雨傘（擁有者 2026-12-31：下雨天客人要撐傘）。原點在握把，傘面另外畫，收傘時縮成一束 */
    const umCloth = ['black', 'umWhite', 'grey'].map((m, i) => makePool('雨傘面' + i, 60, c => {
        const P = [], at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], tri = (...v) => { for (const q of [v, [v[0], v[2], v[1]]]) for (const t of q) P.push(...t); };
        for (let j = 0; j < 8; j++) {
            const a = j * PI / 4, b2 = a + PI / 4, mid = a + PI / 8, top = [0, 0, 0], l = at(a, .33, -.055), r = at(b2, .33, -.055), l2 = at(a, .56, -.20), r2 = at(b2, .56, -.20), dip = at(mid, .485, -.165);
            tri(top, l, r); tri(l, l2, dip); tri(l, dip, r); tri(r, dip, r2);
        }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); c.geo(m, g);
    }));
    const umStick = makePool('雨傘桿', 60, c => {
        c.cyl('steel', 0, 0, 0, .009, 1.04, .009, 6);
        c.tube('black', [[0, .05, 0], [0, -.09, 0], [0, -.125, .02], [0, -.125, .05], [0, -.10, .065]], .015, true);
    });
    // 門口的傘架：下雨才拿出來，立在門廊下玻璃旁
    const umRack = makePool('雨傘架', 1, c => {
        c.round('white', 0, 0, 0, .34, .05, .62, .04);
        for (const x of [-.15, .15]) for (const z of [-.28, .28]) c.cyl('dark', x, .05, z, .012, .47, .012, 8);
        for (const y of [.27, .51]) { for (const x of [-.15, .15]) c.box('dark', x, y, 0, .016, .016, .56); for (const z of [-.28, 0, .28]) c.box('dark', 0, y, z, .30, .016, .016); }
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

    const RACK = [6.25, 15.12], UM_IN = 14.95;               // 傘架位置；過了這條線傘就放進架子
    const umList = [], umAll = []; let wetOut = false, rackOut = false;
    // 公車候車亭的屋頂下不用撐
    function underRoof(p) {
        const x = Math.abs(p.x - 8), z = p.y - 8; if (z < 30) return false;
        const r = Math.hypot(x, z), a = Math.atan2(x, z) - 28 * PI / 180;
        return Math.abs(a * r) < 3.2 && (r > 67.2 && r < 68.9 || r > 82.4 && r < 84.1);
    }
    // 兩個人靠得很近、並肩走時共撐一把：回傳另一人在左邊還是右邊
    function besideMe(p, o, loose) {
        const dx = o.x - p.x, dz = o.y - p.y, side = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw), ahead = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw), k2 = loose ? .07 : 0;
        return Math.abs(side) > .4 - k2 && Math.abs(side) < .8 + k2 && Math.abs(ahead) < .42 + k2 ? Math.sign(side) : 0;
    }
    function umbrellas(list, dt) {
        umList.length = 0;
        for (const p of list) {
            if (p.driver) continue;
            const out = p.floor === 1 && !p.away && (p.park || p.y > UM_IN);
            if (!out) { p.um = undefined; p.umHas = false; p.umSide = 0; p.umBy = null; continue; }
            if (wetOut) p.umHas = true; else if (p.um === undefined) p.um = 0;      // 走到一半才下雨：拿出傘慢慢撐開
            if (p.umHas) umList.push(p);
        }
        for (const p of umList) {
            const g = p.group, first = g && g.m[0], pal = first === p ? g.m[1] : first;
            if (first === p) { p.umSide = pal && pal.fade > .5 && !(pal.later > 0) && p.sit < .1 && pal.sit < .1 && wetOut ? besideMe(p, pal, p.umSide) : 0; if (pal) pal.umBy = p.umSide ? p : null; }
            else if (!g) { p.umBy = null; p.umSide = 0; }
            const want = wetOut && !p.fold && !p.umBy && !(!p.park && p.y < 15.9) && !underRoof(p) ? 1 : 0;
            if (p.um === undefined) p.um = want;
            p.um += Math.max(-dt / .6, Math.min(dt / .6, want - p.um));
            p.umMid = (p.umMid || 0) + ((p.umSide ? 1 : 0) - (p.umMid || 0)) * Math.min(1, dt * 5);
        }
        // 擦身而過時其中一人把傘舉高，傘面不會插在一起
        for (const p of umList) {
            let up = 0;
            if (p.um > .3) for (const o of umList) if (o !== p && o.um > .3 && (o.size < p.size || o.size === p.size && o.id < p.id) && (o.x - p.x) ** 2 + (o.y - p.y) ** 2 < 1.7) up = Math.min(2, up + 1);
            p.umUp = (p.umUp || 0) + (up * .22 - (p.umUp || 0)) * Math.min(1, dt * 5);
        }
    }
    const smooth = (v, a, b2) => { const q = Math.max(0, Math.min(1, (v - a) / (b2 - a))); return q * q * (3 - 2 * q); };
    function emitUmbrella(p, side, clock) {
        const open = smooth(p.um, .35, 1), up = smooth(p.um, 0, .5), mid = p.umMid || 0, L = (.76 + .36 * open) + (p.umUp || 0) * open, r = (.10 + .98 * open) * (1 + .14 * mid), sway = Math.sin(clock * 1.3 + p.id) * .02;
        // 收起來時傘尖朝下，撐開時往頭頂這邊靠；共撐就移到兩人中間
        setJoint(_j2, _rootM, side * .205, .80, .26, (PI - .12) * (1 - up) - .16 * up, 0, side * (.13 * (1 - mid) - .10 * mid) * up + sway * up);
        emitPart(umStick, _j2, 0, 0, 0, 0, 0, 0, 1, L, 1);
        emitPart(umCloth[p.id % 3], _j2, 0, L, 0, 0, p.id, 0, r, 1 + 1.6 * (1 - open), r);
    }
    // 傘架上的傘跟著店裡的人數多寡
    function emitRack() {
        if (!rackOut) return;
        opacity = 1; const y = BASE_Y[1] + .03, n = Math.min(10, 2 + Math.round(guests.filter(g => g.active).length / 4));
        emitWorld(umRack, RACK[0] - 8, y, RACK[1] - 8, 0, 1);
        for (let i = 0; i < n; i++) {
            const j = i * 7 % 10, x = RACK[0] - 8 + (j % 2 ? .075 : -.075), z = RACK[1] - 8 + ((j >> 1) - 2) * .115;
            _v.set(x, y + .80, z); _e.set(PI + .05 * Math.sin(j * 5), j * 2, .05 * Math.cos(j * 3)); _q.setFromEuler(_e); _s.setScalar(1); _rootM.compose(_v, _q, _s);
            emitPart(umStick, _rootM, 0, 0, 0, 0, 0, 0, 1, .74, 1); emitPart(umCloth[j % 3], _rootM, 0, .74, 0, 0, 0, 0, .10, 2.6, .10);
        }
    }

    // 撐傘的那隻手空出來：包裝袋換手，另一杯先收進袋子裡
    function emitPerson(p, clock) {
        const um = p.umHas && p.um !== undefined && !(p.umBy && p.um < .02);
        if (!um) return drawPerson(p, clock, 0);
        const c = p.carry, bag = /bag|box/i.test(c), side = p.umSide || (bag || p.cane ? -1 : 1);
        p.carry = side < 0 ? (bag ? c.replace('cupB', 'b') : '') : c === 'cup' ? c : '';
        drawPerson(p, clock, side); p.carry = c;
    }
    // 繪製一位人物（含行走擺臂邁步、端托盤／拿杯袋、坐姿屈膝與工作微動作）
    function drawPerson(p, clock, um) {
        if (p.fade <= 0.01) return;
        opacity = p.fade;
        const sc = p.size;
        const sit = p.sit;
        const walk = p.walk * (1 - sit);
        const beat = p.beat;
        const wide = p.wide || 1, deep = 1 + (wide - 1) * 1.35, limb = 1 + (wide - 1) * .7;
        const bob = Math.abs(Math.sin(beat)) * 0.026 * walk;
        const ground = BASE_Y[p.floor] + (p.dh || 0) + (p.floor === 1 && (p.park || p.y >= 16) ? .03 : 0);
        const wy = ground + bob;
        // 長凳的落腳點在凳前，坐下時才往後移到椅墊。
        const wx = p.x - 8, wz = bodyZ(p) - 8;
        emitWorld(feet, wx, ground + .012, wz, 0, sc);

        _v.set(wx, wy, wz); _e.set(0, p.yaw, 0); _q.setFromEuler(_e); _s.setScalar(sc);
        _rootM.compose(_v, _q, _s);

        // 骨盆與上身（坐姿時臀部底面恰貼於 0.455~0.46m 椅墊）
        const py = 0.50 + 0.025 * sit, pz = -0.025 * sit;
        emitPart(pill[p.pants], _rootM, 0, py, pz, 0, 0, 0, (p.skirt ? 0.34 : 0.30) * wide, p.skirt ? 0.19 : 0.15, (p.skirt ? 0.24 : 0.20) * deep);
        emitPart(pill[p.shirt], _rootM, 0, 0.74 + 0.02 * sit, -0.02 * sit, 0, 0, 0, 0.33 * wide, 0.42, 0.22 * deep);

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
            setJoint(_j1, _rootM, s * 0.084 * limb, 0.50 + 0.015 * sit, -0.02 * sit, hipRx, 0, 0);
            emitPart(pill[p.pants], _j1, 0, -0.122, 0, 0, 0, 0, 0.116 * limb, 0.255, 0.118 * limb);
            setJoint(_j2, _j1, 0, -0.245, 0, kneeRx, 0, 0);
            emitPart(pill[p.pants], _j2, 0, -0.110, 0, 0, 0, 0, 0.096 * limb, 0.220, 0.098 * limb);
            emitPart(pill[p.shoes], _j2, 0, -0.218, 0.024, 0, 0, 0, 0.108, 0.074, 0.162);
        }

        // 雙臂與小手
        const seat = p.seatIdx >= 0 ? F2_SEATS[p.seatIdx] : null, act = sit > .5 && !p.carry ? p.act || '' : '';
        // 聊天：對面或隔壁也坐著才聊，兩人輪流講，講的人比手勢，聽的人點頭
        const mate = act === 'chat' && seat ? guests.find(o => o.active && !o.away && o.seatIdx === seat.mate && o.sit > .5) : null;
        const turn = Math.sin(clock * .42 + (p.seatIdx >> 1) * 1.7), talking = mate && (p.seatIdx & 1 ? turn > 0 : turn <= 0);
        const doing = act === 'chat' && !mate ? 'phone' : act, busy = Math.sin(clock * 5.2 + p.id * 1.3);
        const sipping = sit > .5 && Math.sin(clock * .23 + p.id * 2.1) > .93;
        const workWave = p.work ? Math.sin(clock * 3.4 + p.id) : 0;
        for (const s of [-1, 1]) {
            let armRx = -s * Math.sin(beat) * 0.36 * walk;
            let armRz = s * 0.12;
            if (um === s) { armRx = -1.25; armRz = 0; }        // 握著傘
            else if (p.carry === 'shop' && s === 1) {              // 右手拿夾子，左手端餐盤
                armRx = p.extra ? -.35 : -.82 - (p.pick || 0) * .5; armRz = p.extra ? .3 : .02;
            } else if (p.carry === 'tray' || p.carry === 'load' || p.carry === 'hold' || p.carry === 'shop' || chefPools[p.carry]) {
                armRx = -1.08;
                armRz = -s * 0.22;
            } else if ((p.carry === 'cup' || p.carry === 'cupBag' || p.carry === 'cupBox') && s === -1) {
                armRx = -1.02;
                armRz = 0.20;
            } else if (/^(cupBag|bag|cupBox|box)$/.test(p.carry) && s === 1) {
                armRx = -0.12;
                armRz = 0.26;
            } else if (p.work > 0) {
                armRx = -0.78 + s * workWave * 0.16;
                armRz = -s * 0.14;
            } else if (p.cane && s === 1) {
                armRx = -.42 + Math.sin(beat) * .16 * walk; armRz = .10;
            } else if (p.pose === 'snap' && !walk && !um) {          // 舉手機拍照
                armRx = s === 1 ? -1.52 : -1.40; armRz = -s * .24;
            } else if (p.pose === 'wave' && s === 1 && !walk && !um) {   // 被拍的人舉手擺姿勢
                armRx = -.35; armRz = 2.35 + Math.sin(clock * 3 + p.id) * .12;
            } else if (sit > 0.5) {
                armRx = -0.62; armRz = -s * 0.10;
                if (sipping && s === -1) { armRx = -1.75; armRz = .34; }
                else if (doing === 'phone') { if (s === 1) { armRx = -1.38; armRz = -.30; } else if (busy > .2) { armRx = -1.25; armRz = .42; } }
                else if (doing === 'tablet') { armRx = -1.18 + (s === 1 ? busy * .05 : 0); armRz = -s * .16; }
                else if (doing === 'book') { armRx = -1.22; armRz = -s * .24; }
                else if (doing === 'laptop') { armRx = -1.02 + s * busy * .035; armRz = -s * .16; }
                else if (doing === 'homework') { armRx = -1.02 + (s === 1 ? busy * .05 : 0); armRz = -s * (s === 1 ? .2 + busy * .03 : .12); }
                else if (talking) { armRx = -.86 - Math.max(0, Math.sin(clock * 2.6 + s)) * .42; armRz = s * .10; }
            }
            setJoint(_j1, _rootM, s * (0.205 + (wide - 1) * .165), 0.89 + 0.02 * sit, -0.02 * sit, armRx, 0, armRz);
            emitPart(pill[p.shirt], _j1, 0, -0.135, 0, 0, 0, 0, 0.095 * limb, 0.270, 0.095 * limb);
            emitPart(handPool, _j1, 0, -0.275, 0, 0, 0, 0, 1, 1, 1);
            if (p.carry === 'shop' && s === 1 && !p.extra) emitPart(tongsPool, _j1, 0, -.30, .03, .9, 0, 0, 1, 1, 1);
            if (doing === 'phone' && s === 1 && !p.carry) emitPart(phonePool, _j1, -.02, -.34, -.02, 1.75, 0, 0, 1, 1, 1);
            if (p.pose === 'snap' && s === 1 && !walk && !p.carry && !um) emitPart(phonePool, _j1, -.06, -.34, -.02, 1.6, 0, 0, 1, 1, 1);
            if (doing === 'homework' && s === 1) emitPart(penPool, _j1, 0, -.33, .03, .5, 0, 0, 1, 1, 1);
        }

        // 頭部、髮型與烘焙師白帽
        const still = doing && !mate, beside = mate && seat.kind === 'step' ? (p.seatIdx & 1 ? -1 : 1) * .85 : 0;
        const lookYaw = beside + (1 - walk) * Math.sin(clock * 0.85 + p.id * 1.7) * (p.work ? 0.10 : still ? .04 : 0.14);
        const lookPitch = sipping ? -.08 : still ? .30 : mate ? (talking ? .02 : .06 + Math.max(0, Math.sin(clock * 2.1 + p.id)) * .10) : p.work ? 0.14 : sit > 0.5 ? 0.08 : p.old ? .10 : 0.02;
        const hs = p.head || 1;
        setJoint(_j1, _rootM, 0, 0.96 + 0.02 * sit, -0.02 * sit, lookPitch, lookYaw, 0);
        emitPart(headPool, _j1, 0, 0, 0, 0, 0, 0, hs, hs, hs);
        emitPart(hairPools[p.hair], _j1, 0, 0, 0, 0, 0, 0, hs, hs, hs);
        if (p.glasses) emitPart(glassesPool, _j1, 0, 0, 0, 0, 0, 0, hs, hs, hs);
        if (p.bakerHat) {
            emitPart(pill.white, _j1, 0, 0.51, -0.02, -0.10, 0, 0, 0.29, 0.17, 0.29);
        }

        if (um) emitUmbrella(p, um, clock);
        // 手持物品或入座後放在桌上的杯盤
        if (chefPools[p.carry]) emitPart(chefPools[p.carry], _rootM, 0, .70, .31, 0, 0, 0, 1, 1, 1);
        if (p.carry === 'load') emitLoad(p.zone, _rootM, .74, .33);
        if (p.carry === 'hold') for (let i = 0; i < p.picks.length && i < 2; i++) {
            const q = warePools[p.picks[p.picks.length - 1 - i]]; if (!q) continue;
            if (p.hold === 'bean') emitPart(q, _rootM, p.picks.length > 1 ? (i - .5) * .17 : 0, .66, .29, 0, 0, 0, 1, 1, 1);
            else emitPart(q, _rootM, 0, .70 + i * .137, .29, 0, 0, 0, 1, 1, 1);
        }
        if (p.carry === 'shop') {
            emitPart(shopTrayPool, _rootM, -.05, .735, .31, 0, 0, 0, 1, 1, 1);
            emitWares(p.picks, _rootM, .752, .31, .085, .06, .62);
            if (p.extra) emitPart(tongsPool, _rootM, .06, .775, .22, 0, .4, 0, 1, 1, 1);
        }
        if (p.extra && warePools[p.extra]) emitPart(warePools[p.extra], _rootM, .29, .56, .10, 0, Q, 0, .9, .9, .9);     // 夾在手邊的豆子或禮盒
        if (p.cane && !sit && (!p.carry || p.carry === 'cup')) emitPart(canePool, _rootM, .27 + (wide - 1) * .16, .012, .15 + .1 * Math.sin(beat) * walk, 0, 0, 0, 1, 1, 1);
        if (p.carry === 'bag' || p.carry === 'cupBag') emitPart(bagPool, _rootM, .275, .27, .03, 0, 0, 0, 1, 1, 1);
        if (p.carry === 'box' || p.carry === 'cupBox') emitPart(cakeBoxPool, _rootM, .275, .41, .03, 0, 0, 0, 1, 1, 1);
        if (p.carry === 'tray') {
            if (cakePools[p.cake]) emitPart(cakePools[p.cake], _rootM, .075, .77, .28, 0, 0, 0, .56, .56, .56);
            emitPart(trayPool, _rootM, 0, 0.74, 0.28, 0, 0, 0, 1, 1, 1);
            emitPart(cupPool, _rootM, -0.085, 0.756, 0.28, 0, 0, 0, 1, 1, 1);
        } else if (p.carry === 'cup' || p.carry === 'cupBag' || p.carry === 'cupBox') {
            emitPart(cupPool, _rootM, -0.12, 0.75, 0.24, 0, 0, 0, 1, 1, 1);
        }
        if (seat && sit > .5 && !p.carry) emitTable(p, seat, doing, sipping);
        if (sipping && !p.work) emitPart(cupPool, _rootM, -.07, .92, .27, -.5, 0, 0, 1, 1, 1);
        if (doing === 'tablet') emitPart(tabletPool, _rootM, 0, .86, .31, .75, 0, 0, 1, 1, 1);
        if (doing === 'book') emitPart(bookPool, _rootM, 0, .84, .30, -.65, 0, 0, 1, 1, 1);
    }
    // 桌上的杯盤和筆電、作業；人去廁所時東西還在桌上
    function emitTable(p, seat, doing, sipping) {
        const tb = seat.table, ty = BASE_Y[2] + tb[2], a = p.yaw + PI, big = doing === 'laptop' || doing === 'homework', step = seat.kind === 'step';
        // 長桌上把托盤推到旁邊，前面放筆電或作業；階梯座的筆電放腿上
        const shift = big && !step ? .33 : 0, ca = Math.cos(a), sa = Math.sin(a);
        const tx = tb[0] - 8 + shift * ca, tz = tb[1] - 8 - shift * sa;
        emitWorld(trayPool, tx, ty, tz, a, p.fade);
        if (cakePools[p.cake]) emitWorld(cakePools[p.cake], tx + .075 * ca, ty + .03, tz - .075 * sa, a + PI, .56 * p.fade);
        if (!sipping) emitWorld(cupPool, tx - 0.085 * ca, ty + 0.016, tz + 0.085 * sa, a, p.fade);
        if (big) emitWorld(doing === 'laptop' ? laptopPool : workPool, step ? seat.pos[0] - 8 + .33 * Math.sin(p.yaw) : tb[0] - 8 - .03 * Math.sin(p.yaw), step ? BASE_Y[2] + seat.pos[2] + .60 : ty,
            step ? seat.pos[1] - 8 + .33 * Math.cos(p.yaw) : tb[1] - 8 - .03 * Math.cos(p.yaw), p.yaw, 1);
    }

    /* ==================== 四、店員、單台補貨機器人與客人狀態機 ==================== */

    // 平滑角度插值
    function turnToward(cur, target, rate) {
        let d = (target - cur) % (PI * 2);
        if (d > PI) d -= PI * 2;
        if (d < -PI) d += PI * 2;
        return Math.abs(d) <= rate ? target : cur + Math.sign(d) * rate;
    }

    /* 客人長相：身高體重照台灣 19 歲以上平均（男 169.9 公分、73.8 公斤，女 157.6 公分、59.1 公斤）加個人差異，
       長輩、學生、小孩都有；衣服只用黑白灰咖牛皮。 */
    const bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;     // 平均 0、標準差約 1
    const pickOf = list => list[Math.floor(rnd() * list.length)];
    function newLook(child) {
        const f = rnd() < .55, u = rnd(), age = child ? 'kid' : u < .15 ? 'old' : u < .29 ? 'teen' : 'adult';
        const tall = age === 'kid' ? 108 + rnd() * 34 : (f ? 157.6 : 169.9) + bell() * (f ? 5.6 : 6.2) - (age === 'old' ? 4 : 0) + (age === 'teen' ? 1 : 0);
        const bmi = Math.max(17.5, Math.min(36, age === 'kid' ? 17.5 + bell() * 1.6 : age === 'teen' ? 21.5 + bell() * 3 : (f ? 23.8 : 25.6) + bell() * 3.9));
        const shirt = pickOf(['white', 'white', 'grey', 'kraft', 'dark', 'black', 'coffee']);
        return {
            age, female: f, old: age === 'old', size: tall / 164, wide: Math.max(.84, Math.min(1.36, 1 + (bmi - 23.5) * .03)), head: age === 'kid' ? 1.14 : 1,
            hair: age === 'old' ? (f ? 5 : 4) : age === 'kid' ? (f ? pickOf([6, 7, 7]) : pickOf([1, 3])) : f ? pickOf([0, 2, 2, 6]) : pickOf([1, 3]),
            shirt, pants: pickOf(['black', 'dark', 'grey', 'kraft', 'white'].filter(m => m !== shirt)), shoes: pickOf(['black', 'white']), skirt: f && rnd() < .45 ? 1 : 0,
            glasses: rnd() < (age === 'old' ? .5 : age === 'teen' ? .45 : age === 'kid' ? .1 : .3), cane: age === 'old' && rnd() < .35,
            speed: age === 'old' ? .74 + rnd() * .14 : age === 'teen' ? 1.15 + rnd() * .15 : 1.02 + rnd() * .2
        };
    }

    // 店員：1 樓兩位（結帳、咖啡與補貨）、3 樓三位（甜點、烘豆、辦公室）
    const worker = (id, floor, route, look, speed) => Object.assign({
        id, floor, route, speed, x: route[0][0], y: route[0][1], dh: 0, yaw: route[0][2], fade: 1, size: 1,
        shirt: 'white', pants: 'black', shoes: 'black', skirt: 0, bakerHat: 0, seatIdx: -1,
        idx: 0, timer: route[0][3], walk: 0, beat: id, sit: route[0][4] || 0, work: 1, carry: ''
    }, look);
    const barista = worker(1, 1, ROUTES.barista, { hair: 0, shoes: 'white', apron: 'black', size: 0.98 }, 0.95);
    const baker = worker(2, 3, ROUTES.baker, { hair: 1, pants: 'dark', apron: 'coffee', bakerHat: 1, size: 1.03 }, 1.08);
    const helper = barista; // 乙只做飲料，架上的貨由機器人自己補（擁有者 2026-12-31）
    const cashier = worker(5, 1, ROUTES.cashier, { hair: 2, apron: 'black', size: 0.97 }, 0.9);
    const roaster = worker(6, 3, ROUTES.roaster, { hair: 3, shirt: 'dark', apron: 'black', size: 1.03 }, 1.0);
    const office = worker(7, 3, ROUTES.office, { hair: 2, pants: 'dark', size: 0.98 }, 0.95);
    baker.act = roaster.act = 'phone';
    // 三樓的流程、庫存、走道都在 kitchen.js
    const kitchen = window.Kitchen105({ pace: PACE, traceAll: !!cfg.traceAll, rnd: (n => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; })(777) }), CHEFS = [[roaster, 'roast'], [baker, 'bake'], [office, 'office']];
    for (const [p, kind] of CHEFS) { kitchen.hire(p, kind); kitchen.sit(p, kitchen.home(kind).n); }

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
        if (next !== undefined) e.target = next;
        else if ((e.idle += dt) > 3) e.target = e.home;
    }
    const lift = makeLift(1, 1), staffLift = makeLift(3, 3);
    const live = { kitchen, loaded: 0, delivered: 0, drinksMade:0, drinkOrders:allDrinkOrders, checkoutStats, get activeDrink(){return activeDrink;}, wc1: false, wc2a: false, wc2b: false, wc2c: false, wc3: false, shift: null, people: Array.from({ length: MAX_PEOPLE + 12 }, () => ({ floor: 1, x: 0, y: 0 })), count: 0, lift, staff: staffLift, crowd };
    const CARGO = [14.50, 1.90];                            // 機器人在員工梯內的位置

    // 後場走道和員工電梯一次只讓一台機器人走，免得在門口互卡
    let corridor = null;

    /* 貨架庫存：客人拿走就從架上消失，某一區剩到 low 以下就叫機器人下來補。n 是滿架數量，out 是目前少掉的 */
    const goods = {};
    /* 做飲料照後檯由右往左走，不回頭（擁有者 2027-01-01 同意的設計圖）。
       拿鐵：取奶 → 磨豆 → 萃取打奶 → 擦蒸氣管 → 加蓋 → 交餐；美式少取奶和擦管；茶：泡茶 → 調味 → 加冰 → 封杯 → 交餐 */
    const STEP = {
        milk:{name:'get-milk',t:1.5,spot:[7.35,6.86],yaw:PI,carry:'pitcher'}, grind:{name:'grind',t:3,spot:[6.76,6.86],yaw:PI,carry:'filter'},
        shot:{name:'extract-and-get-milk',t:5,spot:[6.03,6.86],yaw:PI,carry:'handle'}, wipe:{name:'wipe',t:1,spot:[6.03,6.86],yaw:PI,carry:'cloth'},
        tea:{name:'brew-tea',t:3.5,spot:[9.30,6.86],yaw:PI,carry:'cup'}, mix:{name:'mix',t:2,spot:[8.68,6.86],yaw:PI,carry:'cup'}, ice:{name:'ice',t:1.2,spot:[7.98,6.86],yaw:PI,carry:'cup'},
        lid:{name:'lid',t:2,spot:[5.28,6.86],yaw:PI,carry:'cup'}, give:{name:'pickup',t:2,spot:[5.15,7.52],yaw:0,carry:'cup'}
    };
    const LATTE = [STEP.milk,STEP.grind,STEP.shot,STEP.wipe,STEP.lid,STEP.give], AMERICANO = [STEP.grind,STEP.shot,STEP.lid,STEP.give], TEA = [STEP.tea,STEP.mix,STEP.ice,STEP.lid,STEP.give];
    const recipeOf = o => o.latte ? LATTE : o.id % 2 ? TEA : AMERICANO;
    let rinseCount=0, rinseTimer=0;
    const drinkStats = { total: 0, expired: 0, ready: 0, waitSum: 0 };
    live.drinkStats = drinkStats;
    function queueDrink(g) { if(checkoutStats.last!==null) checkoutStats.maxGap=Math.max(checkoutStats.maxGap,clock-checkoutStats.last); checkoutStats.last=clock; checkoutStats.count++; checkoutStats.orders++; drinkStats.total++; const o={id:++drinkSeq, guest:g.id, latte:rnd()<.68, wait:0, status:'queued'}; drinkOrders.push(o); allDrinkOrders.push(o); if(allDrinkOrders.length>50) allDrinkOrders.shift(); g.drinkOrder=o; return o; }
    for (const [key, n, low, out] of [['cake', 90, .64, 24], ['island', 28, .56, 9], ['front', 34, .56, 9], ['rear', 60, .68, 10],
        ['right', 120, .78, 14], ['beans', 65, .68, 12], ['gifts', 26, .56, 6]]) goods[key] = { key, n, low, out: 0, start: out, items: [], gone: [] };
    const zoneAt = (name, x, y) => /^蛋糕/.test(name) ? 'cake' : /^豆袋/.test(name) ? 'beans' :
        /^禮盒/.test(name) ? (y > 13 ? 'gifts' : '') : y > 13.3 ? 'front' : x < 13 && y > 11 ? 'island' : x > 15 ? 'right' : 'rear';
    for (const it of cfg.shop?.userData?.goods || []) { const zone = zoneAt(it.name, it.x, it.y); if (zone) goods[zone].items.push(it); }
    for (const key in goods) if (goods[key].items.length) {
        goods[key].n = goods[key].items.length; goods[key].kinds = [...new Set(goods[key].items.map(it => it.name))];
    }
    function showItem(it, on) {
        for (const [mesh, from, n] of it.parts) {
            const p = mesh.geometry.index || mesh.geometry.attributes.position;
            if (on) p.array.set(mesh.userData.full.subarray(from, from + n), from); else p.array.fill(0, from, from + n);
            p.addUpdateRange(from, n); p.needsUpdate = true;
        }
        it.off = !on; live.moved = true;                     // 商品有變，影子要重畫
    }
    /* 下班把架上的東西全部收進三樓倉庫和冷凍室，開店前再擺回來（擁有者 2026-12-31：「下班之後都要清空收到倉庫裡」）。
       v＝收了多少（0 全在架上、1 全收完）。一樓一區一區、由上往下收；三樓的櫃子和倉庫的收納箱由 kitchen.js 照同一個數字畫 */
    let packList = null, packAt = 0;
    function pack(v) {
        shift.packed = kitchen.packed = v;
        packList ||= Object.values(goods).flatMap(z => z.items.slice().sort((a, b) => b.h - a.h));
        const n = Math.round(v * packList.length);
        if (n > packAt) { for (let i = 0; i < n; i++) if (!packList[i].off) showItem(packList[i], false); }
        else if (n < packAt) { for (let i = n; i < packAt; i++) if (packList[i].off) showItem(packList[i], true); if (!n) for (const z of Object.values(goods)) if (z.items.length) { z.out = 0; z.gone = []; } }
        packAt = n;
    }
    // 從最靠近客人、手拿得到的高度先拿
    function takeGoods(key, x, y, n) {
        const z = goods[key], got = [];
        while (got.length < n && z.out < z.n) {
            let best = null, bd = 1e9;
            for (const it of z.items) if (!it.off) { const d = Math.hypot(it.x - x, it.y - y) + Math.abs(it.h - 1) * .4 + rnd() * 1.3; if (d < bd) { bd = d; best = it; } }
            if (best) { showItem(best, false); z.gone.push(best); }
            z.out++; got.push(best ? best.name : pickOf(SPARE[kindOf(key)]));
        }
        return got;
    }
    function putGoods(key, n) { const z = goods[key]; let done = 0; for (; n > 0 && z.out > 0; n--) { const it = z.gone.shift(); if (it) showItem(it, true); z.out--; done++; } return done; }
    function resetGoods(full) { for (const key in goods) { putGoods(key, 1e4); if (!full) for (let i = 0; i < goods[key].start; i++) takeGoods(key, .5 + rnd() * 15, 8 + rnd() * 6, 1); } }
    const left = z => 1 - z.out / z.n;
    // 哪幾區要補：低於門檻的先，機器人一趟帶兩盤，蛋糕從櫃檯裡面補所以排第一
    function wantZones() {
        const all = Object.values(goods).sort((a, b2) => left(a) / a.low - left(b2) / b2.low);
        if (left(all[0]) > all[0].low) return null;
        return all.filter((z, i) => i < 2 && left(z) < .9).map(z => z.key).sort((a, b2) => (b2 === 'cake') - (a === 'cake'));
    }

    // 補貨機器人：3 樓充電 → 樓下某區快賣完就裝貨 → 1 樓跟支援同事一起補 → 回 3 樓
    const robot = {
        floor: 3, x: 15.255, y: 4.775, yaw: -Q, fade: 1, zones: [],
        phase: 'charging3F', path: null, wp: 0, timer: 5, inLift: false, boarding: false, cargo: {}, got: 0, tour: [], at: 'load'
    };
    // 2 樓回收機器人
    const bin = {
        id: 8, floor: 2, x: BIN_DOCK[0], y: BIN_DOCK[1], yaw: 0, fade: 1, fill: 2,
        phase: 'docked2F', path: null, wp: 0, timer: 0, inLift: false, boarding: false
    };

    function startPath(r, pts, nextPhase) {
        r.path = pts; r.wp = 1; r.x = pts[0][0]; r.y = pts[0][1];
        r.nextPhase = nextPhase; r.phase = 'move';
    }
    function drive(r, dt, spd) {
        const tgt = r.path[r.wp], dx = tgt[0] - r.x, dy = tgt[1] - r.y, dist = Math.hypot(dx, dy);
        if (live.waitSlide?.(r,tgt[0],tgt[1])) return;
        if (dist > 0.001) r.yaw = turnToward(r.yaw, Math.atan2(dx, dy), dt * 6);
        if (r.floor===1 && dist>.001) {                      // 客人在前面就停，停久了自己繞過去
            const f=Math.min(1,spd*dt/dist), near=r.held>8 ? .46 : .58;
            const corner=r.off && !shopFree(r.x+dx*f,r.y+dy*f,.28);      // 繞開客人後回原路，不從櫃角切過去
            if (corner || robotStop(r,r.x+dx*f,r.y+dy*f,near)) {
                r.held=(r.held||0)+dt;
                if ((corner || r.held>1.2) && r.y>9.12) {
                    const a0=Math.atan2(dy,dx), step=Math.min(dist,spd*dt);
                    for (const i of [1,-1,2,-2,3,-3,4,-4]) { const a=a0+i*PI/8, x=r.x+step*Math.cos(a), y=r.y+step*Math.sin(a); if (shopFree(x,y,.28) && !robotStop(r,x,y,near)) { r.x=x; r.y=y; r.off=true; return; } }
                }
                return;
            }
            r.held=Math.max(0,(r.held||0)-dt*2);
        }
        if (r.floor===3 && shift.mode==='work' && shown3 && dist>.001 && chefRoom.some(o=>o!==r && !o.hidden && !o.away && o.floor===3 &&
            approaches(r,r.x+dx*Math.min(1,spd*dt/dist),r.y+dy*Math.min(1,spd*dt/dist),o,r.stuck>4 ? .39 : .46))) { r.stuck=(r.stuck||0)+dt; return; }     // 面對面卡住太久，側身過去
        r.stuck=r.stuck>4 ? r.stuck-dt*.5 : 0;
        if (dist > spd * dt) { r.x += dx / dist * spd * dt; r.y += dy / dist * spd * dt; return; }
        r.x = tgt[0]; r.y = tgt[1]; r.off = false;
        if (++r.wp >= r.path.length) { r.phase = r.nextPhase; r.timer = -1; }
    }
    // 門前叫車 → 門全開才進去 → 到站門全開才出來。out 是出電梯後要走的路
    function rideLift(r, dt, from, to, out, nextPhase) {
        if (r.phase === 'callLift') {
            r.yaw = turnToward(r.yaw, PI, dt * 5);
            if (staffLift.level === from && staffLift.open >= 1) { startPath(r, [[14.50, 3.68], CARGO], 'riding'); r.boarding = true; }
        } else if (r.phase === 'riding') {
            r.inLift = true; r.boarding = false;
            if (staffLift.level === to && staffLift.open >= 1) {
                r.floor = to; r.inLift = false; r.boarding = true;
                startPath(r, [CARGO, ...out], nextPhase);
            }
        }
    }
    function updateStaffLift(dt) {
        const calls = new Set(), r = corridor;
        if (r) {
            if (r.phase === 'callLift') calls.add(r.floor);
            else if (r.phase === 'riding') calls.add(r.goal);
            if (r.boarding && r.path && r.path[0] === CARGO && r.y > 3.6) r.boarding = false;
        }
        runLift(staffLift, dt, calls, !!(r && r.boarding));
    }

    /* ---- 送貨員：貨梯後門進 → 三樓 → 推車停在倉庫外，交給辦公室同事 → 搭貨梯下去（擁有者 2026-12-31） ----
       life.js 的司機走到後門就叫 enter；inside 變成 false 代表他又回到門口。一趟送一種貨。 */
    const depotPools = Object.fromEntries(Object.entries(window.Stores105 ? window.Stores105(k) : {}).map(([n, draw]) => [n, makePool('送貨-' + n, n === 'truck' ? 1 : 4, draw)]));
    const courier = Object.assign({}, newLook(), { age: 'adult', old: false, female: false, hair: 3, glasses: false, size: 1.03, wide: 1.04, head: 1, shirt: 'dark', pants: 'black', shoes: 'black', skirt: 0, cane: false, id: 9, away: true, hidden: false, floor: 1, x: CARGO[0], y: CARGO[1], dh: 0, yaw: 0, fade: 1, walk: 0, beat: 0, sit: 0, work: 0, carry: '', act: '', speed: 1, seatIdx: -1, phase: '', kind: '', load: 0, t: 0, inLift: false, boarding: false, path: null, goal: 3 });
    const dock = kitchen.dock;
    let isOpenNow = false;
    const depot = live.depot = {
        get wants() { return isOpenNow && kitchen.wants(); }, get trips() { return Math.max(1, kitchen.short().length); }, get inside() { return !!courier.phase; }, get next() { return dock.kind || kitchen.short()[0] || 'box'; },
        order() { dock.ordered = true; }, arrive() { if (isOpenNow) dock.on = true; },
        enter(w, last) {
            if (!isOpenNow) return;
            Object.assign(courier, { phase: 'wait', kind: kitchen.short()[0] || 'box', load: 4, last, t: 0, skip: 0, floor: 1, x: CARGO[0], y: CARGO[1], yaw: 0, inLift: true, away: true, boarding: false, goal: 3, path: null });
            dock.on = true; dock.given = false; dock.kind = courier.kind;
        },
        done() { dock.on = dock.ordered = false; }
    };
    live.courier = courier;
    function courierEnd(fill) {
        if (fill) kitchen.fillStore();
        if (corridor === courier) corridor = null; kitchen.free(courier);
        Object.assign(courier, { phase: '', away: true, inLift: false, boarding: false, path: null, load: 0 }); if (courier.last || !isOpenNow) depot.done();
    }
    function courierWalk(dt, next) {                          // 前面有人就停一下
        const q = courier.path[0], d = Math.hypot(q[0] - courier.x, q[1] - courier.y) || 1, f = Math.min(1, courier.speed*dt/d);
        if (shown3 && chefRoom.some(o => o !== courier && o.floor === 3 && !o.hidden && !o.away && !o.inLift && approaches(courier, courier.x + (q[0] - courier.x)*f, courier.y + (q[1] - courier.y)*f, o, .5))) { idle(courier, dt, undefined, 0); return; }
        if (walkTo(courier, q, dt)) { courier.path.shift(); if (!courier.path.length) { courier.path = null; courier.phase = next; courier.t = 0; } }
    }
    function updateCourier(dt, isOpen, seen) {
        isOpenNow = isOpen; const c = courier;
        if (!isOpen) { if (c.phase || dock.on || dock.ordered) { courierEnd(false); depot.done(); dock.kind = ''; dock.given = false; } return; }
        if (!c.phase) return;
        if (!seen) { if ((c.skip += dt) > 20) courierEnd(true); return; }      // 沒在看店：算時間就好
        c.t += dt;
        if (c.phase === 'wait') {                             // 等電梯、走道都空了才上來
            if (!corridor && (robot.phase === 'charging3F' || robot.floor === 1) && kitchen.grab(['back'], c)) { corridor = c; c.phase = 'callLift'; c.t = 0; }
        } else if (c.phase === 'callLift') {
            if (staffLift.level !== c.floor || staffLift.open < 1) { if (c.floor === 3) idle(c, dt, PI, 0); return; }
            if (c.floor === 1) { c.phase = 'riding'; c.away = false; } else { c.phase = 'board'; c.boarding = true; c.path = [[14.50, 3.30], CARGO]; }
        } else if (c.phase === 'board') { courierWalk(dt, 'riding'); if (c.phase === 'riding') { c.inLift = true; c.boarding = false; } }
        else if (c.phase === 'riding') {
            idle(c, dt, 0, 0);
            if (staffLift.level === c.goal && staffLift.open >= 1 && c.t > 1) {
                c.floor = c.goal; if (c.floor === 1) { courierEnd(false); return; }
                c.inLift = false; c.boarding = true; c.phase = 'in'; c.path = [[14.50, 3.30], [14.35, 3.98], [13.25, 3.98]];
            }
        } else if (c.phase === 'in') { courierWalk(dt, 'give'); if (c.y > 3.6) c.boarding = false; }
        else if (c.phase === 'give') {                        // 面對面點貨，同事接過去才走
            const met = shown3 && office.chef.step?.at === 'meet' && office.chef.arrived && !office.chef.path.length;
            idle(c, dt, -Q, met ? 1 : 0); if (!met) { c.near = 0; if (shown3 && c.t < 90 || c.t < 4) return; }
            if (met && (c.near = (c.near || 0) + dt) < 2.5) return;
            c.load = 0; c.phase = 'out'; c.goal = 1; c.path = [[14.35, 3.98], [14.50, 3.90]];
            if (met) dock.given = true; else kitchen.fillStore();
        } else if (c.phase === 'out') courierWalk(dt, 'callLift');
    }

    function updateRobot(dt, isOpen) {
        if (!isOpen && shift.mode !== 'leave') {
            Object.assign(robot, { floor: 3, x: 15.255, y: 4.775, yaw: -Q, fade: 1, zones: [],
                inLift: false, phase: 'charging3F', timer: 3, boarding: false, cargo: {}, got: 0, tour: [], at: 'load' });
            if (corridor === robot) corridor = null; kitchen.free(robot);
            return;
        }
        const ph = robot.phase;
        if (ph === 'move') drive(robot, dt, 1.05);
        else if (ph === 'charging3F') {
            if (corridor === robot) corridor = null; if (robot.timer < 0) { robot.timer = 5; kitchen.free(robot); }
            robot.yaw = turnToward(robot.yaw, -Q, dt * 4);
            robot.timer = Math.max(0, robot.timer - dt);
            if (!robot.timer && isOpen && !shift.closing && wantZones() && kitchen.grab(['back'], robot)) startPath(robot, ROBOT_PATHS.chargeToLoad3F, 'loading3F');   // 樓下快賣完、後場走道沒人才出發
        } else if (ph === 'loading3F') {
            // 看樓下缺什麼、三樓架上有多少，排好這趟要去哪幾個架子拿
            if (robot.timer < 0) robot.timer = 1.2;
            robot.yaw = turnToward(robot.yaw, PI, dt * 4);
            robot.timer = Math.max(0, robot.timer - dt);
            if (robot.timer) return;
            if (!isOpen) { startPath(robot, [...ROBOT_PATHS.chargeToLoad3F].reverse(), 'charging3F'); return; }
            const plan = {}, zones = [];
            for (const zone of wantZones() || []) {
                const key = KITCHEN_GOODS[zone] || 'bread', n = Math.min(40, goods[zone].out, kitchen.stock[key] - (plan[key] || 0));
                if (n > 0) { plan[key] = (plan[key] || 0) + n; robot.cargo[zone] = n; zones.push(zone); }
            }
            if (!zones.length) { robot.cargo = {}; startPath(robot, [...ROBOT_PATHS.chargeToLoad3F].reverse(), 'charging3F'); return; }
            if (!kitchen.grab(['hall'], robot)) { robot.cargo = {}; robot.timer = .5; return; }
            kitchen.free(robot, ['hall']);       // 師傅正在走廊上架，等他走
            robot.trip = (robot.trip || 0) + 1; robot.zones = zones; robot.got = 0; robot.at = 'load'; robot.tour = ['cakes', 'bread', 'gifts', 'beans'].filter(k2 => plan[k2]).map(key => ({ key, n: plan[key] }));
            tourOn(isOpen);
        } else if (ph === 'tour3F') {                       // 停在架子前，一個一個拿
            const t = robot.tour[0]; robot.yaw = turnToward(robot.yaw, PI, dt * 5);
            if (robot.timer < 0) { robot.timer = 0; robot.pick = 0; }
            if (t && isOpen && t.n > 0 && robot.at === stopOf(t)) {
                for (robot.pick += dt / Math.min(.16, 3.2 / t.n); robot.pick >= 1 && t.n > 0; robot.pick--) { const n = kitchen.take(t.key, 1); robot.got += n; live.loaded += n; t.n--; }
                return;
            }
            if (t && robot.at === stopOf(t)) robot.tour.shift();
            tourOn(isOpen);
        } else if (ph === 'loaded3F') {                     // 回到裝貨位，等電梯沒人用就下樓
            kitchen.free(robot, ['back']); robot.yaw = turnToward(robot.yaw, PI, dt * 4);
            if (!isOpen) { robot.zones = []; robot.cargo = {}; robot.got = 0; startPath(robot, [...ROBOT_PATHS.chargeToLoad3F].reverse(), 'charging3F'); return; }
            // 電梯前只有一條通道，等出庫的同事走過轉角才離開裝貨位。
            if (shown3 && chefRoom.some(o => o.chef && !o.hidden && !o.away && o.chef.path.some(q => q.n === 'SD' || q.n === 'HX'))) return;
            if (!corridor) { corridor = robot; robot.goal = 1; startPath(robot, ROBOT_PATHS.loadToLift3F, 'callLift'); }
        } else if (ph === 'callLift' || ph === 'riding') {
            if (robot.goal === 1) { rideLift(robot, dt, 3, 1, ROBOT_PATHS.liftToMeet1F, 'meet1F'); if (robot.floor === 1) kitchen.free(robot); }
            else if (kitchen.grab(['back'], robot)) rideLift(robot, dt, 1, 3, ROBOT_PATHS.liftToCharge3F, 'charging3F');
        } else if (ph === 'meet1F') {                       // 前台玻璃門後：先補蛋糕，其他的走到門市
            if (corridor === robot) corridor = null;
            robot.yaw = turnToward(robot.yaw, 0, dt * 4); robot.job = null;
            if (!robot.zones.length) { if (!corridor) { corridor = robot; robot.goal = 3; startPath(robot, ROBOT_PATHS.meetToLift1F, 'callLift'); } }
            else if (robot.zones[0] !== 'cake') startPath(robot, ROBOT_PATHS.meetToFront1F, 'front1F');
            else if (cashier.x < 9.4 && !(cashier.cashierGuest?.cakeAt > 9.4 && cashier.cashierMode !== 'pay')) shelfGo('cake', DOOR_BACK);   // 結帳的同事正在右邊拿蛋糕就等一下
        } else if (ph === 'front1F') {
            robot.yaw = turnToward(robot.yaw, Q, dt * 4); robot.job = null;
            if (robot.zones.length) {
                pending = robot.zones[0];
                if (!zoneBusy(pending)) shelfGo(pending, DOOR_FRONT);
            } else { pending = ''; if (!corridor) { corridor = robot; robot.goal = 3; startPath(robot, ROBOT_PATHS.frontToLift1F, 'callLift'); } }
        } else if (ph === 'shelf1F') shelfWork(dt, isOpen);
    }

    // 走到架子前，從近的那頭開始，沿著架子一段一段用手臂放
    function shelfGo(zone, from) {
        const z = goods[zone], lane = SHELF[zone], far = lane.path[lane.path.length - 1][lane.axis === 'x' ? 0 : 1], load = Math.min(robot.cargo[zone] || 0, z.out);
        const start = Math.max(lane.span[0], Math.min(lane.span[1], far)), pt = v => lane.axis === 'x' ? [v, lane.at] : [lane.at, v];
        const list = z.gone.length ? z.gone.slice(0, load) : Array.from({ length: load }, (_, i) => ({ x: lane.span[0] + (lane.span[1] - lane.span[0]) * i / Math.max(1, load - 1), y: 0, h: 1, bare: true })).map(it => lane.axis === 'x' ? it : { ...it, y: it.x, x: 0 });
        list.sort((a, b2) => Math.abs(a[lane.axis] - start) - Math.abs(b2[lane.axis] - start));
        robot.job = { zone, lane, list, all: list.length, each: Math.max(1, Math.ceil(list.length / 14)), t: 0, back: [pt(start), ...[...lane.path].reverse(), from], next: zone === 'cake' ? 'meet1F' : 'front1F', it: null };
        delete robot.cargo[zone];
        startPath(robot, [from, ...lane.path, pt(start)], 'shelf1F');
    }
    function putItem(z, it) {
        if (z.out <= 0) return; z.out--; live.delivered++;
        const i = it.bare ? -1 : z.gone.indexOf(it); if (i >= 0) { z.gone.splice(i, 1); showItem(it, true); }
    }
    function shelfWork(dt, isOpen) {
        const j = robot.job, z = goods[j.zone], ax = j.lane.axis;
        robot.yaw = turnToward(robot.yaw, j.lane.yaw, dt * 5);
        if (!isOpen || !j.list.length && j.t <= 0) {
            robot.zones.shift(); j.it = null; startPath(robot, [[robot.x, robot.y], ...j.back], j.next); return;
        }
        if (j.t <= 0) {                                      // 還沒到下一件的位置就先挪過去
            const goal = Math.max(j.lane.span[0], Math.min(j.lane.span[1], j.list[0][ax])), d = goal - robot[ax];
            if (Math.abs(d) > .3) {
                const step = Math.sign(d) * Math.min(Math.abs(d), .75 * dt), x = robot.x + (ax === 'x' ? step : 0), y = robot.y + (ax === 'y' ? step : 0);
                if (j.zone === 'cake' && cashier.x > x - 1 || robotStop(robot, x, y)) return;       // 結帳的同事在旁邊拿蛋糕、或有客人就停
                robot.x = x; robot.y = y; return;
            }
            j.t = 1; j.it = j.list[0]; j.put = false;
        }
        j.t -= dt / .85;                                     // 一輪 0.85 秒：從盤上拿 → 伸到架上 → 收回來
        if (j.t < .5 && !j.put) { j.put = true; for (const it of j.list.splice(0, j.each)) putItem(z, it); }
        if (j.t <= 0) j.t = 0;
    }
    // 前面有客人、小孩就停
    function robotStop(r, x, y, near = .58) {
        return (shown1 || shown2) && guests.some(g => g.active && g.floor === 1 && !g.inLift && (approaches(r, x, y, g, near) || g.kid && approaches(r, x, y, g.kid, near - .08)));
    }

    // 三樓取貨：冷藏櫃 → 麵包禮盒架 → 咖啡豆架，三個都在走廊上
    const KITCHEN_GOODS = { beans: 'beans', cake: 'cakes', gifts: 'gifts' }, STOPS = { load: [13.295, 5.975], cakes: [12.00, 6.60], bread: [8.65, 6.60], beans: [7.30, 6.60] };
    const stopOf = t => t.key === 'gifts' ? 'bread' : t.key;
    function tourOn(isOpen) {
        if (!isOpen) robot.tour = [];
        const t = robot.tour[0], to = t ? stopOf(t) : 'load';
        if (to === robot.at) { robot.phase = t ? 'tour3F' : 'loaded3F'; robot.timer = -1; return; }
        const path = [STOPS[robot.at]];
        if (robot.at === 'load') path.push([13.30, 6.60]);
        if (to === 'load') path.push([13.30, 6.60]);
        path.push(STOPS[to]); robot.at = to; startPath(robot, path, t ? 'tour3F' : 'loaded3F');
    }

    const inRect = (q, x0, y0, x1, y1) => q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1;
    // 那一區有客人站著或正走過去，就等他們走完
    function zoneBusy(key) {
        if (!shown1 && !shown2) return false;
        const rect = (x0, y0, x1, y1) => guests.some(g => g.active && g.floor === 1 && !g.inLift && (inRect([g.x, g.y], x0, y0, x1, y1) ||
            (g.state === 'walk' && inRect(g.path[g.path.length - 1], x0, y0, x1, y1))));
        const heading = keys => guests.some(g => g.active && g.floor === 1 && !g.inLift && /browsing/.test(g.state + (g.state === 'walk' ? g.nextState : '')) && keys.includes(stopAt(g)?.key));
        if (rect(11.2, 9.2, 14.1, 10.75)) return true;
        if (key === 'right' || key === 'rear') return rect(13.4, 9.4, 15, 13.1) || heading(['right', 'rear']);
        if (key === 'front') return rect(9.5, 12.1, 14.6, 13.4) || heading(['front', 'island']);
        if (key === 'gifts' || key === 'beans') return heading(['gifts', 'beans']) || rect(.9, 10.75, 6.2, 13.2);
        return false;
    }
    function finishDrink(o) {
        if(o.status==='expired') return;
        o.status='ready'; drinkStats.ready++; drinkStats.waitSum+=o.wait; live.drinksMade++;
    }
    function updateHelper(dt) {
        const p = barista;
        p.speed = drinkOrders.length ? 1.35 : .95;
        for (const o of drinkOrders) if (o.status==='queued' || o.status==='making') {
            o.wait += dt;
            if (o.wait > 45) { o.status='expired'; drinkStats.expired++; }
        }
        for (let i=drinkOrders.length-1;i>=0;i--) if (drinkOrders[i].status==='expired') drinkOrders.splice(i,1);
        if (activeDrink || drinkOrders.length) {
            if (!activeDrink) { activeDrink=drinkOrders.shift(); drinkStage=0; drinkTimer=0; activeDrink.status='making'; }
            const o=activeDrink;
            // Pair only matching tickets before extraction starts. Steam during extraction.
            if (!secondDrink && drinkStage<=1 && !drinkTimer && drinkOrders[0] && recipeOf(drinkOrders[0])===recipeOf(o)) {
                secondDrink=drinkOrders.shift(); secondDrink.status='making';
            }
            const steps=recipeOf(o), q=steps[drinkStage];
            if (!p.drinkPath || p.drinkTarget!==q.spot) {
                p.drinkTarget=q.spot; p.drinkWp=0;
                p.drinkPath=p.x>11.75?[...(p.y>7.6?[[12.40,7.25]]:p.x>=12.9?[[13,6.75]]:[]),[11.95,6.80],q.spot]:p.x>7.5&&p.y>7?[[p.x,6.86],q.spot]:[q.spot];
            }
            const drinkSpot=p.drinkPath[p.drinkWp]; if(!walkTo(p,drinkSpot,dt)) return; p.x=drinkSpot[0]; p.y=drinkSpot[1];
            if(p.drinkWp<p.drinkPath.length-1){p.drinkWp++;return;}
            p.yaw=q.yaw ?? PI; p.walk=0; p.work=1; p.carry=q.carry; p.act=q.name==='extract-and-get-milk' && o.latte?'steam':q.name; kitchen.m.coffee=q.name==='extract-and-get-milk'?Math.min(1,drinkTimer/(q.t/PACE)):0; kitchen.m.steam=o.latte?kitchen.m.coffee:0;
            drinkTimer+=dt; if (drinkTimer>=q.t/PACE) {
                drinkTimer=0;
                if (drinkStage===steps.length-1) {
                    finishDrink(o);
                    if(secondDrink){finishDrink(secondDrink);secondDrink=null;}
                    if(o.latte) rinseCount++;
                    activeDrink=null; p.drinkPath=null; kitchen.m.coffee=kitchen.m.steam=0; p.carry=''; p.work=0; p.act='phone';
                }
                drinkStage++;
            }
            return;
        }
        if (rinseCount && !drinkOrders.length) {
            const rinse=[7.35,6.86]; if(!walkTo(p,rinse,dt)) return; p.x=rinse[0]; p.y=rinse[1]; p.yaw=PI; p.walk=0; p.work=1; p.carry='pitcher'; p.act='rinse';
            rinseTimer+=dt; if(rinseTimer>=2/PACE){rinseCount=0;rinseTimer=0;p.work=0;p.carry='';p.act='phone';}
            return;
        }
        updateWorker(p, dt);
    }
    let pending = '';                                       // 正在補或下一個要補的區，客人先不要走進去

    const binAway = () => bin.phase !== 'docked2F' && bin.floor === 2 && !bin.inLift;
    // 回收檯右側這一小段：客人、清潔機器人都不在才走
    const binLaneFree = () => !shown2 || ((cleaner.phase === 'charging' || cleaner.y > 8.2) &&
        !guests.some(g => g.active && g.floor === 2 && !g.inLift && g.state !== 'seated2F' && g.x > 11.9 && g.y < 7.9));
    function updateBin(dt, isOpen) {
        if (!isOpen && shift.mode !== 'leave') {
            Object.assign(bin, { floor: 2, x: BIN_DOCK[0], y: BIN_DOCK[1], yaw: 0, fill: 0, phase: 'docked2F', inLift: false, boarding: false });
            if (corridor === bin) corridor = null;
            return;
        }
        const ph = bin.phase;
        if (ph === 'move') drive(bin, dt, 0.9);
        else if (ph === 'docked2F') {
            if (corridor === bin) corridor = null;
            bin.yaw = turnToward(bin.yaw, 0, dt * 4);
            if (isOpen && bin.fill >= BIN_FULL && !corridor && binLaneFree()) {
                corridor = bin; bin.goal = 1; startPath(bin, BIN_PATHS.dockToLift2F, 'callLift');
            }
        } else if (ph === 'callLift' || ph === 'riding') {
            if (bin.goal === 1) rideLift(bin, dt, 2, 1, BIN_PATHS.liftToWaste1F, 'emptying1F');
            else rideLift(bin, dt, 1, 2, BIN_PATHS.liftToGate2F, 'gate2F');
        } else if (ph === 'emptying1F') {
            if (bin.timer < 0) bin.timer = 5;
            bin.yaw = turnToward(bin.yaw, -Q, dt * 4);
            if (bin.timer < 2.5) bin.fill = 0;
            if ((bin.timer -= dt) <= 0) { bin.goal = 2; startPath(bin, BIN_PATHS.wasteToLift1F, 'callLift'); }
        } else if (ph === 'gate2F' && binLaneFree()) startPath(bin, BIN_PATHS.gateToDock2F, 'docked2F');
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
        if (binAway() && bin.y > 4.9 && Math.hypot(bin.x - cleaner.x, bin.y - cleaner.y) < 1.2) return true;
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
            if ((cleaner.timer -= dt) <= 0 && !binAway()) {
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

    // 機器人手臂：肩膀固定在機身後緣，兩節伸到盤上或架上；沒在放貨時收在機身上方
    const _a = new T.Vector3(), _b2 = new T.Vector3(), _c = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
    function emitBone(pool, p, q) {
        _v.copy(p).add(q).multiplyScalar(.5); _c.copy(q).sub(p); const len = _c.length() || .001; _q.setFromUnitVectors(_up, _c.divideScalar(len)); _s.set(1, len, 1);
        _m.compose(_v, _q, _s); pool.add(_m);
    }
    function emitArm(rx, ry, rz) {
        const j = robot.phase === 'shelf1F' ? robot.job : null, sn = Math.sin(robot.yaw), cs = Math.cos(robot.yaw), at = (x, z, y, o) => o.set(rx + x * cs + z * sn, ry + y, rz - x * sn + z * cs);
        const shoulder = at(0, -.19, 1.2, _a), rest = [0, .06, 1.16];
        const hand = at(...rest, _b2);
        let u = 0;
        if (j && j.it && j.t > 0) {                          // 0～0.5 拿著伸過去，0.5～1 空手收回
            const t = 1 - j.t, k2 = t < .5 ? t * 2 : 2 - t * 2; u = k2 * k2 * (3 - 2 * k2);
            const it = j.it, gx = (it.bare ? robot.x + sn * .6 : it.x) - 8, gz = (it.bare ? robot.y + cs * .6 : it.y) - 8, gy = ry + it.h + .22;
            hand.set(hand.x + (gx - hand.x) * u, hand.y + (gy - hand.y) * u + Math.sin(u * PI) * .1, hand.z + (gz - hand.z) * u);
            if (t < .5 && warePools[it.name]) emitWorld(warePools[it.name], hand.x, hand.y - .2, hand.z, j.lane.yaw + PI, 1);
        }
        const dist = hand.distanceTo(shoulder), L = Math.max(.42, dist * .53), lift = Math.sqrt(Math.max(0, L * L - dist * dist / 4));
        const elbow = new T.Vector3().copy(shoulder).add(hand).multiplyScalar(.5); elbow.y += lift;
        emitBone(armPools[0], shoulder, elbow); emitBone(armPools[1], elbow, hand);
        emitWorld(elbowPool, elbow.x, elbow.y, elbow.z, 0, 1); emitWorld(elbowPool, hand.x, hand.y, hand.z, 0, .8);
        emitWorld(clawPool, hand.x, hand.y - .02, hand.z, robot.yaw, 1);
    }

    // 店員共用：走到定點、停下工作、輪流換點
    function walkTo(p, tgt, dt) {
        const dx = tgt[0] - p.x, dy = tgt[1] - p.y, dist = Math.hypot(dx, dy);
        if (dist <= 0.001) return true;
        if (live.waitSlide?.(p,tgt[0],tgt[1])) { idle(p,dt,undefined,0); return false; }
        if (live.waitDoor?.(p,tgt,dt)) { idle(p,dt,dy>0?0:PI,1); return false; }
        p.work = 0; p.sit = 0;
        p.walk = Math.min(1, p.walk + dt * 6);
        p.beat += dt * 7.3;
        p.yaw = turnToward(p.yaw, Math.atan2(dx, dy), dt * 7);
        const step = Math.min(dist, p.speed * dt);
        if(shift.mode==='work' && p===cashier && approaches(p,p.x+dx/dist*step,p.y+dy/dist*step,helper,.46)) return false;
        if(shift.mode==='work' && p===helper && p.floor===1 && approaches(p,p.x+dx/dist*step,p.y+dy/dist*step,cashier,.46)) {
            p.y=Math.max(6.65,p.y-step); return false;
        }
        p.x += dx / dist * step; p.y += dy / dist * step;
        return dist <= step + 0.001;
    }
    function idle(p, dt, yaw, work) {
        p.walk = Math.max(0, p.walk - dt * 6);
        if (yaw !== undefined) p.yaw = turnToward(p.yaw, yaw, dt * 6);
        p.work = work;
    }
    function updateCashier(dt) {
        const p=cashier;
        if(shift.mode!=='work'){p.cashierGuest=null;p.cashierMode='shift';p.cashierWipe=0;return;}
        if(p.cashierGuest && p.cashierGuest.cakeAt!==undefined && !p.cashierGuest.cashierServed){
            const g=p.cashierGuest,target=[g.cakeAt,7.42];p.speed=2.0;
            if(p.cashierMode==='pay'){
                p.yaw=0;p.work=1;p.act='cash';p.cashierTimer-=dt;
                if(p.cashierTimer>0)return;p.cashierMode='toCake';
            }
            if(p.cashierMode==='toCake'){
                if(robot.job?.zone==='cake' && robot.floor===1 && p.x<6.9 && g.cakeAt>robot.x-1.3)return;      // 機器人正在櫃檯裡補蛋糕，等它挪開
                if(Math.hypot(helper.x-target[0],helper.y-7.42)<.6)return;
                if(!walkTo(p,target,dt))return;p.x=target[0];p.y=target[1];p.yaw=0;p.walk=0;p.cashierMode='grab';p.cashierTimer=3;
            }
            if(p.cashierMode==='grab'){
                if(Math.hypot(helper.x-p.x,helper.y-p.y)<.6){p.cashierMode='retreat';return;}
                if(p.y>7.43&&!walkTo(p,target,dt))return;p.x=target[0];p.y=target[1];p.yaw=0;p.walk=0;p.work=1;p.carry='tray';p.act='cake';
                p.cashierTimer-=dt;if(p.cashierTimer>0)return;p.cashierMode='return';
            }
            if(p.cashierMode==='return'||p.cashierMode==='retreat'){
                const retreat=p.cashierMode==='retreat';
                if(!walkTo(p,[6.40,7.52],dt))return;p.x=6.40;p.y=7.52;p.yaw=0;p.walk=0;p.work=0;p.speed=.9;
                if(retreat){p.cashierMode='toCake';}else{p.carry='';p.act='phone';g.cakeServed=true;g.cashierServed=true;p.cashierGuest=null;p.cashierMode='idle';}
            }
            return;
        }
        const g=guests.find(o=>o.active&&o.floor===1&&o.state==='atCheckout'&&o.ordered&&!o.cashierServed);
        if(g && p.cashierGuest!==g){p.cashierGuest=g;p.cashierMode='pay';p.cashierTimer=4;}
        if(p.cashierGuest && p.cashierMode==='pay'){
            p.yaw=0;p.work=1;p.act='cash';p.cashierTimer-=dt;
            if(p.cashierTimer<=0){if(p.cashierGuest.cakeAt===undefined){p.cashierGuest.cashierServed=true;p.cashierGuest=null;p.cashierMode='idle';p.work=0;p.act='phone';}else p.cashierMode='toCake';}
            return;
        }
        p.speed=.9;p.cashierMode='idle';p.cashierTimer=(p.cashierTimer||0)+dt;
        if(p.cashierTimer>=9){p.cashierTimer-=9;p.cashierWipe=3;}
        if(!walkTo(p,[p.cashierWipe>0?6.75:6.40,7.52],dt)){p.work=0;return;}
        p.yaw=0;p.walk=0;
        if(p.cashierWipe>0){p.cashierWipe-=dt;p.work=1;p.carry='cloth';p.act='wipe';}else{p.work=0;p.carry='';p.act='phone';}
    }

    function updateWorker(p, dt) {
        const tgt = p.route[p.idx];
        if (!walkTo(p, tgt, dt)) return;
        if (tgt[3]) {
            idle(p, dt, tgt[2], tgt[5] ? 0 : 1);
            if (tgt[4] && p.walk === 0) p.sit = 1;
            if ((p.timer -= dt) > 0) return;
        }
        p.idx = (p.idx + 1) % p.route.length;
        p.timer = p.route[p.idx][3] || 0;
    }

    /* ==================== 四之二、上班與下班（擁有者 2026-12-25、12-29） ====================
       打烊：客人走完 → 窗簾放下、三台機器人回充電位 → 三樓三位、一樓三位分兩趟搭員工電梯到地下室 → 兩人一車開回家 → 關燈。
       開店：三台車先後進車庫 → 搭電梯上樓 → 開燈、升窗簾 → 進客人。mode：work 營業、leave 下班中、gone 沒人、come 上班中 */
    const shift = { mode: 'work', t: 0, lit: true, trip: null, turn: 0, garage: null, packed: 0 };
    const ROW1 = [[7.90, 6.86], [9.90, 6.86], [11.95, 6.75]], DOOR1 = [[12.80, 6.20], [12.80, 4.40]];
    // car 哪一台車、side 坐哪邊；goOut 從崗位走到電梯前；back 進門後回崗位的路線和接著做的站
    const team = [
        { p: baker, car: 1, side: -1, back: [], idx: 0 }, { p: roaster, car: 2, side: -1, back: [], idx: 0 },
        { p: office, car: 0, side: -1, back: [], idx: 0 },
        { p: barista, car: 0, side: 1, back: [[11.95, 6.75], [9.90, 6.86]], idx: 2 }, { p: cashier, car: 1, side: 1, back: [[11.95, 6.75], [9.90, 6.86], [7.90, 6.86]], idx: 0 }
    ];
    team.forEach((m, i) => { m.group = i < 3 ? 0 : 1; m.slot = i % 3; m.floor = m.p.floor; m.home = m.p.route; });
    const BAY = [4.17, 1.67, 8], UP_SLOT3 = [[14.50, 3.90], [13.65, 4.00], [15.00, 4.20]], UP_SLOT = [[14.50, 3.95], [14.05, 4.55], [14.95, 4.55]], B1_SLOT = [[14.50, 4.30], [13.95, 3.95], [15.05, 3.95]], CAR_SLOT = [[14.15, 1.60], [14.85, 1.60], [14.50, 2.15]];
    // 走到車頭前先往車子中間靠一點，讓開車格旁的圓柱
    const carDoor = m => { const x = BAY[m.car] + m.side * 1.2, u = BAY[m.car] + m.side * .8; return [[14.50, 6.60], [u, 13.40], [u, 14.75], [x, 15.20], [x, 17.50]]; };
    function goOut(m) {
        const p = m.p, path = [], at = (x, y) => path.push([x, y]);
        if (m.floor === 1) { for (const q of ROW1) if (q[0] > p.x + .2) path.push(q); }
        // 從後走道或倉庫那邊過來的：走靠牆那側，繞過已經在電梯前等的同事
        const lead = m.floor === 1 ? DOOR1 : kitchen.exit(p), turn = m.floor === 3 ? lead.findIndex(q => q[0] === 12.22 && q[1] === 4) : -1, near = m.floor === 3 && p.x > 11.2 && p.x < 13.4 && p.y < 4.8 && turn < 0;
        path.push(...(turn < 0 && !near ? lead : [...lead.slice(0, turn + 1), ...(m.slot === 1 ? [] : [[12.90, 4.62], [14.15, 4.62]])]));
        path.push((m.floor === 3 ? UP_SLOT3 : UP_SLOT)[m.slot]); return path;
    }
    const togo = m => { let at = [m.p.x, m.p.y], n = 0; for (const q of m.path) { n += Math.hypot(q[0] - at[0], q[1] - at[1]); at = q; } return n; };
    // 照路線走，走完回傳 true
    function follow(m, dt) {
        const p = m.p; if (!m.path) return true;
        if (m.wait > 0) { m.wait -= dt; idle(p, dt, undefined, 0); return false; }
        if (m.path.length) {          // 同事走在前面就跟著，不擠在一起；兩邊匯合時離目的地近的先走
            const q = m.path[0], d = Math.hypot(q[0] - p.x, q[1] - p.y) || 1, x = p.x + (q[0] - p.x) / d * .1, y = p.y + (q[1] - p.y) / d * .1, mine = togo(m);
            if (team.some(o => { if (o === m || o.p.floor !== p.floor || o.p.away || o.p.hidden || o.p.inLift) return false; const near = Math.hypot(o.p.x - x, o.p.y - y);
                const theirs = o.path && o.path.length ? togo(o) : Infinity;
                return near < .5 && near < Math.hypot(o.p.x - p.x, o.p.y - p.y) && (theirs < mine - .1 || Math.abs(theirs - mine) <= .1 && o.p.id < p.id || !o.path && (m.held || 0) < 4); })) { m.held = (m.held || 0) + dt; idle(p, dt, undefined, 0); return false; }
        }
        m.held = Math.max(0, (m.held || 0) - dt * 2);
        while (m.path.length) { if (!walkTo(p, m.path[0], dt)) return false; m.path.shift(); if (m.path.length) return false; }
        m.path = null; return true;
    }
    const place = (p, floor, q, yaw) => Object.assign(p, { floor, x: q[0], y: q[1], yaw, walk: 0, sit: 0, work: 0 });
    function settleTeam(away) {                             // 直接跳到「大家都在崗位」或「都回家了」
        if (corridor === shift.trip) corridor = null; shift.trip = null;
        pending = '';
        for (const m of team) {
            const p = m.p; m.path = null; m.stage = ''; p.away = away; p.inLift = false; p.fade = 1; p.route = m.home; p.idx = 0; p.timer = m.home[0][3]; p.sit = 0; p.carry = '';
            place(p, m.floor, m.home[0], m.home[0][2] || 0); if (p.chef) kitchen.sit(p, kitchen.home(p.chef.kind).n);
        }
        shift.closing = false; shift.garage?.set(away ? 'away' : 'home'); shift.lit = !away; shift.mode = away ? 'gone' : 'work'; shift.t = 0; pack(away ? 1 : 0);
    }
    // 一趟電梯：三個人在門口等 → 門全開進去 → 到站門全開出來
    function runTrip(dt) {
        const c = shift.trip;
        if (c.phase === 'callLift') {
            if (staffLift.level === c.floor && staffLift.open >= 1) { c.phase = 'enter'; c.boarding = true; c.men.forEach((m, i) => { m.path = [[14.50, 3.30], CAR_SLOT[2 - i]]; m.wait = i * .7; }); }
        } else if (c.phase === 'enter') {
            if (c.men.map(m => follow(m, dt)).every(Boolean)) { c.phase = 'riding'; c.boarding = false; c.men.forEach(m => { m.p.inLift = true; m.p.yaw = 0; }); }
        } else if (c.phase === 'riding' && staffLift.level === c.goal && staffLift.open >= 1) {
            c.men.forEach((m, i) => {
                const p = m.p; p.inLift = false; p.floor = c.goal || 'B1'; m.wait = (2 - i) * .7;
                m.path = [[14.50, 3.30], ...(c.goal ? [...(m.floor === 1 ? [...DOOR1].reverse() : kitchen.enter()), ...m.back] : carDoor(m))]; m.stage = 'out';
            });
            c.phase = 'leave'; c.boarding = true; c.t = 0;
        } else if (c.phase === 'leave' && (c.t += dt) > 2 && c.men.every(m => m.p.y > 3.6 || m.p.floor !== (c.goal || 'B1'))) { c.boarding = false; corridor = null; shift.trip = null; shift.turn++; }
    }
    function callTrip(group, floor, goal) { const men = team.filter(m => m.group === group); corridor = shift.trip = { men, floor, goal, phase: 'callLift', boarding: false }; }
    /* 十點打烊：燈還亮著、不再進客，店裡的客人各自走，全走完同事才收拾下班（擁有者 2026-12-31）。
       樓上最晚十點十五分起身；過了 CLOSE_END 才打開頁面的，店裡已經沒人 */
    const CLOSE_END = 22.4, stayLeft = h => Math.max(5, (22.25 - h) * 3600);
    function startClosing(h) {
        shift.closing = true; shift.quiet = 0;
        for (const g of guests) if (g.active) {
            if (g.floor === 1 && g.state === 'browsing' && rnd() < (h - 22) * 5) { freeGuestReservations(g); g.active = false; g.fade = 0; continue; }
            if (!shift.lastCall) hurry(g, stayLeft(h));
        }
    }
    // 最後點餐以後還坐著的人，各自挑一個時間走；結伴的由 seated2F 那邊帶著一起走
    function hurry(g, left) { g.wcAt = -1; const t = 10 + rnd() * left; if (g.state === 'seated2F') g.timer = t; else if (g.left) g.left = Math.min(g.left, t); }
    function closingDone(dt, st) {
        if (!shown1 && !shown2) {                            // 沒在看店裡：每隔一陣子少一位
            const here = guests.filter(g => g.active); if (!here.length) return true;
            if ((shift.quiet -= dt) <= 0) { const g = pickOf(here); freeGuestReservations(g); g.active = false; g.fade = 0; shift.quiet = Math.max(1, (22.28 - st.hour) * 3600 / here.length); }
        }
        return !guests.some(g => g.active);
    }
    function updateShift(dt, st, realOpen, calm) {
        const s = shift, was = s.mode, late = !realOpen && !calm && st.hour >= 22 && st.hour < CLOSE_END;
        if (st.hour < LAST_CALL || st.hour === undefined) s.lastCall = false;
        else if (realOpen && !s.lastCall && s.booted) { s.lastCall = true; for (const g of guests) if (g.active) hurry(g, stayLeft(st.hour)); }
        if (!s.booted) {
            if (!(dt > 0) && !calm) return realOpen;
            s.booted = true;
            if (calm) settleTeam(!realOpen);
            else if (late && !st.leave) { settleTeam(false); startClosing(st.hour); }
            else if (st.leave && !realOpen) { s.mode = 'leave'; s.t = -5; s.turn = 0; }
            else if (st.come && realOpen) { settleTeam(true); s.mode = 'come'; s.turn = 0; }
            else settleTeam(!realOpen);
        } else if (calm && (s.mode === 'leave' || s.mode === 'come')) settleTeam(!realOpen);
        else if (late && s.mode === 'work' && !s.closing) startClosing(st.hour);
        else if (s.closing && realOpen) s.closing = false;
        else if (s.closing && late && !closingDone(dt, st)) ;
        else if (!realOpen && s.mode === 'work') { s.closing = false; s.mode = 'leave'; s.t = 0; s.turn = 0; }
        else if (!realOpen && s.mode === 'come') settleTeam(true);
        else if (realOpen && s.mode === 'gone') { s.mode = 'come'; s.t = 0; s.turn = 0; }
        else if (realOpen && s.mode === 'leave') settleTeam(false);
        if (s.mode === 'leave') {
            const t0 = s.t; s.t += dt;
            if (s.t >= 0 && t0 < 0 || was !== 'leave') for (const m of team) { m.stage = ''; m.path = null; }
            if (s.t < 0) return false;
            if (s.packed < 1) { pack(Math.min(1, s.packed + dt / 24)); for (const p of [barista, cashier, baker, roaster]) if (!p.sit) { p.walk = Math.max(0, p.walk - dt * 6); p.work = Math.min(1, p.work + dt * 3); } }       // 先把架上的東西收好
            for (const m of team) {
                const p = m.p;
                if (!m.stage) { if (s.packed < 1) continue; if (((m.floor === 1 || robot.floor === 3) && robot.phase !== 'charging3F' || m.floor === 1 && bin.phase !== 'docked2F') && s.t < 90) continue; m.stage = 'hall'; m.path = goOut(m); m.wait = p === helper ? .5 : p === barista ? 5 : 1.5 + m.slot * 3.5; p.carry = ''; }
                if (m.stage === 'hall' && follow(m, dt)) { idle(p, dt, PI, 0); m.ready = true; }
                if (m.stage === 'out' && !(s.trip?.phase === 'enter' && s.trip.men.includes(m)) && follow(m, dt)) {       // 走到車旁，上車；只等自己這一趟，不等樓上下一批
                    idle(p, dt, m.side < 0 ? Q : -Q, 0);
                    if ((p.fade -= dt * 2) <= 0) { p.away = true; p.fade = 1; m.stage = 'car'; }
                }
            }
            if (!s.trip && s.turn < 2 && !corridor && robot.phase === 'charging3F' && bin.phase === 'docked2F' && team.filter(m => m.group === s.turn).every(m => m.stage === 'hall' && !m.path)) callTrip(s.turn, s.turn ? 1 : 3, 0);
            if (s.trip) runTrip(dt);
            // 有人正走過車道、或電梯快到地下室，車子先不開
            const crossing = team.some(m => m.stage === 'out') || s.trip && s.trip.phase !== 'callLift';
            for (let i = 0; i < 3; i++) if (!crossing && team.every(m => m.car !== i || m.stage === 'car')) s.garage?.depart(i);
            if (team.every(m => m.stage === 'car') && (!s.garage || s.garage.empty())) { s.lit = false; s.mode = 'gone'; }
            else if (s.t > 420) settleTeam(true);            // 萬一卡住，不會整晚停在這
        } else if (s.mode === 'come') {
            s.t += dt;
            for (let i = 0; i < 3; i++) if (s.t > 1 + i * 9) s.garage?.arrive(i);
            // 三台都停好才下車走過車道；旁邊車門有人就等他走開
            const parked = !s.garage || [0, 1, 2].every(i => s.garage.at(i) === 'home');
            for (const m of team) {
                const p = m.p;
                if (p.away && parked && !team.some(o => !o.p.away && o.p.floor === 'B1' && Math.hypot(o.p.x - BAY[m.car] - m.side * 1.2, o.p.y - 17.5) < 1.4)) { const d = carDoor(m); p.away = false; p.fade = .01; m.stage = 'car'; m.wait = 1 + (m.side > 0 ? .8 : 0); place(p, 'B1', d[4], PI); m.path = m.group ? [d[3], d[2], d[1], [13.7 + m.slot * .8, 7.4]] : [d[3], d[2], d[1], d[0], [14.50, 4.78], B1_SLOT[m.slot]]; m.near = !m.group; }     // 一樓的先在車庫裡等第二趟
                if (p.away) continue;
                p.fade = Math.min(1, p.fade + dt * 2);
                if (m.stage === 'car' && follow(m, dt)) { idle(p, dt, PI, 0); if (!m.near && s.turn === m.group && !s.trip) { m.near = true; m.path = [[14.50, 6.60], [14.50, 4.78], B1_SLOT[m.slot]]; m.wait = m.slot * 1.4; } }
                if (m.stage === 'out' && follow(m, dt)) { m.stage = 'work'; p.idx = m.idx; p.timer = p.route[m.idx][3] || 0; }
            }
            if (!s.trip && s.turn < 2 && !corridor && team.filter(m => m.group === s.turn).every(m => m.stage === 'car' && m.near && !m.path)) callTrip(s.turn, 0, s.turn ? 1 : 3);
            if (s.trip) { runTrip(dt); if (s.trip?.phase === 'leave') s.lit = true; }
            if (s.lit && s.packed > 0) pack(Math.max(0, s.packed - dt / 16));      // 開店前把東西擺回架上
            if (team.every(m => m.stage === 'work') && s.packed <= 0) s.mode = 'work';
            else if (s.t > 420) settleTeam(false);
        }
        return (realOpen || s.closing) && s.mode === 'work';
    }
    // 三樓走道的路口一次給一個人用，記下誰正在用哪個路口
    const passages = new Map();
    function passageBusy(p) {
        const path=p.chef.path;
        if(p.chef.step?.at==='store' && path[0].n==='H1' && chefRoom.some(o=>o!==p && o.chef && !o.hidden &&
            o.floor===3 && o.x>=12 && o.y<6.5 && (o.chef.node==='C2' || o.chef.path.some(q=>q.n==='HX')))) return true;
        // 走過路口或離開三樓的人把路口還回來
        for(const [node,{o,point}] of passages) {
            if(o.hidden || o.away || !o.chef.path.length ||
                (!o.chef.path.some(q=>q.n===node) && Math.hypot(o.x-point.x,o.y-point.y)>.46)) passages.delete(node);
        }
        let nodes=path.filter(q=>q.n && /^(H[1234X]|OF|O[012W]|R1|E1|W1)$/.test(q.n));
        if(!nodes.length || path[0]!==nodes[0]) return false;
        // 走到辦公區轉角就算過了，後面的路口不先佔
        const gate=nodes.findIndex(q=>q.n==='OF');
        if(gate>0 && nodes[0].x<5.2) nodes=nodes.slice(0,gate+1);
        const conflict=nodes.findIndex(q=>passages.has(q.n) && passages.get(q.n).o!==p);
        if(conflict>=0) {
            const first=nodes[0];
            if(first.n==='H1' && p.y>7.98 && p.x===first.x) return false;
            const other=passages.get(nodes[conflict].n).o;
            const direction=Math.sign(nodes[conflict].x-first.x);
            if(conflict>0 && direction && (other.x-first.x)*direction>.65 &&
                !other.chef.path.some(q=>q.n===first.n)) return false;
            return conflict<2 || first.x>4.5;
        }
        for(const q of nodes) if(!passages.has(q.n)) passages.set(q.n,{o:p,point:q});
        return false;
    }
    let shown3 = null; const chefRoom = [baker, roaster, office, robot, courier], chefMove = {
        walk(p, t, dt) {
            // 往廁所的走道分兩邊走，去的靠櫃子、回來的靠牆，迎面不用互讓
            { const n=p.chef?.path[0]?.n; if((n==='W2' && p.x<10 || n==='W3' && p.x<8) && p.y<4.6 && p.y>3.5) t=[t[0],n==='W3' && p.chef.path[1]?.y<3.5 ? 3.72 : 4.28]; else if(n==='W1' && p.x>3.6 && p.y<4.6) t=[t[0],3.72]; }
            const tx=Array.isArray(t)?t[0]:t.x, ty=Array.isArray(t)?t[1]:t.y, dx=tx-p.x, dy=ty-p.y, d=Math.hypot(dx,dy);
            // 西行的人遇上迎面同事，逾時就靠架側走，保留原節點供後續路線使用。
            if(p.chef.held>=.6 && tx<p.x && p.x>=5.2 && p.x<=12.6 && p.y>=6.9 && p.y<=7.25 &&
                ty>=6.9 && ty<=7.25 && chefRoom.some(o=>o!==p && o.chef?.path[0]?.x>o.x &&
                    o.x<p.x && !o.hidden && !o.away && Math.hypot(o.x-p.x,o.y-p.y)<.75)) {
                p.chef.path.unshift({x:p.x,y:6.52},{x:tx,y:6.52});
                return false;
            }
            // 機器人正要進烘豆室、烘豆師剛好站在門邊：讓到架子旁，不然兩邊互等
            if(p===roaster && p.chef.path[0].n==='E1' && robot.floor===3 && robot.y>7.7 && robot.y<8.6 && p.x<7.4 && Math.hypot(robot.x-p.x,robot.y-p.y)<.75) { walkTo(p,[6.55,8.5],dt); return false; }
            if(passageBusy(p)) { idle(p,dt,undefined,0); return false; }
            const speed=p.speed;
            if(ty>=6.85 && ty<=7.25 && tx>=5.2) p.speed=Math.max(speed,1.4);
            // 等候逾時仍檢查實際步長，避免後方的人追上前方同事。
            const f=d ? Math.min(1,p.speed*dt/d) : 0;
            const blocker=chefRoom.find(o=>o!==p && o.floor===3 && !o.hidden && !o.away && !o.inLift &&
                approaches(p,p.x+dx*f,p.y+dy*f,o,.45));
            if(blocker) {
                p.speed=speed;
                // 沙發區迎面相遇時，進去的人沿桌邊繞行，再接回原路。
                if(p.chef.held>=.6 && p.chef.path[0].n==='O3' && blocker.chef?.path[0]?.n==='O2' && p.y<=10.4) {
                    p.chef.path.unshift({x:p.x,y:9.8},{x:2.3,y:9.8});
                }
                // 倉庫前走道迎面相遇：往東的靠牆、往西的靠架子，錯開再走
                const heads=(o,n)=>!!o.chef?.path.slice(0,3).some(q=>q.n===n);
                const east=p.chef.path[0].n==='C2' && p.x<12.2 && heads(blocker,'W2'), west=p.chef.path[0].n==='W2' && p.x>10.3 && blocker.x<p.x && heads(blocker,'C2');
                if(p.chef.held>=.6 && (east || west) && p.y>3.5 && p.y<4.5) {
                    const lane=east?3.72:4.28;
                    p.chef.path.unshift({x:p.x,y:lane},{x:blocker.x+(east?.1:-.1),y:lane});
                }
                idle(p,dt,undefined,0);
                return false;
            }
            const arrived=walkTo(p,t,dt);
            p.speed=speed;
            return arrived;
        },
        idle, coming: () => shift.mode === 'come'
    };
    const onDuty = m => shift.mode === 'work' || m.stage === 'work' || (shift.mode === 'leave' && !m.stage);

    /* ==================== 五、客人池（涵蓋 1 樓逛商品結帳外帶與 2 樓三種座位回收下樓） ==================== */


    const guests = Array.from({ length: MAX_GUESTS }, (_, i) => {
        return Object.assign({
            id: 10 + i, active: false, floor: 1, x: 8.3, y: 15.5, dh: 0, yaw: PI, fade: 0,
            walk: 0, beat: i * 1.3, sit: 0, work: 0, carry: '', picks: [], act: '', away: false, wcAt: 1e9, held: 0, ghost: 0, kid: null,
            state: 'idle', path: null, wp: 0, timer: 0, tourIdx: 0, stepIdx: 0,
            qSlot: -1, wSlot: -1, seatIdx: -1, retSlot: -1, liftSlot: -1, carSlot: -1, dest: 0, inLift: false
        }, newLook());
    });
    let selfServeArrivals = 0;           // 十位裡有三位先去自助檯；走道一次只放一人，所以不會兩人同時用

    function freeGuestReservations(g) {
        if (lift.lock === g) lift.lock = null;
        g.liftSlot = g.carSlot = -1; g.dest = 0; g.inLift = g.away = false; g.wc = 0;
        for (let i = 0; i < 3; i++) if (wcUser[i] === g.id) wcUser[i] = -1;
        if (g.qSlot >= 0 && F1_QUEUE[g.qSlot].taken === g.id) F1_QUEUE[g.qSlot].taken = -1;
        if (g.wSlot >= 0 && F1_WAIT[g.wSlot].taken === g.id) F1_WAIT[g.wSlot].taken = -1;
        if (g.seatIdx >= 0 && F2_SEATS[g.seatIdx].taken === g.id) F2_SEATS[g.seatIdx].taken = -1;
        if (g.retSlot >= 0 && F2_RETURN_SLOTS[g.retSlot].taken === g.id) F2_RETURN_SLOTS[g.retSlot].taken = -1;
        g.qSlot = g.wSlot = g.seatIdx = g.retSlot = -1;
    }

    // 空位裡隨便挑一個，只避開剛剛才有人離開的，位置才會一直換
    let justLeft = [];
    function reserveBalancedSeat2F(gid) {
        const free = F2_SEATS.map((s, i) => i).filter(i => F2_SEATS[i].taken < 0 && (!terraceWet || F2_SEATS[i].kind !== 'terrace'));
        if (!free.length) return -1;
        const fresh2 = free.filter(i => !justLeft.includes(i)), pick = pickOf(fresh2.length ? fresh2 : free);
        F2_SEATS[pick].taken = gid;
        return pick;
    }

    // 一起來的坐對面或隔壁；找不到兩個連著的空位就分開坐
    function reservePair2F(a, b2) {
        const free = F2_SEATS.map((s, i) => i).filter(i => !(i & 1) && (!terraceWet || i < indoorSeats) && F2_SEATS[i].taken < 0 && F2_SEATS[i + 1].taken < 0);
        if (!free.length) return [reserveBalancedSeat2F(a), reserveBalancedSeat2F(b2)];
        const i = pickOf(free); F2_SEATS[i].taken = a; F2_SEATS[i + 1].taken = b2; return [i, i + 1];
    }
    // 坐下後做什麼。比例是估的（手機最多，筆電、平板、書、功課），結伴的大多在聊天；學生多半寫功課
    function pickAct(g, together) {
        const kind = F2_SEATS[g.seatIdx].kind, u = rnd();
        if (together && u < .72) return 'chat';
        if (g.age === 'teen' && u < .6 && kind !== 'pair') return 'homework';
        if (g.old) return u < .45 ? 'book' : u < .8 ? 'phone' : 'tablet';
        const work = kind === 'terrace' ? 0 : kind !== 'pair' && crowd.dow % 6 ? .34 : kind !== 'pair' ? .24 : 0;
        return u < work ? 'laptop' : pickOf(['phone', 'phone', 'phone', 'tablet', 'tablet', 'book', kind === 'pair' ? 'book' : 'homework']);
    }
    // 停留 8～22 分鐘，比真的店短，看的時候才有人進進出出（擁有者 2026-12-31）；有些人會去一次廁所
    function settle(g, passed) {
        const mate = guests.find(o => o !== g && o.active && o.seatIdx === F2_SEATS[g.seatIdx].mate && o.party && o.party === g.party);
        const stay = (8 + rnd() * 14) * 60 / PACE;
        g.act = pickAct(g, !!mate || g.party > 0 && rnd() < .8); g.timer = Math.max(8, stay * (passed ? rnd() : 1));
        g.wcAt = rnd() < .3 ? g.timer * (.25 + rnd() * .6) : -1;     // 剩多少時間時去
        if (crowd.last) { g.state = 'seated2F'; hurry(g, Math.max(5, (22.25 - crowd.hour) * 3600)); }
    }
    let parties = 1;

    function fresh(g) {
        return Object.assign(g, newLook(), { shopper: false, plan: '', route: null, items: 0, hold: '', extra: '', picks: [], cake: Math.floor(rnd() * 12), took: false, ordered: false, drinkOrder: null, cakeAt: undefined, cakeServed: false, cashierServed: false, party: 0, kid: null, act: '',
            away: false, wc: 0, wcAt: -1, held: 0, ghost: 0, slim: 0, waited: 0, pick: 0 });
    }
    function setGuestPath(g, pts, nextState) {
        g.path = pts;
        g.wp = 0;
        g.state = 'walk';
        g.nextState = nextState;
    }
    function releaseQueue(g) {
        if (g.qSlot >= 0 && F1_QUEUE[g.qSlot].taken === g.id) F1_QUEUE[g.qSlot].taken = -1;
        g.qSlot = -1;
    }
    // 取餐點一次一位：先做好的先領，只買麵包的排在領飲料的後面
    function pickupBusy(g) {
        const done = o => o.state === 'waitingDrink' && o.drinkOrder && o.drinkOrder.status !== 'queued' && o.drinkOrder.status !== 'making';
        return guests.some(o => o.active && o !== g && o.floor === 1 &&
            (o.state === 'atPickup' || (o.state === 'walk' && o.nextState === 'atPickup') || (done(o) && !(done(g) && (g.drinkOrder.id || 0) < (o.drinkOrder.id || 0)))));
    }

    // 走道交會時先到者先走，後到者停步。
    const crossing = p => p.nextState === 'browsing' && !!stopAt(p)?.left && p.y >= 12 && p.y <= 12.8;
    // 要去的那一站前面有人，或機器人正在補那一區，就先等
    const spotTaken = (g, to) => guests.some(o => o !== g && o.active && o.floor === 1 && (o.state === 'browsing' || o.nextState === 'browsing' && o.state === 'walk') && stopAt(o)?.key === to.key);
    const stopFree = (g, to) => !to.need.includes(pending) && !spotTaken(g, to);
    function bodyZ(p) {
        const seat = p.seatIdx >= 0 && F2_SEATS[p.seatIdx];
        return p.y - (seat && seat.kind === 'terrace' && seat.yaw === 0 ? .44 * p.sit : 0);
    }
    function blocked(g, x, y) {
        // 小孩會自己讓位（updateKid），這裡只擋別人撞上小孩
        if (g.floor === 1) for (const o of guests) {
            if (o.active && o.kid && approaches(g, x, y, o.kid, o === g ? .44 : .46)) return true;
        }
        if (!(g.ghost > 0)) for (const o of guests) {
            if (o === g || !o.active || o.inLift || o.floor !== g.floor) continue;
            const oz = bodyZ(o), dx = x - o.x, dy = y - oz;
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
            // 已經靠太近時只擋「更靠近」，往外走一律放行，才不會黏在一起
            const d2 = dx * dx + dy * dy;
            if (d2 < (o.state === 'seated2F' || g.slim > 0 ? .36 : .46) ** 2 && (g.x === undefined || d2 <= (g.x - o.x) ** 2 + (g.y - oz) ** 2)) return true;
        }
        // 三台機器人要過，客人先停一下；已經靠很近時只准往外走
        for (const o of [robot, bin, cleaner]) {
            if (o.floor !== g.floor || o.inLift || (o === cleaner && (!shown2 || o.phase === 'charging'))) continue;     // 沒在看二樓時清潔機器人是停住的，不能擋人
            const d = Math.hypot(x - o.x, y - o.y), r = o === cleaner ? .5 : g.slim > 0 ? .47 : .6;
            if (d < r && g.x !== undefined && d < Math.hypot(g.x - o.x, g.y - o.y)) return true;
        }
        return false;
    }

    function spawnEnteringGuest(g) {
        if (guests.some(o => o.active && o.floor === 1 && (o.y > 21.2 || o.kid?.y > 21.2) && o.x > 7.75)) return;
        const busyLeft = pending === 'gifts' || pending === 'beans' || guests.filter(o => o !== g && o.active && o.floor === 1 && inLeft(o)).length > 1;
        freeGuestReservations(g); fresh(g);
        // 帶小孩的：假日比較多，平日上學時間少
        if (guests.filter(o => o.active && o.kid).length < 2 && (g.age === 'adult' || g.old) && rnd() < (crowd.dow % 6 && !crowd.fest ? (crowd.hour > 16 ? .12 : .04) : .22)) {
            g.kid = Object.assign({ id: g.id + 100, floor: 1, x: F1_ENTRY[0][0], y: F1_ENTRY[0][1] + .6, dh: 0, yaw: PI, fade: 1, walk: 0, beat: 0, sit: 0, work: 0, carry: '', picks: [], seatIdx: -1 }, newLook(true));
            g.speed = Math.min(g.speed, 1);
        }
        g.active = true; g.floor = 1; g.inLift = false;
        g.x = F1_ENTRY[0][0]; g.y = F1_ENTRY[0][1]; g.dh = 0;
        g.timer = 0; g.yaw = PI; g.fade = 1; g.walk = 0; g.sit = 0; g.carry = '';
        makeRoute(g, busyLeft);
        setGuestPath(g, [F1_ENTRY[1]], 'startBrowse');
    }

    // 開場預先配置場內客人，使 calm 靜止模式與剛載入首幀時 1、2 樓皆有自然生動的營業畫面
    function seedInitialGuests() {
        restoreDiningRoom();
        // 1 樓預置 5 位客人（3 位逛麵包／伴手禮／蛋糕櫃、1 位結帳、1 位等候拿餐）
        const f1Init = [
            { stop: 'front', state: 'browsing', t: 2.2 },
            { stop: 'gifts', state: 'browsing', t: 2.8 },
            { stop: 'cake1', state: 'browsing', t: 1.8 },
            { x: 6.40, y: 9.35, yaw: PI, state: 'atCheckout', q: 0, t: 2.4 },
            { x: F1_WAIT[0].pos[0], y: F1_WAIT[0].pos[1], yaw: PI, state: 'waitingDrink', w: 0, t: 1.9, drinkOrder: { status: 'ready', wait: 0 } }
        ];
        for (let j = 0; j < Math.min(f1Init.length, shopCap()); j++) {
            const g = guests.find(o => !o.active), st = f1Init[j];
            fresh(g); if (st.stop) { do makeRoute(g); while (!g.route.some(s2 => s2.key === st.stop)); g.stepIdx = g.route.findIndex(s2 => s2.key === st.stop); const p = stopAt(g).path; [st.x, st.y] = p[p.length - 1]; st.yaw = stopAt(g).yaw; if (g.shopper) g.carry = 'shop'; } g.active = true; g.floor = 1; g.inLift = false; g.nextState = '';
            g.x = st.x; g.y = st.y; g.dh = 0; g.yaw = st.yaw;
            g.fade = 1; g.sit = 0; g.walk = 0; if (g.carry !== 'shop') g.carry = '';
            g.state = st.state; g.timer = st.t;
            g.drinkOrder = st.drinkOrder || null;
            if (st.q !== undefined) { g.qSlot = st.q; F1_QUEUE[st.q].taken = g.id; }
            if (st.w !== undefined) { g.wSlot = st.w; F1_WAIT[st.w].taken = g.id; }
        }
    }
    // 階梯座與回收區共用窄道，上一人走完才放行，等候時留在座位或電梯內。
    // way：'in' 出電梯、'out' 離席。前一位同方向的已經走遠，下一位就可以跟上，一次最多兩位；反方向的等走完
    function hallBusy(g, way) {
        if (way) {
            let n = 0; for (const o of guests) if (o !== g && o.active && o.floor === 2 && !o.inLift && o.state !== 'seated2F') {
                if (o.state === 'waitLift' || o.nextState === 'riding') { if (way === 'out' && ++n > 2) return true; continue; }
                const clear = way === 'in' ? o.state === 'walk' && o.nextState === 'sitDown2F' && Math.hypot(o.x - 1.45, o.y - 5.5) > 4.5 : o.state === 'walk' && o.nextState === 'waitLift' && o.x < 10;
                if (!clear || ++n > (way === 'in' ? 1 : 2)) return true;
            }
            return false;
        }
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
        // 有人正走過來就按住門等一下，一起搭；最多等 9 秒
        const coming = inCar.length && inCar.length < LIFT_CAR.length && inCar.every(g => g.inLift && g.dest !== lift.level) &&
            guests.some(g => g.active && g.state === 'walk' && g.nextState === 'waitLift' && g.floor === lift.level && Math.hypot(g.x - 1.45, g.y - 5.5) < 10);
        if (!coming) lift.wait = 0;
        else if (lift.open > 0 && (lift.wait = (lift.wait || 0) + dt) < 9) calls.add(lift.level);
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
    let shown2 = false, shown1 = false;
    function restoreDiningRoom() {
        let n = upstairs(); const goal = shift.closing ? Math.min(n, seatGoal()) : seatGoal();      // 打烊後只會少不會多
        for (const g of guests) if (n > goal && g.active && g.state === 'seated2F' && !(terraceWet && g.seatIdx >= indoorSeats)) { freeGuestReservations(g); g.active = false; g.fade = 0; n--; }
        const put = (g, si, party) => {
            const seat = F2_SEATS[si];
            if (blocked({ floor: 2 }, seat.pos[0], seat.pos[1])) { seat.taken = -1; return; }
            Object.assign(fresh(g), { active: true, floor: 2, inLift: false, seatIdx: si, state: 'seated2F', nextState: '',
                x: seat.pos[0], y: seat.pos[1], dh: seat.pos[2], yaw: seat.yaw, walk: 0, sit: 1, fade: 1, carry: '', party });
            n++;
        };
        for (let guard = 0; n < goal && guard < 80; guard++) {
            const [a, b2] = guests.filter(g => !g.active);
            if (!a) break;
            if (b2 && goal - n > 1 && rnd() < .45) {
                const [i, j] = reservePair2F(a.id, b2.id), p = parties++;
                if (i >= 0) put(a, i, p); if (j >= 0) put(b2, j, p);
                for (const g of [a, b2]) if (g.active) settle(g, true);
            } else {
                const si = reserveBalancedSeat2F(a.id); if (si < 0) break;
                put(a, si, 0); if (a.active) settle(a, true);
            }
        }
    }
    // 跟著大人的小孩：踩著大人走過的路，離太近就停
    // 小孩站位不能進到的家具範圍
    const fixtures = [[13.65,5.6,15.6,6.2],[15,6.2,15.6,8.62],
        [4.35,7.9,11.75,8.85],[11.75,8.773,11.95,8.827],[12.95,8.773,15.6,8.827],[13.1,8.88,15.5,9.45],
        [14.98,10.35,15.55,13.25],[10.2,13.35,14.05,13.95],[10.95,10.88,13.2,11.93],
        [10.3,11.13,10.85,11.68],[.45,10.2,1.02,13.25],[1.95,13.35,5.8,13.95],
        [.4,14.36,6.75,14.56],[9.25,14.36,15.6,14.56],[9.8,15.15,10.9,15.45]];
    function shopFree(x,y,m=.17) {
        return x>.43+m && x<15.57-m && y>8.85+m && !fixtures.some(([l,t,r,b])=>x>l-m && x<r+m && y>t-m && y<b+m);
    }
    function clearSegment(p,[x,y]) {
        const n=Math.ceil(Math.hypot(x-p.x,y-p.y)/.08);
        for(let i=1;i<=n;i++) if(!shopFree(p.x+(x-p.x)*i/n,p.y+(y-p.y)*i/n)) return false;
        return true;
    }
    function approaches(p,x,y,o,r) {
        const d=(x-o.x)**2+(y-o.y)**2;
        return d<r*r && d<(p.x-o.x)**2+(p.y-o.y)**2;
    }
    // 小孩跟著大人走過的路，找旁邊的空位站
    function steer(p,tx,ty,step,clear) {
        const angle=Math.atan2(ty-p.y,tx-p.x);
        for(const i of [0,1,-1,2,-2,3,-3,4,-4,5,-5]) {
            const a=angle+i*PI/8, x=p.x+step*Math.cos(a), y=p.y+step*Math.sin(a);
            if(live.waitSlide?.(p,x,y)) continue;
            if(shopFree(x,y) && clear(x,y)) {
                p.x=x; p.y=y; p.yaw=PI/2-a; return true;
            }
        }
        return false;
    }
    function updateKid(g, dt) {
        const c=g.kid, d=Math.hypot(g.x-c.x,g.y-c.y);
        c.fade = g.nextState === 'despawn' ? Math.min(1, Math.max(0, (21.9 - c.y) / 1.5)) : 1;
        const near=[robot,bin];
        for(const o of guests) if(o.active && !o.inLift && o.floor===1 && Math.abs(o.x-c.x)<2 && Math.abs(o.y-c.y)<2) {
            near.push(o); if(o.kid && o!==g) near.push(o.kid);
        }
        let tx=g.x,ty=g.y;
        if(!g.walk || g.held) {
            const side=g.y<10 ? [0,.57] : g.wSlot>=0 ? [-.56,0] : [Math.cos(g.yaw)*.56,-Math.sin(g.yaw)*.56];
            for(const [dx,dy] of [side,[-side[0],-side[1]],[0,.56],[.56,0],[-.56,0],[0,-.56]]) {
                if(shopFree(g.x+dx,g.y+dy) && !near.some(o=>o!==g && o.floor===1 && Math.hypot(g.x+dx-o.x,g.y+dy-o.y)<.48)) {
                    tx+=dx; ty+=dy; break;
                }
            }
        }
        // 旁邊有人時往外側挪
        for(const o of near) {
            if(o.floor!==1 || Math.hypot(o.x-c.x,o.y-c.y)>.64) continue;
            const t=o.state==='walk' && o.path[o.wp];
            if(!t) continue;
            const dx=t[0]-o.x,dy=t[1]-o.y;
            if(dx*(c.x-o.x)+dy*(c.y-o.y)<=0) continue;
            const sign=dx*(c.y-o.y)-dy*(c.x-o.x)>=0?1:-1;
            tx=c.x-sign*dy; ty=c.y+sign*dx; break;
        }
        const dist=Math.hypot(tx-c.x,ty-c.y), step=Math.min(dist,(d>.9?1.65:1.2)*dt);
        if(dist>.02 && !(tx===g.x && ty===g.y && d<.55) &&
            steer(c,tx,ty,step,(x,y)=>!near.some(o=>o.floor===1 && approaches(c,x,y,o,.445)))) {
            c.walk=Math.min(1,c.walk+dt*6); c.beat+=dt*9;
        } else c.walk=Math.max(0,c.walk-dt*6);
    }
    let liftTimer = 0, saleTimer = 5, lastHour = -1;
    seedInitialGuests();
    resetGoods();
    let spawnTimer = 1.6, thinTimer = 25;
    let wasOpen = true;

    function updateGuest(g, dt, vis2) {
        {
            g.fade = g.floor === 1 && g.nextState === 'despawn' ?
                Math.min(1, Math.max(0, (21.75 - g.y) / 1.5)) : Math.min(1, g.fade + dt * 6);
        }

        if (g.state === 'walk') {
            const tgt = g.path[g.wp];
            const dx = tgt[0] - g.x, dy = tgt[1] - g.y, dist = Math.hypot(dx, dy);
            // 正門左右分流。停在門檻外，後面的人仍走原本的避讓判斷。
            if (live.waitSlide?.(g,tgt[0],tgt[1])) { g.walk=0; return; }
            const tz = tgt.length > 2 ? tgt[2] : 0;
            g.sit = Math.max(0, g.sit - dt * 6);
            const advance = Math.min(1, dt * g.speed / (dist || 1));
            if (g.ghost > 0 && (g.ghost -= dt) <= 0 && guests.some(o => o !== g && o.active && !o.inLift && o.floor === g.floor && Math.hypot(o.x - g.x, o.y - g.y) < .46)) g.ghost = .2;     // 還貼著人就先走完，不停在別人身上
            if (!(g.ghost > 0) && guests.some(o => o !== g && o.active && o.ghost > 0 && !o.inLift && o.floor === g.floor && o.state === 'walk' && Math.hypot(o.x - g.x, o.y - g.y) < .4)) { g.walk = 0; return; }     // 有人正側身過去，先站著讓他
            if (g.slim > 0) g.slim -= dt;
            if (blocked(g, g.x + dx * advance, g.y + dy * advance)) {
                g.walk = 0;
                g.held += dt;
                if (g.floor === 1 && g.held > 4 && !(g.slim > 0)) { g.slim = 2.5; g.held = 0; }     // 一樓互相讓太久，靠近一點側身過
                // 兩個人剛好要換到對方的位置：一個先往旁邊讓一步
                if (g.floor===1 && g.nextState==='startBrowse' && g.held>1.2 && dist<.36 && g.y<14.2) { g.state='startBrowse'; g.held=0; return; }      // 門口兩人擠同一點，先到的直接進去
                if (tgt.aside && g.held>1.2) { g.path.splice(g.wp,1); g.held=0; return; }
                if (g.floor===1 && g.held>1.2 && dist>.05) {
                    const o=guests.find(o=>o!==g && o.active && o.floor===1 && o.state==='walk' && o.held>.5 && (g.id<o.id || g.held>2.5) &&
                        Math.hypot(o.x-tgt[0],o.y-tgt[1])<.47 && Math.hypot(o.path[o.wp][0]-g.x,o.path[o.wp][1]-g.y)<.47);
                    const side=o && [1,-1].map(s=>[o.x-s*(o.y-g.y)/(Math.hypot(o.x-g.x,o.y-g.y)||1)*.52+(g.x-o.x)*.5,o.y+s*(o.x-g.x)/(Math.hypot(o.x-g.x,o.y-g.y)||1)*.52+(g.y-o.y)*.5])
                        .find(([x,y])=>shopFree(x,y) && clearSegment(g,[x,y]) && !guests.some(q=>q!==g && q.active && q.floor===1 && !q.inLift && Math.hypot(q.x-x,q.y-y)<.47));
                    if (side) { side.aside=true; g.path=[...g.path]; g.path.splice(g.wp,0,side); g.slim=2.5; g.held=0; return; }
                }
                if(g.floor===1 && g.held>.7 && dist<.36 && g.wp+1<g.path.length && g.y>9.1) {
                    const next=g.path[g.wp+1];
                    if(clearSegment(g,next)) { g.wp++; g.held=0; return; }
                }
                if(g.floor===1 && g.nextState==='browsing' && dist<.35 && g.held>1 && g.wp===g.path.length-1) {
                    g.state='browsing'; g.held=0; return;
                }
                if (g.floor===1 && g.y>9.02 && g.held>1 && dist>.01 && g.nextState!=='startBrowse' &&
                    !guests.some(o=>o!==g && o.active && o.floor===1 && !o.inLift && Math.hypot(o.x-tgt[0],o.y-tgt[1])<.47) &&
                    steer(g,tgt[0],tgt[1],Math.min(dist,dt*g.speed),(x,y)=>!blocked(g,x,y) && clearSegment({x,y},tgt))) {
                    g.walk=1; g.beat+=dt*6; return;
                }
                if (g.held > 7 && g.floor!==1 && ![bin,cleaner].some(o=>o.floor===g.floor && !o.inLift && Math.hypot(o.x-g.x,o.y-g.y)<1.3 && dx*(o.x-g.x)+dy*(o.y-g.y)>0)) {
                    const end = g.path[g.path.length - 1]; g.held = 0;
                    if (!guests.some(o => o !== g && o.active && !o.inLift && o.floor === g.floor && (Math.hypot(o.x - end[0], o.y - end[1]) < .46 || ((o.walk > 0 || o.ghost > 0) && Math.hypot(o.x - g.x, o.y - g.y) < 1)))
                        ) g.ghost = .9;
                }     // 互相讓太久，側身擦過去
                return;
            }
            g.held = 0;
            if (dist > 0.001) {
                const spd = g.speed * (g.ghost > 0 ? 1.4 : 1);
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
            const to = stopAt(g); if (!stopFree(g, to)) return;
            // 會買麵包的先去拿餐盤夾子，餐盤架前一次一位
            if (g.shopper) {
                if (guests.some(o => o !== g && o.active && o.floor === 1 && (o.nextState === 'takeTray' || o.state === 'takeTray'))) return;
                setGuestPath(g, TRAY_IN, 'takeTray'); g.timer = 2.2;
            } else setGuestPath(g, to.path, 'browsing');
        } else if (g.state === 'takeTray') {
            g.yaw = turnToward(g.yaw, Q, dt * 6); g.nextState = '';
            if ((g.timer -= dt) < 1) g.carry = 'shop';
            if (g.timer <= 0 && !stopFree(g, stopAt(g))) g.timer = .3;     // 前面有人或正在補貨，先在餐盤架旁等
            else if (g.timer <= 0) { g.timer = 0; setGuestPath(g, [...TRAY_OUT, ...stopAt(g).path.slice(1)], 'browsing'); }
        } else if (g.state === 'browsing') {
            const st = stopAt(g);
            if (g.timer <= 0) g.timer = st.wait;
            g.yaw = turnToward(g.yaw, st.yaw, dt * 6);
            g.timer -= dt;
            const zone = st.zone, bready = zone && kindOf(zone) === 'bread';
            g.pick = g.carry === 'shop' && bready ? Math.max(0, 1 - Math.abs(g.timer - st.wait * .45) / .7) : 0;
            if (!g.took && g.timer < st.wait * .45) {        // 伸手拿，架上就少掉
                g.took = true;
                const got = !zone ? [] : takeGoods(zone, g.x, g.y, bready ? Math.min(4 - g.picks.length, rnd() < .5 ? 2 : 1) : rnd() < .3 ? 2 : 1);
                if (got.length) {                            // 麵包放餐盤；已經拿著別的，就把豆子或禮盒夾在手邊
                    const h = kindOf(zone); g.items += got.length;
                    if (g.hold && h !== g.hold) g.extra = got[0];
                    else { g.hold = h; g.picks.push(...got); g.carry = h === 'bread' ? 'shop' : 'hold'; }
                }
            }
            if (g.timer <= 0) {
                g.pick = 0;
                const to = g.route[g.stepIdx + 1];
                if (to && !stopFree(g, to)) {               // 前面有人或正在補貨，等一下再過去；豆子和禮盒那邊等太久就不逛了
                    g.timer = .3; g.waited = (g.waited || 0) + .3;
                    if (to.left && (g.waited > 8 || to.need.includes(pending))) { g.route.length = g.stepIdx + 1; addStop(g, st.key === 'rear' ? 'cake2' : 'cake0'); }
                    return;
                }
                g.waited = 0; g.took = false;
                g.stepIdx++;
                if (to) setGuestPath(g, to.path, 'browsing');
                else g.state = 'seekQueue';
            }
        } else if (g.state === 'seekQueue') {
            // 尋找最前面的可用結帳排隊位
            let pick = -1;
            for (let i = F1_QUEUE.length - 1; i >= 0; i--) {
                if (F1_QUEUE[i].taken >= 0) break;
                pick = i;
            }
            if (pick >= 0 && !guests.some(o => o !== g && o.active && o.floor === 1 &&
                o.qSlot >= 0 && o.x > 8.35)) {          // 前一位走過去了才換我，不會互相卡住
                F1_QUEUE[pick].taken = g.id;
                g.qSlot = pick;
                const pos = F1_QUEUE[pick].pos, approach = pos[1] + .55;
                setGuestPath(g, [[g.x - .1, 10.02], [7.18, 10.02], [7.18, approach], pos], pick === 0 ? 'arriveCheckout' : 'inQueue');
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
            g.timer = 6 / PACE;
            g.state = 'atCheckout';
        } else if (g.state === 'atCheckout') {
            g.yaw = turnToward(g.yaw, PI, dt * 6);
            if (!g.ordered && g.timer < 4.5 / PACE) {               // 本來就要買蛋糕、或什麼都沒拿到的點蛋糕，其他人偶爾加點
                g.ordered = true; checkoutStats.visits++; if (rnd() < (g.plan === 'dine' ? .95 : .40)) queueDrink(g);
                if (!g.items || rnd() < .15) { const cakeX=[8.0,9.35,10.8][Math.floor(rnd()*3)]; const got=takeGoods('cake',cakeX,8.5,1+Math.floor(rnd()*2.4)); g.cake=-1; if(got.length) { g.cakeAt=cakeX; g.cake=+(/\d+$/.exec(got[0])||[0])[0]; } }
                if (g.carry === 'hold' || g.carry === 'shop') { g.carry = ''; g.extra = ''; g.picks = []; }        // 整盤交給店員裝袋，餐盤夾子收走
            }
            if ((g.timer -= dt) <= 0) {
                if (!g.cashierServed && g.timer > -30 && shift.mode === 'work') return;      // 等同事收完錢、把蛋糕拿來才走
                if (guests.some(o => o.active && o !== g && o.floor === 1 && !o.inLift && o.state === 'walk' && /atPickup|arriveWait/.test(o.nextState) && Math.hypot(o.x - g.x, o.y - g.y) < 1.6)) return;
                releaseQueue(g);
                if (!g.drinkOrder) { if (!pickupBusy(g)) { setGuestPath(g, F1_PICKUP_ROUTE, 'atPickup'); g.timer = 1.1; } return; }
                let wPick = -1;
                for (let i = 0; i < F1_WAIT.length; i++) {
                    if (F1_WAIT[i].taken < 0) { wPick = i; break; }
                }
                if (wPick >= 0) {
                    F1_WAIT[wPick].taken = g.id;
                    g.wSlot = wPick;
                    setGuestPath(g, [F1_PICKUP_ROUTE[0], [5.68, 10.92], [F1_WAIT[wPick].pos[0], 10.92], F1_WAIT[wPick].pos], 'arriveWait');  // 走後排再進等候位，不從別人身邊擠過
                }
            }
        } else if (g.state === 'arriveWait') {
            g.timer = 45;
            g.state = 'waitingDrink';
        } else if (g.state === 'waitingDrink') {
            g.yaw = turnToward(g.yaw, F1_WAIT[g.wSlot].yaw, dt * 5);
            const order=g.drinkOrder;
            const ready=order?.status==='ready';
            if ((ready || order?.status==='expired') && !pickupBusy(g)) { if (order && ready) order.status='served';
                if (g.wSlot >= 0) { F1_WAIT[g.wSlot].taken = -1; g.wSlot = -1; }
                setGuestPath(g, [[g.x, 9.48], F1_PICKUP], 'atPickup');
                g.timer = 1.1;
            }
        } else if (g.state === 'atPickup') {
            g.yaw = turnToward(g.yaw, PI, dt * 6);
            if ((g.timer -= dt) <= 0) {
                // 2 樓可見且有空位時，要內用的端托盤搭客梯上去；外帶蛋糕的提蛋糕盒，買架上商品的提購物袋
                const wantUp = vis2 && !crowd.last && upstairs() < seatGoal() + 1 && g.plan === 'dine' && !g.items && !g.kid;
                const si = wantUp ? reserveBalancedSeat2F(g.id) : -1;
                if (si >= 0) {
                    g.seatIdx = si;
                    g.carry = 'tray';
                    goWaitLift(g, 2, F1_TO_LIFT);
                } else {
                    g.carry = (g.drinkOrder ? 'cup' : '') + (g.cakeAt !== undefined && !g.items ? 'Box' : 'Bag'); if (!g.drinkOrder) g.carry = g.carry.toLowerCase();
                    // 外帶的偶爾先去一樓廁所，一次一位
                    if (!g.kid && rnd() < .16 && !guests.some(o => o.active && o.floor === 1 && o.wc)) { g.wc = 1; setGuestPath(g, WC1.in, 'enterWC'); }
                    else setGuestPath(g, F1_EXIT_TAKEOUT, 'despawn');
                }
            }
        } else if (g.state === 'enterWC') {                 // 進了門就看不到人；時間用研究的平均：男 118 秒、女 179 秒
            g.inLift = g.away = true; g.state = 'inWC'; g.timer = (g.female ? 179 : 118) * (.6 + rnd() * .8) / PACE;
        } else if (g.state === 'inWC') {
            if ((g.timer -= dt) > 0 || (g.floor === 2 && (hallBusy(g) || guests.some(o => o.active && o.inLift && o.dest === 2 && lift.level === 2)))) return;
            g.inLift = g.away = false;
            if (g.floor === 1) { setGuestPath(g, WC1.out, 'despawn'); return; }
            const i = wcUser.indexOf(g.id), x = WC2.doors[i]; wcUser[i] = -1; g.sink = WC2.sinks[Math.floor(rnd() * 3)];
            setGuestPath(g, [[x, 4.10], [g.sink, 4.42]], 'washing'); g.timer = 7;
        } else if (g.state === 'washing') {
            g.yaw = turnToward(g.yaw, 0, dt * 6); g.work = 1;
            if ((g.timer -= dt) <= 0) { g.work = 0; g.wc = 0; setGuestPath(g, [[g.sink, 4.10], ...WC2.back, ...F2_SEATS[g.seatIdx].toSeat], 'backToSeat'); }
        } else if (g.state === 'backToSeat') {
            g.sit = 1; g.yaw = F2_SEATS[g.seatIdx].yaw; g.timer = g.left; g.state = 'seated2F';
        } else if (g.state === 'waitLift') {
            g.yaw = turnToward(g.yaw, -2.5, dt * 5);
            const inCar = riders();
            // 先出後進：車裡有人要在這層下，就等他們出來
            if (!lift.lock && lift.level === g.floor && lift.open >= 1 && inCar.length < LIFT_CAR.length &&
                !inCar.some(o => o.dest === g.floor) &&
                !guests.some(o => o.active && o !== g && o.state === 'waitLift' && o.floor === g.floor && o.liftSlot < g.liftSlot)) {
                lift.lock = g; g.liftSlot = -1;
                g.carSlot = [0, 1, 2, 3].find(i => !inCar.some(o => o.carSlot === i));
                setGuestPath(g, [[1.45, 5.95], [1.45, 5.00], LIFT_CAR[g.carSlot]], 'riding');
            }
        } else if (g.state === 'riding') {
            if (!g.inLift) { g.inLift = true; if (lift.lock === g) lift.lock = null; }
            g.yaw = turnToward(g.yaw, 0, dt * 5);
            if (!lift.lock && !(g.carSlot < 2 && riders().some(o => o.carSlot > 1)) && lift.level === g.dest && lift.open >= 1 && !(g.dest === 2 && hallBusy(g, 'in'))) {
                lift.lock = g; g.inLift = false; g.carSlot = -1; g.dh = 0; g.floor = g.dest; g.dest = 0;
                const out = [[1.45, 5.00], [1.45, 5.95]];
                if (g.floor === 2) {
                    if (selfServeArrivals++ % 10 < 3 && !guests.some(o => o !== g && o.active && (o.nextState === 'selfServe2F' && o.state === 'walk' || o.state === 'selfServe2F'))) {
                        setGuestPath(g, [...out, F2_SELF_SERVE], 'selfServe2F');
                        g.timer = 3.2;
                    } else setGuestPath(g, [...out, ...F2_LIFT_TO_HALL.slice(1), ...F2_SEATS[g.seatIdx].toSeat], 'sitDown2F');
                }
                else setGuestPath(g, [...out, ...F1_LIFT_TO_EXIT.slice(1)], 'despawn');
            }
        } else if (g.state === 'selfServe2F') {
            g.yaw = turnToward(g.yaw, -Math.PI / 2, dt * 6);
            if ((g.timer -= dt) <= 0) setGuestPath(g, [...F2_LIFT_TO_HALL.slice(1), ...F2_SEATS[g.seatIdx].toSeat], 'sitDown2F');
        } else if (g.state === 'sitDown2F') {
            g.carry = '';
            g.sit = 1;
            g.yaw = F2_SEATS[g.seatIdx].yaw;
            settle(g); g.state = 'seated2F';
        } else if (g.state === 'seated2F') {
            g.sit = 1;
            g.yaw = F2_SEATS[g.seatIdx].yaw;
            if (g.timer > 0 && g.timer < g.wcAt && !hallBusy(g) && !guests.some(o => o.active && o.inLift && o.dest === 2)) {     // 東西留在座位上，先去廁所
                const free = [0, 1, 2].filter(i => wcUser[i] < 0);
                if (free.length) {
                    const i = pickOf(free), seat = F2_SEATS[g.seatIdx]; wcUser[i] = g.id;
                    g.wcAt = -1; g.wc = 1; g.left = g.timer; g.sit = 0;
                    setGuestPath(g, [...seat.fromSeat, ...WC2.hall, [WC2.doors[i], 4.10], [WC2.doors[i], 2.45]], 'enterWC'); return;
                }
            }
            if ((g.timer -= dt) <= 0) {
                // 依用餐結束時間輪流離席，避免編號靠後的客人一直等。
                if (hallBusy(g, 'out') || guests.some(o => o.active && ((o.inLift && o.dest === 2) ||
                    (o.state === 'seated2F' && o.timer < g.timer)))) return;
                let rPick = -1;
                for (let i = 0; i < F2_RETURN_SLOTS.length; i++) {
                    if (F2_RETURN_SLOTS[i].taken < 0) { rPick = i; break; }
                }
                if (rPick >= 0) {
                    const seat = F2_SEATS[g.seatIdx];
                    for (const o of guests) if (g.party && o !== g && o.active && o.party === g.party && o.state === 'seated2F') o.timer = Math.min(o.timer, 1);     // 一起來的一起走
                    justLeft = [g.seatIdx, ...justLeft].slice(0, 5); seat.taken = -1; g.seatIdx = -1;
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
            if (g.timer < 0.7 && g.carry) { g.carry = ''; bin.fill++; } // 將杯盤放到回收檯上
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
    const ghostSeat = { yaw: 0, fade: 1 }; let away2 = 0;      // 多久沒看二樓

    function resolveVisible(info) {
        const fv = info && info.floor;
        if (fv === 'B1' || fv === 'park' || fv === 0 || fv === '0') {
            return { 1: false, 2: false, 3: false, B1: fv === 'B1' };
        }
        const f1 = floorGroup(1), f2 = floorGroup(2), f3 = floorGroup(3);
        let v1 = f1 ? f1.visible !== false : true;
        let v2 = f2 ? f2.visible !== false : true;
        let v3 = f3 ? f3.visible !== false : true;
        if (fv === 1 || fv === '1' || fv === 'F1') { v2 = false; v3 = false; }
        else if (fv === 2 || fv === '2' || fv === 'F2') { v3 = false; }
        return { 1: v1, 2: v2, 3: v3, B1: !!(info && info.garage) };
    }

    function update(dt, info) {
        const st = info || {};
        const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
        const realOpen = st.open !== undefined ? !!st.open : (st.hour !== undefined ? (st.hour >= 6 && st.hour < 22) : true);
        const isCalm = st.calm !== undefined ? !!st.calm : calmDefault;
        live.walkers=st.walkers; live.count=0;
        const vis = resolveVisible(st); wetOut = st.rain > .02;

        const isOpen = updateShift(isCalm ? 0 : step, st, realOpen, isCalm), moving = shift.mode === 'leave' || shift.mode === 'come'; rackOut = wetOut && isOpen;
        kitchen.dock.late = st.hour >= 20; kitchen.tick(isCalm ? 0 : step, isOpen);
        if (!vis[2] && !isCalm) away2 += step;
        if (!vis[1] && !vis[2] && !vis[3] && !moving) {
            shown1 = shown2 = false; root.visible = false; if (!isCalm) updateCourier(step, isOpen && !shift.closing, false);
            if (st.walkers && st.walkers.length) {           // 全景：店裡看不到，但園區裡走動的人要畫
                root.visible = true; if (!isCalm) clock += step;
                for (const p of pools) p.reset();
                umbrellas(st.walkers, isCalm ? 0 : step); emitRack();
                for (const w of st.walkers) emitPerson(w, clock);
                for (const p of pools) p.flush();
            }
            return;
        }
        root.visible = true;
        if (!isCalm) clock += step;
        readCrowd(st);
        // 建構時的預排座位還不知道天氣。只在第一次實際更新撤回雨天預排。
        if (firstWeather && !st.preview) {
            firstWeather = false;
            if (terraceWet) {
                for (const g of guests) if (g.active && g.seatIdx >= indoorSeats) {
                    freeGuestReservations(g); g.active = false; g.fade = 0;
                }
                lastHour = -1;
            }
        }

        // 打烊時清空所有客人，清潔機器人可再掃一圈後回充電位；重新開門時在場內補回初始客人並持續從大門進客
        if (!isOpen) {
            if (wasOpen) {
                clearAllGuests();
                // 清潔機器人不再多掃一圈，走近的那一頭直接回充電位
                cleaner.extraAfterHoursLap = false; cleaner.afterHoursDone = cleaner.phase === 'charging'; cleaner.waitTimer = 0;
                if (cleaner.phase === 'patrol' && cleaner.wp <= CLEANER_ROUTE.length / 2) { cleaner.phase = 'retreat'; cleaner.wp = Math.max(0, cleaner.wp - 1); }
                robot.zones = robot.phase === 'shelf1F' || robot.nextPhase === 'shelf1F' ? robot.zones.slice(0, 1) : []; robot.cargo = {}; pending = ''; bin.fill = Math.min(bin.fill, BIN_FULL - 1);
            }
            if (wasOpen) resetGoods(true);      // 架上的貨收走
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

        // 剛切到二樓、剛開頁面或時間被調過，先補到這個時段該有的人數
        if (vis[2] && !shown2 && away2 > 20 && !shift.closing) {
            const swap = Math.min(.85, away2 / 480);
            for (const g of guests) if (g.active && g.state === 'seated2F' && rnd() < swap) { justLeft = [g.seatIdx, ...justLeft].slice(0, 5); freeGuestReservations(g); g.active = false; g.fade = 0; }
        }
        if (vis[2]) away2 = 0;
        if (isOpen && ((vis[2] && !shown2) || Math.abs(crowd.hour - lastHour) > .4)) restoreDiningRoom();
        lastHour = crowd.hour;
        // 剛才兩層都沒在看，客人停著、機器人照走；切回來時貼在一起的客人先離場
        if (vis[1] && !shown1 && !shown2 && robot.floor === 1) for (const g of guests) if (g.active && g.floor === 1 && !g.inLift && Math.hypot(g.x - robot.x, g.y - robot.y) < .62) { freeGuestReservations(g); g.active = false; g.fade = 0; }
        shown2 = vis[2]; shown1 = vis[1];

        if (isCalm) {
            if (!isOpen) cleaner.afterHoursDone = true;
            dockCleaner(2.0, true);
        }

        // 店員按可見樓層更新，客人跨樓持續周轉；calm 為 true 時不走動，只站或坐
        const moveDt = isCalm ? 0 : step;
        if (moveDt > 0) {
            for (const m of team) if (m.p !== helper && m.p !== cashier && !m.p.chef && vis[m.floor] && onDuty(m)) updateWorker(m.p, moveDt);
            if (vis[3] !== shown3) { for (const m of team) if (m.p.chef && onDuty(m)) { if (vis[3]) kitchen.snap(m.p); else { kitchen.free(m.p); m.p.hidden = false; m.p.fade = 1; } } shown3 = vis[3]; }
            for (const m of team) if (m.p.chef && onDuty(m)) { if (vis[3]) kitchen.live(m.p, moveDt, chefMove, chefRoom); else if (shift.mode === 'work') kitchen.away(m.p, moveDt); }
            // 機器人和補貨同事會跨樓層，看不到也照走，切過去才接得上
            if (isOpen && !vis[1] && (saleTimer -= moveDt) <= 0) {   // 沒在看一樓時，照樣慢慢賣
                saleTimer = 13; takeGoods(Object.keys(goods)[Math.floor(rnd() * 7)], 4 + rnd() * 9, 11, 2);
            }
            if (onDuty(team.find(m => m.p === barista))) updateHelper(moveDt);
            if (onDuty(team.find(m => m.p === cashier))) updateCashier(moveDt);
            updateRobot(moveDt, isOpen);
            updateCourier(moveDt, isOpen && !shift.closing, true);
            updateBin(moveDt, isOpen);
            updateStaffLift(moveDt);
            if (vis[2]) updateCleaner(moveDt, isOpen);
            else if (!isOpen && !cleaner.afterHoursDone) { cleaner.afterHoursDone = true; dockCleaner(2, true); }     // 沒在看二樓，直接歸位

            if (isOpen && (vis[1] || vis[2])) {
                let activeCount = 0;
                for (let i = 0; i < guests.length; i++) if (guests[i].active) activeCount++;
                if (vis[2] && !crowd.last && (liftTimer -= moveDt) <= 0 && upstairs() < seatGoal() && activeCount < MAX_GUESTS - 9 &&
                    lift.level === 1 && lift.target === 1 && !lift.open && !lift.lock && !riders().length) {   // 從停在一樓的空車廂上來
                    // 一次上來二到四位
                    for (let n = Math.min(1 + Math.floor(rnd() * 4), seatGoal() + 1 - upstairs()), i = 0, pair = 0; i < n; i++) {
                        const g = guests.find(o => !o.active);
                        fresh(g);
                        if (pair) { g.seatIdx = pair.seat; g.party = pair.party; F2_SEATS[pair.seat].taken = g.id; pair = 0; }
                        else if (i < n - 1 && rnd() < .7) {
                            const [a, b2] = reservePair2F(g.id, -2); g.seatIdx = a;
                            if (b2 >= 0) { pair = { seat: b2, party: g.party = parties++ }; F2_SEATS[b2].taken = 9999; }
                        } else g.seatIdx = reserveBalancedSeat2F(g.id);
                        if (g.seatIdx < 0) break;
                        Object.assign(g, { active:true, inLift:true, floor:1, sit:0, walk:0, fade:1, dh:0, yaw:0,
                            x:LIFT_CAR[i][0], y:LIFT_CAR[i][1], carSlot:i, dest:2, state:'riding', nextState:'', carry:'tray' });
                        activeCount++;
                    }
                    liftTimer = 9;
                }
                // 越晚人越少：坐比較久的先走，一次一位
                if (vis[2] && (thinTimer -= moveDt) <= 0) {
                    thinTimer = 25 / PACE;
                    if (upstairs() > seatGoal() + 1) {
                        const g = guests.filter(o => o.active && o.state === 'seated2F' && !(terraceWet && o.seatIdx >= indoorSeats)).sort((a, b2) => a.timer - b2.timer)[0]; if (g) g.timer = Math.min(g.timer, 1);
                    }
                }
                if (vis[1] && activeCount < MAX_GUESTS && activeCount - upstairs() < shopCap()) {
                    if ((spawnTimer -= moveDt) <= 0) {
                        const slot = guests.find(g => !g.active);
                        if (slot) spawnEnteringGuest(slot);
                        spawnTimer = (2.4 + rnd() * 3.2) / Math.max(.35, Math.min(1.3, crowd.door));
                    }
                }
                updateLift(moveDt);
                for (let i = 0; i < guests.length; i++) {
                    const g = guests[i];
                    if (!g.active) continue;
                    updateGuest(g, moveDt, vis[2]);
                    if (g.kid) updateKid(g, moveDt);
                    if (!vis[1] && g.floor === 1 && !g.inLift && g.nextState === 'despawn') {
                        freeGuestReservations(g);
                        g.active = false;
                    }
                }
            }
        } else if (!isOpen) {
            updateRobot(0, false); updateBin(0, false);
        }
        if (!isOpen && shift.mode === 'gone') pending = '';

        if(isOpen&&!isCalm){ const busy=cashier.work>0||guests.some(g=>g.active&&g.floor===1&&g.state==='atCheckout'); checkoutStats.idle=busy?0:checkoutStats.idle+step; checkoutStats.maxIdle=Math.max(checkoutStats.maxIdle,checkoutStats.idle); }
        const report = (p,staff=true) => { const q = live.people[live.count++]; q.actor=p; q.staff=staff; q.floor = p.floor; q.x = p.x; q.y = p.y; };
        // 人真的在隔間裡才亮「使用中」，走道和預約中的人不算。
        live.wc1 = live.wc2a = live.wc2b = live.wc2c = live.wc3 = false;
        for (const g of guests) if (g.active) {
            if (!g.away) { report(g,false); if (g.kid) report(g.kid,false); }
            if (!g.away || g.state === 'inWC') occupied(g);
        }
        for (const p of [barista, baker, cashier, roaster, office, courier, robot, bin, cleaner]) {
            if (p.away || (p.inLift && p !== robot && p !== bin)) continue;
            if (p !== robot && p !== bin && p !== cleaner) occupied(p);
            if (!p.hidden) report(p);
        }
        live.open = isOpen;

        if (cfg.sample) return cfg.sample(guests, barista, baker, robot, cleaner, [barista, cashier, roaster, office], bin, goods);
        if (vis[1] || st.walkers) {                          // 雨天：店門外的客人、小孩和園區的人
            const l = umAll; l.length = 0; if (vis[1]) for (const g of guests) if (g.active) { l.push(g); if (g.kid) l.push(g.kid); }
            if (st.walkers) l.push(...st.walkers); umbrellas(l, moveDt);
        }
        // 重建可見樓層的實例矩陣（隱藏樓層與電梯內均不繪製）
        for (let i = 0; i < pools.length; i++) pools[i].reset();
        if (vis[1] || st.walkers) emitRack();

        for (const p of [barista, cashier, baker, roaster, office]) if (vis[p.floor] && !p.away && !p.hidden && !(p.inLift && !staffLift.open)) emitPerson(p, clock);

        if (courier.phase && !courier.away && vis[courier.floor] && !(courier.inLift && !staffLift.open)) {      // 送貨員和推車
            emitPerson(courier, clock); opacity = 1;
            const x = courier.x - 8 + Math.sin(courier.yaw) * .5, z = courier.y - 8 + Math.cos(courier.yaw) * .5, y = BASE_Y[courier.floor];
            if (depotPools.truck) emitWorld(depotPools.truck, x, y, z, courier.yaw, 1);
            for (let i = 0; i < courier.load; i++) emitWorld(depotPools[courier.kind], x, y + .086 + i * .235, z, courier.yaw, 1);
        }
        if (isOpen) {
            for (let i = 0; i < guests.length; i++) {
                const g = guests[i];
                if (!g.active || !vis[g.floor]) continue;
                if (g.floor === 2 && g.wc && g.seatIdx >= 0) { opacity = 1; emitTable(Object.assign(ghostSeat, { yaw: F2_SEATS[g.seatIdx].yaw, cake: g.cake }), F2_SEATS[g.seatIdx], g.act, false); }
                if (g.away) continue;
                emitPerson(g, clock);
                if (g.kid) emitPerson(g.kid, clock);
            }
        }

        if (st.walkers) for (const w of st.walkers) emitPerson(w, clock);      // 園區裡走路的人

        if (!(robot.inLift && !staffLift.open) && vis[robot.floor] && robot.fade > 0.01) {
            opacity = robot.fade;
            const rx = robot.x - 8, ry = BASE_Y[robot.floor], rz = robot.y - 8;
            emitWorld(robotPool, rx, ry, rz, robot.yaw, 1);
            if (robot.zones.length && (robot.floor !== 3 || robot.got)) {
                _v.set(rx, ry, rz); _e.set(0, robot.yaw, 0); _q.setFromEuler(_e); _s.set(1, 1, 1);
                const j = robot.phase === 'shelf1F' ? robot.job : null;
                if (!j || j.list.length) emitLoad(robot.zones[0], _rootM.compose(_v, _q, _s), .882, .06, j ? Math.ceil(4 * j.list.length / j.all) : 4);
            }
            emitArm(rx, ry, rz);
        }
        if (!(bin.inLift && !staffLift.open) && vis[bin.floor]) {
            opacity = 1;
            emitWorld(binPool, bin.x - 8, BASE_Y[bin.floor], bin.y - 8, bin.yaw, 1);
            if (bin.fill >= BIN_FULL) emitWorld(binLedPool, bin.x - 8, BASE_Y[bin.floor], bin.y - 8, bin.yaw, 1);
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

    live.shift = shift; live.robot = robot; live.guests = guests;
    // 初始化首幀矩陣，確保未呼叫 update 前畫面即完整正確
    update(0, { open: true, preview: true });

    return { update, root, live, newLook };
};






