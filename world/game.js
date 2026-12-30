// 固定視角的手繪小店：一張底圖＋走在上面的 2D 人物。沒有外部套件。
(function () {
  'use strict';
  var W = 1376, H = 774, CW = 216, CH = 350, CELL = 8, GW = W / CELL, GH = Math.ceil(H / CELL);
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('view'), g = cv.getContext('2d'), Q = new URLSearchParams(location.search);
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = Math.max(screen.width, screen.height) * Math.min(2, devicePixelRatio || 1) < 1500;
  var S, key, grid, people = [], hero, cam = { x: 688, y: 400 }, vw, vh, dpr, zoom, target = null, marker = null, near = null;
  var busy = true, lift = 0, keys = {}, held = false, last = 0, T = 0, bits = [], imgs = {}, visited = {};

  function load(name) {
    return imgs[name] || (imgs[name] = new Promise(function (ok, no) {
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { delete imgs[name]; no(new Error(name)); }; im.src = 'img/' + name + '.webp?v=1';
    }));
  }
  function person(name) {
    var k = name + '#';
    return imgs[k] || (imgs[k] = load(name).then(function (im) {
      var c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      var x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#2a1a10'; x.fillRect(0, 0, c.width, c.height);
      return { im: im, dark: c };
    }));
  }
  function inside(p, x, y) {
    for (var c = false, i = 0, j = p.length - 1; i < p.length; j = i++)
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  }
  function tall(y) { var h = S.h; return h[1] + (h[3] - h[1]) * (y - h[0]) / (h[2] - h[0]); }

  /* ---- 找路 ---- */
  function build() {
    grid = new Uint8Array(GW * GH);
    for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) {
      var px = x * CELL + 4, py = y * CELL + 4;
      grid[y * GW + x] = inside(S.walk, px, py) && !S.block.some(function (b) { return inside(b, px, py); }) ? 1 : 0;
    }
  }
  function free(x, y) { var a = x / CELL | 0, b = y / CELL | 0; return a >= 0 && b >= 0 && a < GW && b < GH && grid[b * GW + a] === 1; }
  function closest(x, y) {
    if (free(x, y)) return [x, y];
    for (var best = null, d = 1e9, i = 0; i < grid.length; i++) if (grid[i]) {
      var px = i % GW * CELL + 4, py = (i / GW | 0) * CELL + 4, q = (px - x) * (px - x) + (py - y) * (py - y) * 1.6;
      if (q < d) { d = q; best = [px, py]; }
    }
    return best;
  }
  function clear(a, b) {
    var n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) || 1;
    for (var i = 0; i <= n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false;
    return true;
  }
  function route(from, to) {
    from = closest(from[0], from[1]); to = closest(to[0], to[1]);
    if (clear(from, to)) return [to];
    var s = (from[1] / CELL | 0) * GW + (from[0] / CELL | 0), e = (to[1] / CELL | 0) * GW + (to[0] / CELL | 0), ex = e % GW, ey = e / GW | 0;
    var cost = new Float32Array(GW * GH).fill(1e9), prev = new Int32Array(GW * GH).fill(-1), open = [[0, s]];
    cost[s] = 0;
    while (open.length) {
      var top = open[0], end = open.pop();
      if (open.length) { open[0] = end; for (var i = 0; ;) { var l = i * 2 + 1, m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (l + 1 < open.length && open[l + 1][0] < open[m][0]) m = l + 1; if (m === i) break; var t = open[i]; open[i] = open[m]; open[m] = t; i = m; } }
      var c = top[1]; if (c === e) break;
      var cx = c % GW, cy = c / GW | 0;
      for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) {
        if (!dx && !dy) continue;
        var nx = cx + dx, ny = cy + dy, n = ny * GW + nx;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || !grid[n] || (dx && dy && (!grid[cy * GW + nx] || !grid[ny * GW + cx]))) continue;
        var v = cost[c] + (dx && dy ? 1.414 : 1);
        if (v < cost[n]) { cost[n] = v; prev[n] = c; open.push([v + Math.hypot(nx - ex, ny - ey), n]); for (var k = open.length - 1; k;) { var u = (k - 1) >> 1; if (open[u][0] <= open[k][0]) break; var w = open[u]; open[u] = open[k]; open[k] = w; k = u; } }
      }
    }
    if (prev[e] < 0) return [];
    for (var pts = [to], p = prev[e]; p !== s && p >= 0; p = prev[p]) pts.unshift([p % GW * CELL + 4, (p / GW | 0) * CELL + 4]);
    for (var out = [], at = from, q = 0; q < pts.length;) { var far = q; for (var r = pts.length - 1; r > q; r--) if (clear(at, pts[r])) { far = r; break; } at = pts[far]; out.push(at); q = far + 1; }
    return out;
  }

  /* ---- 人 ---- */
  function Person(name, x, y, dir) { this.name = name; this.x = x; this.y = y; this.dir = dir || 0; this.path = []; this.walk = 0; this.wait = Math.random() * 3; var me = this; person(name).then(function (a) { me.art = a; }, function () { }); }
  Person.prototype.face = function (dx, dy) { this.dir = (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8; };
  Person.prototype.move = function (dt, speed) {
    if (!this.path.length) { this.walk = 0; return; }
    var p = this.path[0], dx = p[0] - this.x, dy = p[1] - this.y, d = Math.hypot(dx, dy), step = tall(this.y) * speed * dt * (Math.abs(dy) > Math.abs(dx) ? .82 : 1);
    if (d <= step) { this.x = p[0]; this.y = p[1]; this.path.shift(); if (!this.path.length) this.walk = 0; return; }
    this.x += dx / d * step; this.y += dy / d * step; this.walk += dt; this.face(dx, dy * 1.15);
  };
  Person.prototype.draw = function () {
    if (!this.art) return;
    var k = tall(this.y) / 315, w = CW * k, h = CH * k, fr = this.staff ? [0, 1, 0, 2][(T / .42 + this.x | 0) % 4] : this.walk ? [1, 0, 2, 0][(this.walk / .15 | 0) % 4] : 0;
    var bob = this.walk ? Math.abs(Math.sin(this.walk / .3 * Math.PI)) * h * .012 : 0, sx = this.dir * CW, sy = fr * CH;
    if (!this.staff) {
      g.save(); g.globalAlpha = .26; g.fillStyle = '#1c0f06'; g.beginPath(); g.ellipse(this.x, this.y - 1, w * .27, w * .1, 0, 0, 7); g.fill();
      g.globalAlpha = night() ? .1 : .2; g.transform(1, 0, S.light ? -1.05 : .8, S.light ? -.34 : -.3, this.x, this.y - 2); g.drawImage(this.art.dark, sx, sy, CW, CH, -w / 2, -h * .98, w, h); g.restore();
    }
    g.drawImage(this.art.im, sx, sy, CW, CH, this.x - w / 2, this.y - h * .98 - bob, w, h);
  };
  function wander(p, dt) {
    if (p.path.length) {
      // 前面有人就停一下，讓對方先走
      var n = p.path[0], a = n[0] - p.x, b = n[1] - p.y, L = Math.hypot(a, b) || 1, R = tall(p.y) * .42;
      var stop = people.some(function (o) { if (o === p || o.staff) return false; var x = o.x - p.x, y = (o.y - p.y) * 1.4, d = Math.hypot(x, y); return d < R && (x * a + y * b) / L > 0 && (o === hero || o.id < p.id || !o.path.length); });
      p.hold = stop ? (p.hold || 0) + dt : 0;
      if (!stop) p.move(dt, .72); else { p.walk = 0; if (p.hold > 1.5) { p.path = []; p.hold = 0; p.wait = .3; } }
      return;
    }
    p.walk = 0; p.wait -= dt;
    if (p.wait > 0) return;
    p.wait = 2.5 + Math.random() * 5; p.at = (p.at + 1 + (Math.random() * (p.stops.length - 1) | 0)) % p.stops.length;
    p.path = route([p.x, p.y], p.stops[p.at]);
  }

  /* ---- 畫面 ---- */
  function size() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr;
    // 橫的看到約 600 高，直的看到約 690 高；超寬螢幕最多再放大一點，兩側用暗邊收掉
    var z = vh / (vw > vh ? 600 : 690); zoom = Math.max(z, Math.min(vw / W * 1.06, z * 1.18));
  }
  function aim(dt) {
    var hw = vw / zoom / 2, hh = vh / zoom / 2, up = tall(hero.y) * .55;
    var x = hw * 2 >= W ? W / 2 : Math.min(W - hw, Math.max(hw, hero.x)), y = Math.min(H - hh, Math.max(hh, hero.y - up)), k = dt < 0 || calm ? 1 : 1 - Math.exp(-dt * 4.5);
    cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
  }
  function hour() { var t = Q.get('at'); if (t !== null && t !== '') return +t; var d = new Date(Date.now() + 288e5); return d.getUTCHours() + d.getUTCMinutes() / 60; }
  function night() { var h = hour(); return h < 5.5 || h >= 18; }
  function poly(p) { g.beginPath(); (p[0][0].length ? p : [p]).forEach(function (r) { r.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); }); }
  function glow(x, y, r, c) { var a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, c); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function water() {
    // 噴水池：落下的水珠和水面反光
    for (var i = 0; i < 26; i++) { var a = i * 2.4, f = (T * .9 + i * .137) % 1, side = Math.cos(a) * (i % 2 ? 50 : 18), top = i % 2 ? 352 : 318, len = i % 2 ? 58 : 32; g.globalAlpha = .75 * (1 - f); g.fillStyle = '#eaffff'; g.beginPath(); g.ellipse(223 + side, top + f * f * len, 1.1, 3.2, 0, 0, 7); g.fill(); }
    for (i = 0; i < 9; i++) { var p = (T * .35 + i / 9) % 1, s = 40 + p * 70; g.globalAlpha = .28 * (1 - p); g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.ellipse(223, 412, s, s * .24, 0, i, i + 1.3); g.stroke(); }
    g.globalAlpha = 1;
  }
  function steam(x, y) { for (var i = 0; i < 5; i++) { var p = (T * .28 + i / 5) % 1; g.globalAlpha = .3 * Math.sin(p * Math.PI); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + Math.sin(p * 6 + i) * 5, y - p * 42, 3 + p * 8, 0, 7); g.fill(); } g.globalAlpha = 1; }
  function dust(dt) {
    if (calm) return;
    while (bits.length < (S.light ? 26 : 34)) bits.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random(), v: Math.random() * 6 });
    bits.forEach(function (b) {
      if (S.light) { b.x += (14 + b.s * 16) * dt; b.y += (16 + b.s * 12) * dt; if (b.y > H || b.x > W) { b.y = -10; b.x = Math.random() * W; } g.save(); g.translate(b.x + Math.sin(T + b.v) * 10, b.y); g.rotate(T * (.6 + b.s) + b.v); g.globalAlpha = .85; g.fillStyle = b.s > .5 ? '#b8a24a' : '#7f9a4a'; g.beginPath(); g.ellipse(0, 0, 4 + b.s * 2, 1.8, 0, 0, 7); g.fill(); g.restore(); }
      else { b.y -= (3 + b.s * 5) * dt; if (b.y < 60) b.y = H; g.globalAlpha = (.18 + .3 * b.s) * (.6 + .4 * Math.sin(T * 1.4 + b.v)); g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(b.x + Math.sin(T * .4 + b.v) * 14, b.y, .8 + b.s, 0, 7); g.fill(); }
    });
    g.globalAlpha = 1;
  }
  function doors(im, r) {
    // 電梯門往兩邊開，露出裡面
    var a = im.width / W, x = r[0], y = r[1], w = r[2] - x, h = r[3] - y, o = lift * w * .44;
    g.fillStyle = '#d9d4ca'; g.fillRect(x, y, w, h); g.fillStyle = '#b9b3a8'; g.fillRect(x + w * .1, y, w * .8, h * .86); g.fillStyle = '#efe9dc'; g.fillRect(x + w * .16, y + 6, w * .68, h * .76); g.fillStyle = '#6d6a66'; g.fillRect(x + w * .16, y + h * .5, w * .68, 3);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.drawImage(im, x * a, y * a, w / 2 * a, h * a, x - o, y, w / 2, h); g.drawImage(im, (x + w / 2) * a, y * a, w / 2 * a, h * a, x + w / 2 + o, y, w / 2, h); g.restore();
  }
  function draw(dt) {
    var im = S.pic, a = im.width / W;
    g.setTransform(zoom * dpr, 0, 0, zoom * dpr, (vw / 2 - cam.x * zoom) * dpr, (vh / 2 - cam.y * zoom) * dpr);
    g.imageSmoothingQuality = 'high'; if (vw / zoom > W) { g.fillStyle = '#14120f'; g.fillRect(-W, 0, W * 3, H); } g.drawImage(im, 0, 0, W, H);
    S.spots.forEach(function (s) { if (s.lift && lift > 0) doors(im, s.lift); });
    if (S.light && !calm) water();
    if (key === 'f1' && !calm) steam(690, 262);
    if (marker) { var m = (T - marker.t) / .6; if (m < 1) { g.globalAlpha = 1 - m; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(marker.x, marker.y, 8 + m * 16, 4 + m * 8, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } }
    var list = people.map(function (p) { return { y: p.y, d: function () { p.draw(); } }; }).concat(S.cover.map(function (c) {
      return { y: c.y, d: function () {
        // 只有人在它後面時才需要重畫
        if (!people.some(function (p) { return p.y < c.y && p.y > c.box[1] - 20 && p.x > c.box[0] - 60 && p.x < c.box[2] + 60; })) return;
        g.save(); poly(c.p); g.clip(); var b = c.box; g.drawImage(im, b[0] * a, b[1] * a, (b[2] - b[0]) * a, (b[3] - b[1]) * a, b[0], b[1], b[2] - b[0], b[3] - b[1]); g.restore();
      } };
    }));
    list.sort(function (p, q) { return p.y - q.y; }).forEach(function (o) { o.d(); });
    if (S.light && night()) {
      g.globalCompositeOperation = 'multiply'; g.fillStyle = '#4c5a94'; g.beginPath(); g.rect(0, 0, W, H); var win = [[358, 0, 662, 84], [371, 109, 203, 195], [804, 109, 138, 195], [604, 196, 168, 112]]; win.forEach(function (r) { g.rect(r[0], r[1], r[2], r[3]); }); g.fill('evenodd'); g.fillStyle = '#f2cf9c'; win.forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); });
      g.globalCompositeOperation = 'lighter'; [[290, 605, 210], [1106, 605, 210]].forEach(function (l) { glow(l[0], l[1], l[2], 'rgba(255,186,96,.62)'); });
      [[470, 215], [688, 262], [905, 215]].forEach(function (l) { glow(l[0], l[1], 230, 'rgba(255,205,140,.42)'); }); glow(690, 60, 330, 'rgba(255,205,140,.22)');
      g.globalCompositeOperation = 'source-over';
    }
    dust(dt);
    if (vw / zoom > W) [[0, 170], [W, -170]].forEach(function (e) { var q = g.createLinearGradient(e[0], 0, e[0] + e[1], 0); q.addColorStop(0, '#14120f'); q.addColorStop(1, 'rgba(20,18,15,0)'); g.fillStyle = q; g.fillRect(Math.min(e[0], e[0] + e[1]) - 1, 0, 172, H); });
    if (!busy) S.spots.forEach(function (s) {
      var on = s === near, y = s.mark[1] + (calm ? 0 : Math.sin(T * 2.6 + s.mark[0]) * 3), r = on ? 10 : 7;
      g.save(); g.translate(s.mark[0], y); g.rotate(Math.PI / 4); g.fillStyle = on ? '#3ccfd3' : '#fff'; g.strokeStyle = '#14120f'; g.lineWidth = 2; g.fillRect(-r / 2, -r / 2, r, r); g.strokeRect(-r / 2, -r / 2, r, r); g.restore();
    });
  }

  /* ---- 場景切換 ---- */
  function fade(on, text) { if (text) $('fade-text').textContent = text; $('fade').classList.toggle('off', !on); return new Promise(function (r) { setTimeout(r, calm ? 0 : 400); }); }
  function enter(id, at) {
    busy = true; near = target = marker = null; $('act').hidden = true;
    return fade(true, SCENES[id].name).then(function () { return Promise.all([load(SCENES[id].img + (small ? '-s' : '')), person('hero')]); }).then(function (r) {
      key = id; S = SCENES[id]; S.pic = r[0]; build(); bits = []; lift = 0; at = at || S.start;
      S.cover.forEach(function (c) { var all = c.p[0][0].length ? [].concat.apply([], c.p) : c.p, x = all.map(function (q) { return q[0]; }), y = all.map(function (q) { return q[1]; }); c.box = [Math.min.apply(0, x), Math.min.apply(0, y), Math.max.apply(0, x), Math.min(H, Math.max.apply(0, y))]; });
      people = [hero = new Person('hero', at[0], at[1], at[2])];
      S.npc.forEach(function (n, i) { var p = new Person(n[0], n[1][0][0], n[1][0][1], i); p.stops = n[1]; p.at = 0; p.id = i + 1; people.push(p); });
      (S.staff || []).forEach(function (n) { var p = new Person(n[0], n[1], n[2], n[3]); p.staff = true; people.push(p); });
      $('place').textContent = S.name; document.querySelectorAll('[data-go]').forEach(function (b) { b.setAttribute('aria-current', b.dataset.go === id); });
      aim(-1); busy = false; cv.focus({ preventScroll: true, focusVisible: false }); return fade(false);
    }).catch(function () { $('fade-text').textContent = '圖片沒有載入成功'; var r = $('retry'); r.hidden = false; r.onclick = function () { r.hidden = true; enter(id, at); }; r.focus(); });
  }
  function use(s) {
    target = null; hero.path = []; hero.walk = 0; hero.face(s.mark[0] - hero.x, s.id === 'exit' ? 60 : -60);
    if (s.go) {
      busy = true; $('act').hidden = true;
      var open = s.lift && !calm, t0 = T;
      (open ? new Promise(function (r) { (function f() { lift = Math.min(1, (T - t0) / .7); lift < 1 ? requestAnimationFrame(f) : setTimeout(r, 160); })(); }) : Promise.resolve()).then(function () { enter(s.go[0], s.go.slice(1)); });
    } else if (s.talk) say('店員', ['你好，慢慢看。', '架上的麵包和蛋糕是陳列示意，目前賣的是磅蛋糕，一條 500 元。', '有原味、巧克力、檸檬三種，要看看嗎？'], true);
    else say(s.label, s.say.map(function (x) { return x[1]; }));
  }

  /* ---- 對話 ---- */
  var lines, li, typing, shop, back;
  function say(name, text, face) {
    busy = true; lines = text; li = -1; shop = face; back = document.activeElement; $('act').hidden = true;
    $('talk-name').textContent = name; var f = $('talk-face'); f.hidden = !face; if (face) f.src = 'img/barista-big.webp?v=1';
    $('talk').hidden = false; next();
  }
  function next() {
    if (typing) { clearInterval(typing); typing = 0; $('talk-text').textContent = lines[li]; return; }
    if (++li >= lines.length) return hush();
    var t = lines[li], i = 0, end = li === lines.length - 1, row = $('talk-row'); row.textContent = '';
    function add(label, fn, main) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (main) b.className = 'main'; b.onclick = function (e) { e.stopPropagation(); fn(); }; row.appendChild(b); return b; }
    if (end && shop) { add('先逛逛', hush); add('看磅蛋糕', function () { hush(); cake('plain'); }, true).focus({ focusVisible: false }); } else add(end ? '好' : '繼續', next, true).focus({ focusVisible: false });
    if (calm) { $('talk-text').textContent = t; return; }
    $('talk-text').textContent = ''; typing = setInterval(function () { $('talk-text').textContent = t.slice(0, ++i); if (i >= t.length) { clearInterval(typing); typing = 0; } }, 34);
  }
  function hush() { clearInterval(typing); typing = 0; $('talk').hidden = true; busy = false; cv.focus(); }
  $('talk').onclick = function () { if (!(shop && li === lines.length - 1 && !typing)) next(); };

  /* ---- 磅蛋糕 ---- */
  var CAKE = { plain: ['原味磅蛋糕', '發酵奶油配杏仁粉，最單純的那一條。'], choco: ['巧克力磅蛋糕', '用可可粉做的深色磅蛋糕。'], lemon: ['檸檬磅蛋糕', '檸檬汁和檸檬皮的香氣。'] };
  function cake(k) {
    busy = true; $('act').hidden = true; if ($('shop').hidden) { $('shop').hidden = false; $('shop-close').focus(); }
    $('shop-pic').src = 'img/cake-' + k + '.webp?v=1'; $('shop-pic').alt = CAKE[k][0] + '手繪圖'; $('shop-name').textContent = CAKE[k][0]; $('shop-text').textContent = CAKE[k][1];
    document.querySelectorAll('[data-cake]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cake === k); });
  }
  function shut() { $('shop').hidden = true; busy = false; cv.focus(); }
  document.querySelectorAll('[data-cake]').forEach(function (b) { b.onclick = function () { cake(b.dataset.cake); }; });
  $('shop-close').onclick = shut; $('shop').onclick = function (e) { if (e.target === this) shut(); };
  $('open-shop').onclick = function () { if (!busy) cake('plain'); };
  document.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { if (!busy && b.dataset.go !== key) enter(b.dataset.go); }; });

  /* ---- 操作 ---- */
  function world(e) { return [(e.clientX - vw / 2) / zoom + cam.x, (e.clientY - vh / 2) / zoom + cam.y]; }
  function go(s) { target = s; hero.path = route([hero.x, hero.y], s.at); if (Math.hypot(hero.x - s.at[0], hero.y - s.at[1]) < 14) use(s); }
  function press(e, first) {
    if (busy) return; var p = world(e);
    if (first) {
      var hit = S.spots.filter(function (s) { return Math.hypot(p[0] - s.mark[0], p[1] - s.mark[1]) < 26; })[0] || (!free(p[0], p[1]) && S.spots.filter(function (s) { var h = s.hit; return p[0] > h[0] && p[0] < h[2] && p[1] > h[1] && p[1] < h[3]; })[0]);
      if (hit) { held = false; go(hit); return; }
    }
    target = null; var to = closest(p[0], p[1]); hero.path = route([hero.x, hero.y], to); if (first) marker = { x: to[0], y: to[1], t: T };
  }
  var move = null, moved = 0;
  cv.addEventListener('pointerdown', function (e) { if (e.button) return; cv.focus({ preventScroll: true }); held = true; move = null; try { cv.setPointerCapture(e.pointerId); } catch (_) { } press(e, true); });
  cv.addEventListener('pointermove', function (e) { if (held) move = e; });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { held = false; move = null; }); });
  var MAP = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!$('shop').hidden) shut(); else if (!$('talk').hidden) hush(); return; }
    if (e.key === 'Tab' && busy) { var box = !$('shop').hidden ? $('shop') : !$('talk').hidden ? $('talk') : null; if (box) { var f = box.querySelectorAll('button,a'), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); } } }
    if (document.activeElement !== cv && document.activeElement !== document.body) return;
    if (MAP[e.code]) { keys[e.code] = 1; e.preventDefault(); } else if ((e.key === ' ' || e.key === 'Enter') && near && !busy) { e.preventDefault(); use(near); }
  });
  addEventListener('keyup', function (e) { delete keys[e.code]; }); addEventListener('blur', function () { keys = {}; held = false; });
  $('act').onclick = function () { if (near && !busy) use(near); };
  addEventListener('resize', function () { size(); if (S) aim(-1); });

  function tick(now) {
    requestAnimationFrame(tick); var dt = Math.min(.05, (now - last) / 1000 || 0); last = now; T += dt; if (!S) return;
    if (!busy) {
      var kx = 0, ky = 0; Object.keys(keys).forEach(function (k) { kx += MAP[k][0]; ky += MAP[k][1]; });
      if (kx || ky) {
        target = null; hero.path = []; var L = Math.hypot(kx, ky), st = tall(hero.y) * 1.5 * dt, ax = kx / L * st, ay = ky / L * st * .82;
        if (free(hero.x + ax, hero.y + ay)) { hero.x += ax; hero.y += ay; } else if (free(hero.x + ax, hero.y)) hero.x += ax; else if (free(hero.x, hero.y + ay)) hero.y += ay;
        hero.walk += dt; hero.face(kx, ky);
      } else {
        if (move && now - moved > 120) { moved = now; press(move, false); }
        hero.move(dt, 1.5); if (target && !hero.path.length) use(target);
      }
      if (!busy) {
        var b = null, bd = 62; S.spots.forEach(function (s) { var d = Math.hypot(s.at[0] - hero.x, (s.at[1] - hero.y) * 1.2); if (d < bd) { bd = d; b = s; } });
        if (b !== near) { near = b; var ac = $('act'); ac.hidden = !b; if (b) ac.textContent = b.label; }
      }
      people.forEach(function (p) { if (p.stops) wander(p, dt); });
    }
    aim(dt); draw(dt);
  }
  size(); requestAnimationFrame(tick);
  var first = SCENES[Q.get('s')] ? Q.get('s') : 'out';
  enter(first).then(function () { ['f1', 'f2', 'out'].forEach(function (k) { load(SCENES[k].img + (small ? '-s' : '')).catch(function () { }); }); });
  window.CDWORLD = { get s() { return { key: key, S: S, hero: hero, people: people, busy: busy, near: near, zoom: zoom, cam: cam }; }, free: free, route: route, go: go };
})();
