/* 一樓櫃檯後的品項螢幕、麵包名牌、二樓自助檯的牌子。字都在 menu.webp（menu-art.cjs 產生），整層只多兩次繪圖。
   名牌只寫品名不寫價錢：陳列的麵包沒有在賣。 */
(() => {
    const NAMES = ['山形吐司','貝果','紅豆麵包','蔥花麵包','肉鬆麵包','鄉村麵包','扭結麵包','法國長棍','奶油捲','磅蛋糕','甜甜圈','肉桂捲','水果丹麥','可頌','菠蘿麵包','請自行取用'];
    if (typeof module !== 'undefined') { module.exports = { NAMES }; return; }
    const W = 2048, H = 512, here = document.currentScript.src;
    window.Menu105 = (T, k, F1, F2) => {
        const tex = new T.TextureLoader().load(new URL('menu.webp' + new URL(here).search, here).href);
        tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
        const card = new T.MeshStandardMaterial({ map: tex, emissive: 0, emissiveMap: tex, roughness: .6 }); card.name = '名牌';
        const menu = k.mat.menu = new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: tex, roughness: .35 }); menu.name = '品項螢幕';
        const sheet = () => {
            const P = [], N = [], U = [];
            return {
                // 平面圖座標 x,z 是中心，y 是中心高；a=0 朝店前、-90 度朝左
                add(x, y, z, w, h, a, [u, v, uw, vh]) {
                    const c = Math.cos(a), s = Math.sin(a), at = (r, t) => { P.push(x - 8 + r*c, y + t, z - 8 - r*s); N.push(s, 0, c); };
                    const l = u/W, q = (u + uw)/W, t = 1 - v/H, b = 1 - (v + vh)/H;
                    at(-w/2, -h/2); at(w/2, -h/2); at(w/2, h/2); at(-w/2, -h/2); at(w/2, h/2); at(-w/2, h/2);
                    U.push(l, b, q, b, q, t, l, b, q, t, l, t);
                },
                done(m, name, to) {
                    const g = new T.BufferGeometry();
                    for (const [key, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(key, new T.Float32BufferAttribute(list, n));
                    const e = new T.Mesh(g, m); e.name = name; e.receiveShadow = m === card; to.add(e); return e;
                }
            };
        };
        const cell = name => { const i = NAMES.indexOf(name); return [i % 8 * 256, 352 + (i >> 3) * 80, 256, 72]; }, Q = Math.PI/2;
        const screen = sheet(); screen.add(8, 2.62, 5.615, 6.8, 6.8*340/W, 0, [0, 0, W, 340]); screen.done(menu, '品項螢幕', F1);
        const tags = sheet(), w = .4, h = w*72/256, level = [.29, .64, .99, 1.34, 1.69];
        ['山形吐司','貝果','紅豆麵包','蔥花麵包','肉鬆麵包'].forEach((n, j) => tags.add(14.01, level[j] - .05, 9.456, w, h, 0, cell(n)));
        ['鄉村麵包','扭結麵包','法國長棍','奶油捲','磅蛋糕'].forEach((n, j) => tags.add(14.974, level[j] - .05, 11.415, w, h, -Q, cell(n)));
        // 桌上的立牌，兩面都有字
        for (const [n, x, z, y] of [['可頌',11.65,11.89,.85],['菠蘿麵包',12.65,11.89,.85],['甜甜圈',11.23,13.385,.75],['肉桂捲',13.03,13.385,.75],['水果丹麥',14.68,13.385,.75]])
            for (const a of [0, Math.PI]) tags.add(x, y + h/2, z + (a ? -.004 : .004), w, h, a, cell(n));
        tags.done(card, '麵包名牌', F1);
        const self = sheet(); self.add(.842, 5.5 + .74, 6.7, .5, .5*72/256, Q, cell('請自行取用')); self.done(card, '自助檯牌', F2);
    };
})();
