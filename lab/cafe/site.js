/* 把正式官網（手機版）放進右邊小卡：購物車、會員、登入、商品資料都用同一份，不另外抄。
   官網的程式不用為這頁改：商品資料從官網產品卡讀，加入購物車也是按官網那顆按鈕。
   官網改版時要留意這裡用到的名字：.flavor-select、.pshot img、#pcard-sheet-ing、.pcard-nutrition、.nut-head、
   .pcard-total、.pcard-qty-btn、.xcard-buy、.xcard-buy-text、.nav-cart-btn、.nav-account-btn、#cart-badge、showBuyDone、closeModal。
   對外：window.CafeSite = { onData, onState, onBadge, onAdded, onEnd, onFail, open(k), close(), focus(), add(i, 數量), theme() } */
window.CafeSite = (() => {
  const api = {}, frame = document.getElementById('site'); let w, d;
  const active = () => d ? [...d.querySelectorAll('.modal-overlay.active')] : [];
  const theme = api.theme = () => { if (!d) return; const t = document.documentElement.dataset.theme, r = d.documentElement; if (t === 'dark') r.dataset.theme = t; else delete r.dataset.theme; r.style.colorScheme = t; };
  api.close = () => active().reverse().forEach(m => w.closeModal(m));
  api.open = k => { if (!d) return false; api.close(); d.querySelector(k === 'cart' ? '.nav-cart-btn' : '.nav-account-btn').click(); return true; };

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
    return { title: $('#products-title').textContent, price: +$('.pcard-total').textContent.replace(/\D/g, ''), flavors, serve: $('.nut-head').innerHTML, ingNote: note('#pcard-sheet-ing'), nutNote: note('#pcard-sheet-nut') };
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
    css.textContent = 'main,footer,body .navbar.navbar,.skip-link,.demo-badge{display:none!important}html,body{background:transparent!important}@media(max-height:600px){#auth-modal .hsheet:has(#signup-form:not([hidden])) #auth-cart-intent{display:none!important}}';
    d.querySelectorAll('.modal-container.hsheet').forEach(e => e.style.setProperty('padding-bottom', innerHeight < 800 ? '12px' : '24px', 'important'));   // 原本是讓給導覽列的空間
    d.head.append(css); theme();
    let wait; const state = new w.MutationObserver(() => { clearTimeout(wait); wait = setTimeout(() => { const ids = active().map(m => m.id); api.onState(!ids.length ? null : ids.includes('cart-modal') ? 'cart' : 'account'); }, 30); });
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
    const demo = new URLSearchParams(location.search).get('demo') === '1';
    frame.src = '../../' + (demo ? '?demo=1' : '');
    const t0 = Date.now(), poll = setInterval(() => {
      try { w = frame.contentWindow; if (w.addItemToCart && w.showBuyDone && w.document.querySelector('.flavor-select')) { clearInterval(poll); d = w.document; connect(); return; } } catch (e) { clearInterval(poll); console.error(e); api.onData(null); return; }
      if (Date.now() - t0 > 20000) { clearInterval(poll); api.onData(null); }
    }, 80);
  };
  return api;
})();
