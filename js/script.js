// 聖誕樹、下雪、聖誕帽只在 12 月（台灣時間）出現；網址加 ?festive=1 可以提前預覽。
const isFestiveSeason = new URLSearchParams(location.search).has('festive')
    || new Intl.DateTimeFormat('en', { timeZone: 'Asia/Taipei', month: 'numeric' }).format(new Date()) === '12';
document.documentElement.classList.toggle('is-festive', isFestiveSeason);

// 首頁雪花只在可見時播放；負延遲讓首次顯示已有自然分布的飄雪。
document.addEventListener('DOMContentLoaded', () => {
    const snow = document.querySelector('.hero-snow');
    // 2026-11-23 聖誕改版：開場背景就是雪夜，雪花不再只限 12 月
    if (!snow || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const flakes = document.createDocumentFragment();
    for (let i = 0; i < 48; i++) {
        const flake = document.createElement('span');
        flake.className = 'hero-snowflake';
        flake.style.setProperty('--snow-left', `${Math.random() * 100}%`);
        flake.style.setProperty('--snow-size', `${2 + Math.random() * 4}px`);
        flake.style.setProperty('--snow-opacity', `${0.2 + Math.random() * 0.55}`);
        flake.style.setProperty('--snow-duration', `${10 + Math.random() * 12}s`);
        flake.style.setProperty('--snow-delay', `${-Math.random() * 22}s`);
        flake.style.setProperty('--snow-drift', `${Math.random() * 120 - 60}px`);
        flakes.appendChild(flake);
    }
    snow.appendChild(flakes);

    // 2026-11-23 擁有者指定：整個網站背景都是黑色下雪。雪花層搬到 body 最前面、固定在畫面上，
    // 白色卡片浮在雪上面；只有切到別的分頁（document.hidden）才暫停。
    snow.classList.add('is-global');
    document.body.prepend(snow);
    const updateSnow = () => snow.classList.toggle('is-paused', document.hidden);
    document.addEventListener('visibilitychange', updateSnow);
});

document.addEventListener('DOMContentLoaded', () => {

    /* =========================================
       1. 產品資料 (共用於滿版選單與詳情彈窗)
       ========================================= */
    // ingredients（成分）／notice（產品注意事項）是草擬內容：ingredients
    // 根據 desc／allergens 既有資訊合理推敲，不是實際配方單；notice 是共用的
    // 通用提醒文字。兩者都還沒經過老闆本人核對，正式上線前務必比對實際配方
    // 表修改，食品原料/過敏原標示需要跟實際販售商品完全一致，不能只是「合理猜測」
    // 注意事項改成條列式（見 setProductModalNotices），notice 欄位對應改成陣列，
    // 每個元素是一條列點
    const genericProductNotices = [
        "放室溫陰涼處，避開日曬和高溫；開封後密封好、盡快吃完，天熱請放冰箱冷藏。",
        "有效日期印在包裝上。含蜂蜜，未滿一歲的嬰兒請勿食用。",
        "收到後請先檢查。包裝破損、變質或寄錯，請拍照並盡快告訴我們。",
        "手工製作，每條大小、烤色會略有不同。"
    ];

    // 成分徽章的圖示對照表：逐一挑跟該食材最接近的 Font Awesome Free 圖示
    // （沒有完全對應的品項就挑意象相近的，例如巧克力沒有專屬圖示，用
    // fa-cookie-bite 代表「咬一口的甜點」）。找不到對照的品項退回
    // defaultIngredientIcon（嫩芽，代表食材/原料的通用意象）
    const ingredientIcons = {
        '土鳳梨餡': 'fa-lemon',
        '法國奶油': 'fa-cheese',
        '中筋麵粉': 'fa-wheat-awn',
        '雞蛋': 'fa-egg',
        '細砂糖': 'fa-cube',
        '鹽': 'fa-mound',
        '紅心鹹蛋黃': 'fa-egg',
        '烏豆沙餡': 'fa-seedling',
        '奶油酥皮': 'fa-layer-group',
        '奶油': 'fa-cheese',
        '伯爵茶葉': 'fa-mug-hot',
        '香草籽': 'fa-leaf',
        '苦甜巧克力': 'fa-cookie-bite',
        '鮮奶油': 'fa-ice-cream'
    };
    const defaultIngredientIcon = 'fa-seedling';

    const productsData = {
        // 2026-12-23 擁有者：一整條不切片，一條 500，三種口味。商品編號 2 原味、3 巧克力、4 檸檬
        // （1 是下架的鳳梨酥，舊購物車裡的會被濾掉）。改價格時 js/admin.js 的 PRICE_LIST 也要改。
        // 成分（2026-12-23）：原味照知識庫「原味磅蛋糕食譜」，只列名稱不寫用量；巧克力、檸檬還沒有食譜，是模擬的。
        // nutrition 是每 100 公克的模擬值（照食譜用量＋一般食材數據估算，不是檢驗結果）：
        // 熱量、蛋白質、脂肪、飽和脂肪、反式脂肪、碳水化合物、糖、鈉。真的開賣前要換成實際數據，並把 simulated 拿掉。
        '2': {
            name: "磅蛋糕",
            price: "NT$ 500",
            qty: "一整條",
            desc: "發酵奶油 × 杏仁粉。",
            // 過敏原用字照食藥署「食品過敏原標示規定」的分類名稱
            allergens: "蛋、牛奶、含麩質之穀物（小麥）、堅果類（杏仁）",
            ingredients: ["全蛋", "發酵奶油", "細砂糖", "低筋麵粉", "杏仁粉", "蜂蜜", "水", "膨脹劑", "鹽"],
            // 開賣前一定要換成真的（畫面上有 ＊ 的）：膨脹劑照實際買的泡打粉包裝逐項抄、淨重秤成品、
            // 製造者補全名＋電話＋完整地址、minDays 照保存測試結果。法規整理在 HANDOFF.md「開賣前要補的資料」
            label: { additive: '膨脹劑（焦磷酸二氫二鈉、碳酸氫鈉、玉米澱粉）＊', weight: '500 公克＊', origin: '台灣', maker: 'Project.CD，台北市內湖區＊', minDays: '7 天＊' },
            simulated: true, serving: 50, servings: 10,
            flavors: [
                { id: '2', name: '原味', cartName: '原味磅蛋糕', image: 'images/products/pound.svg', contents: '全蛋、發酵奶油、細砂糖、低筋麵粉、杏仁粉、蜂蜜、水、鹽', nutrition: [468, 6.8, 29.0, 15.7, 0, 44.9, 27.3, 173] },
                { id: '3', name: '巧克力', cartName: '巧克力磅蛋糕', image: 'images/products/pound-choco.svg', contents: '全蛋、發酵奶油、細砂糖、低筋麵粉、杏仁粉、蜂蜜、水、可可粉、鹽＊', nutrition: [471, 7.2, 29.4, 16.0, 0, 44.2, 27.3, 174] },
                { id: '4', name: '檸檬', cartName: '檸檬磅蛋糕', image: 'images/products/pound-lemon.svg', contents: '全蛋、發酵奶油、細砂糖、低筋麵粉、杏仁粉、蜂蜜、水、檸檬汁、檸檬皮、鹽＊', nutrition: [469, 6.8, 29.0, 15.7, 0, 45.1, 27.3, 173] }
            ],
            notice: genericProductNotices
        }
    };
    const unitPrice = parseInt(productsData['2'].price.replace(/[^\d]/g, ''), 10) || 0;
    const onSale = unitPrice > 0;
    // 封面「主打商品」一行（2026-12-07）：品名、價格從產品資料來，點了捲到產品卡
    document.querySelectorAll('.hero-flip .hero-product').forEach(btn => {
        const p = productsData['2'];
        if (!p || !p.price) return;
        const price = parseInt(String(p.price).replace(/[^\d]/g, ''), 10) || 0;
        btn.querySelector('.hero-product-name').textContent = p.name;
        btn.querySelector('.hero-product-price').textContent = `$${price.toLocaleString()}／條`;
        btn.setAttribute('aria-label', `${p.name}，每條 ${price} 元，去看看`);
        btn.hidden = false;
        btn.addEventListener('click', e => {
            e.stopPropagation();
            document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    /* =========================================
       2. 導覽列（Navbar）
       ========================================= */
    const navbar = document.getElementById('main-navbar');

    /* 深淺色判斷靠下面「哪個連結該亮」共用同一個 IntersectionObserver 驅動，
       不依賴 scroll 事件的觸發頻率，反應即時可靠。
       原本手機版捲動時會收起/滑出整條導覽列，但底部分頁列現在是常駐可點的
       操作區（不是純裝飾的頂欄），跟著捲動消失反而讓人點不到，改成不管往上
       往下捲，導覽列都固定顯示，跟桌機版行為一致 */

    // 2026-11-23 聖誕改版後首頁不再內嵌大樓展示（改成直接開 building/index.html），
    // 這段只在大樓面板還存在時執行
    if (document.getElementById('brand-building-panel')) {
    const buildingLaunch = document.getElementById('building-showcase-launch');
    const buildingClose = document.getElementById('building-showcase-close');
    const buildingSection = document.getElementById('brand-building-panel');
    let buildingFrame;
    let buildingOpener = buildingLaunch;
    // 「進入 3D 大樓」與「進入這一層」共用：桌機在展示框裡開，手機（≤1024px）直接開整頁。
    document.querySelectorAll('[data-building-launch]').forEach(link => {
        link.addEventListener('click', event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (window.matchMedia('(max-width: 1024px)').matches) return;
            event.preventDefault();
            if (buildingFrame) buildingFrame.remove();
            buildingOpener = link;
            buildingFrame = document.createElement('iframe');
            buildingFrame.title = 'Project.CD 互動 3D 大樓';
            buildingFrame.src = link.href;
            buildingClose.before(buildingFrame);
            buildingSection.classList.add('building-is-open');
            buildingClose.hidden = false;
            buildingClose.focus({ preventScroll: true });
        });
    });

    // 樓層導覽：清單和剖面圖一起反白，下方卡片換成該層內容。
    (function initBuildingFloors() {
        const floorButtons = [...buildingSection.querySelectorAll('.building-floor')];
        const blocks = [...buildingSection.querySelectorAll('.building-block')];
        const detailCode = document.getElementById('building-detail-code');
        const detailZones = document.getElementById('building-detail-zones');
        const enter = document.getElementById('building-floor-enter');
        const select = code => {
            floorButtons.forEach(btn => {
                const on = btn.dataset.floor === code;
                btn.setAttribute('aria-pressed', String(on));
                if (on) detailZones.textContent = btn.dataset.zones;
            });
            blocks.forEach(block => block.classList.toggle('is-current', block.dataset.floor === code));
            detailCode.textContent = code;
            enter.href = 'building/index.html?floor=' + code;
            placeCursor();
        };
        // 電玩感「選擇關卡」：金色游標滑到目前選中的樓層
        const cursor = buildingSection.querySelector('.floor-cursor');
        function placeCursor() {
            const btn = floorButtons.find(b => b.getAttribute('aria-pressed') === 'true');
            if (!cursor || !btn || !btn.offsetParent) return;
            // 用 offsetTop 累加（不受進場動畫的位移影響），分頁剛切出來、清單還在動也量得準
            let x = 0, y = 0, el = btn;
            while (el && el !== cursor.parentElement) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
            if (el !== cursor.parentElement) return;
            cursor.style.transform = `translate(${x + 10}px, ${y + (btn.offsetHeight - 14) / 2}px)`;
        }
        window.addEventListener('resize', placeCursor);
        // 大樓在品牌區的分頁裡，分頁切出來時清單從隱藏變可見，要重新對齊游標
        if (cursor && 'ResizeObserver' in window) new ResizeObserver(placeCursor).observe(cursor.parentElement);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeCursor);
        floorButtons.forEach(btn => btn.addEventListener('click', () => select(btn.dataset.floor)));
        blocks.forEach(block => block.addEventListener('click', () => select(block.dataset.floor)));
        select('1F');
    })();

    // 營業狀態（台灣時間 06:00–22:00）與天氣（讀 3D 大樓同一份 building/weather.json，沒有今天的資料就不顯示）。
    (function initBuildingStatus() {
        const list = buildingSection.querySelector('.building-status');
        const text = document.getElementById('building-status-text');
        const weather = document.getElementById('building-status-weather');
        const update = () => {
            const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
            const open = hour >= 6 && hour < 22;
            text.textContent = open ? '營業中' : '已打烊';
            list.classList.toggle('is-closed', !open);
        };
        update();
        setInterval(update, 60000);
        fetch('building/weather.json', { cache: 'no-store' })
            .then(response => (response.ok ? response.json() : null))
            .then(feed => {
                if (!feed || !Array.isArray(feed.periods)) return;
                const now = Date.now();
                const period = feed.periods.find(p => new Date(p.from).getTime() <= now && now < new Date(p.to).getTime());
                if (!period || !period.note) return;
                weather.textContent = '今日天氣 ' + period.note;
                weather.hidden = false;
            })
            .catch(() => {});
    })();
    buildingClose.addEventListener('click', () => {
        buildingFrame.remove();
        buildingFrame = null;
        buildingSection.classList.remove('building-is-open');
        buildingClose.hidden = true;
        buildingOpener.focus({ preventScroll: true });
    });
    }

    // 品牌區三個分頁：故事、人物、大樓（2026-11-21 虛擬大樓併進品牌區）。
    (function initBrandTabs() {
        const tabs = [...document.querySelectorAll('.brand-tabs [role="tab"]')];
        const activate = tab => {
            tabs.forEach(item => {
                const selected = item === tab;
                item.setAttribute('aria-selected', String(selected));
                item.tabIndex = selected ? 0 : -1;
                document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
            });
        };
        // 舊連結 #virtual-building 還能用：直接打開「大樓」分頁
        const openBuildingFromHash = () => {
            if (location.hash !== '#virtual-building') return;
            const buildingTab = document.getElementById('brand-building-tab');
            if (buildingTab) activate(buildingTab);
            document.getElementById('brand').scrollIntoView();
        };
        openBuildingFromHash();
        // 圖片、產品區載入後版面會變高，等全部載完再對準一次
        window.addEventListener('load', openBuildingFromHash);
        window.addEventListener('hashchange', openBuildingFromHash);
        tabs.forEach((tab, index) => {
            tab.addEventListener('click', () => activate(tab));
            tab.addEventListener('keydown', event => {
                let target;
                if (event.key === 'ArrowRight') target = tabs[(index + 1) % tabs.length];
                if (event.key === 'ArrowLeft') target = tabs[(index + tabs.length - 1) % tabs.length];
                if (event.key === 'Home') target = tabs[0];
                if (event.key === 'End') target = tabs[tabs.length - 1];
                if (!target) return;
                event.preventDefault();
                activate(target);
                target.focus();
            });
        });
    })();

    /* =========================================
       4. 品牌團隊人物切換器
       ========================================= */
    (function initTeamSwitcher() {
        const teamData = [
            {
                name: '武裝神姬',
                job: '咖啡甜點專家',
                battleRole: '戰鬥專家',
                weapon: '武士刀×狙擊槍',
                quote: '「用數據與匠心，重新定義這間店存在的意義。」',
                // 手機版名字/座右銘擠在同一排（見 .team-mobile-namequote），完整版
                // 座右銘太長會被擠到換行，另外準備一句短版專給手機版用，桌機版彈窗
                // 的 .team-info-quote 維持用完整版 quote，不受影響
                mobileQuote: '「數據與匠心」',
                bio: '武裝神姬對品質近乎苛求：食材只要有一絲落差就直接退回，任何新品上市前，都必須先通過十輪盲測才准放行。她相信真正的浪漫不是天馬行空的靈感，而是把每個微小細節都做到位的紀律，是這間店最後、也最嚴格的把關者。',
                // 2026-12-18 擁有者：人物圖片先刪；照片到了放進 images/ 改這兩行
                avatar: 'images/team-1.jpg',
                portrait: 'images/team-1.jpg'
            },
            {
                name: '強襲魔女',
                job: '職代理店長×最強雜工',
                battleRole: '移動基地',
                weapon: '車',
                quote: '「溫度差一度，風味就不再是那個風味。」',
                mobileQuote: '「差一度，就不是了」',
                bio: '強襲魔女的戰鬥職位是「移動基地」，武器欄只寫了一個字：車。戰鬥風格寫著「只想看戲」，實際上卻是店裡所有配方溫控背後最嚴謹的把關者——缺人手時補收銀、缺食材時開車去載貨，是名符其實、什麼都攬在身上的萬能雜工。',
                // team-2.jpg 還沒真的上傳，圖片放進 images/ 資料夾就會自動生效，
                // 在那之前 avatar/portrait 各自的錯誤處理會顯示通用佔位樣式
                avatar: 'images/team-2.jpg',
                portrait: 'images/team-2.jpg'
            },
            {
                name: '貓貓',
                job: '招財貓',
                battleRole: '偵查',
                weapon: '車',
                quote: '「每一次失敗的配方，都是下一次成功的線索。」',
                mobileQuote: '「失敗是線索」',
                bio: '貓貓，代號直白到讓人懷疑是不是隨便取的，但認識他的人都知道，這個名字其實再貼切不過。工作職位登記為「招財貓」——不是因為他負責收銀或招攬客人，而是每次新品試賣的業績都莫名特別好，久而久之大家都戲稱他是店裡真正的財運吉祥物。戰鬥職位是「偵查」，這點倒是完全符合他本人的個性：對任何風味的風吹草動都異常敏銳，市面上一有新的甜點趨勢，他總是第一個發現、第一個買回來拆解分析。專用武器同樣是車，戰鬥風格也跟強襲魔女一樣寫著「只想看戲」，兩人常被說像是同一個模子刻出來的，平時窩在研發室的角落，安安靜靜地不知道在忙什麼，直到某天突然端出一款完全不像同一個人做得出來的新配方。負責新品開發與風味實驗的他，習慣用近乎科學實驗的方式反覆測試比例——同一款塔皮他能連續烤二十幾次，只為了抓出那零點五公克奶油的差異，直到找出最平衡的那個版本才肯罷休。他常說，每一次失敗的配方，都是下一次成功的線索，這句話與其說是激勵自己，不如說是他真心相信的偵查守則：任何蛛絲馬跡，都不該被輕易放過。武裝神姬常說，三人小隊裡最讓她放心的就是貓貓——外表看起來最像來亂的一個，實際上卻是把每一次失敗都仔細記錄歸檔的那個人，這份不動聲色的執著，才是他真正的戰鬥力所在。',
                avatar: 'images/team-3.jpg',
                portrait: 'images/team-3.jpg'
            }
        ];

        /* 2026-11 日式 RPG 隊伍選單：左邊隊伍（金色游標）、立繪、狀態、對話框。
           台詞與自我介紹放在對話框，一段一段翻頁：打字中點一下先顯示整句，再點翻下一段。 */
        const listEl = document.getElementById('team-avatar-list');
        if (!listEl || teamData.length === 0) return;
        const byId = id => document.getElementById(id);
        const party = listEl.closest('.party');
        const nameEl = byId('team-info-name');
        const jobEl = byId('team-info-job');
        const battleEl = byId('team-info-battle');
        const weaponEl = byId('team-info-weapon');
        const portraitEl = byId('team-portrait');
        const emptyEl = byId('team-portrait-empty');
        const stageLabel = byId('party-stage-label');
        const dialog = byId('party-dialog');
        const speakerEl = byId('party-dialog-speaker');
        const textEl = byId('party-dialog-text');
        const liveEl = byId('party-dialog-live');
        const pageEl = byId('party-dialog-page');
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const easeOut = 'cubic-bezier(0.16, 1, 0.3, 1)';
        byId('party-count').textContent = `隊伍 ${teamData.length}／${teamData.length}`;
        dialog.setAttribute('aria-label', '對話，按一下看下一段');

        // 自我介紹切成對話框的頁：在標點後斷開，每頁最多約 60 字
        const toPages = (quote, bio) => {
            const pages = [quote];
            let cur = '';
            bio.split(/(?<=[。！？；，：])/).forEach(part => {
                if (cur && (cur + part).length > 60) { pages.push(cur); cur = ''; }
                cur += part;
            });
            if (cur) pages.push(cur);
            return pages;
        };

        let pages = [];
        let page = 0;
        let typing = null;
        let announce = false;
        const finishTyping = () => {
            if (typing) clearInterval(typing);
            typing = null;
            textEl.textContent = pages[page];
            dialog.classList.remove('is-typing');
        };
        const showPage = n => {
            page = n;
            const text = pages[page];
            pageEl.textContent = `${page + 1}／${pages.length}`;
            if (announce) liveEl.textContent = text;
            if (typing) clearInterval(typing);
            typing = null;
            if (reduceMotion.matches) { finishTyping(); return; }
            let i = 0;
            textEl.textContent = '';
            dialog.classList.add('is-typing');
            typing = setInterval(() => {
                i += 1;
                textEl.textContent = text.slice(0, i);
                if (i >= text.length) finishTyping();
            }, 35);
        };
        dialog.addEventListener('click', () => {
            announce = true;
            if (typing) finishTyping();
            else showPage((page + 1) % pages.length);
        });

        const rows = teamData.map((member, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'party-member';
            btn.setAttribute('role', 'option');
            btn.innerHTML = '<span class="party-avatar"><img alt="" loading="lazy"></span><span class="party-member-text"><b></b><span></span></span>';
            btn.querySelector('b').textContent = member.name;
            btn.querySelector('.party-member-text span').textContent = member.job;
            const img = btn.querySelector('img');
            // 照片還沒上傳時顯示「待補」，不顯示瀏覽器的裂圖示
            img.addEventListener('error', () => { img.parentElement.textContent = '待補'; }, { once: true });
            img.src = member.avatar;
            btn.addEventListener('click', () => showMember(i, true));
            btn.addEventListener('keydown', event => {
                const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
                let next = step === undefined ? null : i + step;
                if (event.key === 'Home') next = 0;
                if (event.key === 'End') next = teamData.length - 1;
                if (next === null) return;
                event.preventDefault();
                next = (next + teamData.length) % teamData.length;
                showMember(next, true);
                rows[next].focus();
            });
            listEl.appendChild(btn);
            return btn;
        });

        let active = -1;
        function showMember(index, fromUser) {
            if (index === active) return;
            const dir = index > active ? 1 : -1;
            active = index;
            const member = teamData[index];
            rows.forEach((row, i) => {
                const on = i === index;
                row.classList.toggle('is-active', on);
                row.setAttribute('aria-selected', String(on));
                row.tabIndex = on ? 0 : -1;
            });
            party.style.setProperty('--party-i', index);
            nameEl.textContent = member.name;
            jobEl.textContent = member.job;
            battleEl.textContent = member.battleRole;
            weaponEl.textContent = member.weapon;
            stageLabel.textContent = `MEMBER ${String(index + 1).padStart(2, '0')}`;
            speakerEl.textContent = member.name;
            announce = fromUser;
            pages = toPages(member.quote, member.bio);
            showPage(0);

            const animate = fromUser && !reduceMotion.matches;
            if (animate) {
                party.querySelectorAll('.party-name, .party-stats > div').forEach((el, k) => {
                    el.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
                        { duration: 360, delay: k * 70, easing: easeOut, fill: 'backwards' });
                });
            }
            // 立繪：先預載，失敗就顯示「照片準備中」
            const preload = new Image();
            preload.onload = () => {
                if (teamData[active] !== member) return;
                portraitEl.src = member.portrait;
                portraitEl.alt = `${member.name}立繪`;
                portraitEl.hidden = false;
                emptyEl.hidden = true;
                if (animate) {
                    portraitEl.animate([{ opacity: 0, translate: `${-24 * dir}px 0` }, { opacity: 1, translate: '0 0' }],
                        { duration: 420, easing: easeOut });
                }
            };
            preload.onerror = () => {
                if (teamData[active] !== member) return;
                portraitEl.hidden = true;
                emptyEl.hidden = false;
            };
            preload.src = member.portrait;
        }

        showMember(0, false);
    })();

    /* =========================================
       5. 產品區塊：一個產品一個滿版畫面
       ========================================= */
    async function showPineappleModel(stage) {
        const canvas = stage.querySelector('canvas');
        const status = stage.querySelector('[role="status"]');
        try {
            const setInteractive = await window.initPineappleModel(stage);
            canvas.hidden = false;
            status.hidden = true;
            return setInteractive;
        } catch (error) {
            status.textContent = '目前無法顯示 3D 模型';
            console.warn('鳳梨酥 3D 模型無法載入', error);
        }
    }

    (function initProductPanels() {
        const placeholder = document.getElementById('products-placeholder');
        if (!placeholder) return;
        const product = productsData['2'];
        const section = document.createElement('section');
        section.id = 'products';
        /* 2026-11-23 聖誕改版（設計稿 https://claude.ai/artifact/Mz1NPmJB4Duk2mnuZaVZrZ ）：
           整頁一張卡，照片當背景，卡上只放品名、規格、價格和兩個按鈕。
           成分、過敏原、注意事項和 3D 模型都在「商品詳情」彈窗（#product-modal）。 */
        section.className = 'fullscreen-section xcard xcard-photo dark-section';
        section.setAttribute('aria-labelledby', 'products-title');
        const storeOrder = document.querySelector('#shop .shop-direct');
        if (storeOrder) storeOrder.hidden = !onSale;
        /* 2026-11-25 擁有者指定：卡片正面負責「買」（名稱、三格資訊、數量＋/−、加入購物車），
           點卡片翻到背面看介紹（上半 3D 鳳梨酥、下半三個分頁）。不再開 #product-modal。 */
        const ingredientIconSvg = {
            '土鳳梨餡': '<path d="M12 9c-3.3 0-5 2.6-5 6s1.7 6 5 6 5-2.6 5-6-1.7-6-5-6z"/><path d="M9.5 12.5l5 5M14.5 12.5l-5 5"/><path d="M12 9V4M12 6c-1.5-1.8-3.2-2.3-4.5-2M12 6c1.5-1.8 3.2-2.3 4.5-2"/>',
            '法國奶油': '<path d="M4 15l3-6h12l-3 6z"/><path d="M4 15v3h12v-3M16 18l3-3V9"/>',
            '中筋麵粉': '<path d="M12 21V8"/><path d="M12 12c-2.2 0-3.5-1.3-3.5-3.5 2.2 0 3.5 1.3 3.5 3.5zM12 12c2.2 0 3.5-1.3 3.5-3.5-2.2 0-3.5 1.3-3.5 3.5zM12 16.5c-2.2 0-3.5-1.3-3.5-3.5 2.2 0 3.5 1.3 3.5 3.5zM12 16.5c2.2 0 3.5-1.3 3.5-3.5-2.2 0-3.5 1.3-3.5 3.5zM12 8c-1.2-1.2-1.2-3 0-4.5 1.2 1.5 1.2 3.3 0 4.5z"/>',
            '雞蛋': '<path d="M12 3c-3.5 0-6 5.2-6 9.5S8.7 21 12 21s6-4.2 6-8.5S15.5 3 12 3z"/>',
            '細砂糖': '<path d="M4 12h7v7H4zM13 12h7v7h-7zM8.5 5h7v7h-7z"/>',
            '鹽': '<path d="M8 9h8l-1 12H9z"/><path d="M8 9c0-3 1.8-5 4-5s4 2 4 5"/><path d="M11 6.5h.01M13 6.5h.01M12 5.5h.01"/>'
        };
        // 背面用的線條圖示（跟成分圖示同一套筆觸）
        // 2026-11-25 擁有者：三頁都照「注意事項」的排版＝四列「圖示＋標題＋一句話」，第一列金色強調
        const icon = {
            box: '<path d="M3.5 8L12 4l8.5 4v8L12 20l-8.5-4z"/><path d="M3.5 8L12 12l8.5-4M12 12v8"/>',
            pot: '<path d="M4 11h16v2.5A6.5 6.5 0 0 1 13.5 20h-3A6.5 6.5 0 0 1 4 13.5z"/><path d="M2.5 11h19M9.5 3.5c-1 1.4 1 2.6 0 4.5M14 3.5c-1 1.4 1 2.6 0 4.5"/>',
            warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.2h.01"/>',
            cold: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
            sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
            hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-1.5-2.7a1.5 1.5 0 0 1 2.6-1.5L8 15"/>',
            book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M9 8h7M9 11.5h5"/>',
            info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>'
        };
        const nutritionHtml = f => {
            const names = ['熱量', '蛋白質', '脂肪', '　飽和脂肪', '　反式脂肪', '碳水化合物', '　糖', '鈉'];
            const cell = (i, v) => i === 0 ? `${Math.round(v)} 大卡` : i === 7 ? `${Math.round(v)} 毫克` : `${v.toFixed(1)} 公克`;
            return names.map((n, i) => `<tr><th scope="row">${n}</th><td>${cell(i, f.nutrition[i] * product.serving / 100)}</td><td>${cell(i, f.nutrition[i])}</td></tr>`).join('');
        };
        // 每個詞綁在一起，只在標點後換行（不會把「杏仁」拆成兩行；iPhone 不吃 keep-all）
        const keep = t => t.replace(/[^、，；]+[、，；]?/g, '<span class="kw">$&</span>');
        const row = (key, title, text, warn) => `<li${warn ? ' class="is-warn"' : ''}><i><svg class="pcard-ico" viewBox="0 0 24 24" aria-hidden="true">${icon[key] || ingredientIconSvg[key]}</svg></i><b>${title}</b><span>${keep(text)}</span></li>`;
        section.innerHTML = `
            <div class="brand-carousel product-carousel" role="group" aria-label="產品卡片">
            <div class="brand-carousel-cards">
            <div class="pcard brand-carousel-card" data-position="center">
            <div class="pcard-inner">
            <div class="xpanel xpanel-rpg pcard-face pcard-front">
            <div class="xcard-bg xcard-bg-product" aria-hidden="true">
                <figure class="pshot">
                    <span class="pshot-light"></span>
                    <img src="images/products/pound.svg" width="420" height="340" alt="">
                    <span class="pshot-floor"></span>
                </figure>
            </div>
            <p class="xcard-eyebrow xcard-eyebrow-top">產品</p>
            <span class="cake-caption">示意圖</span>
            <div class="pcard-stage pcard-stage-front pineapple-model-stage" aria-hidden="true">
                <canvas hidden></canvas>
                <p class="pastry-image-note" role="status"></p>
            </div>
            <div class="rpg-card-head" aria-hidden="true">
                <span class="rpg-card-no">No.001</span>
            </div>
            <div class="xcard-body">
                <div class="xcard-copy">
                    <div class="lr-row"><h2 class="xcard-title" id="products-title">${product.name}</h2><label class="flavor"><span class="sr-only">口味</span><select class="flavor-select">${product.flavors.map((f, i) => `<option value="${i}">${f.name}</option>`).join('')}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></label></div>
                    <div class="xcard-actions pcard-buy-row">
                        <div class="pcard-qty" role="group" aria-label="購買數量">
                            <button type="button" class="pcard-qty-btn" data-step="-1" aria-label="少一條" disabled>&minus;</button>
                            <output class="pcard-qty-value" aria-live="polite">1</output>
                            <button type="button" class="pcard-qty-btn" data-step="1" aria-label="多一條">&plus;</button>
                        </div>
                        <button type="button" class="xbtn xbtn-solid xcard-buy"><span class="xcard-buy-text">加入購物車</span><span class="xcard-buy-total">・NT$<span class="pcard-total" aria-live="polite">${unitPrice.toLocaleString()}</span></span></button>
                    </div>
                    <div class="buy-foot">
                    <button type="button" class="pcard-flip-hint pcard-to-back">成分與詳情<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg></button></div>
                </div>
            </div>
            </div>
            <div class="xpanel pcard-face pcard-back" inert>
                <!-- 2026-12-08 擁有者：背面拿掉 3D 鳳梨酥，整面放「買之前要知道的事」：成分／營養標示／保存與注意。
                     成分是草擬，要跟實際配方核對；營養數值、淨重、有效天數等擁有者提供後再填（不能自己編）。 -->
                <div class="pcard-back-head">
                    <p class="xcard-eyebrow">${product.name}<span class="xcard-eyebrow-en">${product.flavors[0].name}</span></p>
                </div>
                <div class="pcard-lower pcard-lower-full">
                    <section class="pcard-sheet is-active" role="tabpanel" id="pcard-sheet-ing" aria-labelledby="pcard-pill-ing">
                        <ul class="pcard-rows">
                            ${row('中筋麵粉', '成分', product.flavors[0].contents)}
                            ${row('pot', '添加物', product.label.additive)}
                            ${row('box', '淨重', product.label.weight)}
                            ${row('info', '原產地', product.label.origin)}
                            ${row('hand', '製造者', product.label.maker)}
                            ${row('warn', '過敏原', `本產品含有${product.allergens}，不適合對其過敏體質者食用`, true)}
                        </ul>
                        ${product.simulated ? '<p class="pcard-nutrition-note">＊模擬資料，開賣前會換成實際內容</p>' : ''}
                    </section>
                    <section class="pcard-sheet" role="tabpanel" id="pcard-sheet-nut" aria-labelledby="pcard-pill-nut" aria-hidden="true">
                        <div class="nut-wrap">
                            <p class="nut-head"><b>每一份量 ${product.serving} 公克</b><span>一整條 ${product.servings} 份</span></p>
                            <table class="pcard-nutrition" aria-label="營養標示">
                                <thead><tr><td></td><th scope="col">每份</th><th scope="col">每 100 公克</th></tr></thead>
                                <tbody>${nutritionHtml(product.flavors[0])}</tbody>
                            </table>
                        </div>
                        ${product.simulated ? '<p class="pcard-nutrition-note">模擬數值，開賣前會換成實際數據</p>' : ''}
                    </section>
                    <section class="pcard-sheet" role="tabpanel" id="pcard-sheet-note" aria-labelledby="pcard-pill-note" aria-hidden="true">
                        <ul class="pcard-rows">
                            ${row('sun', '保存方式', '放室溫陰涼處，避開日曬和高溫')}
                            ${row('cold', '開封後', '密封好、盡快吃完，天熱請冷藏')}
                            ${row('info', '有效日期', `印在包裝上，收到時至少還有 ${product.label.minDays}`)}
                            ${row('warn', '食用提醒', '含蜂蜜，未滿一歲的嬰兒請勿食用')}
                            ${row('hand', '收到先檢查', '破損、變質或寄錯，請拍照盡快告訴我們')}
                            ${row('book', '退換貨', '易腐敗食品，不適用七天鑑賞期；商品有問題可退換')}
                        </ul>
                        ${product.simulated ? '<p class="pcard-nutrition-note">＊模擬資料，開賣前會換成實際內容</p>' : ''}
                    </section>
                </div>
                <div class="pcard-pills" role="tablist" aria-label="產品資訊">
                    <button type="button" class="pcard-pill" role="tab" id="pcard-pill-ing" aria-controls="pcard-sheet-ing" aria-selected="true">成分</button>
                    <button type="button" class="pcard-pill" role="tab" id="pcard-pill-nut" aria-controls="pcard-sheet-nut" aria-selected="false" tabindex="-1">營養標示</button>
                    <button type="button" class="pcard-pill" role="tab" id="pcard-pill-note" aria-controls="pcard-sheet-note" aria-selected="false" tabindex="-1">保存與注意</button>
                </div>
                <button type="button" class="pcard-flip-hint pcard-to-front">翻回正面<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg></button>
            </div>
            </div>
            </div>
            <!-- 2026-12-08 擁有者：No.002「準備中」空卡先收起來，有第二款產品再加回一張 article.brand-carousel-card -->
            </div>
            <button class="brand-carousel-arrow" type="button" data-step="-1" aria-label="上一張產品卡片" hidden><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
            <button class="brand-carousel-arrow" type="button" data-step="1" aria-label="下一張產品卡片" hidden><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            <span class="sr-only" role="status" aria-atomic="true"></span>
            </div>`;

        bindPurchase();

        function bindPurchase() {
            /* 正面：數量＋/− 和加入購物車 */
            let buyQty = 1;
            const qtyValue = section.querySelector('.pcard-qty-value');
            const totalEl = section.querySelector('.pcard-total');
            const minus = section.querySelector('.pcard-qty-btn[data-step="-1"]');
            const plus = section.querySelector('.pcard-qty-btn[data-step="1"]');
            // 價格格子顯示「單價 × 數量」的總價，數量一變就跟著變（2026-11-25 擁有者要求）
            function setBuyQty(n) {
                buyQty = Math.max(1, Math.min(99, n));
                qtyValue.textContent = buyQty;
                minus.disabled = buyQty === 1;
                plus.disabled = buyQty === 99;
                totalEl.textContent = (unitPrice * buyQty).toLocaleString();
            }
            /* 口味：換圖、換背面的口味和成分，加入購物車時各算一項；數量不歸零 */
            let flavor = product.flavors[0];
            const flavorSelect = section.querySelector('.flavor-select');
            const shot = section.querySelector('.pshot img');
            const backFlavor = section.querySelector('.pcard-back-head .xcard-eyebrow-en');
            const [contents] = section.querySelectorAll('#pcard-sheet-ing .pcard-rows li > span');
            const nutritionBody = section.querySelector('.pcard-nutrition tbody');
            product.flavors.forEach(f => { new Image().src = f.image; });
            flavorSelect.addEventListener('change', () => {
                flavor = product.flavors[flavorSelect.value];
                shot.src = flavor.image;
                backFlavor.textContent = flavor.name;
                contents.innerHTML = keep(flavor.contents);
                nutritionBody.innerHTML = nutritionHtml(flavor);
            });
            section.querySelectorAll('.pcard-qty-btn').forEach(btn => {
                btn.addEventListener('click', () => setBuyQty(buyQty + Number(btn.dataset.step)));
            });
            const buyText = section.querySelector('.xcard-buy-text');
            const buyButton = section.querySelector('.xcard-buy');
            const buyTotal = section.querySelector('.xcard-buy-total');
            // 2026-12-08：按鈕上的金額只在平常狀態顯示（「加入中…」「已加入！」時先藏起來）
            const setBuyLabel = text => { buyText.textContent = text; buyTotal.hidden = text !== '加入購物車'; };
            let buyFeedbackTimer;
            buyButton.addEventListener('click', async () => {
                if (!onSale || typeof window.addItemToCart !== 'function') return;
                clearTimeout(buyFeedbackTimer);
                buyButton.disabled = true;
                minus.disabled = true;
                plus.disabled = true;
                setBuyLabel('加入中…');
                try {
                    const added = await window.addItemToCart({ productId: flavor.id, name: flavor.cartName, price: unitPrice, qty: buyQty });
                    setBuyLabel(added ? '已加入！' : '加入購物車');
                    if (added) {
                        setBuyQty(1);
                        buyFeedbackTimer = setTimeout(() => { setBuyLabel('加入購物車'); }, 1200);
                    }
                } catch (error) {
                    console.error('加入購物車失敗', error);
                    setBuyLabel('重試加入');
                } finally {
                    buyButton.disabled = false;
                    minus.disabled = buyQty === 1;
                    plus.disabled = buyQty === 99;
                }
            });
        }

        /* 翻面：正面點按鈕以外的地方翻到背面；背面用「正面」鍵或點空白處翻回來。
           3D 模型第一次翻到背面才載入，看不到的那一面設成 inert（點不到、讀屏軟體也跳過）。 */
        const pcard = section.querySelector('.pcard');
        const front = section.querySelector('.pcard-front');
        const back = section.querySelector('.pcard-back');
        const inner = section.querySelector('.pcard-inner');
        let modelRequested = false;
        /* 翻到背面停好之後，拿掉整張卡的 3D 旋轉（is-settled）。WebGL 畫布放在 3D 旋轉的圖層裡，
           手機每畫一格都要重新合成，拖鳳梨酥會很卡（2026-11-25 擁有者回報）。翻回正面前再裝回去。 */
        inner.addEventListener('transitionend', e => {
            if (e.target === inner && e.propertyName === 'transform' && pcard.classList.contains('is-flipped')) {
                pcard.classList.add('is-settled');
            }
        });
        function setFlipped(flipped, moveFocus) {
            if (!flipped && pcard.classList.contains('is-settled')) {
                inner.style.transition = 'none';
                pcard.classList.remove('is-settled');
                void inner.offsetWidth;
                inner.style.transition = '';
                void inner.offsetWidth;
            }
            pcard.classList.toggle('is-flipped', flipped);
            front.inert = flipped;
            back.inert = !flipped;
            const backStage = section.querySelector('.pcard-back .pcard-stage'); // 2026-12-08 背面已拿掉 3D，留著判斷以後放回來也能用
            if (flipped && !modelRequested && backStage) {
                modelRequested = true;
                backStage.querySelector('.pastry-image-note').textContent = '正在載入 3D 模型';
                showPineappleModel(backStage);
            }
            if (moveFocus) (flipped ? back.querySelector('.pcard-to-front') : front.querySelector('.pcard-to-back')).focus({ preventScroll: true });
        }
        pcard._setFlipped = flipped => setFlipped(flipped, false);
        /* 2026-12-07 擁有者選「科技感主視覺」：正面原本是「圖片準備中」，改放固定角度的 3D 鳳梨酥。
           卡片接近畫面才載入，避免拖慢首頁；背面那顆仍然可以拖曳旋轉。 */
        const frontStage = front.querySelector('.pcard-stage-front');
        const SHOW_FRONT_3D = false; // 2026-12-07 擁有者：正面 3D 先隱藏；要再打開改成 true
        if (SHOW_FRONT_3D && frontStage && 'IntersectionObserver' in window) {
            const io3d = new IntersectionObserver(entries => {
                if (!entries.some(e => e.isIntersecting)) return;
                io3d.disconnect();
                showPineappleModel(frontStage).then(setInteractive => {
                    if (!setInteractive) return;
                    setInteractive(false);
                    front.classList.add('has-model');
                });
            }, { rootMargin: '200px 0px' });
            io3d.observe(front);
        }
        const interactive = 'button, a, input, select, output, canvas, .pcard-qty, .flavor';
        front.addEventListener('click', e => {
            if (e.target.closest(interactive) && !e.target.closest('.pcard-to-back')) return;
            setFlipped(true, e.detail === 0);
        });
        /* 背面：點哪裡都翻回正面（2026-11-25 擁有者），只有三個膠囊例外；
           3D 鳳梨酥輕點也會翻，但拖曳轉動（手指移動超過 8px）不算 */
        let backDown = null;
        back.addEventListener('pointerdown', e => { backDown = { x: e.clientX, y: e.clientY }; });
        back.addEventListener('click', e => {
            const moved = backDown && Math.hypot(e.clientX - backDown.x, e.clientY - backDown.y) > 8;
            backDown = null;
            if (e.detail !== 0 && moved) return;
            if (e.target.closest('.pcard-pills')) return;
            if (e.target.closest('canvas') && e.detail === 0) return; // 鍵盤在 3D 上按 Enter 不翻
            setFlipped(false, e.detail === 0);
        });

        /* 背面三個膠囊＝分頁：一開始顯示「產品介紹」，點膠囊切換內容；方向鍵可左右切換 */
        const pills = [...section.querySelectorAll('.pcard-pill')];
        function selectPill(pill) {
            pills.forEach(p => {
                const on = p === pill;
                p.setAttribute('aria-selected', String(on));
                p.tabIndex = on ? 0 : -1;
                const panel = section.querySelector('#' + p.getAttribute('aria-controls'));
                panel.classList.toggle('is-active', on);
                panel.setAttribute('aria-hidden', String(!on));
            });
        }
        pills.forEach((pill, i) => {
            pill.addEventListener('click', () => selectPill(pill));
            pill.addEventListener('keydown', e => {
                const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                e.stopPropagation(); // 不要讓外層的換卡也收到
                const next = pills[(i + step + pills.length) % pills.length];
                selectPill(next);
                next.focus();
            });
        });
        placeholder.replaceWith(section);
        initCardCarousel(section.querySelector(".product-carousel"), { ignore: "canvas, .pcard-qty", capture: false, loop: false });

        /* 桌機滑鼠移到產品照上，淡金光跟著游標走（CSS 在 style.css「知識庫靈感三項」）。
           只在有滑鼠的裝置綁定；用 rAF 節流，一個畫面最多寫一次。 */
        const photo = section.querySelector('.xcard-bg-product');
        if (photo && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            let glowFrame = 0;
            photo.addEventListener('pointermove', e => {
                if (glowFrame) return;
                glowFrame = requestAnimationFrame(() => {
                    const r = photo.getBoundingClientRect();
                    photo.style.setProperty('--gx', `${e.clientX - r.left}px`);
                    photo.style.setProperty('--gy', `${e.clientY - r.top}px`);
                    glowFrame = 0;
                });
            });
        }
    })();

    /* =========================================
       10. 果凍彈跳式頁面浮現 (徹底解決閃爍問題)
       ========================================= */
    const revealElements = document.querySelectorAll('.reveal-element, .reveal-fade, .reveal-slide-left, .reveal-slide-right, .reveal-zoom, .reveal-sheen');
    const REVEAL_BASE_DELAY = 200; // 滿版吸附會讓區塊瞬間跳出來，延遲一下再播動畫才看得到
    const revealTimers = new WeakMap();

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const el = entry.target;
            const pendingTimer = revealTimers.get(el);
            if (pendingTimer) clearTimeout(pendingTimer);

            if (entry.isIntersecting) {
                const stagger = parseFloat(el.dataset.revealDelay || '0') * 1000;
                revealTimers.set(el, setTimeout(() => {
                    el.classList.add('reveal-active');
                }, REVEAL_BASE_DELAY + stagger));
            } else {
                // 離開畫面就重置，捲回來時可以再播一次
                el.classList.remove('reveal-active');
            }
        });
    }, {
        root: null,
        rootMargin: '0px 0px -10% 0px',
        threshold: 0
    });

    revealElements.forEach(el => revealObserver.observe(el));

    /* 電玩感「獲得道具」：加入購物車成功時，畫面正中間跳出道具卡（js/member.js 呼叫）。
       2026-11-25 擁有者覺得原本上方那條太硬，改成置中的黑金小卡：商品照圓章＋金色光暈＋一圈金色星點，
       彈出來停約 1.8 秒自己收掉，不擋操作（pointer-events: none）。 */
    (function initItemGet() {
        let box = null;
        let hideTimer = null;
        window.showItemGet = (name, qty) => {
            if (!box) {
                box = document.createElement('div');
                box.className = 'item-get';
                box.setAttribute('role', 'status');
                box.innerHTML = `
                    <div class="item-get-card">
                        <span class="item-get-glow" aria-hidden="true"></span>
                        <span class="item-get-sparks" aria-hidden="true">${'<i></i>'.repeat(8)}</span>
                        <span class="item-get-art" aria-hidden="true"><i class="fa-solid fa-check"></i></span>
                        <span class="item-get-label">已加入購物車</span>
                        <b class="item-get-name"></b>
                        <span class="item-get-qty"></span>
                    </div>`;
                document.body.appendChild(box);
            }
            box.querySelector('.item-get-name').textContent = name;
            box.querySelector('.item-get-qty').textContent = `×${qty} 條`;
            box.classList.remove('is-shown', 'is-leaving');
            void box.offsetWidth;
            box.classList.add('is-shown');
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                box.classList.add('is-leaving');
                hideTimer = setTimeout(() => box.classList.remove('is-shown', 'is-leaving'), 300);
            }, 1800);
        };
    })();

    /* 送出訂單後：收據從黑色出單機「印」出來（js/member.js 呼叫，取代原本的 alert）。
       匯款資訊直接讀結帳彈窗裡的同一份文字，不另外寫死。網址加 ?receipt=1 可預覽。 */
    (function initOrderReceipt() {
        const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const pad = n => String(n).padStart(2, '0');
        const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
        let overlay = null;
        let lastFocus = null;
        let hideTimer = null;

        function paymentLines() {
            return [...document.querySelectorAll('.checkout-payment-row')].map(row => {
                const label = row.querySelector('.checkout-payment-label');
                const value = row.querySelector('#checkout-payment-account-num') || row.querySelector('.checkout-payment-value');
                return label && value ? [label.textContent.trim(), value.textContent.trim()] : null;
            }).filter(Boolean);
        }

        function close() {
            if (!overlay) return;
            overlay.classList.remove('is-open');
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                if (!overlay.classList.contains('is-open')) overlay.hidden = true;
            }, 260);
            document.removeEventListener('keydown', onKey);
            if (lastFocus) lastFocus.focus();
        }
        function onKey(e) { if (e.key === 'Escape') close(); }

        window.showOrderReceipt = ({ items = [], subtotal = 0, pickupDate = '', customerName = '' } = {}) => {
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.className = 'receipt-overlay';
                overlay.setAttribute('role', 'dialog');
                overlay.setAttribute('aria-modal', 'true');
                overlay.setAttribute('aria-labelledby', 'receipt-title');
                document.body.appendChild(overlay);
                overlay.addEventListener('click', e => {
                    if (e.target === overlay || e.target.closest('.receipt-done')) close();
                });
            }
            const now = new Date();
            const pick = pickupDate ? new Date(pickupDate + 'T00:00:00') : null;
            const pickText = pick ? `${pick.getFullYear()}.${pad(pick.getMonth() + 1)}.${pad(pick.getDate())}（${WEEK[pick.getDay()]}）` : '—';
            const no = `CD${now.getFullYear() % 100}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
            const rows = items.map(it => `<li><span>${esc(it.name)} <em>×${esc(it.qty)}</em></span><span>NT$ ${esc(it.price * it.qty)}</span></li>`).join('');
            const pay = paymentLines().map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

            overlay.innerHTML = `
                <div class="receipt-stage">
                    <div class="receipt-printer" aria-hidden="true"><span class="receipt-printer-led"></span><span class="receipt-printer-name">ORDER PRINTER</span></div>
                    <div class="receipt-clip">
                        <div class="receipt-paper">
                            <p class="receipt-brand">PROJECT.CD</p>
                            <p class="receipt-tagline">一個人的甜點研究室</p>
                            <h2 class="receipt-title" id="receipt-title">訂單已送出</h2>
                            <p class="receipt-meta"><span>NO. ${no}</span><span>${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}</span></p>
                            <ul class="receipt-items">${rows}</ul>
                            <p class="receipt-total"><span>小計</span><span>NT$ ${esc(subtotal)}</span></p>
                            <dl class="receipt-info">
                                <div><dt>取貨日</dt><dd>${pickText}</dd></div>
                                ${customerName ? `<div><dt>訂購人</dt><dd>${esc(customerName)}</dd></div>` : ''}
                                ${pay}
                            </dl>
                            <p class="receipt-note">請依上方帳戶完成匯款；確認款項後，出貨前會透過 LINE 提供取貨資訊。</p>
                            <p class="receipt-thanks">THANK YOU</p>
                        </div>
                    </div>
                    <button type="button" class="receipt-done">完成</button>
                </div>`;

            lastFocus = document.activeElement;
            clearTimeout(hideTimer);
            overlay.classList.remove('is-open');
            overlay.hidden = false;
            void overlay.offsetWidth;
            overlay.classList.add('is-open');
            overlay.querySelector('.receipt-done').focus({ preventScroll: true });
            document.addEventListener('keydown', onKey);
        };

        if (new URLSearchParams(location.search).has('receipt')) {
            const d = new Date(); d.setDate(d.getDate() + 6);
            if (d.getDay() === 1) d.setDate(d.getDate() + 1);
            window.addEventListener('load', () => setTimeout(() => window.showOrderReceipt({
                items: [{ name: '磅蛋糕', qty: 2, price: 360 }, { name: '磅蛋糕禮盒', qty: 1, price: 680 }],
                subtotal: 1400,
                pickupDate: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
                customerName: '預覽顧客'
            }), 600));
        }
    })();

    /* =========================================
       每個頁面的進場編排（2026-11）
       每一頁列出「依閱讀順序」要浮上來的元素；頁面捲進畫面 35% 時加上
       .is-inview，CSS 依 --enter-i 一個接一個播。離開畫面就重置，捲回來再播一次。
       這裡只管進場動畫，導覽列高亮與 LOGO 深淺仍只由 navObserver 決定。
       ========================================= */
    (function initSectionEntrances() {
        const plans = [
            ['#products', ['.xcard-title', '.xcard-text', '.xcard-price', '.xcard-actions']],
            ['#brand', ['.xcard-title', '.xcard-text', '.story-party li', '.xcard-actions']],
            ['#shop', ['.xcard-title', '.xcard-text', '.store-row']],
            ['.site-footer', [
                '.site-footer-brand', '.site-footer-col', '.site-footer-social', '.site-footer-bottom'
            ]]
        ];
        const scopes = new Set();
        plans.forEach(([scopeSel, steps]) => {
            const scope = document.querySelector(scopeSel);
            if (!scope) return;
            scopes.add(scope);
            let i = 0;
            steps.forEach(step => {
                const [sel, variant] = Array.isArray(step) ? step : [step, null];
                scope.querySelectorAll(sel).forEach(el => {
                    el.classList.add('enter');
                    if (variant) el.classList.add(variant);
                    el.style.setProperty('--enter-i', Math.min(i++, 12));
                });
            });
        });
        const entranceObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting && entry.intersectionRatio >= 0.2) entry.target.classList.add('is-inview');
                else if (!entry.isIntersecting) entry.target.classList.remove('is-inview');
            });
        }, { threshold: [0, 0.2] });
        scopes.forEach(scope => entranceObserver.observe(scope));
    })();

    /* =========================================
       11. Scrollspy 導覽列滾動自動高亮
       ========================================= */
    const sections = document.querySelectorAll('header[id], section[id]');
    const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    const sectionDotsEl = document.getElementById('section-dots');
    const sectionDots = document.querySelectorAll('.section-dot');
    const sectionIndexEl = document.getElementById('section-index');
    const sectionIndexCurrent = document.getElementById('section-index-current');
    // 總頁數跟著右側小圓點數量自動計算，新增或移除章節時不用再手動改數字
    const sectionIndexTotal = document.getElementById('section-index-total');
    const sectionIndexName = document.getElementById('section-index-name');
    if (sectionIndexTotal) sectionIndexTotal.textContent = String(sectionDots.length).padStart(2, '0');

    const observerOptions = {
        root: null,
        rootMargin: '-30% 0px -60% 0px',
        threshold: 0
    };

    const navObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // 有些滿版區塊（例如品牌介紹）沒有自己的導覽列項目，用 data-nav-group 歸類到既有項目底下
                const currentId = entry.target.dataset.navGroup || entry.target.getAttribute('id');
                const isDark = entry.target.classList.contains('dark-section');

                navLinks.forEach(link => {
                    const href = link.getAttribute('href');
                    const isActive = href === `#${currentId}`;
                    link.classList.toggle('active', isActive);
                });

                sectionDots.forEach(dot => {
                    dot.classList.toggle('active', dot.dataset.target === currentId);
                });

                if (sectionDotsEl) {
                    sectionDotsEl.classList.toggle('on-dark', isDark);
                }

                // 左側頁碼標籤：跟右側小圓點共用同一個 currentId／isDark 判斷，
                // 兩邊才會同步切換，不會有時間差造成的不一致
                if (sectionIndexCurrent) {
                    const dotIndex = Array.from(sectionDots).findIndex(dot => dot.dataset.target === currentId);
                    if (dotIndex !== -1) {
                        const nextNum = String(dotIndex + 1).padStart(2, '0');
                        // 電玩感 HUD：換關時數字從下往上翻上來，關卡名稱跟著換
                        if (sectionIndexCurrent.textContent !== nextNum) {
                            sectionIndexCurrent.textContent = nextNum;
                            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                                sectionIndexCurrent.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }],
                                    { duration: 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
                            }
                        }
                        if (sectionIndexName) sectionIndexName.textContent = sectionDots[dotIndex].getAttribute('aria-label') || '';
                    }
                }

                if (sectionIndexEl) {
                    sectionIndexEl.classList.toggle('on-dark', isDark);
                }

                // 導覽列深淺色也交給同一個observer驅動，不再靠scroll事件手動算位置
                navbar.classList.toggle('on-dark', isDark);
            }
        });
    }, observerOptions);

    sections.forEach(section => navObserver.observe(section));

    /* =========================================
       12b. 聯繫彈窗開關（原本是頁面上滾動得到的區塊，改成點導覽列聯繫圖示才彈出）
       ========================================= */
    const contactModal = document.getElementById('contact-modal');
    const contactModalClose = document.getElementById('contact-modal-close');
    const contactTrigger = document.getElementById('nav-btn-contact');

    if (contactModal && contactModalClose && contactTrigger) {
        contactTrigger.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(contactModal);
        });

        contactModalClose.addEventListener('click', () => closeModal(contactModal));
    }

    /* =========================================
       12c. 常見問題彈窗開關（原本是頁面上滾動得到的區塊，改成點頁尾連結才彈出）
       ========================================= */
    const faqModal = document.getElementById('faq-modal');
    const faqModalClose = document.getElementById('faq-modal-close');
    const footerLinkFaq = document.getElementById('footer-link-faq');

    if (faqModal && faqModalClose && footerLinkFaq) {
        footerLinkFaq.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(faqModal);
        });

        faqModalClose.addEventListener('click', () => closeModal(faqModal));
    }

    /* =========================================
       13. 聯繫表單發送成功互動反饋
       ========================================= */
    const contactForm = document.getElementById('contact-form');
    const btnSubmit = document.getElementById('btn-contact-submit');

    // 寄信服務還沒開通（index.html 的 action 還是 YOUR_FORM_ID）時，表單送不出去：
    // 只留「留言」一格，按下去打開 LINE 官方帳號並帶好文字。填上真的表單編號後自動變回原本的表單。
    const contactViaLine = !!contactForm && contactForm.action.includes('YOUR_FORM_ID');
    if (contactViaLine) {
        contactForm.classList.add('is-line');
        contactForm.querySelector('.form-grid').hidden = true;
        contactForm.querySelectorAll('.form-grid input').forEach(i => { i.disabled = true; });
        document.querySelector('.contact-visual-sub').textContent = '寫下問題，按下按鈕會打開 LINE 並帶好文字，再按傳送就可以。';
        btnSubmit.querySelector('.btn-text').textContent = '用 LINE 傳給我們';
    }

    if (contactForm && btnSubmit) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (contactViaLine) {
                const text = contactForm.querySelector('#message').value.trim();
                const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
                // 帶文字的連結只有手機版 LINE 支援；電腦改開官方帳號頁
                location.href = phone && text
                    ? 'https://line.me/R/oaMessage/%40572bkqdy/?' + encodeURIComponent(text)
                    : 'https://line.me/R/ti/p/@572bkqdy';
                return;
            }

            const originalHTML = btnSubmit.innerHTML;

            btnSubmit.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>傳送中...</span>`;
            btnSubmit.disabled = true;

            fetch(contactForm.action, {
                method: contactForm.method,
                body: new FormData(contactForm),
                headers: { 'Accept': 'application/json' }
            })
                .then(response => {
                    if (!response.ok) throw new Error('submit failed');
                    btnSubmit.innerHTML = `<i class="fa-solid fa-check"></i> <span>發送成功！</span>`;
                    btnSubmit.style.backgroundColor = '#1F5C23';
                    btnSubmit.style.color = '#ffffff';
                    contactForm.reset();
                })
                .catch(() => {
                    btnSubmit.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> <span>發送失敗，請稍後再試</span>`;
                    btnSubmit.style.backgroundColor = '#B30000';
                    btnSubmit.style.color = '#ffffff';
                })
                .finally(() => {
                    setTimeout(() => {
                        btnSubmit.innerHTML = originalHTML;
                        btnSubmit.style.backgroundColor = '';
                        btnSubmit.style.color = '';
                        btnSubmit.disabled = false;
                    }, 2500);
                });
        });
    }

    /* =========================================
       13b. 購物車未登入引導畫面的貓咪插畫，還沒上傳時的優雅預留樣式
       ========================================= */
    const cartLoginGateCatImg = document.getElementById('cart-login-gate-cat-img');
    if (cartLoginGateCatImg) {
        // 這張是寫死在 HTML 裡的靜態 <img>，瀏覽器在 parse 到這個標籤時就會立刻開始
        // 抓取，很可能在這支 script 執行以前就已經抓取失敗、error 事件已經錯過了——
        // 跟其他張用 JS 動態塞 innerHTML 才設 src 的圖片（監聽器一定先掛好）不同，
        // 這裡要先補判斷 complete + naturalWidth===0（已經載入失敗過的訊號），
        // 不能只靠 addEventListener('error', ...) 賭監聽器掛的時機夠早
        const markFallback = () => cartLoginGateCatImg.parentElement.classList.add('img-fallback');
        if (cartLoginGateCatImg.complete && cartLoginGateCatImg.naturalWidth === 0) {
            markFallback();
        } else {
            cartLoginGateCatImg.addEventListener('error', markFallback, { once: true });
        }
    }

    /* =========================================
       14. Modal 無障礙輔助 (焦點管理 + Tab 循環鎖定)
       ========================================= */
    let lastFocusedBeforeModal = null;

    function getFocusableElements(container) {
        // 2026-12-07 Gemini 檢查：排除隱藏欄位與藏起來的區塊，不然 Tab 會跳出彈窗或卡住
        return Array.from(container.querySelectorAll(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )).filter(el => !el.closest('[hidden], [inert]') && el.getClientRects().length > 0);
    }

    // 彈窗開著時鎖住背景頁面的捲動——手機版彈窗是 fixed 疊層，背景本身仍是可捲動的長頁面，
    // 沒鎖住的話背景會透出一條頁面捲軸，使用者也能在彈窗打開時把背景拖動捲走。
    // 用 Set 記錄目前開著的彈窗而不是單純計數器，是因為有些流程會疊兩層彈窗
    // （例如商品彈窗開著時再跳出登入彈窗），用 Set 才不會因為開關順序不對稱而讓計數器對不齊
    const openModals = new Set();

    function syncBodyScrollLock() {
        document.body.style.overflow = openModals.size > 0 ? 'hidden' : '';
        // 2026-12-14 給 CSS 用的開關（取代很耗效能的 body:has(.modal-overlay.active)）
        const root = document.documentElement;
        root.classList.toggle('modal-open', openModals.size > 0);
        root.classList.toggle('modal-raise-nav', [...openModals].some(m => ['cart-modal', 'account-modal', 'auth-modal'].includes(m.id)));
    }

    function openModal(modal) {
        lastFocusedBeforeModal = document.activeElement;
        modal.removeAttribute('inert');
        modal.setAttribute('aria-hidden', 'false');
        modal.classList.add('active');
        openModals.add(modal);
        syncBodyScrollLock();
        const focusable = getFocusableElements(modal);
        (focusable[0] || modal).focus();
    }

    function closeModal(modal) {
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
        modal.setAttribute('inert', '');
        openModals.delete(modal);
        syncBodyScrollLock();
        if (lastFocusedBeforeModal) lastFocusedBeforeModal.focus();
    }

    // 讓 js/member.js（會員登入、購物車、結帳彈窗）可以共用同一套開關/焦點管理邏輯，不用重複寫一份
    window.openModal = openModal;
    window.closeModal = closeModal;

    // 品牌卡的「認識團隊」：打開 RPG 隊伍選單彈窗（2026-11-23 聖誕改版從品牌區搬過來）
    const teamModal = document.getElementById('team-modal');
    const teamOpen = document.getElementById('brand-team-open');
    if (teamModal && teamOpen) {
        teamOpen.addEventListener('click', () => {
            openModal(teamModal);
            window.dispatchEvent(new Event('resize'));
        });
        document.getElementById('team-modal-close').addEventListener('click', () => closeModal(teamModal));
    }

    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') return;
            const focusable = getFocusableElements(modal);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });
    });

    /* =========================================
       15. 顧客服務條款彈窗 (Policy Modal)
       ========================================= */
    const policyModal = document.getElementById('policy-modal');
    const policyModalClose = document.getElementById('policy-modal-close');
    const policyTitle = document.getElementById('policy-modal-title');
    const policyBody = document.getElementById('policy-modal-body');
    const policyLinks = document.querySelectorAll('.policy-link');

    // 購物說明（2026-11-30 擁有者）：常見問題、退換貨、服務條款與隱私權共用一個全滿彈窗。
    // 每項＝[標題, 一句內容]；改字只改這裡（搜尋結果用的常見問題在 index.html 開頭，要一起改）。
    const helpData = {
        "faq": {
            "title": "常見問題",
            "en": "FAQ",
            "items": [
                [
                    "官網怎麼買、怎麼取貨？",
                    "用 Email 加入會員、選好口味、數量和取貨日，送出後 48 小時內匯款並留帳號末五碼；對帳後寄到你選的 7-11 或全家，出貨前用 LINE 通知。最早下單 5 天後取貨，週一不取貨。運費每筆訂單 60 元（台灣本島），離島請先聯絡我們。"
                ],
                [
                    "有門市嗎？還能在哪裡買？",
                    "我們是一人在家手作，沒有實體門市，目前主打磅蛋糕。蝦皮購物、7-ELEVEN 賣貨便、全家好賣+ 即將開放，開放後依各平台規則出貨。"
                ],
                [
                    "可以放多久？怎麼保存？",
                    "放室溫陰涼處，避開日曬和高溫；開封後密封好、盡快吃完，天熱請放冰箱冷藏。有效日期印在包裝上，收到時至少還剩幾天寫在產品卡背面。"
                ],
                [
                    "有哪些過敏原？",
                    `磅蛋糕含有${productsData['2'].allergens}，不適合對其過敏體質者食用。`
                ],
                [
                    "可以大量訂購嗎？",
                    "歡迎節慶禮盒或公司訂購。請用 LINE 官方帳號或「與我聯繫」告訴我們數量和日期，我們會回覆報價。"
                ]
            ]
        },
        "returns": {
            "title": "退換貨說明",
            "en": "RETURNS",
            "items": [
                [
                    "不適用七天鑑賞期",
                    "我們的甜點容易腐敗、保存期限短，依「通訊交易解除權合理例外情事適用準則」，不適用七天無條件退貨；口味不合、買錯或改變心意，出貨後無法退換。商品有瑕疵、變質或寄錯，不受這條限制。"
                ],
                [
                    "收到有問題怎麼辦",
                    "取貨後請儘快檢查，建議開箱錄影。寄錯數量、包裝破損或變質，請保留商品和外盒，盡快拍照，用 LINE 官方帳號或「與我聯繫」通知我們。"
                ],
                [
                    "免費補寄或退款",
                    "確認是商品瑕疵或我們的疏失，會免費補寄新品、運費我們出；不能補寄時，會在確認後 5 個工作天內全額匯回你指定的帳戶。"
                ],
                [
                    "在其他平台買的",
                    "在蝦皮購物、7-ELEVEN 賣貨便或全家好賣+ 下單的，請在該平台規定的期限內聯繫我們，依平台流程辦理退換貨與退款。"
                ]
            ]
        },
        "terms": {
            "title": "服務條款與隱私權",
            "en": "TERMS",
            "tabs": [
                {
                    "label": "服務條款",
                    "items": [
                        [
                            "賣家資訊",
                            "Project.CD（一人在家手作甜點），地址：台北市內湖區。聯絡方式：LINE 官方帳號或官網「與我聯繫」。"
                        ],
                        [
                            "訂單成立與匯款期限",
                            "送出訂單後請在 48 小時內匯款並留帳號末五碼，逾時自動取消。我們核對款項、通知你之後，訂單才算成立並開始製作；雙方同意以電子文件往來。"
                        ],
                        [
                            "運費",
                            "每筆訂單 60 元，由買家負擔，和商品金額一起匯款；這是台灣本島 7-11、全家常溫取貨的運費。離島請先聯絡我們。在蝦皮、賣貨便、好賣+ 下單的，運費依該平台顯示的金額。"
                        ],
                        [
                            "取貨日與出貨通知",
                            "可指定 7-11 或全家取貨日，最早是下單 5 天後，週一不取貨；出貨前用 LINE 通知。超商物流偶爾會延誤，指定日是預計到店日。"
                        ],
                        [
                            "超商沒有去領",
                            "到店後請在 7 天內領取。逾期退回時，還在保存期限內可補付運費重寄一次；不能重寄或 3 天內沒回覆，會扣掉實際運費和製作成本、列明細給你，餘額退到你指定的帳戶。物流延誤、沒收到通知等不是你造成的，會補寄或全額退款。"
                        ],
                        [
                            "會員帳號安全",
                            "請保管好你的帳號密碼。發現被別人冒用，請馬上用 LINE 官方帳號或「與我聯繫」通知我們，我們會立刻暫停這個帳號的交易。"
                        ],
                        [
                            "系統異常與天災",
                            "訂單成立前如果因系統異常無法接單，會通知你並全額退款。遇到颱風、地震、停電或物流異常，可能延後出貨，或跟你改期、全額退款。"
                        ],
                        [
                            "條款修改與申訴",
                            "條款修改會公告在官網，公告前已成立的訂單照下單時的條款處理。有疑問或申訴，請用 LINE 官方帳號或「與我聯繫」找我們；談不攏可以撥 1950 消費者服務專線。"
                        ]
                    ]
                },
                {
                    "label": "隱私權",
                    "items": [
                        [
                            "為什麼要收資料",
                            "用來處理會員登入、訂單、匯款對帳、超商寄送、LINE 出貨通知和客服回覆。註冊時有勾「願意收到優惠」的人，才會另外收到優惠通知（含生日優惠），隨時可以免費取消。"
                        ],
                        [
                            "收哪些資料",
                            "姓名、手機、Email（帳號與訂單由 Google Firebase 加密保管），選填的生日月日和偏好超商；取貨門市、匯款帳號末五碼、訂單備註、購買紀錄與累積金額；你主動傳給我們的內容。"
                        ],
                        [
                            "會交給誰、怎麼用",
                            "只用電子系統和通訊方式，在必要範圍交給：7-11 或全家物流（寄送）、Google Firebase（存放會員與訂單）、LINE（通知與客服）。"
                        ],
                        [
                            "保存多久、存在哪",
                            "從你註冊或下單起，保存到你要求刪除，或法律規定的期限結束為止。資料存在上述服務的雲端主機，主機可能在台灣以外。萬一資料外洩，我們查明後會通知你。"
                        ],
                        [
                            "你的個資權利",
                            "你可以隨時用 LINE 官方帳號或「與我聯繫」，要求查詢、閱覽、製給複製本、補充或更正、停止蒐集處理利用，或刪除你的資料。"
                        ],
                        [
                            "不提供資料的影響",
                            "你可以選擇不提供；但少了姓名、手機、Email 或取貨門市這些必要資料，就沒辦法完成註冊、出貨或回覆你。"
                        ]
                    ]
                }
            ]
        }
    };
    helpData.privacy = helpData.terms;
    const hsEn = document.getElementById('hs-en');
    const hsCount = document.getElementById('hs-count');
    const hsSeg = document.getElementById('hs-seg');
    const hsNote = document.getElementById('hs-note');
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const drawHelp = (data, tab) => {
        const part = data.tabs ? data.tabs[tab] : data;
        policyTitle.textContent = data.title;
        hsEn.textContent = data.en;
        hsCount.textContent = part.items.length + ' 項';
        policyBody.innerHTML = part.items.map((it, i) =>
            '<li><span class="hs-num">' + String(i + 1).padStart(2, '0') + '</span><div class="hs-text"><b>' + esc(it[0]) + '</b><p>' + esc(it[1]) + '</p></div></li>').join('');
        hsNote.hidden = !part.note;
        hsNote.textContent = part.note || '';
        hsSeg.hidden = !data.tabs;
        if (data.tabs) {
            hsSeg.innerHTML = data.tabs.map((t, i) =>
                '<button type="button" role="tab" aria-selected="' + (i === tab) + '" data-tab="' + i + '">' + esc(t.label) + '</button>').join('');
            hsSeg.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => drawHelp(data, +btn.dataset.tab)));
        }
        paginateHelp();
    };

    // 一個畫面放不下就自動分頁（跟公告一樣，卡片裡不捲動）：依列表高度把項目分到幾頁
    const hsPager = document.getElementById('hs-pager');
    const [hsPrev, hsNext] = hsPager.querySelectorAll('.news-page-btn');
    const hsPageNo = hsPager.querySelector('.news-page-no');
    let hsPages = [], hsPage = 0;
    const showHelpPage = () => {
        const rows = [...policyBody.children];
        rows.forEach((li, i) => { li.hidden = !hsPages[hsPage].includes(i); });
        hsPageNo.textContent = (hsPage + 1) + ' / ' + hsPages.length;
        hsPrev.disabled = hsPage === 0;
        hsNext.disabled = hsPage >= hsPages.length - 1;
    };
    function paginateHelp() {
        hsPage = 0;
        const rows = [...policyBody.children];
        const measure = () => {
            rows.forEach(li => { li.hidden = false; li.style.flex = 'none'; });
            hsPager.hidden = false;
            const avail = policyBody.clientHeight - 2;
            hsPages = [[]];
            let used = 0;
            rows.forEach((li, i) => {
                const h = li.getBoundingClientRect().height;
                if (used + h > avail && hsPages[hsPages.length - 1].length) { hsPages.push([]); used = 0; }
                hsPages[hsPages.length - 1].push(i);
                used += h;
            });
            rows.forEach(li => { li.style.flex = ''; });
            if (hsPages.length === 1) {
                hsPager.hidden = true;
                hsPages = [rows.map((_, i) => i)];
            }
            showHelpPage();
        };
        if (policyModal.classList.contains('active')) measure();
        else requestAnimationFrame(() => requestAnimationFrame(measure));
    }
    hsPrev.addEventListener('click', () => { hsPage--; showHelpPage(); });
    hsNext.addEventListener('click', () => { hsPage++; showHelpPage(); });

    policyLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const type = link.getAttribute('data-policy');
            if (!helpData[type]) return;
            openModal(policyModal);
            drawHelp(helpData[type], type === 'privacy' ? 1 : 0);
        });
    });

    policyModalClose.addEventListener('click', () => closeModal(policyModal));
    document.getElementById('hs-x').addEventListener('click', () => closeModal(policyModal));

    /* =========================================
       16. 產品多圖彈窗 (Product Gallery Modal - 支持 6 張縮圖)
       ========================================= */
    const productModal = document.getElementById('product-modal');
    const productModalClose = document.getElementById('product-modal-close');
    const modalModelStage = productModal.querySelector('.pineapple-model-stage');
    let modalModelRequested = false;
    const modalTitle = document.getElementById('product-modal-title');
    const modalPrice = document.getElementById('product-modal-price');
    const modalQty = document.getElementById('product-modal-qty');
    const modalDesc = document.getElementById('product-modal-desc');
    const modalIngredients = document.getElementById('product-modal-ingredients');
    const modalAllergen = document.getElementById('product-modal-allergen-text');
    const modalNoticeList = document.getElementById('product-modal-notice-list');
    const modalCta = document.getElementById('product-modal-cta');

    // 成分改用 icon 徽章：每個成分各自一顆膠囊，跟 .product-modal-meta .qty
    // 那顆「10入/盒」份量徽章同一套視覺語言（淺灰底、20px 圓角），圖示依
    // ingredientIcons 對照表逐一挑對應的圖示，查不到的退回 defaultIngredientIcon
    function setProductModalIngredients(items) {
        modalIngredients.replaceChildren();
        items.forEach(text => {
            const badge = document.createElement('span');
            badge.className = 'ingredient-badge';
            const icon = document.createElement('i');
            icon.className = 'fa-solid ' + (ingredientIcons[text] || defaultIngredientIcon);
            icon.setAttribute('aria-hidden', 'true');
            badge.appendChild(icon);
            badge.appendChild(document.createTextNode(text));
            modalIngredients.appendChild(badge);
        });
    }

    // 注意事項改條列式：過敏原那條 <li> 固定寫在 HTML 裡不用重建，這裡只
    // 負責清掉舊商品留下的其餘列點、依新商品的 notices 陣列補上新的
    function setProductModalNotices(notices) {
        modalNoticeList.querySelectorAll('.product-modal-notice-item').forEach(li => li.remove());
        notices.forEach(text => {
            const li = document.createElement('li');
            li.className = 'product-modal-notice-item';
            li.textContent = text;
            modalNoticeList.appendChild(li);
        });
    }

    // 分段控制器：產品介紹／注意事項同時間只顯示一個面板，取代
    // 原本文字全部攤開的做法（見 CSS 的 .product-modal-tabs 說明）
    const productModalTabs = document.querySelectorAll('.product-modal-tab');
    const productModalPanels = document.querySelectorAll('.product-modal-tab-panel');

    function setProductModalTab(panelName) {
        productModalTabs.forEach(tab => {
            const isActive = tab.dataset.panel === panelName;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        productModalPanels.forEach(panel => {
            panel.hidden = panel.id !== `product-modal-panel-${panelName}`;
        });
    }

    productModalTabs.forEach(tab => {
        tab.addEventListener('click', () => setProductModalTab(tab.dataset.panel));
    });

    function openProductModal(productId) {
        const data = productsData[productId];
        if (!data) return;

        // 記錄目前開啟的商品 id，供 js/member.js 的「加入購物車」功能讀取
        productModal.dataset.productId = productId;
        // 單價存成純數字放進 dataset，供 js/member.js 的數量+/-即時換算小計、
        // 以及「進入匯款資訊」寫入購物車時讀取——不要反過來從畫面上已經格式化
        // 好的 modalPrice.textContent 去 parse，那個欄位之後會顯示「單價×數量」
        // 的小計，不再是單價本身
        productModal.dataset.unitPrice = parseInt(data.price.replace(/[^\d]/g, ''), 10) || 0;

        modalTitle.textContent = data.name;
        modalPrice.textContent = data.price;
        modalQty.textContent = data.qty;
        modalDesc.textContent = data.desc;
        setProductModalIngredients(data.ingredients);
        modalAllergen.textContent = `本產品含有${data.allergens}，不適合對其過敏體質者食用`;
        setProductModalNotices(data.notice);

        setProductModalTab('desc');
        openModal(productModal);
        if (!modalModelRequested) {
            modalModelRequested = true;
            showPineappleModel(modalModelStage);
        }
    }

    productModalClose.addEventListener('click', () => {
        closeModal(productModal);
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal);
            }
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay').forEach(modal => {
                if (modal.classList.contains('active')) closeModal(modal);
            });
        }
    });

    if (modalCta) {
        modalCta.addEventListener('click', () => {
            closeModal(productModal);
            openModal(document.getElementById('cart-modal'));
        });
    }

    /* =========================================
       17. 密碼欄「顯示/隱藏」切換（登入、註冊表單共用）
       ========================================= */
    document.querySelectorAll('.password-toggle-btn').forEach(btn => {
        const input = document.getElementById(btn.dataset.target);
        if (!input) return;

        btn.addEventListener('click', () => {
            const showing = input.type === 'text';
            input.type = showing ? 'password' : 'text';
            btn.setAttribute('aria-pressed', String(!showing));
            btn.setAttribute('aria-label', showing ? '顯示密碼' : '隱藏密碼');
            btn.querySelector('i').className = showing ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
        });
    });

    /* =========================================
       18. 自訂生日日期選擇器（取代原生 <input type="date">，
       原生彈出視窗是系統畫的，沒辦法套用網站自己的黑白風格，全部自己刻）
       只收「月/日」不收出生年——生日欄位這裡只拿來做生日當月/當天發優惠用，
       不需要完整出生年份，收越少個資越好。月曆版面計算固定套用 2024（閏年）
       當參照年份，這樣 2/29 才選得到，但完全不會存進資料或顯示出來 */
    /* 拆成可重用的 factory——原本只有註冊表單用，現在會員彈窗編輯生日也要用同一套月曆，
       不想複製貼上兩份幾乎一樣的邏輯。ids 指定這個實例要抓哪組 DOM 元素，
       onSelect 是選好日期（或按「清除」）後的回呼，拿到 'MM-DD' 或空字串 */
    function createBirthdayPicker(ids, onSelect) {
        const wrap = document.getElementById(ids.wrap);
        if (!wrap) return null;

        const trigger = document.getElementById(ids.trigger);
        const display = document.getElementById(ids.display);
        const hiddenInput = document.getElementById(ids.hidden);
        const panel = document.getElementById(ids.panel);
        const label = document.getElementById(ids.label);
        const grid = document.getElementById(ids.grid);
        const btnClear = document.getElementById(ids.clear);
        const btnToday = document.getElementById(ids.today);

        const LEAP_REF_YEAR = 2024; // 只用來算月曆格子，不會存進資料
        const today = new Date();
        let viewMonth = today.getMonth(); // 0-11
        let selected = null; // { month, day }

        function pad(n) { return String(n).padStart(2, '0'); }

        function updateTrigger(skipNotify) {
            if (selected) {
                display.textContent = `${pad(selected.month + 1)} / ${pad(selected.day)}`;
                trigger.classList.add('has-value');
                hiddenInput.value = `${pad(selected.month + 1)}-${pad(selected.day)}`;
            } else {
                display.textContent = '月 / 日';
                trigger.classList.remove('has-value');
                hiddenInput.value = '';
            }
            if (!skipNotify && onSelect) onSelect(hiddenInput.value);
        }

        function daysInMonth(month) {
            return new Date(LEAP_REF_YEAR, month + 1, 0).getDate();
        }

        function render() {
            label.textContent = `${pad(viewMonth + 1)} 月`;

            const firstWeekday = new Date(LEAP_REF_YEAR, viewMonth, 1).getDay();
            const total = daysInMonth(viewMonth);
            const prevTotal = daysInMonth(viewMonth - 1 < 0 ? 11 : viewMonth - 1);

            let html = '';
            for (let i = firstWeekday - 1; i >= 0; i--) {
                html += `<button type="button" class="date-picker-day outside" disabled>${prevTotal - i}</button>`;
            }
            for (let d = 1; d <= total; d++) {
                const isSelected = selected && selected.month === viewMonth && selected.day === d;
                const isToday = today.getMonth() === viewMonth && today.getDate() === d;
                html += `<button type="button" class="date-picker-day${isSelected ? ' selected' : ''}${isToday ? ' today' : ''}" data-day="${d}">${d}</button>`;
            }
            const remainder = (firstWeekday + total) % 7;
            const trailing = remainder === 0 ? 0 : 7 - remainder;
            for (let d = 1; d <= trailing; d++) {
                html += `<button type="button" class="date-picker-day outside" disabled>${d}</button>`;
            }
            grid.innerHTML = html;

            grid.querySelectorAll('.date-picker-day[data-day]').forEach(btn => {
                btn.addEventListener('click', () => {
                    selected = { month: viewMonth, day: parseInt(btn.dataset.day, 10) };
                    updateTrigger();
                    closePanel();
                });
            });
        }

        function openPanel() {
            panel.hidden = false;
            trigger.setAttribute('aria-expanded', 'true');
            if (selected) { viewMonth = selected.month; }
            render();
        }

        function closePanel() {
            panel.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        }

        trigger.addEventListener('click', () => {
            if (panel.hidden) openPanel();
            else closePanel();
        });

        wrap.querySelector('[data-nav="prev"]').addEventListener('click', () => {
            viewMonth--;
            if (viewMonth < 0) { viewMonth = 11; }
            render();
        });

        wrap.querySelector('[data-nav="next"]').addEventListener('click', () => {
            viewMonth++;
            if (viewMonth > 11) { viewMonth = 0; }
            render();
        });

        btnClear.addEventListener('click', () => {
            selected = null;
            updateTrigger();
            closePanel();
        });

        btnToday.addEventListener('click', () => {
            viewMonth = today.getMonth();
            render();
        });

        document.addEventListener('click', (e) => {
            if (!panel.hidden && !wrap.contains(e.target)) closePanel();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !panel.hidden) closePanel();
        });

        updateTrigger(true);

        return {
            // 從外部（例如 Firestore 讀回來的資料）設定目前選到的日期，不觸發 onSelect，
            // 不然一開啟會員彈窗、資料一填入，就會誤觸發一次「寫回資料庫」
            setValue(value) {
                if (value && typeof value === 'string') {
                    const parts = value.split('-');
                    const m = parseInt(parts.length === 3 ? parts[1] : parts[0], 10);
                    const d = parseInt(parts.length === 3 ? parts[2] : parts[1], 10);
                    selected = (m >= 1 && m <= 12 && d >= 1) ? { month: m - 1, day: d } : null;
                } else {
                    selected = null;
                }
                updateTrigger(true);
            }
        };
    }

    window.createBirthdayPicker = createBirthdayPicker;

    createBirthdayPicker({
        wrap: 'signup-birthday-wrap',
        trigger: 'signup-birthday-trigger',
        display: 'signup-birthday-display',
        hidden: 'signup-birthday',
        panel: 'signup-birthday-panel',
        label: 'signup-birthday-label',
        grid: 'signup-birthday-grid',
        clear: 'signup-birthday-clear',
        today: 'signup-birthday-today'
    });

    /* =========================================
       自訂下拉選單（取代 <select>，原生彈出視窗是系統畫的，
       跟生日日期選擇器同一個理由，CSS 改不了顏色/字型）
       ========================================= */
    function createCustomSelect(ids) {
        const wrap = document.getElementById(ids.wrap);
        if (!wrap) return null;

        const trigger = document.getElementById(ids.trigger);
        const display = document.getElementById(ids.display);
        const hiddenInput = document.getElementById(ids.hidden);
        const panel = document.getElementById(ids.panel);
        const options = Array.from(panel.querySelectorAll('.custom-select-option'));

        function openPanel() {
            panel.hidden = false;
            trigger.setAttribute('aria-expanded', 'true');
        }

        function closePanel() {
            panel.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        }

        function selectOption(opt, skipNotify) {
            options.forEach(o => {
                o.classList.remove('selected');
                o.setAttribute('aria-selected', 'false');
            });
            opt.classList.add('selected');
            opt.setAttribute('aria-selected', 'true');
            hiddenInput.value = opt.dataset.value;
            display.textContent = opt.textContent;
            trigger.classList.toggle('has-value', !!opt.dataset.value);
            closePanel();
            if (!skipNotify) hiddenInput.dispatchEvent(new Event('change'));
        }

        trigger.addEventListener('click', () => {
            if (panel.hidden) openPanel();
            else closePanel();
        });

        options.forEach(opt => {
            opt.addEventListener('click', () => selectOption(opt));
        });

        document.addEventListener('click', (e) => {
            if (!panel.hidden && !wrap.contains(e.target)) closePanel();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !panel.hidden) closePanel();
        });

        return {
            setValue(value) {
                const opt = options.find(o => o.dataset.value === (value || '')) || options[0];
                if (opt) selectOption(opt, true);
            }
        };
    }

    createCustomSelect({
        wrap: 'signup-store-wrap',
        trigger: 'signup-store-trigger',
        display: 'signup-store-display',
        hidden: 'signup-store',
        panel: 'signup-store-panel'
    });
});
// 使用既有 scrollspy 的 active 狀態同步浮鈕，彈窗關閉時回到目前章節。
document.addEventListener('DOMContentLoaded', () => {
    const bar = document.getElementById('nav-links');
    if (!bar) return;
    const tabs = [...bar.querySelectorAll('a, button')].filter(tab => !tab.closest('.nav-brand-tab'));
    // 同一套 24px 線條圖示，直接使用 SVG，避免字型未載入時顯示英文名稱。
    const mobileIcons = [
        "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",
        "<path d=\"M4 20V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13M3 20h18\"/><path d=\"M4 11c3-4 5 4 8 0s5 4 8 0\"/>",
        "<path d=\"M3 9h18l-3-6H6ZM5 9v12h14V9M10 21v-7h4v7\"/>",
        "<rect x=\"4\" y=\"7\" width=\"16\" height=\"14\" rx=\"2\"/><path d=\"M8 7V6a4 4 0 0 1 8 0v1\"/>",
        "<circle cx=\"12\" cy=\"8\" r=\"5\" />\n  <path d=\"M20 21a8 8 0 0 0-16 0\" />"
];
    let selected = null;
    let notchWidth = bar.getBoundingClientRect().width;
    let shapeWidth = 0;
    /* 2026-11-23 手機分頁列卡頓修正：
       以前凹槽動畫每一格都重畫一張 SVG 當遮罩，手機每格都要重新解碼圖片，
       會卡、還會閃一格空白底板。現在只在寬度改變時畫「一張兩倍寬、凹槽在正中間」的底板，
       切換時只改 --nav-notch-offset，讓 CSS 用 mask-position 滑過去。 */
    const buildShape = () => {
        const width = notchWidth;
        if (!width || width === shapeWidth) return;
        shapeWidth = width;
        const w2 = width * 2;
        const c = width;
        // 圓鈕半徑 26px，凹槽半徑 34px；同心圓弧維持 8px 間距。四角圓角交給 CSS border-radius。
        const path = `M0 0 H${c - 46} C${c - 38} 0 ${c - 33.41} 7.63 ${c - 31.95} 11.63 A34 34 0 0 0 ${c + 31.95} 11.63 C${c + 33.41} 7.63 ${c + 38} 0 ${c + 46} 0 H${w2} V76 H0 Z`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w2}" height="76" viewBox="0 0 ${w2} 76"><path d="${path}" fill="white"/></svg>`;
        bar.style.setProperty('--nav-shape', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
        bar.style.setProperty('--nav-shape-w', `${w2}px`);
    };
    const drawNotch = (percent, instant = false) => {
        if (window.innerWidth > 1024) return;
        bar.style.setProperty('--nav-notch-x', `${percent}%`);
        buildShape();
        if (!notchWidth) return;
        if (instant) bar.classList.add('notch-instant');
        bar.style.setProperty('--nav-notch-offset', `${notchWidth * percent / 100 - notchWidth}px`);
        if (instant) requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.remove('notch-instant')));
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    tabs.forEach((tab, index) => {
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.classList.add('mobile-tab-svg');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('fill', 'none');
        icon.setAttribute('stroke', 'currentColor');
        icon.setAttribute('stroke-width', '2.25');
        icon.setAttribute('stroke-linecap', 'round');
        icon.setAttribute('stroke-linejoin', 'round');
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = mobileIcons[index];
        tab.appendChild(icon);
    });
    const select = (tab, animate = true) => {
        if (!tab || tab === selected) return;
        selected = tab;
        tabs.forEach(item => item.classList.toggle('mobile-tab-selected', item === tab));
        const index = tabs.indexOf(tab);
        drawNotch((index + 0.5) * 20, !animate || reduced.matches);
    };
    const activeSection = () => tabs.find(tab => tab.matches('a.active')) || tabs[1];
    /* 點分頁後頁面會平滑捲過中間的章節，捲動途中不要讓圓鈕一站一站停（之前會跳 首頁→產品→商城），
       先鎖在點的那一格，捲動停下來後再對回實際所在章節。 */
    let travelLock = null;
    let travelTimer;
    let travelFailsafe;
    const releaseTravel = () => {
        if (!travelLock) return;
        travelLock = null;
        clearTimeout(travelTimer);
        clearTimeout(travelFailsafe);
        window.removeEventListener('scroll', onTravelScroll, true);
        if (!document.querySelector('#cart-modal.active, #account-modal.active, #auth-modal.active')) select(activeSection());
    };
    let travelTarget = null;
    const onTravelScroll = () => {
        clearTimeout(travelTimer);
        // 捲到目標那一頁（scroll-snap 會停在頂端）而且停下來，才解鎖
        travelTimer = setTimeout(() => {
            if (!travelTarget || Math.abs(travelTarget.getBoundingClientRect().top) < 4) releaseTravel();
        }, 160);
    };
    tabs.forEach(tab => tab.addEventListener('click', () => {
        select(tab);
        const target = tab.matches('a[href^="#"]') && document.querySelector(tab.getAttribute('href'));
        // 已經在那一頁就不用鎖
        if (!target || Math.abs(target.getBoundingClientRect().top) < 4) return;
        travelLock = tab;
        travelTarget = target;
        window.addEventListener('scroll', onTravelScroll, true);
        clearTimeout(travelTimer);
        clearTimeout(travelFailsafe);
        // 等捲動真的開始、停下來 160ms 後才解鎖；萬一完全沒捲動，2.5 秒後保底解鎖
        travelFailsafe = setTimeout(releaseTravel, 2500);
    }));
    new MutationObserver(records => {
        if (travelLock) return;
        if (document.querySelector('#cart-modal.active, #account-modal.active, #auth-modal.active')) return;
        if (records.some(record => record.oldValue?.split(' ').includes('active') !== record.target.classList.contains('active'))) {
            const tab = activeSection();
            if (tab !== selected) select(tab);
        }
    }).observe(bar, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    ['cart-modal', 'account-modal', 'auth-modal'].forEach(id => {
        const modal = document.getElementById(id);
        if (!modal) return;
        new MutationObserver(() => {
            if (modal.classList.contains('active')) select(id === 'cart-modal' ? tabs[3] : tabs[4]);
            else if (!document.querySelector('#cart-modal.active, #account-modal.active, #auth-modal.active')) select(activeSection());
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    });
    /* 2026-11-24 面板開著時導覽列仍露在上面、點得到：點任何一格先關掉目前的購物車／會員／登入面板，
       避免兩個面板疊在一起。2026-12-23 擁有者：再點同一格不關（會以為畫面不見了），要關按叉叉或點別頁。 */
    bar.addEventListener('click', event => {
        const tab = tabs.find(item => item.contains(event.target));
        if (!tab) return;
        const open = [...document.querySelectorAll('#cart-modal.active, #account-modal.active, #auth-modal.active')];
        if (!open.length) return;
        const sameTab = open.some(modal => (modal.id === 'cart-modal' ? tabs[3] : tabs[4]) === tab);
        if (sameTab) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        open.forEach(modal => window.closeModal(modal));
    }, true);
    select(activeSection(), false);
    new ResizeObserver(() => {
        notchWidth = bar.getBoundingClientRect().width;
        if (selected) drawNotch((tabs.indexOf(selected) + 0.5) * 20, true);
    }).observe(bar);
});

// 桌機導覽列選中滑塊：量目前 a.active 的位置寫進 CSS 變數，由 style.css 的
// .nav-links.has-slider::after 畫出並用彈簧曲線滑過去。選中狀態沿用 navObserver
// 切換的 .active（只觀察連結本身的 class），不另外監聽捲動事件。
document.addEventListener('DOMContentLoaded', () => {
    const bar = document.getElementById('nav-links');
    if (!bar) return;
    const desktop = window.matchMedia('(min-width: 1025px)');
    const links = [...bar.querySelectorAll('a[href^="#"]')];
    let placed = false;
    const place = (instant = false) => {
        if (!desktop.matches) return;
        // 只算看得見的文字連結（手機版專用分頁、隱藏項目的 offsetParent 是 null）
        const link = links.find(a => a.classList.contains('active') && a.offsetParent);
        if (!link) {
            bar.style.setProperty('--slider-o', '0');
            return;
        }
        const jump = instant || !placed;
        if (jump) bar.classList.add('slider-instant');
        bar.style.setProperty('--slider-x', `${link.offsetLeft}px`);
        bar.style.setProperty('--slider-w', `${link.offsetWidth}px`);
        bar.style.setProperty('--slider-o', '1');
        if (!placed) {
            bar.classList.add('has-slider');
            placed = true;
        }
        if (jump) {
            bar.getBoundingClientRect(); // 先套用位置，再恢復動畫
            bar.classList.remove('slider-instant');
        }
    };
    const watch = new MutationObserver(() => place());
    links.forEach(a => watch.observe(a, { attributes: true, attributeFilter: ['class'] }));
    new ResizeObserver(() => place(true)).observe(bar);
    desktop.addEventListener('change', () => place(true));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(true));
    place(true);
});

// 2026-11-23「加到主畫面」App：註冊離線小幫手（見 sw.js）
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
    });
}

