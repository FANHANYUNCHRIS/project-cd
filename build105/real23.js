/* 二、三樓細緻模型：進那一層才下載，載到之前先看原本的；從外面看時設備用原本的簡單版。
   檔案由分支 claude/f23-real 的 f1-real/preview/site23.py 從 Blender 轉出。燈、會動的門、窗簾、燈牌、樓層燈沿用原本的。 */
window.Real23 = function (T, {kit, shell, inside, walls, garage, cars, on, changed, finishGarage, prepareGarage}) {
    const state = {};
    // Join the 4 mm gaps between slab panels without bridging the drain channels.
    function joinDeck(p) {
        const vertices=[];
        for (let j=0;j<p.length;j+=3) if (Math.abs(p[j+1]+3.8)<.0005 || Math.abs(p[j+1]+3.81)<.0005) vertices.push(j);
        for (const axis of [0,2]) {
            const values=[...new Set(vertices.map(j=>p[j+axis]))].sort((a,b)=>a-b);
            const snap=new Map();
            for (let j=0;j<values.length;) {
                const start=j++;
                while (j<values.length && values[j]-values[start]<.0045) j++;
                const mid=(values[start]+values[j-1])/2;
                for (let i=start;i<j;i++) snap.set(values[i],mid);
            }
            for (const j of vertices) p[j+axis]=snap.get(p[j+axis]);
        }
    }
    async function load(key) {
        const r = await fetch('build105/real/' + key.toLowerCase() + (window.Surface105 ? 'n' : '') + '.bin.gz?v=8'); if (!r.ok) throw Error('模型 ' + r.status);
        const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        const len = new Uint32Array(buf, 0, 1)[0], list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), at = 4 + len;
        const near = new T.Group(), old = [], gone = [], fresh = [], fleet = [[],[],[]], B1 = key === 'B1'; near.name = key + ' 細緻設備';
        const finish=B1 ? finishGarage?.() : null;
        for (const d of list) {
            const q = new Uint16Array(buf, at + d.p, d.nv*3), P = new Float32Array(d.nv*3); for (let i=0;i<P.length;i++) P[i] = q[i]/65535*d.s + d.lo[i%3];
            // 三樓走廊原本的三個櫃子和麵包架改成咖啡豆、麵包、禮盒三個櫃子（kitchen.js）：把模型裡舊的面拿掉
            const I = new (d.w ? Uint32Array : Uint16Array)(buf, at + d.i, d.ni), keep = key !== 'F3' || d.g === 'shell' ? I : I.filter((v, j) => { const a = j - j % 3; for (let q = 0; q < 3; q++) { const p = I[a + q]*3; if (P[p] < -1.32 || P[p] > 1.36 || P[p + 2] < -2.42 || P[p + 2] > -1.82) return true; } return false; });
            const g = new T.BufferGeometry(), m = kit.mat[B1 && d.g === 'shell' && d.m === 'floor' ? 'stone' : d.m] || kit.mat[({fabric:'grey', fabricDark:'matte', ceramic:'white'})[d.m]], out = d.g === 'shell';
            if (finish && d.m==='floor') joinDeck(P);
            g.setAttribute('position', new T.BufferAttribute(P,3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, at + d.n, d.nv*3),3,true));
            if (d.grain !== undefined) g.setAttribute('grain105', new T.BufferAttribute(new Uint8Array(buf, at + d.grain, d.nv*3),3));
            g.setIndex(new T.BufferAttribute(keep,1)); g.computeBoundingSphere();
            if (/^car/.test(d.g)) {
                const parts=fleet[d.g[3]-1];
                if (finish && d.g==='car1' && d.m==='black') {
                    // The black car shares one mesh with its four tires and steering wheel.
                    const paint=[], rubber=[], idx=g.index.array;
                    for (let j=0;j<idx.length;j+=3) {
                        const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3;
                        const x=(P[a]+P[b]+P[c])/3,y=(P[a+1]+P[b+1]+P[c+1])/3,z=(P[a+2]+P[b+2]+P[c+2])/3;
                        const tire=Math.abs(Math.abs(x)-.86)<.108 && (y-.352)**2+Math.min((z+1.36)**2,(z-1.38)**2)<.346**2;
                        const wheel=Math.abs(x+.41)<.16 && Math.abs(y-.864)<.16 && Math.abs(z-.576)<.03;
                        (tire || wheel ? rubber : paint).push(idx[j],idx[j+1],idx[j+2]);
                    }
                    const trim=new T.BufferGeometry();
                    for (const [key,attr] of Object.entries(g.attributes)) trim.setAttribute(key,attr);
                    parts.push([g.setIndex(paint),finish.cars.paint],[trim.setIndex(rubber),finish.cars.black]);
                } else parts.push([g,finish?.cars[d.m] || m]);
                continue;
            }
            const material=finish && d.m==='floor' ? finish.epoxy : out ? (B1 ? garage : walls).get(m) || m : finish?.equipment[d.m] || m;
            const o = new T.Mesh(g, material); o.name = (out ? '細緻外殼-' : '細緻設備-') + d.m; o.receiveShadow = !m.transparent; o.castShadow = o.receiveShadow && !(out && d.m === 'steel');   // 窗框的影子太粗會把地板切成格子，不投影
             if (m.transparent) o.renderOrder = 1;
            if (out) fresh.push(o); else near.add(o);
        }
        if (B1) {        // 停車場沒有另外的室內群組；燈、自動門、出口燈牌留著，號誌的紅燈跟滅火器同一塊所以重畫
            shell.B1.traverse(o => { if (o.isMesh && /^B1-(?!light|green)|^(機車|腳踏車|滅火器|側柱|尾柱|車格線|充電座|格柵|輪胎|工具抽屜)/.test(o.name)) old.push(o); });
            const lamp = new T.Mesh(new T.SphereGeometry(.066, 20, 14), kit.mat.red); lamp.position.set(-2.43, -1.85, -2.36); near.add(lamp, ...fresh);
            if (finish) await prepareGarage(near,fleet);
            cars(fleet); near.position.y = 3.8; shell.B1.add(near);
            state.B1 = {near, old}; changed(key); return;
        }
        // 發光的零件和自助檯牌子留著，其餘換掉
        inside[key].traverse(o => { if (!o.isMesh || o.name === '自助檯牌') return; if (o.name === '二樓牆面線條圖示') gone.push(o); else if (!/^light/.test(o.material.name) && !/light/i.test(o.name)) old.push(o); });
        shell[key].traverse(o => { if (o.isMesh && (/^F[23]-(floor|glass|frost|wall|white|steel|dark|black|mirror)$/.test(o.name) || o.name === '踏階' || o.name === '叫車鈕-black')) gone.push(o); });
        for (const o of gone) o.removeFromParent();
        // 叫車鈕平常的灰箭頭（和 front.js 同位置、同形狀）
        { const tri = new T.Shape([new T.Vector2(-.05,-.035), new T.Vector2(.05,-.035), new T.Vector2(0,.05)]), g = new T.ExtrudeGeometry(tri, {depth:.012, bevelEnabled:false}), up = key === 'F2' ? [[1.25,0],[1.03,1]] : [[1.14,1]];
            for (const [x,z] of [[-5.72,-2.37],[7.32,-4.62]]) for (const [y,down] of up) { const a = new T.Mesh(g, kit.mat.dark); a.position.set(x, y, z); a.rotation.z = down ? Math.PI : 0; a.scale.setScalar(1.35); a.name = '叫車鈕'; shell[key].add(a); } }
        // 樓層群組本身有高度，模型是整棟座標，放進去前先扣掉
        const put = (o, to) => { to.updateWorldMatrix(true, false); o.position.y = -to.matrixWorld.elements[13]; to.add(o); };
        for (const o of fresh) put(o, shell[key]);
        put(near, inside[key]); state[key] = {near, old}; changed(key);
    }
    return {show(room) {
        if (on[room] && !(room in state)) { state[room] = null; load(room).catch(e => console.error('細緻模型沒載到，維持原本的', e)); }
        for (const k in state) if (state[k]) { state[k].near.visible = k === room; for (const o of state[k].old) o.visible = k !== room; }
    }};
};
