/* 全景專用。山路仍在舊座標建造，整組搬到園區中心。 */
window.World105 = async function (T, scene, kit, live = false, calm = true) {
    const root = new T.Group();
    scene.add(root); // 先掛入待建群組；中途失敗時呼叫端可完整清理。
    // 首頁沿用舊山路的柔光貼圖，以免夜間光點變成方塊。
    const glow = {map:null};
    if (live) {
        const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const g = halo.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.25, 0.72], [0.55, 0.28], [0.8, 0.07], [1, 0]].forEach(([k, a]) => r.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
        glow.map = new T.CanvasTexture(halo);
    }
    const alps = window.cafeAlps({
        T, scene: root, small: true, calm,
        pole: kit.mat.steel, bulb: kit.mat.light, glow
    });
    root.position.z = -alps.CIRCLE.z;
    await alps.prep();
    const hill = root.children[0].children[0];
    // 舊地形的河槽比新河床深，將外岸附近的網格接到護岸下方。
    const p = hill.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i) + root.position.z;
        const r = Math.hypot(x, z);
        if (r < 99) {
            const t = T.MathUtils.smoothstep(r, 95, 99);
            // 十二點方向的潭口保留低於水面的溪床，避免草地橫切瀑布。
            const inlet = z < -88 && Math.abs(x) < kit.inlet(z) + .5;
            const y = inlet ? Math.min(-.45, p.getY(i)) : T.MathUtils.lerp(-.04, p.getY(i), t);
            p.setY(i, Math.abs(z) < 6 ? Math.min(-.04, y) : y);
        }
    }
    hill.geometry.computeVertexNormals();

    // 合批後的山體、溪流與設施共用舊網格，按平移後的位置裁出新園區。
    const clipped = new Set();
    alps.show(true);
    alps.hideRace();
    alps.run(0, false, new T.Color('#ffffff'), 0, 0);
    root.updateMatrixWorld(true);
    root.traverse(o => {
        if (!live && (o.isPoints || o.isLine)) o.visible = false;
        // 舊店光點隨舊店移除，山路燈只保留園區外的小光暈。
        if (live && o.isPoints && o.material.map === glow.map && o.material.color.getHex() === 0xffdca8) {
            o.geometry.setDrawRange(0, 0);
        }
        if (live && o.isPoints && o.material.color.getHex() === 0xffb85c) {
            const a = o.geometry.attributes.position, keep = [];
            for (let i=0; i<a.count; i++) {
                if (Math.hypot(a.getX(i), a.getZ(i)+root.position.z) >= 93) keep.push(i);
            }
            o.geometry.setIndex(keep);
            o.material.size *= .38;
            o.material.opacity *= .38;
        }
        // 水霧和螢火蟲每格會移動，依當下的世界座標裁掉園區內的點。
        if (live && o.isPoints && o.userData.seed && [0xeefcff,0xfffbe6].includes(o.material.color.getHex())) {
            o.material.onBeforeCompile = shader => {
                shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
                    '#include <project_vertex>\nif(length((modelMatrix*vec4(transformed,1.)).xz)<93.) gl_Position=vec4(2.,2.,2.,1.);');
            };
        }
        if (!o.isMesh) return;
        o.castShadow = false;
        if (o.isInstancedMesh) {
            const m = new T.Matrix4(), v = new T.Vector3();
            const color = new T.Color();
            let n = 0;
            for (let i = 0; i < o.count; i++) {
                o.getMatrixAt(i, m);
                v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
                if (Math.hypot(v.x, v.z) < 93 || (Math.abs(v.x) < 111 && Math.abs(v.z) < 5)) continue;
                if (n !== i) {
                    o.setMatrixAt(n, m);
                    if (o.instanceColor) { o.getColorAt(i, color); o.setColorAt(n, color); }
                }
                n++;
            }
            o.count = n;
            o.instanceMatrix.needsUpdate = true;
            if (o.instanceColor) o.instanceColor.needsUpdate = true;
            return;
        }
        const mat = o.material;
        // 園區也使用這兩種材質，不能把遠山的裁切套到園區設施。
        if (mat===kit.mat.steel || mat===kit.mat.light || clipped.has(mat)) return;
        clipped.add(mat);
        const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
        mat.customProgramCacheKey = () => key + '-park105';
        mat.onBeforeCompile = function (s, renderer) {
            compile.call(this, s, renderer);
            const varying = 'varying vec2 parkXZ;\n';
            s.vertexShader = varying + s.vertexShader.replace('#include <project_vertex>',
                '#include <project_vertex>\nparkXZ = (modelMatrix * vec4(transformed, 1.)).xz;');
            s.fragmentShader = varying + s.fragmentShader.replace('#include <clipping_planes_fragment>',
                '#include <clipping_planes_fragment>\nif (length(parkXZ) < 91.48) discard;' +
                (o.geometry.attributes.aRun ? '\nif (parkXZ.y < 0. && parkXZ.y > -98.9 + .35*sin(parkXZ.x*2.3) + .2*sin(parkXZ.x*5.1+1.)) discard;' : ''));
        };
    });
    if (!live) root.traverse(o => { if (o.isPoints) o.visible = false; });   // 飄浮光點沒有貼圖會變成白方塊，預覽先關
    return {root, alps};
};