/* 品牌重點固定由訪客操作，鍵盤左右鍵也可切換。 */
/* 卡片左右滑換下一張：品牌卡、產品卡共用。
   ignore：從這些元素開始的手勢不算換卡（例如產品卡背面的 3D 鳳梨酥要拿來轉）。
   loop：滑到最後一張要不要繞回第一張（產品卡只有兩張，不繞）。
   手指（2026-11-25 擁有者：大拇指很難滑到第二張）：用觸控事件判斷，手指一動先看方向，
   偏左右（容許大拇指的弧線）就鎖定成換卡、擋住頁面上下捲動，卡片跟著手指走，放開時滑超過 28px（或快速一撥）就換卡。
   滑鼠：拖曳超過 48px 換卡。產品卡不鎖定指標（會把「點卡片翻面」的點擊吃掉），改成滑過之後擋掉下一次點擊。 */
function initCardCarousel(carousel, { ignore = 'a, button', capture = true, loop = true } = {}) {
    const cards = [...carousel.querySelectorAll('.brand-carousel-card')];
    const arrows = carousel.querySelectorAll('.brand-carousel-arrow');
    const status = carousel.querySelector('[role="status"]');
    let current = 0;
    let drag;

    function canMove(step) {
        return loop || (current + step >= 0 && current + step < cards.length);
    }
    function show(step) {
        if (!canMove(step)) return;
        current = (current + step + cards.length) % cards.length;
        cards.forEach((card, index) => {
            let offset = index - current;
            if (loop) offset = (offset + cards.length) % cards.length === cards.length - 1 && cards.length > 2 ? -1 : (offset + cards.length) % cards.length;
            card.dataset.position = offset === 0 ? 'center' : offset < 0 ? 'left' : 'right';
            card.inert = index !== current;
            // 換走的卡如果翻在背面，先翻回正面（2026-11-30 擁有者：全部卡片都能翻面＋左右滑）
            if (index !== current && card.classList.contains('is-flipped')) card._setFlipped?.(false);
        });
        arrows.forEach(arrow => arrow.classList.toggle('is-end', !canMove(Number(arrow.dataset.step))));
        const label = (cards[current].querySelector('.bcard-member-name') || cards[current].querySelector('h2, h3') || cards[current]).innerText.trim().replace(/\s+/g, ' ');
        status.textContent = (current + 1) + ' / ' + cards.length + '，' + label;
    }

    // 箭頭點了就換卡（2026-11-25 擁有者：點左箭頭要換卡，不是翻面）；左右滑也能換。
    arrows.forEach(arrow => {
        arrow.hidden = cards.length < 2;   // 2026-12-08：只剩一張卡（例如人物先只放一位）就不顯示左右箭頭
        arrow.addEventListener('click', event => {
            event.stopPropagation();
            show(Number(arrow.dataset.step));
        });
    });

    let swallowClick = false;
    function swallowNextClick() {
        swallowClick = true;
        setTimeout(() => { swallowClick = false; }, 400);
    }
    carousel.addEventListener('click', event => {
        if (!swallowClick) return;
        swallowClick = false;
        event.stopPropagation();
        event.preventDefault();
    }, true);

    /* 手指 */
    let touch = null;
    function follow(dx) {
        const card = cards[current];
        const step = dx < 0 ? 1 : -1;
        // 到底了只給一點點回彈感
        card.style.translate = `${canMove(step) ? dx * 0.5 : dx * 0.12}px 0`;
    }
    function release() {
        const card = cards[current];
        card.style.transition = '';
        card.style.translate = '';
    }
    carousel.addEventListener('touchstart', event => {
        if (event.touches.length !== 1 || event.target.closest(ignore)) { touch = null; return; }
        const p = event.touches[0];
        touch = { x: p.clientX, y: p.clientY, lock: null, dx: 0, t: performance.now() };
    }, { passive: true });
    carousel.addEventListener('touchmove', event => {
        if (!touch) return;
        const p = event.touches[0];
        const dx = p.clientX - touch.x;
        const dy = p.clientY - touch.y;
        if (!touch.lock) {
            if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
            touch.lock = Math.abs(dx) > Math.abs(dy) * 0.5 ? 'x' : 'y';
            if (touch.lock === 'x') cards[current].style.transition = 'none';
        }
        if (touch.lock !== 'x') return;
        if (event.cancelable) event.preventDefault();
        touch.dx = dx;
        follow(dx);
    }, { passive: false });
    carousel.addEventListener('touchend', () => {
        if (!touch) return;
        const { lock, dx, t } = touch;
        const fast = Math.abs(dx) >= 16 && Math.abs(dx) / (performance.now() - t) > 0.3; // 快速一撥也算
        touch = null;
        if (lock !== 'x') return;
        release();
        swallowNextClick();
        if (Math.abs(dx) >= 28 || fast) show(dx < 0 ? 1 : -1);
    });
    carousel.addEventListener('touchcancel', () => {
        if (touch?.lock === 'x') release();
        touch = null;
    });

    /* 滑鼠（觸控交給上面） */
    carousel.addEventListener('pointerdown', event => {
        if (event.pointerType === 'touch') return;
        if (!event.isPrimary || event.button !== 0 || event.target.closest(ignore)) return;
        if (event.pointerType === 'mouse') event.preventDefault();
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
        if (capture) carousel.setPointerCapture(event.pointerId);
    });
    carousel.addEventListener('pointerup', event => {
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        drag = undefined;
        if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            swallowNextClick();
            show(dx < 0 ? 1 : -1);
        }
    });
    carousel.addEventListener('pointercancel', event => {
        if (drag?.id === event.pointerId) drag = undefined;
    });
    carousel.addEventListener('lostpointercapture', event => {
        if (drag?.id === event.pointerId) drag = undefined;
    });
    carousel.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        if (event.target.closest('canvas')) return; // 3D 鳳梨酥的方向鍵是拿來轉的
        event.preventDefault();
        show(event.key === 'ArrowLeft' ? -1 : 1);
    });
    show(0);
}
window.initCardCarousel = initCardCarousel;

