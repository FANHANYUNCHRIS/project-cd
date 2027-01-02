/* 店主材料庫存；正式資料只存在 Firestore recipes/inventory-stock，不放網站原始碼。 */
document.addEventListener('DOMContentLoaded', () => {
    const OWNER_HASH = 'bd676092e81b7626884ada9a6f629e24bc3a27d0ddf68b640f09abaa1c7c6b99';
    const $ = id => document.getElementById(id);
    const demo = new URLSearchParams(location.search).get('demo') === '1';
    const auth = demo ? null : firebase.auth();
    const ref = demo ? null : firebase.firestore().collection('recipes').doc('inventory-stock');
    let items = [];
    let inventoryDate = '';
    let editing = -1;
    let unsubscribe = null;
    let timer;

    function show(view) {
        $('ad-login').hidden = view !== 'login' && view !== 'denied';
        $('ad-login-form').hidden = view !== 'login';
        $('ad-denied').hidden = view !== 'denied';
        $('iv-view').hidden = view !== 'list';
        $('iv-edit').hidden = view !== 'edit';
        $('ad-loading').hidden = view !== 'loading';
        $('ad-logout').hidden = demo || view === 'login' || view === 'loading';
        window.scrollTo(0, 0);
    }
    function toast(message) {
        $('ad-toast').textContent = message;
        $('ad-toast').hidden = false;
        clearTimeout(timer);
        timer = setTimeout(() => { $('ad-toast').hidden = true; }, 3000);
    }
    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }
    async function sha256(value) {
        const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
        return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    function status(item) {
        if (!item.expiry) return { key: 'unknown', text: '效期待查' };
        const today = new Date();
        const current = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const deadline = new Date(item.expiry + 'T00:00:00');
        const days = Math.round((deadline - current) / 86400000);
        if (days < 0) return { key: 'expired', text: '已逾期' };
        if (days <= 60) return { key: 'soon', text: days === 0 ? '今天到期' : `剩 ${days} 天` };
        return { key: 'ok', text: item.expiry };
    }
    function render() {
        const query = $('iv-search').value.trim().toLowerCase();
        const filtered = items.map((item, index) => ({ item, index }))
            .filter(({ item }) => !query || [item.name, item.brand, item.quantity, item.note].some(value => String(value || '').toLowerCase().includes(query)));
        const groups = [
            { title: '已逾期', key: 'expired' },
            { title: '近期到期（60 天內）', key: 'soon' },
            { title: '效期待查', key: 'unknown' },
            { title: '有效', key: 'ok' }
        ];
        $('iv-list').innerHTML = groups.map(group => {
            const rows = filtered.filter(({ item }) => status(item).key === group.key);
            if (!rows.length) return '';
            return `<section class="iv-group"><h2>${group.title} · ${rows.length}</h2><ul class="iv-list">${rows.map(({ item, index }) => {
                const state = status(item);
                return `<li><button type="button" class="iv-item" data-index="${index}">
                    <span class="iv-title"><span>${esc(item.name)}</span><span class="iv-badge iv-${state.key}">${esc(state.text)}</span></span>
                    <span class="iv-meta">${esc(item.brand)}${item.brand && item.quantity ? ' · ' : ''}${esc(item.quantity)}</span>
                    ${item.note ? `<span class="iv-note">${esc(item.note)}</span>` : ''}
                </button></li>`;
            }).join('')}</ul></section>`;
        }).join('');
        $('iv-summary').textContent = `${items.length} 項材料${inventoryDate ? ` · 盤點日期 ${inventoryDate}` : ''} · 實秤含包裝時已在數量欄註明`;
        $('iv-empty').hidden = filtered.length > 0;
        $('iv-empty').textContent = items.length ? '沒有符合的材料' : '尚未登記材料，按「新增」或從檔案匯入';
    }
    function openEdit(index) {
        editing = index;
        const item = items[index] || {};
        $('iv-name').value = item.name || '';
        $('iv-brand').value = item.brand || '';
        $('iv-quantity').value = item.quantity || '';
        $('iv-expiry').value = item.expiry || '';
        $('iv-note').value = item.note || '';
        $('iv-error').hidden = true;
        $('iv-delete').hidden = index < 0;
        show('edit');
    }
    async function save(next, date = inventoryDate) {
        if (demo) {
            items = next;
            inventoryDate = date;
            render();
            return;
        }
        await ref.set({ kind: 'inventory', items: next, inventoryDate: date, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        items = next;
        inventoryDate = date;
        render();
    }
    function cleanItem(item) {
        if (!item || typeof item.name !== 'string' || !item.name.trim()) return null;
        return {
            name: item.name.trim().slice(0, 100),
            brand: String(item.brand || '').trim().slice(0, 160),
            quantity: String(item.quantity || '').trim().slice(0, 180),
            expiry: /^\d{4}-\d{2}-\d{2}$/.test(item.expiry || '') ? item.expiry : '',
            note: String(item.note || '').trim().slice(0, 600)
        };
    }
    $('iv-list').addEventListener('click', event => {
        const button = event.target.closest('button[data-index]');
        if (button) openEdit(Number(button.dataset.index));
    });
    $('iv-search').addEventListener('input', render);
    $('iv-new').addEventListener('click', () => openEdit(-1));
    $('iv-cancel').addEventListener('click', () => show('list'));
    $('iv-form').addEventListener('submit', async event => {
        event.preventDefault();
        const item = cleanItem({
            name: $('iv-name').value, brand: $('iv-brand').value,
            quantity: $('iv-quantity').value, expiry: $('iv-expiry').value, note: $('iv-note').value
        });
        if (!item) { $('iv-error').textContent = '請填材料名稱'; $('iv-error').hidden = false; return; }
        const next = items.slice();
        if (editing < 0) next.push(item); else next[editing] = item;
        $('iv-save').disabled = true;
        try {
            await save(next);
            show('list');
            toast('已儲存');
        } catch (error) {
            console.error('儲存材料失敗', error);
            $('iv-error').textContent = '沒有存成功，請再試一次';
            $('iv-error').hidden = false;
        } finally { $('iv-save').disabled = false; }
    });
    $('iv-delete').addEventListener('click', async () => {
        if (editing < 0 || !confirm(`確定刪除「${items[editing].name}」？`)) return;
        try {
            await save(items.filter((_, index) => index !== editing));
            show('list');
            toast('已刪除');
        } catch (error) { console.error('刪除材料失敗', error); toast('沒有刪成功'); }
    });
    $('iv-import').addEventListener('click', () => $('iv-import-file').click());
    $('iv-import-file').addEventListener('change', async event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        let data;
        try {
            data = JSON.parse(await file.text());
            if (!Array.isArray(data.items) || !data.items.length || data.items.some(item => !cleanItem(item))) throw new Error('invalid items');
        } catch { toast('檔案格式不正確'); return; }
        const next = data.items.map(cleanItem);
        if (!confirm(`匯入 ${next.length} 項材料？現有的 ${items.length} 項會被這份檔案取代。`)) return;
        try {
            await save(next, /^\d{4}-\d{2}-\d{2}$/.test(data.inventoryDate || '') ? data.inventoryDate : '');
            toast(`已匯入 ${next.length} 項材料`);
        } catch (error) { console.error('匯入材料失敗', error); toast('沒有匯入成功'); }
    });

    if (demo) {
        items = [{ name: '示範材料', brand: '示範品牌', quantity: '500g × 1 包', expiry: '', note: '示範資料，不會存進資料庫' }];
        inventoryDate = '2027-01-02';
        render();
        show('list');
        return;
    }
    $('ad-login-form').addEventListener('submit', async event => {
        event.preventDefault();
        $('ad-login-error').hidden = true;
        $('ad-login-btn').disabled = true;
        try {
            await auth.signInWithEmailAndPassword($('ad-email').value.trim(), $('ad-password').value);
            $('ad-login-form').reset();
        } catch (error) {
            $('ad-login-error').textContent = error.code === 'auth/invalid-credential' ? '信箱或密碼錯誤' : `登入失敗（${error.code}）`;
            $('ad-login-error').hidden = false;
        } finally { $('ad-login-btn').disabled = false; }
    });
    $('ad-logout').addEventListener('click', () => auth.signOut());
    auth.onAuthStateChanged(async user => {
        if (unsubscribe) { unsubscribe(); unsubscribe = null; }
        items = [];
        if (!user) { show('login'); return; }
        if (!user.email || await sha256(user.email.trim().toLowerCase()) !== OWNER_HASH) { show('denied'); return; }
        show('loading');
        unsubscribe = ref.onSnapshot(snapshot => {
            if (!snapshot.exists && snapshot.metadata.fromCache) return;
            const data = snapshot.data() || {};
            items = Array.isArray(data.items) ? data.items.map(cleanItem).filter(Boolean) : [];
            inventoryDate = data.inventoryDate || '';
            render();
            show('list');
        }, error => { console.error('讀取材料失敗', error); show('denied'); });
    });
});
