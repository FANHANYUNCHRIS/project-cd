/* 把正式官網（手機版）放進右邊小卡：購物車、會員、登入、商品資料都用同一份，不另外抄。
   官網的程式不用為這頁改：商品資料從官網產品卡讀，加入購物車也是按官網那顆按鈕。
   官網改版時要留意這裡用到的名字：.flavor-select、.pshot img、#pcard-sheet-ing、.pcard-nutrition、.nut-head、
   .pcard-total、.pcard-qty-btn、.xcard-buy、.xcard-buy-text、.nav-cart-btn、.nav-account-btn、.site-footer-links a、.fsocial-list a、#cart-badge、showBuyDone、closeModal。
   對外：window.CafeSite = { onData, onState, onBadge, onAdded, onEnd, onFail, open(k), close(), focus(), add(i, 數量), theme() } */
window.CafeSite = (() => {
  const api = {}, frame = document.getElementById('site'); let w, d;
  const active = () => d ? [...d.querySelectorAll('.modal-overlay.active')] : [];
  const theme = api.theme = () => { if (!d) return; const t = document.documentElement.dataset.theme, r = d.documentElement; r.dataset.theme = t; r.style.colorScheme = t; };
  api.close = () => active().reverse().forEach(m => w.closeModal(m));
  api.idle = () => !active().length;
  api.member = () => !!(w && w.addItemToCart);   // 會員服務沒載到時，商品和條款照看，只有購物車和會員不能用
  api.open = k => { if (!d || !api.member()) return false; api.close(); d.querySelector(k === 'cart' ? '.nav-cart-btn' : '.nav-account-btn').click(); return true; };

  api.help = i => { api.close(); d.querySelectorAll('.site-footer-links a')[i].click(); };
  api.focus = () => { const m = active().pop(); if (!m) return; frame.focus(); if (!m.contains(d.activeElement)) (m.querySelector('.modal-close') || m).focus(); };

  function read() {
    const $ = s => d.querySelector(s), sel = $('.flavor-select'), go = i => { sel.value = i; sel.dispatchEvent(new w.Event('change')); };
    const flavors = [...sel.options].map((o, i) => {
      go(i);
      return { name: o.textContent, img: $('.pshot img').src, nut: $('.pcard-nutrition tbody').innerHTML,
        rows: [...d.querySelectorAll('#pcard-sheet-ing .pcard-rows li')].map(li => [li.querySelector('b').textContent, li.querySelector(':scope > span').innerHTML, (li.matches('.is-wide') ? 'wide ' : '') + (li.matches('.is-warn') ? 'warn' : '')]) };
    });
    go(0);
    const note = s => { const n = $(s + ' .pcard-nutrition-note'); return n ? n.textContent : ''; };
    return { title: $('#products-title').textContent, price: +$('.pcard-total').textContent.replace(/\D/g, ''), flavors, serve: $('.nut-head').innerHTML, help: [...d.querySelectorAll('.site-footer-links a')].map(a => [a.querySelector('.flink-title').textContent, a.querySelector('.flink-desc').textContent]),
      social: [...d.querySelectorAll('.fsocial-list a[href]')].map(a => [a.querySelector('.fsocial-name').textContent, a.href]),
      ingNote: note('#pcard-sheet-ing'), nutNote: note('#pcard-sheet-nut') };
  }
  api.add = (i, n) => {
    const sel = d.querySelector('.flavor-select'), [minus, plus] = d.querySelectorAll('.pcard-qty-btn');
    if (d.querySelector('.xcard-buy').disabled) return;   // 上一次還沒加完
    sel.value = i; sel.dispatchEvent(new w.Event('change'));
    while (!minus.disabled) minus.click();
    for (let k = 1; k < n; k++) plus.click();
    d.querySelector('.xcard-buy').click();
  };

  function connect() {
    // 小卡裡只留彈出來的畫面：官網的頁面本身和下面那條導覽列收起來
    const css = d.createElement('style');
    // 矮螢幕（筆電）的購物車：每列矮一點、姓名和電話放同一排，不用捲就看得到全部
    const cart = ':is(#x#x#x#x,html) body #cart-modal ';
    css.textContent = '@media(max-height:640px){' + cart + '.cart-line-item{min-height:0!important;height:46px!important;padding-block:0!important}' + cart + '.cart-checkout-fields{display:grid!important;grid-template-columns:1fr 1fr!important;gap:0 20px!important}' + cart + '.cart-checkout-fields>*{grid-column:1/-1}' + cart + '.cf-row{min-height:34px!important;height:auto!important;padding-block:0!important}' + cart + '.checkout-chain{min-height:0!important;height:34px!important}' + cart + '.checkout-chain button{min-height:0!important;height:100%!important}' + cart + '.cf-row>input,' + cart + '#pickup-trigger{height:34px!important;min-height:34px!important}' + cart + '.cf-row:has(#checkout-name),' + cart + '.cf-row:has(#checkout-phone){grid-column:auto!important;display:grid!important;grid-template-columns:auto minmax(0,1fr)!important;column-gap:8px!important}}main,footer,body .navbar.navbar,.skip-link,.demo-badge{display:none!important}html,body{background:transparent!important}@media(max-height:600px){#auth-modal .hsheet:has(#signup-form:not([hidden])) #auth-cart-intent{display:none!important}}';
    // 會員資料：一列一項、細線分開，跟其他頁同一種整張介面（擁有者 2026-12-26）
    const info = ':is(#x#x#x#x,html) body #account-modal .mv2-info';
    css.textContent += info + '{display:grid!important;grid-template-columns:1fr!important;grid-auto-rows:minmax(0,1fr)!important;gap:0!important}' + info + '>div{grid-column:1/-1!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:space-between!important;padding:0 4px!important;border-radius:0!important;background:none!important;border-bottom:1px solid var(--cafe-line)!important}html{--cafe-line:#D2D2D7}html[data-theme=dark]{--cafe-line:#38383A}' + info + ' :is(dt,dd){margin:0!important;font-size:16px!important}';
    // 外面的小卡已經有框，裡面就不要再一圈
    d.querySelectorAll('.hsheet-overlay').forEach(e => e.style.setProperty('padding', '0', 'important'));
    d.querySelectorAll('.modal-container.hsheet').forEach(e => [['inset', '0'], ['width', '100%'], ['height', '100%'], ['border', '0'], ['border-radius', '0'], ['box-shadow', 'none']].forEach(([k, v]) => e.style.setProperty(k, v, 'important')));
    d.querySelectorAll('.modal-container.hsheet').forEach(e => e.style.setProperty('padding-bottom', innerHeight < 800 ? '10px' : '24px', 'important'));   // 原本是讓給導覽列的空間
    d.head.append(css); theme();
    // 以外層判斷手機直向，再依內嵌視窗實際可用高度排版。
    const portrait = matchMedia('(max-width:767px) and (orientation:portrait)');
    const compact = d.createElement('style');
    compact.textContent = `
      @media (max-height:600px) {
        :is(#x#x#x#x#x,html) body .hsheet {
          padding:6px 14px 10px!important; gap:4px!important;
          .modal-close { top:6px!important; right:10px!important; }
          .hs-eyebrow { margin:0!important; }
          .contact-glass-card,.contact-form,.form-grid,.auth-form { gap:4px!important; }
          .contact-visual-sub { font-size:14px!important; line-height:20px!important; }
          .form-group { gap:2px!important; min-height:0!important; margin:0!important; }
          .form-group label { margin:0!important; line-height:17px!important; }
          .form-group :is(input,textarea,.password-input-wrap) { height:44px!important; min-height:44px!important; padding-block:4px!important; }
          .contact-privacy-note { font-size:13px!important; line-height:18px!important; margin:0!important; }
          .form-group .password-input-wrap { padding:0!important; }
          .btn-submit { height:44px!important; min-height:44px!important; }
          .auth-remember-row { height:32px!important; min-height:32px!important; }
          .auth-tabs { padding-block:0!important; min-height:44px!important; height:44px!important; }
          .game-card,#game-face-0 { gap:4px!important; }
          .mv2-info { min-height:0!important; height:auto!important; grid-template-rows:repeat(4,1fr)!important; }
          .mv2-info > div { min-height:0!important; padding:0!important; }
          .mv2-info :is(dt,dd) { font-size:14px!important; }
          .mv2-actions { margin:0!important; }
          .mcard-wrap,.mcard,.mv2-hero { min-height:0!important; height:104px!important; }
          .mcard { padding:4px 12px!important; gap:2px 8px!important; }
          .mcard svg { width:32px!important; }
          .mcard-stats { padding-top:2px!important; }
          .account-history-empty { padding-block:0!important; }
          #cart-body,#checkout-form,.cart-checkout-foot { gap:2px!important; }
          .cart-summary { padding-block:0!important; min-height:0!important; }
          #cart-subtotal { font-size:20px!important; }
          .cart-ship { display:inline!important; margin-left:4px!important; }
          .cart-checkout-foot { margin-inline:0!important; padding:2px 0 0!important; }
          .cart-checkout-fields { grid-template-columns:repeat(2,minmax(0,1fr))!important; gap:0 8px!important; }
          .cf-row,.cf-row>input,.checkout-chain,#pickup-trigger { min-height:30px!important; height:30px!important; }
        }
      }`;
    const syncPortrait = () => { compact.media = portrait.matches ? 'all' : 'not all'; };
    syncPortrait(); portrait.addEventListener('change', syncPortrait); d.head.append(compact);
    let wait; const state = new w.MutationObserver(() => { clearTimeout(wait); wait = setTimeout(() => { const ids = active().map(m => m.id); api.onState(!ids.length ? null : ids.includes('cart-modal') ? 'cart' : ids.some(i => i === 'auth-modal' || i === 'account-modal') ? 'account' : 'policy'); }, 30); });
    d.querySelectorAll('.modal-overlay').forEach(m => state.observe(m, { attributes: true, attributeFilter: ['class'] }));
    const badge = d.getElementById('cart-badge'), who = d.querySelector('.nav-account-btn');
    const tell = () => api.onBadge(badge.hidden ? 0 : +badge.textContent || 0, who.getAttribute('aria-label') || '會員');
    const o = new w.MutationObserver(tell); o.observe(badge, { attributes: true, childList: true, characterData: true, subtree: true }); o.observe(who, { attributes: true, attributeFilter: ['aria-label'] });
    const done = w.showBuyDone; w.showBuyDone = (name, n) => { done(name, n); api.onAdded(name, n); };
    const text = d.querySelector('.xcard-buy-text'); new w.MutationObserver(() => { if (text.textContent.includes('重試')) api.onFail('沒有加進去，請再試一次'); }).observe(text, { childList: true, characterData: true, subtree: true });
    // 官網的按鈕恢復可以按＝這次有結果了（成功、失敗、要登入、中途登出都算），外面的按鈕才解鎖
    const buy = d.querySelector('.xcard-buy'); new w.MutationObserver(() => { if (!buy.disabled) api.onEnd(); }).observe(buy, { attributes: true, attributeFilter: ['disabled'] });
    const late = d.getElementById('cart-resume-error'); new w.MutationObserver(() => { if (!late.hidden) api.onFail('已經登入，但剛選的還沒加進去，請再按一次'); }).observe(late, { attributes: true, attributeFilter: ['hidden'] });
    api.onData(read()); tell();
  }
  api.start = () => {
    frame.src = './?inner=1' + (new URLSearchParams(location.search).get('demo') === '1' ? '&demo=1' : '');
    const t0 = Date.now(), poll = setInterval(() => {
      try { w = frame.contentWindow; const ok = w.showBuyDone && w.document.querySelector('.flavor-select');
        if (ok && (w.addItemToCart || w.document.readyState === 'complete' || Date.now() - t0 > 12000)) { clearInterval(poll); d = w.document; connect(); return; } } catch (e) { clearInterval(poll); console.error(e); api.onData(null); return; }
      if (Date.now() - t0 > 15000) { clearInterval(poll); api.onData(null); }
    }, 80);
  };
  return api;
})();