/* 品牌區三張卡加翻面（2026-11-25 擁有者：跟產品卡一樣可以翻到背面）。
   正面寫在 index.html；這裡把每張正面包成 .pcard（跟產品卡同一套翻面樣式），再補上背面：
   上面一塊展示區、中間四列內容、下面三個膠囊切換，點背面任何地方翻回正面（膠囊除外）。 */
/* 品牌區正面的切換鈕（2026-11-25 擁有者：品牌卡兩個標誌可切換、人物卡切換三位角色） */
function initBcardSwitch(carousel) {
    carousel.querySelectorAll('.bcard-switch').forEach(card => {
        const btns = [...card.querySelectorAll('.bcard-seg button')];
        const panes = [...card.querySelectorAll('[data-pane]')];
        const img = card.querySelector('.bcard-person-img');
        const empty = card.querySelector('.bcard-person-empty');
        if (img) img.onerror = () => { img.hidden = true; if (empty) empty.hidden = false; };
        const select = (i, focus) => {
            btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
            panes.forEach(p => { p.hidden = Number(p.dataset.pane) !== i; });
            if (img && btns[i].dataset.img) {
                img.hidden = false;
                if (empty) empty.hidden = true;
                img.src = btns[i].dataset.img;
                img.classList.toggle('is-photo', i !== 0);
            }
            if (focus) btns[i].focus();
        };
        btns.forEach((b, i) => {
            b.addEventListener('click', () => select(i));
            b.addEventListener('keydown', e => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                e.preventDefault();
                e.stopPropagation();
                select((i + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length, true);
            });
        });
    });
}

