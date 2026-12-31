// 一張線性亮度的店內反射圖。+Z 是店面，窗框和暗牆保留金屬輪廓。
window.Studio105 = function(T,renderer) {
    const room = new T.Scene(), plane = new T.PlaneGeometry(), materials = new Map();
    room.background = new T.Color(.12,.13,.15);
    function panel(x,y,z,w,h,level,axis) {
        if (!materials.has(level)) materials.set(level,new T.MeshBasicMaterial({
            color:new T.Color(level,level,level),side:T.DoubleSide,toneMapped:false
        }));
        const p = new T.Mesh(plane,materials.get(level));
        p.position.set(x,y,z);
        if (axis==='x') p.rotation.y=Math.PI/2;
        if (axis==='y') p.rotation.x=Math.PI/2;
        p.scale.set(w,h,1);
        room.add(p);
    }
    panel(0,4,0,16,16,.51,'y');
    panel(0,-2,0,16,16,.16,'y');
    for (const z of [-5,-1,3,6]) panel(0,3.95,z,12,.52,1,'y');
    panel(0,1,8,14,5.8,.98);
    for (const x of [-5,-1.7,1.7,5]) panel(x,1,7.94,.35,6,.035);
    for (const sign of [-1,1]) {
        panel(sign*8,1,1,10,5,.84,'x');
        panel(sign*7.94,1,2,.55,6,.045,'x');
        panel(sign*4,1,-8,3,5,.42);
    }
    // 從店門往內看時，地面反射後排工作燈。
    panel(0,2.7,-7.9,11,.6,.96);
    const gen = new T.PMREMGenerator(renderer);
    let target;
    try { target=gen.fromScene(room,0,.1,32); }
    finally {
        gen.dispose();
        plane.dispose();
        for (const m of materials.values()) m.dispose();
    }
    const intensity={value:1};
    return {texture:target.texture,intensity,
        set({day,lamp}) { intensity.value=day+(1-day)*(lamp > 0 ? .6 : .12); },
        dispose(){target.dispose();}
    };
};
