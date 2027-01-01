/* 電腦版首頁：咖啡廳（擁有者 2026-12-25 同意換上正式官網）。index.html 在載入樣式之前先跑這支：
   - 電腦（滑鼠、寬 1024 以上）：寫出咖啡廳的畫面，後面原本的官網內容用 <plaintext> 整段略過，不顯示也不執行。
   - 手機、平板、小視窗、內嵌頁（?inner=1）、網址加 ?m=1：什麼都不做，照原本的官網顯示。手機要看立體店：網址加 ?cafe=1（首頁有連結）。
   購物車、會員、條款用內嵌頁（site.js）開原本的官網，所以那些功能只要改官網一份。
   改了 cafe/ 裡的檔案，這裡的 ?v= 要一起加（只能用數字，用英文字的話客人的畫面不會自動換新版）；改了這支，index.html 裡的 ?v= 也要加。
   「沒有實體門市」一定要一直看得到；不寫店址、營業時間、歡迎來店（公平交易法 21、消保法 22）。 */
(function () {
  var q = new URLSearchParams(location.search);
  var preview = true, ask = q.has('new') || q.has('cafe');   // 手機、平板從官網首頁的「看店面」進來（擁有者 2026-12-25：手機也要看得到）；沒加的話照原本的官網
  if (self !== top || q.has('inner') || q.has('m')) return;
  if (!ask && !matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches) return;
  if (!ask && (/iPad|Android|iPhone/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1))) return;   // 平板接滑鼠也照舊
  if (location.hash === '#virtual-building') return;   // 3D 大樓只有原本的官網有
  // 咖啡廳的程式沒載到：退回原本的官網，客人一定買得到
  setTimeout(function () { if (!window.cafeStarted) location.replace('./?m=1'); }, 15000);
  /* 天色照台北現在的時間：算太陽在哪裡（alt 高度、az 方位，單位是度）。客人在哪裡看都一樣，不用問位置。
     按月亮可以暫時換成白天或晚上（只記到關掉分頁）。測試：?at=18.2 指定台北幾點、?day=1 指定星期幾（0 是星期日） */
  window.cafeMonth = /^([1-9]|1[0-2])$/.test(q.get('month')) ? +q.get('month') : 0;   // 0＝照真的日期；1～12＝模擬那個月
  window.cafeSky = function () {
    var pick = null, at = parseFloat(q.get('at')), now = Date.now(), R = Math.PI / 180; try { pick = sessionStorage.getItem('cafe-sky'); } catch (e) {}
    if (at >= 0 && at < 24) now = Math.floor((now + 288e5) / 864e5) * 864e5 - 288e5 + at * 36e5;
    if (/^[0-6]$/.test(q.get('day'))) now += ((+q.get('day') - new Date(now + 288e5).getUTCDay() + 7) % 7) * 864e5;
    if (window.cafeMonth) { var y = new Date(now + 288e5); y.setUTCMonth(window.cafeMonth - 1, Math.min(28, y.getUTCDate())); now = +y - 288e5; }   // 模擬別的月份：同一個時間，太陽高低和天黑時間照那個月算
    var d = (now - 946728e6) / 864e5, g = (357.529 + 0.98560028 * d) * R, L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.439 * R;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L)), H = ((18.697374558 + 24.06570982441908 * d) * 15 + 121.56) * R - ra, lat = 25.04 * R;
    var alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)) / R, az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(H)) / R, real = alt < -1;
    if (pick && (pick === 'night') === real) { pick = null; try { sessionStorage.removeItem('cafe-sky'); } catch (e) {} }   // 真的天色追上了就回到自動
    if (pick === 'day' && real) { alt = 42; az = 150; } if (pick === 'night' && !real) { alt = -30; az = 300; }
    return { alt: alt, az: az, real: real, dark: alt < -1, now: now, picked: (pick === 'day' && real) || (pick === 'night' && !real) };
  };
  /* 店的營業時間（擁有者 2026-12-25：店要跟著現實的營業時間開關）。照台北時間；off＝公休的星期幾（0 是星期日）。
     早上 9 點到晚上 10 點，先不管公休（擁有者 2026-12-26）。網站任何時候都能下單，畫面不寫時段。測試：?open=1 開店、?open=0 休息、?leave=1 看關店後兩個人開車回家、?come=1 看兩個人開車來上班 */
  window.cafeHours = { off: [], from: 9, to: 22 };
  window.cafeOpen = function () { if (q.has('leave')) return false; if (q.has('come')) return true; var o = q.get('open'), t = new Date(window.cafeSky().now + 288e5), h = t.getUTCHours() + t.getUTCMinutes() / 60, c = window.cafeHours; return o ? o !== '0' : c.off.indexOf(t.getUTCDay()) < 0 && h >= c.from && h < c.to; };
  window.cafeFresh = function () { var t = new Date(window.cafeSky().now + 288e5), m = (t.getUTCHours() - window.cafeHours.from) * 60 + t.getUTCMinutes(); return m >= 0 && m < 10; };   // 剛開門十分鐘內：先看到店員開車來
  // 瀏覽器會留舊畫面十分鐘：背景問一次有沒有新版，有就馬上換（一個分頁只換一次，已經開始點就不換）
  var mine = +((document.currentScript && document.currentScript.src.match(/v=(\d+)/)) || [])[1], touched = false; ['pointerdown', 'keydown', 'wheel'].forEach(function (k) { addEventListener(k, function () { touched = true; }, { once: true, passive: true }); });
  if (mine && location.protocol === 'https:') fetch('./', { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (t) { var n = +(t.match(/boot\.js\?v=(\d+)/) || [])[1]; if (n > mine && !touched && sessionStorage.getItem('cafe-new') !== String(n)) { sessionStorage.setItem('cafe-new', n); location.reload(); } }).catch(function () {});
  var r = document.documentElement; r.dataset.theme = r.style.colorScheme = window.cafeSky().dark ? 'dark' : 'light';
  // 四個主選單各一組卡片（擁有者 2026-12-26）：上面一條標題，下面幾張卡，點卡片才打開內容；全部在畫面正中間
  var icon = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }, back = function (k, t) { return '<button type="button" class="back" data-open="' + k + '">' + icon('<path d="M15 6l-6 6 6 6"/>') + t + '</button>'; };
  var tile = function (k, d, t, s) { return '<li><button type="button" class="tile" data-open="' + k + '">' + icon(d) + '<b>' + t + '</b><span>' + s + '</span></button></li>'; };
  var tree = '<svg viewBox="0 0 80 88" aria-hidden="true"><path d="M40 18 24 39h8L18 56h9L12 74h56L53 56h9L48 39h8Z" fill="#25624d" stroke="none"/><path d="M40 74v9" stroke="currentColor" stroke-width="4"/><path d="M40 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#d6a349" stroke="none"/><path d="M29 44q13 4 22-7M25 59q14 5 30-8" stroke="#f4d18c" stroke-width="2"/><g fill="#fff" stroke="none"><circle cx="38" cy="33" r="2.5"/><circle cx="45" cy="50" r="2.5"/><circle cx="31" cy="66" r="2.5"/><circle cx="53" cy="65" r="2.5"/></g></svg>';
  var deck = function (k, t, s, list) { return '<section class="panel deck" id="p-' + k + '" aria-labelledby="h-' + k + '" hidden><header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-' + k + '" tabindex="-1">' + t + '</h2><p>' + s + '</p></header><ul class="cards" id="cards-' + k + '">' + list + '</ul></section>'; };
  document.write(`
<link rel="preload" href="fonts/league-spartan.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="cafe/fonts-cafe.css?v=160">
<link rel="stylesheet" href="cafe/style.css?v=160">
<script src="cafe/site.js?v=160" defer><\/script>
<script src="cafe/app.js?v=160" defer><\/script>
<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js" integrity="sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O" crossorigin="anonymous" defer><\/script>
<script src="cafe/mountain.js?v=160" defer><\/script>
${preview ? ['build105/kit','build105/sign','build105/shell','build105/canopy','build105/facade','build105/front','build105/menu','build105/cakes','build105/inside','build105/fountain','build105/ground-data','build105/ground','build105/trees','build105/lamp-spots','build105/lamps','build105/park','build105/world','build105/kitchen','build105/crew','build105/cars','build105/life'].concat((q.get('f1') || (matchMedia('(pointer:coarse)').matches ? 'old' : 'new')) === 'new' ? ['build105/real'] : [], /[?&]f(2|3|23)=new/.test(location.search) || !matchMedia('(pointer:coarse)').matches ? ['build105/real23'] : [], (q.get('look') || (matchMedia('(pointer:coarse)').matches ? 'old' : 'new')) === 'new' ? ['build105/surface','build105/studio','build105/light3d'] : [], 'cafe/scene105').map(function (src) { return '<script defer src="' + src + '.js?v=160"><\/script>'; }).join('') : `<script src="cafe/street.js?v=160" defer><\/script>
<script src="cafe/basement.js?v=160" defer><\/script>
<script src="cafe/scene.js?v=160" defer><\/script>`}
</head><body data-floor="0"${preview ? ' class="v105"' : ''}>
<div id="stage" class="stage" aria-hidden="true"></div>
<p class="loading" role="status">正在準備線上咖啡廳</p>

<header class="top">
  <a class="brand" href="./" id="home" aria-label="Project.CD，回到線上咖啡廳"><img src="images/cd-logo-white.png" alt="" width="40" height="40"><span>Project.CD</span></a><div class="sky" id="sky" hidden><span id="day" class="${window.cafeMonth ? 'season' : 'date'}"></span><span id="air"></span></div>
  <a class="to-phone" href="./">手機網站</a>
  <nav class="menu" aria-label="主選單"><button type="button" data-open="brand">品牌</button><button type="button" data-open="news">公告</button><button type="button" data-open="goods">產品</button><button type="button" data-open="help">須知</button></nav>
  <div class="tools">
    <button type="button" class="tool" data-open="contact" id="open-contact" aria-label="與我聯絡" title="與我聯絡"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6h17v12.500h-17zM4 7l8 6 8-6"/></svg></button>
    <button type="button" class="tool" data-open="cart" id="open-cart" aria-label="購物車，0 條" title="購物車"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4z"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3"/></svg><b id="badge" hidden>0</b></button>
    <button type="button" class="tool" data-open="account" id="open-account" aria-label="會員" title="會員"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg></button>
  </div>
</header>
<p class="demo" id="demo" hidden>示範模式，會員和訂單都是假的</p>
<div id="pins" class="pins" aria-label="線上咖啡廳裡可以點的地方" role="group"></div>

<p class="online"><img src="images/cd-logo-white.png" alt="" width="44" height="44"><span><b>線上虛擬咖啡甜點店</b>沒有實體門市</span><a class="to-phone" href="./">手機網站</a></p>
<div class="corner"><div class="floors" id="floors" role="group" aria-label="看哪裡"><button type="button" data-floor-to="0" aria-pressed="true">建築</button><button type="button" data-floor-to="4" aria-pressed="false" aria-label="地下一樓停車場">B1</button><button type="button" data-floor-to="1" aria-pressed="false">1樓</button><button type="button" data-floor-to="2" aria-pressed="false">2樓</button><button type="button" data-floor-to="5" aria-pressed="false">3樓</button><button type="button" data-floor-to="3" aria-pressed="false" class="pano">全景</button><p id="climb" role="status"></p><p class="hint"><span class="on-touch">單指轉，兩指拉近和移動，空白處點兩下回正中</span></p></div>
<button type="button" class="tool" id="theme" aria-label="切換晚上"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg></button>
<button type="button" class="ask" id="tips-open" aria-controls="tips" aria-expanded="false">操作</button>
<section class="tips" id="tips" aria-label="操作說明" hidden>
  <p class="touch-tips">單指旋轉，兩指縮放或移動，點兩下空白處回正。</p>
  <ul><li><b>旋轉</b>按住滑鼠右鍵拖曳</li><li><b>移動</b>按住滾輪拖曳</li><li><b>縮放</b>上下滾動滾輪</li><li><b>回正</b>連按兩下滑鼠滾輪</li></ul><button type="button" id="tips-close" aria-label="收起操作小技巧"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></section></div>
<div class="desks" role="group" aria-label="${preview ? '三樓製作與休息區' : '辦公室的位子'}"><button type="button" data-open="office">店裡的兩個角色</button><button type="button" data-open="recipe">配方</button><button type="button" data-open="roast">烘豆</button><button type="button" data-open="blind">盲測</button><button type="button" data-open="ship">出貨</button><button type="button" data-open="service">客服</button></div>

<main>
<div id="veil" hidden></div>
<section class="panel" id="desktop" tabindex="-1" role="dialog" hidden></section>
${deck('brand', '品牌', '極致是算出來的。', tile('about', '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>', '關於我們', '一個人在家手作') + tile('make', '<path d="M5 20V10M12 20V4M19 20v-7"/>', '製作方式', '配方、溫度、盲測') + tile('store', '<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5"/>', '線上店', '店和人物都是畫的') + tile('follow', '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/>', '追蹤我們', 'LINE、臉書、IG'))}
${deck('news', '公告', '最新消息都在這裡', '<li><button type="button" class="tile first" data-open="christmas"><span class="trio">' + tree + '</span><time datetime="2026-12-25">2026.12.25</time><b>祝大家聖誕節快樂</b><span>來自 Project.CD 的冬日祝福</span></button></li><li><button type="button" class="tile first" data-open="flavors"><span class="trio" id="trio"></span><time datetime="2026-12-23">2026.12.23</time><b>磅蛋糕三種口味</b><span>原味、巧克力、檸檬，一整條不切片</span></button></li>')}
${deck('goods', '產品', '選一個口味', '')}
${deck('help', '須知', '買之前先看看', tile('pickup', '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>', '超商取貨', '7-11、全家，運費 60 元'))}
<section class="panel" id="p-product" aria-labelledby="h-product" hidden>
  <div class="side"><div class="who"><img src="images/cd-logo-white.png" alt="" width="64" height="64"><p><b>Project.CD</b><span>一個人在家手作的甜點</span></p>${back('goods', '產品')}</div>
  <h2 class="wide-only" id="cake-title"></h2><div class="shot"><img id="shot" alt=""><small>示意圖<span class="wide-only">。一整條，不切片</span></small></div></div>
  <div class="info">
  <header><h1 id="h-product" tabindex="-1">磅蛋糕</h1><p class="price"><span id="price"></span><small>／條</small></p></header>
  <p id="wait" role="status">正在讀取商品</p>
  <div id="shop" hidden>
  <div class="tabs" role="tablist" aria-label="磅蛋糕"><button type="button" role="tab" id="t-buy" aria-controls="b-buy" aria-selected="true">購買</button><button type="button" role="tab" id="t-ing" aria-controls="b-ing" aria-selected="false" tabindex="-1">成分</button><button type="button" role="tab" id="t-nut" aria-controls="b-nut" aria-selected="false" tabindex="-1">營養標示</button></div>
  <div class="body" id="b-buy" role="tabpanel" aria-labelledby="t-buy">
  <p id="taste" class="wide-only"></p><dl class="wide-only" id="facts"></dl><dl class="tiles points"><div><dt>材料</dt><dd>發酵奶油、杏仁粉</dd></div><div><dt>份量</dt><dd>一整條，不切片</dd></div><div><dt>取貨</dt><dd>7-11 或全家</dd></div><div><dt>最快</dt><dd>下單 5 天後</dd></div></dl>
  <fieldset class="flavors"><legend class="sr">口味</legend></fieldset>
  <div class="order">
    <div class="qty" role="group" aria-label="購買數量"><button type="button" data-step="-1" aria-label="少一條" disabled>&minus;</button><output id="qty" aria-live="polite">1</output><button type="button" data-step="1" aria-label="多一條">+</button></div>
    <button type="button" class="add" id="add"><span>加入購物車・NT$<span id="total"></span></span><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 24.5l6.5 6.5L33.5 18"/></svg></button><span class="sr" role="status" id="say"></span>
  </div>
  <p class="note" id="oops" hidden>沒有加進去，請再試一次</p>
  </div>
  <div class="body" id="b-ing" role="tabpanel" aria-labelledby="t-ing" hidden><dl class="tiles" id="ing"></dl><p class="note" id="ing-note"></p></div>
  <div class="body" id="b-nut" role="tabpanel" aria-labelledby="t-nut" hidden><p class="serve" id="serve"></p><table aria-label="營養標示"><thead><tr><td></td><th scope="col">每份</th><th scope="col">每 100 公克</th></tr></thead><tbody id="nut"></tbody></table><p class="note" id="nut-note"></p></div>
  </div>
  </div>
</section>

<section class="panel sheet" id="p-christmas" aria-labelledby="h-christmas" hidden>
  <header>${back('news', '公告')}<h2 id="h-christmas" tabindex="-1">祝大家聖誕節快樂</h2></header>
  <div class="letter">${tree}<div><p>今天，想把第一片蛋糕留給你。</p><p>謝謝你來線上小店逛逛。願這個冬天，你有一杯暖手的咖啡，也有個能一起分蛋糕的人。</p><p>Project.CD 敬上</p></div></div>
</section>
<section class="panel sheet" id="p-flavors" aria-labelledby="h-flavors" hidden>
  <header>${back('news', '公告')}<h2 id="h-flavors" tabindex="-1">磅蛋糕三種口味</h2></header>
  <p>這次的主角是發酵奶油和杏仁粉。我們想讓第一口聞得到奶油香，嚥下後還留一點蜂蜜的甜。</p>
  <ul class="cards" id="cards-flavors"></ul>
</section>

<section class="panel sheet" id="p-about" aria-labelledby="h-about" hidden>
  <header>${back('brand', '品牌')}<h2 id="h-about" tabindex="-1">極致是算出來的。</h2></header>
  <p>我們是一人在家手作，沒有實體門市。每一款甜點，都以十輪盲測為目標。</p>
  <dl class="tiles big"><div><dt>C</dt><dd>咖啡</dd></div><div><dt>D</dt><dd>甜點</dd></div></dl>
  <div class="foot"><button type="button" class="main-btn" data-open="make">看做法</button></div>
</section>

<section class="panel sheet" id="p-make" aria-labelledby="h-make" hidden>
  <header>${back('brand', '品牌')}<h2 id="h-make" tabindex="-1">做法</h2></header>
  <dl class="tiles"><div class="wide"><dt>配方</dt><dd>不寫「適量」，只寫數字。</dd></div><div class="wide"><dt>溫度</dt><dd>每一爐，都記下來。</dd></div><div class="wide"><dt>盲測</dt><dd>十輪。沒過，就不賣。</dd></div></dl>
</section>

<section class="panel sheet" id="p-store" aria-labelledby="h-store" hidden>
  <header>${back('brand', '品牌')}<h2 id="h-store" tabindex="-1">線上店</h2></header>
  <p>人物和店都是畫出來的。甜點實際由一個人在家裡製作，目前只賣磅蛋糕。</p>
  <div class="seats two"><button type="button" data-open="goods"><b>去一樓</b><span>看甜點櫃</span></button><button type="button" data-open="office"><b>去三樓</b><span>${preview ? '看製作與休息區' : '看辦公室'}</span></button></div>
  <div class="foot small"><p class="note" id="source" hidden>天色照台北時間，天氣是<span id="from-cwa"><a href="https://data.gov.tw/license" target="_blank" rel="noopener noreferrer">中央氣象署開放資料</a></span><span id="from-both" hidden>，加上</span><span id="from-met" hidden><a href="https://api.met.no/doc/License" target="_blank" rel="noopener noreferrer">挪威氣象局預報（CC BY 4.0，經整理）</a></span></p>
  <a class="plain" href="./?m=1">看簡單版官網（沒有立體畫面）</a></div>
</section>

<section class="panel sheet" id="p-follow" aria-labelledby="h-follow" hidden>
  <header>${back('brand', '品牌')}<h2 id="h-follow" tabindex="-1">追蹤我們</h2></header>
  <p>LINE 可以直接問問題。</p>
  <ul id="social"></ul>
</section>

<section class="panel sheet" id="p-pickup" aria-labelledby="h-pickup" hidden>
  <header>${back('help', '須知')}<h2 id="h-pickup" tabindex="-1">超商取貨</h2></header>
  <dl class="tiles"><div><dt>在哪裡拿</dt><dd>7-11 或全家</dd></div><div><dt>運費</dt><dd>每筆 60 元</dd></div><div><dt>最快</dt><dd>下單 5 天後</dd></div><div><dt>不能選</dt><dd>星期一</dd></div><div class="wide"><dt>出貨通知</dt><dd>出貨前用 LINE 通知你</dd></div><div class="wide"><dt>離島</dt><dd>請先聯絡我們，運費另外算</dd></div></dl>
</section>

<section class="panel sheet" id="p-office" aria-labelledby="h-office" hidden>
  <header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-office" tabindex="-1">店裡的兩個角色</h2></header>
  <p>人物和店都是畫出來的。甜點實際由一個人在家裡製作，目前只賣磅蛋糕。</p>
  <div class="seats"><button type="button" data-open="product"><b>女生</b><span>一樓櫃台，賣甜點、煮咖啡</span></button><button type="button" data-open="recipe"><b>男生</b><span>${preview ? '三' : '二'}樓做甜點、烘咖啡豆</span></button></div>
</section>

<section class="panel sheet" id="p-recipe" aria-labelledby="h-recipe" hidden>
  <header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-recipe" tabindex="-1">配方</h2></header>
  <dl class="tiles"><div><dt>份量</dt><dd>不寫「適量」，只寫數字</dd></div><div><dt>溫度</dt><dd>每一爐，都記下來</dd></div></dl>
  <div class="foot"><button type="button" class="main-btn" data-open="product">看甜點</button></div>
</section>

<section class="panel sheet" id="p-roast" aria-labelledby="h-roast" hidden>
  <header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-roast" tabindex="-1">烘豆</h2></header>
  <p>畫出來的烘豆區。咖啡豆目前沒有販售，現在只賣磅蛋糕。</p>
  <div class="foot"><button type="button" class="main-btn" data-open="product">看甜點</button></div>
</section>

${[['sweets', '櫃子裡的甜點'], ['bread', '麵包'], ['gifts', '蛋糕、餅乾、伴手禮'], ['beans', '咖啡']].map(([k, t]) => `<section class="panel sheet" id="p-${k}" aria-labelledby="h-${k}" hidden>
  <header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-${k}" tabindex="-1">${t}</h2></header>
  <p>場景展示，目前沒有販售。現在只賣磅蛋糕。</p>
  <div class="foot"><button type="button" class="main-btn" data-open="product">看甜點</button></div>
</section>`).join('\n\n')}

<section class="panel sheet" id="p-blind" aria-labelledby="h-blind" hidden>
  <header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-blind" tabindex="-1">盲測</h2></header>
  <p>每一款甜點，都以十輪盲測為目標。</p>
  <dl class="tiles"><div><dt>目標</dt><dd>十輪</dd></div><div><dt>沒過</dt><dd>就不賣</dd></div></dl>
  <div class="foot"><button type="button" class="main-btn" data-open="product">看甜點</button></div>
</section>

<section class="panel sheet" id="p-ship" aria-labelledby="h-ship" hidden>
  <header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-ship" tabindex="-1">出貨</h2></header>
  <ol class="steps"><li><b>下單</b><span>選口味、數量和取貨日</span></li><li><b>匯款</b><span>48 小時內，留帳號末五碼</span></li><li><b>製作</b><span>對完帳才開始做</span></li><li><b>寄出</b><span>用 LINE 通知，到超商拿</span></li></ol>
  <div class="foot"><button type="button" class="main-btn" data-open="pickup">看超商取貨</button></div>
</section>

<section class="panel sheet" id="p-service" aria-labelledby="h-service" hidden>
  <header><img src="images/cd-logo-white.png" alt="" width="48" height="48"><h2 id="h-service" tabindex="-1">客服</h2></header>
  <p>訂購、出貨、禮盒或公司訂購，都可以用 LINE 問。</p>
  <div class="foot"><a class="main-btn" id="line" target="_blank" rel="noopener noreferrer" hidden>用 LINE 問問題</a><button type="button" class="soft-btn" data-open="help">看須知</button></div>
</section>

<section class="panel site off" id="p-site" aria-label="購物車、會員與說明"><div id="site-wait" tabindex="-1" role="status"><p id="site-text">正在讀取</p><a class="main-btn" id="site-link" href="./?m=1" hidden>打開簡單版官網</a></div><iframe id="site" title="購物車、會員與說明"></iframe></section>
</main>
<button type="button" class="tool close" id="close" aria-label="關閉小卡" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
<plaintext hidden>`);
})();