// 品牌區的卡片都不翻面（2026-11-28 擁有者：品牌故事、人物、虛擬店都只留正面），原本的 initBrandFlipCards 已刪。

/* 品牌區（2026-11-28 擁有者：改成一頁往下排）：品牌故事 → 人物介紹 → 建築，
   人物兩張卡左右切換，其他兩段單張。 */
(function initBrandStack() {
    // 品牌區：品牌故事 → 人物介紹 → 建築往下排。上方的專屬導覽列 2026-11-28 擁有者要求拿掉
    //（手機自由捲動時它會浮在卡片上、蓋住卡片）。
    const brand = document.getElementById('brand');
    if (!brand) return;
    initBcardSwitch(brand);
    // 人物照片還沒有（team-2.jpg 等）就顯示「照片準備中」
    brand.querySelectorAll('.bcard-person .bcard-person-img').forEach(img => {
        const empty = img.parentElement.querySelector('.bcard-person-empty');
        const fail = () => { img.hidden = true; if (empty) empty.hidden = false; };
        img.addEventListener('error', fail);
        if (img.complete && !img.naturalWidth) fail();
    });
    // 人物兩張卡左右切換（跟產品卡同一套：手指左右滑或點金色三角，不繞回）
    const people = brand.querySelector('.person-carousel');
    if (people) initCardCarousel(people, { ignore: 'input', capture: false, loop: false });
})();

