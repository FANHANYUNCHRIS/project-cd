/* 只在重算地面圖時用（node build105/ground-bake.cjs）；網站不載入。改了 park.js 的步道或車道就要重算。 */
window.GroundBake105 = function (all) {
    const STEP = .125, X0 = -112, Z0 = -96, W = 1792, H = 1536, FAR = 1e10, R = .9/STEP;
    const find = m => all.children.find(o => o.name === 'park-' + m);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const pen = cv.getContext('2d', {willReadFrequently:true});
    // 把某些材質貼地的上表面畫成黑白圖；cut 為真時順便從原本的網格拿掉
    function mask(keys, lo, hi, extra) {
        pen.globalCompositeOperation = 'source-over'; pen.fillStyle = '#000'; pen.fillRect(0, 0, W, H);
        pen.globalCompositeOperation = 'lighter'; pen.fillStyle = '#fff';
        for (const key of keys) {
            const o = find(key); if (!o) continue;
            const P = o.geometry.attributes.position.array, N = o.geometry.attributes.normal.array;
            for (let i = 0; i < P.length; i += 9) {
                const a = P[i + 1], b = P[i + 4], c = P[i + 7], top = Math.max(a, b, c), low = Math.min(a, b, c);
                if (N[i + 1] > .9 && low >= lo && top <= hi) {
                    pen.beginPath(); for (let j = 0; j < 9; j += 3) pen[j ? 'lineTo' : 'moveTo']((P[i + j] - X0)/STEP, (P[i + j + 2] - Z0)/STEP); pen.fill();
                }
            }
        }
        if (extra) extra();
        const d = pen.getImageData(0, 0, W, H).data, out = new Float32Array(W*H);
        for (let i = 0; i < out.length; i++) out[i] = d[i*4]/255;
        return out;
    }
    // 最近邊界點搜尋（直向再橫向各掃一次），再加上那一點離真正邊線的零頭，誤差只有一兩公分
    const f = new Float64Array(W), z = new Float64Array(W + 1), v = new Int32Array(W), from0 = new Int32Array(W);
    function line(g, near, at, gap, n) {
        let q = 0; v[0] = 0; z[0] = -FAR; z[1] = FAR; f[0] = g[at]; from0[0] = near[at];
        for (let i = 1, s = 0; i < n; i++) {
            f[i] = g[at + i*gap]; from0[i] = near[at + i*gap]; const i2 = i*i;
            do { const r = v[q]; s = (f[i] - f[r] + i2 - r*r)/(i - r)/2; } while (s <= z[q] && --q > -1);
            q++; v[q] = i; z[q] = s; z[q + 1] = FAR;
        }
        q = 0; for (let i = 0; i < n; i++) { while (z[q + 1] < i) q++; const r = v[q], u = i - r; g[at + i*gap] = f[r] + u*u; near[at + i*gap] = from0[r]; }
    }
    // phi：正的在裡面、負的在外面，邊界附近的值是離邊線幾格。回傳整張圖正確的距離
    function spread(phi) {
        const g = new Float32Array(phi.length).fill(1e7), near = new Int32Array(phi.length).fill(-1);
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
            const i = y*W + x, a = phi[i] >= 0;
            if (a !== phi[i + 1] >= 0 || a !== phi[i - 1] >= 0 || a !== phi[i + W] >= 0 || a !== phi[i - W] >= 0) { g[i] = 0; near[i] = i; }
        }
        for (let x = 0; x < W; x++) line(g, near, x, W, H);
        for (let y = 0; y < H; y++) line(g, near, y*W, 1, W);
        // 邊界點移到真正的邊線上，再從周圍的候選點挑最近的
        const px = new Float32Array(phi.length), py = new Float32Array(phi.length);
        for (let i = 0; i < phi.length; i++) if (near[i] === i) { let gx = phi[i + 1] - phi[i - 1], gy = phi[i + W] - phi[i - W]; const n = Math.hypot(gx, gy) || 1; px[i] = i % W - gx/n*phi[i]; py[i] = (i/W | 0) - gy/n*phi[i]; }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const i = y*W + x; let best = 1e9;
            for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const j = i + v*W + u; if (j < 0 || j >= near.length || near[j] < 0) continue; const s = near[j], d = Math.hypot(px[s] - x, py[s] - y); if (d < best) best = d; }
            g[i] = phi[i] >= 0 ? best : -best;
        }
        return g;
    }
    const field = a => { for (let n = 0; n < 1; n++) for (const gap of [1, W]) { const t = a.slice(); for (let i = gap; i < a.length - gap; i++) a[i] = (t[i - gap] + 2*t[i] + t[i + gap])/4; } return spread(spread(a.map(c => (c - .5)*1.6))); };
    // 先往外長 r 再縮回來：小於兩倍 r 的縫會補滿，內轉角變圓
    const close = (d, r) => { const g = spread(d.map(s => s + r)); for (let i = 0; i < g.length; i++) g[i] -= r; return g; };

    const paving = mask(['paving'], -.001, .026);
    const road = mask(['asphalt', 'parking'], -.03, .012), curb = mask(['curb'], .05, .14), grass = mask(['grass'], -.03, .03, () => {
        pen.lineWidth = .7/STEP; pen.strokeStyle = '#fff'; pen.beginPath(); pen.arc(-X0/STEP, -Z0/STEP, 72.35/STEP, 0, 7); pen.stroke();     // 車道內緣和草地之間原本有一圈細縫
    });
    const roadIn = field(road), pave = field(paving);
    const joint = close(field(paving.map((c, i) => Math.max(c, road[i], curb[i]))), .475/STEP), body = close(pave, R);
    // 圖的兩個顏色：R 離步道邊、G 離車道邊；中間值 128 是邊界，正負 1.27 公尺
    const pix = new Uint8Array(W*H*2), pack = d => Math.max(0, Math.min(255, Math.round(128 + d*STEP*100)));
    const S = new Float32Array(W*H), G = new Float32Array(W*H);
    for (let i = 0; i < S.length; i++) { S[i] = Math.max(-24, Math.min(24, Math.max(body[i], Math.min(joint[i], .9/STEP + pave[i])))); G[i] = Math.max(-24, Math.min(24, roadIn[i])); }
    // 距離圖抹勻一次，圓弧邊線才不會一格一格抖
    const smooth = a => { for (const gap of [1, W]) { const t = a.slice(); for (let i = 2*gap; i < a.length - 2*gap; i++) a[i] = (t[i - 2*gap] + t[i + 2*gap] + 4*(t[i - gap] + t[i + gap]) + 6*t[i])/16; } };
    smooth(S); smooth(G);
    for (let i = 0; i < S.length; i++) { const no = Math.max(grass[i], paving[i]) < .5; if (no) S[i] = Math.min(S[i], -1); pix[i*2] = pack(S[i]); pix[i*2 + 1] = no && G[i] < 0 ? 0 : pack(G[i]); }
    // 縮一半存檔
    const w = W/2, h = H/2, c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const q = c2.getContext('2d'), im = q.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y*2*W + x*2)*2, o = (y*w + x)*4; for (const n of [0, 1]) im.data[o + n] = Math.round((pix[i + n] + pix[i + 2 + n] + pix[i + W*2 + n] + pix[i + W*2 + 2 + n])/4); im.data[o + 2] = 0; im.data[o + 3] = 255; }
    q.putImageData(im, 0, 0);
    const cells = [], C = 16;
    for (let y = 0; y < H; y += C) for (let x = 0, from = -1; x <= W; x += C) {
        let used = false;
        if (x < W) for (let j = Math.max(0, y - 2); j <= Math.min(H - 1, y + C + 1) && !used; j++) for (let i = Math.max(0, x - 2); i <= Math.min(W - 1, x + C + 1); i++) { const n = (j*W + i)*2; if ((pix[n] > 124 && pix[n + 1] < 136) || (pix[n + 1] > 92 && pix[n + 1] < 136)) { used = true; break; } }
        if (used && from < 0) from = x; if (!used && from >= 0) { cells.push(from/C, x/C, y/C); from = -1; }
    }
    return {w, h, x:X0, z:Z0, step:STEP*2, cell:C*STEP, cells, png:c2.toDataURL('image/png')};
};
