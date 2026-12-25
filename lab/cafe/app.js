(() => {
  const PRICE = 500, SHIP = 60, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const flavors = [
    { name: '原味', img: 'pound.svg', contents: '全蛋、發酵奶油、細砂糖、低筋麵粉、杏仁粉、蜂蜜、水、鹽', nut: [468, 6.8, 29.0, 15.7, 0, 44.9, 27.3, 173] },
    { name: '巧克力', img: 'pound-choco.svg', contents: '全蛋、發酵奶油、細砂糖、低筋麵粉、杏仁粉、蜂蜜、水、可可粉、鹽＊', nut: [471, 7.2, 29.4, 16.0, 0, 44.2, 27.3, 174] },
    { name: '檸檬', img: 'pound-lemon.svg', contents: '全蛋、發酵奶油、細砂糖、低筋麵粉、杏仁粉、蜂蜜、水、檸檬汁、檸檬皮、鹽＊', nut: [469, 6.8, 29.0, 15.7, 0, 45.1, 27.3, 173] }
  ];
  const src = f => '../../images/products/' + f.img, money = n => 'NT$' + n.toLocaleString(), keep = t => t.replace(/[^、，；]+[、，；]?/g, '<span>$&</span>');
  let now = 0, qty = 1, timer, opened = null, opener = null; const cart = [0, 0, 0], wide = matchMedia('(min-width:2200px)');

  /* 小卡：一次開一張；超寬螢幕左邊固定放公告和取貨 */
  const docked = k => wide.matches && (k === 'news' || k === 'pickup');
  function paint() {
    ['product', 'news', 'brand', 'pickup', 'cart'].forEach(k => { const p = $('#p-' + k); p.classList.toggle('dock', docked(k)); p.hidden = !(docked(k) || k === opened); });
    $$('[data-open]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.open === opened)));
    $('#close').hidden = !opened || docked(opened); document.body.classList.toggle('has-panel', !!opened && !docked(opened));
  }
  window.openPanel = (k, from) => {
    if (!k && !opened) return;
    const back = opener; opened = k || null; opener = k ? (from && !from.closest('.panel') ? from : opener) : null; paint();
    if (window.CafeScene) window.CafeScene.focus(opened, opened && innerWidth > 959 && !docked(opened) && !wide.matches ? ($('#p-' + k).offsetWidth + 20) / 2 : 0);
    if (k) $('#h-' + k).focus({ preventScroll: true }); else if (back && from !== false) back.focus({ preventScroll: true });
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openPanel(b.dataset.open === opened ? null : b.dataset.open, b); });
  $('#close').addEventListener('click', () => openPanel(null));
  addEventListener('keydown', e => { if (e.key === 'Escape') openPanel(null); });
  wide.addEventListener('change', paint);

  function show(i) {
    now = i; const f = flavors[i]; $('#shot').src = src(f); $('#shot').alt = f.name + '磅蛋糕示意圖';
    $('#ing').innerHTML = [['成分', f.contents, 'wide'], ['添加物', '膨脹劑（焦磷酸二氫二鈉、碳酸氫鈉、玉米澱粉）＊', 'wide'], ['淨重', '500 公克＊'], ['原產地', '台灣'], ['製造者', 'Project.CD，台北市內湖區＊'], ['保存', '放室溫陰涼處，收到至少剩 7 天＊'],
      ['過敏原', '本產品含有蛋、牛奶、含麩質之穀物（小麥）、堅果類（杏仁），不適合對其過敏體質者食用；含蜂蜜，未滿一歲嬰兒請勿食用', 'wide warn']].map(([t, d, c]) => `<div class="${c || ''}"><dt>${t}</dt><dd>${keep(d)}</dd></div>`).join('');
    const cell = (k, v) => k === 0 ? Math.round(v) + ' 大卡' : k === 7 ? Math.round(v) + ' 毫克' : v.toFixed(1) + ' 公克';
    $('#nut').innerHTML = ['熱量', '蛋白質', '脂肪', '飽和脂肪', '反式脂肪', '碳水化合物', '糖', '鈉'].map((n, k) => `<tr><th scope="row"${[3, 4, 6].includes(k) ? ' class="in"' : ''}>${n}</th><td>${cell(k, f.nut[k] / 2)}</td><td>${cell(k, f.nut[k])}</td></tr>`).join('');
  }
  function setQty(n) { qty = Math.max(1, Math.min(99, n)); $('#qty').textContent = qty; $('#total').textContent = (PRICE * qty).toLocaleString(); $('.order [data-step="-1"]').disabled = qty === 1; $('.order [data-step="1"]').disabled = qty === 99; }
  function drawCart() {
    const n = cart.reduce((a, b) => a + b); $('#badge').textContent = n; $('#badge').hidden = !n; $('#open-cart').setAttribute('aria-label', `購物車，${n} 條`);
    $('#p-cart').classList.toggle('none', !n); $('#all').textContent = money(n * PRICE + SHIP); $('#pay-note').textContent = '';
    $('#lines').innerHTML = flavors.map((f, i) => cart[i] ? `<li><img src="${src(f)}" alt=""><div><b>${f.name}磅蛋糕</b>${money(PRICE * cart[i])}</div><div class="qty" role="group" aria-label="${f.name}數量"><button type="button" data-i="${i}" data-d="-1" aria-label="少一條">&minus;</button><output>${cart[i]}</output><button type="button" data-i="${i}" data-d="1" aria-label="多一條"${cart[i] > 98 ? ' disabled' : ''}>+</button></div></li>` : '').join('');
  }
  $('.flavors').insertAdjacentHTML('beforeend', flavors.map((f, i) => `<label><input type="radio" name="flavor" value="${i}"${i ? '' : ' checked'}>${f.name}</label>`).join(''));
  $('.flavors').addEventListener('change', e => show(+e.target.value));
  $('.order .qty').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setQty(qty + +b.dataset.step); });
  $('#add').addEventListener('click', () => {
    cart[now] = Math.min(99, cart[now] + qty); drawCart(); $('#say').textContent = `已加入購物車：${flavors[now].name}磅蛋糕 ${qty} 條`; setQty(1);
    $('#add').classList.add('done'); clearTimeout(timer); timer = setTimeout(() => { $('#add').classList.remove('done'); $('#say').textContent = ''; }, 1500);
  });
  $('#lines').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { i, d } = b.dataset; cart[i] = Math.max(0, cart[i] + +d); drawCart(); ($(`#lines [data-i="${i}"][data-d="${d}"]`) || $('#h-cart')).focus(); });
  $('#pay').addEventListener('click', () => { $('#pay-note').textContent = '試做頁先到這裡，正式版會接原本的取貨資料'; });
  const tabs = $$('[role=tab]'), pick = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
  tabs.forEach((t, i) => { t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; pick(n); n.focus(); } }); });
  const themeLabel = () => $('#theme').setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? '切換白天' : '切換晚上');
  $('#theme').addEventListener('click', () => { const r = document.documentElement, d = r.dataset.theme === 'dark' ? 'light' : 'dark'; r.dataset.theme = d; themeLabel(); if (window.CafeScene) window.CafeScene.dark(d === 'dark'); try { localStorage.setItem('cd-lab-desktop-theme', d); } catch (e) {} });
  show(0); drawCart(); themeLabel(); if (wide.matches) opened = 'product'; paint();
})();