/* 通用翻面卡（2026-11-30 擁有者：首頁全部由卡片組成，每張都能點一下翻到背面）。
   HTML：.pcard[data-flip] > .pcard-inner > .pcard-front ＋ .pcard-back（背面先加 inert）。
   點正面（連結、按鈕以外）翻到背面；點背面（連結、按鈕、表單以外）翻回正面。
   「點卡片看背面」小按鈕是給鍵盤和讀屏用的，點了也會翻。產品卡有自己的版本（3D 模型），不在這裡。 */
function initFlipCard(card) {
    const front = card.querySelector(':scope > .pcard-inner > .pcard-front');
    const back = card.querySelector(':scope > .pcard-inner > .pcard-back');
    if (!front || !back) return;
    const skip = 'a, button:not(.pcard-flip-hint), input, select, textarea, label, canvas';
    function setFlipped(on, moveFocus) {
        card.classList.toggle('is-flipped', on);
        front.inert = on;
        back.inert = !on;
        if (moveFocus) (on ? back : front).querySelector('.pcard-flip-hint')?.focus({ preventScroll: true });
    }
    card._setFlipped = on => setFlipped(on, false);
    front.addEventListener('click', e => {
        if (e.target.closest(skip)) return;
        setFlipped(true, e.detail === 0);
    });
    back.addEventListener('click', e => {
        if (e.target.closest(skip)) return;
        setFlipped(false, e.detail === 0);
    });
}
(function initCardGroups() {
    document.querySelectorAll('.pcard[data-flip]').forEach(initFlipCard);
    // 品牌兩張（獨角獸／CD）：左右滑換卡（不繞回）
    document.querySelectorAll('.story-carousel').forEach(c =>
        initCardCarousel(c, { ignore: 'input', capture: false, loop: false }));
    // 封面卡背面的公告（擁有者 2026-11-30）：條列式、最新在上；一頁放幾條依卡片高度算（每條至少 72px），
    // 放不下的較舊公告排到下一頁。點一則看內容，「回到公告列表」回到原本那一頁。
    document.querySelectorAll('.hero-news').forEach(box => {
        const list = box.querySelector('.news-list');
        const head = box.querySelector('.news-head');
        const pager = box.querySelector('.news-pager');
        const pageNo = box.querySelector('.news-page-no');
        const [prevBtn, nextBtn] = box.querySelectorAll('.news-page-btn');
        const ROW_MIN = 72, GAP = 0;
        // 2026-12-23 擁有者：背面維持一條一條列出來，點一條看整張。寫著未來日期的先不列。
        const newsToday = new Date().toLocaleDateString('sv-SE');
        list.querySelectorAll('.news-item').forEach(b => {
            if (b.querySelector('time').getAttribute('datetime') > newsToday) b.closest('li').remove();
        });
        const rows = [...list.children].sort((x, y) =>
            (y.querySelector('time').getAttribute('datetime')).localeCompare(x.querySelector('time').getAttribute('datetime')));
        rows.forEach(li => list.appendChild(li));
        let perPage = rows.length, page = 0;
        const render = () => {
            const pages = Math.max(1, Math.ceil(rows.length / perPage));
            page = Math.min(page, pages - 1);
            rows.forEach((li, i) => { li.hidden = Math.floor(i / perPage) !== page; });
            pageNo.textContent = (page + 1) + ' / ' + pages;
            prevBtn.disabled = page === 0;
            nextBtn.disabled = page >= pages - 1;
        };
        const measure = () => {
            if (list.hidden) return;
            rows.forEach(li => { li.hidden = false; li.style.height = ''; });
            list.style.flex = '1 1 auto';
            const avail = list.clientHeight;
            perPage = Math.max(1, Math.floor((avail + GAP) / (ROW_MIN + GAP)));
            const h = Math.floor((avail - GAP * (perPage - 1)) / perPage);
            rows.forEach(li => { li.style.height = h + 'px'; });
            box.dataset.perPage = perPage;
            box.dataset.rowHeight = h;
            render();
        };
        prevBtn.addEventListener('click', () => { page--; render(); });
        nextBtn.addEventListener('click', () => { page++; render(); });
        const showList = () => {
            box.querySelectorAll('.news-detail').forEach(d => { d.hidden = true; });
            list.hidden = false; head.hidden = false; pager.hidden = false;
        };
        box.querySelectorAll('.news-item').forEach(btn => btn.addEventListener('click', () => {
            const detail = box.querySelector('.news-detail[data-news="' + btn.dataset.news + '"]');
            list.hidden = true; head.hidden = true; pager.hidden = true; detail.hidden = false;
            detail.querySelector('.news-back').focus({ preventScroll: true });
        }));
        box.querySelectorAll('.news-back').forEach(btn => btn.addEventListener('click', () => {
            const n = btn.closest('.news-detail').dataset.news;
            showList();
            box.querySelector('.news-item[data-news="' + n + '"]').focus({ preventScroll: true });
        }));
        box.closest('.pcard').addEventListener('transitionend', e => {
            if (e.target.classList.contains('pcard-inner') && !box.closest('.pcard').classList.contains('is-flipped')) showList();
        });
        new ResizeObserver(measure).observe(box);
        measure();
    });
    // 封面正面「最新公告」一行：抓日期最新的那則，點了翻到背面直接打開
    document.querySelectorAll('.hero-flip').forEach(card => {
        const line = card.querySelector('.hero-latest');
        // 封面只放真的公告，範例（有 .news-sample）只留在背面清單
        const items = [...card.querySelectorAll('.hero-news .news-item')].filter(b => !card.querySelector(`.news-detail[data-news="${b.dataset.news}"] .news-sample`));
        if (!line || !items.length) return;
        /* 2026-12-08 擁有者同意：只挑「今天以前」的公告（日期寫在未來的還沒發布）；
           最新那則超過 30 天，正面這一條自動藏起來，免得讓人覺得很久沒更新（背面清單照常） */
        const pad = n => String(n).padStart(2, '0');
        const now = new Date();
        const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const ago = new Date(now.getTime() - 30 * 864e5);
        const cutoff = `${ago.getFullYear()}-${pad(ago.getMonth() + 1)}-${pad(ago.getDate())}`;
        const dateOf = el => el.querySelector('time').getAttribute('datetime');
        const newest = items.filter(el => dateOf(el) <= today).sort((x, y) => dateOf(y).localeCompare(dateOf(x)))[0];
        if (!newest || dateOf(newest) < cutoff) return;
        line.querySelector('time').textContent = newest.querySelector('time').textContent;
        line.querySelector('time').setAttribute('datetime', newest.querySelector('time').getAttribute('datetime'));
        line.querySelector('.hero-latest-title').textContent = newest.querySelector('.news-title').textContent;
        // 2026-12-08 健檢：不另設 aria-label，讓讀屏軟體直接念畫面上的字（最新公告＋日期＋標題）
        line.hidden = false;
        line.addEventListener('click', e => {
            e.stopPropagation();
            card._setFlipped?.(true);
            newest.click();
        });
    });
    document.querySelectorAll('.hero-explore, .news-product-link').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            document.getElementById('products')?.scrollIntoView({ block: 'start' });
        });
    });
    // 商城卡「開放前・官網直接訂」：捲到產品卡（2026-12-07）
    document.querySelectorAll('.shop-direct').forEach(btn => btn.addEventListener('click', e => {
        e.stopPropagation();
        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    // 公告右上角的則數跟著列表數量走
    document.querySelectorAll('.hero-news').forEach(box => {
        const n = box.querySelector('.news-count');
        if (n) n.textContent = box.querySelectorAll('.news-item').length;
    });
    // 頁尾卡背面「與我聯繫」：打開原本的聯絡表單彈窗
    document.querySelectorAll('.js-open-contact').forEach(btn => btn.addEventListener('click', e => {
        e.preventDefault();
        document.getElementById('nav-btn-contact')?.click();
    }));
})();

/* 手機鍵盤打開時（擁有者 2026-11-30）：iPhone 鍵盤是半透明的，後面的金色按鈕會透上來。
   用 visualViewport 量出鍵盤高度，全滿彈窗縮到鍵盤上方，鍵盤後面只剩純色底。 */
(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    const sync = () => {
        const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        root.style.setProperty('--kb', kb + 'px');
        root.style.setProperty('--vv-top', Math.round(vv.offsetTop) + 'px');
        root.classList.toggle('kb-open', kb > 120);
    };
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    sync();
})();

