/* 試放：人物生成器存出來的角色圖（8 方向 × 3 步）代替一樓結帳同事，走位照店裡原本的程式。
   圖：girl.webp，就是人物生成器「存圖」的那一張（每格 432×700，腳底在 690）。 */
(function () {
  var real, SRC = 'lab/cafe-girl/girl.webp?v=2', COLS = 8, ROWS = 3, FOOT = 690 / 700, TALL = 1.72;      // TALL＝整格高度（公尺）
  var GROUND = { 1: 0, 2: 5.5, 3: 10.2, B1: -3.8 }, STEPS = [1, 0, 2, 0];

  function put(T, crew, who, floors) {
    var map = new T.TextureLoader().load(SRC);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    map.repeat.set(1 / COLS, 1 / ROWS);
    var geo = new T.PlaneGeometry(TALL * 432 / 700, TALL).translate(0, TALL * (FOOT - 0.5), 0);
    var girl = new T.Mesh(geo, new T.MeshBasicMaterial({ map: map, transparent: true, alphaTest: 0.3, toneMapped: false }));
    girl.frustumCulled = false;
    girl.matrixAutoUpdate = girl.matrixWorldAutoUpdate = false;

    var dot = document.createElement('canvas');
    dot.width = dot.height = 64;
    var c = dot.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 31);
    g.addColorStop(0, 'rgba(20,22,30,.40)');
    g.addColorStop(1, 'rgba(20,22,30,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    var shade = new T.Mesh(new T.PlaneGeometry(0.72, 0.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(dot), transparent: true, depthWrite: false }));
    crew.root.add(shade, girl);

    Object.defineProperty(who, 'fade', { get: function () { return 0; }, set: function () {} });      // 原本的小人不畫，走位照舊
    var at = new T.Vector3(), eye = new T.Vector3(), one = new T.Vector3(1, 1, 1), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), col = 0;

    girl.onBeforeRender = function (r, s, cam) {
      at.set(who.x - 8, GROUND[who.floor] + 0.012, who.y - 8);
      eye.setFromMatrixPosition(cam.matrixWorld);
      var dx = eye.x - at.x, dz = eye.z - at.z, side = Math.atan2(dx, dz);
      var turn = (who.yaw - side) / (Math.PI / 4);                                  // 0＝面向鏡頭，2＝朝畫面右邊
      var off = turn - col;
      off -= Math.round(off / COLS) * COLS;
      if (Math.abs(off) > 0.6) col = ((Math.round(turn) % COLS) + COLS) % COLS;      // 多留一點才換邊，交界不會閃
      var moving = who.walk > 0.3;
      var row = moving ? STEPS[Math.floor((who.beat / (Math.PI / 2) % 4 + 4) % 4)] : 0;
      map.offset.set(col / COLS, 1 - (row + 1) / ROWS);
      e.set(-Math.atan2(eye.y - at.y, Math.hypot(dx, dz)) * 0.55, side, 0);
      girl.matrixWorld.compose(at, q.setFromEuler(e), one);
      shade.position.copy(at);
    };
    // 哪一層打開才看得到，跟店裡其他人一樣
    var update = crew.update;
    crew.update = function (dt, st) {
      update(dt, st);
      var f = floors[who.floor] || floors['F' + who.floor];
      girl.visible = shade.visible = !who.away && !who.inLift && !!f && f.visible !== false && (st.floor === 'all' || st.floor === who.floor);
    };
    window.cafeGirl = { who: who, mesh: girl };
  }

  // 店裡的人物程式載入時先接手：第一次排位置時記住一樓結帳同事，之後照原本的跑
  Object.defineProperty(window, 'Crew105', {
    configurable: true,
    get: function () { return real && wrapped; },
    set: function (f) { real = f; }
  });
  function wrapped(T, opts) {
    var who = null;
    opts.sample = function (guests, barista, baker, robot, cleaner, rest) { who = rest[1]; delete opts.sample; };
    var crew = real(T, opts);
    if (new URLSearchParams(location.search).has('plain')) return crew;             // 量速度時比較用：不放人物
    if (who) put(T, crew, who, opts.floors);
    return crew;
  }

  addEventListener('load', function () {      // 直接看一樓
    var n = 0, t = setInterval(function () { var b = document.querySelector('[data-floor-to="1"]'); if (window.cafeStarted && b) { clearInterval(t); setTimeout(function () { b.click(); }, 1500); } else if (++n > 60) clearInterval(t); }, 250);
  });
})();
