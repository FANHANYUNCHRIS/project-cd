/* 一樓細緻模型（v119 起正式使用；手機、平板還沒實測，先用原本的，網址加 ?f1=new 可試。加 ?f1=old 看原本的）。檔案由分支 claude/f1-real 的 f1-real/preview/site.py 從 Blender 轉出。
   外殼、設備用店裡原本的材質，白天晚上、打烊、剖面都跟著原本的規則；商品合成一塊，客人拿走時只收掉那一件的面。
   從建築外面看時設備用原本的簡單版，進一樓才換細的。 */
window.Real105 = async function (T, {kit, shell, inside, walls, show, changed}) {
    const r = await fetch('build105/real/f1' + (window.Surface105 ? 'n' : '') + '.bin.gz?v=8'); if (!r.ok) throw Error('模型 ' + r.status);
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const len = new Uint32Array(buf, 0, 1)[0], list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), at0 = 4 + len;
    const read = d => { const q = new Uint16Array(buf, at0 + d.p, d.nv*3), P = new Float32Array(d.nv*3); for (let i=0;i<P.length;i++) P[i] = q[i]/65535*d.s + d.lo[i%3];
        return {P, N:new Int8Array(buf, at0 + d.n, d.nv*3), I:new (d.w ? Uint32Array : Uint16Array)(buf, at0 + d.i, d.ni), C:d.c === undefined ? null : new Uint8Array(buf, at0 + d.c, d.nv*3)}; };
    const mesh = (P, N, I, m, name) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P,3)); g.setAttribute('normal', new T.BufferAttribute(N,3,true)); g.setIndex(new T.BufferAttribute(I,1)); g.computeBoundingSphere();
        const o = new T.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !m.transparent; if (m.transparent) o.renderOrder = 1; return o; };
    const near = new T.Group(); near.name = '一樓細緻設備';
    // 原本的靜態零件收起來；燈、會動的門、窗簾、螢幕、名牌留著
    // 一樓的金屬踢腳與白色燈槽一直延伸到入口外。建築視角沿用原外殼，剖面才顯示細節。
    const oldIn = [], gone = [], skin = new T.Group();
    skin.name = 'F1 細緻外殼';
    inside.F1.traverse(o => { if (o.isMesh && (/^一樓-/.test(o.name) || ['滅火器','分類桶','洗手用品','夾子架','咖啡機','磨豆機','冷藏展示櫃'].includes(o.name) || /^商品-/.test(o.name))) oldIn.push(o); });
    shell.F1.traverse(o => { if (o.isMesh && (/^F1-(floor|glass|frost|wall|white|steel|dark|black)$/.test(o.name) || ['踏階','入口門框-wall'].includes(o.name))) gone.push(o); });
    // 麵包中島後面的玻璃、白邊和兩支架子拿掉，補貨機器人好放麵包（擁有者 2026-12-31）。面收成一點，頂點數不變，算好的光才對得上
    const bare = (P, I) => { for (let i=0;i<I.length;i+=3) { let top = 0, all = true; for (let k=0;k<3;k++) { const j = I[i+k]*3, y = P[j+1]; top = Math.max(top, y); all = all && P[j] > 2.8 && P[j] < 5.4 && y > .848 && y < 1.4 && P[j+2] > 2.78 && P[j+2] < 3; } if (all && top > .852) I[i+1] = I[i+2] = I[i]; } };
    for (const d of list) if (d.g !== 'goods') { const {P,N,I} = read(d); if (d.g === 'inside') bare(P, I); const m = kit.mat[d.m] || kit.mat[({fabric:'grey', fabricDark:'matte', ceramic:'white'})[d.m]];
        const out = d.g === 'shell';
        if (out) kit.fitStorefront(P,I,d.m,1);
        const o = mesh(P, N, I, out ? walls.get(m) || m : m, (out ? '細緻外殼-' : '細緻設備-') + d.m);
        if (out) kit.joinPanels(o.geometry,d.m,0);
        if (d.grain !== undefined) o.geometry.setAttribute('grain105', new T.BufferAttribute(new Uint8Array(buf, at0 + d.grain, d.nv*3),3));
        (out ? skin : near).add(o); }
    // 名牌往外移，貼在比較厚的層板外面
    const card = inside.F1.getObjectByName('麵包名牌'); if (card) { const p = card.geometry.attributes.position, n = card.geometry.attributes.normal; for (let i=0;i<p.array.length;i++) p.array[i] += n.array[i]*.022; p.needsUpdate = true; }
    // 門口立牌的 Project.CD 金屬筆畫（和 shell.js 同一份）
    { const b = kit.builder('門口立牌字'), at = (u,w) => [3.18+u*.014, .83-w*.018, 7.306];
        ['06 00 20 31 32 23 03','06 02 /03 12 22','12 22 33 35 26 16 05 03 12','10 11 /12 17 08','04 34 33 22 12 03 05 16 36','32 12 03 05 16 36','10 15 26 36 /02 32','05 06','31 20 10 01 05 16 26 35','00 06 26 35 31 20 00']
            .forEach((path,i) => { for (const line of path.split('/')) b.tube('black', line.trim().split(' ').map(([u,w]) => at(i*5+ +u, +w)), .005, true); });
        const g = b.done(); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = walls.get(o.material) || o.material; } }); skin.add(g); }
    // 商品
    const items = inside.F1.userData.goods, types = {}, plan = []; let nv = 0, ni = 0;
    for (const d of list) if (d.g === 'goods') types[d.m] = {...read(d), left:d.at.slice()};
    // 蛋糕十二款直接用 cakes.js 的細版，位置照店裡的
    for (const it of items) { const q = /^蛋糕(\d+)$/.exec(it.name); if (!q) continue; let t = types[it.name];
        if (!t || !t.cake) { const s = window.CakeShape105(T, +q[1], true, true), n = new Int8Array(s.N.length); for (let i=0;i<n.length;i++) n[i] = Math.round(s.N[i]*127); const I = new Uint32Array(s.P.length/3); for (let i=0;i<I.length;i++) I[i] = i; t = types[it.name] = {P:s.P, N:n, C:s.C, I, left:[], cake:true}; }
        t.left.push([it.x, it.y, it.h, 0]); }
    for (const it of items) { const t = types[it.name]; if (!t) continue; let best = -1, bd = .02; t.left.forEach((a,i) => { const e = Math.abs(a[0]-it.x) + Math.abs(a[1]-it.y) + Math.abs(a[2]-it.h); if (e < bd) { bd = e; best = i; } });
        if (best < 0) { console.warn('商品對不到', it.name, it.x, it.y, it.h); continue; } plan.push([it, t, t.left.splice(best,1)[0]]); nv += t.P.length; ni += t.I.length; }
    const P = new Float32Array(nv), N = new Int8Array(nv), C = new Uint8Array(nv), I = new Uint32Array(ni); let v = 0, k = 0;
    const goodsMat = new T.MeshStandardMaterial({color:0xffffff, roughness:.62, vertexColors:true}); goodsMat.name = '細緻商品';
    goodsMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor *= vColor;'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor;'); };
    const ranges = [];
    for (const [it, t, [x,z,h,a]] of plan) { const c = Math.cos(a), s = Math.sin(a), b = v/3;
        for (let i=0;i<t.P.length;i+=3) { const X=t.P[i], Z=t.P[i+2], U=t.N[i], W=t.N[i+2]; P[v]=X*c+Z*s+x-8; P[v+1]=t.P[i+1]+h; P[v+2]=-X*s+Z*c+z-8; N[v]=U*c+W*s; N[v+1]=t.N[i+1]; N[v+2]=-U*s+W*c; C[v]=t.C[i]; C[v+1]=t.C[i+1]; C[v+2]=t.C[i+2]; v+=3; }
        ranges.push([it, k, t.I.length]); for (const i of t.I) I[k++] = i + b; }
    const goods = mesh(P, N, I, goodsMat, '商品-細緻'); goods.geometry.setAttribute('color', new T.BufferAttribute(C,3,true)); goods.userData.full = I.slice();
    near.add(goods);
    for (const [it, from, n] of ranges) { it.parts.push([goods, from, n]); if (it.off) I.fill(0, from, from + n); }
    kit.addStorefront(skin,1,walls);
    shell.F1.add(skin);
    // 包裝台、後檯、收銀螢幕（inside.js 同一份），和原本外帶窗的位置補成整面牆
    { const c = kit.builder('包裝台'); kit.packing(c); kit.backbar(c); kit.register(c); near.add(c.done());
        const w = kit.builder('補牆'); w.plan('wall', 15.6, 6.6, 16, 9.3, .75, 1.85); const g = w.done(); g.traverse(o => { if (o.isMesh) o.material = walls.get(o.material) || o.material; }); skin.add(g); }
    // 叫車鈕平常的灰箭頭（和 front.js 同位置、同形狀）
    { const g = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-.05,-.035), new T.Vector2(.05,-.035), new T.Vector2(0,.05)]), {depth:.012, bevelEnabled:false});
        for (const [x,z] of [[-5.72,-2.366],[7.32,-4.616]]) { const a = new T.Mesh(g, kit.mat.dark); a.position.set(x, 1.14, z); a.scale.setScalar(1.35); a.name = '叫車鈕'; skin.add(a); } }
    inside.F1.add(near);
    const swap = on => {
        near.visible = on;
        skin.visible = on;
        for (const o of gone) o.visible = !skin.visible;
        for (const o of oldIn) o.visible = !on;
    };
    changed({near, goods, goodsMat, swap, old:oldIn});
};