// 2026-12-01 擁有者：按鈕按下去要有凹陷感。iPhone Safari 預設不觸發 :active，掛一個空的 touchstart 才會。
document.addEventListener('touchstart', () => {}, { passive: true });

/* 虛擬店卡（擁有者 2026-12-03）：點進全螢幕立體店 shop/ 之前先記一下，
   從立體店按返回、瀏覽器又沒有保留原本位置時，回到首頁就直接捲回虛擬店這張卡。 */
(function initVshopReturn() {
    const card = document.querySelector('.vshop-card');
    if (!card) return;
    card.querySelector('.vshop-enter')?.addEventListener('click', () => {
        try { sessionStorage.setItem('cd-return', 'vshop'); } catch (e) { /* 無痕模式存不了就算了 */ }
    });
    let back = null;
    try { back = sessionStorage.getItem('cd-return'); sessionStorage.removeItem('cd-return'); } catch (e) { /* 同上 */ }
    // iPhone 按上一頁時整頁從快取還原、這段不會重跑，要另外把記號清掉，免得之後重新整理被拉回這張卡
    addEventListener('pageshow', ev => { if (ev.persisted) { try { sessionStorage.removeItem('cd-return'); } catch (e) { /* 同上 */ } } });
    if (back !== 'vshop') return;
    const target = card.closest('.brand-part') || card;   // 捲到整個虛擬店區塊（跟上下滑換區對齊的那一層）
    const go = () => target.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (document.readyState === 'complete') setTimeout(go, 300);
    else addEventListener('load', () => setTimeout(go, 300), { once: true });
})();

