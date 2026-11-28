/* 抽卡機封面（2026-11-29 擁有者：手機以卡片介面為主）
   手機版（寬 ≤1024）：首頁是一台滿版抽卡機。往上滑一次，機器從出卡口吐出下一張卡；
   再往上滑，這張卡被吸回機器，接著吐出下一張；往下滑倒著來。
   順序：封面（只有機器）→ 產品 → 品牌故事 → 人物 → 虛擬咖啡甜點店 → 商城 → 頁尾。
   頁面本身不捲動，每一步都由手指上下滑、滑鼠滾輪、鍵盤或導覽列切換。
   電腦版維持原本的往下捲動，不受影響。 */
(function () {
    const mq = window.matchMedia('(max-width: 1024px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    // 出卡口在機器圖上的位置（占圖片寬高的比例），換圖要跟著量
    const SLOT = { x: 0.5, y: 0.603, w: 0.48 }; // images/gacha-machine.webp：出卡口黑色開口 y 58.5%–62.1%、x 24.7%–75.1%
    const EJECT_MS = 950;
    const SUCK_MS = 560;

    let steps = [];          // [{ el, frame, nav }]，第 0 步是只有機器的封面
    let current = 0;
    let busy = false;
    let pending = 0;
    let runId = 0;
    let queued = null;
    let on = false;
    let stage, machine, hint;

    const navFor = i => {
        const id = steps[i]?.el?.id || '';
        if (i === 0) return '#home';
        if (id === 'products') return '#products';
        if (id.startsWith('brand-part')) return '#brand';
        return '#shop';
    };

    function build() {
        stage = document.querySelector('.gacha-stage');
        machine = stage?.querySelector('.gacha-machine');
        hint = stage?.querySelector('.gacha-hint');
        const pick = sel => document.querySelector(sel);
        const list = [
            [pick('#products'), '.product-carousel'],
            [pick('#brand-part-story'), '.brand-part-frame'],
            [pick('#brand-part-people'), '.brand-part-frame'],
            [pick('#brand-part-building'), '.brand-part-frame'],
            [pick('#shop'), '.xpanel-store'],
            [pick('#footer'), '.site-footer-inner']
        ];
        steps = [{ el: null }].concat(list.filter(([el]) => el).map(([el, f]) => ({
            el, sel: f, frame: f ? el.querySelector(f) : null
        })));
    }

    // 算出「卡片縮成出卡口寬度、底邊對齊出卡口」需要的位移與縮放，寫進 CSS 變數給動畫用
    function measure(step) {
        if (!step.frame || !machine) return;
        const slot = slotRect();
        const slotY = slot.y, slotW = slot.w;
        const vh = window.innerHeight;
        if (!step.frame) step.frame = step.el.querySelector(step.sel);
        const f = step.frame;
        if (!f) return;
        const prev = f.style.animation;
        f.style.animation = 'none';
        const r = f.getBoundingClientRect();
        f.style.animation = prev;
        const s = Math.min(1, slotW / r.width);
        const dx = slot.cx - (r.left + r.width / 2);
        const el = step.el;
        el.style.setProperty('--g-s', s.toFixed(4));
        el.style.setProperty('--g-x', dx.toFixed(1) + 'px');
        el.style.setProperty('--g-out', (slotY - r.bottom).toFixed(1) + 'px');
        el.style.setProperty('--g-in', (slotY - r.bottom + r.height * s + 8).toFixed(1) + 'px');
        el.style.setProperty('--g-clip', Math.max(0, vh - slotY).toFixed(1) + 'px');
    }
    // 出卡口在畫面上的位置：用機器圖實際畫出來的框去算（Safari 網址列伸縮時 innerHeight 不準）
    function slotRect() {
        const mr = machine.getBoundingClientRect();
        const nw = machine.naturalWidth || 936, nh = machine.naturalHeight || 1664;
        const scale = Math.max(mr.width / nw, mr.height / nh);   // object-fit: cover
        const dw = nw * scale, dh = nh * scale;
        const left = mr.left + (mr.width - dw) / 2, top = mr.top + (mr.height - dh) / 2;
        const r = { cx: left + dw * SLOT.x, y: top + dh * SLOT.y, w: dw * SLOT.w };
        stage.style.setProperty('--slot-y', (r.y - mr.top).toFixed(1) + 'px');
        stage.style.setProperty('--slot-w', r.w.toFixed(1) + 'px');
        return r;
    }

    function setNav(i) {
        const href = navFor(i);
        document.querySelectorAll('.nav-links a[href^="#"]').forEach(a => a.classList.toggle('active', a.getAttribute('href') === href));
        if (hint) hint.classList.toggle('is-hidden', i !== 0);
    }

    function show(step, visible) {
        if (!step.el) return;
        step.el.classList.toggle('is-out', visible);
        step.el.inert = !visible;
    }

    function play(step, name, ms) {
        return new Promise(resolve => {
            if (!step.el) return resolve();
            const el = step.el;
            if (reduce.matches) {
                el.classList.add('is-anim');
                el.animate([{ opacity: name === 'in' ? 1 : 0 }, { opacity: name === 'in' ? 0 : 1 }], { duration: 220, fill: 'none' })
                    .finished.catch(() => {}).then(() => { el.classList.remove('is-anim'); resolve(); });
                return;
            }
            measure(step);
            el.classList.add('is-anim', 'g-' + name);
            el.style.setProperty('--g-ms', ms + 'ms');
            if (name === 'out' && stage) stage.classList.add('is-ejecting');
            setTimeout(() => {
                el.classList.remove('is-anim', 'g-' + name);
                if (stage) stage.classList.remove('is-ejecting');
                resolve();
            }, ms + 30);
        });
    }

    // 連續滑動要從「最後一次要去的那張」往下算，不是從畫面上還在動的那張算
    const aim = () => (queued !== null ? queued : busy ? pending : current);
    const clamp = i => Math.max(0, Math.min(steps.length - 1, i));
    async function go(target) {
        if (!on) return;
        target = clamp(target);
        if (busy) { queued = target; setNav(target); return; }
        if (target === current) return;
        busy = true;
        pending = target;
        const id = runId;
        const from = steps[current];
        setNav(target);
        if (from.el) {
            await play(from, 'in', SUCK_MS);
            if (id !== runId) return;
            show(from, false);
        }
        // 吸回的時候又滑了：直接吐最新要去的那張，不先吐一張又馬上收回
        if (queued !== null) { target = queued; queued = null; }
        current = target;
        const to = steps[target];
        if (to.el) {
            show(to, true);
            await play(to, 'out', EJECT_MS);
            if (id !== runId) return;
            focusCard(to);
        }
        busy = false;
        if (queued !== null) { const q = queued; queued = null; if (q !== current) go(q); }
    }
    // 換卡後把鍵盤焦點和報讀交給新卡（舊卡 inert 後焦點會掉回頁首）
    function focusCard(step) {
        const live = document.querySelector('.gacha-live');
        const name = step.el.getAttribute('aria-label') || step.el.querySelector('h2, h3')?.textContent || '';
        if (live) live.textContent = name.trim();
        if (step.el.contains(document.activeElement)) return;
        if (!step.el.hasAttribute('tabindex')) step.el.tabIndex = -1;
        step.el.focus({ preventScroll: true });
    }

    function jump(target) {
        steps.forEach((s, i) => show(s, i === target));
        current = target;
        setNav(target);
    }

    /* 輸入：手指上下滑、滾輪、鍵盤 */
    const modalOpen = () => !!document.querySelector('.modal-overlay.active, #cart-modal.active, #account-modal.active, #auth-modal.active, dialog[open], [aria-modal="true"].active');
    const zoomed = () => (window.visualViewport?.scale || 1) > 1.01; // 放大來看字時，單指拖動是在移畫面，不是換卡
    const blocked = t => !!(t && t.closest && t.closest('[role="dialog"], dialog, .modal-overlay, .modal-container, input, textarea, select')) || modalOpen();
    let touch = null;
    function onTouchStart(e) {
        if (!on || e.touches.length !== 1 || zoomed() || blocked(e.target)) { touch = null; return; }
        touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() };
    }
    function onTouchEnd(e) {
        if (!touch) return;
        const p = e.changedTouches[0];
        const dx = p.clientX - touch.x, dy = p.clientY - touch.y;
        const fast = Math.abs(dy) > 24 && Math.abs(dy) / (performance.now() - touch.t) > 0.35;
        touch = null;
        if (zoomed() || modalOpen()) return;
        if (Math.abs(dy) < Math.abs(dx) * 1.2) return;   // 橫向滑交給卡片左右切換
        if (Math.abs(dy) >= 50 || fast) go(aim() + (dy < 0 ? 1 : -1));
    }
    let wheelSum = 0, wheelTimer = 0, wheelLock = 0;
    function onWheel(e) {
        if (!on || e.ctrlKey || blocked(e.target)) return;   // ctrl＋滾輪是觸控板縮放
        e.preventDefault();
        wheelSum += e.deltaY;
        clearTimeout(wheelTimer);
        wheelTimer = setTimeout(() => { wheelSum = 0; }, 220);
        if (Math.abs(wheelSum) < 60 || performance.now() < wheelLock) return;
        go(aim() + (wheelSum > 0 ? 1 : -1));
        wheelSum = 0;
        wheelLock = performance.now() + 650;
    }
    function onKey(e) {
        if (!on || blocked(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
        const space = e.key === ' ';
        const down = ['ArrowDown', 'PageDown'].includes(e.key) || (space && !e.shiftKey);
        const up = ['ArrowUp', 'PageUp'].includes(e.key) || (space && e.shiftKey);
        if (!down && !up) return;
        // 按鈕、摺疊列、頁籤自己會用到空白鍵和方向鍵
        if (e.target.closest && e.target.closest('button, a, summary, [role="tab"], [role="tablist"], [role="button"], [role="slider"]')) return;
        e.preventDefault();
        go(aim() + (down ? 1 : -1));
    }
    // 導覽列和頁面裡的 #產品／#品牌／#商城 連結：改成切到那一步
    function onLink(e) {
        if (!on || modalOpen()) return;   // 彈窗開著時讓彈窗自己處理（例如空購物車的「去逛逛」要先關彈窗）
        const a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a) return;
        const href = a.getAttribute('href');
        const i = href === '#home' ? 0 : steps.findIndex((s, n) => n > 0 && navFor(n) === href);
        if (i < 0) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        go(i);
    }

    // 頁尾卡的四邊留白跟商城卡一樣（變數算法寫在商城卡的 CSS 裡，直接抄算好的值）；轉向時要重抄
    function copyFooterPad() {
        const shop = document.getElementById('shop'), foot = document.getElementById('footer');
        if (!shop || !foot) return;
        const c = getComputedStyle(shop);
        foot.style.setProperty('--g-pad', `${c.paddingTop} ${c.paddingRight} ${c.paddingBottom} ${c.paddingLeft}`);
    }
    let navTimer = 0;
    let ready = false;
    function enable() {
        if (on || !ready) return;
        build();
        if (!stage || steps.length < 2) return;
        // 從電腦版縮窄過來：停在原本看到的那一區
        let startStep = 0;
        if (window.scrollY > 0 || document.body.scrollTop > 0) {
            const mid = window.innerHeight / 2;
            steps.forEach((s, i) => { if (s.el) { const r = s.el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) startStep = i; } });
        }
        on = true;
        root.classList.add('gacha');
        window.scrollTo(0, 0);
        document.body.scrollTop = 0;
        steps.forEach(s => s.el && s.el.classList.add('gacha-slide'));
        copyFooterPad();
        if (machine) slotRect();
        const hashStep = { '#products': 1, '#brand': 2, '#shop': steps.findIndex(s => s.el && s.el.id === 'shop') }[location.hash];
        jump(hashStep > 0 ? hashStep : startStep);
        // 導覽列高亮的觀察者會在一開始全部觸發一次，等它跑完再蓋回正確的選項
        clearTimeout(navTimer);
        navTimer = setTimeout(() => on && setNav(current), 60);
    }
    function disable() {
        if (!on) return;
        on = false;
        runId++;
        busy = false;
        queued = null;
        clearTimeout(navTimer);
        root.classList.remove('gacha');
        if (stage) stage.classList.remove('is-ejecting');
        steps.forEach(s => {
            if (!s.el) return;
            s.el.classList.remove('gacha-slide', 'is-out', 'is-anim', 'g-in', 'g-out');
            s.el.inert = false;
        });
    }
    function sync() {
        if (!mq.matches) return disable();
        if (!on) return enable();
        copyFooterPad();   // 手機轉向：留白和出卡口重算
        if (machine) slotRect();
    }

    function init() {
        document.addEventListener('touchstart', onTouchStart, { passive: true });
        document.addEventListener('touchend', onTouchEnd, { passive: true });
        document.addEventListener('wheel', onWheel, { passive: false });
        document.addEventListener('keydown', onKey);
        document.addEventListener('click', onLink, true);
        mq.addEventListener('change', sync);
        window.addEventListener('resize', sync); // 有些瀏覽器拉寬視窗時不一定觸發 change，多一道保險
        // 產品卡是 script.js 之後才產生的：等產品卡出現再開始，才不會漏掉第一張。
        // 4 秒還沒出現就先用其他卡開始，之後產品卡出來再重新整理一次步驟。
        const has = () => !!document.querySelector('#products .product-carousel');
        const start = () => { ready = true; sync(); };
        if (has()) { start(); return; }
        const wait = new MutationObserver(() => {
            if (!has()) return;
            wait.disconnect();
            clearTimeout(giveUp);
            if (on) disable();
            start();
        });
        wait.observe(document.body, { childList: true, subtree: true });
        const giveUp = setTimeout(start, 4000);
    }
    window.gachaStage = { go: i => go(i), get step() { return current; }, get count() { return steps.length; } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
