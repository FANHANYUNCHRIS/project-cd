/* Q 版手繪店員（擁有者 2026-12-26 給的參考：手繪平面角色放進立體場景）。
   一張圖橫排三格：正面、朝右側面、背面。鏡頭轉到哪邊就換哪一格，朝左時把側面翻過來。 */
window.cafeChibi = ({ T, scene }) => {
    const load = new T.TextureLoader(), up = new T.Vector3(0, 1, 0), at = new T.Vector3(), eye = new T.Vector3(), scale = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ');
    const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const c = dot.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(20,22,30,.42)'); g.addColorStop(0.55, 'rgba(20,22,30,.26)'); g.addColorStop(1, 'rgba(20,22,30,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
    const shade = new T.MeshBasicMaterial({ map: new T.CanvasTexture(dot), transparent: true, depthWrite: false }), disc = new T.PlaneGeometry(1.15, 0.8).rotateX(-Math.PI / 2);
    return function chibi(src, p, tall = 1.9, to = scene) {   // p＝street.js 的人（root、yaw、beat）
        const map = load.load(src, t => { m.userData.wide = t.image.width / 3 / t.image.height; }); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.repeat.set(1 / 3, 1);
        const mat = new T.MeshBasicMaterial({ map, alphaTest: 0.35, side: T.DoubleSide, toneMapped: false }), geo = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), m = new T.Mesh(geo, mat), s = new T.Mesh(disc, shade);
        m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; s.renderOrder = 1; to.add(m, s);
        let was = 0, walk = 0, view = 0;
        m.onBeforeRender = (r, sc, cam) => {
            p.root.getWorldPosition(at); cam.getWorldPosition(eye); const size = p.root.scale.x, dx = eye.x - at.x, dz = eye.z - at.z, side = Math.atan2(dx, dz), a = Math.atan2(Math.sin(p.yaw - side), Math.cos(p.yaw - side)), A = Math.abs(a);
            view = view === 0 ? (A > 1.25 ? 1 : 0) : view === 2 ? (A < 1.95 ? 1 : 2) : A < 1.05 ? 0 : A > 2.2 ? 2 : 1;   // 留一點餘裕，才不會在交界一直閃
            map.offset.x = view / 3; const step = p.beat - was; was = p.beat; walk += ((step > 0.001 ? 1 : 0) - walk) * 0.2;
            const w = Math.sin(p.beat) * walk, h = tall * size * (1 + Math.sin(performance.now() / 620) * 0.006 * (1 - walk)), tilt = Math.atan2(eye.y - at.y, Math.hypot(dx, dz)) * 0.55;
            at.y += Math.abs(w) * 0.07; e.set(-tilt, side, w * 0.075); q.setFromEuler(e); scale.set(h * m.userData.wide * (view === 1 && a < 0 ? -1 : 1), h, 1); m.matrixWorld.compose(at, q, scale); s.position.set(p.root.position.x, p.root.position.y + 0.015, p.root.position.z); s.visible = size > 0.1;
        };
        m.userData.wide = 0.8;
        return m;
    };
};