/* 本機預覽人物照片用（2026-12-07 擁有者：先看比例，之後會換掉）。
   只在自己電腦（localhost）加 ?personpreview=1 才會出現；照片放在 scratch/person-preview.jpg，不會上傳到網站。 */
(function personPhotoPreview() {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    if (!local || !new URLSearchParams(location.search).has('personpreview')) return;
    document.querySelectorAll('.bcard-person .bcard-person-empty[data-pane="0"]:not(:has(.bcard-person-photo))').forEach(box => {
        const img = document.createElement('img');
        img.className = 'bcard-person-photo';
        img.src = 'scratch/person-preview.jpg';
        img.alt = '';
        img.onerror = () => img.remove();
        box.appendChild(img);
    });
})();


/* 2026-12-08 擁有者：品牌卡「算出來」的效果 —— 卡片第一次出現在畫面上時，口號從亂碼一個字一個字算成文字、
   1／4／10 從 0 跳到定位、青色細線畫出來。只播一次；系統開了「減少動態效果」就直接顯示結果。
   背面「任務進度」：點一步展開那一步的說明（一次只開一步）。 */
(function initBrandCalc() {
    const card = document.querySelector('.bcard-brand-apple'); // 2026-12-09 品牌卡改蘋果式：文字逐行模糊淡入
    if (!card) return;
    const spans = [...card.querySelectorAll('.bv2-slogan span')];
    const finals = spans.map(s => s.textContent);
    const nums = [...card.querySelectorAll('.bv2-num')];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && 'IntersectionObserver' in window) {
        card.classList.add('calc-pending');
        const io = new IntersectionObserver(entries => {
            if (!entries.some(e => e.isIntersecting)) return;
            io.disconnect();
            run();
        }, { threshold: 0.5 });
        io.observe(card);
    }
    function run() {
        // 2026-12-08 擁有者：拿掉遊戲感的亂碼，改成蘋果式：口號由模糊淡入（CSS），數字從 0 跳到定位
        const DUR = 1100, t0 = performance.now();
        card.classList.add('is-calc');
        const ease = p => 1 - Math.pow(1 - p, 3);
        function frame(t) {
            const p = Math.min(1, (t - t0) / DUR);
            nums.forEach(n => { n.textContent = Math.round(Number(n.dataset.to) * ease(p)); });
            if (p < 1) requestAnimationFrame(frame);
            else card.classList.remove('calc-pending');
        }
        requestAnimationFrame(frame);
    }

    const quest = document.querySelectorAll('.bv2-quest li');
    quest.forEach(li => li.querySelector('button').addEventListener('click', () => {
        quest.forEach(o => {
            const on = o === li;
            o.classList.toggle('is-open', on);
            o.querySelector('button').setAttribute('aria-expanded', String(on));
        });
    }));
})();

