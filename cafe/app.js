(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], Site = window.CafeSite;
  const money = n => 'NT$' + n.toLocaleString(), SITE = ['cart', 'account', 'policy', 'contact'];
  const preview105 = true;   // 105 新店是預設畫面（2026-12-29 上線）
  const PLACE = { brand: 0, about: 0, make: 0, store: 0, follow: 0, news: 2, christmas: 2, flavors: 2, goods: 1, product: 1, sweets: 1, bread: 1, gifts: 1, beans: 1, help: 5, pickup: 5, recipe: 2, roast: 2, blind: 2, office: 5, ship: 5, service: 5 };   // 小卡屬於哪一層（0＝外觀、5＝三樓，3 是全景）；沒寫的留在原本那層
  const PART = { brand: 'about make store follow', news: 'christmas flavors', goods: 'product sweets bread gifts beans', help: 'pickup policy' }, part = k => Object.keys(PART).find(n => n === k || PART[n].split(' ').includes(k));   // 打開的內容屬於哪個主選單
  const SIZE = { brand: [900, 240], news: [900, 240], christmas: [680, 0], goods: [900, 344], help: [900, 360], product: [960, 620], about: [640, 0], make: [960, 0], store: [680, 0], follow: [640, 0], pickup: [760, 0], flavors: [760, 0], office: [680, 0], recipe: [640, 0], roast: [600, 0], sweets: [600, 0], bread: [600, 0], gifts: [600, 0], beans: [600, 0], blind: [600, 0], ship: [1000, 0], service: [600, 0] };   // 每張卡的寬和高，都放在畫面正中間；高寫 0＝照內容多高就多高，不留空白
  const HOME = Object.keys(SIZE);
  let floor = 0, inner = 1, wheel = false;   // 0＝整棟外觀；inner＝剛剛在哪一層
  let menu = null, now = 0, qty = 1, timer, opened = null, opener = null, waiting = null, busy = false;

  // 桌機四個選單共用外框。觸控平板即使橫放也繼續使用原介面。
  const desktop = matchMedia('(min-width:960px) and (hover:hover) and (pointer:fine)');
  Site.desktop = () => desktop.matches && !/iPad|Android|iPhone/.test(navigator.userAgent) &&
    !(/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const desk = $('#desktop'), body = document.body;
  const pickup = [...$('#p-pickup dl').children].map(row => [...row.children].map(el => el.textContent));
  const topics = ['faq','pickup','care','returns','terms','contact'];
  // 以後新增公告加一筆：key、date、title、type、text；until（過了就不當預設）和 art 可省略
  const notices = [
    { key:'christmas', type:'祝福', until:'2026-12-31', art:$('#p-christmas .letter').innerHTML },
    { key:'flavors', type:'新品', text:$('#p-flavors > p').textContent }
  ].map(item => {
    const link = $('#cards-news [data-open="' + item.key + '"]');
    return {date:link?.querySelector('time').dateTime, title:link?.querySelector('b').textContent, ...item};
  }).sort((a,b) => b.date.localeCompare(a.date));
  const wideKey = k => Site.desktop() && (notices.some(n => n.key === k) ? 'news' :
    k === 'pickup' ? 'help' : k === 'product' ? 'goods' : Object.hasOwn(PART,k) ? k : null);
  let wide, topic, tabIndex, page, notice, newsPage, pendingFlavor;
  const escapeText = text => { const el = document.createElement('span'); el.textContent = text; return el.innerHTML; };
  const action = (text, data, on) => `<button type="button" ${data}${on == null ? '' : ' aria-pressed="'+on+'"'}>${text}</button>`;
  const buttons = (count, current, attr) => count <= 1 ? '' :
    `<div class="pages" role="group" aria-label="頁碼">${Array.from({length:count},(_,i) =>
      action(i+1,`data-${attr}="${i}" aria-label="第 ${i+1} 頁"`,current===i)).join('')}</div>`;
  function startWide(k) {
    wide = wideKey(k);
    if (wide === 'news') {
      const today = new Date(Date.now()+288e5).toISOString().slice(0,10);
      notice = notices.find(n=>n.key===k) || notices.find(n=>n.date<=today && (!n.until || n.until>=today)) || notices[0];
      newsPage = Math.floor(notices.indexOf(notice)/6);
    }
    if (wide === 'help') { topic = k==='pickup' ? k : 'faq'; tabIndex = page = 0; }
    if (wide === 'goods') pick($('#t-buy'));
  }
  function brandPage() {
    desk.innerHTML = `<div class="intro">
      <small>Project.CD</small><h2>極致，<br>是算出來的。</h2>
      <p>C 是咖啡，D 是甜點。<br>我們是一人在家手作，目前只做磅蛋糕。線上這家店和店裡的人都是畫的，沒有實體門市。</p>
      <div class="socials">${$$('#social a').map(a=>a.outerHTML).join('')}</div>
      <div class="actions">${action('看三種口味','data-open="goods" class="primary"')}${action('逛一樓','data-open="in1"')}</div>
      <small>天氣是${$('#from-cwa a').outerHTML}　<a href="${$('#p-store .plain').href}">看簡單版官網</a></small>
    </div><div class="method"><h2>怎麼做</h2>${['克','°C','10 輪'].map((unit,i)=>{
      const row = $('#p-make dl').children[i];
      return `<div><strong>${unit}</strong><div><h3>${row.firstElementChild.textContent}</h3><p>${i===2?'不看名字試吃。沒過，就不賣。':row.lastElementChild.textContent}</p></div></div>`;
    }).join('')}</div>`;
  }
  function newsPageView() {
    const stamp = n => `<small>${n.date.replaceAll('-','.')}　${n.type}</small>`;
    const items = notices.slice(newsPage*6,newsPage*6+6);
    desk.innerHTML = `<aside><h2>公告</h2><div class="choices" role="group" aria-label="公告清單">
      ${items.map(n=>action(stamp(n)+'<b>'+n.title+'</b>',`data-story="${n.key}"`,notice===n)).join('')}</div>
      ${buttons(Math.ceil(notices.length/6),newsPage,'news-page')}
      <small>出貨時間、連假停收、新口味都寫在這裡。</small></aside>
      <article aria-live="polite">${stamp(notice)}<h2>${notice.title}</h2>
      ${notice.art ? `<div class="letter">${notice.art}</div>` : `<div class="cakes">${menu.flavors.map((f,i)=>
        action(`<img src="${f.img}" alt=""><b>${f.name}</b><small>${money(f.price)}／條</small>`,`data-cake="${i}"`)).join('')}</div><p>${notice.text}</p>`}
      ${action('選口味','data-open="goods" class="primary"')}</article>`;
  }
  function productPage() {
    if (!menu) return;
    const f = menu.flavors[now];
    $('#cake-title').textContent = menu.title;
    $('#h-product').textContent = wide==='goods' ? f.name : menu.title;
    $('#price').textContent = money(f.price);
    $('#total').textContent = (f.price*qty).toLocaleString();
    $('#t-buy').textContent = wide==='goods' ? '返回購買' : '購買';
    if (wide!=='goods') return;
    const field = name => [...$('#ing').children].find(row=>row.firstElementChild.textContent===name)?.lastElementChild.textContent || '';
    const ingredients = field('成分').split('、');
    const main = $('#b-buy .points dd').textContent.split('、').filter(x=>ingredients.includes(x));
    const allergens = field('過敏原').replace(/^本產品含有/,'').split('，')[0].replace(/[^、]+?（([^）]+)）/g,'$1');
    $('#taste').textContent = $('#p-flavors > p').textContent.split('。')[0]+'。';
    const facts = [['材料',main.join('、') || ingredients.slice(0,2).join('、')],['過敏原',allergens],
      ['保存',field('保存').split('，')[0]],['取貨與運費',pickup[0][1]+'，'+pickup[1][1]],pickup[2]];
    $('#facts').innerHTML = facts.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${escapeText(v)}</dd></div>`).join('')+
      '<div class="label-cell"><dt class="sr">完整標示</dt><dd><button type="button" id="labels"><small>完整標示</small>看成分與營養 ›</button></dd></div>';
  }
  function helpPage() {
    const titles = Object.fromEntries(menu.help.map(([title,,key])=>[key,title]));
    titles.pickup = $('#h-pickup').textContent;
    const contact = topic==='contact';
    const sections = contact ? [] : topic==='pickup' ? [{rows:pickup}] : Site.policy(topic);
    desk.innerHTML = `<aside><h2>須知</h2><div class="choices" role="group" aria-label="須知分類">
      ${topics.map(t=>action(titles[t],`data-topic="${t}"`,topic===t)).join('')}</div>
      <small>${pickup[1].join('')}</small></aside><div class="reading">
      <div class="read-head"><h2>${titles[topic]}</h2>${sections.length>1?`<div class="segments" role="group" aria-label="條款類別">${sections.map((s,i)=>action(s.label,`data-section="${i}"`,i===tabIndex)).join('')}</div>`:''}</div>
      <div id="answers" aria-live="polite"></div><div id="read-foot"></div></div>`;
    if (contact) {
      const r = $('#answers').getBoundingClientRect();
      const frame = $('#p-site');
      for (const k of ['top','left','width','height']) frame.style.setProperty('--form-'+k,r[k]+'px');
      return;
    }
    const {rows,note} = sections[tabIndex], grid = $('#answers'), foot = $('#read-foot');
    const markup = ([q,a]) => `<div><h3>${escapeText(q)}</h3><p>${escapeText(a)}</p></div>`;
    // 先預留頁碼，用實際字型和欄寬試排。長條款依可容納的字數續到下一頁。
    foot.innerHTML = note ? `<small>${escapeText(note)}</small>` : '';
    const fits = list => {
      grid.dataset.count = list.length;
      grid.innerHTML = list.map(markup).join('');
      return [...grid.children].every(el=>el.scrollHeight<=el.clientHeight && el.scrollWidth<=el.clientWidth);
    };
    const pages = [], queue = rows.slice();
    if (rows.length>4 || !fits(rows)) foot.classList.add('paged');
    while (queue.length) {
      let n = Math.min(4,queue.length);
      while (n && !fits(queue.slice(0,n))) n--;
      if (n) pages.push(queue.splice(0,n));
      else {
        const [q,a] = queue.shift(), chars = Array.from(a);
        let lo=1, hi=chars.length;
        while (lo<hi) {
          const mid=Math.ceil((lo+hi)/2);
          if (fits([[q,chars.slice(0,mid).join('')]])) lo=mid; else hi=mid-1;
        }
        pages.push([[q,chars.slice(0,lo).join('')]]);
        if (lo<chars.length) queue.unshift([q,chars.slice(lo).join('')]);
      }
    }
    page = Math.min(page,pages.length-1);
    fits(pages[page]);
    foot.insertAdjacentHTML('beforeend',buttons(pages.length,page,'page'));
  }
  function renderWide() {
    const active = document.activeElement;
    const contact = wide==='help' && topic==='contact' && !!menu;
    body.classList.toggle('inline-form',!!contact);
    body.classList.toggle('wide-menu',!!wide);
    $('#veil').hidden = !wide;
    desk.hidden = !wide || wide==='goods';
    Site.inline(!!contact);
    if (!wide) return;
    const top = Math.max(...['.menu','.sky','.demo','.tools'].map(s=>$(s).getBoundingClientRect().bottom));
    const bottom = Math.min(...['.corner','.online'].map(s=>$(s).getBoundingClientRect().top));
    body.style.setProperty('--room-top',top+'px');
    body.style.setProperty('--room-size',(bottom-top)+'px');
    desk.dataset.view = wide;
    desk.setAttribute('aria-label',$('.menu [data-open="'+wide+'"]').textContent);
    if (wide==='goods') { productPage(); return; }
    if (!menu && wide!=='brand') desk.textContent = $('#wait').textContent;
    else if (wide==='brand') brandPage();
    else if (wide==='news') newsPageView();
    else helpPage();
    const attr = active.getAttributeNames().find(k=>k.startsWith('data-'));
    if (attr && !active.isConnected) desk.querySelector('['+attr+'="'+active.getAttribute(attr)+'"]')?.focus({preventScroll:true});
  }
  Site.privacy = () => { topic='terms'; tabIndex=1; page=0; renderWide(); desk.querySelector('[data-section="1"]').focus(); };
  $('#veil').onclick = () => openPanel(null);
  $('#facts').onclick = e => { if(e.target.closest('#labels')) { pick($('#t-ing')); $('#t-ing').focus(); } };
  desk.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('cake' in d) { window.cafePick(+d.cake); return openPanel('product'); }
    if ('topic' in d) { topic=d.topic; tabIndex=page=0; }
    else if ('section' in d) { tabIndex=+d.section; page=0; }
    else if ('page' in d) page=+d.page;
    else if ('story' in d) notice=notices.find(n=>n.key===d.story);
    else if ('newsPage' in d) { newsPage=+d.newsPage; notice=notices[newsPage*6]; }
    else return;
    renderWide();
  };
  document.addEventListener('keydown',e=>{
    if (wide && e.key==='Tab') {
      const panel = wide==='goods' ? $('#p-product') : desk;
      const menuButtons = $$('.menu button');
      const controls = [...menuButtons, ...panel.querySelectorAll('a[href],button:not(:disabled),input:checked'),$('#site'),$('#close')]
        .filter(el=>el.tabIndex>=0 && el.getClientRects().length && getComputedStyle(el).visibility==='visible');
      const pos = controls.indexOf(e.target);
      const next = pos<0 ? menuButtons.length - Number(e.shiftKey) : (pos+(e.shiftKey?-1:1)+controls.length)%controls.length;
      e.preventDefault();
      if (controls[next]===$('#site')) Site.focusContact(e.shiftKey);
      else controls[next].focus({preventScroll:true});
      return;
    }
    if (!wide || !/^Arrow(Left|Right)$/.test(e.key)) return;
    const group = e.target.closest('.choices,.segments,.pages,.menu');
    if (!group) return;
    const list = [...group.children], i = list.indexOf(e.target);
    e.preventDefault();
    const next = list[(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length];
    if (group.matches('.menu')) openPanel(next.dataset.open,next);
    else next.click();
    (group.matches('.menu') ? $('.menu [aria-expanded=true]') : desk.querySelector('.'+group.className+' [aria-pressed=true]'))?.focus();
  });
  desktop.addEventListener('change',()=>{
    if (!opened) return;
    startWide(opened); productPage(); paint();
  });
  addEventListener('resize',()=>{ if(wide) renderWide(); });
  document.fonts.ready.then(()=>{ if(wide) renderWide(); });


  /* 小卡：一次開一張，都在畫面正中間（擁有者 2026-12-26）。購物車和會員共用一張（裡面是正式官網） */
  const card = k => $('#p-' + (SITE.includes(k) ? 'site' : k));
  const usable = () => !!menu && (opened === 'policy' || opened === 'contact' || Site.member());
  // 內容頁的高度照內容量：叉叉和置中都看 --ch
  const fit = () => { const st = document.body.style; st.removeProperty('--ch'); if (opened && SIZE[opened] && !SIZE[opened][1]) st.setProperty('--ch', card(opened).offsetHeight + 'px'); };
  // 用實際排版量可見列數。換頁只隱藏原項目，保留原有商品和政策索引。
  let pageIndex = 0;
  function layoutDeck() {
    if (wide || !Object.hasOwn(PART, opened)) return;
    const panel = card(opened), list = panel.querySelector('.cards'), header = panel.querySelector('header');
    const items = [...list.children];
    let pager = header.querySelector('.pager');
    if (!pager) {
      pager = document.createElement('div');
      pager.className = 'pager';
      pager.innerHTML = '<button type="button" aria-label="上一頁">‹</button><span aria-live="polite"></span><button type="button" aria-label="下一頁">›</button>';
      header.append(pager);
      pager.addEventListener('click', e => {
        if (!e.target.matches('button')) return;
        pageIndex += e.target === pager.firstElementChild ? -1 : 1;
        layoutDeck();
      });
    }
    items.forEach(item => item.hidden = false);
    const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length;
    const rowHeight = Math.max(1,...items.map(item => item.offsetHeight));
    const size = columns * Math.max(1,Math.floor((list.clientHeight + 1) / rowHeight));
    const pages = Math.max(1,Math.ceil(items.length / size));
    pageIndex = (pageIndex + pages) % pages;
    items.forEach((item,i) => item.hidden = Math.floor(i / size) !== pageIndex);
    pager.hidden = pages === 1;
    pager.querySelector('span').textContent = (pageIndex+1) + ' / ' + pages;
  }
  addEventListener('resize', () => { fit(); layoutDeck(); });
  document.fonts.ready.then(layoutDeck);
  function paint() {
    document.body.classList.toggle('menu-open', !wide && Object.hasOwn(PART, opened));
    HOME.forEach(k => { card(k).hidden = wide ? !(wide==='goods' && k==='product') : k !== opened; }); const [w, h] = SIZE[opened] || [520, 820]; document.body.style.setProperty('--w', w + 'px'); document.body.style.setProperty('--h', h + 'px'); fit();
    layoutDeck();
    card('cart').classList.toggle('off', !SITE.includes(opened));
    $$('[data-open]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.open === (b.closest('.menu') ? part(opened) : opened))));
    $('#close').hidden = !opened || (SITE.includes(opened) && usable()); $('#site-wait').hidden = usable(); document.body.classList.toggle('has-panel', !!opened); document.body.classList.toggle('has-site', SITE.includes(opened));
    renderWide();
  }
  if (preview105) Object.assign(PLACE, { roast: 5, recipe: 5, blind: 5, news: 5, christmas: 5, flavors: 5 });
  const enter = k => { if (k !== 'contact') return Site.open(k); const i = menu ? menu.help.findIndex(([t]) => t.includes('聯繫')) : -1; if (i >= 0) Site.help(i); return i >= 0; };   // 右上角的信封：直接開聯絡表單
  window.openPanel = (k, from, bySite) => {
    const to = { in1: 1, in2: 2, in3: 5, lift: 2, lift2: 5, lift3: 1 }[k]; if (to) { leave(to); return go(to); }   // 外觀上的「一樓」「二樓」「三樓」；點電梯就換樓層
    if (k === 'menu') k = 'goods';
    if (['girl', 'boy'].includes(k)) k = 'office';
    if (!k && !opened) return;
    const wasWide = wide;
    startWide(k);
    if (wide==='goods') k='product';
    if (wide==='news' && k!=='news' && !SIZE[k]) k='news';
    if (wasWide==='goods' && wide!=='goods') productPage();
    const back = opener; pageIndex = 0; opened = k || null; opener = k ? (from && !from.closest('.panel') ? from : opener) : null; paint();
    if (!bySite) { if (SITE.includes(k)) { if (!enter(k)) waiting = k; } else { waiting = null; Site.close(); } }
    if (wide) {
      (wide==='goods' ? $('#h-product') : desk).focus({preventScroll:true});
      return;
    }
    if (k in PLACE && PLACE[k] !== want) go(PLACE[k]); else if (!wasWide) look();
    if (SITE.includes(k)) { if (usable()) Site.focus(); else $('#site-wait').focus(); return; }
    if (k) $('#h-' + k).focus({ preventScroll: true }); else if (back) (back.getClientRects().length ? back : $(`[data-floor-to="${want}"]`)).focus({ preventScroll: true });   // 原本的按鈕在另一層就改回樓層按鈕
  };
  window.cafePaint = paint;
  const look = () => { if (!wide && window.CafeScene) window.CafeScene.focus(opened); };

  /* 上下樓：立體畫面換一層；沒有立體畫面就換照片，並用一排按鈕代替標籤 */
  let want = +(/[?&]floor=([12345])(?:&|$)/.exec(location.search) || [0, 0])[1], trip = null, slow = 0;   // want＝最後想去的那層；一次只跑一趟，到了再看還要不要換
  const go = (n, byWheel) => { want = n; wheel = !!byWheel; return trip = trip || travel().finally(() => { trip = null; }); };
  async function travel() {
    const bar = $('#floors'), at = () => window.CafeScene ? window.CafeScene.at() : floor; let ok = true;
    while (floor !== want || at() !== want) {
      const n = want; bar.classList.add('going'); clearTimeout(slow); slow = setTimeout(() => { $('#climb').textContent = { 0: '正在切換建築', 1: '正在切換1樓', 2: '正在切換2樓', 3: '正在切換全景', 4: '正在到地下一樓', 5: '正在切換3樓' }[n]; }, 500);   // 很快就到的不用寫字，才不會閃一下
      ok = !window.CafeScene || await window.CafeScene.floor(n, wheel); floor = ok ? n : at();
      if (!ok && want === n) { want = floor; if (opened in PLACE && PLACE[opened] !== floor) openPanel(null); }
    }
    if (floor === 1 || floor === 2 || floor === 5) inner = floor;
    document.body.dataset.floor = floor; bar.classList.remove('going'); clearTimeout(slow); $('#climb').textContent = ok ? '' : '現在切換不了，請再試一次'; if (!ok) setTimeout(() => { if (!trip) $('#climb').textContent = ''; }, 6000);
    $$('[data-floor-to]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.floorTo === floor)));
    paint(); look();
  }
  if (preview105 && want) go(want);
  window.cafeReady = () => { go(want); window.CafeScene.flavor(now || 0); };   // 立體畫面還沒好就先按了二樓：好了再補上樓
  const leave = n => { if (opened in PLACE && PLACE[opened] !== n) openPanel(null); };
  $$('[data-floor-to]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.floorTo; openPanel(null); b.focus({ preventScroll: true });
    if (window.CafeScene?.at() === n && want === n) window.CafeScene.front();
    else go(n); }));
  window.cafeGo = n => { n = n < 0 ? inner : n; leave(n); go(n, true); };   // 滾輪拉到最遠／拉回來
  // 鍵盤：上下左右鍵轉、加減鍵遠近
  addEventListener('keydown', e => {
    if (wide || !window.CafeScene || e.ctrlKey || e.metaKey || e.altKey || (!preview105 && e.target.closest('.panel'))) return;
    if (preview105) {
      if (e.target.closest('input,textarea,select,[contenteditable]') ||
          (e.target.closest('[role=tab]') && /^Arrow(Left|Right)$/.test(e.key))) return;
      if (/^Arrow(Up|Down)$/.test(e.key)) {
        for (let el=e.target; el; el=el.parentElement)
          if (el.scrollHeight>el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;
      }
      if (/^(Arrow(Left|Right|Up|Down)|[+=-])$/.test(e.key)) e.preventDefault();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') window.CafeScene.turn(e.key === 'ArrowLeft' ? -Math.PI / 6 : Math.PI / 6);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') window.CafeScene.turn(0, e.key === 'ArrowUp' ? 0.2 : -0.2);
    else if ('+=-'.includes(e.key)) window.CafeScene.magnify(e.key === '-' ? 1.18 : 0.85);
  });
  try { if (localStorage.getItem('cafe-knows')) document.body.classList.add('knows'); } catch (e) { /* 讀不到就照樣提示 */ }
  document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openPanel((b.dataset.open === opened || (wide && b.dataset.open===wide)) ? null : b.dataset.open, b); });
  $('#close').addEventListener('click', () => openPanel(null));
  addEventListener('keydown', e => { if (e.key === 'Escape') openPanel(null); });

  /* 產品：資料來自正式官網 */
  function show(i) {
    now = i; const f = menu.flavors[i]; $('#shot').src = f.img; $('#shot').alt = f.name + menu.title + '示意圖';
    $('#ing').innerHTML = f.rows.map(([t, text, c]) => `<div class="${c}"><dt>${t}</dt><dd>${text}</dd></div>`).join(''); $('#nut').innerHTML = f.nut; if (window.CafeScene) window.CafeScene.flavor(i); if (wide) productPage();
  }
  // 口味和甜點櫃連在一起：點櫃子裡的蛋糕會換口味，換口味鏡頭也會看過去
  const choose = i => { show(i); if (!wide && opened === 'product' && window.CafeScene) window.CafeScene.flavor(i, true); };
  window.cafePick = i => { const r = $(`.flavors input[value="${i}"]`); if (!r) { if (Site.desktop()) pendingFlavor=i; return; } r.checked = true; choose(i); };
  function setQty(n) { qty = Math.max(1, Math.min(99, n)); $('#qty').textContent = qty; $('#total').textContent = (menu.flavors[now].price * qty).toLocaleString(); $('.order [data-step="-1"]').disabled = qty === 1; $('.order [data-step="1"]').disabled = qty === 99; }
  const buy = (state, text) => { clearTimeout(timer); $('#add').classList.toggle('busy', busy && state !== 'done'); $('#add').classList.toggle('done', state === 'done'); $('#add').disabled = busy || state === 'done'; $('#say').textContent = state === 'done' ? text : ''; $('#oops').textContent = state === 'fail' ? text : ''; $('#oops').hidden = state !== 'fail'; };
  const broken = () => {
    $('#site-text').textContent = '現在打不開，請重新整理，或打開簡單版官網'; $('#site-link').hidden = false; };
  Site.onData = m => {
    document.body.classList.add(m ? 'open-now' : 'no-site'); $('#wait').hidden = !!m; if (!m) { $('#wait').textContent = '商品讀不到，請重新整理再試一次'; broken(); $('#cards-goods').innerHTML = '<li><p class="tile">商品讀不到，請重新整理再試一次</p></li>'; $('#social').hidden = true; renderWide(); return; }
    menu = m; $('#h-product').textContent = m.title; $('#price').textContent = money(m.price);
    $('.flavors').insertAdjacentHTML('beforeend', m.flavors.map((f, i) => `<label><input type="radio" name="flavor" value="${i}"${i ? '' : ' checked'}>${f.name}</label>`).join(''));
    $('#serve').innerHTML = m.serve; $('#ing-note').textContent = m.ingNote; $('#nut-note').textContent = m.nutNote;
    $('#trio').innerHTML = m.flavors.map(f => `<img src="${f.img}" alt="">`).join('');
    $('#cards-goods').innerHTML = m.flavors.map((f, i) => `<li><button type="button" class="tile pic" data-open="product" data-pick="${i}"><img src="${f.img}" alt=""><b>${f.name}</b><span>${money(m.price)}／條</span></button></li>`).join('');
    $('#cards-flavors').innerHTML = $('#cards-goods').innerHTML;
    const DRAW = ['<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.700M12 16.800v.1"/>', '<path d="M4 9h11a5 5 0 0 1 0 10H8M4 9l4-4M4 9l4 4"/>', '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>', '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>', '<path d="M5 8h14v12H5zM4 4h16v4H4zM10 12h4"/>'];
    $('#cards-help').insertAdjacentHTML('beforeend', m.help.map(([t, more], i) => `<li><button type="button" class="tile" data-help="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${DRAW[i] || DRAW[2]}</svg><b>${t}</b><span>${more}</span></button></li>`).join(''));
    const line = m.social.find(([t]) => /line/i.test(t)); if (line) { $('#line').href = line[1]; $('#line').hidden = false; }
    $('#social').innerHTML = m.social.map(([t, url]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${t}</a></li>`).join('');
    const helpList = $('#cards-help');
    const storage = [...helpList.children].find(li => li.querySelector('b')?.textContent.includes('保存'));
    if (storage) helpList.firstElementChild.after(storage);
    if (!Site.member()) broken(); paint(); show(0); if(pendingFlavor!=null) window.cafePick(pendingFlavor); setQty(1); $('#shop').hidden = false; window.cafeMenu = m; if (window.CafeScene) window.CafeScene.menu(m);
    if (waiting) { const k = waiting; waiting = null; if (opened === k) enter(k); }
  };
  Site.onState = k => { if (wide && (!k || (body.classList.contains('inline-form') && k==='policy'))) return; if (k === 'policy' && opened === 'contact') return; if (k) { buy(''); openPanel(k, null, true); } else if (opened === 'policy') openPanel('help', null, true); else if (SITE.includes(opened)) openPanel(null, null, true); };
  Site.onBadge = (n, who) => { $('#badge').textContent = n; $('#badge').hidden = !n; $('#open-cart').setAttribute('aria-label', `購物車，${n} 條`); $('#open-account').setAttribute('aria-label', who); $('#open-account').classList.toggle('logged', who === '會員專區');   // 登入後會員圓圈外面有一圈光（擁有者 2026-12-26）
  };
  Site.onAdded = (name, n) => { if (!opened || (SITE.includes(opened) && Site.idle())) openPanel('product'); buy('done', `已加入購物車：${name} ${n} 條`); setQty(1); timer = setTimeout(() => buy(''), 1500); };
  Site.onEnd = () => { busy = false; if (!$('#add').classList.contains('done')) buy($('#oops').hidden ? '' : 'fail', $('#oops').textContent); };
  Site.onFail = text => { if (opened !== 'product') openPanel('product'); buy('fail', text); };
  ['#cards-goods', '#cards-flavors'].forEach(s => $(s).addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) window.cafePick(+b.dataset.pick); }));
  $('#cards-help').addEventListener('click', e => { const b = e.target.closest('[data-help]'); if (b) Site.help(+b.dataset.help); });
  $('#home').addEventListener('click', e => { e.preventDefault(); openPanel(null); if (window.CafeScene) window.CafeScene.home(); });
  $('.flavors').addEventListener('change', e => choose(+e.target.value));
  $('.order .qty').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setQty(qty + +b.dataset.step); });
  $('#add').addEventListener('click', () => { if (busy) return; if (!Site.member()) return openPanel('cart'); busy = true; buy('busy'); Site.add(now, qty); });
  const tabs = $$('[role=tab]'), pick = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
  tabs.forEach((t, i) => { t.addEventListener('click', () => { pick(t); if(wide && t.id==='t-buy') $('#labels').focus(); }); t.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; pick(n); (wide && n.id==='t-buy' ? $('#labels') : n).focus(); } }); });

  /* 白天／晚上：照台北現在的天色；按月亮可以暫時換，再按一次回到現在 */
  const themeLabel = () => $('#theme').setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? '切換白天' : '切換晚上');
  let air = null;
  // 台北各月平常的天氣（氣溫照氣象署 1991～2020 年的月平均，再加一點白天的溫度）；只用在「看看別的季節」，畫面會寫「模擬」
  const YEAR = [['陰', 0.9, 0, 0.15, 4, 17], ['小雨', 1, 0.2, 0.25, 4, 18], ['多雲', 0.5, 0, 0.1, 3, 20], ['霧', 0.6, 0, 0.6, 2, 24], ['小雨', 1, 0.3, 0.15, 2, 27], ['大雨', 1, 0.85, 0.2, 5, 29], ['晴', 0.1, 0, 0, 3, 33], ['大雨', 0.9, 1, 0.1, 7, 31], ['多雲', 0.45, 0, 0, 8, 30], ['晴', 0.1, 0, 0, 4, 26], ['晴', 0.25, 0, 0, 4, 23], ['陰', 0.8, 0, 0.1, 5, 19]].map(([kind, cloud, rain, fog, wind, temp]) => ({ kind, cloud, rain, fog, wind, temp }));
  function sky() {
    const s = window.cafeSky(), r = document.documentElement, t = s.dark ? 'dark' : 'light', bar = $('meta[name="theme-color"]');
    if (r.dataset.theme !== t) { r.dataset.theme = r.style.colorScheme = t; Site.theme(); } if (bar) bar.content = s.dark ? '#000000' : '#FFFFFF'; themeLabel();
    window.cafeWeather = air && Date.now() - air.t < 108e5 ? air : null; if (window.cafeMonth && !TRY) window.cafeWeather = YEAR[window.cafeMonth - 1]; const w = window.cafeWeather, far = window.cafeMonth;   // 超過三小時的觀測不用
    const g = new Date(s.now + 288e5), two = n => String(n).padStart(2, '0');   // 台北的年月日、星期、時間、天氣、溫度（擁有者 2026-12-25）；按月亮換白天晚上時也要看得到
    const day = $('#day');
    if (far) day.textContent = `模擬 ${far}月・${'冬冬春春春夏夏夏秋秋秋冬'[far - 1]}天`;
    else day.innerHTML = `<span class="year">${g.getUTCFullYear()}年</span><span>${g.getUTCMonth() + 1}月${g.getUTCDate()}日</span><span class="weekday"> 週${'日一二三四五六'[g.getUTCDay()]}</span>`;
    $('#air').textContent = `台北 ${two(g.getUTCHours())}:${two(g.getUTCMinutes())}` + (w ? `　${w.kind}${w.temp === null ? '' : ' ' + Math.round(w.temp) + '°'}` : '');
    $('#sky').hidden = false; $('#source').hidden = !w || !!far; if (w) { $('#from-cwa').hidden = !!w.met; $('#from-both').hidden = !w.both; $('#from-met').hidden = !w.met && !w.both; }
    if (window.CafeScene) window.CafeScene.light();
  }
  $('#theme').addEventListener('click', () => { const s = window.cafeSky(), to = s.dark ? 'day' : 'night'; try { sessionStorage.setItem('cafe-sky', to); } catch (e) { /* 不能存就不換 */ } sky(); });
  // 操作小技巧（擁有者 2026-12-26）：點「操作」在按鈕旁展開，再點一次、按叉叉或 Esc 收起
  {
    const tips = $('#tips'), ask = $('#tips-open');
    const show = open => {
      tips.hidden = !open;
      ask.setAttribute('aria-expanded', String(open));
      ask.classList.remove('guide');
      try { localStorage.setItem('cafe-tips', '1'); } catch {}
    };
    try { ask.classList.toggle('guide', !localStorage.getItem('cafe-tips')); } catch {}
    ask.addEventListener('click', () => show(tips.hidden));
    $('#tips-close').addEventListener('click', () => { show(false); ask.focus(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !tips.hidden) { show(false); ask.focus(); } });
  }
  // 天氣：GitHub 排程每 15 分鐘整理一次（tools/weather.mjs），放在 weather 分支。讀不到就只照時間。測試：?wx=clear、cloudy、overcast、rain、heavy、fog
  const TRY = { clear: ['晴', 0.05, 0, 0], cloudy: ['多雲', 0.5, 0, 0], overcast: ['陰', 1, 0, 0], rain: ['小雨', 1, 0.25, 0.1], heavy: ['大雨', 1, 0.9, 0.3], fog: ['霧', 0.8, 0, 1] }[new URLSearchParams(location.search).get('wx')];
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0));
  // 備援：氣象署那份太舊（GitHub 排程常常漏跑）就改讀挪威氣象局的預報。免費可商用、要標出處；規定同一份資料到期前不重抓，所以存 40 分鐘
  async function spare() {
    let j = null; try { j = JSON.parse(localStorage.getItem('cafe-air')); } catch (e) { /* 沒存過 */ }
    if (!j || !(Math.abs(Date.now() - j.got) < 24e5)) {
      const r = await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=25.04&lon=121.56'); if (!r.ok) throw new Error('met ' + r.status);
      const list = (await r.json()).properties.timeseries, x = list.filter(i => Date.parse(i.time) <= Date.now() + 18e5).pop() || list[0], d = x.data.instant.details, n = x.data.next_1_hours, code = n ? n.summary.symbol_code : '', mm = n ? +n.details.precipitation_amount || 0 : 0, cloud = num(d.cloud_area_fraction / 100, 0, 1), rain = /rain|sleet|snow/.test(code) ? Math.min(1, 0.2 + mm / 8) : 0, fog = code === 'fog' ? 1 : 0;
      j = { got: Date.now(), kind: rain ? (rain > 0.6 ? '大雨' : '小雨') : fog ? '霧' : cloud < 0.3 ? '晴' : cloud < 0.8 ? '多雲' : '陰', cloud: rain ? 1 : cloud, rain, fog, wind: num(d.wind_speed, 0, 40), temp: Number.isFinite(d.air_temperature) ? d.air_temperature : null };
      try { localStorage.setItem('cafe-air', JSON.stringify(j)); } catch (e) { /* 不能存就下次再抓 */ }
    }
    return { ...j, t: j.got, met: true };
  }
  // 兩邊合起來看（擁有者 2026-12-25：外面在下雨，網站卻寫陰天）：雨量筒要積到 0.5 公釐才算有雨，毛毛雨量不到，所以預報說現在有雨、測站又不是晴天時就算小雨；測站溫度超過兩小時就用預報的溫度
  function join(real, plan) {
    if (!plan) return real; if (!real || Date.now() - real.t > 72e5) return plan; const out = { ...real };
    if (!out.rain && plan.rain && out.kind !== '晴') Object.assign(out, { kind: '小雨', rain: Math.min(0.3, plan.rain), cloud: 1, both: true }); if (out.temp === null) { out.temp = plan.temp; out.both = true; } return out;
  }
  async function weather() {
    if (TRY) air = { t: Date.now(), kind: TRY[0], cloud: TRY[1], rain: TRY[2], fog: TRY[3], wind: 3, temp: 20 };
    else try { sky(); const j = await (await fetch('https://raw.githubusercontent.com/fanhanyunchris/project-cd/weather/weather.json')).json(); if (/^[晴多雲陰小大雨霧]{1,2}$/.test(j.kind) && j.t > 0) air = { t: +j.t, kind: j.kind, cloud: num(j.cloud, 0, 1), rain: num(j.rain, 0, 1), fog: num(j.fog, 0, 1), wind: num(j.wind, 0, 40), temp: Number.isFinite(j.temp) ? j.temp : null }; } catch (e) { /* 讀不到就用上一次的 */ }
    if (!TRY) { let plan = null; try { plan = await spare(); } catch (e) { /* 讀不到就只用測站 */ } air = join(air && !air.met ? air : null, plan) || air; }
    sky();
  }
  sky(); weather(); setTimeout(() => { sky(); setInterval(sky, 60000); }, 60050 - Date.now() % 60000); setInterval(weather, 600000); document.addEventListener('visibilitychange', () => { if (!document.hidden) sky(); });
  themeLabel(); paint();
  Site.start();
  $('#demo').hidden = new URLSearchParams(location.search).get('demo') !== '1'; window.cafeStarted = true;
  setTimeout(() => { if (!document.body.classList.contains('ready')) document.body.classList.add('no-3d'); }, 12000);   // 立體畫面 12 秒還沒好就先放照片，好了再換回來
  const query = new URLSearchParams(location.search);
  const target = query.get('panel') || query.get('open') || location.hash.slice(1);
  if (Site.desktop() && query.has('flavor')) pendingFlavor = +query.get('flavor');
  const from = (wideKey(target) && target) || (pendingFlavor!=null && 'product') || { '#products': 'goods', '#brand': 'brand', '#shop': 'help', '#footer': 'help' }[location.hash]; if (from) openPanel(from);   // 舊連結
})();
