/* 刻度引擎：全站是同一把「會彎的尺」，一百二十格。
   封面捲成一圈是轉盤；攤平是選盒數的尺；立起來是品牌的直尺；斷成三截捲起來是三個鎖。
   每種排法都是「參數 → 位置」的純函式，換卡時用滑動進度直接算出彎到一半的樣子，所以跟著手指走，不會慢半拍。
   每格 9 個數字：x, y（尺身上的點）, 刻度朝向, 長度, 粗細, 透明度, 青, 粉, 對齊（0＝從尺身長出去，.5＝壓在尺身中間）。
   規則：刻度永遠朝尺身前進方向的左手邊（圓圈＝朝圓心，直尺＝朝上）。 */
(function () {
    'use strict';
    const N = 120, K = 9, PI = Math.PI, UP = -PI / 2;
    const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
    const wrap = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
    const mod = (a, n) => ((a % n) + n) % n;
    const put = (o, k, x, y, a, l, w, al, c, p, m) => { k *= K; o[k] = x; o[k + 1] = y; o[k + 2] = a; o[k + 3] = l; o[k + 4] = w; o[k + 5] = al; o[k + 6] = c || 0; o[k + 7] = p || 0; o[k + 8] = m || 0; };

    const Form = {
        /* 轉盤：從正上方逆時針排一圈，靠近指針（正上方）的刻度會長高 */
        dial(o, r, s) {
            const cx = r.x + r.w / 2, cy = r.y + r.h / 2, R = r.w / 2, z = clamp(R / 150, 1, 2), shift = Math.round(s.dial / 3), fr = s.dial - shift * 3;
            for (let k = 0; k < N; k++) {
                const deg = fr - k * 3, d = Math.abs(mod(deg + 180, 360) - 180), t = (deg - 90) * PI / 180, j = mod(k + shift, N), major = j % 10 === 0;
                const near = gauss(d, 7), wave = s.wave > 0 ? gauss(mod(deg - s.wavePos + 180, 360) - 180, 16) * s.wave : 0;
                const l = ((major ? 14 : j % 5 === 0 ? 9 : 6) + near * (5 + 12 * s.grab) + wave * 6) * z, on = major && d < 15 ? 1 - d / 15 : 0;
                put(o, k, cx + Math.cos(t) * R, cy + Math.sin(t) * R, t + PI, l, (major ? 2 : 1.4) * Math.sqrt(z), Math.min(1, (major ? .72 : .30) + near * .4 + wave * .3), Math.max(on, gauss(d, 2) * .9));
            }
        },
        /* 選盒數的尺：12 盒 × 10 片，一格就是一片 */
        boxes(o, r, s) {
            const g = 1.7, step = r.w / (N + 11 * g), y = r.y + r.h, edge = s.qty * 10, big = r.h > 90, a = big ? .68 : .60, b = big ? .42 : .38, up = big ? .14 + .04 * s.qtyGrab : .16 + .24 * s.qtyGrab;   // 電腦版這把尺很高：平常就長到快滿，按住時少長一點
            for (let k = 0; k < N; k++) {
                const x = r.x + (k + .5 + Math.floor(k / 10) * g) * step, sel = clamp(edge - k, 0, 1), near = gauss(k - edge + .5, 5);
                const l = r.h * ((k % 10 === 0 ? a : b) * (1 + sel * .22) + near * up), grow = s.regrow < 1 ? smooth(s.regrow * 2.2 - k / N * 1.2) : 1;
                put(o, k, x, y, UP, l * grow, Math.min(2, step * .56), sel ? .35 + .65 * sel : (k % 10 === 0 ? .42 : .22), 0, sel);
            }
        },
        /* 溫度尺：0–180 度，一格 1.5 度 */
        temp(o, r, s) {
            const at = s.temp / 1.5;
            for (let k = 0; k < N; k++) {
                const near = gauss(k - at, 4), t = k / (N - 1), lit = k <= at ? 1 : 0, l = (k % 20 === 0 ? r.h * .56 : k % 10 === 0 ? r.h * .42 : r.h * .26) + near * r.h * (.30 + .16 * s.tempGrab);
                put(o, k, r.x + r.w * (k + .5) / N, r.y + r.h, UP, l, 1.5, lit ? .85 : .24, lit * (1 - smooth(t * 1.5 - .12)), lit * smooth(t * 1.5 - .12));
            }
        },
        /* 直尺：在「極致」旁邊由上往下，掃描線走過的刻度變實 */
        scan(o, r, s) {
            const x = r.x + r.w / 2, at = s.scan * (N + 6) - 3, run = clamp((1 - s.scan) * 12, 0, 1);
            for (let k = 0; k < N; k++) {
                const near = gauss(k - at, 3.4) * run, done = clamp(at - k, 0, 1), major = k % 12 === 0, l = (major ? r.w * .82 : k % 6 === 0 ? r.w * .5 : r.w * .3) + near * r.w * .5;
                put(o, k, x, r.y + r.h * k / (N - 1), 0, l, major ? 2 : 1.4, .16 + done * (major ? .62 : .30) + near * .6, near, 0, .5);
            }
        },
        /* 十輪盲測：每輪 12 格 */
        rounds(o, r, s) {
            const g = 3, step = r.w / (N + 9 * g), c = (s.round - .5) * 12;
            for (let k = 0; k < N; k++) {
                const d = Math.abs(k + .5 - c), on = smooth((6.7 - d) / 1.1), past = clamp((c - k) / 6, 0, 1), l = r.h * (.30 + (k % 12 === 0 ? .10 : 0)) + on * r.h * (.34 + .16 * s.roundGrab) + gauss(d, 3) * on * r.h * .12;
                put(o, k, r.x + (k + .5 + Math.floor(k / 12) * g) * step, r.y + r.h, UP, l, Math.min(2, step * .6), .20 + past * .34 + on * .6, on * (1 - s.pass), on * s.pass);
            }
        },
        /* 一年的尺：每月 10 格，公告落在自己的日期上 */
        year(o, r, s) {
            for (let k = 0; k < N; k++) {
                const m = k % 10 === 0, hit = gauss(k - s.newsAt, 1.1), now = gauss(k - s.todayAt, .8), l = r.h * (m ? .44 : .22) + hit * r.h * .56 + gauss(k - s.newsAt, 5) * r.h * .12;
                put(o, k, r.x + r.w * (k + .5) / N, r.y + r.h, UP, l, 1.5 + hit, Math.min(1, (m ? .46 : .22) + hit + now * .5), now * (1 - hit), hit);
            }
        },
        /* 商城：三個鎖，各 40 格一圈 */
        locks(o, r, s, all, outer) {
            for (let k = 0; k < N; k++) {
                const g = Math.floor(k / 40), q = all[g], z = clamp(q.w / 54, 1, 3), R = q.w / 2 * (outer ? 1.2 : 1), i = k % 40, sp = s.lock[g], a = outer ? -sp.x * .5 : sp.x, shift = Math.round(a / 9), j = mod(i + shift, 40), t = (a - shift * 9 - i * 9 - 90) * PI / 180, heat = clamp(Math.abs(sp.v) / 260, 0, 1);
                put(o, k, q.x + q.w / 2 + Math.cos(t) * R, q.y + q.h / 2 + Math.sin(t) * R, t + PI, ((j % 10 === 0 ? 7 : 4.5) + heat * 3) * Math.pow(z, .8) * (outer ? .6 : 1), 1.5 * Math.sqrt(z) * (outer ? .8 : 1), (j % 10 === 0 ? .7 : .34) * (outer ? .6 : 1), heat);
            }
        },
        /* 關於：三條底線各 40 格，剛好是三個鎖攤平 */
        rules(o, r, s, all) {
            for (let k = 0; k < N; k++) { const q = all[Math.floor(k / 40)], i = k % 40, m = i % 10 === 0; put(o, k, q.x + q.w * (i + .5) / 40, q.y + q.h, UP, m ? q.h : q.h * .5, 1.5, m ? .62 : .28); }
        },
        /* 開場：一條水平的尺，載入多少就亮多少 */
        boot(o, r, s) {
            for (let k = 0; k < N; k++) { const on = k / N <= s.load ? 1 : 0; put(o, k, r.x + r.w * (k + .5) / N, r.y + r.h / 2, UP, k % 10 === 0 ? 22 : 12, 1.5, on ? .9 : .18, on, 0, .5); }
        }
    };

    /* 把一段尺身讀成：中點、方向、寬度、總共彎了幾度 */
    const TA = new Float32Array(N), TB = new Float32Array(N);
    const span = (L, f) => { f = Math.abs(f); return f < .001 ? L : f < PI ? 2 * L / f * Math.sin(f / 2) : 2 * L / f; };
    const long = (E, f) => { f = Math.abs(f); return f < .001 ? E : f < PI ? E * f / (2 * Math.sin(f / 2)) : E * f / 2; };
    function read(o, k0, n, T) {
        let L = 0, bend = 0, hp = null; T[0] = 0;
        for (let i = 1; i < n; i++) { const a = (k0 + i) * K, dx = o[a] - o[a - K], dy = o[a + 1] - o[a - K + 1], h = Math.atan2(dy, dx); L += Math.hypot(dx, dy); T[i] = L; if (hp !== null) bend += wrap(h - hp); hp = h; }
        bend *= (n - 1) / (n - 2); if (Math.abs(bend) < .02) bend = 0; L = L || 1e-6; for (let i = 0; i < n; i++) T[i] = T[i] / L - .5;
        const m = (k0 + (n >> 1)) * K, p = m - K; return { x: (o[m] + o[p]) / 2, y: (o[m + 1] + o[p + 1]) / 2, h: Math.atan2(o[m + 1] - o[p + 1], o[m] - o[p]), E: span(L, bend), bend };
    }
    /* 兩種排法之間：把尺分成 segs 截，每一截慢慢彎過去。
       flex＝中途多彎一點，像真的尺；lead＝先移到位多少再開始彎，分成幾截時才不會疊在一起（負的＝先彎再移） */
    function mix(out, A, B, f, segs, flex, lead, total) {
        const n = (total || N) / segs;
        for (let g = 0; g < segs; g++) {
            const k0 = g * n, a = read(A, k0, n, TA), b = read(B, k0, n, TB), lag = segs > 1 ? g / (segs - 1) * .14 : 0, u0 = f * 1.18 - lag, z = lead || 0, m = smooth(z > 0 ? u0 / (1 - z) : (u0 + z) / (1 + z)), e = smooth(z > 0 ? (u0 - z) / (1 - z) : u0 / (1 + z));
            const bend = a.bend + (b.bend - a.bend) * e + Math.sin(e * PI) * (flex || 0), L = long(a.E + (b.E - a.E) * e, bend), q = bend / L, h = a.h + wrap(b.h - a.h) * e, x = a.x + (b.x - a.x) * m, y = a.y + (b.y - a.y) * m, c = Math.cos(h), s = Math.sin(h);
            for (let i = 0; i < n; i++) {
                const d = (TA[i] + (TB[i] - TA[i]) * e) * L, u = q * d, X = Math.abs(u) < 1e-4 ? d : Math.sin(u) / q, Y = Math.abs(u) < 1e-4 ? u * d / 2 : (1 - Math.cos(u)) / q, j = (k0 + i) * K;
                out[j] = x + X * c - Y * s; out[j + 1] = y + X * s + Y * c; out[j + 2] = h + u - PI / 2; for (let r = 3; r < K; r++) out[j + r] = A[j + r] + (B[j + r] - A[j + r]) * e;
            }
        }
        return out;
    }

    class Ticks {
        constructor(canvas, n) { this.c = canvas; this.g = canvas.getContext('2d'); this.n = n || N; this.touch = { x: 0, y: 0, a: 0 }; }
        size(w, h, max) {
            const d = Math.min(window.devicePixelRatio || 1, max || (w < 600 ? 3 : 2)); this.w = w; this.h = h; this.d = d;
            this.c.width = Math.round(w * d); this.c.height = Math.round(h * d); this.c.style.width = w + 'px'; this.c.style.height = h + 'px';
        }
        colors(ink, cyan, pink) { this.ink = ink; this.cy = cyan; this.pk = pink; }
        clear() { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(this.d, 0, 0, this.d, 0, 0); g.lineCap = 'round'; }
        draw(o) {
            const g = this.g, I = this.ink, C = this.cy, P = this.pk, t = this.touch;
            for (let k = 0; k < this.n; k++) {
                const i = k * K; let l = o[i + 3], al = o[i + 5]; if (al < .01 || l < .3) continue; const x = o[i], y = o[i + 1];
                if (t.a > .01) { const b = gauss(Math.hypot(x - t.x, y - t.y), 26) * t.a; l *= 1 + b * .7; al = Math.min(1, al + b * .35); }   // 手指附近的刻度會站起來
                const c = o[i + 6], p = o[i + 7], w = o[i + 4], cap = Math.min(w / 2, l / 2), dx = Math.cos(o[i + 2]), dy = Math.sin(o[i + 2]), s = -o[i + 8] * l + cap, e = s + Math.max(.01, l - cap * 2), q = j => Math.round((I[j] * (1 - c) + C[j] * c) * (1 - p) + P[j] * p);
                g.strokeStyle = `rgba(${q(0)},${q(1)},${q(2)},${al})`; g.lineWidth = w; g.beginPath(); g.moveTo(x + dx * s, y + dy * s); g.lineTo(x + dx * e, y + dy * e); g.stroke();
            }
        }
    }
    window.Tick = { N, K, UP, Form, Ticks, mix, put, gauss, clamp, smooth, mod };
})();