/* 會員卡（2026-12-23）：手指按著會跟著轉，放開彈回來；打開會員畫面時輕輕晃一下。系統設定「減少動態」時不動。 */
(function () {
    const card = document.getElementById('member-card'), modal = document.getElementById('account-modal');
    if (!card || !modal || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const axis = () => ({ x: 0, v: 0, t: 0 }), rx = axis(), ry = axis();
    let held = false, raf = 0, last = 0;
    const step = (s, dt) => {
        const w = 2 * Math.PI / (held ? 0.22 : 0.7), d = held ? 0.9 : 0.45;
        for (let i = 0; i < 4; i++) { s.v += (-w * w * (s.x - s.t) - 2 * d * w * s.v) * dt / 4; s.x += s.v * dt / 4; }
        return Math.abs(s.x - s.t) > 0.02 || Math.abs(s.v) > 0.3;
    };
    const frame = now => {
        const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
        const a = step(rx, dt), b = step(ry, dt), moving = a || b;
        if (!moving) { rx.x = rx.t; ry.x = ry.t; rx.v = ry.v = 0; }
        card.style.transform = rx.x || ry.x ? `rotateX(${rx.x.toFixed(2)}deg) rotateY(${ry.x.toFixed(2)}deg)` : '';
        raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const follow = e => {
        const r = card.parentNode.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        held = true; ry.t = (px - 0.5) * 34; rx.t = -(py - 0.5) * 26; run();
    };
    const release = () => { held = false; rx.t = ry.t = 0; run(); };
    card.addEventListener('mousedown', e => e.preventDefault()); // 拖出卡片外不要反白選到字
    card.addEventListener('pointerdown', e => { card.setPointerCapture(e.pointerId); follow(e); });
    card.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || held) follow(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => card.addEventListener(n, release));
    let open = false;
    new MutationObserver(() => {
        const now = modal.classList.contains('active');
        if (now && !open) { held = false; rx.t = ry.t = 0; rx.v = -90; ry.v = 160; run(); }
        open = now;
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
})();

/* 深色／淺色切換（2026-12-23）：預設白色，按了記在這台手機 */
(function () {
    const btn = document.getElementById('theme-toggle'), root = document.documentElement;
    if (!btn) return;
    const paint = () => {
        const dark = root.dataset.theme === 'dark', next = dark ? '淺色' : '深色';
        btn.classList.toggle('to-light', dark);
        btn.classList.toggle('to-dark', !dark);
        btn.querySelector('.theme-toggle-label').textContent = next;
        btn.setAttribute('aria-label', '換成' + next);
    };
    btn.addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = root.style.colorScheme = next;
        document.querySelector('meta[name="theme-color"]').content = next === 'dark' ? '#000000' : '#FFFFFF';
        try { localStorage.setItem('cd-theme2', next); } catch (e) {}
        paint();
    });
    paint();
})();
