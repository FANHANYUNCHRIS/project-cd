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
    function wheel(r, wide, spokes, rim = 'steel', plain, truck) {
        const b = maker(), R = r*(truck ? .61 : .7), w = wide/2, turn = (m, pts, n = truck ? 24 : 44) => b.add(m, new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n).rotateZ(-PI/2));
        if (truck) turn('black', [[R,-w],[r*.91,-w],[r,-w*.69],[r,w*.69],[r*.91,w],[R,w]],32);
        else turn('black', [[R, -w], [r*.86, -w*1.04], [r*.965, -w*.9], [r, -w*.62], [r, -w*.36], [r*.982, -w*.34], [r*.982, -w*.28], [r, -w*.26], [r, w*.26], [r*.982, w*.28], [r*.982, w*.34], [r, w*.36], [r, w*.62], [r*.965, w*.9], [r*.86, w*1.04], [R, w]]);
        turn('dark', [[0, .01], [R, .01]].map(p => [p[0], p[1]]), 28); turn('dark', [[R, -.01], [0, -.01]], 28);
        for (const s of [-1, 1]) {
            turn(rim, s > 0 ? [[R*.93, w*.2], [R*.93, w*.86], [R*1.03, w*1.02], [R*1.03, w*.9]] : [[R*1.03, -w*.9], [R*1.03, -w*1.02], [R*.93, -w*.86], [R*.93, -w*.2]]);
            if (truck) {
                turn('grey', [[R*.94,w*.74],[R*.68,w*.52],[R*.39,w*.88],[0,w*.88]].map(([r,x])=>[r,s*x]));
                for(let i=0;i<6;i++) {
                    const a=i*PI/3;
                    for(const [radius,size,depth,m] of [[.73,.032,.67,'black'],[.37,.014,.94,'steel']]){
                        const y=R*radius*Math.cos(a), z=R*radius*Math.sin(a);
                        b.rod(m,[s*w*(depth-.23),y,z],[s*w*depth,y,z],size,size,8);
                    }
                }
                b.rod('steel',[s*.07,0,0],[s*.119,0,0],.064,.053,12);
                continue;
            }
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

    // 三種平頭貨車共用底盤。首次派車才製作，輪胎和後門獨立活動，懸吊只帶動車身。
    let tire, paint, glazing;
    const lamps = {value:new T.Vector3()};
    R.freight = function (kind, sky) {
        const b = maker(), {sheet, box:B, add} = b, group = new T.Group(), doors = [];
        const dry = kind === 'goods', food = kind === 'food', rear = -1.44, front = 1.98, r = .365;
        const both = fn => { for (const s of [-1, 1]) fn(s); };
        const bar = (m,p,q,w=.016) => b.rod(m,p,q,w,w,8);
        const wire = (m,pts,w) => pts.slice(1).forEach((p,i)=>bar(m,pts[i],p,w));
        // 圓角鈑件，以分段立方體各頂點到內盒最近點的方向展開。
        function panel(m,w,h,d,x,y,z,a=.035,rx=0) {
            const g = new T.BoxGeometry(w,h,d,5,5,5), p=g.attributes.position, n=g.attributes.normal;
            const v=new T.Vector3(), c=new T.Vector3();
            const corner=(x,l)=>Math.sign(x)*(l/2-a);
            const bevel=(x,l)=>Math.sign(x)*Math.max(0,2*Math.abs(x)/l-.2);
            for(let i=0;i<p.count;i++){
                v.fromBufferAttribute(p,i);
                c.set(corner(v.x,w),corner(v.y,h),corner(v.z,d));
                v.set(bevel(v.x,w),bevel(v.y,h),bevel(v.z,d)).normalize();
                n.setXYZ(i,v.x,v.y,v.z); c.addScaledVector(v,a); p.setXYZ(i,c.x,c.y,c.z);
            }
            add(m,g.rotateX(rx).translate(x,y,z));
        }
        // 車頭橫斷面連續收角，玻璃與柱子沿相同的傾角、弧度接合。
        const nose=(x,y)=>2.975-.085*x*x-.20*Math.max(0,y-1.26);
        const edge=y=>.952-.057*Math.max(0,y-1.26);
        const face=(m,x0,x1,y0,y1,d=0)=>sheet(m,lin(x0,x1,12),[y0,y1],(x,y)=>[x,y,nose(x,y)+d],true);
        face('white',-.82,.82,.52,1.26);
        face('black',-.82,.82,1.26,1.345);
        face('glass',-.82,.82,1.345,2.095);
        face('black',-.82,.82,2.095,2.14);
        panel('white',1.851,.146,1.527,0,2.17,2.015,.069);
        B('white',1.84,1.42,.075,0,1.43,1.33);
        B('dark',1.74,.92,.05,0,1.61,1.39);
        B('dark',1.74,.18,1.32,0,.89,2);
        B('dark',1.79,.08,1.32,0,2.084,1.998);
        B('dark',.268,.081,.047,0,1.982,2.648);
        bar('black',[0,1.982,2.648],[0,2.092,2.709],.015);
        panel('dark',1.77,.22,.42,0,1.215,2.635,.07);
        panel('white',1.94,.305,.48,0,.49,2.832,.075);
        // 引擎檢修蓋與弧形飾條沿著前圍折線，兩側轉角包住燈組。
        face('grey',-.81,.81,1.196,1.206,.005);
        face('white',-.80,.80,1.206,1.255,.009);
        face('dark',-.83,.83,.637,.657,.014);
        face('black',-.56,.56,.665,1.045,.012);
        for(const y of [.715,.795,.875,.955]) face('dark',-.55,.55,y,y+.035,.023);
        face('steel',-.565,.565,1.01,1.05,.025);
        panel('black',1.12,.155,.062,0,.493,3.057,.028);
        for(const y of [.46,.508]) B('grey',1.065,.012,.019,0,y,3.087);
        B('plate',.38,.15,.026,0,.505,3.088);
        B('dark',1.79,.058,.27,0,.339,2.89);
        both(s=>{
            const X=y=>s*edge(y), end=y=>nose(.82,y)-.125;
            sheet('white',[.54,1.26,2.14],lin(0,PI/2,7),(y,a)=>[s*(.82+(edge(y)-.82)*Math.sin(a)),y,end(y)+.125*Math.cos(a)],s<0);
            const side=(m,y0,y1,l,u,off=0)=>sheet(m,[y0,y1],[0,1],(y,t)=>[X(y)+s*off,y,typeof (t?u:l)==='function'?(t?u:l)(y):(t?u:l)],s<0);
            side('white',1.26,2.14,1.31,1.51);
            side('white',2.055,2.14,1.51,end);
            side('white',1.26,2.055,y=>end(y)-.085,end);
            side('glass',1.26,2.055,1.51,y=>end(y)-.085);
            side('black',1.26,2.055,2.358,2.397,.003);
            side('black',1.26,2.055,1.49,1.535,.003);
            side('black',1.26,2.055,y=>end(y)-.103,y=>end(y)-.066,.003);
            side('black',2.028,2.063,1.51,y=>end(y)-.075,.004);
            side('black',1.26,1.305,1.5,y=>end(y)-.08,.004);
            const arc=lin(0,PI,28), arch=(a,R)=>[r+R*Math.sin(a),front+R*Math.cos(a)];
            sheet('white',[1.31,front-.445,...arc.slice().reverse().map(a=>arch(a,.444)[1]),front+.445,end(1)], [0,1],(z,t)=>[s*.952,t?1.26:Math.max(.54,r+Math.sqrt(Math.max(0,.444**2-(z-front)**2))),z],s<0);
            sheet('dark',arc,[.405,.452],(a,R)=>[s*.96,...arch(a,R)],s>0);
            sheet('black',arc,[.55,.96],(a,x)=>[s*x,...arch(a,.407)],s<0);
            wire('dark',[[1.42,2.12],[1.42,.58],[1.53,.58],...arc.slice().reverse().map(a=>arch(a,.48).reverse()).filter(p=>p[1]>.57),[2.45,.57],[2.72,.57],[2.72,1.25]].map(([z,y])=>[X(y),y,z]),.007);
            // 門板壓線、下窗台與前角燈
            side('dark',1.245,1.264,1.49,2.716,.005);
            side('grey',.939,.95,1.45,2.697,.004);
            for(let i=0;i<3;i++) B('dark',.015,.029,.102,s*(.918+i*.0035),1.935-i*.061,1.419);
            B('black',.038,.066,.21,s*.965,1.13,1.65);
            B('steel',.043,.023,.16,s*.977,1.14,1.65);
            B('dark',.35,.09,.39,s*.80,.37,2.55);
            B('dark',.071,.212,.216,s*.805,.481,2.555);
            B('steel',.33,.02,.34,s*.82,.42,2.55);
            // 鏡架、鏡殼、座椅與頭枕
            wire('black',[[s*.94,1.38,2.61],[s*1.11,1.42,2.67],[s*1.11,1.98,2.62],[s*.91,2.02,2.51]],.019);
            panel('black',.18,.315,.096,s*1.113,1.72,2.63,.042);
            B('steel',.142,.268,.012,s*1.113,1.72,2.58);
            panel('seat',.55,.63,.16,s*.46,1.32,1.73,.07,.13);
            panel('seat',.32,.195,.14,s*.46,1.737,1.686,.052);
            B('seat',.52,.11,.54,s*.46,1.02,1.98);
            const wiper=(x,y,d)=>[x,y,nose(x,y)+d];
            bar('black',wiper(s*.43-.19,1.295,.022),wiper(s*.43+.04,1.422,.036),.012);
            bar('black',wiper(s*.43-.27,1.38,.034),wiper(s*.43+.32,1.46,.034),.014);
            const lens=(m,a,c,y,h,d)=>face(m,s*a,s*c,y,y+h,d);
            lens('black',.592,.865,.666,.345,.021);
            lens('steel',.607,.85,.682,.294,.028);
            lens('light',.624,.831,.778,.15,.036);
            lens('orange',.62,.84,.699,.057,.04);
            lens('white',.616,.84,.94,.025,.04);
            panel('dark',.238,.119,.043,s*.74,.482,3.06,.02);
            B('steel',.152,.058,.02,s*.74,.483,3.081);
            for(let i=0;i<6;i++) lens('steel',.631+i*.033,.636+i*.033,.783,.142,.039);
            side('grey',1.198,1.207,1.425,2.725,.004);
            B('orange',.033,.053,.113,s*.952,1.118,2.627);
            for(let i=0;i<4;i++) B('black',.015,.011,.29,s*(.91+.022*i),.433,2.55);
            // 大樑、板簧、油箱護欄、後雙胎輪罩
            B('dark',.14,.22,5.42,s*.49,.61,-.11);
            B('black',.102,.075,1.46,s*.51,.474,rear);
            sheet('dark',lin(0,PI,22),[.52,.998],(a,x)=>[s*x,r+.448*Math.sin(a),rear+.47*Math.cos(a)],s>0);
            sheet('dark',lin(0,PI,22),[.414,.46],(a,R)=>[s*.997,r+R*Math.sin(a),rear+(R+.02)*Math.cos(a)],s>0);
            B('black',.447,.32,.038,s*.77,.296,rear-.47);
            panel('steel',.36,.37,1.08,s*.701,.56,.26,.08);
            for(const z of [-.075,.585]) B('dark',.38,.39,.043,s*.699,.56,z);
            for(const z of [-.73,1.04]) B('dark',.06,.45,.056,s*.916,.609,z);
            for(const y of [.395,.611]) B('steel',.06,.09,2.04,s*.942,y,.16);
            for(const z of [-.76,1.08]) B('amber',.02,.045,.121,s*.98,.615,z);
        });
        for(const z of [front,rear]) bar('dark',[-.84,r,z],[.84,r,z],.081);
        bar('black',[.457,1.05,2.52],[.457,1.42,2.341],.048);
        add('black',new T.TorusGeometry(.181,.019,6,24).rotateX(-1.02).translate(.457,1.42,2.341));
        B('dark',.356,.034,.06,.457,1.42,2.341);
        const tail=food?-2.72:-2.94;
        B('dark',1.91,.123,1.18-tail,0,.787,(1.18+tail)/2);
        B('steel',1.94,.126,.125,0,.362,tail-.047);
        B('plate',.38,.158,.02,0,.594,tail-.066);
        B('black',1.76,.215,.12,0,.586,tail);
        both(s=>{
            B('dark',.1,.4,.13,s*.54,.52,tail+.07);
            B('red',.23,.111,.03,s*.632,.594,tail-.07);
            B('amber',.085,.111,.03,s*.803,.594,tail-.071);
            B('reverse',.062,.103,.03,s*.48,.594,tail-.071);
        });
        if(dry){
            // 保溫廂保留內壁與空腔，鉸鏈軸在外側，開門不掃過貨物。
            B('white',2,.086,4.12,0,2.853,-.88);
            B('grey',1.99,.09,4.12,0,.885,-.88);
            B('white',1.98,1.91,.088,0,1.87,1.134);
            B('grey',1.82,.021,3.95,0,2.799,-.911);
            B('dark',1.828,.018,4.01,0,.939,-.914);
            for(const s of [-1,1]){
                B('liner',.019,1.83,3.98,s*.905,1.865,-.91);
                for(const y of [1.163,1.929]) B('grey',.028,.054,3.957,s*.89,y,-.9);

            }
            panel('white',1.48,.455,.57,0,2.594,1.43,.087);
            B('dark',1.17,.265,.035,0,2.59,1.708);
            for(let i=0;i<6;i++) B('steel',1.17,.018,.03,0,2.486+i*.043,1.732);
            for(let i=0;i<3;i++){
                const x=(i-1)*.54;
                B('liner',.5,.36,.64,x,1.126,-2.49);
                B('grey',.078,.36,.65,x,1.113,-2.49);
                B('white',.46,.28,.55,x,1.433,-2.47);
                B('grey',.48,.038,.57,x,1.56,-2.47);
            }
            both(s=>{
                B('white',.085,1.94,4.09,s*.957,1.87,-.88);
                for(const y of [.905,2.854]){
                    B('steel',.114,.094,4.155,s*.957,y,-.88);
                    B('grey',.017,.019,4.15,s*1.01,y-.027,-.88);
                    for(let i=0;i<24;i++) B('dark',.013,.015,.015,s*1.016,y+.014,1.1-i*.172);
                }
                for(const z of [-2.909,1.139]) B('steel',.12,1.93,.093,s*.955,1.87,z);
                B('amber',.023,.048,.12,s*1.021,2.85,1.074);
                B('red',.067,.042,.033,s*.91,2.857,-2.97);
                const d=maker(), box=(m,x,y,w,h,z=.027,t=.024)=>d.box(m,w,h,t,s*x,y,-2.98-z);
                box('dark',.467,1.878,.93,1.87,-.036,.075);
                box('white',.467,1.878,.887,1.824,-.013,.043);
                for(const y of [1.155,1.89,2.58]){
                    box('steel',.826,y,.241,.073);
                    box('grey',.82,y,.154,.028,.044);
                    d.rod('grey',[s*.944,y-.065,-2.991],[s*.944,y+.065,-2.991],.028);
                }
                for(const x of [.148,.644]){
                    d.rod('grey',[s*x,.987,-3.028],[s*x,2.766,-3.028],.018);
                    for(const y of [1.03,1.57,2.22,2.731]) box('steel',x,y,.075,.078,.047,.058);
                    box('dark',x+.091,1.446,.213,.042,.084);
                    box('grey',x+.165,1.446,.049,.096,.085);
                }
                box('reflect',.457,1.032,.591,.042,.017);
                doors.push([s,d.done()]);
            });
        } else if(food){
            panel('steel',1.935,1.507,3.79,0,1.589,-.714,.235);
            for(const z of [-2.32,-.69,.91]){
                B('dark',1.664,.048,.09,0,2.336,z);
                both(s=>B('grey',.06,1.174,.083,s*.963,1.587,z));
            }
            for(const z of [-1.497,.103]){
                panel('grey',1.52,.125,1.47,0,2.356,z,.052);
                panel('steel',1.425,.072,1.36,0,2.433,z,.034);
                both(s=>B('grey',.109,.099,.231,s*.742,2.375,z));
            }
            panel('grey',1.774,1.292,.184,0,1.547,-2.596,.088);
            B('steel',1.546,1.082,.08,0,1.547,-2.664);
            both(s=>{
                for(const z of [-1.497,.103]){
                    wire('dark',[[s*.51,2.46,z-.116],[s*.51,2.526,z-.116],[s*.51,2.526,z+.116],[s*.51,2.46,z+.116]],.015);
                    for(const y of [1.068,2.074]) B('grey',.029,.036,1.48,s*.962,y,z);
                    B('grey',.132,.138,.182,s*.87,2.272,z);
                    bar('dark',[s*.934,2.27,z-.044],[s*.934,2.166,z+.047],.021);
                }
                B('green',.02,.091,3.443,s*.984,1.714,-.714);
                B('dark',.105,1.455,.156,s*.847,1.539,-2.722);
                B('steel',.059,1.161,.071,s*.842,1.495,-2.807);
                bar('dark',[s*.69,.59,-2.674],[s*.69,1.426,-2.87],.048);
                bar('steel',[s*.69,1.415,-2.87],[s*.69,1.84,-2.947],.029);
                B('red',.121,.07,.042,s*.842,2.19,-2.821);
            });
            B('grey',1.552,.969,.083,0,1.347,-2.827);
            for(let i=0;i<9;i++) B('steel',1.483,.041,.043,0,.936+i*.103,-2.882);
            B('green',1.51,.089,.048,0,1.713,-2.889);
        } else {
            panel('white',1.95,1.725,2.85,0,1.69,-.264,.243);
            // 裝料斗側板依序繞過上樞軸、液壓缸、下方料唇。
            const cheek=[[-1.52,.86],[-1.7,2.49],[-2.045,2.485],[-2.51,2.08],[-2.69,1.77],[-2.93,1.07],[-2.862,.809]];
            panel('grey',1.91,.48,.839,0,2.23,-2.021,.159,.32);
            B('dark',1.74,1.36,.18,0,1.549,-1.896,.24);
            B('grey',1.69,.59,.146,0,1.784,-2.211,.39);
            B('steel',1.67,.084,.19,0,1.517,-2.354,.39);
            for(let i=-2;i<=2;i++) B('dark',.053,.506,.088,i*.305,1.814,-2.301,.39);
            bar('grey',[-.85,2.06,-2.189],[.85,2.06,-2.189],.065);
            for(const s of [-1,1]){
                bar('dark',[s*.687,2.27,-2.37],[s*.687,1.85,-2.47],.07);
                bar('steel',[s*.687,1.85,-2.47],[s*.687,1.54,-2.406],.038);
                wire('grey',[[s*1.014,1.012,-1.733],[s*1.014,1.012,-2.717],[s*1.014,1.773,-2.482],[s*1.014,2.218,-2.181]],.028);
                B('dark',.047,.251,.136,s*1.023,1.31,-2.547);
                for(let i=0;i<3;i++) bar(i===0?'red':'steel',[s*1.04,1.39-i*.076,-2.547],[s*1.056,1.39-i*.076,-2.547],.024);
            }
            B('dark',1.71,.091,.955,0,.943,-2.39,.19);
            B('steel',1.81,.139,.142,0,1.046,-2.85);
            B('dark',1.226,.111,.103,0,1.217,-2.926);
            both(s=>{
                for(const z of [-1.46,-.66,.144,.947]){
                    B('grey',.081,1.363,.091,s*.968,1.674,z);
                    B('white',.076,1.319,.067,s*.979,1.687,z);
                }
                for(const y of [1.015,2.336]) B('steel',.064,.089,2.624,s*.962,y,-.253);
                const g=new T.ExtrudeGeometry(new T.Shape(cheek.map(([z,y])=>new T.Vector2(-z,y))),{depth:.126,bevelThickness:.026,bevelSize:.026,bevelSegments:2});
                add('white',g.rotateY(PI/2).translate(s*.922-.063,0,0));
                bar('dark',[s*1.018,1.278,-1.028],[s*1.018,1.876,-1.688],.066);
                bar('steel',[s*1.018,1.876,-1.688],[s*1.018,2.345,-2.204],.037);
                for(const [y,z] of [[1.278,-1.028],[2.345,-2.204],[2.37,-1.845]]) bar('grey',[s*.94,y,z],[s*1.066,y,z],.089);
                for(let i=0;i<6;i++) B(i%2?'reflect':'white',.014,.063,.391,s*1.001,1.026,.786-i*.399);
                B('dark',.444,.066,.363,s*.748,.698,-2.906);
                for(let i=0;i<6;i++) B('steel',.032,.021,.341,s*(.563+i*.071),.739,-2.898);
                wire('steel',[[s*.976,1.056,-2.895],[s*.976,1.16,-3.018],[s*.976,1.842,-2.807],[s*.976,1.879,-2.582]],.025);
                B('dark',.111,.34,.087,s*.917,1.603,-2.779,.33);
                B('red',.091,.139,.037,s*.917,1.583,-2.845,.33);
                bar('dark',[s*.67,2.404,-1.902],[s*.67,2.503,-1.902],.092);
                bar('amber',[s*.67,2.503,-1.902],[s*.67,2.616,-1.902],.075);
                bar('grey',[s*.445,.864,-2.924],[s*.445,1.217,-2.941],.047);
                for(let i=0;i<4;i++) B('steel',.066,.089,.065,s*(.086+.134*i),1.286,-2.926);
            });
        }
        // 以頂點顏色和材質參數合批，車燈只改自發光，無額外光源。
        const colors={white:0xf0f2f3,grey:0x838b94,steel:0xbec6cc,dark:0x393f47,black:0x15171b,seat:0x515760,plate:0xeaeae8,
            reverse:0xe1e7ed,light:0xf5faff,orange:0xe08327,amber:0xff971c,red:0xce1422,reflect:0xe53629,green:0x20805a,liner:0xabb3b8};
        // 每次僅派一輛，三車共用外漆與燈號。finish.z 分辨漆面、頭燈、尾燈、倒車燈與示寬燈。
        if (!paint) {
            paint=new T.MeshPhysicalMaterial({vertexColors:true,clearcoat:.85,clearcoatRoughness:.19,side:T.DoubleSide,envMap:sky?.envMap || null});
            paint.onBeforeCompile=shader=>{
                shader.uniforms.signal=lamps;
                shader.vertexShader='attribute vec3 finish; varying vec3 coat;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=finish;');
                shader.fragmentShader='varying vec3 coat; uniform vec3 signal;\n'+shader.fragmentShader
                    .replace('#include <roughnessmap_fragment>','float roughnessFactor=coat.x;')
                    .replace('#include <metalnessmap_fragment>','float metalnessFactor=coat.y;')
                    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
                        #ifdef USE_CLEARCOAT
                        if (coat.z < -0.5) {
                            material.specularColor=vec3(0.0);
                            material.specularF90=0.0;
                        } else material.clearcoat=0.0;
                        #endif`)
                    .replace('#include <emissivemap_fragment>',`
                        float lamp = floor(coat.z + 0.5);
                        float glow = lamp == 1.0 ? 3.2*signal.x :
                            lamp == 2.0 ? .12+.42*signal.x+2.4*signal.y :
                            lamp == 3.0 ? 2.3*signal.z :
                            lamp == 4.0 ? .16+signal.x : 0.0;
                        totalEmissiveRadiance=diffuseColor.rgb*glow;`);
            };
            glazing=new T.MeshStandardMaterial({color:0x344452,transparent:true,opacity:.62,roughness:.14,side:T.DoubleSide,depthWrite:false,envMap:sky?.envMap || null});
            glazing.forceSinglePass=true;
        }
        const mat=paint;
        function batch(parts) {
            const g=new T.BufferGeometry(), count=Object.values(parts).reduce((n,v)=>n+v.attributes.position.count,0);
            for(const key of ['position','normal','color','finish']) g.setAttribute(key,new T.BufferAttribute(new Float32Array(count*3),3));
            let i=0;
            for(const [key,v] of Object.entries(parts)){
                const col=new T.Color(colors[key]), metal=key==='steel'||key==='grey', glow=({white:-1,light:1,red:2,reverse:3,amber:4})[key]||0;
                for(const k of ['position','normal']) g.attributes[k].array.set(v.attributes[k].array,i*3);
                for(let j=0;j<v.attributes.position.count;j++,i++){
                    g.attributes.color.setXYZ(i,col.r,col.g,col.b);
                    g.attributes.finish.setXYZ(i,metal ? .32 : key==='white' ? .37 : .72,metal ? .43 : .035,glow);
                }
            }
            return g;
        }
        const parts=b.done(), glass=parts.glass;
        delete parts.glass;
        const body=new T.Group();
        group.add(body);
        body.add(new T.Mesh(batch(parts),mat),new T.Mesh(glass,glazing));
        const leaves=doors.map(([s,p])=>{
            const o=new T.Mesh(batch(p).translate(-s*.944,0,2.991),mat);
            o.position.set(s*.944,0,-2.991); body.add(o); return o;
        });
        if(!tire) tire=batch(wheel(r,.193,5,'steel',true,true));
        const wheels=new T.InstancedMesh(tire,mat,6), dummy=new T.Object3D();
        // 六個輪子的中心固定，轉向與滾動都落在同一顆包圍球內。
        wheels.boundingSphere=new T.Sphere(new T.Vector3(0,r,.27),2.4);
        group.add(wheels);
        // 接地陰影用頂點透明度漸淡，胎下再加窄橢圓。
        const pos=[], rgba=[];
        function shade(x,z,w,d,opacity){
            const point=(i,t,a)=>{ const u=i*PI/16; pos.push(x+w*t*Math.cos(u),.009,z+d*t*Math.sin(u)); rgba.push(.006,.009,.014,a); };
            for(let i=0;i<32;i++){
                point(i,0,opacity); point(i+1,.7,opacity); point(i,.7,opacity);
                point(i,.7,opacity); point(i+1,.7,opacity); point(i,1,0);
                point(i,1,0); point(i+1,.7,opacity); point(i+1,1,0);
            }
        }
        shade(0,0,1.32,3.66,.31);
        const hubs=[];
        both(s=>{
            hubs.push([s*.82,front],[s*.879,rear],[s*.663,rear]);
            shade(s*.82,front,.226,.39,.59); shade(s*.77,rear,.349,.42,.61);
        });
        const shadow=new T.BufferGeometry();
        shadow.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        shadow.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
        const contact=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
        group.add(new T.Mesh(shadow,contact));
        return {group, pose(odo,steer,open,dark,brake,reverse,pitch,sink){
            lamps.value.set(dark,+brake,+reverse);
            mat.envMapIntensity=sky?.envMapIntensity ?? .4;
            glazing.envMapIntensity=mat.envMapIntensity*1.45;
            contact.opacity=1-.53*dark;
            body.rotation.x=pitch;
            body.position.y=-sink;
            leaves.forEach((o,i)=>o.rotation.y=-doors[i][0]*open*PI*.51);
            hubs.forEach(([x,z],i)=>{
                dummy.position.set(x,r,z); dummy.rotation.set(odo/r%(2*PI),z===front?steer:0,0,'YXZ');
                dummy.updateMatrix(); wheels.setMatrixAt(i,dummy.matrix);
            });
            wheels.instanceMatrix.needsUpdate=true;
        }};
    };
    return R;
};
