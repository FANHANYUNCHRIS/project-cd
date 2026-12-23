document.addEventListener('DOMContentLoaded', () => {

    const auth = firebase.auth();
    const db = firebase.firestore();
    let currentUser = null;
    let pendingCartItem = null;

    /* =========================================
       1. 會員登入／註冊
       ========================================= */
    const authModal = document.getElementById('auth-modal');
    const authModalClose = document.getElementById('auth-modal-close');
    const authCartIntent = document.getElementById('auth-cart-intent');
    const authTabs = document.querySelectorAll('.auth-tab');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const loginError = document.getElementById('login-error');
    const signupError = document.getElementById('signup-error');
    const navAccountIconPerson = document.getElementById('nav-account-icon-person');
    const navAccountIconCrown = document.getElementById('nav-account-icon-crown');
    const navAccountIconPersonMobile = document.getElementById('nav-account-icon-person-mobile');
    const navAccountIconCrownMobile = document.getElementById('nav-account-icon-crown-mobile');
    // 桌機版跟手機版分頁列各自有一顆會員圖示按鈕（見 index.html 裡的
    // #nav-btn-account／#nav-btn-account-mobile，都共用 class="nav-account-btn"），
    // 但這裡原本只綁定桌機版那顆的 id，手機版分頁列的會員鈕從來沒有真的
    // 接上開合彈窗的邏輯——點了完全沒反應。改成用 class 選取兩顆，事件/
    // 圖示切換/title 提示文字都同步套用，不用維護兩份重複邏輯、也不用
    // 再單獨保留桌機版那個 id 變數
    const navAccountBtns = document.querySelectorAll('.nav-account-btn');

    const authErrorMessages = {
        'auth/invalid-email': '信箱格式不正確',
        'auth/user-disabled': '此帳號已被停用',
        'auth/user-not-found': '查無此帳號',
        'auth/wrong-password': '密碼錯誤',
        'auth/invalid-credential': '帳號或密碼錯誤',
        'auth/email-already-in-use': '此信箱已被註冊',
        'auth/weak-password': '密碼強度不足，至少需要 6 碼',
        'auth/popup-blocked': '登入視窗被擋下來了，請允許彈出視窗後再試一次',
        'auth/popup-closed-by-user': '登入視窗已關閉，沒有完成登入',
        'auth/cancelled-popup-request': '登入視窗已關閉，沒有完成登入',
        'auth/network-request-failed': '網路連線不穩，請再試一次',
        'auth/operation-not-supported-in-this-environment': '這個瀏覽器不支援 Google 登入，請改用信箱登入',
        'auth/web-storage-unsupported': '這個瀏覽器不支援 Google 登入，請改用信箱登入'
    };

    function authErrorText(err) {
        return authErrorMessages[err.code] || ('發生錯誤，請稍後再試（' + err.code + '）');
    }

    function switchAuthTab(tab) {
        authTabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
        loginForm.hidden = tab !== 'login';
        signupForm.hidden = tab !== 'signup';
        loginError.hidden = true;
        signupError.hidden = true;
    }

    authTabs.forEach(tab => {
        tab.addEventListener('click', () => switchAuthTab(tab.dataset.tab));
    });

    function openAuthModal(tab, cartItem = null) {
        pendingCartItem = cartItem;
        authCartIntent.hidden = !cartItem;
        authCartIntent.textContent = cartItem ? `登入後會加入 ${cartItem.name} × ${cartItem.qty} 條` : '';
        switchAuthTab(tab || 'login');
        openModal(authModal);
    }

    /* --- 會員資料彈窗：登入後點擊皇冠圖示顯示，開啟時即時從 Firestore 抓資料填入。
       大頭貼切換／封號／會員等級／優惠券在資料庫裡沒有對應欄位（從沒建過後端），
       畫面上已經拿掉，只接了真的有資料的欄位：姓名/信箱/電話/生日/加入日期/會員等級/累積金額/購買紀錄/登出 --- */
    const accountModal = document.getElementById('account-modal');
    const accountModalClose = document.getElementById('account-modal-close');
    const accountInfoName = document.getElementById('account-info-name');
    const accountInfoEmail = document.getElementById('account-info-email');
    const accountInfoPhone = document.getElementById('account-info-phone');
    const accountInfoBirthday = document.getElementById('account-info-birthday');
    const accountInfoCreated = document.getElementById('account-info-created');
    const accountInfoTier = document.getElementById('account-info-tier');
    const accountInfoSpend = document.getElementById('account-info-spend');
    const accountTierProgressFill = document.getElementById('account-tier-progress-fill');
    const accountTierProgressText = document.getElementById('account-tier-progress-text');

    /* 會員遊戲卡三面切換（資訊／累積／購買）。
       點上方頁籤、在卡片上左右滑動、或在頁籤上按左右鍵都能切換。
       切換時卡片不旋轉，只有內容淡入。
       用 hidden 屬性換面（pagination.js 會重新量，但卡片高度固定，不會多出分頁）。 */
    const gameCardInner = document.getElementById('game-card-inner');
    const gameTabs = [...document.querySelectorAll('.game-card-tab')];
    const gameFaces = gameTabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    let gameFace = 0;
    function showGameFace(next, dir) {
        if (!gameCardInner || next === gameFace || next < 0 || next > gameFaces.length - 1) return;
        const sign = dir || (next > gameFace ? 1 : -1);
        gameFaces[gameFace].hidden = true;
        gameFaces[next].hidden = false;
        gameTabs.forEach((tab, i) => {
            tab.setAttribute('aria-selected', String(i === next));
            tab.tabIndex = i === next ? 0 : -1;
        });
        gameFace = next;
        // 卡片本身不動（擁有者指定不要旋轉），只有內容從滑動方向輕輕淡入
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !gameFaces[next].animate) return;
        gameFaces[next].animate(
            [{ opacity: 0, transform: `translateX(${12 * sign}px)` }, { opacity: 1, transform: 'translateX(0)' }],
            { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        );
    }
    gameTabs.forEach((tab, i) => {
        tab.addEventListener('click', () => showGameFace(i));
        tab.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const n = gameFaces.length;
            const next = (gameFace + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
            showGameFace(next, e.key === 'ArrowRight' ? 1 : -1);
            gameTabs[next].focus();
        });
    });
    if (gameCardInner) {
        let sx = 0, sy = 0, tracking = false;
        gameCardInner.addEventListener('pointerdown', e => {
            if (e.target.closest('button, a, input')) return; // 2026-12-07 Gemini：在登出鈕上滑動不能變成點到登出
            sx = e.clientX; sy = e.clientY; tracking = true;
        });
        window.addEventListener('pointerup', e => {
            if (!tracking) return;
            tracking = false;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            showGameFace(gameFace + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
            const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
            window.addEventListener('click', eat, { capture: true, once: true });
            setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 300);
        });
        gameCardInner.addEventListener('pointercancel', () => { tracking = false; });
    }
    // 每次打開會員資料都從第一面開始
    window.resetGameCard = () => {
        if (!gameCardInner) return;
        gameFaces.forEach((f, i) => { f.hidden = i !== 0; });
        gameTabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === 0)); tab.tabIndex = i === 0 ? 0 : -1; });
        gameFace = 0;
    };
    const btnAccountLogout = document.getElementById('btn-account-logout');
    const historyMonthPrev = document.getElementById('history-month-prev');
    const historyMonthNext = document.getElementById('history-month-next');
    const historyMonthLabel = document.getElementById('history-month-label');
    const accountHistoryList = document.getElementById('account-history-list');
    const accountHistoryEmpty = document.getElementById('account-history-empty');

    let completedOrders = [];
    let historyViewDate = new Date();

    // dateLike 可能是 <input type="date"> 存的 'YYYY-MM-DD' 字串，也可能是 Firestore Timestamp
    function formatDateSlash(dateLike) {
        if (!dateLike) return '—';
        let d;
        if (typeof dateLike === 'string') {
            d = new Date(`${dateLike}T00:00:00`);
        } else if (typeof dateLike.toDate === 'function') {
            d = dateLike.toDate();
        } else {
            return '—';
        }
        if (isNaN(d.getTime())) return '—';
        return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    }

    // 會員等級用現有的 points 欄位即時換算，不用另外存欄位。點數是消費金額
    // /10（見 admin.js 的 earnedPoints），門檻原本是銀 1000／金 5000 點，
    // 換算回消費金額要 1 萬／5 萬元，以商品均價 NT$400-650 來看等於要買
    // 75-125 次才有金卡，等級制度形同虛設——改成銀 300／金 1000 點，
    // 對應消費滿 3,000／10,000 元，大約買 5-8 次、15-20 次就能感受到升級
    // 2026-12-23 擁有者：不叫銅／銀／金卡，改成等級 1／2／3，門檻不變
    function getMemberTier(points) {
        if (points >= 1000) return '等級 3';
        if (points >= 300) return '等級 2';
        return '等級 1';
    }

    // 進度條門檻直接用消費金額（累積金額 completedSpend），跟 getMemberTier
    // 的 points 門檻（300／1000）換算成消費金額是同一組數字（points = 消費
    // /10，見 admin.js 的 earnedPoints），只是這裡不用再繞回點數
    const TIER_SPEND_THRESHOLDS = { silver: 3000, gold: 10000 };

    function getTierProgress(spend) {
        if (spend >= TIER_SPEND_THRESHOLDS.gold) {
            return { percent: 100, text: '已達最高等級' };
        }
        const target = spend >= TIER_SPEND_THRESHOLDS.silver ? TIER_SPEND_THRESHOLDS.gold : TIER_SPEND_THRESHOLDS.silver;
        const base = spend >= TIER_SPEND_THRESHOLDS.silver ? TIER_SPEND_THRESHOLDS.silver : 0;
        const percent = Math.min(100, Math.max(0, ((spend - base) / (target - base)) * 100));
        const remaining = target - spend;
        // 中欄卡片較窄，文字要短到不會換行（見 CSS 的 white-space:nowrap）——
        // 拿掉「會員」跟多餘空格，金額前不留空格，比原本「再消費 NT$ X 升級XX會員」
        // 短了近 1/4
        const nextTier = target === TIER_SPEND_THRESHOLDS.gold ? '等級 3' : '等級 2';
        return { percent, text: `還差 NT$${remaining.toLocaleString()} 升${nextTier}` };
    }

    // 生日跟姓名/信箱/電話一樣是唯讀欄位，只顯示註冊當下填的值——原本這格
    // 做成可以直接點開月曆重新選日期並寫回 Firestore，但跟其他唯讀欄位混在
    // 同一份清單裡，只有這格有可點的樣式/箭頭，使用者容易誤會是排版錯誤。
    // 值存成 'MM-DD'（見 script.js 的 signup 生日選擇器），這裡轉成跟原本
    // 顯示格式一致的 'MM / DD'
    function formatBirthdayDisplay(value) {
        if (!value || typeof value !== 'string') return '—';
        const parts = value.split('-');
        if (parts.length !== 2) return '—';
        return `${parts[0]} / ${parts[1]}`;
    }

    function renderAccountProfile(uid) {
        db.collection('users').doc(uid).get().then(doc => {
            const data = doc.exists ? doc.data() : {};
            accountInfoName.textContent = data.displayName || '—';
            const avatar = document.getElementById('game-avatar');
            const who = (data.displayName || '').trim() || ((currentUser && currentUser.email) || '').trim() || '?';
            if (avatar) avatar.textContent = ([...who][0] || '?').toUpperCase();
            accountInfoEmail.textContent = data.email || (currentUser && currentUser.email) || '—';
            accountInfoPhone.textContent = data.phone || '—';
            accountInfoBirthday.textContent = formatBirthdayDisplay(data.birthday);
            accountInfoCreated.textContent = formatDateSlash(data.createdAt);
            const points = data.points || 0;
            const spend = data.completedSpend || 0;
            if (accountInfoTier) accountInfoTier.textContent = getMemberTier(points);
            const heroClass = document.getElementById('game-hero-class');
            if (heroClass) heroClass.textContent = getMemberTier(points);
            if (accountInfoSpend) accountInfoSpend.textContent = 'NT$ ' + spend.toLocaleString();
            if (accountTierProgressFill && accountTierProgressText) {
                const progress = getTierProgress(spend);
                accountTierProgressFill.style.width = progress.percent + '%';
                accountTierProgressText.textContent = progress.text;
            }
        });
    }

    // 購買紀錄只列已完成訂單（status: 'completed'，見 admin.js 的訂單狀態切換）
    function renderHistoryMonth() {
        const y = historyViewDate.getFullYear();
        const m = historyViewDate.getMonth();
        historyMonthLabel.textContent = `${y}年${String(m + 1).padStart(2, '0')}月`;
        // 不能翻到還沒到的月份（2026-12-14 全站巡檢）
        const now = new Date();
        historyMonthNext.disabled = y > now.getFullYear() || (y === now.getFullYear() && m >= now.getMonth());

        accountHistoryList.querySelectorAll('.account-history-item').forEach(el => el.remove());

        const monthOrders = completedOrders.filter(o => {
            const d = o.createdAt && typeof o.createdAt.toDate === 'function' ? o.createdAt.toDate() : null;
            return d && d.getFullYear() === y && d.getMonth() === m;
        });

        const pager = document.getElementById('game-items-pager');
        const pageLabel = document.getElementById('game-items-page');
        if (monthOrders.length === 0) {
            accountHistoryEmpty.hidden = false;
            if (pager) pager.hidden = true;
            return;
        }
        accountHistoryEmpty.hidden = true;

        // 2026-12-23 擁有者：一筆一行，順序＝購買日期、產品名稱、數量、金額；一張訂單買好幾種就拆成好幾行
        const lines = monthOrders.flatMap(o => {
            const d = o.createdAt.toDate();
            const list = o.items || [];
            return list.map(it => ({
                date: `${d.getMonth() + 1}月${d.getDate()}日`,
                name: it.name,
                qty: Number(it.qty || 0),
                price: list.length === 1 ? Number(o.subtotal || 0) : Number(it.price || 0) * Number(it.qty || 0)
            }));
        });
        const perPage = window.matchMedia('(min-height: 761px)').matches ? 6 : 5;
        const pages = Math.max(1, Math.ceil(lines.length / perPage));
        historyItemPage = Math.min(historyItemPage, pages - 1);
        if (pager) {
            pager.hidden = pages <= 1;
            pageLabel.textContent = `${historyItemPage + 1} / ${pages}`;
            document.getElementById('game-items-prev').disabled = historyItemPage === 0;
            document.getElementById('game-items-next').disabled = historyItemPage >= pages - 1;
        }

        lines.slice(historyItemPage * perPage, historyItemPage * perPage + perPage).forEach(line => {
            const div = document.createElement('div');
            div.className = 'account-history-item game-item';
            [['date', line.date], ['name', line.name], ['qty', `${line.qty} 條`], ['price', `NT$${line.price.toLocaleString()}`]].forEach(([k, text]) => {
                const el = document.createElement('span');
                el.className = 'game-item-' + k;
                el.textContent = text;
                div.append(el);
            });
            accountHistoryList.insertBefore(div, accountHistoryEmpty);
        });
    }
    let historyItemPage = 0;
    const gameItemsPrev = document.getElementById('game-items-prev');
    const gameItemsNext = document.getElementById('game-items-next');
    if (gameItemsPrev) gameItemsPrev.addEventListener('click', () => { historyItemPage = Math.max(0, historyItemPage - 1); renderHistoryMonth(); });
    if (gameItemsNext) gameItemsNext.addEventListener('click', () => { historyItemPage += 1; renderHistoryMonth(); });

    function loadAccountHistory(uid) {
        // 只用單一 where 相等條件查詢（不加 orderBy），避免需要額外建立 Firestore 複合索引；
        // 排序、狀態篩選、月份分組全部改在前端做
        db.collection('orders').where('uid', '==', uid).get().then(snapshot => {
            completedOrders = snapshot.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(o => o.status === 'completed')
                .sort((a, b) => {
                    const at = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
                    const bt = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
                    return bt - at;
                });
            historyViewDate = new Date();
            historyItemPage = 0;
            const count = document.getElementById('game-order-count');
            if (count) count.textContent = String(completedOrders.length);
            renderHistoryMonth();
        });
    }

    historyMonthPrev.addEventListener('click', () => {
        historyViewDate = new Date(historyViewDate.getFullYear(), historyViewDate.getMonth() - 1, 1);
        historyItemPage = 0;
        renderHistoryMonth();
    });

    historyMonthNext.addEventListener('click', () => {
        if (historyMonthNext.disabled) return;
        historyViewDate = new Date(historyViewDate.getFullYear(), historyViewDate.getMonth() + 1, 1);
        historyItemPage = 0;
        renderHistoryMonth();
    });

    /* --- 2026-12-24 擁有者：會員申請修改資料、開關優惠通知、申請刪除帳號 ---
       修改資料也是「申請」：寫 changeRequest（新內容）和 changeRequestedAt，店主在後台按同意才會更新。
       優惠通知的開關馬上生效：個資法規定客人拒絕行銷就要立刻停止，不能等審核。
       刪除是「申請」：在會員文件寫 deleteRequestedAt，店主在後台看到後再處理（訂單紀錄可能要依法保留）。
       服務條款或隱私權有改內容時，TERMS_VERSION 也要改成新的日期。 */
    const TERMS_VERSION = '2026-12-24';
    const gameCard = document.getElementById('game-card');
    const editForm = document.getElementById('account-edit');
    const deleteBox = document.getElementById('account-delete');
    const editMsg = document.getElementById('edit-msg');
    const deleteMsg = document.getElementById('delete-msg');
    const editMonth = document.getElementById('edit-month');
    const editDay = document.getElementById('edit-day');
    let profileData = {};

    const fillDays = () => {
        const keep = editDay.value;
        const total = editMonth.value ? new Date(2024, Number(editMonth.value), 0).getDate() : 31;
        editDay.innerHTML = '<option value="">日</option>' + Array.from({ length: total }, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}">${i + 1} 日</option>`).join('');
        editDay.value = keep;
        if (editDay.selectedIndex < 0) editDay.value = '';
    };
    editMonth.innerHTML = '<option value="">月</option>' + Array.from({ length: 12 }, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}">${i + 1} 月</option>`).join('');
    fillDays();
    editMonth.addEventListener('change', fillDays);

    // view：'card' 會員卡、'edit' 修改資料、'delete' 申請刪除
    function showAccountView(view) {
        gameCard.classList.toggle('is-editing', view !== 'card');
        editForm.hidden = view !== 'edit';
        deleteBox.hidden = view !== 'delete';
        editMsg.hidden = deleteMsg.hidden = true;
        document.getElementById('edit-delete').textContent = profileData.deleteRequestedAt ? '已申請刪除帳號' : '申請刪除帳號';
        if (view === 'delete') {
            const asked = !!profileData.deleteRequestedAt;
            document.getElementById('account-delete-text').innerHTML = (asked
                ? [`${formatDateSlash(profileData.deleteRequestedAt)} 已收到申請，我們會在 30 天內處理。`, '改變心意的話，可以在處理前取消申請。']
                : ['我們確認後，會在 30 天內刪除你的帳號和會員資料。', '等級、累積金額會一起消失，不能復原。', '還沒完成的訂單會先處理完；依法要保留的訂單紀錄，會保留到期限結束。']
            ).map(t => `<li>${t}</li>`).join('');
            document.querySelector('#delete-confirm .btn-text').textContent = asked ? '取消申請' : '確定申請';
            const confirmBtn = document.getElementById('delete-confirm');
            confirmBtn.classList.toggle('is-danger', !asked);
            confirmBtn.classList.toggle('is-main', asked);
        }
    }

    // 有申請還沒處理時：顯示申請的內容、鎖住欄位，按鈕變成「取消申請」
    const changePending = () => !!(profileData.changeRequest && profileData.changeRequestedAt);
    function fillEdit() {
        const pending = changePending();
        const shown = pending ? profileData.changeRequest : profileData;
        const nameEl = document.getElementById('edit-name');
        const phoneEl = document.getElementById('edit-phone');
        nameEl.value = shown.displayName || '';
        phoneEl.value = shown.phone || '';
        const [m = '', d = ''] = String(shown.birthday || '').split('-');
        editMonth.value = m;
        fillDays();
        editDay.value = d;
        [nameEl, phoneEl, editMonth, editDay].forEach(el => { el.disabled = pending; });
        document.getElementById('edit-info').textContent = pending
            ? `${formatDateSlash(profileData.changeRequestedAt)} 已送出申請，我們確認後會更新。`
            : profileData.changeResult === 'rejected'
                ? '上次的申請沒有通過，有問題請用 LINE 或「與我聯繫」找我們。'
                : '送出後由我們確認，同意後才會更新。';
        document.querySelector('#edit-save .btn-text').textContent = pending ? '取消申請' : '送出申請';
    }

    document.getElementById('btn-account-edit').addEventListener('click', () => {
        if (!currentUser) return;
        const uid = currentUser.uid;
        db.collection('users').doc(uid).get().then(doc => {
            if (!currentUser || currentUser.uid !== uid) return;
            profileData = doc.exists ? { ...doc.data() } : {};
            document.getElementById('edit-marketing').checked = !!profileData.marketingOptIn;
            fillEdit();
            showAccountView('edit');
        }).catch(() => {
            btnAccountLogout.closest('.mv2-actions').querySelector('#btn-account-edit .btn-text').textContent = '讀取失敗，再試一次';
        });
    });
    document.getElementById('edit-cancel').addEventListener('click', () => showAccountView('card'));
    document.getElementById('edit-delete').addEventListener('click', () => showAccountView('delete'));
    document.getElementById('delete-back').addEventListener('click', () => showAccountView('edit'));

    editForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!currentUser) return;
        const ref = db.collection('users').doc(currentUser.uid);
        const fail = text => { editMsg.textContent = text; editMsg.hidden = false; };
        editMsg.hidden = true;
        let changes = { changeRequest: null, changeRequestedAt: null };
        if (!changePending()) {
            const next = {
                displayName: document.getElementById('edit-name').value.trim(),
                phone: document.getElementById('edit-phone').value.trim(),
                birthday: editMonth.value ? `${editMonth.value}-${editDay.value}` : null
            };
            if (!next.displayName) return fail('請填姓名');
            if (!!editMonth.value !== !!editDay.value) return fail('生日請月和日都選，或都不選');
            if (['displayName', 'phone', 'birthday'].every(k => (next[k] || '') === (profileData[k] || ''))) return fail('資料沒有改變');
            changes = { changeRequest: next, changeRequestedAt: firebase.firestore.FieldValue.serverTimestamp(), changeResult: null };
        }
        const btn = document.getElementById('edit-save');
        setSubmitLoading(btn, true);
        ref.set(changes, { merge: true })
            .then(() => ref.get())
            .then(doc => { profileData = { ...doc.data() }; setSubmitLoading(btn, false); fillEdit(); })
            .catch(() => { setSubmitLoading(btn, false); fail('沒有送出成功，請檢查網路後再試一次'); });
    });

    document.getElementById('edit-marketing').addEventListener('change', e => {
        if (!currentUser) return;
        const box = e.target;
        const optIn = box.checked;
        editMsg.hidden = true;
        box.disabled = true;
        db.collection('users').doc(currentUser.uid).set({
            marketingOptIn: optIn,
            marketingChangedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true })
            .then(() => { profileData.marketingOptIn = optIn; })
            .catch(() => {
                box.checked = !optIn;
                editMsg.textContent = '優惠通知沒有改成功，請再試一次';
                editMsg.hidden = false;
            })
            .finally(() => { box.disabled = false; });
    });

    document.getElementById('delete-confirm').addEventListener('click', () => {
        if (!currentUser) return;
        const uid = currentUser.uid;
        const ref = db.collection('users').doc(uid);
        const btn = document.getElementById('delete-confirm');
        const asked = !!profileData.deleteRequestedAt;
        deleteMsg.hidden = true;
        setSubmitLoading(btn, true);
        ref.set({ deleteRequestedAt: asked ? null : firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
            .then(() => ref.get())
            .then(doc => { profileData = { ...doc.data() }; setSubmitLoading(btn, false); showAccountView('delete'); })
            .catch(() => {
                setSubmitLoading(btn, false);
                deleteMsg.textContent = '沒有送出成功，請檢查網路後再試一次';
                deleteMsg.hidden = false;
            });
    });

    function openAccountModal() {
        if (!currentUser) return;
        document.querySelector('#btn-account-edit .btn-text').textContent = '修改資料';
        showAccountView('card');
        if (window.resetGameCard) window.resetGameCard();
        renderAccountProfile(currentUser.uid);
        loadAccountHistory(currentUser.uid);
        openModal(accountModal);
    }

    navAccountBtns.forEach(btn => btn.addEventListener('click', () => {
        if (currentUser) {
            openAccountModal();
        } else {
            openAuthModal('login');
        }
    }));

    accountModalClose.addEventListener('click', () => closeModal(accountModal));

    btnAccountLogout.addEventListener('click', () => {
        auth.signOut().then(() => closeModal(accountModal));
    });

    authModalClose.addEventListener('click', () => closeModal(authModal));

    function setSubmitLoading(button, loading) {
        const textEl = button.querySelector('.btn-text');
        if (loading) {
            button.dataset.originalText = textEl.textContent;
            textEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 處理中...';
            button.disabled = true;
        } else {
            textEl.textContent = button.dataset.originalText || textEl.textContent;
            button.disabled = false;
        }
    }

    // 信箱欄按鍵盤的「下一個」直接跳到密碼欄，不要提早送出
    document.getElementById('login-email').addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        document.getElementById('login-password').focus();
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loginError.hidden = true;
        const btn = document.getElementById('btn-login-submit');
        setSubmitLoading(btn, true);

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const remember = document.getElementById('login-remember').checked;
        const persistence = remember ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION;

        auth.setPersistence(persistence)
            .then(() => auth.signInWithEmailAndPassword(email, password))
            .then(cred => {
                resumePendingCart(cred.user.uid);
                loginForm.reset();
                closeModal(authModal);
                db.collection('users').doc(cred.user.uid).update({
                    loginCount: firebase.firestore.FieldValue.increment(1)
                }).catch(err => console.error('更新登入次數失敗', err));
            })
            .catch(err => {
                loginError.classList.remove('auth-success');
                loginError.textContent = authErrorText(err);
                loginError.hidden = false;
            })
            .finally(() => setSubmitLoading(btn, false));
    });

    /* --- 忘記密碼：寄送 Firebase 重設密碼信 --- */
    const btnForgotPassword = document.getElementById('btn-forgot-password');

    if (btnForgotPassword) {
        btnForgotPassword.addEventListener('click', () => {
            const email = document.getElementById('login-email').value.trim();
            loginError.classList.remove('auth-success');

            if (!email) {
                loginError.textContent = '請先在信箱欄位輸入您的帳號信箱，再點擊忘記密碼';
                loginError.hidden = false;
                return;
            }

            auth.sendPasswordResetEmail(email)
                .then(() => {
                    loginError.classList.add('auth-success');
                    loginError.textContent = '重設密碼信件已寄出，請至信箱查收';
                    loginError.hidden = false;
                })
                .catch(err => {
                    loginError.textContent = authErrorText(err);
                    loginError.hidden = false;
                });
        });
    }

    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        signupError.hidden = true;
        const btn = document.getElementById('btn-signup-submit');
        setSubmitLoading(btn, true);

        const name = document.getElementById('signup-name').value.trim();
        const phone = document.getElementById('signup-phone').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value;
        const birthday = document.getElementById('signup-birthday').value;
        const preferredStore = document.getElementById('signup-store').value;
        const marketingOptIn = document.getElementById('signup-marketing').checked;

        auth.createUserWithEmailAndPassword(email, password)
            .then(cred => {
                resumePendingCart(cred.user.uid);
                return db.collection('users').doc(cred.user.uid).set({
                    displayName: name,
                    phone: phone,
                    email: email,
                    birthday: birthday || null,
                    preferredStore: preferredStore || null,
                    marketingOptIn: marketingOptIn,
                    // 同意紀錄：以後有爭議時查得到誰在什麼時候同意哪一版（含「未滿 18 歲已取得家長同意」）
                    termsVersion: TERMS_VERSION,
                    termsAcceptedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    loginCount: 1,
                    points: 0,
                    completedSpend: 0,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            })
            .then(() => {
                signupForm.reset();
                closeModal(authModal);
            })
            .catch(err => {
                signupError.textContent = authErrorText(err);
                signupError.hidden = false;
            })
            .finally(() => setSubmitLoading(btn, false));
    });

    /* --- Google 帳號登入（第一次登入會自動建立帳號，不需要另外註冊）
       注意：Google 登入用的是彈出視窗跳轉授權，只能在真正的網域（或 localhost）下運作，
       用 file:// 直接開啟網頁測試不了，等網站部署到正式網址後才能測 --- */
    const btnGoogleSignin = document.getElementById('btn-google-signin');
    const googleProvider = new firebase.auth.GoogleAuthProvider();

    if (btnGoogleSignin) {
        btnGoogleSignin.addEventListener('click', () => {
            const activeError = loginForm.hidden ? signupError : loginError;
            activeError.hidden = true;

            /* 2026-11-23 擁有者回報：iPhone「加到主畫面」的 App 用 Google 登入會跳紅字錯誤。
               iPhone 主畫面 App 開不了 Google 的登入小視窗（Safari、Android 都正常），
               LINE／FB／IG 內建瀏覽器則是 Google 自己會擋。這兩種情況先講清楚該怎麼做，不去硬試。 */
            const ua = navigator.userAgent;
            const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
            const isIOSHomeApp = isIOS && (navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches);
            const isInAppBrowser = /Line\/|FBAN|FBAV|FB_IAB|Instagram/i.test(ua);
            if (isIOSHomeApp || isInAppBrowser) {
                activeError.textContent = isIOSHomeApp
                    ? 'iPhone 主畫面的 App 目前不能用 Google 登入。請改用信箱登入，或用 Safari 打開網站再用 Google 登入。'
                    : '在 LINE／Facebook／Instagram 裡打開的網頁不能用 Google 登入。請點右上角選單，改用 Safari 或 Chrome 打開。';
                activeError.hidden = false;
                return;
            }

            auth.signInWithPopup(googleProvider)
                .then(result => {
                    resumePendingCart(result.user.uid);
                    return db.collection('users').doc(result.user.uid).set({
                        displayName: result.user.displayName || '',
                        email: result.user.email || '',
                        provider: 'google',
                        loginCount: firebase.firestore.FieldValue.increment(1),
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    }, { merge: true });
                })
                .then(() => closeModal(authModal))
                .catch(err => {
                    activeError.textContent = authErrorText(err);
                    activeError.hidden = false;
                });
        });
    }

    // 桌機／手機各一組人像/皇冠圖示，登入狀態切換時兩組要同步——用陣列
    // 迴圈取代手動各寫一次，之後不會再漏掉某一邊（同一類疏漏今天已經
    // 在點擊事件、購物車徽章上各踩過一次）
    const navAccountIconPairs = [
        [navAccountIconPerson, navAccountIconCrown],
        [navAccountIconPersonMobile, navAccountIconCrownMobile],
    ];

    new MutationObserver(() => {
        if (authModal.getAttribute('aria-hidden') === 'true') pendingCartItem = null;
    }).observe(authModal, { attributes: true, attributeFilter: ['aria-hidden'] });

    auth.onAuthStateChanged(user => {
        currentUser = user;
        if (user) {
            // 登入後：人像圖示換成皇冠，代表已是會員；滑鼠移上去看得到姓名。
            // 桌機版這兩個是 <svg>，不是普通 HTML 元素——實測 SVGElement 的
            // .hidden 屬性賦值不會反映到實際的 hidden attribute（跟
            // HTMLElement 不一樣），賦值後畫面不會真的切換，所以這裡改用
            // setAttribute/removeAttribute 直接操作
            navAccountIconPairs.forEach(([person, crown]) => {
                person.setAttribute('hidden', '');
                crown.removeAttribute('hidden');
            });
            navAccountBtns.forEach(btn => btn.setAttribute('aria-label', '會員專區'));
            // 2026-11-24 擁有者：每次都要重新登入。請瀏覽器把本站資料（含登入狀態）列為「不要自動清掉」，
            // iPhone 主畫面 App 與 Chrome 都支援；不支援的瀏覽器就略過，不影響登入。
            if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
            db.collection('users').doc(user.uid).get().then(doc => {
                const name = (doc.exists && doc.data().displayName) || user.email;
                navAccountBtns.forEach(btn => { btn.title = name + '（點擊登出）'; });
            });
            subscribeCart(user.uid);
            resumePendingCart(user.uid);
        } else {
            navAccountIconPairs.forEach(([person, crown]) => {
                person.removeAttribute('hidden');
                crown.setAttribute('hidden', '');
            });
            navAccountBtns.forEach(btn => {
                btn.setAttribute('aria-label', '會員登入');
                btn.title = '會員登入';
            });
            unsubscribeCart();
        }
    });

    /* =========================================
       2. 產品彈窗：數量調整（加入購物車的實際寫入邏輯在後續步驟接上）
       ========================================= */
    const qtyMinus = document.getElementById('product-modal-qty-minus');
    const qtyPlus = document.getElementById('product-modal-qty-plus');
    const qtyValue = document.getElementById('product-modal-qty-value');
    const modalPriceEl = document.getElementById('product-modal-price');
    const productModalEl = document.getElementById('product-modal');

    // 價錢跟著數量+/-即時變化，顯示「單價 × 數量」的小計，不是固定的單價——
    // 單價由 script.js 的 openProductModal() 寫進 productModalEl.dataset.unitPrice
    function updateModalPrice() {
        const unitPrice = parseInt(productModalEl.dataset.unitPrice, 10) || 0;
        const qty = parseInt(qtyValue.textContent, 10) || 1;
        modalPriceEl.textContent = 'NT$ ' + (unitPrice * qty).toLocaleString();
    }

    function resetProductQty() {
        qtyValue.textContent = '1';
        updateModalPrice();
    }

    qtyMinus.addEventListener('click', () => {
        const current = parseInt(qtyValue.textContent, 10);
        if (current > 1) qtyValue.textContent = current - 1;
        updateModalPrice();
    });

    qtyPlus.addEventListener('click', () => {
        const current = parseInt(qtyValue.textContent, 10);
        qtyValue.textContent = current + 1;
        updateModalPrice();
    });

    // 每次開啟產品彈窗時，數量重置為 1、價錢跟著重算回單價。
    // openProductModal() 是 script.js 內部（DOMContentLoaded 閉包）的區域函式，
    // 這裡拿不到參照，改用 MutationObserver 監看 #product-modal 的 active class 變化來偵測開啟。
    if (productModalEl) {
        new MutationObserver(() => {
            if (productModalEl.classList.contains('active')) resetProductQty();
        }).observe(productModalEl, { attributes: true, attributeFilter: ['class'] });
    }

    /* =========================================
       3. 購物車（需登入；資料存在 carts/{uid} 單一文件的 items 陣列）
       ========================================= */
    const cartModal = document.getElementById('cart-modal');
    const cartModalClose = document.getElementById('cart-modal-close');
    const cartItemsList = document.getElementById('cart-items-list');
    const cartEmptyEl = document.getElementById('cart-empty');
    const cartEmptyCta = document.getElementById('cart-empty-cta');
    const cartSubtotalEl = document.getElementById('cart-subtotal');
    const cartSummaryEl = document.getElementById('cart-summary');
    const cartBadge = document.getElementById('cart-badge');
    const cartBadgeMobile = document.getElementById('cart-badge-mobile');
    const btnGoCheckout = document.getElementById('btn-go-checkout');
    // 跟會員鈕同一個問題：手機版分頁列的購物車鈕（#nav-btn-cart-mobile，
    // 共用 class="nav-cart-btn"）原本沒有真的綁定開合彈窗的邏輯
    const navCartBtns = document.querySelectorAll('.nav-cart-btn');
    const addToCartBtn = document.getElementById('product-modal-add-cart');
    const addCartNote = document.getElementById('product-modal-add-note');
    const cartBody = document.getElementById('cart-body');
    const cartResumeError = document.getElementById('cart-resume-error');
    const cartLoginGate = document.getElementById('cart-login-gate');
    const cartLoginGateCta = document.getElementById('cart-login-gate-cta');

    // 2026-12-23 擁有者：先模擬已經開賣。true＝購物車、結帳都能操作，但送出不會成立訂單，也不顯示匯款帳號。
    // 真的開賣時改成 false，同時確認價格、成分、保存期限都是真的。
    const SIMULATED_SALE = true;
    document.documentElement.classList.toggle('sale-sim', SIMULATED_SALE);

    let cartItems = [];
    let cartUnsubscribe = null;

    // 運費（擁有者 2026-12-24：照 7-11、全家的標準）：台灣本島常溫超商取貨原價 60 元，每筆訂單收一次。
    // 要改金額，script.js 的常見問題、服務條款和 index.html 的常見問題資料也要一起改
    const SHIPPING_FEE = 60;

    function cartTotal() {
        return cartItems.reduce((sum, it) => sum + it.price * it.qty, 0);
    }

    function saveCart() {
        return db.collection('carts').doc(currentUser.uid).set({
            items: cartItems,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    }

    let animateCartBadge = false;

    function renderCartBadge() {
        const count = cartItems.reduce((sum, it) => sum + it.qty, 0);
        [cartBadge, cartBadgeMobile].forEach(badge => {
            badge.textContent = count;
            badge.hidden = count === 0;

            if (animateCartBadge && count > 0) {
                badge.classList.remove('cart-badge-pop');
                requestAnimationFrame(() => {
                    badge.classList.add('cart-badge-pop');
                    badge.addEventListener('animationend', () => badge.classList.remove('cart-badge-pop'), { once: true });
                });
            }
        });
        animateCartBadge = false;
    }

    function renderCartModal() {
        const loggedIn = !!currentUser;
        const doneShown = !document.getElementById('checkout-done').hidden;
        cartLoginGate.hidden = loggedIn || doneShown;
        cartBody.hidden = !loggedIn || doneShown;

        cartItemsList.replaceChildren();
        const hasItems = cartItems.length > 0;
        cartEmptyEl.hidden = hasItems;
        cartSummaryEl.hidden = !hasItems;
        btnGoCheckout.hidden = true;
        btnGoCheckout.disabled = true;
        const checkoutFormEl = document.getElementById('checkout-form');
        if (checkoutFormEl) checkoutFormEl.hidden = !hasItems;
        if (!hasItems) btnCheckoutSubmit.disabled = true;

        cartItems.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = 'cart-line-item';
            li.innerHTML = `
                <span class="cart-line-thumb" aria-hidden="true"></span>
                <div class="cart-line-info">
                    <div class="cart-line-name">${item.name}</div>
                    <div class="cart-line-price">NT$ ${Number(item.price).toLocaleString()}／條</div>
                </div>
                <div class="qty-stepper">
                    <button type="button" class="qty-btn cart-qty-minus" aria-label="減少數量" ${item.qty <= 1 ? 'disabled' : ''}>&minus;</button>
                    <span>${item.qty}</span>
                    <button type="button" class="qty-btn cart-qty-plus" aria-label="增加數量">&plus;</button>
                </div>
                <button type="button" class="cart-line-remove" aria-label="移除"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
            `;
            li.querySelector('.cart-qty-minus').addEventListener('click', () => {
                if (item.qty <= 1) return;
                item.qty -= 1;
                saveCart();
            });
            li.querySelector('.cart-qty-plus').addEventListener('click', () => {
                item.qty += 1;
                saveCart();
            });
            li.querySelector('.cart-line-remove').addEventListener('click', () => {
                cartItems.splice(index, 1);
                saveCart();
            });
            cartItemsList.appendChild(li);
        });

        cartSubtotalEl.textContent = 'NT$ ' + (cartTotal() + SHIPPING_FEE).toLocaleString();
        const boxes = cartItems.reduce((n, i) => n + i.qty, 0);
        const cartCountEl = document.getElementById('cart-count');
        if (cartCountEl) cartCountEl.textContent = '共 ' + boxes + ' 條';
        const subLabel = cartSummaryEl.querySelector('span');
        if (subLabel) subLabel.innerHTML = `合計・${boxes} 條<small class="cart-ship">含運費 NT$ ${SHIPPING_FEE}</small>`;
        renderCartBadge();
    }

    function subscribeCart(uid) {
        if (cartModal.classList.contains('active')) setTimeout(prefillContact, 0);
        cartUnsubscribe = db.collection('carts').doc(uid).onSnapshot(doc => {
            // 2026-12-18 擁有者下架鳳梨酥（商品編號 1）：舊購物車裡的鳳梨酥不顯示、也不能結帳
            cartItems = ((doc.exists && doc.data().items) || []).filter(it => it.productId !== '1');
            renderCartModal();
        }, err => {
            // 原本沒有錯誤處理：onSnapshot 失敗（例如 Firestore 權限規則擋下讀取）
            // 會靜默失敗，success callback 永遠不會觸發，renderCartModal() 就
            // 沒機會重新執行，購物車彈窗會卡在登入前的「請先登入會員」畫面，
            // 即使 currentUser 其實已經是登入狀態——先印出錯誤方便排查，
            // 並且仍然呼叫 renderCartModal() 讓「已登入」這件事至少能正確反映
            // 在畫面上（只是購物車內容讀不到、視為空清單），不要整個卡住
            console.error('讀取購物車失敗，請檢查 Firestore 權限規則：', err);
            cartItems = [];
            renderCartModal();
        });
    }

    function unsubscribeCart() {
        if (cartUnsubscribe) { cartUnsubscribe(); cartUnsubscribe = null; }
        cartItems = [];
        // 登出時清掉會員卡（Gemini 2026-12-07）
        profileData = {};
        editForm.reset();
        showAccountView('card');
        ['account-info-name', 'account-info-email', 'account-info-phone', 'account-info-birthday', 'account-info-created',
         'game-hero-class', 'account-info-spend', 'game-order-count', 'account-tier-progress-text'].forEach(id => {
            const el = document.getElementById(id); if (el) el.textContent = '—';
        });
        const avatarEl = document.getElementById('game-avatar'); if (avatarEl) avatarEl.textContent = '?';
        const fillEl = document.getElementById('account-tier-progress-fill'); if (fillEl) fillEl.style.width = '0%';
        // 登出時清掉結帳欄位，下一個登入的人不會看到上一個人的姓名電話
        const formEl = document.getElementById('checkout-form');
        if (formEl) {
            formEl.reset();
            document.getElementById('checkout-pickup-date').value = '';
            if (typeof pickupPicker !== 'undefined') pickupPicker.reset();
        }
        cartResumeError.hidden = true;
        renderCartModal();
    }

    navCartBtns.forEach(btn => btn.addEventListener('click', () => {
        openModal(cartModal);
    }));
    // 2026-12-07 Gemini 檢查：不管從哪裡打開／關掉購物車（叉叉、Esc、背景、產品彈窗的「前往購物車」），都在這裡統一準備與重設
    new MutationObserver(() => {
        if (cartModal.classList.contains('active')) {
            if (!cartModal.dataset.prepared) { cartModal.dataset.prepared = '1'; prepareCheckout(); }
        } else if (cartModal.dataset.prepared) {
            delete cartModal.dataset.prepared;
            pickupPicker.close();
            if (!document.getElementById('checkout-done').hidden) prepareCheckout();
        }
    }).observe(cartModal, { attributes: true, attributeFilter: ['class'] });

    cartModalClose.addEventListener('click', () => closeModal(cartModal));

    // 兩個彈窗 z-index 相同（都是 .modal-overlay 共用的 2000），疊層順序只看
    // HTML 裡誰寫在後面——auth-modal 在 cart-modal 之前，購物車沒關就直接疊開
    // 登入彈窗，登入表單會被還開著的購物車彈窗蓋在下面，畫面上看起來像
    // 「按了沒反應」。先關購物車再開登入彈窗，避免兩個 .active 彈窗疊在一起
    cartLoginGateCta.addEventListener('click', () => {
        closeModal(cartModal);
        openAuthModal('login');
    });

    // 購物車是空的時候「去看看有什麼好吃的」連結：先關掉購物車彈窗再捲到
    // 產品區塊，不然彈窗還開著會擋住捲動後的畫面
    if (cartEmptyCta) {
        cartEmptyCta.addEventListener('click', () => {
            closeModal(cartModal);
        });
    }

    // 寫進購物車的共用入口：產品彈窗、首頁產品區的「加入購物車」都走這裡，
    // 登入檢查、Firestore 同步、徽章動畫只維護一份。未登入回傳 false 並開登入彈窗
    async function writeCartAddition(uid, item) {
        const ref = db.collection('carts').doc(uid);
        await db.runTransaction(async transaction => {
            const snapshot = await transaction.get(ref);
            const items = ((snapshot.exists && snapshot.data().items) || []).map(entry => ({ ...entry }));
            const existing = items.find(entry => entry.productId === item.productId);
            if (existing) existing.qty += item.qty;
            else items.push(item);
            transaction.set(ref, { items, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
        });
        if (currentUser?.uid !== uid) return false;
        animateCartBadge = true;
        renderCartBadge();
        if (typeof window.showItemGet === 'function') window.showItemGet(item.name, item.qty);
        return true;
    }

    async function resumePendingCart(uid) {
        const item = pendingCartItem;
        if (!item) return;
        pendingCartItem = null;
        cartResumeError.hidden = true;
        try {
            await writeCartAddition(uid, item);
        } catch (error) {
            console.error('登入後加入購物車失敗', error);
            if (currentUser?.uid !== uid) return;
            cartResumeError.textContent = '剛選的商品尚未加入，請回商品頁再試一次。';
            cartResumeError.hidden = false;
        }
    }

    async function addItemToCart(item) {
        if (!currentUser) {
            openAuthModal('login', item);
            return false;
        }
        cartResumeError.hidden = true;
        return writeCartAddition(currentUser.uid, item);
    }
    window.addItemToCart = addItemToCart;

    addToCartBtn.addEventListener('click', async () => {
        addToCartBtn.disabled = true;
        addToCartBtn.textContent = '加入中…';
        addCartNote.hidden = true;
        try {
            const added = await addItemToCart({
                productId: productModalEl.dataset.productId,
                name: document.getElementById('product-modal-title').textContent,
                price: parseInt(productModalEl.dataset.unitPrice, 10) || 0,
                qty: parseInt(qtyValue.textContent, 10) || 1
            });
            addToCartBtn.textContent = added ? '已加入！' : '加入購物車';
        } catch (error) {
            console.error('加入購物車失敗', error);
            addCartNote.textContent = '尚未加入，請再試一次。';
            addCartNote.hidden = false;
            addToCartBtn.textContent = '重試加入';
        } finally {
            addToCartBtn.disabled = false;
        }
    });

    /* =========================================
       4. 取貨日期規則：最少提前 5 天，且不可為週一（公休）
       ========================================= */
    function toDateKey(d) {
        const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function getMinPickupDate() {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + 5);
        while (d.getDay() === 1) { d.setDate(d.getDate() + 1); } // 1 = 週一
        return d;
    }

    function isValidPickupDate(dateStr) {
        if (!dateStr) return false;
        const picked = new Date(`${dateStr}T00:00:00`);
        if (picked.getDay() === 1) return false;
        return picked >= getMinPickupDate();
    }

    /* =========================================
       5. 結帳彈窗：送出訂單
       ========================================= */
    const checkoutModal = document.getElementById('checkout-modal');
    const checkoutModalClose = document.getElementById('checkout-modal-close');
    const checkoutForm = document.getElementById('checkout-form');
    const checkoutDateInput = document.getElementById('checkout-pickup-date');
    const checkoutDateError = document.getElementById('checkout-date-error');
    const checkoutNameInput = document.getElementById('checkout-name');
    const checkoutPhoneInput = document.getElementById('checkout-phone');
    const checkoutError = document.getElementById('checkout-error');
    const btnCheckoutSubmit = document.getElementById('btn-checkout-submit');
    const checkoutSteps = Array.from(checkoutForm.querySelectorAll('.checkout-step'));
    const checkoutPrev = document.getElementById('checkout-prev');
    const checkoutNext = document.getElementById('checkout-next');
    const checkoutProgress = document.getElementById('checkout-progress');
    const checkoutPickupTrigger = document.getElementById('pickup-trigger');
    const checkoutStoreInput = document.getElementById('checkout-store');
    const checkoutStoreError = document.getElementById('checkout-store-error');
    const checkoutChainBtns = Array.from(document.querySelectorAll('.checkout-chain [data-chain]'));
    const CHAIN_NAME = { '711': '7-11', family: '全家' };
    let checkoutChain = '';
    let checkoutStep = 0;

    // 取貨超商：兩顆分段鈕，選一個
    function setCheckoutChain(chain) {
        checkoutChain = CHAIN_NAME[chain] ? chain : '';
        checkoutChainBtns.forEach(btn => btn.setAttribute('aria-checked', String(btn.dataset.chain === checkoutChain)));
        if (checkoutChain && checkoutStoreInput.value.trim()) checkoutStoreError.hidden = true;
    }
    checkoutChainBtns.forEach(btn => btn.addEventListener('click', () => setCheckoutChain(btn.dataset.chain)));
    checkoutStoreInput.addEventListener('input', () => {
        if (checkoutChain && checkoutStoreInput.value.trim()) checkoutStoreError.hidden = true;
    });

    function showCheckoutStep(index, focus = true) {
        checkoutStep = index;
        checkoutSteps.forEach((step, position) => { step.hidden = position !== index; });
        checkoutPrev.disabled = index === 0;
        checkoutNext.hidden = index === checkoutSteps.length - 1;
        btnCheckoutSubmit.hidden = !checkoutNext.hidden;
        checkoutProgress.textContent = `${index + 1} / ${checkoutSteps.length}`;
        if (focus) checkoutSteps[index].querySelector('h3').focus({ preventScroll: true });
    }

    function validateCheckoutDetails() {
        if (!isValidPickupDate(checkoutDateInput.value)) {
            showCheckoutStep(0, false);
            checkoutDateError.hidden = false;
            checkoutPickupTrigger.focus({ preventScroll: true });
            return false;
        }

        if (!checkoutChain || !checkoutStoreInput.value.trim()) {
            showCheckoutStep(0, false);
            checkoutStoreError.hidden = false;
            (checkoutChain ? checkoutStoreInput : checkoutChainBtns[0]).focus({ preventScroll: true });
            return false;
        }

        const invalidField = [checkoutNameInput, checkoutPhoneInput].find(field => !field.validity.valid);
        if (invalidField) {
            showCheckoutStep(0, false);
            invalidField.reportValidity();
            return false;
        }
        return true;
    }

    checkoutPrev.addEventListener('click', () => showCheckoutStep(checkoutStep - 1));
    checkoutNext.addEventListener('click', () => { if (validateCheckoutDetails()) showCheckoutStep(checkoutStep + 1); });


    /* 2026-12-07 擁有者：購物只要兩個畫面。點購物車就是「購物車＋結帳」一頁，送出後同一頁換成「訂單與匯款」。 */
    function prepareCheckout() {
        const doneEl = document.getElementById('checkout-done');
        doneEl.hidden = true;
        document.getElementById('checkout-eyebrow-text').textContent = '購物車';
        document.getElementById('cart-modal-title').textContent = '購物車';
        pickupPicker.close();

        checkoutDateInput.min = toDateKey(getMinPickupDate());
        // 已經選好、而且還有效的取貨日就留著（關掉再打開購物車不用重選）
        if (!isValidPickupDate(checkoutDateInput.value)) {
            checkoutDateInput.value = '';
            pickupPicker.reset();
        }
        checkoutDateError.hidden = true;
        checkoutStoreError.hidden = true;
        checkoutError.hidden = true;
        btnCheckoutSubmit.disabled = !checkoutDateInput.value || cartItems.length === 0;
        prefillContact();
        showCheckoutStep(0, false);
        renderCartModal();
    }

    function prefillContact() {
        if (currentUser && (!checkoutNameInput.value || !checkoutPhoneInput.value || !checkoutChain)) {
            db.collection('users').doc(currentUser.uid).get().then(doc => {
                if (doc.exists) {
                    checkoutNameInput.value = checkoutNameInput.value || doc.data().displayName || '';
                    checkoutPhoneInput.value = checkoutPhoneInput.value || doc.data().phone || '';
                    if (!checkoutChain) setCheckoutChain(doc.data().preferredStore);
                }
            });
        }
    }

    checkoutModalClose.addEventListener('click', () => closeModal(checkoutModal));

    /* 送出後的「訂單與匯款」（2026-12-07 擁有者）：同一個彈窗換成匯款資料，金額最大、48 小時期限寫成日期時間 */
    const checkoutDone = document.getElementById('checkout-done');
    document.getElementById('checkout-done-ok').addEventListener('click', () => closeModal(cartModal));
    function showCheckoutDone(total) {
        const due = new Date(Date.now() + 48 * 3600 * 1000);
        const pad = n => String(n).padStart(2, '0');
        document.getElementById('checkout-done-total').textContent = `NT$ ${Number(total).toLocaleString()}`;
        document.getElementById('checkout-done-due').textContent =
            `${due.getMonth() + 1}/${due.getDate()}（${'日一二三四五六'[due.getDay()]}）${pad(due.getHours())}:${pad(due.getMinutes())} 前`;
        checkoutDone.hidden = false;
        if (SIMULATED_SALE) {
            document.getElementById('checkout-done-title').textContent = '模擬訂單完成';
            document.querySelector('.checkout-done-amount > span').textContent = `合計（含運費 ${SHIPPING_FEE}）`;
            document.getElementById('checkout-done-due').textContent = '這是模擬，沒有成立訂單，請不要匯款';
        }
        cartBody.hidden = true;
        cartLoginGate.hidden = true;
        document.getElementById('checkout-eyebrow-text').textContent = SIMULATED_SALE ? '模擬訂單' : '訂單與匯款';
        document.getElementById('cart-modal-title').textContent = SIMULATED_SALE ? '模擬訂單' : '訂單與匯款';
        document.getElementById('checkout-done-title').focus({ preventScroll: true });
    }
    window.cdPreviewCheckoutDone = total => { openModal(cartModal); showCheckoutDone(total || 1000); };

    /* 複製匯款帳號：跟設計系統文件裡定案的「複製成功文字 #1F5C24」同一套語意色，
       不是隨手挑的綠色。圖示 1.2 秒後自動換回原本的複製圖示 */
    const checkoutCopyBtn = document.getElementById('checkout-copy-account');
    const checkoutAccountNum = document.getElementById('checkout-payment-account-num');
    if (checkoutCopyBtn && checkoutAccountNum) {
        checkoutCopyBtn.addEventListener('click', () => {
            const raw = checkoutAccountNum.textContent.replace(/-/g, '');
            navigator.clipboard.writeText(raw).then(() => {
                const icon = checkoutCopyBtn.querySelector('i');
                const originalClass = icon.className;
                icon.className = 'fa-solid fa-check';
                checkoutCopyBtn.style.color = '#3CCFD3';
                setTimeout(() => {
                    icon.className = originalClass;
                    checkoutCopyBtn.style.color = '';
                }, 1200);
            });
        });
    }

    /* 取貨日曆（2026-11-23，設計稿 https://claude.ai/artifact/3g7vrhRXLnXjqJ3W6GAULp ）
       - 可取貨的日子是白色圓鈕，太早或週一公休的日子變淡、點不下去。
       - 選好按「確定」才寫進隱藏的 #checkout-pickup-date，並觸發 change，沿用下面原本的檢查。
       - 只能往後看 3 個月。 */
    const pickupPicker = (function initPickupPicker() {
        const trigger = document.getElementById('pickup-trigger');
        const panel = document.getElementById('pickup-panel');
        if (!trigger || !panel) return { reset() {} };
        const display = document.getElementById('pickup-display');
        const monthLabel = document.getElementById('pickup-month');
        const grid = document.getElementById('pickup-grid');
        const prevBtn = document.getElementById('pickup-prev');
        const nextBtn = document.getElementById('pickup-next');
        const pickedText = document.getElementById('pickup-picked');
        const okBtn = document.getElementById('pickup-ok');
        const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
        const MAX_MONTHS_AHEAD = 3;
        let view = null;      // 目前顯示的月份（該月 1 號）
        let draft = '';       // 面板裡點選、還沒按確定的日期
        const label = key => {
            const d = new Date(`${key}T00:00:00`);
            return `${d.getMonth() + 1}/${d.getDate()}（${WEEK[d.getDay()]}）`;
        };
        const firstMonth = () => { const m = getMinPickupDate(); return new Date(m.getFullYear(), m.getMonth(), 1); };
        const lastMonth = () => { const f = firstMonth(); return new Date(f.getFullYear(), f.getMonth() + MAX_MONTHS_AHEAD - 1, 1); };

        function render() {
            const y = view.getFullYear(), m = view.getMonth();
            monthLabel.textContent = `${y} 年 ${m + 1} 月`;
            prevBtn.disabled = view <= firstMonth();
            nextBtn.disabled = view >= lastMonth();
            const min = getMinPickupDate();
            const frag = document.createDocumentFragment();
            for (let i = 0; i < view.getDay(); i++) frag.appendChild(document.createElement('span'));
            const days = new Date(y, m + 1, 0).getDate();
            for (let d = 1; d <= days; d++) {
                const date = new Date(y, m, d);
                const key = toDateKey(date);
                const monday = date.getDay() === 1;
                const ok = !monday && date >= min;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'pickup-day';
                btn.textContent = d;
                btn.dataset.date = key;
                btn.setAttribute('aria-label', `${m + 1}月${d}日（${WEEK[date.getDay()]}）${ok ? '' : (monday ? '，週一公休' : '，太早不能取貨')}`);
                if (!ok) { btn.disabled = true; btn.classList.add('is-off'); }
                if (key === draft) { btn.classList.add('is-picked'); btn.setAttribute('aria-pressed', 'true'); }
                frag.appendChild(btn);
            }
            grid.replaceChildren(frag);
            pickedText.textContent = draft ? `取貨日：${label(draft)}` : '請點一個日期';
            okBtn.disabled = !draft;
        }

        function open() {
            draft = checkoutDateInput.value;
            const base = draft ? new Date(`${draft}T00:00:00`) : getMinPickupDate();
            view = new Date(base.getFullYear(), base.getMonth(), 1);
            render();
            panel.hidden = false;
            trigger.setAttribute('aria-expanded', 'true');
            const focusTarget = grid.querySelector('.is-picked') || grid.querySelector('.pickup-day:not(:disabled)') || nextBtn;
            focusTarget.focus({ preventScroll: true });
        }
        function close(refocus = true) {
            if (panel.hidden) return;
            panel.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
            if (refocus) trigger.focus({ preventScroll: true });
        }

        trigger.addEventListener('click', () => (panel.hidden ? open() : close()));
        prevBtn.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
        nextBtn.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
        grid.addEventListener('click', e => {
            const btn = e.target.closest('.pickup-day');
            if (!btn || btn.disabled) return;
            draft = btn.dataset.date;
            render();
            const again = grid.querySelector(`[data-date="${draft}"]`);
            if (again) again.focus({ preventScroll: true });
        });
        okBtn.addEventListener('click', () => {
            if (!draft) return;
            checkoutDateInput.value = draft;
            display.textContent = label(draft);
            trigger.classList.add('has-value');
            close();
            checkoutDateInput.dispatchEvent(new Event('change'));
        });
        // 左右滑動換月份（手機）
        let touchX = null;
        grid.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
        grid.addEventListener('touchend', e => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            touchX = null;
            if (Math.abs(dx) < 50) return;
            const btn = dx < 0 ? nextBtn : prevBtn;
            if (!btn.disabled) btn.click();
        });
        // Esc 先關日曆，不要連結帳彈窗一起關
        panel.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.stopPropagation(); close(); }
        });
        document.addEventListener('pointerdown', e => {
            if (!panel.hidden && !panel.contains(e.target) && !trigger.contains(e.target)) close(false);
        });

        return {
            close() { if (!panel.hidden) close(false); },
            reset() {
                draft = '';
                display.textContent = '請選擇取貨日';
                trigger.classList.remove('has-value');
                close(false);
            }
        };
    })();

    checkoutDateInput.addEventListener('change', () => {
        if (isValidPickupDate(checkoutDateInput.value)) {
            checkoutDateError.hidden = true;
            btnCheckoutSubmit.disabled = false;
        } else {
            checkoutDateError.hidden = false;
            btnCheckoutSubmit.disabled = true;
            checkoutDateInput.value = '';
        }
    });

    // 訂單一寫進去就先給匯款畫面，清空購物車失敗也不影響客人拿到帳號
    function finishOrder(total) {
        showCheckoutDone(total);
        checkoutForm.reset();
        setCheckoutChain('');
        checkoutDateInput.value = '';
        pickupPicker.reset();
        cartItems = [];
        return saveCart().catch(err => console.error('清空購物車失敗', err));
    }

    checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        checkoutError.hidden = true;

        if (!currentUser || cartItems.length === 0) return;
        if (checkoutStep !== checkoutSteps.length - 1 || btnCheckoutSubmit.disabled || !validateCheckoutDetails()) return;

        setSubmitLoading(btnCheckoutSubmit, true);
        checkoutPrev.disabled = true;

        // 模擬開賣：只走流程，不寫入訂單、不顯示匯款帳號（見檔案上方 SIMULATED_SALE）
        if (SIMULATED_SALE) {
            finishOrder(cartTotal() + SHIPPING_FEE);
            setSubmitLoading(btnCheckoutSubmit, false);
            btnCheckoutSubmit.disabled = true;
            checkoutPrev.disabled = checkoutStep === 0;
            return;
        }

        const orderData = {
            uid: currentUser.uid,
            customerName: checkoutNameInput.value.trim(),
            phone: checkoutPhoneInput.value.trim(),
            email: currentUser.email,
            items: cartItems,
            subtotal: cartTotal(),
            pickupDate: checkoutDateInput.value,
            pickupChain: CHAIN_NAME[checkoutChain],
            pickupStore: checkoutStoreInput.value.trim(),
            // 資料庫規則的欄位是固定的，運費寫進備註，後台才看得到應收金額；subtotal 只算商品（會員累積金額不含運費）
            note: [`【運費】${SHIPPING_FEE} 元，應匯 ${cartTotal() + SHIPPING_FEE} 元`, document.getElementById('checkout-note').value.trim()].filter(Boolean).join('\n'),
            status: 'new',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const receiptData = {
            items: cartItems.map(it => ({ ...it })),
            subtotal: orderData.subtotal,
            pickupDate: orderData.pickupDate,
            customerName: orderData.customerName
        };

        // 資料庫規則若不認得新欄位（門市），改把門市寫進備註再送一次，訂單一定送得出去
        db.collection('orders').add(orderData)
            .catch(err => {
                if (err.code !== 'permission-denied') throw err;
                const { pickupChain, pickupStore, ...rest } = orderData;
                rest.note = `【取貨】${pickupChain} ${pickupStore}` + (rest.note ? `\n${rest.note}` : '');
                return db.collection('orders').add(rest);
            })
            .then(() => finishOrder(receiptData.subtotal + SHIPPING_FEE))
            .catch(err => {
                checkoutError.textContent = '訂單送出失敗，請稍後再試（' + err.code + '）';
                checkoutError.hidden = false;
            })
            .finally(() => {
                setSubmitLoading(btnCheckoutSubmit, false);
                btnCheckoutSubmit.disabled = !isValidPickupDate(checkoutDateInput.value) || cartItems.length === 0;
                checkoutPrev.disabled = checkoutStep === 0;
            });
    });

});
