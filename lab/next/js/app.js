/* 整站操作：捲動換卡、翻面、轉盤、各種尺、底部導覽、視窗與購物車。純 JS，不用套件。 */
(function () {
    'use strict';
    const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
    const { Form, Ticks, mix, put, gauss, clamp, smooth, mod, N, K, UP } = window.Tick, D = window.DATA;
    const SEGS = [1, 1, 3, 3], FLEX = [0, -1.1, 0, 0], LEAD = [0, 0, .3, 0], WAIT = .15;   // 換到下一張卡時，尺斷成幾截、中途彎多少、先移再彎；WAIT＝尺先在畫面裡等卡片上來接
    const wideQ = matchMedia('(min-width:1000px) and (min-aspect-ratio:11/10)');   // 電腦：卡片攤開，正反面一次看到，刻度有兩組
    const SEGS2 = [1, 1, 3, 3], FLEX2 = [.7, -.7, 0, 0];
    const root = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
    const money = v => '$' + v.toLocaleString();

    /* ── 彈簧：response 是大概幾秒到位，damping 1＝不回彈 ── */
    const springs = new Set();
    class Spring {
        constructor(x, r, d) { this.x = this.t = x; this.v = 0; this.tune(r || .4, d || 1); springs.add(this); }
        tune(r, d) { const w = 2 * Math.PI / r; this.k = w * w; this.c = 2 * (d || 1) * w; return this; }
        to(t, v) { this.t = t; if (v !== undefined) this.v = v; if (RM) { this.x = t; this.v = 0; } need(); return this; }
        set(x) { this.x = this.t = x; this.v = 0; need(); return this; }
        step(dt) {
            if (this.x === this.t && !this.v) return false;
            const n = Math.ceil(dt * 240), h = dt / n;
            for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.t) - this.c * this.v) * h; this.x += this.v * h; }
            const e = this.eps || .0006;
            if (Math.abs(this.x - this.t) < e && Math.abs(this.v) < e * 12) { this.x = this.t; this.v = 0; }
            return true;
        }
    }

    /* 輕震動：安卓用 vibrate；iPhone（iOS 18 起）借用系統開關的觸感，不支援就安靜略過 */
    let tapLabel;
    function tap(ms) {
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        if (navigator.vibrate) { navigator.vibrate(ms || 6); return; }
        if (!('ontouchstart' in window)) return;
        if (!tapLabel) { tapLabel = document.createElement('label'); tapLabel.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none'; tapLabel.setAttribute('aria-hidden', 'true'); tapLabel.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(tapLabel); }
        tapLabel.click();
    }

    /* 數字、文字捲動換字 */
    function roll(el, text, dir) {
        text = String(text); if (el.dataset.v === text) return; const old = el.dataset.v; el.dataset.v = text;
        if (RM || old === undefined) { el.textContent = text; return; }
        el.getAnimations({ subtree: true }).forEach(a => a.cancel());
        const a = document.createElement('span'), b = document.createElement('span'); a.textContent = old; b.textContent = text; a.setAttribute('aria-hidden', 'true'); el.replaceChildren(a, b);
        const o = { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' };
        a.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-70 * dir}%)`, opacity: 0 }], o);
        b.animate([{ transform: `translateY(${70 * dir}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o).onfinish = () => { if (el.dataset.v === text) el.textContent = text; };
    }

    /* ── 狀態 ── */
    const scroller = $('#scroller'), stage = $('#stage'), deck = $('#deck'), slots = $$('.slot'), glow = $('#glow');
    const inners = slots.map(e => $('.inner', e)), sides = slots.map(e => [$('.front', e), $('.back', e)]), dims = slots.map(e => { const i = document.createElement('i'); i.className = 'dim'; e.append(i); return i; }), glints = slots.map(e => $$('.face', e).map(f => { const i = document.createElement('i'); i.className = 'glint'; f.append(i); return i; })), hasBack = slots.map(e => !!$('.back', e)), COUNT = slots.length;
    const sp = {
        dial: new Spring(0, .5, .72), grab: new Spring(0, .3), qty: new Spring(1, .36, .8), qtyGrab: new Spring(0, .25), temp: new Spring(25, .45, .85), tempGrab: new Spring(0, .25),
        round: new Spring(1, .4, .85), roundGrab: new Spring(0, .25), pass: new Spring(0, .3), scan: new Spring(0, 1.1), touch: new Spring(0, .28), regrow: new Spring(1, .9),
        boot: new Spring(0, 1.15, .95), lens: new Spring(0, .38, .78), lensW: new Spring(1, .3, .7), sheet: new Spring(0, .46, .94), par: new Spring(0, .6)
    };
    sp.dial.eps = sp.temp.eps = .02; sp.lens.eps = .05;
    const flips = slots.map(() => { const f = new Spring(0, .62, .78); f.eps = .03; return f; });
    const locks = [0, 1, 2].map(() => { const l = new Spring(0, .9, .62); l.eps = .05; return l; });
    const now = new Date(), S = { lock: locks, load: 0, wave: 0, wavePos: 0, newsAt: (D.news.month - 1) * 10 + D.news.day / 31 * 10 - .5, todayAt: now.getMonth() * 10 + now.getDate() / 31 * 10 - .5 };
    let H = 1, W = 1, p = 0, page = -1, booted = false, dirty = true, raf = 0, last = 0, sheet = null, bootMix = false, wide = wideQ.matches;
    let tabPos = [], qty = 1, cart = 0, round = 1, pick = 0, swept = false;
    const anchors = {}, boxes = [];
    const ticks = new Ticks($('#ticks')), last1 = new Float32Array(N * K);
    const B = Array.from({ length: 6 }, () => new Float32Array(N * K));

    /* ── 量位置：每個刻度框在自己那張卡裡的座標 ── */
    function measure() {
        if (wide !== wideQ.matches || root.classList.contains('wide') !== wideQ.matches) { wide = wideQ.matches; root.classList.toggle('wide', wide); flips.forEach((f, i) => { f.set(0); inners[i].style.transform = ''; faces(i); }); } sides.forEach((_, i) => turned(i, flips[i].x));
        W = stage.clientWidth; H = stage.clientHeight; ticks.size(W, H);
        slots.forEach((slot, i) => {
            boxes[i] = { x: slot.offsetLeft, y: slot.offsetTop, w: slot.offsetWidth, h: slot.offsetHeight };
            ['front', 'back'].forEach(side => {
                const face = $('.' + side, slot); if (!face) return;
                anchors[i + side] = $$('[data-t]', face).map(el => { let x = 0, y = 0, e = el; while (e && e !== slot) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { t: el.dataset.t, x, y, w: el.offsetWidth, h: el.offsetHeight }; });
            });
        });
        const R = $('#dial').offsetWidth / 2; $$('#dial-names span').forEach((e, k) => { e.style.transform = `rotate(${k * 30}deg) translateY(${-R - (wide ? 28 : 19)}px)`; });
        tabPos = tabs.map(t => t.offsetLeft + t.offsetWidth / 2 - 30); placeLens(true); need();
    }
    function form(out, i, side) {
        const a = anchors[i + side]; if (!a || !a.length) return false;
        const t = a[0].t; Form[t === 'lock' ? 'locks' : t === 'rule' ? 'rules' : t](out, a[0], S, a); return true;
    }

    /* 卡片座標 → 舞台座標（跟 CSS 的縮放、翻面透視算法一致，刻度才會黏在卡上） */
    function place(o, i, d, wait) {
        const b = boxes[i], th = flips[i].x * Math.PI / 180, back = Math.cos(th) < 0, ang = back ? th + Math.PI : th, co = Math.cos(ang), si = Math.sin(ang), P = 1400;
        const under = d > 0 && i < COUNT - 1, sc = under ? 1 - .075 * d : 1, ty = under ? -d * H * .035 : wait ? Math.tanh(-d / WAIT) * WAIT * H : -d * H, ox = b.w / 2, oy = b.h * .4, cx = b.w / 2, cy = b.h / 2, fade = .15 + .85 * Math.abs(co);
        for (let k = 0; k < N; k++) {
            const j = k * K, x = o[j] - cx, y = o[j + 1] - cy, s = P / (P + x * si), px = cx + x * co * s, py = cy + y * s;
            o[j] = b.x + ox + (px - ox) * sc; o[j + 1] = b.y + oy + (py - oy) * sc + ty;
            if (si) { const a = o[j + 2]; o[j + 2] = Math.atan2(Math.sin(a), Math.cos(a) * co); o[j + 3] *= Math.hypot(Math.sin(a), Math.cos(a) * co); }
            o[j + 3] *= sc * s; o[j + 5] *= fade;
        }
    }
    function cardForm(out, tmp, i, d, wait) {
        const f = ((flips[i].x % 360) + 360) % 360, u = (f <= 180 ? f : 360 - f) / 180;
        if (!hasBack[i] || u < .001) form(out, i, 'front'); else if (u > .999) form(out, i, 'back');
        else { form(tmp, i, 'front'); form(B[5], i, 'back'); mix(out, tmp, B[5], clamp((u - .28) / .44, 0, 1), 1); }
        place(out, i, d, wait); return out;
    }

    function sideForm(out, i, d, wait) {                       // 電腦版右半邊那把尺；商城＝鎖的外圈，關於＝收掉
        if (hasBack[i]) form(out, i, 'back'); else { Form[i === 3 ? 'locks' : 'rules'](out, null, S, anchors[i + 'front'], i === 3); if (i !== 3) for (let k = 0; k < N; k++) out[k * K + 5] = 0; }
        place(out, i, d, wait); return out;
    }

    /* ── 每一格畫面 ── */
    function need() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
    function frame(t) {
        raf = 0; const dt = Math.min(.09, (t - (last || t - 16)) / 1000) || .016; last = t; dirty = false; let live = false;
        springs.forEach(s => { if (s.step(dt)) live = true; }); if (gliding) { p = page_.x; settle(); if (page_.x === page_.t && !page_.v) { gliding = false; later(); } }
        if (waveT > 0) { waveT -= dt; const q = 1 - waveT / 1.7; S.wavePos = q * 400 - 20; S.wave = Math.sin(clamp(q, 0, 1) * Math.PI); live = true; } else S.wave = 0;
        S.dial = sp.dial.x; S.grab = sp.grab.x; S.qty = sp.qty.x; S.qtyGrab = sp.qtyGrab.x; S.temp = sp.temp.x; S.tempGrab = sp.tempGrab.x; S.round = sp.round.x; S.roundGrab = sp.roundGrab.x; S.pass = clamp(sp.pass.x, 0, 1); S.scan = clamp(sp.scan.x, 0, 1); S.regrow = sp.regrow.x;
        layout(); paint(); if (sheet) sheetFrame(); if (flyers.length) { flyFrame(t); live = true; }
        if (live || dirty) { if (!raf) raf = requestAnimationFrame(frame); } else last = 0;
    }
    /* 背對的那一面自己藏起來，不靠 backface-visibility：Safari 在卡片靜止時不理它，背面會左右相反疊在正面上 */
    function turned(i, a) { const e = sides[i], b = !wide && Math.cos(a * Math.PI / 180) < 0, k = wide ? 2 : b ? 1 : 0; if (e.k === k) return; e.k = k; e[0].style.visibility = k === 1 ? 'hidden' : ''; if (e[1]) e[1].style.visibility = k === 0 ? 'hidden' : ''; }
    function layout() {
        for (let i = 0; i < COUNT; i++) {
            const d = p - i, e = slots[i], on = Math.abs(d) < .999 || e._near, gone = d > .999; if (e._on !== on) { e.style.visibility = on ? 'visible' : 'hidden'; e._on = on; } if (!on) continue; if (e._gone !== gone) { e.style.opacity = gone ? 0 : 1; e._gone = gone; }   // 前後各一張（_near）在停下來時先畫好備著，換頁第一格才不會卡
            const under = d > 0 && i < COUNT - 1; e.style.transform = under ? `translate3d(0,${(-d * H * .035).toFixed(2)}px,0) scale(${(1 - .075 * d).toFixed(4)})` : `translate3d(0,${(-d * H).toFixed(2)}px,0)`;
            const dm = under ? Math.min(1, d * 1.15).toFixed(3) : 0; if (e._dm !== dm) { dims[i].style.opacity = dm; e._dm = dm; }
            const a = flips[i].x, m = ((a % 180) + 180) % 180, g = Math.sin(m * Math.PI / 180); if (e._a !== a) { inners[i].style.transform = a ? `rotateY(${a.toFixed(2)}deg)` : ''; e._a = a; turned(i, a); glints[i].forEach(q => { q.style.opacity = (g * .5).toFixed(3); q.style.transform = `translateX(${(m - 90).toFixed(1)}%)`; }); }
        }
        const no = booted ? clamp(1 - Math.abs(p) * 3.4, 0, 1) : 0; if (no !== layout.no) { dialNames.style.opacity = layout.no = no; }
        if (S.dial !== layout.dial) { layout.dial = S.dial; dialNames.style.transform = `rotate(${S.dial.toFixed(2)}deg)`; names.forEach((n, k) => { const a = Math.abs((((k * 30 + S.dial) % 360) + 540) % 360 - 180); n.style.opacity = a > 74 ? 0 : (1 - smooth((a - 4) / 66) * .9).toFixed(3); n.style.color = a < 15 ? 'var(--cyan-ink)' : ''; }); }
        if (S.scan !== layout.scan) { layout.scan = S.scan; slogan.style.setProperty('--scan', S.scan.toFixed(4)); }
        if (p !== layout.p) { layout.p = p; if (p < 2) { const q = shot.classList.contains('photo'), z = Math.min(.2, Math.abs(p - 1) * .2); shotImg.style.transform = `translate3d(0,${((1 - p) * (q ? -18 : -46)).toFixed(1)}px,0) scale(${(q ? 1 + z : 1 - z).toFixed(3)})`; } glow.style.transform = `translate3d(${(Math.sin(p * 1.4) * 9).toFixed(2)}%,${(Math.cos(p * 1.1) * 5 - 5).toFixed(2)}%,0) rotate(${(p * 22).toFixed(1)}deg)`; }
        const v = sp.sheet.x; if (v !== layout.v) { layout.v = v; deck.style.transform = v > .001 ? `translate3d(0,${(v * 14).toFixed(2)}px,0) scale(${(1 - v * .06).toFixed(4)})` : ''; }
        lens.style.transform = `translate3d(${sp.lens.x.toFixed(2)}px,0,0) scale(${sp.lensW.x.toFixed(3)},${(2 - sp.lensW.x).toFixed(3)})`;
    }
    function paint() {
        const a = clamp(Math.floor(p), 0, COUNT - 1), b = Math.min(COUNT - 1, a + 1), f = a === b ? 0 : clamp(p - a, 0, 1); let o;
        if (!booted || bootMix) {
            const r = anchors['0front'][0], w = boxes[0].w; Form.boot(B[0], { x: 24, w: w - 48, y: r.y + r.h / 2 - 20, h: 40 }, S); place(B[0], 0, p);
            cardForm(B[1], B[2], 0, p); o = mix(B[3], B[0], B[1], sp.boot.x, 1); if (booted && sp.boot.x > .999) bootMix = false;
        } else { o = cardForm(B[0], B[2], a, p - a); if (f > .0005) { cardForm(B[1], B[2], b, p - b, true); o = mix(B[3], B[0], B[1], f, SEGS[a], FLEX[a], LEAD[a]); } }
        last1.set(o); ticks.clear(); ticks.touch.a = sp.touch.x; ticks.draw(o);
        if (wide && booted) { let q = sideForm(B[0], a, p - a); if (f > .0005) { sideForm(B[1], b, p - b, true); q = mix(B[3], B[0], B[1], f, SEGS2[a], FLEX2[a], a === 2 ? .3 : 0); } if (sp.boot.x < 1) for (let k = 0; k < N; k++) q[k * K + 5] *= smooth(sp.boot.x * 1.6 - .6); ticks.draw(q); }
    }

    /* ── 換卡 ── */
    /* 一次滑動＝一張：跟著手指 1:1，放開由彈簧接手。不用瀏覽器捲動，手指甩再快也不會連跳，動到一半也能按住 */
    const page_ = new Spring(0, .5, 1); page_.eps = .0004; let restT = 0, anim = 0, wheelLock = 0, wheelT = 0, wheelAcc = 0, gliding = false;
    const stop = () => { cancelAnimationFrame(anim); gliding = false; page_.x = page_.t = p; page_.v = 0; };
    function glide(i, v) { stop(); const w = 2 * Math.PI / .5, far = Math.abs(i - p); if (far < .0005) { p = i; settle(); later(); need(); return; } if (RM) { p = i; settle(); later(); need(); return; } page_.x = p; page_.t = i; page_.v = clamp(v || 0, -w * far, w * far); gliding = true; need(); }
    function settle() {
        const n = clamp(Math.round(p), 0, COUNT - 1), sc = p > 1.55 && p < 2.6 ? 1 : 0; lensTarget(); if (sp.scan.t !== sc) sp.scan.to(sc);
        if (n === page) return; const from = page; page = n; names2(n); slots[n].inert = false; if (from < 0) rest(); else tap(5);
        if (from === 0) measureLogo(false);
    }
    function later() { clearTimeout(restT); restT = setTimeout(rest, 130); }
    function rest() {                                          // 停下來之後：其他卡不能被點到、前後兩張先畫好、網址跟上
        slots.forEach((e, i) => { e._near = Math.abs(i - page) < 2; }); need();
        slots.forEach((e, i) => { if (e.inert !== (i !== page)) e.inert = i !== page; }); if (wide && page === 2 && !swept) sweep();
        try { history.replaceState(null, '', page ? '#' + slots[page].id : location.pathname + location.search); } catch (x) { }
    }
    function go(i, quick) {
        i = clamp(i, 0, COUNT - 1); stop(); const p0 = p, far = Math.abs(i - p0); if (far < .001) return; const done = () => { p = i; settle(); later(); need(); };
        if (RM || quick) { done(); return; }
        const T = Math.min(1150, 620 + far * 150); let t0 = 0;
        const run = t => { t0 = t0 || t; const u = Math.min(1, (t - t0) / T); p = p0 + (i - p0) * ease(u); settle(); need(); if (u < 1) anim = requestAnimationFrame(run); else done(); };
        anim = requestAnimationFrame(run);
    }
    const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    scroller.addEventListener('wheel', e => {                 // 滑鼠、觸控板：一次一張，慣性不會連跳
        e.preventDefault(); const t = performance.now(), gap = t - wheelT; wheelT = t; if (sheet) return;
        if (gap > 160) { wheelAcc = 0; if (t > wheelLock - 500) wheelLock = 0; } if (t < wheelLock) return;
        wheelAcc += e.deltaY * (e.deltaMode ? 30 : 1); if (Math.abs(wheelAcc) < 24) return;
        go(Math.round(p) + Math.sign(wheelAcc)); wheelAcc = 0; wheelLock = t + 1150;
    }, { passive: false });
    addEventListener('keydown', e => {
        if (sheet) { if (e.key === 'Escape') closeSheet(); return; }
        if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const s = e.target.getAttribute && e.target.getAttribute('role') === 'slider';
        const m = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (m && !s) { e.preventDefault(); go(page + m); }
        if (e.key === 'Home' && !s) go(0); if (e.key === 'End' && !s) go(COUNT - 1);
    });

    /* ── 拖曳小工具：先看往哪個方向動，橫的給刻度和翻面、直的給換頁，一根手指同時只做一件事 ── */
    let owner = null;
    function drag(el, o) {
        let id = null, x0, y0, on, hist;
        el.addEventListener('pointerdown', e => {
            if (id !== null || (e.pointerType === 'mouse' && e.button)) return; if (o.skip && (typeof o.skip === 'function' ? o.skip(e) : e.target.closest(o.skip))) return;
            id = e.pointerId; x0 = e.clientX; y0 = e.clientY; on = false; hist = [[e.timeStamp, e.clientX, e.clientY]]; addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true); if (o.down) o.down(e); if (o.now) { on = true; owner = el; el.setPointerCapture(id); o.start && o.start(e); }
        });
        el.addEventListener('pointermove', e => {
            if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0; hist.push([e.timeStamp, e.clientX, e.clientY]); if (hist.length > 6) hist.shift();
            if (!on) { const main = o.y ? Math.abs(dy) : Math.abs(dx), off = o.y ? Math.abs(dx) : Math.abs(dy); if (owner || main < 7 || main < off) return; on = true; owner = el; el.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; o.start && o.start(e); return; }
            o.move && o.move(e.clientX - x0, e.clientY - y0, e);
        });
        const end = e => {
            if (e.pointerId !== id) return; id = null; if (owner === el) owner = null; removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true); const a = hist[0], t = Math.max(8, e.timeStamp - a[0]), late = e.timeStamp - hist[hist.length - 1][0] > 70;
            if (on) { noClick = performance.now() + 60; o.end && o.end(late ? 0 : (e.clientX - a[1]) / t * 1000, late ? 0 : (e.clientY - a[2]) / t * 1000, e); } else if (o.tap && e.type === 'pointerup' && Math.hypot(e.clientX - x0, e.clientY - y0) < 9) o.tap(e); on = false; o.up && o.up(e);
        };
    }
    let noClick = 0;
    addEventListener('click', e => { if (performance.now() < noClick && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true);
    const rel = (el, e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };

    const pager = (() => { let p0 = 0, base = 0, held = false; const band = v => v < 0 ? -.16 * Math.tanh(-v / .3) : v > COUNT - 1 ? COUNT - 1 + .16 * Math.tanh((v - COUNT + 1) / .3) : v;
      return {
          y: true, down() { held = gliding || anim && p % 1 !== 0; if (held) stop(); p0 = p; base = clamp(Math.round(p), 0, COUNT - 1); },
          start() { stop(); p0 = p; },
          move(dx, dy) { p = band(p0 - dy / H); settle(); need(); },
          end(vx, vy) { const v = -vy / H, n = Math.abs(v) > .4 ? (v > 0 ? Math.floor(p) + 1 : Math.ceil(p) - 1) : Math.round(p); glide(clamp(clamp(n, base - 1, base + 1), 0, COUNT - 1), v); held = false; },
          up() { if (held) { held = false; glide(Math.round(p), 0); } }
      }; })();
    drag(scroller, pager);

    /* ── 翻面：跟著手指轉，放開再決定 ── */
    const side = i => !wide && Math.round(flips[i].t / 180) % 2 !== 0;
    function faces(i) { const b = side(i); const f = $('.front', slots[i]), k = $('.back', slots[i]); f.inert = b; if (k) k.inert = !b && !wide; if (i === 2 && b && !swept) sweep(); if (i === 0) measureLogo(false); }
    function flip(i, dir) { if (wide) return; const f = flips[i]; f.tune(.6, .82).to(Math.round(f.t / 180) * 180 + 180 * (dir || 1)); faces(i); tap(8); }
    slots.forEach((slot, i) => {
        let a0 = 0;
        drag(slot, {
            skip: e => wide || e.target.closest('[role="slider"]:not(.dial),input') || (i === 0 && !side(0) && inDial(e)),
            start() { a0 = flips[i].x; },
            move(dx) { const w = boxes[i].w; let a = dx / w * 190; if (!hasBack[i]) a = 26 * Math.tanh(a / 60); flips[i].set(a0 + clamp(a, -180, 180)); },
            end(vx) { const f = flips[i], w = boxes[i].w; if (!hasBack[i]) { f.tune(.5, .55).to(0); return; } const aim = f.x + vx / w * 190 * .16, n = clamp(Math.round(aim / 180), Math.round(a0 / 180) - 1, Math.round(a0 / 180) + 1); f.tune(.55, .78).to(n * 180, vx / w * 190); if (n * 180 !== a0) tap(8); faces(i); }
        });
    });
    document.addEventListener('click', e => {
        const f = e.target.closest('[data-flip]'); if (f) { flip(slots.indexOf(f.closest('.slot')), 1); return; }
        const g = e.target.closest('[data-go]'); if (g) { go(+g.dataset.go); return; }
        const h = e.target.closest('[data-help]'); if (h) openSheet('help', h.dataset.help);
    });
    /* 手指碰到的地方，附近刻度會站起來 */
    stage.addEventListener('pointerdown', e => { const r = stage.getBoundingClientRect(); ticks.touch.x = e.clientX - r.left; ticks.touch.y = e.clientY - r.top; sp.touch.to(1); });
    stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); ticks.touch.x = e.clientX - r.left; ticks.touch.y = e.clientY - r.top; if (e.pointerType === 'mouse') sp.touch.to(1); else if (sp.touch.t) need(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => stage.addEventListener(n, () => sp.touch.to(0)));

    /* ── 1 轉盤 ── */
    const dial = $('#dial'), logo = $('#logo'), goBtn = $('#go'), goName = $('#go-name'); let waveT = 0;
    $('#dial-names').innerHTML = Array.from({ length: 12 }, (_, k) => `<span>${D.dial[k % 4][0]}</span>`).join(''); const names = $$('#dial-names span'), dialNames = $('#dial-names');
    const pickAt = a => ((Math.round(-a / 30) % 4) + 4) % 4;
    function setPick(n, dir) { if (n === pick) return; pick = n; roll(goName, D.dial[n][0], dir); dial.setAttribute('aria-valuenow', n + 1); dial.setAttribute('aria-valuetext', D.dial[n][0]); tap(4); }
    const inDial = e => { const q = rel(dial, e); return Math.hypot(q.x - q.w / 2, q.y - q.h / 2) < q.w * .5 + 34; };
    { let a0 = 0, last = 0, acc = 0, flat = false, x0 = 0, hist = [];
      const ang = e => { const q = rel(dial, e); return Math.atan2(q.y - q.h / 2, q.x - q.w / 2) * 57.2958; }, rad = e => { const q = rel(dial, e); return Math.hypot(q.x - q.w / 2, q.y - q.h / 2) / (q.w / 2); };
      drag($('#dialbox'), {
          skip: e => !inDial(e),
          down() { sp.dial.to(sp.dial.x); sp.grab.to(1); },
          start(e) { a0 = sp.dial.x; acc = 0; last = ang(e); x0 = e.clientX; flat = rad(e) < .45; hist = [[e.timeStamp, 0]]; measureLogo(false); },   // 從正中間起手：改用左右距離換算
          move(dx, dy, e) { if (flat) acc = dx / (dial.offsetWidth / 2) * 57.3; else { let d = ang(e) - last; last += d; d = ((d + 540) % 360) - 180; acc += d; } hist.push([e.timeStamp, acc]); if (hist.length > 6) hist.shift(); const a = a0 + acc, dir = a > sp.dial.x ? -1 : 1; sp.dial.set(a); setPick(pickAt(a), dir); },
          end(vx, vy, e) { const h = hist[0], l = hist[hist.length - 1], v = e.timeStamp - l[0] > 70 ? 0 : (l[1] - h[1]) / Math.max(8, l[0] - h[0]) * 1000, aim = sp.dial.x + clamp(v, -900, 900) * .22, t = Math.round(aim / 30) * 30; sp.dial.tune(.55 + Math.min(.5, Math.abs(aim - sp.dial.x) / 400), .74).to(t, clamp(v, -900, 900)); setPick(pickAt(t), v > 0 ? -1 : 1); },
          up() { sp.grab.to(0); }
      }); }
    dial.addEventListener('keydown', e => { const m = { ArrowRight: -1, ArrowUp: -1, ArrowLeft: 1, ArrowDown: 1 }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); sp.dial.tune(.4, .8).to(Math.round(sp.dial.t / 30 + m) * 30); setPick(pickAt(sp.dial.t), -m); } if (e.key === 'Enter') go(D.dial[pick][1]); });
    goBtn.addEventListener('click', () => go(D.dial[pick][1]));
    function measureLogo(on) { logo.setAttribute('aria-pressed', on); }
    logo.addEventListener('click', () => { measureLogo(logo.getAttribute('aria-pressed') !== 'true'); tap(5); });
    setInterval(() => { if (booted && !RM && p < .01 && !side(0) && !sheet && !document.hidden && !sp.grab.t) { waveT = 1.7; need(); } }, 6000);

    /* ── 2 產品 ── */
    const slogan = $('.slogan'), shot = $('#shot'), shotImg = $('img', shot), loupe = $('#loupe'), ruler = $('#boxes');
    const price = n => money(n * D.price);
    function setQty(n, dir, spring) {
        n = clamp(n, 1, 12); if (spring !== false) sp.qty.tune(.36, .72).to(n); if (n === qty) return; dir = dir || (n > qty ? 1 : -1); qty = n;
        roll($('#q-box'), n, dir); marks(n); roll($('#q-pcs'), n * 10, dir); roll($('#q-sum'), price(n), dir);
        ruler.setAttribute('aria-valuenow', n); ruler.setAttribute('aria-valuetext', `${n} 盒，${n * 10} 片`); $('#less').disabled = n <= 1; $('#more').disabled = n >= 12; tap(4);
    }
    $('#q-nums').innerHTML = Array.from({ length: 12 }, (_, i) => `<li>${i + 1}</li>`).join(''); const marks = n => $$('#q-nums li').forEach((e, i) => e.classList.toggle('on', i === n - 1)); marks(1);
    $('#less').disabled = true; $('#less').addEventListener('click', () => setQty(qty - 1)); $('#more').addEventListener('click', () => setQty(qty + 1));
    { const at = e => { const q = rel(ruler, e); return q.x / q.w * 12; };
      drag(ruler, {
          down(e) { sp.qtyGrab.to(1); }, tap(e) { setQty(Math.ceil(at(e))); },
          start(e) { }, move(dx, dy, e) { const v = clamp(at(e), .25, 12); sp.qty.set(v); setQty(Math.ceil(v), 0, false); },
          end() { sp.qty.tune(.36, .66).to(qty); }, up() { sp.qtyGrab.to(0); }
      }); }
    const keyStep = (el, fn) => el.addEventListener('keydown', e => { const m = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); fn(m); } });
    keyStep(ruler, m => setQty(qty + m));
    $('#add').addEventListener('click', addToCart);

    { let timer = 0, on = false, sx = 0, sy = 0;               // 按住圖片：放大鏡
      const show = e => { const q = rel(shot, e), r = shotImg.getBoundingClientRect(), z = 2.5, nw = shotImg.naturalWidth || 420, nh = shotImg.naturalHeight || 340, fit = shot.classList.contains('photo') ? Math.max(r.width / nw, r.height / nh) : Math.min(r.width / nw, r.height / nh);
          const iw = nw * fit, ih = nh * fit, ix = e.clientX - (r.left + (r.width - iw) / 2), iy = e.clientY - (r.top + (r.height - ih) / 2), y = Math.max(6, q.y - 92);
          loupe.style.transform = `translate3d(${clamp(q.x, 60, q.w - 60)}px,${y}px,0)`; const i = loupe.firstElementChild; i.style.backgroundImage = `url("${shotImg.currentSrc}")`; i.style.backgroundSize = `${iw * z}px ${ih * z}px`; i.style.backgroundPosition = `${74 - ix * z}px ${74 - iy * z}px`; };
      const off = () => { clearTimeout(timer); if (on) { on = false; if (owner === shot) owner = null; loupe.classList.remove('on'); noClick = performance.now() + 60; } };
      shot.addEventListener('pointerdown', e => { if (e.button) return; const ev = e; sx = e.clientX; sy = e.clientY; clearTimeout(timer); timer = setTimeout(() => { if (owner) return; on = true; owner = shot; show(ev); loupe.classList.add('on'); shot.setPointerCapture(ev.pointerId); tap(8); shot.classList.add('seen'); }, 190); });
      shot.addEventListener('pointermove', e => { if (on) { e.stopPropagation(); show(e); } else if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) clearTimeout(timer); });
      ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, off, true)); shot.addEventListener('lostpointercapture', off);
      shot.addEventListener('contextmenu', e => e.preventDefault()); }

    /* 溫度尺 */
    const tempEl = $('#temp'), seg = $$('#t-seg button'); let tNow = 1;
    function setTemp(i) { if (i === tNow) return; const d = i > tNow ? 1 : -1; tNow = i; const o = D.taste[i]; seg.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const s = $('#t-say'); s.textContent = o.say; if (!RM) s.animate([{ opacity: 0, transform: `translateX(${12 * d}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); tempEl.setAttribute('aria-valuenow', o.at); tempEl.setAttribute('aria-valuetext', `${o.name} ${o.at} 度`); tap(6); }
    const zone = v => v < 13 ? 0 : v < 78 ? 1 : 2, showDeg = v => { $('#t-deg').textContent = Math.round(v); };
    function degLoop() { showDeg(sp.temp.x); if (sp.temp.x !== sp.temp.t) requestAnimationFrame(degLoop); }
    const tempTo = i => { i = clamp(i, 0, 2); sp.temp.tune(.6, .82).to(D.taste[i].at); setTemp(i); degLoop(); };
    seg.forEach((b, i) => b.addEventListener('click', () => tempTo(i))); keyStep(tempEl, m => tempTo(tNow + m));
    { const at = e => { const q = rel(tempEl, e); return clamp(q.x / q.w * 180, 0, 180); };
      drag(tempEl, { down() { sp.tempGrab.to(1); }, tap(e) { tempTo(zone(at(e))); }, move(dx, dy, e) { const v = at(e); sp.temp.set(v); showDeg(v); setTemp(zone(v)); }, end() { tempTo(zone(sp.temp.x)); }, up() { sp.tempGrab.to(0); } }); }

    /* ── 3 試吃紀錄 ── */
    const roundEl = $('#rounds'), logEl = $('#log'); let sweepT = 0;
    $('#r-nums').innerHTML = Array.from({ length: 10 }, (_, i) => `<li>${i + 1}</li>`).join(''); $('#months').innerHTML = Array.from({ length: 12 }, (_, i) => `<li>${i + 1}</li>`).join('');
    logEl.innerHTML = D.logRows.map(n => { const r = D.rounds[n - 1]; return `<li data-n="${n}" class="${r[1] ? 'ok' : ''}"><div>${ic(r[1] ? 'check' : 'x')}<b>第 ${n} 輪</b><span>${r[0]}</span></div></li>`; }).join('');
    function setRound(n, spring) {
        n = clamp(n, 1, 10); if (spring !== false) sp.round.tune(.42, .8).to(n); if (n === round && setRound.done) return; const dir = n >= round ? 1 : -1; round = n; setRound.done = true; const r = D.rounds[n - 1];
        roll($('#r-no'), n, dir); const s = $('#r-state'); $('#r-res').textContent = ['沒過，再烤', '很接近', '通過'][r[1]]; s.className = 'state' + ['', ' near', ' ok'][r[1]];
        $('#r-say').textContent = r[0]; $$('#r-nums li').forEach((e, i) => e.classList.toggle('on', i === n - 1)); $$('li', logEl).forEach(e => e.classList.toggle('on', +e.dataset.n === n));
        roundEl.setAttribute('aria-valuenow', n); roundEl.setAttribute('aria-valuetext', `第 ${n} 輪，${r[0]}`); sp.pass.to(n === 10 ? 1 : 0); $('#stamp').classList.toggle('on', n === 10); tap(n === 10 ? 14 : 4);
    }
    function sweep() { swept = true; if (RM) { setRound(10); return; } let n = 1; setRound(1); clearInterval(sweepT); setTimeout(() => { sweepT = setInterval(() => { n++; setRound(n); if (n >= 10) clearInterval(sweepT); }, 230); }, 620); }
    logEl.addEventListener('click', e => { const l = e.target.closest('li'); if (l) { clearInterval(sweepT); setRound(+l.dataset.n); } }); keyStep(roundEl, m => { clearInterval(sweepT); setRound(round + m); });
    { const at = e => { const q = rel(roundEl, e); return clamp(q.x / q.w * 10 + .5, 1, 10); };
      drag(roundEl, { down() { clearInterval(sweepT); sp.roundGrab.to(1); }, tap(e) { setRound(Math.round(at(e))); }, move(dx, dy, e) { const v = at(e); sp.round.set(v); setRound(Math.round(v), false); }, end() { sp.round.tune(.36, .7).to(round); }, up() { sp.roundGrab.to(0); } }); }

    /* ── 4 商城 ── */
    $('#stores').addEventListener('click', e => { const b = e.target.closest('button.store'); if (!b) return; const l = locks[+b.dataset.k]; l.to(l.t + 360, l.v + 700); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); tap(12); toast('還沒開放，開了用 LINE 通知你'); $('#shop-line').animate([{ transform: 'none' }, { transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 520, delay: 160, easing: 'ease-in-out' }); });
    let toastT = 0; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }

    /* ── 底部導覽：指示塊跟著捲動走，也可以按住左右滑 ── */
    const bar = $('#bar'), lens = $('#lens'), tabs = $$('button', bar), map = [0, 1, 1, 2, 2]; let hold = null;
    const tabX = i => tabPos[i] || 0;
    function lensTarget() { if (hold !== null || sheet) return; const p_ = clamp(p, 0, COUNT - 1), a = Math.floor(p_), b = Math.min(COUNT - 1, a + 1), x = tabX(map[a]) + (tabX(map[b]) - tabX(map[a])) * smooth(p_ - a); sp.lens.set(x); sp.lensW.set(1 + Math.sin((p_ - a) * Math.PI) * (map[a] !== map[b] ? .22 : 0)); mark(map[Math.round(p_)]); }
    function placeLens(q) { if (sheet) sp.lens.set(tabX(sheet.tab)); else lensTarget(); }
    function mark(i) { if (mark.i === i) return; mark.i = i; tabs.forEach((t, k) => { t.classList.toggle('on', k === i); if (k === i) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); }); }
    function names2(n) { const t = $('span', tabs[map[n]]); if (map[n]) t.textContent = D.pages[n]; if (map[n] !== 1) $('span', tabs[1]).textContent = '產品'; if (map[n] !== 2) $('span', tabs[2]).textContent = '商城'; }
    function act(i, from) { if (i < 3) { const to = [0, 1, 3][i]; if (page === to && side(to)) flip(to, -1); else go(to); } else openSheet(i === 3 ? 'cart' : 'member', null, from); }
    { let cur = 0, away = null; const near = x => { const r = bar.getBoundingClientRect(); return clamp(Math.floor((x - r.left) / r.width * 5), 0, 4); };
      drag(bar, {
          now: true, start(e) { away = null; cur = near(e.clientX); hold = cur; sp.lens.tune(.34, .8).to(tabX(cur)); sp.lensW.to(1.12); mark(cur); tap(4); },
          move(dx, dy, e) {
              if (away === null && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.3) { away = dy; back(); pager.down(); pager.start(); } if (away !== null) { pager.move(0, dy - away); return; }   // 從導覽列起手往上滑，也是換頁
              const r = bar.getBoundingClientRect(), n = near(e.clientX); sp.lens.tune(.16, 1).to(clamp(e.clientX - r.left - 30, 6, r.width - 66)); if (n !== cur) { cur = n; mark(n); tap(4); } },
          end(vx, vy, e) {
              noClick = performance.now() + 350; if (away !== null) { pager.end(vx, vy); return; } const r = bar.getBoundingClientRect(); if (e.type === 'pointercancel' || e.clientY < r.top - 56 || e.clientY > r.bottom + 56) { back(); return; }
              hold = null; sp.lensW.tune(.4, .6).to(1); sp.lens.tune(.42, .74).to(tabX(cur)); act(cur, tabs[cur]);
          }
      });
      function back() { hold = null; sp.lensW.tune(.4, .6).to(1); sp.lens.tune(.42, .8).to(tabX(map[page])); mark(map[page]); } }
    bar.addEventListener('click', e => { if (e.detail === 0) { const t = e.target.closest('button'); if (t) act(tabs.indexOf(t), t); } });

    /* ── 放進購物車：選到的刻度（一格一片）飛進袋子 ── */
    const flyC = $('#fly'), flyG = flyC.getContext('2d'), badge = $('#badge'); let flyers = [];
    function setCart(n) { cart = clamp(n, 0, 12); badge.hidden = !cart; badge.textContent = cart; tabs[3].setAttribute('aria-label', cart ? `購物車，${cart} 盒` : '購物車'); }
    function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    function addToCart() {
        const add = Math.min(qty, 12 - cart); if (!add) { toast('一次最多 12 盒'); return; } const base = cart, total = add * 10;
        if (RM) { setCart(base + add); toast(`放進 ${add} 盒`); return; }
        const d = Math.min(devicePixelRatio || 1, 2); flyC.width = innerWidth * d; flyC.height = innerHeight * d; flyC.style.width = innerWidth + 'px'; flyC.style.height = innerHeight + 'px'; flyG.setTransform(d, 0, 0, d, 0, 0); flyG.lineCap = 'round';
        const r = stage.getBoundingClientRect(), t = $('.ic', tabs[3]).getBoundingClientRect(), tx = t.left + t.width / 2, ty = t.top + t.height / 2 + 2, t0 = performance.now(), gap = Math.min(26, 620 / total);
        for (let k = 0; k < total; k++) { const i = k * K, x = last1[i] + r.left, y = last1[i + 1] + r.top - last1[i + 3] / 2; flyers.push({ x, y, l: last1[i + 3], tx, ty, cx: x + (tx - x) * .06, cy: y - (wide ? 210 : 130) - (k % 10) * 5, t0: t0 + k * gap, T: 660, n: k % 10 === 9 ? base + (k + 1) / 10 : 0 }); }
        sp.regrow.x = 0; sp.regrow.v = 0; sp.regrow.tune(1.3, 1).to(1); tap(10); need();
    }
    function flyFrame(t) {
        flyG.clearRect(0, 0, innerWidth, innerHeight); const [r, g, b] = ticks.pk; flyG.lineWidth = 2.4;
        flyers = flyers.filter(f => {
            const u = (t - f.t0) / f.T; if (u >= 1) { if (f.n) { setCart(f.n); bump(tabs[3].querySelector('.ic')); tap(8); } return false; } const q = clamp(u, 0, 1), e = q * q * (3 - 2 * q), m = 1 - e, x = m * m * f.x + 2 * m * e * f.cx + e * e * f.tx, y = m * m * f.y + 2 * m * e * f.cy + e * e * f.ty;
            const l = f.l * (1 - e * .68) / 2, a = Math.atan2(m * (f.cy - f.y) + e * (f.ty - f.cy), m * (f.cx - f.x) + e * (f.tx - f.cx)); flyG.strokeStyle = `rgba(${r},${g},${b},${e > .9 ? (1 - e) * 10 : 1})`; flyG.beginPath(); flyG.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); flyG.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); flyG.stroke(); return true;
        });
        if (!flyers.length) { flyG.clearRect(0, 0, innerWidth, innerHeight); toast(`購物車有 ${cart} 盒，${cart * 10} 片`); }
    }

    /* ── 視窗：往下拉可以關 ── */
    const sheetEl = $('#sheet'), scrim = $('#scrim'); let opener = null; const SH = {};
    function openSheet(name, arg, from) {
        if (sheet) return; opener = from || document.activeElement; const tab = name === 'cart' ? 3 : name === 'member' ? 4 : map[page];
        sheet = { name, tab, arg }; sheetEl.dataset.kind = name; $('#toast').classList.remove('on'); sheetEl.hidden = scrim.hidden = false; SH[name](arg); scroller.inert = true; bar.inert = true;
        if (tab > 2) { sp.lens.tune(.42, .78).to(tabX(tab)); mark(tab); } if (window.CloseWatcher) { try { sheet.cw = new CloseWatcher(); sheet.cw.onclose = () => closeSheet(); } catch (x) { } } sheetEl.setAttribute('tabindex', '-1'); sheetEl.focus({ preventScroll: true }); sp.sheet.tune(.5, .9).to(1); if (RM) sheetFrame(); tap(6);
    }
    function closeSheet(v) { if (!sheet || sheet.closing) return; sheet.closing = true; if (sheet.cw) { sheet.cw.onclose = null; sheet.cw.destroy(); } sp.sheet.tune(.4, 1).to(0, v ? -v / sheetEl.offsetHeight : undefined); scroller.inert = false; bar.inert = false; if (RM) sheetFrame(); const x = tabX(map[page]); sp.lens.tune(.42, .8).to(x); mark(map[page]); if (opener && opener.focus) opener.focus({ preventScroll: true }); }
    function sheetFrame() {
        const v = sp.sheet.x, h = innerHeight - sheetEl.offsetTop + 12; sheetEl.style.transform = `translate3d(0,${((1 - v) * h).toFixed(2)}px,0)`; scrim.style.opacity = (clamp(v, 0, 1) * .42).toFixed(3);
        if (sheet.closing && v < .004) { sheetEl.hidden = scrim.hidden = true; sheetEl.replaceChildren(); sheet = null; sp.sheet.set(0); lensTarget(); return; }
        if (sheet.draw) sheet.draw();
    }
    scrim.addEventListener('click', () => closeSheet());
    { let v0 = 0; drag(sheetEl, { y: true, skip: '[data-own],input', start() { v0 = sp.sheet.x; }, move(dx, dy) { const h = sheetEl.offsetHeight; sp.sheet.set(dy > 0 ? v0 - dy / h : v0 + 14 * Math.tanh(-dy / 90) / h); }, end(vx, vy) { if ((1 - sp.sheet.x) * sheetEl.offsetHeight + vy * .18 > 150) closeSheet(vy); else sp.sheet.tune(.42, .8).to(1); } }); }
    const head = t => `<div class="grab"></div><header class="sh-top"><h2 id="sheet-t">${t}</h2><button type="button" class="round" data-x aria-label="關閉">${ic('x')}</button></header>`;
    sheetEl.addEventListener('click', e => { if (e.target.closest('[data-x]')) closeSheet(); });

    /* 購物車：三步＋完成。四步共用 48 條刻度：分隔線 → 取貨日的尺 → 滑動送出 → 48 小時 */
    const order = { chain: 0, store: '', day: 0 };
    const days = Array.from({ length: 48 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5 + i); return { m: d.getMonth() + 1, d: d.getDate(), w: d.getDay() }; });
    if (days[0].w === 1) order.day = 1;
    const wk = '日一二三四五六', dayText = i => `${days[i].m}/${days[i].d} 週${wk[days[i].w]}`, chains = ['7-11', '全家'];
    SH.cart = function () {
        let step = 0; const s2 = { box: new Spring(cart, .36, .75), day: new Spring(order.day, .4, .82), slide: new Spring(0, .4, .8), morph: new Spring(1, .75, 1), lit: new Spring(0, 1.6, 1) };
        sheetEl.innerHTML = head('購物車') + `<ol class="steps" id="steps"><li>盒數</li><li>取貨</li><li>確認</li></ol><div class="sh-body"><canvas class="sh-ticks" aria-hidden="true"></canvas></div>`;
        const body = $('.sh-body', sheetEl), cv = $('canvas', body), tk = new Ticks(cv, 48); tk.ink = ticks.ink; tk.cy = ticks.cy; tk.pk = ticks.pk; let cur = null, prev = null, pane = null; const A = new Float32Array(N * K), C = new Float32Array(N * K), O = new Float32Array(N * K);
        const F = {
            none(o, r) { for (let k = 0; k < 48; k++) put(o, k, r.x + r.w * (k + .5) / 48, r.y + r.h, UP, 0, 1.5, 0); },
            boxes(o, r) { const g = 1.1, st = r.w / (48 + 11 * g); for (let k = 0; k < 48; k++) { const on = clamp(s2.box.x * 4 - k, 0, 1), n = gauss(k + .5 - s2.box.x * 4, 2.4); put(o, k, r.x + (k + .5 + Math.floor(k / 4) * g) * st, r.y + r.h, UP, r.h * (k % 4 ? .40 : .62) * (1 + on * .15) + n * r.h * .22, 2, on ? .4 + on * .6 : (k % 4 ? .24 : .42), 0, on); } },
            dates(o, r) { const g = 21, c = r.x + r.w / 2; for (let k = 0; k < 48; k++) { const x = c + (k - s2.day.x) * g, d = Math.abs(k - s2.day.x), off = days[k].w === 1, n = gauss(d, .55), l = off ? r.h * .16 : r.h * (.36 + .1 * (days[k].d === 1)) + n * r.h * .5; put(o, k, x, r.y + r.h, UP, l, 1.6 + n * 1.6, (off ? .28 : .62) * clamp((r.w / 2 + 6 - Math.abs(x - c)) / 34, 0, 1) + n * .4 * (off ? 0 : 1), off ? 0 : n); } },
            slide(o, r) { for (let k = 0; k < 48; k++) { const u = (k + .5) / 48, on = clamp((s2.slide.x - u) * 24 + .5, 0, 1), n = gauss((u - s2.slide.x) * 48, 3.2) * (s2.slide.x > .01 ? 1 : .4); put(o, k, r.x + r.w * u, r.y + r.h / 2, UP, r.h * (k % 8 ? .36 : .56) + n * r.h * .4, 1.8, .26 + on * .7 + n * .3, 0, on, .5); } },
            ring(o, r) { const cx = r.x + r.w / 2, cy = r.y + r.h / 2, R = r.w / 2; for (let k = 0; k < 48; k++) { const j = (48 - k) % 48, a = j * 7.5 * Math.PI / 180 - Math.PI / 2, on = clamp(s2.lit.x * 49 - j, 0, 1), l = (j % 12 ? 12 : 19) + gauss(s2.lit.x * 49 - j, 2) * 8 * clamp((1 - s2.lit.x) * 20, 0, 1); put(o, k, cx + Math.cos(a) * R, cy + Math.sin(a) * R, a + Math.PI, l, 2.2, .2 + on * .75, on); } }
        };
        const box = pn => { const e = $('.tk', pn); if (!e) return { t: 'none', r: { x: 0, y: 0, w: body.offsetWidth, h: 20 } }; let x = 0, y = 0, q = e; while (q && q !== body) { x += q.offsetLeft; y += q.offsetTop; q = q.offsetParent; } return { t: e.dataset.k, r: { x, y, w: e.offsetWidth, h: e.offsetHeight } }; };
        sheet.draw = () => { F[cur.t](C, cur.r); let o = C; if (prev && s2.morph.x < .999) { F[prev.t](A, prev.r); o = mix(O, A, C, s2.morph.x, 1, 0, 0, 48); } tk.clear(); tk.draw(o); if (cur.t === 'dates') early(clamp(s2.morph.x * 2 - 1, 0, 1)); const k = $('.knob', body); if (k) k.style.transform = `translate3d(${s2.slide.x * (k.parentNode.offsetWidth - 84)}px,0,0)`; const v = $('#day', body); if (v) dayView(); };
        function early(al) { const g = tk.g, r = cur.r, c = r.x + r.w / 2, [R, G, B2] = tk.ink; g.font = '600 13px ' + getComputedStyle(document.body).fontFamily; g.textAlign = 'center'; for (let k = -9; k < 0; k++) { const x = c + (k - s2.day.x) * 21, ed = clamp((r.w / 2 + 6 - Math.abs(x - c)) / 34, 0, 1) * al; if (ed <= 0) continue; const t = k === -5; g.strokeStyle = `rgba(${R},${G},${B2},${ed * (t ? .6 : .2)})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, r.y + r.h - 1); g.lineTo(x, r.y + r.h * (t ? .62 : .84)); g.stroke(); if (t) { g.fillStyle = `rgba(${R},${G},${B2},${ed * .7})`; g.fillText('今天', x, r.y + r.h * .62 - 8); } } }
        const bill = () => `<dl class="sums"><div><dt>磅蛋糕 原味</dt><dd>${cart} 盒・${cart * 10} 片</dd></div><div><dt>運費</dt><dd>開賣前公布</dd></div><div class="tot"><dt>合計（示範價）</dt><dd>${price(cart)}</dd></div></dl>`;
        const V = [
            () => cart ? `<div class="item"><img src="../../images/products/pound.svg" alt=""><div><h3>磅蛋糕</h3><p>原味・10 片／盒</p><div class="stepper"><button type="button" class="round" data-q="-1" aria-label="少一盒">${ic('minus')}</button><b aria-live="polite">${cart}</b><button type="button" class="round" data-q="1" aria-label="多一盒"${cart > 11 ? ' disabled' : ''}>${ic('plus')}</button></div></div></div><div class="tk cartrule" data-k="boxes" data-own role="slider" tabindex="0" aria-label="滑動改盒數" aria-valuemin="1" aria-valuemax="12" aria-valuenow="${cart}"></div>${bill()}<div class="end"><p class="note">含蛋、奶、麩質、杏仁。保存方式與期限依外盒標示。</p><button type="button" class="btn solo" data-n="1">下一步，選取貨</button></div>`
                : `<div class="empty"><div class="ring48 tk" data-k="ring">${ic('bag')}</div><h3>購物車是空的</h3><p class="sub">一格刻度就是一片，滑一下選盒數。</p><button type="button" class="btn solo" data-pick style="width:220px">去選盒數</button></div>`,
            () => `<div><p class="lab">取貨超商</p><div class="seg3 seg2" role="group" aria-label="取貨超商">${chains.map((c, i) => `<button type="button" data-c="${i}" aria-pressed="${i === order.chain}">${c}</button>`).join('')}</div></div><div><label class="lab" for="st">門市名稱<span>試做頁可以不填</span></label><input class="field" id="st" maxlength="40" autocomplete="off" placeholder="例如：內湖門市" value="${order.store.replace(/"/g, '')}"></div><div class="grow"><p class="lab">取貨日<span>下單 5 天後・週一公休</span></p><p class="day-v"><b id="day">${days[order.day].m}/${days[order.day].d}</b><span id="wday">週${wk[days[order.day].w]}</span></p><div class="tk dates" data-k="dates" data-own role="slider" tabindex="0" aria-label="取貨日" aria-valuemin="1" aria-valuemax="48"></div></div><div class="end two"><button type="button" class="btn solo gh" data-n="0">上一步</button><button type="button" class="btn solo" data-n="2">下一步，確認</button></div>`,
            () => `${bill()}<dl class="sums"><div><dt>取貨</dt><dd>${chains[order.chain]}${order.store ? '・' + order.store.replace(/[<>&]/g, '') : ''}</dd></div><div><dt>日期</dt><dd>${dayText(order.day)}</dd></div><div><dt>付款</dt><dd>送出後 48 小時內匯款</dd></div></dl><div class="end"><p class="note">短效期食品，不適用七天鑑賞期。這是試做頁，不會真的送出訂單。</p><div class="slide" data-own><div class="tk" data-k="slide"></div><button type="button" class="knob" aria-label="滑到底送出訂單，也可以按一下">${ic('next')}</button></div><button type="button" class="btn solo gh" data-n="1">上一步</button></div>`,
            () => `<div class="ring48 tk" data-k="ring"><b>48</b><span>小時內匯款</span></div><h3>訂單送出了</h3><p class="sub">${cart} 盒・${dayText(order.day)}・${chains[order.chain]}<br>這是示範，沒有真的送出，也不用匯款。</p><ol class="flow"><li><b>匯款</b>留末五碼</li><li><b>核對</b>用 LINE 通知</li><li><b>製作</b>指定日前做好</li><li><b>取貨</b>到店 7 天內領</li></ol><div class="end" style="width:100%"><button type="button" class="btn solo" data-done>回首頁</button></div>`
        ];
        let shown = -1;
        function dayView() { const i = clamp(Math.round(s2.day.x), 0, 47); if (i === shown) return; if (shown >= 0) tap(3); shown = i; const off = days[i].w === 1; $('#day', body).textContent = `${days[i].m}/${days[i].d}`; $('#day', body).style.opacity = off ? .35 : 1; $('#wday', body).textContent = off ? '週一公休' : '週' + wk[days[i].w]; const r = $('.dates', body); r.setAttribute('aria-valuenow', i + 1); r.setAttribute('aria-valuetext', dayText(i)); }
        const okDay = (i, dir) => { i = clamp(i, 0, 47); if (days[i].w === 1) i += dir || 1; if (i > 47) i = 46; if (i < 0) i = 1; return i; };
        function show(n, dir) {
            step = n; const el = document.createElement('div'); el.className = 'pane' + ['', '', ' confirm', ' fin'][n]; el.innerHTML = V[n](); body.append(el); const old = pane; pane = el; prev = cur; cur = box(el); shown = -1;
            $('#sheet-t').textContent = ['購物車', '怎麼取貨', '確認一下', '完成'][n]; $('#steps').hidden = n === 3 || !cart; $$('#steps li').forEach((e, i) => { e.classList.toggle('on', i === n); e.classList.toggle('done', i <= n); });
            if (old) { if (dir) { const o = { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }; if (!RM) { old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-28 * dir}%)`, opacity: 0 }], { ...o, duration: 300 }).onfinish = () => old.remove(); el.animate([{ transform: `translateX(${60 * dir}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o); } else old.remove(); } else old.remove(); }
            if (prev && dir) { s2.morph.x = 0; s2.morph.v = 0; s2.morph.to(1); } tk.size(body.offsetWidth, body.offsetHeight); if (cur.t === 'ring') { s2.lit.x = 0; s2.lit.v = 0; s2.lit.to(n === 3 ? 1 : 0); } if (cur.t === 'slide') s2.slide.set(0); wire(el); need();
        }
        function bill2(el) { roll($('.stepper b', el), cart, 1); const t = document.createElement('div'); t.innerHTML = bill(); $('.sums', el).replaceWith(t.firstChild); $('.cartrule', el).setAttribute('aria-valuenow', cart); $('[data-q="1"]', el).disabled = cart > 11; }
        function wire(el) {
            const d = $('.dates', el); if (d) { let d0 = 0; drag(d, { down() { s2.day.to(s2.day.x); }, start() { d0 = s2.day.x; }, move(dx) { const v = d0 - dx / 21; s2.day.set(v < 0 ? v / 3 : v > 47 ? 47 + (v - 47) / 3 : v); }, end(vx) { const aim = s2.day.x - vx / 21 * .28, i = okDay(Math.round(aim), aim > s2.day.x ? 1 : -1); order.day = i; s2.day.tune(.5, .82).to(i, -vx / 21); }, tap(e) { const q = rel(d, e), i = okDay(Math.round(s2.day.x + (q.x - q.w / 2) / 21)); order.day = i; s2.day.tune(.45, .82).to(i); } }); keyStep(d, m => { order.day = okDay(order.day + m, m); s2.day.to(order.day); }); }
            const k = $('.knob', el); if (k) { const fin = () => { s2.slide.tune(.3, 1).to(1); tap(16); setTimeout(() => show(3, 1), 240); }; let used = false; drag(k, { move(dx) { s2.slide.set(clamp(dx / (k.parentNode.offsetWidth - 84), 0, 1)); }, end(vx) { if (used) return; if (s2.slide.x + vx / 2600 > .82) { used = true; fin(); } else s2.slide.tune(.45, .68).to(0); } }); k.addEventListener('click', e => { if (!used && (e.detail === 0)) { used = true; fin(); } else if (!used) { s2.slide.tune(.5, .5).to(0, 2.4); } }); }
            const cr = $('.cartrule', el); if (cr) { const at = e => { const q = rel(cr, e); return clamp(q.x / q.w * 12, .3, 12); }, set = v => { const n = clamp(Math.ceil(v), 1, 12); if (n !== cart) { setCart(n); tap(4); bill2(el); } }; drag(cr, { tap(e) { set(at(e)); s2.box.to(cart); }, move(dx, dy, e) { const v = at(e); s2.box.set(v); set(v); }, end() { s2.box.tune(.36, .7).to(cart); } }); keyStep(cr, m => { set(cart + m); s2.box.to(cart); }); }
            const st = $('#st', el); if (st) st.addEventListener('input', () => { order.store = st.value; });
        }
        body.addEventListener('click', e => {
            const n = e.target.closest('[data-n]'), q = e.target.closest('[data-q]'), c = e.target.closest('[data-c]');
            if (n) show(+n.dataset.n, +n.dataset.n > step ? 1 : -1); else if (q) { setCart(cart + +q.dataset.q); tap(5); if (cart) { bill2(pane); s2.box.tune(.36, .7).to(cart); } else show(0, 1); } else if (c) { order.chain = +c.dataset.c; $$('[data-c]', body).forEach((b, i) => b.setAttribute('aria-pressed', i === order.chain)); tap(5); }
            else if (e.target.closest('[data-pick]')) { closeSheet(); if (side(1)) flip(1, -1); go(1); } else if (e.target.closest('[data-done]')) { setCart(0); closeSheet(); go(0); }
        });
        show(0, 0);
    };

    /* 會員卡：可以拿起來轉 */
    SH.member = function () {
        const rx = new Spring(0, .5, .6), ry = new Spring(0, .5, .6); rx.eps = ry.eps = .02;
        sheetEl.innerHTML = head('會員') + `<div class="sh-body"><div class="pane"><div style="perspective:900px"><div class="mcard" data-own><div style="align-items:flex-start"><svg viewBox="-3.3 -2.8 6.6 5.6" aria-hidden="true"><path d="M-1-2.59A2.638 2.638 0 0 0-1 2.59V1.56A1.638 1.638 0 0 1-1-1.56Z"/><path fill-rule="evenodd" d="M0-2.59A2.638 2.638 0 1 1 0 2.59ZM1-1.56V1.56A1.638 1.638 0 0 0 1-1.56Z"/></svg><p>示範會員卡</p></div><div><h3>你的名字</h3><b>Project.CD</b></div></div></div><dl class="rows3"><div><dt>訂單紀錄</dt><dd>登入後看得到</dd></div><div><dt>常用取貨門市</dt><dd>登入後可以設定</dd></div><div><dt>通知方式</dt><dd>LINE</dd></div></dl><div class="end"><p class="note">試做頁沒有接會員資料，登入請到正式官網。</p><a class="btn solo cy" href="../../">到官網登入</a></div></div></div>`;
        const c = $('.mcard', sheetEl); sheet.draw = () => { c.style.transform = `rotateX(${rx.x.toFixed(2)}deg) rotateY(${ry.x.toFixed(2)}deg)`; c.style.setProperty('--mx', 50 + ry.x * 2.4 + '%'); c.style.setProperty('--my', 30 - rx.x * 2.4 + '%'); };
        const mv = e => { const q = rel(c.parentNode, e); ry.tune(.22, .9).to((q.x / q.w - .5) * 34); rx.tune(.22, .9).to(-(q.y / q.h - .5) * 26); }, off = () => { rx.tune(.7, .45).to(0); ry.tune(.7, .45).to(0); };
        c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); mv(e); }); c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.pressure) mv(e); });['pointerup', 'pointercancel', 'pointerleave'].forEach(n => c.addEventListener(n, off));
        rx.v = -90; ry.v = 160; rx.to(0); ry.to(0); need();
    };

    /* 說明：一次一題，左右滑 */
    SH.help = function (key) {
        const h = D.help[key]; let tab = 0, i = 0; const items = () => h.tabs ? h.tabs[tab].items : h.items, x = new Spring(0, .42, .86); x.eps = .002;
        sheetEl.innerHTML = head(h.title) + (h.tabs ? `<div class="seg3 seg2" role="group" aria-label="${h.title}">${h.tabs.map((t, k) => `<button type="button" data-tb="${k}" aria-pressed="${!k}">${t.label}</button>`).join('')}</div>` : '') + `<div class="sh-body" data-own style="touch-action:none;overflow:hidden;margin:0 -20px"></div><nav class="pager" aria-label="換題"><button type="button" class="round" data-s="-1" aria-label="上一題">${ic('back')}</button><p aria-live="polite"></p><button type="button" class="round" data-s="1" aria-label="下一題">${ic('next')}</button></nav>`;
        const body = $('.sh-body', sheetEl), pg = $('.pager p', sheetEl);
        const build = () => { body.innerHTML = items().map((q, k) => `<article class="qa" style="padding-left:24px;padding-right:24px">${q[3] ? '<figure class="logofig">' + $('.logofig svg').outerHTML + '</figure>' : ''}<h3>${q[0]}</h3><p>${q[1]}</p>${q[2] ? `<a class="btn solo" style="margin-top:24px" href="${q[2].href}"${/^http/.test(q[2].href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${q[2].label}</a>` : ''}</article>`).join(''); sync(); };
        const sync = () => { const n = items().length; pg.innerHTML = `${i + 1} <span>/ ${n}</span>`; $$('[data-s]', sheetEl).forEach(b => { b.disabled = b.dataset.s < 0 ? i === 0 : i === n - 1; }); $$('.qa', body).forEach((e, k) => { e.inert = k !== i; }); };
        const to = (n, v) => { n = clamp(n, 0, items().length - 1); if (n !== i) tap(5); i = n; x.to(n, v); sync(); };
        sheet.draw = () => { $$('.qa', body).forEach((e, k) => { const d = k - x.x; e.style.visibility = Math.abs(d) < 1 ? '' : 'hidden'; e.style.transform = `translate3d(${(d * 100).toFixed(2)}%,0,0)`; e.style.opacity = clamp(1 - Math.abs(d) * 1.1, 0, 1).toFixed(3); }); };
        let x0 = 0; drag(body, { skip: 'a', start() { x0 = x.x; }, move(dx) { const v = x0 - dx / body.offsetWidth, m = items().length - 1; x.set(v < 0 ? v / 3 : v > m ? m + (v - m) / 3 : v); }, end(vx) { const w = body.offsetWidth; to(clamp(Math.round(x.x - vx / w * .22), Math.round(x0) - 1, Math.round(x0) + 1), -vx / w); } });
        sheetEl.onclick = e => { const s = e.target.closest('[data-s]'), t = e.target.closest('[data-tb]'); if (s) to(i + +s.dataset.s); if (t) { tab = +t.dataset.tb; i = 0; x.set(0); $$('[data-tb]', sheetEl).forEach((b, k) => b.setAttribute('aria-pressed', k === tab)); build(); sheet.draw(); need(); } };
        build(); sheet.draw(); need();
    };

    /* ── 深淺色：從按鈕擴散 ── */
    const themeBtn = $('#theme'), isDark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
    function theme() {
        const d = isDark(), rgb = d ? [245, 245, 247] : [29, 29, 31]; ticks.colors(rgb, d ? [85, 221, 225] : [0, 168, 176], d ? [255, 126, 179] : [240, 92, 156]);
        themeBtn.innerHTML = ic(d ? 'sun' : 'moon') + `<span>${d ? '淺色' : '深色'}</span>`; $('meta[name="theme-color"]').content = d ? '#000000' : '#E9E9EE'; need();
    }
    themeBtn.addEventListener('click', e => {
        const next = isDark() ? 'light' : 'dark', run = () => { root.dataset.theme = next; try { localStorage.setItem('cd-theme', next); } catch (x) { } theme(); paint(); }; tap(8);
        if (!document.startViewTransition || RM) { run(); return; } const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(run).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.4,0,.1,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

    /* ── 開場：一條尺量完載入，彎成轉盤 ── */
    [['#q-box', 1], ['#q-pcs', 10], ['#q-sum', price(1)], ['#go-name', '產品'], ['#r-no', 1]].forEach(([s, v]) => { $(s).dataset.v = v; $(s).textContent = v; });
    const slow = matchMedia('(prefers-reduced-motion: reduce)').matches; root.classList.add('booting'); theme(); setRound(1); slots.forEach((_, i) => faces0(i)); setCart(0);
    function faces0(i) { const b = $('.back', slots[i]); if (b) b.inert = !wide; }
    function start() { if (booted) return; booted = true; bootMix = !slow; S.load = 1; measure(); root.classList.remove('booting'); if (slow) sp.boot.set(1); else { sp.boot.x = 0; sp.boot.to(1); } need(); setTimeout(() => { waveT = 1.7; need(); }, 1500); if (!slow) { hint(2600, () => { sp.dial.tune(.7, .5).to(-13); setTimeout(() => { if (!used) sp.dial.tune(.8, .55).to(0); }, 260); }); hint(4600, () => { if (wide) return; flips[0].tune(.8, .8).to(-17); setTimeout(() => { if (!used) flips[0].tune(.8, .5).to(0); }, 300); }); } }
    let used = false; ['pointerdown', 'wheel', 'keydown'].forEach(n => addEventListener(n, () => { used = true; }, { capture: true, passive: true, once: true }));
    const hint = (ms, fn) => setTimeout(() => { if (!used && page === 0 && !sheet && !document.hidden) fn(); }, ms);
    addEventListener('resize', () => { stop(); p = Math.max(0, page); measure(); settle(); later(); });
    const ids = slots.map(e => e.id), h0 = ids.indexOf(location.hash.slice(1));
    measure(); settle(); if (h0 > 0) { go(h0, true); }
    const wait = [document.fonts.ready, ...$$('img').map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))]; let got = 0; wait.forEach(w => Promise.resolve(w).then(() => { got++; S.load = got / wait.length; need(); if (got === wait.length) setTimeout(start, 260); })); setTimeout(start, 2600);
    document.fonts.ready.then(() => { measure(); }); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', measure);
    window.NEXT = { go, at(v) { stop(); p = v; settle(); later(); need(); }, flip, openSheet, closeSheet, setQty, setRound, addToCart, sp, flips, scroller, get p() { return p; }, get moving() { return gliding; }, get cart() { return cart; }, get qty() { return qty; }, get round() { return round; }, get pick() { return pick; }, get page() { return page; }, side, get wide() { return wide; }, get sheet() { return sheet; }, get booted() { return booted && !bootMix; } };
})();
