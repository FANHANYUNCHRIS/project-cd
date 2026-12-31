/* 園區每一盞燈的位置。park.js 照這份畫燈桿，lamps.js 照這份算亮度，兩邊不會對不上。
   ry：燈臂朝哪邊；scale：燈桿高度倍數；post：要不要畫燈桿（原本就有燈具的不用） */
window.LampSpots105 = function () {
    const D = Math.PI/180, out = [], add = (kind, x, z, ry = 0, scale = 1, power = 1) => out.push({kind, x, z, ry, scale, power});
    const both = (kind, x, z, ry, scale, power) => { add(kind, x, z, ry, scale, power); add(kind, -x, z, -ry, scale, power); };
    const both2 = (x, z, a) => { add('road', x, z, a, 1, 1.5); add('road', 5.2 - x, z, -a, 1, 1.5); };              // 店後右圈，左圈對稱
    const ring = (kind, r, deg, turn = 0, scale = 1, power = 1) => both(kind, r*Math.sin(deg*D), r*Math.cos(deg*D), (deg + turn)*D, scale, power);
    for (const a of [11, 44, 51, 68, 81, 99, 110, 122, 136, 148, 160, 171]) ring('road', 71.6, a, 0, 1, a === 81 || a === 99 ? 1.7 : 1);             // 環道內側，燈臂朝車道
    for (const a of [8.5, 47, 60, 73, 104, 116, 130, 142, 154, 166, 176]) ring('road', a < 10 ? 81 : 80.9, a, 180);      // 環道外側，跟內側錯開
    both('road', 91.5, 4.05, Math.PI, .9); both('road', 91.5, -4.05, 0, .9); both('road', 104, 4.05, Math.PI, .9); both('road', 104, -4.05, 0, .9);
    both('plaza', 4, 71.2, 0, 1, 1.4); both('plaza', 8, 71.2, 0, 1, 1.4); both('plaza', 3.6, 80.6, 0, 1, 1.4); both('plaza', 7.6, 80.6, 0, 1, 1.4);                      // 斑馬線兩頭矮燈，不擋店面
    for (const a of [20, 35]) ring('road', 84.4, a, 180);
    both('road', 84, 6.2, Math.PI);
    for (const a of [21, 28, 35]) ring('road', 66.1, a, 0, 1, 2);                                                       // 內側公車彎，燈桿退到人行道後面
    ring('shelter', 83.35, 28, 180); ring('shelter', 67.9, 28);
    both('road', 53, 29.8, 0); both('road', 63.5, 29.8, 0);                                                        // 停車場出入車道
    for (const z of [11.5, 21.8, 38.5]) both('lot', 36.2, z, Math.PI/2, .9);
    for (const z of [17, 27.5]) both('lot', 47.9, z, -Math.PI/2, .9);
    both('path', 15, 15.2, -Math.PI/2, .84); both('path', 25.6, 15.6, Math.PI, .84); both('path', 25.6, 29, -Math.PI/2, .84); both('path', 25.6, 48.5, -Math.PI/2, .84); both('path', 13.6, 57.5, -Math.PI/2, .84);
    for (const [x, z, a] of [[6.5,-67,-1],[-2.3,-60.5,1]]) add('road', x, z, a*Math.PI/2, 1, 1.6);                 // 後面進出車道
    for (const [x, z, a] of [[14,-50.3,0],[24.6,-47.6,-45],[28.6,-38,-90],[28.6,-27,-90],[17.8,-16.1,180],[7,-34,90],[13.3,-15.4,-90],[13.7,-30.5,-90],[7,-23,90]]) both2(x, z, a*D);      // 左右兩圈單行道、裝卸位
    for (const z of [16.5, 19, 22, 24, 55, 57, 60, 63, 66]) both('low', 3.3, z);                                                       // 中央步道兩側矮燈
    for (let i = 0; i < 16; i++) { const a = 22.5*i + 11.25; add('plaza', 13.3*Math.sin(a*D), 40 + 13.3*Math.cos(a*D)); }
    for (let i = 0; i < 24; i++) add('rim', 7*Math.sin(15*i*D), 40 + 7*Math.cos(15*i*D));
    for (const x of [2.2, 6]) both('door', x, 8.6);                                                                  // 店門口屋簷下
    return out;
};
