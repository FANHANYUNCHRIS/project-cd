/* =========================================
   私人食譜（recipes.html）— 2026-12-10
   - 只有店主看得到：和訂單後台同一個店主帳號登入。
   - 食譜內容不寫在網站檔案裡（網站原始碼是公開的），只存在 Firebase 資料庫的 recipes；
     真正擋人的是資料庫規則：只有店主帳號能讀寫 recipes。
   - 材料一行一種、最後寫克數；可以切倍數（½／1／2／3）自動換算。
   網址加 ?demo=1 會用假食譜示範，不登入、不寫進資料庫。
   ========================================= */
document.addEventListener('DOMContentLoaded', () => {

    const OWNER_HASH = 'bd676092e81b7626884ada9a6f629e24bc3a27d0ddf68b640f09abaa1c7c6b99';
    const DEMO = new URLSearchParams(location.search).get('demo') === '1';
    const $ = id => document.getElementById(id);

    const views = {
        loading: $('ad-loading'), login: $('ad-login'),
        list: $('rc-list-view'), detail: $('rc-detail-view'), edit: $('rc-edit-view')
    };
    const loginForm = $('ad-login-form'), loginErr = $('ad-login-error'), denied = $('ad-denied');
    const logoutBtn = $('ad-logout'), toastEl = $('ad-toast');

    let recipes = [];
    let current = null;      // 正在看的食譜 id
    let editing = null;      // 正在編輯的食譜 id（新增時是 null）
    let scale = 1;
    let query = '';

    /* ---------- 小工具 ---------- */
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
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
        Object.entries(views).forEach(([k, el]) => { el.hidden = k !== state && !(k === 'login' && state === 'denied'); });
        loginForm.hidden = state !== 'login';
        denied.hidden = state !== 'denied';
        logoutBtn.hidden = DEMO || state === 'login' || state === 'loading';
        window.scrollTo(0, 0);
    }
    const fmtNum = n => {
        const r = Math.round(n * 10) / 10;
        return Number.isInteger(r) ? String(r) : r.toFixed(1);
    };
    function fmtDate(ts) {
        const d = ts && ts.toDate ? ts.toDate() : (ts instanceof Date ? ts : null);
        if (!d) return '';
        return `最後修改 ${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
    }

    /* 「低筋麵粉 120」→ { n: '低筋麵粉', g: 120 }；沒有數字的行（例如「鹽 少許」不建議）也保留，克數留空 */
    function parseIngredients(text) {
        return text.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
            const m = l.match(/^(.*?)[\s　]*([\d.]+)\s*(g|克|公克)?$/i);
            if (m && m[1]) return { n: m[1].trim(), g: Number(m[2]) };
            return { n: l, g: null };
        });
    }
    const ingToText = ing => (ing || []).map(i => i.g == null ? i.n : `${i.n} ${i.g}`).join('\n');
    const lines = text => text.split('\n').map(l => l.trim()).filter(Boolean);

    /* ---------- 清單 ---------- */
    function renderList() {
        const q = query.trim().toLowerCase();
        const rows = recipes
            .filter(r => !q || r.name.toLowerCase().includes(q) || (r.ingredients || []).some(i => i.n.toLowerCase().includes(q)))
            .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
        $('rc-list').innerHTML = rows.map(r => `
            <li><button type="button" class="rc-item" data-id="${esc(r.id)}">
                <span class="rc-item-name">${esc(r.name)}</span>
                <span class="rc-item-meta">${esc(r.yield || `${(r.ingredients || []).length} 種材料`)}</span>
            </button></li>`).join('');
        const empty = $('rc-empty');
        empty.hidden = rows.length > 0;
        empty.textContent = recipes.length ? '找不到符合的食譜' : '還沒有食譜，按「新增」寫第一份';
    }
    $('rc-list').addEventListener('click', e => {
        const btn = e.target.closest('.rc-item');
        if (btn) openDetail(btn.dataset.id);
    });
    $('rc-search').addEventListener('input', e => { query = e.target.value; renderList(); });
    $('rc-new').addEventListener('click', () => openEdit(null));

    /* ---------- 單一食譜 ---------- */
    function openDetail(id) {
        const r = recipes.find(x => x.id === id);
        if (!r) { show('list'); return; }
        current = id;
        $('rc-d-name').textContent = r.name;
        $('rc-d-yield').textContent = r.yield || '';
        $('rc-d-yield').hidden = !r.yield;
        renderIngredients(r);
        $('rc-d-steps').innerHTML = (r.steps || []).map(s => `<li><span>${esc(s)}</span></li>`).join('');
        $('rc-d-note').textContent = r.note || '';
        $('rc-d-note-wrap').hidden = !r.note;
        $('rc-d-updated').textContent = fmtDate(r.updatedAt);
        show('detail');
    }
    function renderIngredients(r) {
        const ing = r.ingredients || [];
        $('rc-d-ing').innerHTML = ing.map(i => `<tr><th>${esc(i.n)}</th><td>${i.g == null ? '' : `${fmtNum(i.g * scale)}<small>g</small>`}</td></tr>`).join('');
        const total = ing.reduce((s, i) => s + (i.g || 0), 0) * scale;
        $('rc-d-total').innerHTML = `${fmtNum(total)}<small>g</small>`;
    }
    $('rc-scale').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        scale = Number(b.dataset.x);
        $('rc-scale').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        const r = recipes.find(x => x.id === current);
        if (r) renderIngredients(r);
    });
    document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { current = null; renderList(); show('list'); }));
    $('rc-edit').addEventListener('click', () => openEdit(current));

    /* ---------- 新增／編輯 ---------- */
    function openEdit(id) {
        editing = id;
        const r = recipes.find(x => x.id === id) || {};
        $('rc-f-name').value = r.name || '';
        $('rc-f-yield').value = r.yield || '';
        $('rc-f-ing').value = ingToText(r.ingredients);
        $('rc-f-steps').value = (r.steps || []).join('\n');
        $('rc-f-note').value = r.note || '';
        $('rc-f-error').hidden = true;
        $('rc-delete').hidden = !id;
        show('edit');
    }
    $('rc-cancel').addEventListener('click', () => { editing ? openDetail(editing) : show('list'); });

    $('rc-form').addEventListener('submit', async e => {
        e.preventDefault();
        const name = $('rc-f-name').value.trim();
        const err = $('rc-f-error');
        if (!name) { err.textContent = '請填名稱'; err.hidden = false; return; }
        const data = {
            name,
            yield: $('rc-f-yield').value.trim(),
            ingredients: parseIngredients($('rc-f-ing').value),
            steps: lines($('rc-f-steps').value),
            note: $('rc-f-note').value.trim()
        };
        const btn = $('rc-save');
        btn.disabled = true; btn.textContent = '儲存中…';
        try {
            const id = await source.save(editing, data);
            toast('已儲存');
            openDetail(id);
        } catch (ex) {
            console.error('儲存失敗', ex);
            err.textContent = '沒有存成功，請再試一次';
            err.hidden = false;
        } finally {
            btn.disabled = false; btn.textContent = '儲存';
        }
    });

    $('rc-delete').addEventListener('click', async () => {
        const r = recipes.find(x => x.id === editing);
        if (!r || !confirm(`確定刪除「${r.name}」？刪了就找不回來。`)) return;
        try {
            await source.remove(editing);
            editing = current = null;
            toast('已刪除');
            renderList();
            show('list');
        } catch (ex) {
            console.error('刪除失敗', ex);
            toast('沒有刪成功，請再試一次');
        }
    });

    /* ---------- 資料來源：正式（Firebase）或示範 ---------- */
    const source = DEMO ? demoSource() : firebaseSource();

    function firebaseSource() {
        const auth = firebase.auth();
        const db = firebase.firestore();
        // 手機上把資料存一份在本機：第二次打開先顯示上次的資料，再背景更新成最新，不用乾等連線
        db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
        const col = db.collection('recipes');
        let unsubscribe = null;

        loginForm.addEventListener('submit', async e => {
            e.preventDefault();
            loginErr.hidden = true;
            const btn = $('ad-login-btn');
            btn.disabled = true; btn.textContent = '登入中…';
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
                btn.disabled = false; btn.textContent = '登入';
            }
        });
        logoutBtn.addEventListener('click', () => auth.signOut());

        auth.onAuthStateChanged(async user => {
            if (unsubscribe) { unsubscribe(); unsubscribe = null; }
            recipes = [];
            if (!user) { show('login'); return; }
            const isOwner = user.email && (await sha256(user.email.trim().toLowerCase())) === OWNER_HASH;
            if (!isOwner) { show('denied'); return; }
            show('loading');
            let first = true;
            unsubscribe = col.onSnapshot({ includeMetadataChanges: true }, snap => {
                if (snap.empty && snap.metadata.fromCache) return; // 本機還沒有資料：等網路那份
                recipes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                renderList();
                if (first) { first = false; show('list'); }
            }, err => {
                console.error('讀取食譜失敗', err);
                show('denied');
            });
        });

        return {
            async save(id, data) {
                const payload = { ...data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
                if (id) { await col.doc(id).set(payload, { merge: true }); return id; }
                const ref = await col.add({ ...payload, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
                // 等即時更新把新食譜帶回來再打開
                if (!recipes.find(r => r.id === ref.id)) recipes.push({ id: ref.id, ...data, updatedAt: new Date() });
                return ref.id;
            },
            async remove(id) { await col.doc(id).delete(); }
        };
    }

    function demoSource() {
        recipes = [
            { id: 'd1', name: '示範：奶油酥皮', yield: '一爐 24 顆', updatedAt: new Date(),
              ingredients: [{ n: '低筋麵粉', g: 120 }, { n: '無鹽奶油', g: 80 }, { n: '糖粉', g: 30 }, { n: '全蛋液', g: 25 }, { n: '奶粉', g: 15 }],
              steps: ['奶油室溫軟化到手指壓得下去', '加糖粉打到變白', '蛋液分兩次加入', '粉類過篩後拌勻，不要過度攪拌', '冷藏 30 分鐘再分割'],
              note: '示範資料，不是正式配方。' },
            { id: 'd2', name: '示範：手沖咖啡', yield: '一杯', updatedAt: new Date(),
              ingredients: [{ n: '咖啡豆', g: 15 }, { n: '熱水（92 度）', g: 240 }],
              steps: ['悶蒸 30 秒，注水 30g', '分三段注水到 240g', '總時間 2 分 30 秒內'], note: '' }
        ];
        renderList();
        show('list');
        let n = 3;
        return {
            async save(id, data) {
                if (id) { Object.assign(recipes.find(r => r.id === id), data, { updatedAt: new Date() }); return id; }
                const nid = 'd' + n++;
                recipes.push({ id: nid, ...data, updatedAt: new Date() });
                renderList();
                return nid;
            },
            async remove(id) { recipes = recipes.filter(r => r.id !== id); }
        };
    }
});
