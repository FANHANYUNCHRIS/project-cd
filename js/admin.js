/* =========================================
   訂單後台（admin.html）— 2026-12-06 重做
   - 手機優先：依取貨日分組的訂單卡，今天／過期沒處理的排最上面
   - 一鍵撥電話、搜尋、待處理／已完成／已取消篩選、本月營業額
   - 標「已完成」時幫會員加點數與累計消費（同一筆寫入，不會只成功一半）
   安全：
   - 程式裡不再寫店主信箱，只放它的 SHA-256 雜湊，用來決定要不要顯示後台畫面；
     真正擋人的是 Firebase 的資料庫規則（不是店主就讀不到 orders）。
   - 客人填的所有文字一律當純文字顯示（esc），不能在後台偷跑程式。
   - 客人手機送來的金額會和商品定價對一次，對不上就在卡片上提醒。
   網址加 ?demo=1 會用假訂單示範，不登入、不寫進資料庫。
   ========================================= */
document.addEventListener('DOMContentLoaded', () => {

    const OWNER_HASH = 'bd676092e81b7626884ada9a6f629e24bc3a27d0ddf68b640f09abaa1c7c6b99';
    // 商品定價（和 js/script.js 的 productsData 對齊；改價格時兩邊都要改）
    const PRICE_LIST = {
        '1': { name: '土鳳梨酥', price: 500 },
        '2': { name: '原味磅蛋糕', price: 500 },
        '3': { name: '巧克力磅蛋糕', price: 500 },
        '4': { name: '檸檬磅蛋糕', price: 500 }
    };
    // 2026-12-15 擁有者：加「已收款」。待收款 → 已收款（對完帳）→ 已完成（出貨）；「待處理」分頁＝還沒完成的（待收款＋已收款）
    const STATUS = { new: '待收款', paid: '已收款', completed: '已完成', cancelled: '已取消' };
    const FILTER_LABEL = { new: '待處理', completed: '已完成', cancelled: '已取消', all: '全部' };
    const isOpen = s => s === 'new' || s === 'paid';
    const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
    const DEMO = new URLSearchParams(location.search).get('demo') === '1';

    const $ = id => document.getElementById(id);
    const loginSec = $('ad-login'), loginForm = $('ad-login-form'), loginErr = $('ad-login-error');
    const denied = $('ad-denied'), ordersSec = $('ad-orders'), loading = $('ad-loading');
    const logoutBtn = $('ad-logout'), list = $('ad-list'), empty = $('ad-empty');
    const searchInput = $('ad-search'), toastEl = $('ad-toast');
    const segBtns = [...document.querySelectorAll('.ad-seg button')];

    let orders = [];
    let filter = 'new';
    let query = '';
    let unsubscribe = null;

    /* ---------- 小工具 ---------- */
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }
    const money = n => (Number(n) || 0).toLocaleString('zh-TW');
    function todayStr(offset = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    function dateLabel(str) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return '沒有取貨日';
        const [y, m, d] = str.split('-').map(Number);
        return `${m}/${d}（${WEEK[new Date(y, m - 1, d).getDay()]}）`;
    }
    async function sha256(text) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let toastTimer;
    function toast(msg) {
        toastEl.textContent = msg;
        toastEl.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
    }
    function show(state) {
        loading.hidden = state !== 'loading';
        loginSec.hidden = !(state === 'login' || state === 'denied');
        loginForm.hidden = state !== 'login';
        denied.hidden = state !== 'denied';
        ordersSec.hidden = state !== 'orders';
        logoutBtn.hidden = !(state === 'orders' || state === 'denied') || DEMO;
    }

    /* 金額核對：小計要等於各品項單價×數量，已知商品的單價要等於定價 */
    function priceProblem(order) {
        const items = order.items || [];
        let sum = 0;
        for (const it of items) {
            const qty = Number(it.qty) || 0;
            const price = Number(it.price) || 0;
            if (qty <= 0 || !Number.isInteger(qty)) return '有品項的數量不正常';
            const known = PRICE_LIST[it.productId];
            if (known && price !== known.price) return `${it.name || known.name} 單價是 ${money(price)}，定價是 ${money(known.price)}`;
            sum += price * qty;
        }
        if (sum !== Number(order.subtotal)) return `小計 ${money(order.subtotal)} 和品項加總 ${money(sum)} 對不上`;
        return '';
    }

    /* ---------- 畫面 ---------- */
    function matches(o) {
        const st = o.status || 'new';
        if (filter === 'new' ? !isOpen(st) : (filter !== 'all' && st !== filter)) return false;
        if (!query) return true;
        const hay = [o.customerName, o.phone, o.note, o.pickupStore, o.email, ...(o.items || []).map(i => i.name)].join(' ').toLowerCase();
        return hay.includes(query);
    }

    function renderStats() {
        const today = todayStr();
        const month = today.slice(0, 7);
        const live = orders.filter(o => (o.status || 'new') !== 'cancelled');
        $('ad-stat-today').textContent = live.filter(o => o.pickupDate === today).length;
        $('ad-stat-month-label').textContent = `${Number(month.slice(5))} 月營收`;
        $('ad-stat-month').textContent = money(orders
            .filter(o => o.status === 'completed' && (o.pickupDate || '').startsWith(month))
            .reduce((s, o) => s + (Number(o.subtotal) || 0), 0));
        const openCount = orders.filter(o => isOpen(o.status || 'new')).length;
        segBtns.forEach(b => {
            const f = b.dataset.filter;
            b.innerHTML = `${FILTER_LABEL[f]}${f === 'new' && openCount ? `<span class="ad-seg-count">${openCount}</span>` : ''}`;
        });
    }

    function orderCard(o) {
        const status = o.status || 'new';
        const late = isOpen(status) && o.pickupDate && o.pickupDate < todayStr();
        const created = o.createdAt && o.createdAt.toDate ? o.createdAt.toDate() : null;
        const createdText = created
            ? `${created.getMonth() + 1}/${created.getDate()} 下單`
            : '';
        const problem = priceProblem(o);
        const phone = String(o.phone || '').trim();
        const tel = phone.replace(/[^\d+]/g, '');
        const items = (o.items || []).map(it => `${esc(it.name)} × ${esc(it.qty)}`).join('、');
        const statusBtns = Object.keys(STATUS).map(k =>
            `<button type="button" data-status="${k}" aria-pressed="${k === status}">${STATUS[k]}</button>`).join('');
        const cls = ['ad-order', late && 'ad-order--late', status === 'completed' && 'ad-order--done', status === 'cancelled' && 'ad-order--cancelled'].filter(Boolean).join(' ');

        // 2026-12-07 簡化：名字＋金額一行、買了什麼一行、電話＋下單時間一行，狀態改成一條分段開關
        return `
        <article class="${cls}" data-id="${esc(o.id)}">
            <div class="ad-order-top">
                <p class="ad-name">${esc(o.customerName) || '（沒填姓名）'}</p>
                <b class="ad-total">$${money(o.subtotal)}</b>
            </div>
            <p class="ad-items">${items}</p>
            ${o.pickupStore ? `<p class="ad-store">取貨：${esc(o.pickupChain || '')} ${esc(o.pickupStore)}</p>` : ''}
            <p class="ad-meta">${tel ? `<a class="ad-call" href="tel:${esc(tel)}" aria-label="打電話給 ${esc(o.customerName)}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>${esc(phone)}</a>` : ''}<span>${esc(createdText)}</span></p>
            ${problem ? `<p class="ad-warn">金額不符：${esc(problem)}</p>` : ''}
            ${o.note ? `<p class="ad-note">${esc(o.note)}</p>` : ''}
            <div class="ad-status" role="group" aria-label="訂單狀態">${statusBtns}</div>
        </article>`;
    }

    // 2026-12-24：會員申請刪除帳號。帳號只能到 Firebase 後台刪，這裡負責提醒，並列出 30 天期限和要刪的編號
    function renderDeletes(users) {
        const box = $('ad-deletes');
        const day = d => `${d.getMonth() + 1}/${d.getDate()}`;
        box.hidden = !users.length;
        box.innerHTML = !users.length ? '' : `<h2>申請刪除帳號（${users.length}）</h2>` + users.map(u => {
            const at = u.deleteRequestedAt && u.deleteRequestedAt.toDate ? u.deleteRequestedAt.toDate() : new Date();
            const due = new Date(at); due.setDate(due.getDate() + 30);
            return `<p><b>${esc(u.displayName) || '（沒填姓名）'}</b><span>${esc(u.email)}</span><span>${day(at)} 申請，${day(due)} 前要處理</span><small>編號 ${esc(u.id)}</small></p>`;
        }).join('') + '<p class="ad-deletes-how">先確認沒有未完成的訂單，再到 Firebase 後台刪除這個編號的登入帳號、會員資料和購物車。</p>';
    }

    // 2026-12-24 擁有者：客人改姓名、電話、生日要先經過店主。列出「原本 → 新的」，按同意才更新
    let changeUsers = [];
    function renderChanges(users) {
        changeUsers = users;
        const box = $('ad-changes');
        const names = { displayName: '姓名', phone: '電話', birthday: '生日' };
        box.hidden = !users.length;
        box.innerHTML = !users.length ? '' : `<h2>申請修改資料（${users.length}）</h2>` + users.map(u => {
            const at = u.changeRequestedAt && u.changeRequestedAt.toDate ? u.changeRequestedAt.toDate() : new Date();
            const req = u.changeRequest || {};
            const rows = Object.keys(names).filter(k => (req[k] || '') !== (u[k] || ''))
                .map(k => `<dt>${names[k]}</dt><dd><s>${esc(u[k]) || '沒填'}</s> → <b>${esc(req[k]) || '清空'}</b></dd>`).join('');
            return `<article data-uid="${esc(u.id)}"><p><b>${esc(u.displayName) || '（沒填姓名）'}</b><span>${esc(u.email)}</span><span>${at.getMonth() + 1}/${at.getDate()} 申請</span></p><dl>${rows}</dl>
                <div class="ad-changes-btns"><button type="button" data-ok="0">退回</button><button type="button" data-ok="1">同意修改</button></div></article>`;
        }).join('');
    }
    $('ad-changes').addEventListener('click', async e => {
        const btn = e.target.closest('button[data-ok]');
        if (!btn) return;
        const card = btn.closest('article');
        const user = changeUsers.find(u => u.id === card.dataset.uid);
        const ok = btn.dataset.ok === '1';
        const btns = card.querySelectorAll('button');
        btns.forEach(b => { b.disabled = true; });
        try {
            await source.answerChange(user, ok);
            renderChanges(changeUsers.filter(u => u !== user));
            toast(ok ? '已更新會員資料' : '已退回申請');
        } catch (err) {
            console.error('處理修改申請失敗', err);
            toast(err.message === 'changed' ? '客人改過或取消了申請，請重新整理再看' : '沒有存成功，請再試一次');
            btns.forEach(b => { b.disabled = false; });
        }
    });

    function render() {
        renderStats();
        const today = todayStr(), tomorrow = todayStr(1);
        const shown = orders.filter(matches);
        // 待處理：日期由近到遠（過期的最前面）；已完成／已取消／全部：最新的在前
        const asc = filter === 'new';
        shown.sort((a, b) => {
            const da = a.pickupDate || '', db = b.pickupDate || '';
            return asc ? da.localeCompare(db) : db.localeCompare(da);
        });

        const groups = [];
        shown.forEach(o => {
            const late = isOpen(o.status || 'new') && o.pickupDate && o.pickupDate < today;
            const key = late ? 'late' : (o.pickupDate || 'none');
            let g = groups.find(x => x.key === key);
            if (!g) { g = { key, items: [] }; groups.push(g); }
            g.items.push(o);
        });
        // 「過期沒處理」永遠在最上面
        groups.sort((a, b) => (b.key === 'late') - (a.key === 'late'));

        list.innerHTML = groups.map(g => {
            let title, cls = '';
            if (g.key === 'late') { title = '逾期未處理'; cls = 'ad-group--late'; }
            else if (g.key === today) { title = `今天 ${dateLabel(g.key)}`; cls = 'ad-group--today'; }
            else if (g.key === tomorrow) title = `明天 ${dateLabel(g.key)}`;
            else title = dateLabel(g.key);
            const boxes = g.items.reduce((s, o) => s + (o.items || []).reduce((t, i) => t + (Number(i.qty) || 0), 0), 0);
            return `<section class="ad-group ${cls}">
                <h2 class="ad-group-head"><strong>${esc(title)}</strong><span class="ad-group-sum">${boxes} 條</span></h2>
                <div class="ad-group-list">${g.items.map(orderCard).join('')}</div>
            </section>`;
        }).join('');

        empty.hidden = shown.length > 0;
        if (!shown.length) {
            empty.textContent = query ? '找不到訂單'
                : filter === 'new' ? '沒有待處理的訂單' : '沒有訂單';
        }
    }

    /* ---------- 篩選、搜尋 ---------- */
    segBtns.forEach(b => b.addEventListener('click', () => {
        filter = b.dataset.filter;
        segBtns.forEach(x => x.setAttribute('aria-selected', String(x === b)));
        render();
    }));
    searchInput.addEventListener('input', () => {
        query = searchInput.value.trim().toLowerCase();
        render();
    });

    /* ---------- 改狀態 ---------- */
    list.addEventListener('click', async e => {
        const btn = e.target.closest('.ad-status button');
        if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
        const card = btn.closest('.ad-order');
        const order = orders.find(o => o.id === card.dataset.id);
        if (!order) return;
        const next = btn.dataset.status;
        if (next === 'cancelled' && !confirm(`確定取消 ${order.customerName || '這位客人'} 的訂單？`)) return;

        const btns = card.querySelectorAll('.ad-status button');
        btns.forEach(b => { b.disabled = true; });
        try {
            await source.setStatus(order, next);
            toast(next === 'completed' ? `已完成，會員加 ${Math.floor((Number(order.subtotal) || 0) / 10)} 點`
                : next === 'cancelled' ? '已取消訂單' : next === 'paid' ? '已收款，可以開始做了' : '已改回待收款');
        } catch (err) {
            console.error('更新訂單失敗', err);
            toast('沒有改成功，請再試一次');
            btns.forEach(b => { b.disabled = false; });
        }
    });

    /* ---------- 資料來源：正式（Firebase）或示範 ---------- */
    const source = DEMO ? demoSource() : firebaseSource();

    function firebaseSource() {
        const auth = firebase.auth();
        const db = firebase.firestore();
        // 手機上把資料存一份在本機：第二次打開先顯示上次的資料，再背景更新成最新，不用乾等連線
        db.enablePersistence({ synchronizeTabs: true }).catch(() => {});

        loginForm.addEventListener('submit', async e => {
            e.preventDefault();
            loginErr.hidden = true;
            const btn = $('ad-login-btn');
            btn.disabled = true;
            btn.textContent = '登入中…';
            try {
                await auth.signInWithEmailAndPassword($('ad-email').value.trim(), $('ad-password').value);
                loginForm.reset();
            } catch (err) {
                const msg = {
                    'auth/invalid-email': '信箱格式不正確',
                    'auth/invalid-credential': '信箱或密碼錯誤',
                    'auth/wrong-password': '信箱或密碼錯誤',
                    'auth/user-not-found': '信箱或密碼錯誤',
                    'auth/too-many-requests': '試太多次了，請稍後再試'
                }[err.code];
                loginErr.textContent = msg || `登入失敗（${err.code}）`;
                loginErr.hidden = false;
            } finally {
                btn.disabled = false;
                btn.textContent = '登入';
            }
        });
        logoutBtn.addEventListener('click', () => auth.signOut());

        auth.onAuthStateChanged(async user => {
            if (unsubscribe) { unsubscribe(); unsubscribe = null; }
            renderDeletes([]);
            renderChanges([]);
            if (!user) { show('login'); return; }
            const isOwner = user.email && (await sha256(user.email.trim().toLowerCase())) === OWNER_HASH;
            if (!isOwner) { show('denied'); return; }
            show('loading');
            db.collection('users').where('deleteRequestedAt', '>', new Date(0)).get()
                .then(snap => renderDeletes(snap.docs.map(d => ({ ...d.data(), id: d.id }))))
                .catch(err => { console.error('讀取刪除申請失敗', err); toast('刪除帳號申請讀取失敗'); });
            db.collection('users').where('changeRequestedAt', '>', new Date(0)).get()
                .then(snap => renderChanges(snap.docs.map(d => ({ ...d.data(), id: d.id }))))
                .catch(err => { console.error('讀取修改申請失敗', err); toast('修改資料申請讀取失敗'); });
            unsubscribe = db.collection('orders').onSnapshot({ includeMetadataChanges: true }, snap => {
                if (snap.empty && snap.metadata.fromCache) return; // 本機還沒有資料：等網路那份
                orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                show('orders');
                render();
            }, err => {
                console.error('讀取訂單失敗', err);
                show('denied');
            });
        });

        return {
            // 先確認申請內容還是畫面上看到的那一份，再更新
            async answerChange(user, ok) {
                const ref = db.collection('users').doc(user.id);
                await db.runTransaction(async tx => {
                    const snap = await tx.get(ref);
                    const now = snap.exists ? snap.data().changeRequest : null;
                    const same = now && ['displayName', 'phone', 'birthday'].every(k => (now[k] || '') === (user.changeRequest[k] || ''));
                    if (!same) throw new Error('changed');
                    const done = { changeRequest: null, changeRequestedAt: null, changeResult: ok ? 'approved' : 'rejected', changeHandledAt: firebase.firestore.FieldValue.serverTimestamp() };
                    if (ok) Object.assign(done, { displayName: now.displayName || '', phone: now.phone || '', birthday: now.birthday || null });
                    tx.update(ref, done);
                });
            },
            /* 訂單狀態和會員點數放在同一批寫入：要嘛都成功、要嘛都不變。
               用 pointsAwarded 記住加過沒，來回切換也不會重複加點。 */
            async setStatus(order, next) {
                const ref = db.collection('orders').doc(order.id);
                await db.runTransaction(async tx => {
                    const snap = await tx.get(ref);
                    if (!snap.exists) throw new Error('訂單不存在');
                    const o = snap.data();
                    const subtotal = Number(o.subtotal) || 0;
                    const pts = Math.floor(subtotal / 10);
                    const inc = firebase.firestore.FieldValue.increment;
                    const updates = { status: next };
                    if (o.uid && !o.pointsAwarded && next === 'completed') {
                        updates.pointsAwarded = true;
                        tx.set(db.collection('users').doc(o.uid), { points: inc(pts), completedSpend: inc(subtotal) }, { merge: true });
                    } else if (o.uid && o.pointsAwarded && next !== 'completed') {
                        updates.pointsAwarded = false;
                        tx.set(db.collection('users').doc(o.uid), { points: inc(-pts), completedSpend: inc(-subtotal) }, { merge: true });
                    }
                    tx.update(ref, updates);
                });
            }
        };
    }

    function demoSource() {
        const ts = (offsetDays, h) => { const d = new Date(); d.setDate(d.getDate() + offsetDays); d.setHours(h, 12, 0, 0); return { toDate: () => d }; };
        const item = (qty, price = 500) => ({ productId: '2', name: '原味磅蛋糕', price, qty });
        orders = [
            { id: 'd1', customerName: '王小明', phone: '0912-345-678', email: 'ming@example.com', items: [item(2)], subtotal: 1000, pickupDate: todayStr(), pickupChain: '7-11', pickupStore: '民生門市', note: '匯款後五碼 12345', status: 'paid', createdAt: ts(-6, 21) },
            { id: 'd2', customerName: '陳美玲', phone: '0988123456', items: [item(1)], subtotal: 500, pickupDate: todayStr(), note: '', status: 'new', createdAt: ts(-5, 9) },
            { id: 'd3', customerName: '林志豪', phone: '0920-000-111', items: [item(5)], subtotal: 2500, pickupDate: todayStr(1), note: '公司送禮，想要提袋 5 個', status: 'new', createdAt: ts(-4, 13) },
            { id: 'd4', customerName: '<img src=x onerror=alert(1)>', phone: '0911222333', items: [item(1, 1)], subtotal: 1, pickupDate: todayStr(3), note: '<script>alert("測試")</script>', status: 'new', createdAt: ts(-2, 22) },
            { id: 'd5', customerName: '張雅婷', phone: '0933-444-555', items: [item(3)], subtotal: 1500, pickupDate: todayStr(-1), note: '', status: 'new', createdAt: ts(-8, 10) },
            { id: 'd6', customerName: '黃建國', phone: '0955-666-777', items: [item(2)], subtotal: 1000, pickupDate: todayStr(-3), note: '', status: 'completed', createdAt: ts(-9, 15) },
            { id: 'd7', customerName: '吳佳穎', phone: '0966-777-888', items: [item(1)], subtotal: 500, pickupDate: todayStr(-2), note: '臨時有事', status: 'cancelled', createdAt: ts(-7, 18) }
        ];
        document.querySelector('.ad-bar h1').insertAdjacentHTML('beforeend', '<span class="ad-demo-tag">示範</span>');
        show('orders');
        render();
        renderDeletes([{ id: 'demo-user', displayName: '<b>示範會員</b>', email: 'demo@project-cd.test', deleteRequestedAt: ts(-2, 10) }]);
        renderChanges([{ id: 'demo-2', displayName: '王小明', phone: '0912-345-678', birthday: '12-25', email: 'ming@example.com', changeRequestedAt: ts(-1, 9), changeRequest: { displayName: '王大明<img src=x>', phone: '0987-654-321', birthday: '12-25' } }]);
        return {
            async answerChange() { await new Promise(r => setTimeout(r, 250)); },
            async setStatus(order, next) {
                await new Promise(r => setTimeout(r, 250));
                order.status = next;
                render();
            }
        };
    }
});
