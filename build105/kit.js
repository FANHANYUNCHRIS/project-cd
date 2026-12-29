/* 105 新店、新園區共用工具。單位公尺，店中心在原點，+x 右、+z 店前面、+y 上，1 樓地面 y=0。
   const k = Kit105(THREE); const b = k.builder('名字'); b.box(...); const group = b.done();
   同材質的零件會自動合成一個，重複的東西用 b.many，畫面才會順。不要自己 new Mesh，也不要自己做材質。 */
window.Kit105 = function (T) {
    const M = (c, r, m, x) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m || 0 }, x));
    const lit = (c, i) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .5 });
    const mat = {
        white: M(0xf4f5f6, .55), wall: M(0xffffff, .8), floor: M(0xf7f8f9, .35), ceil: M(0xffffff, .9), black: M(0x17181b, .45, .2), matte: M(0x202226, .8), grey: M(0xc4c8ce, .6), dark: M(0x5b6068, .7), steel: M(0xc9ccd1, .3, .8), mirror: M(0xe8ecef, .05, 1),
        glass: M(0xcfe8ee, .05, 0, { transparent: true, opacity: .2, depthWrite: false, side: 2 }), frost: M(0xeaf2f4, .6, 0, { transparent: true, opacity: .72 }), screen: lit(0x1b2a30, .5), light: lit(0xffffff, 1.6), lightCyan: lit(0x3CCFD3, 1), lightWarm: lit(0xffd9a8, 1.6), green: M(0x22915a, .6), red: M(0xd8343a, .5),
        cyan: M(0x3CCFD3, .5), pink: M(0xF5B8C9, .5), kraft: M(0xc79a63, .75), bread: M(0xc98a45, .8), cream: M(0xf6ead2, .7), coffee: M(0x4a2f20, .7),
        asphalt: M(0x55585e, .95), paving: M(0xe9e6df, .9), curb: M(0xcfd1d3, .9), lineW: M(0xffffff, .8), lineY: M(0xe8b92d, .8), stone: M(0x9da1a3, .95), grass: M(0x7fbf5a, 1), grass2: M(0x68ab4d, 1), hedge: M(0x3d7f43, 1), leaf: M(0x4f9a4c, 1), leaf2: M(0x7bb553, 1), leaf3: M(0x2f7049, 1), trunk: M(0x7a6250, 1), soil: M(0x6b5140, 1), flowerP: M(0xf2a9c0, .9), flowerW: M(0xffffff, .9), orange: M(0xf0902f, .8), water: M(0x6fc3d6, .08, .1, { transparent: true, opacity: .82 }), deck: M(0xdfe1e4, .85), blue: M(0x2b66c9, .7)
    };
    mat.footShade = new T.MeshBasicMaterial({color:0x151820, transparent:true, opacity:.14, depthWrite:false});
    // 人物共用材質副本，以每個實例的覆蓋率淡出，保留原尺寸與深度遮擋。
    const fading = new Map();
    function fadeInstances(mesh, cap) {
        const source = mesh.material;
        if (!fading.has(source)) {
            const m = source.clone();
            m.onBeforeCompile = shader => {
                shader.vertexShader = 'attribute float visibility105; varying float alpha105;\n' +
                    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nalpha105 = visibility105;');
                shader.fragmentShader = 'varying float alpha105;\n' +
                    shader.fragmentShader.replace('#include <opaque_fragment>', `
                        if (alpha105 < 1. && fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) >= alpha105) discard;
                        #include <opaque_fragment>`);
            };
            fading.set(source, m);
        }
        mesh.material = fading.get(source);
        mesh.geometry.setAttribute('visibility105', new T.InstancedBufferAttribute(new Float32Array(cap), 1));
    }
    mat.pool = lit(0xfff3dc, 1);
    Object.assign(mat.pool, {opacity:0, transparent:true, depthWrite:false, blending:T.AdditiveBlending});
    mat.pool.onBeforeCompile = s => {
        s.vertexShader = 'varying vec2 poolUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\npoolUV = position.xz;');
        s.fragmentShader = 'varying vec2 poolUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
            'diffuseColor.a *= pow(max(0.,1.-length(poolUV)),2.);\n#include <opaque_fragment>');
    };
    for (const n in mat) mat[n].name = n;
    const cache = {}, O = new T.Object3D(), flat = g => g.index ? g.toNonIndexed() : g;
    const unit = (key, make) => cache[key] || (cache[key] = flat(make()));
    function merged(list) {
        let n = 0; for (const [g] of list) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new T.Vector3(), q = new T.Matrix3(); let i = 0;
        for (const [g, m] of list) { const p = g.attributes.position, a = g.attributes.normal; q.getNormalMatrix(m); for (let j = 0; j < p.count; j++, i += 3) { v.fromBufferAttribute(p, j).applyMatrix4(m); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; v.fromBufferAttribute(a, j).applyMatrix3(q).normalize(); N[i] = v.x; N[i + 1] = v.y; N[i + 2] = v.z; } }
        const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); return G;
    }
    function builder(name) {
        const bins = {}, groundItems = [], group = new T.Group(); group.name = name;
        const put = (m, g, x, y, z, ry, sx, sy, sz, rx, rz) => {
            if (!mat[m]) throw Error(name + '：沒有這個材質 ' + m);
            O.position.set(x, y, z); O.rotation.set(rx || 0, ry || 0, rz || 0); O.scale.set(sx || 1, sy || 1, sz || 1); O.updateMatrix();
            const matrix = O.matrix.clone(); (bins[m] = bins[m] || []).push([g, matrix]);
            // 記錄貼地且有實際面積的底面，交給場景合成每層一個陰影網格。
            g.computeBoundingBox();
            const bb = g.boundingBox, p = new T.Vector3(), corners = [];
            for (const ix of [bb.min.x, bb.max.x]) for (const iz of [bb.min.z, bb.max.z]) {
                p.set(ix, bb.min.y, iz).applyMatrix4(matrix); corners.push([p.x, p.y, p.z]);
            }
            const ys = corners.map(q => q[1]), xs = corners.map(q => q[0]), zs = corners.map(q => q[2]);
            const minY = Math.min(...ys), w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
            if (w >= .18 && d >= .18 && w <= 4.5 && d <= 4.5 && [0, 5.5, 10.2].some(h => Math.abs(minY - h) < .025))
                groundItems.push({x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,y:minY,w,d});
            return b;
        };
        const b = {
            mat, group, groundItems,
            /* 方塊：中心 x,z，底部 y（不是中心高度），寬 w(x) 高 h(y) 深 d(z)，ry 轉向 */
            box: (m, x, y, z, w, h, d, ry) => put(m, unit('box', () => new T.BoxGeometry(1, 1, 1)), x, y + h / 2, z, ry, w, h, d),
            /* 平面圖座標的方塊：x0,z0,x1,z1 是平面圖的 0～16（左後角為 0,0），自動換算成店中心座標 */
            plan: (m, x0, y0, x1, y1, base, h) => b.box(m, (x0 + x1) / 2 - 8, base, (y0 + y1) / 2 - 8, Math.abs(x1 - x0), h, Math.abs(y1 - y0)),
            /* 圓角方塊（俯視圓角 r） */
            round: (m, x, y, z, w, h, d, r, ry) => put(m, unit('rnd' + [w, h, d, r], () => { const s = new T.Shape(), a = w / 2 - r, c = d / 2 - r; s.absarc(a, c, r, 0, Math.PI / 2); s.absarc(-a, c, r, Math.PI / 2, Math.PI); s.absarc(-a, -c, r, Math.PI, Math.PI * 1.5); s.absarc(a, -c, r, Math.PI * 1.5, Math.PI * 2); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return g; }), x, y, z, ry),
            /* 圓柱：底部 y，上半徑可不同 */
            cyl: (m, x, y, z, r, h, r2, seg) => put(m, unit('cyl' + [r, h, r2, seg], () => new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg || 24)), x, y + h / 2, z),
            /* 平放的圓環或圓盤（地面線、噴水池） */
            ring: (m, x, y, z, r0, r1, a0, a1) => put(m, unit('ring' + [r0, r1, a0, a1], () => { const g = new T.RingGeometry(r0, r1, Math.min(96, Math.max(24, Math.ceil(r1 * 16))), 1, a0 || 0, (a1 === undefined ? Math.PI * 2 : a1) - (a0 || 0)); g.rotateX(-Math.PI / 2); return g; }), x, y, z),
            /* 任意形狀的平板：pts=[[x,z],...]，厚 h，頂面在 y+h */
            slab: (m, pts, y, h, holes) => { const V = pts.map(p => new T.Vector2(p[0], -p[1])); if (T.ShapeUtils.isClockWise(V)) V.reverse(); /* 外框要逆時針，開孔內側面才不會反過來變透明 */ const s = new T.Shape(V); for (const q of holes || []) s.holes.push(new T.Path(q.map(p => new T.Vector2(p[0], -p[1])))); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return put(m, flat(g), 0, y, 0); },
            /* 弧形帶子（路、河、步道、籬笆）：圓心 cx,cz，半徑 r0～r1，角度用弧度，0 在 +x、往 +z 轉；厚 h */
            arc: (m, cx, cz, r0, r1, a0, a1, y, h) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r1 / 1.5)), P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + r1 * Math.cos(a), cz + r1 * Math.sin(a)]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; P.push([cx + r0 * Math.cos(a), cz + r0 * Math.sin(a)]); } return b.slab(m, P, y, h); },
            /* 圓管：pts=[[x,y,z],...] */
            geo: (m, g) => put(m, flat(g), 0, 0, 0),                       // 現成的幾何，例如甜甜圈的圓環
            tube: (m, pts, r, straight) => { const V = pts.map(p => new T.Vector3(...p)); if (straight || V.length === 2) { for (let i = 1; i < V.length; i++) { const d = V[i].clone().sub(V[i - 1]), g = new T.CylinderGeometry(r, r, d.length(), 10); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); const c = V[i].clone().add(V[i - 1]).multiplyScalar(.5); put(m, flat(g), c.x, c.y, c.z); } return b; } return put(m, flat(new T.TubeGeometry(new T.CatmullRomCurve3(V), V.length * 8, r, 8)), 0, 0, 0); },
            ball: (m, x, y, z, r, sy) => put(m, unit('ico' + r, () => new T.IcosahedronGeometry(r, 2)), x, y, z, 0, 1, sy || 1, 1),
            /* 重複的東西：draw(b) 在原點畫一個，spots=[[x,y,z,ry,scale],...]。椅子、樹、車一律用這個 */
            many: (label, draw, spots) => { const c = builder(label); draw(c); const g = c.done(); for (const o of g.children.slice()) { const I = new T.InstancedMesh(o.geometry, o.material, spots.length); spots.forEach((s, i) => { O.position.set(s[0], s[1], s[2]); O.rotation.set(0, s[3] || 0, 0); O.scale.setScalar(s[4] || 1); O.updateMatrix(); I.setMatrixAt(i, O.matrix); }); I.name = label; I.castShadow = o.castShadow; I.receiveShadow = true; I.computeBoundingSphere(); group.add(I); }
                if (c.groundItems.length && spots.length) {
                    const x0=Math.min(...c.groundItems.map(v=>v.x-v.w/2)), x1=Math.max(...c.groundItems.map(v=>v.x+v.w/2));
                    const z0=Math.min(...c.groundItems.map(v=>v.z-v.d/2)), z1=Math.max(...c.groundItems.map(v=>v.z+v.d/2));
                    for (const s of spots) { const a=s[3]||0, cs=Math.cos(a), sn=Math.sin(a), cx=s[0]+((x0+x1)/2*cs-(z0+z1)/2*sn)*(s[4]||1), cz=s[2]+((x0+x1)/2*sn+(z0+z1)/2*cs)*(s[4]||1), w=(x1-x0)*(s[4]||1), d=(z1-z0)*(s[4]||1); groundItems.push({x:cx,z:cz,y:s[1],w:Math.abs(w*cs)+Math.abs(d*sn),d:Math.abs(w*sn)+Math.abs(d*cs)}); }
                }
                return b; },
            done: () => { group.userData.groundItems = groundItems; for (const m in bins) { const o = new T.Mesh(merged(bins[m]), mat[m]); o.name = name + '-' + m; o.castShadow = !mat[m].transparent && !/light|line|grass|asphalt|paving/.test(m); o.receiveShadow = true; group.add(o); } return group; }
        };
        return b;
    }
    return { mat, builder, fadeInstances };
};
