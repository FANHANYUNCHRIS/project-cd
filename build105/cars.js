/* 車子（擁有者 2026-12-31：「兩台箱型車造型標一樣、一台大型休旅車、一台跑車、一台小型掀背車，參照他們的外型但是不要抄襲也不要牌子，車子移動輪胎要滾動」「機車只留一台大型重機」）。
   全部是用算式畫的：車身是一片一片連續的曲面（真的有輪拱、車窗、柱子、門縫、車燈），沒有任何廠牌、標誌、型號，水箱罩和車燈也是自己畫的樣子。
   用法：Cars105(T).suv → {parts:{材質:幾何}, wheel:{xs, zs, r, parts}}。車頭朝 +z、輪子貼地 y=0；輪子另外給，才能滾。 */
window.Cars105 = function (T) {
    const PI = Math.PI, E = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a)/(b - a))); return k*k*(3 - 2*k); }, seq = (n, f) => Array.from({length:n}, (_, i) => f(i)), lin = (a, b, n) => seq(n + 1, i => a + (b - a)*i/n);
    // 通過每一點、不會過頭的平滑曲線
    const curve = K => { const n = K.length, d = seq(n - 1, i => (K[i + 1][1] - K[i][1])/(K[i + 1][0] - K[i][0])), m = seq(n, i => !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1]*d[i] <= 0 ? 0 : 2*d[i - 1]*d[i]/(d[i - 1] + d[i]));
        return x => { if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (x - K[i][0])/h, u = 1 - t; return K[i][1]*(1 + 2*t)*u*u + m[i]*h*t*u*u + K[i + 1][1]*t*t*(3 - 2*t) - m[i + 1]*h*t*t*u; }; };
    function maker() {
        const bins = {}, add = (m, g) => { (bins[m] = bins[m] || []).push(g.index ? g.toNonIndexed() : g); };
        const o = {
            add,
            // 曲面：f(u, v) → [x, y, z]；flip＝把正面翻過來
            sheet(m, U, V, f, flip) {
                const P = [], I = [], w = V.length; for (const u of U) for (const v of V) P.push(...f(u, v));
                for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i*w + j, b = a + 1, c = a + w, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
                const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(m, g);
            },
            box: (m, w, h, d, x, y, z, rx = 0, ry = 0) => add(m, new T.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z)),
            ball: (m, a, b, c, x, y, z, rx = 0) => add(m, new T.SphereGeometry(1, 20, 14).scale(a, b, c).rotateX(rx).translate(x, y, z)),
            rod(m, p, q, r, r2 = r, n = 14) { const a = new T.Vector3(...p), b = new T.Vector3(...q), d = b.clone().sub(a); add(m, new T.CylinderGeometry(r2, r, d.length(), n).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate((p[0] + q[0])/2, (p[1] + q[1])/2, (p[2] + q[2])/2)); },
            pipe: (m, pts, r, n = 40) => add(m, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 12)),
            done() { const out = {}; for (const m in bins) { const L = bins[m], n = L.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n*3), N = new Float32Array(n*3); let i = 0; for (const g of L) { P.set(g.attributes.position.array, i); N.set(g.attributes.normal.array, i); i += g.attributes.position.array.length; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); out[m] = g; } return out; }
        };
        return o;
    }
    /* 一個輪子，軸心在原點、輪軸沿 x；兩面都有輪圈，左右共用 */
    function wheel(r, wide, spokes, rim = 'steel', plain) {
        const b = maker(), R = r*.7, w = wide/2, turn = (m, pts, n = 44) => b.add(m, new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n).rotateZ(-PI/2));
        turn('black', [[R, -w], [r*.86, -w*1.04], [r*.965, -w*.9], [r, -w*.62], [r, -w*.36], [r*.982, -w*.34], [r*.982, -w*.28], [r, -w*.26], [r, w*.26], [r*.982, w*.28], [r*.982, w*.34], [r, w*.36], [r, w*.62], [r*.965, w*.9], [r*.86, w*1.04], [R, w]]);
        turn('dark', [[0, .01], [R, .01]].map(p => [p[0], p[1]]), 28); turn('dark', [[R, -.01], [0, -.01]], 28);
        for (const s of [-1, 1]) {
            turn(rim, s > 0 ? [[R*.93, w*.2], [R*.93, w*.86], [R*1.03, w*1.02], [R*1.03, w*.9]] : [[R*1.03, -w*.9], [R*1.03, -w*1.02], [R*.93, -w*.86], [R*.93, -w*.2]]);
            if (plain) b.add(rim, new T.CylinderGeometry(R*.94, R*.94, .02, 28).rotateZ(PI/2).translate(s*w*.6, 0, 0));
            else b.add('grey', new T.CylinderGeometry(R*.62, R*.62, .02, 28).rotateZ(PI/2).translate(s*w*.3, 0, 0));
            for (let i = 0; i < spokes*2; i++) { const a = (Math.floor(i/2) + (i % 2 ? .19 : -.19)*1.0)/spokes*2*PI, q = plain ? .5 : .56; b.add(plain ? 'dark' : rim, new T.BoxGeometry(.022, R*q, plain ? .02 : R*.13).rotateX((i % 2 ? -1 : 1)*.10).translate(0, R*(plain ? .62 : .66), 0).rotateX(a).translate(s*(w*(plain ? .6 : .74)), 0, 0)); }
            b.add(rim, new T.CylinderGeometry(R*.24, R*.3, .05, 20).rotateZ(-s*PI/2).translate(s*w*.72, 0, 0)); b.add('dark', new T.CylinderGeometry(R*.12, R*.12, .012, 16).rotateZ(PI/2).translate(s*(w*.72 + .028), 0, 0));
        }
        return b.done();
    }
    /* 一台車。q：f 車頭、b 車尾、w 半寬、sill 車底、r 輪半徑、zs 前後輪、hood 車身上緣高度、roof 車頂線、taper 前後收窄、glassTo 側窗到哪裡 … */
    function car(q) {
        const b = maker(), {f, b:back, w, sill, r, paint} = q, mid = (f + back)/2, half = (f - back)/2, Ra = r + q.gap, S0 = curve(q.hood), T0 = curve(q.roof), zA = q.roof[q.roof.length - 1][0], zD = q.roof[0][0];
        const tt = z => (z - mid)/half, W = z => { const t = tt(z); return w*(1 - (t > 0 ? q.taper[0] : q.taper[1])*Math.abs(t)**q.round); };
        const under = z => sill + q.lift*Math.abs(tt(z))**7, low = z => { let y = under(z); for (const c of q.zs) { const d = Math.abs(z - c); if (d < Ra) y = Math.max(y, r + Math.sqrt(Ra*Ra - d*d)); } return y; };
        const crease = q.crease || .62;
        // 側面在 (y, z) 的外凸位置
        const skin = (y, z) => { const top = S0(z), k = Math.max(0, Math.min(1, (y - sill)/(top - sill))); let x = W(z)*(1 - .045*(1 - k)**2.2 - q.lean*E(crease, 1, k)) - .012*E(.3, .45, k)*E(.62, .5, k); for (const c of q.zs) { const d = Math.hypot(z - c, y - r) - Ra; if (d < .4) x += q.flare*Math.exp(-((Math.max(0, d)/.13)**2)); } return x; };
        // 車頭、車尾的弧度：俯看往外凸、側看上緣往後收
        const warp = (x, y, z) => { const t = tt(z), e = Math.abs(t)**8, s = Math.sign(t), k = (y - sill)/(S0(z) - sill), n = s > 0 ? q.nose : q.tail; return [x, y, z + s*e*(n[0]*(1 - (x/w)**2) - n[1]*Math.max(0, k - .45)**2*2 - n[2]*Math.max(0, .3 - k)**2*4)]; };
        const rc = q.edge, body = (z, v, side = 1) => {
            const top = S0(z), y0 = low(z), ys = top - rc; let x, y;
            if (v <= .6) { y = y0 + (ys - y0)*v/.6; x = skin(y, z); }
            else { const X = skin(ys, z); if (v <= .75) { const a = (v - .6)/.15*PI/2; x = X - rc*(1 - Math.cos(a)); y = ys + rc*Math.sin(a); } else { const k = (v - .75)/.25; x = (X - rc)*(1 - k); y = top + q.crown*(1 - (x/(X - rc))**2)*(1 - tt(z)**8); } }
            const p = warp(x, y, z); return [side*p[0], p[1], p[2]];
        };
        const Z = [...lin(back, back + .5, 12), ...lin(back + .5, f - .5, 34), ...lin(f - .5, f, 12), ...q.zs.flatMap(c => [...lin(-1, 1, 26).map(a => c + Ra*Math.sin(a*PI/2)), c - Ra - .0005, c + Ra + .0005]), zA, zD].sort((a, c) => a - c).filter((z, i, l) => !i || z - l[i - 1] > 1e-5);
        const Vs = [...lin(0, .6, 12), ...lin(.6, .75, 6).slice(1), ...lin(.75, 1, 6).slice(1)], both = fn => { fn(1); fn(-1); };
        const inside = z => z > zD + .04 && z < zA - .04;
        both(s => {
            b.sheet(paint, Z, Vs.filter(v => v <= .7501), (z, v) => body(z, v, s), s < 0);
            // 上面：引擎蓋、尾蓋用車色；車窗底下那一段是車內，用深色
            for (const [m, z0, z1] of [[paint, back, zD + .04], ['dark', zD + .04, zA - .04], [paint, zA - .04, f]]) { const zs = [z0, ...Z.filter(z => z > z0 + 1e-4 && z < z1 - 1e-4), z1]; if (z1 > z0) b.sheet(m, zs, Vs.filter(v => v >= .7499), (z, v) => body(z, v, s), s < 0); }
        });
        // 車頭、車尾的面
        const cap = (e, a, v, out = 0) => { const z = e > 0 ? f : back, p = body(z, v), x = a*p[0], y = p[1], r0 = warp(x, y, z); return [x, y, r0[2] + e*out]; };
        const A = lin(-1, 1, 24), yv = (e, y) => { const z = e > 0 ? f : back, y0 = low(z), ys = S0(z) - rc; return Math.max(0, Math.min(.6, (y - y0)/(ys - y0)*.6)); };
        for (const e of [1, -1]) b.sheet(paint, A, Vs.filter(v => v <= .7501), (a, v) => cap(e, a, v), e > 0);
        // 貼在車頭／車尾上的一塊：左右 x、上下 y，跟著弧面走
        const face = (m, e, x0, x1, y0, y1, out = .006, n = 10) => { const z = e > 0 ? f : back; b.sheet(m, lin(x0, x1, n), lin(y0, y1, 4), (x, y) => { const v = yv(e, y), X = body(z, v)[0]; return cap(e, x/X, v, out); }, e > 0); };
        const spot = (m, e, x, y, rad, out, r0 = 0) => { const z = e > 0 ? f : back; b.sheet(m, lin(0, 2*PI, 32), [r0, rad], (a, k) => { const Y = y + k*Math.sin(a), v = yv(e, Y), X = body(z, v)[0]; return cap(e, (x + k*Math.cos(a))/X, v, out); }, e < 0); };
        // 貼在側面的一塊：前後 z、上下 y（可以是跟著 z 變的函式）
        const side = (m, z0, z1, y0, y1, out = .005, n = 14) => { const g = v => typeof v === 'function' ? v : () => v, a = g(y0), c = g(y1); both(s => b.sheet(m, lin(z0, z1, n), lin(0, 1, 5), (z, k) => { const y = a(z) + (c(z) - a(z))*k, p = warp(skin(y, z) + out, y, z); return [s*p[0], p[1], p[2]]; }, s < 0)); };
        const line = (pts, wide = .011) => both(s => { for (let i = 0; i < pts.length - 1; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], L = Math.hypot(z1 - z0, y1 - y0), nz = -(y1 - y0)/L*wide/2, ny = (z1 - z0)/L*wide/2; b.sheet('dark', lin(0, 1, Math.max(2, Math.ceil(L/.08))), [-1, 1], (t, k) => { const z = z0 + (z1 - z0)*t + nz*k, y = y0 + (y1 - y0)*t + ny*k, p = warp(skin(y, z) + .003, y, z); return [s*p[0], p[1], p[2]]; }, (s < 0)); } });
        /* 車艙：側窗、柱子、車頂、前後擋風玻璃是同一片曲面分成幾塊 */
        const cab = (z, v, side = 1, out = 0) => {
            const s = S0(z) - .012, h = Math.max(.002, T0(z) - s), k = Math.min(q.pillar, h*.46), wb = Math.min(W(z), w*.985)*q.belt - (zD > back + .02 ? .10*E(zD + .7, zD, z) : 0), xt = wb - q.tumble*(h - k); let x, y;
            if (v <= .5) { const u = v/.5; y = s + (h - k)*u; x = wb - q.tumble*(h - k)*u - .012*u*u; }
            else if (v <= .7) { const a = (v - .5)/.2*PI/2; x = xt - .012 - k*(1 - Math.cos(a)); y = s + h - k + k*Math.sin(a); }
            else { const u = (v - .7)/.3; x = (xt - .012 - k)*(1 - u); y = s + h + .035*Math.min(1, h/.3)*(1 - (1 - u)**2); }
            const e = 1 - (x/wb)**2, L = q.lay; z += q.bow[0]*e*E(L[1] - .15, zA, z) - q.bow[1]*e*E(L[0] + .2, zD, z);
            if (out) { x += out*(v <= .5 ? 1 : v <= .7 ? .7 : 0); y += out*(v <= .5 ? .1 : 1); }
            return [side*x, y, z];
        };
        const G = (m, z0, z1, v0, v1, out = 0, n) => { const zs = lin(z0, z1, n || Math.max(3, Math.ceil((z1 - z0)/.07))), vs = lin(v0, v1, v1 > .69 && v0 < .69 ? 10 : 6); both(s => b.sheet(m, zs, vs, (z, v) => cab(z, v, s, out), s < 0)); };
        const [zC, zB] = q.lay, top = q.top || paint, zW = q.glassTo === undefined ? zD : q.glassTo;      // zC、zB＝車頂板的後緣、前緣
        G('glass', zB, zA, .7, 1); G(top, zC, zB, .7, 1); if (q.lay[0] > zD) G(q.rear || 'glass', zD, zC, .7, 1);
        G(top, zD, zA, .5, .7); G('glass', zW, zA, 0, .5); if (zW > zD) G(top, zD, zW, 0, .5);
        for (const [z0, z1] of q.posts) G('dark', z0, z1, 0, .5, .004, 3); G('dark', zW, zA, 0, .035, .005);
        if (q.shut) { const zs = z => z; b.sheet(top, A, lin(0, 1, 16), (a, v) => { const p = cab(zD, v*.999); return [a*p[0], p[1], zD - q.bow[1]*(1 - (a*p[0]/(w*q.belt))**2)]; }); }
        // 底盤、輪拱裡面
        b.box('dark', w*1.62, .05, half*2 - .8, 0, sill + .05, mid);
        for (const c of q.zs) both(s => { const xo = W(c) - .02, xi = xo - .34; b.sheet('dark', lin(-.2, PI + .2, 22), [xi, xo], (a, x) => [s*x, r + Ra*Math.sin(a), c + Ra*Math.cos(a)], s > 0); b.add('dark', new T.CylinderGeometry(Ra, Ra, .02, 28).rotateZ(PI/2).translate(s*xi, r, c)); });
        { const h = Math.min(S0(f), S0(back)) - sill - .16; b.box('dark', w*2 - .72, h, half*2 - .7, 0, sill + .05 + h/2, mid); }
        // 座椅、儀表板、方向盤
        const beltY = S0((zA + zD)/2), sd = q.drop || 0, seat = (x, z) => { b.box('matte', .46, .5, .12, x, beltY + .06 - sd, z, -.16); b.box('matte', .26, .16, .09, x, beltY + .4 - sd, z - .07, -.16); };
        for (const z of q.seats) for (const x of q.seatX || [-.38, .38]) seat(x, z); b.box('matte', w*1.45, .1, .34, 0, beltY + .01, zA - .5); b.add('black', new T.TorusGeometry(.17, .016, 8, 24).rotateX(-.4).translate(.38, beltY + .1, zA - .82));
        // 後視鏡
        const zm = zA - q.mirror, xm = W(zm)*q.belt; both(s => { b.ball(q.cap || paint, .085, .062, .055, s*(xm + .13), S0(zm) + .1, zm); b.box('glass', .13, .085, .01, s*(xm + .13), S0(zm) + .1, zm - .05); b.rod('dark', [s*(xm - .02), S0(zm) + .03, zm + .02], [s*(xm + .1), S0(zm) + .08, zm], .014); });
        // 貼在葉子板上緣的橢圓燈：z0、v0＝位置，a、c＝前後、上下多大
        const lamp = (m, z0, v0, a, c, out, r0 = 0, e0 = 0, e1 = 2*PI) => both(s => b.sheet(m, lin(e0, e1, 36), lin(r0, 1, r0 ? 2 : 5), (t, k) => { const p = body(z0 + a*k*Math.cos(t), v0 + c*k*Math.sin(t)); return [s*(p[0] + out*.6), p[1] + out, p[2] + out*.3]; }, s > 0));
        const shape = {b, face, spot, side, line, both, G, cab, skin, S:S0, W, low, paint, Ra, warp, sill, body, lamp};
        q.more(shape);
        // 門把
        for (const z of q.handles) side('dark', z, z + .17, y => S0(z) - q.grip, () => S0(z) - q.grip + .024, .012, 3);
        return {parts:b.done(), wheel:{xs:[-(W(q.zs[0]) - q.tyre/2 - .012), W(q.zs[0]) - q.tyre/2 - .012], zs:q.zs, r, parts:wheel(r, q.tyre, q.spokes, q.rim, q.plain)}};
    }
    const cladding = (s, zs, r, m, wide, out) => { for (const c of zs) s.both(k => s.b.sheet(m, lin(-.3, PI + .3, 28), [s.Ra - .004, s.Ra + wide], (a, d) => { const y = Math.max(s.sill + .015, r + d*Math.sin(a)), z = c + d*Math.cos(a), p = s.warp(s.skin(y, z) + out, y, z); return [k*p[0], p[1], p[2]]; }, k > 0)); };

    const R = {};
    /* 跑車：車尾溜下去、四個葉子板鼓起來；車燈是自己畫的直立膠囊加一條橫線 */
    R.sport = car({ f:2.24, b:-2.2, w:.94, sill:.17, lift:.1, r:.345, gap:.035, zs:[-1.24, 1.26], tyre:.27, spokes:5, paint:'silver', edge:.07, crown:.035, round:3.6, taper:[.22, .15], lean:.05, flare:.035, nose:[.2, .12, .14], tail:[.12, .06, .3],
        hood:[[-2.2, .8], [-1.75, .87], [-1.2, .86], [-.4, .8], [.5, .78], [1.0, .79], [1.35, .79], [1.8, .71], [2.24, .58]], roof:[[-1.86, .87], [-1.2, 1.1], [-.6, 1.25], [-.1, 1.3], [.22, 1.27], [.6, 1.08], [1.08, .79]], lay:[-.55, .2], glassTo:-1.12, pillar:.1, belt:.86, tumble:.32, bow:[.16, .1], posts:[[-.36, -.31]], seats:[-.36], drop:.16, mirror:.34, handles:[-.28], grip:.14,
        more(s) { const {b, face, side, line, both, lamp} = s;
            line([[.84, .3], [.9, .55], [.86, .74]]); line([[-.4, .3], [-.46, .55], [-.38, .76]]); line([[.84, .3], [-.4, .3]]); side('dark', -.86, .88, .17, .235, .012);
            lamp('dark', 1.86, .655, .2, .085, .005); lamp('steel', 1.86, .655, .2, .085, .008, .93); lamp('light', 1.86, .655, .13, .05, .010, .78); lamp('light', 1.86, .655, .13, .012, .010);
            face('dark', 1, -.5, .5, .2, .31, .008); for (const k of [-1, 1]) face('dark', 1, k*.56, k*.68, .22, .36, .008, 4);
            face('dark', -1, -.66, .66, .6, .7, .008); face('red', -1, -.64, .64, .645, .662, .014); face('dark', -1, -.6, .6, .2, .34, .008); for (const k of [-.3, .3]) b.rod('steel', [k, .27, -2.2], [k, .27, -2.34], .045, .05, 20);
            for (let i = 0; i < 5; i++) b.box('dark', .92 - i*.05, .012, .035, 0, .895 + i*.021, -1.86 + i*.09, -.26);       // 尾蓋的散熱縫
            b.box('dark', 1.15, .018, .16, 0, .885, -2.08, .05); }});
    /* 大型休旅車：高、方、長，三排座；水箱罩是橫格，尾燈是兩側直條 */
    R.suv = car({ f:2.52, b:-2.5, w:1.0, sill:.27, lift:.08, r:.41, gap:.055, zs:[-1.52, 1.54], tyre:.27, spokes:6, paint:'paint', edge:.05, crown:.03, round:6, taper:[.13, .08], lean:.03, flare:.018, nose:[.08, .05, .06], tail:[.05, .02, .05], crease:.8,
        hood:[[-2.5, 1.12], [-1.5, 1.12], [.6, 1.12], [1.3, 1.13], [2.1, 1.11], [2.52, 1.05]], roof:[[-2.48, 1.6], [-2.3, 1.76], [-1.6, 1.83], [-.4, 1.85], [.4, 1.81], [.76, 1.58], [1.24, 1.13]], lay:[-2.3, .38], glassTo:-2.2, shut:1, rear:'paint', pillar:.09, belt:.93, tumble:.17, bow:[.1, .03], posts:[[.08, .15], [-.98, -.9], [-1.78, -1.66]], seats:[.02, -.86, -1.6], mirror:.42, handles:[.2, -.84], grip:.12,
        more(s) { const {b, face, side, line, both} = s;
            line([[1.0, .42], [1.02, 1.06]]); line([[.11, .42], [.11, 1.08]]); line([[-.94, 1.08], [-.94, .66], [-1.05, .5], [-1.1, .42]]); line([[1.0, .42], [-1.1, .42]]);
            side('dark', -1.02, 1.04, .27, .4, .014); cladding(s, [-1.52, 1.54], .41, 'dark', .055, .012); side('steel', -1.0, 1.0, .405, .417, .017);
            face('dark', 1, -.52, .52, .55, .86, .01); for (let i = 0; i < 4; i++) face('steel', 1, -.49, .49, .585 + i*.07, .6 + i*.07, .018); face('dark', 1, -.7, .7, .3, .46, .01); face('steel', 1, -.4, .4, .29, .315, .02);
            for (const k of [-1, 1]) { const o = k > 0 ? [.56, .84] : [-.84, -.56]; face('dark', 1, ...o, .7, .86, .01, 6); face('light', 1, ...o, .825, .845, .016, 6); face('light', 1, ...(k > 0 ? [.6, .7] : [-.7, -.6]), .73, .8, .016, 4);
                face('red', -1, ...(k > 0 ? [.8, .88] : [-.88, -.8]), .62, 1.05, .012, 3); }
            both(j => { const at = z => { const p = s.cab(z, .6, j, .045); return p; }; b.pipe('steel', lin(-2.05, .2, 8).map(at), .016); for (const z of [-2.02, -.9, .16]) b.rod('steel', s.cab(z, .6, j), at(z), .016); });
            face('dark', -1, -.74, .74, .32, .5, .012); face('steel', -1, -.5, .5, .33, .36, .02); face('dark', -1, -.3, .3, .72, .84, .008); b.sheet('glass', lin(-.68, .68, 8), lin(1.2, 1.62, 5), (x, y) => { const k = (y - 1.13)/.6; return [x*(1 - k*.09), y, -2.5 - .03*(1 - x*x)  + .0*k - .012]; }); b.box('paint', 1.36, .035, .22, 0, 1.8, -2.5, -.05); }});
    /* 小型掀背車：短、方、輪子在四個角，白車頂；圓燈裡面是一條橫線 */
    R.mini = car({ f:1.88, b:-1.8, w:.87, sill:.2, lift:.07, r:.315, gap:.04, zs:[-1.2, 1.24], tyre:.21, spokes:4, paint:'slate', top:'white', cap:'white', edge:.06, crown:.035, round:5, taper:[.17, .13], lean:.04, flare:.02, nose:[.13, .07, .08], tail:[.08, .03, .06],
        hood:[[-1.8, .96], [-1.2, .97], [0, .95], [.8, .95], [1.3, .945], [1.65, .92], [1.88, .84]], roof:[[-1.75, 1.2], [-1.66, 1.38], [-1.45, 1.44], [-.6, 1.48], [.28, 1.46], [.56, 1.32], [.95, .95]], lay:[-1.6, .3], glassTo:-1.6, shut:1, rear:'white', pillar:.075, belt:.93, tumble:.17, bow:[.13, .04], posts:[[-.36, -.29]], seats:[-.18, -.98], mirror:.36, handles:[-.26], grip:.13,
        more(s) { const {b, face, spot, side, line} = s;
            line([[.82, .33], [.84, .9]]); line([[-.36, .33], [-.36, .92]]); line([[.82, .33], [-.36, .33]]); side('dark', -.84, .86, .2, .29, .012); cladding(s, [-1.2, 1.24], .315, 'dark', .042, .012);
            face('dark', 1, -.34, .34, .3, .52, .01); for (const y of [.36, .42, .48]) face('steel', 1, -.31, .31, y, y + .008, .016);
            for (const k of [-.56, .56]) { spot('dark', 1, k, .625, .118, .010); spot('steel', 1, k, .625, .13, .018, .112); face('light', 1, k - .085, k + .085, .612, .64, .02, 4); }
            for (const k of [-1, 1]) { const o = k > 0 ? [.56, .69] : [-.69, -.56]; face('dark', -1, ...o, .58, .8, .008, 4); face('red', -1, ...o, .6, .63, .014, 4); face('red', -1, ...o, .75, .78, .014, 4); }
            face('dark', -1, -.56, .56, .24, .38, .01); face('dark', -1, -.24, .24, .5, .6, .008); b.sheet('glass', lin(-.6, .6, 8), lin(1.0, 1.28, 4), (x, y) => [x*(1 - (y - 1)*.2), y, -1.75 - .04*(1 - (x/.8)**2) - .012]); b.box('white', 1.12, .03, .2, 0, 1.42, -1.75, -.06); }});
    /* 箱型車：兩台一模一樣，白色、方正，側面只有公司車用的素色 */
    R.van = car({ f:2.62, b:-2.6, w:.985, sill:.24, lift:.06, r:.35, gap:.05, zs:[-1.62, 1.62], tyre:.22, spokes:7, plain:true, paint:'white', edge:.04, crown:.03, round:8, taper:[.12, .03], lean:.015, flare:.006, nose:[.12, .1, .04], tail:[.015, 0, .02], crease:.85,
        hood:[[-2.6, 1.08], [1.2, 1.08], [1.9, 1.05], [2.3, .98], [2.62, .8]], roof:[[-2.59, 1.96], [-2.2, 2.0], [0, 2.02], [.85, 2.0], [1.25, 1.82], [2.12, 1.04]], lay:[-2.58, .92], glassTo:.42, shut:1, rear:'white', pillar:.09, belt:.985, tumble:.1, bow:[.14, .01], posts:[[1.36, 1.42]], seats:[.62], mirror:.55, handles:[.5, -.02], grip:.16,
        more(s) { const {b, face, side, line, both, G} = s;
            line([[1.2, .36], [1.24, .6], [1.24, 1.06]]); line([[.4, .36], [.4, 1.07]]); line([[-.78, .36], [-.78, 1.07]]); line([[1.2, .36], [-.78, .36]]); G('dark', .394, .406, 0, .5, .004, 2); G('dark', -.786, -.774, 0, .5, .004, 2);
            side('dark', -1.2, 1.2, .24, .34, .012); cladding(s, [-1.62, 1.62], .35, 'dark', .03, .008); side('dark', -2.5, .36, .98, 1.0, .008); face('dark', 1, -.86, .86, .24, .42, .012); face('dark', 1, -.5, .5, .5, .6, .01); face('steel', 1, -.48, .48, .545, .555, .016);
            for (const k of [-1, 1]) { const o = k > 0 ? [.56, .82] : [-.82, -.56]; face('dark', 1, ...o, .58, .74, .01, 6); face('light', 1, ...o, .70, .72, .016, 6); face('light', 1, ...(k > 0 ? [.62, .72] : [-.72, -.62]), .61, .67, .016, 4); face('red', -1, ...(k > 0 ? [.87, .94] : [-.94, -.87]), .62, .98, .01, 3); b.box('steel', .03, .16, .03, k*.07, 1.12, -2.64); }
            face('dark', -1, -.92, .92, .26, .4, .014); b.box('dark', .012, 1.5, .012, 0, 1.2, -2.622); for (const k of [-1, 1]) b.sheet('glass', lin(k*.45 - .32, k*.45 + .32, 4), lin(1.3, 1.72, 3), (x, y) => [x*(1 - (y - 1.3)*.05), y, -2.625]); }});

    /* 大型重機：自己設計的街車。並列雙缸、雙前叉、左右各一支排氣管；用側柱停著，所以微微往左倒 */
    R.moto = (() => {
        const b = maker(), F = .76, B = -.74, r = .315, steer = [0, .98, .44], axle = [0, r, F];
        for (const [z, wide] of [[F, .13], [B, .2]]) { const w = wheel(r, wide, 5, 'dark'); for (const m in w) b.add(m, w[m].clone().translate(0, r, z)); for (const s of [-1, 1]) { b.add('steel', new T.TorusGeometry(.13, .018, 8, 32).scale(1, 1, .3).rotateY(PI/2).translate(s*(wide/2 + .012), r, z)); } }
        b.both = fn => { fn(1); fn(-1); };
        b.both(s => { b.rod('steel', [s*.1, r, F], [s*.1, .72, .565], .024); b.rod('dark', [s*.1, .62, .615], [s*.1, 1.0, .43], .033); b.box('dark', .05, .12, .07, s*.1, r + .01, F - .01, .4); b.box('black', .035, .13, .06, s*.075, r + .1, F - .1, .5);
            b.pipe('dark', [[s*.03, .95, .42], [s*.17, .78, .26], [s*.17, .55, .02], [s*.12, .43, -.2]], .022); b.rod('dark', [s*.12, .43, -.2], [s*.12, r, B], .034, .026); b.pipe('dark', [[s*.14, .7, .02], [s*.12, .72, -.34], [s*.06, .8, -.78]], .016);
            b.pipe('steel', [[s*.07, .56, .3], [s*.12, .38, .36], [s*.12, .2, .2], [s*.14, .19, -.15], [s*.19, .27, -.42]], .024); b.rod('black', [s*.19, .27, -.4], [s*.23, .41, -.88], .045, .058, 20); b.rod('steel', [s*.23, .41, -.88], [s*.232, .417, -.905], .05, .045, 20);
            b.rod('black', [s*.02, 1.06, .42], [s*.3, 1.09, .3], .014); b.rod('black', [s*.27, 1.087, .313], [s*.4, 1.08, .25], .02); b.rod('dark', [s*.28, 1.09, .33], [s*.41, 1.09, .3], .006); b.rod('dark', [s*.26, 1.09, .32], [s*.33, 1.25, .33], .007); b.ball('black', .075, .042, .02, s*.34, 1.27, .32);
            b.rod('black', [s*.12, .34, -.12], [s*.25, .34, -.12], .014); b.box('steel', .1, .1, .012, s*.075, .62, .37);
            b.box('dark', .012, .16, .26, s*.155, .68, -.12); b.ball('light', .012, .016, .03, s*.2, .82, .47); b.ball('light', .012, .016, .03, s*.14, .74, -.8); });
        b.box('dark', .3, .3, .46, 0, .42, .08); b.add('grey', new T.CylinderGeometry(.13, .13, .36, 24).rotateZ(PI/2).translate(0, .38, -.02)); b.add('steel', new T.CylinderGeometry(.085, .085, .38, 24).rotateZ(PI/2).translate(0, .38, -.02)); for (let i = 0; i < 6; i++) b.box('grey', .33, .016, .24, 0, .5 + i*.032, .2, -.14); b.box('dark', .3, .07, .26, 0, .72, .17, -.14);
        b.box('dark', .3, .28, .04, 0, .5, .42, -.12); for (let i = 0; i < 7; i++) b.box('black', .28, .008, .012, 0, .39 + i*.036, .445 - i*.004);     // 水箱
        // 油箱：中間胖、兩側凹進去夾膝蓋
        const wide = curve([[-.2, .07], [-.05, .115], [.12, .17], [.3, .165], [.42, .09]]), top = curve([[-.2, .8], [0, .93], [.18, 1.0], [.32, .99], [.42, .92]]); b.both(s => b.sheet('white', lin(-.2, .42, 22), lin(0, PI/2, 12), (z, a) => [s*wide(z)*Math.cos(a)**.7, .72 + (top(z) - .72)*Math.sin(a)**.8, z], s < 0)); b.sheet('dark', lin(-.2, .4, 14), [-1, 1], (z, k) => [k*.022, top(z) + .003, z], false); b.add('steel', new T.CylinderGeometry(.035, .035, .012, 20).translate(0, 1.004, .19));
        const sw = curve([[-.72, .07], [-.45, .13], [-.2, .11], [-.1, .08]]), sy = curve([[-.72, .9], [-.52, .87], [-.32, .8], [-.1, .85]]); b.both(s => b.sheet('matte', lin(-.72, -.1, 20), lin(0, PI/2, 8), (z, a) => [s*sw(z)*Math.cos(a)**.5, sy(z) - .085 + .085*Math.sin(a)**.6, z], s < 0));
        b.box('white', .17, .05, .34, 0, .82, -.7, .22); b.box('red', .13, .025, .012, 0, .855, -.875); b.box('dark', .15, .012, .36, 0, .66, -.84, -.5); b.box('dark', .16, .02, .3, 0, .655, F - .02, 0); b.sheet('white', lin(.35, 2.5, 16), [-.075, .075], (a, x) => [x, r + (r + .03)*Math.sin(a), F + (r + .03)*Math.cos(a)], false); b.sheet('dark', lin(.35, 2.5, 16), [-.075, .075], (a, x) => [x, r + (r + .025)*Math.sin(a), F + (r + .025)*Math.cos(a)], true);
        b.add('dark', new T.CylinderGeometry(.09, .055, .1, 28).rotateX(PI/2).translate(0, .9, .61)); b.add('light', new T.CylinderGeometry(.08, .08, .012, 28).rotateX(PI/2).translate(0, .9, .662)); b.add('steel', new T.TorusGeometry(.088, .009, 8, 32).translate(0, .9, .662)); b.box('black', .15, .09, .02, 0, 1.08, .47, -.7); b.box('dark', .2, .04, .12, 0, 1.03, .42);
        b.rod('black', [.13, .34, -.05], [.27, .035, -.02], .013); b.box('black', .07, .012, .05, .28, .03, -.02);
        return {parts:b.done()};
    })();
    return R;
};
