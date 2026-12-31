window.Cakes105 = T => ({
  palette:{
    cream:[0xfff3db,.72], sponge:[0xefbb69,.85], crust:[0xbc6934,.8],
    cocoa:[0x673728,.93], dark:[0x321a1b,.24], berry:[0xcd2036,.39],
    leaf:[0x65963b,.65], lemon:[0xffcd32,.35], blue:[0x302b56,.45],
    violet:[0x7660aa,.23], tea:[0x91ab47,.84], chestnut:[0xb47b50,.65],
    gold:[0xffe491,.42], velvet:[0x981c2d,.88]
  },
  names:'草莓鮮奶油蛋糕 巧克力蛋糕 巴斯克乳酪蛋糕 檸檬塔 水果塔 抹茶瑞士捲 千層蛋糕 蒙布朗 提拉米蘇 藍莓慕斯 紅絲絨蛋糕 歐培拉'.split(' '),
  make(i,fine){
    const groups=new Map(), tau=2*Math.PI, {sin,cos}=Math;
    const count=(a,b)=>fine?a:b;
    function add(color,g){
      if(!groups.has(color)) groups.set(color,[]);
      groups.get(color).push(g.index?g.toNonIndexed():g);
    }
    // CCW outlines in the x-z plane. Each band owns its upper rim.
    function circle(n,r,wave=0){
      return Array.from({length:n},(_,j)=>{
        const a=tau*j/n, d=r*(1+wave*cos(16*a));
        return [d*cos(a),d*sin(a)];
      });
    }
    function polygon(points,k){
      return points.flatMap((p,j)=>Array.from({length:k},(_,l)=>{
        const q=points[(j+1)%points.length], s=points[(j+points.length-1)%points.length];
        const t=k===1?.5:l/k;
        return p.map((v,b)=>v+.065*((1-t)**2*(s[b]-v)+t*t*(q[b]-v)));
      }));
    }
    function solid(path,bands,transform=(x,y,z)=>[x,y,z],loop=false){
      const n=path.length;
      let prev;
      function cap(r,c,top){
        const g=new T.BufferGeometry(),idx=[];
        const center=[0,1,2].map(k=>r.reduce((s,p)=>s+p[k],0)/n);
        r=r.concat([center]);
        for(let j=0;j<n;j++){
          const b=(j+1)%n;
          idx.push(...(top?[n,b,j]:[n,j,b]));
        }
        g.setAttribute('position',new T.Float32BufferAttribute(r.flat(),3));
        g.setIndex(idx);g.computeVertexNormals();add(c,g);
      }
      bands.forEach(([y,r,c],h)=>{
        const ring=path.map(([x,z],j)=>transform(x*r,y,z*r,j,h));
        if(!h){if(!loop)cap(ring,c,false);}
        else {
          const g=new T.BufferGeometry(), idx=[];
          for(let j=0;j<n;j++){
            const b=(j+1)%n;
            idx.push(j,j+n,b,b,j+n,b+n);
          }
          g.setAttribute('position',new T.Float32BufferAttribute(prev.concat(ring).flat(),3));
          g.setIndex(idx);g.computeVertexNormals();
          if(!fine || path.length===3 || path.length===4){
            const flat=g.toNonIndexed();flat.computeVertexNormals();add(c,flat);
          }else add(c,g);
        }
        prev=ring;
        if(!loop && h===bands.length-1) cap(ring,c,true);
      });
    }
    function stack(path,layers,base=0,fn){
      let y=base, first=layers[0][0],last=layers.at(-1)[0];
      const bands=[[base,fine?.978:1,first]];
      if(fine) bands.push([base+1, .995, first],[base+1.8,1,first]);
      for(const [c,d] of layers){
        y+=d;
        if(fine) bands.push([y-d*.35,1,c]);
        bands.push([y,1,c]);
      }
      if(fine) bands.push([y+1,.993,last],[y+1.6,.974,last]);
      solid(path,bands,fn);return y;
    }
    function ball(c,x,y,z,a,b=a,d=a,N=12,M=8,tilt=0,taper=0){
      const g=fine?new T.SphereGeometry(1,N,M):new T.OctahedronGeometry(1);
      const p=g.attributes.position;
      for(let j=0;j<p.count;j++){
        const v=p.getY(j),s=1-taper*v;
        p.setXYZ(j,p.getX(j)*s,v,p.getZ(j)*s);
      }
      g.computeVertexNormals();g.scale(a,b,d);g.rotateZ(tilt);g.translate(x,y,z);add(c,g);
    }
    function cord(c,points,r,steps,sides){
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      const g=new T.TubeGeometry(curve,steps,r,sides,false);
      const idx=[],end=steps*(sides+1);
      for(let j=1;j<sides-1;j++) idx.push(0,j+1,j,end,end+j,end+j+1);
      add(c,g); const caps=g.clone();caps.setIndex(idx);const faces=caps.toNonIndexed();faces.computeVertexNormals();add(c,faces);
    }
    const wedge=polygon([[-99,42],[61,-75],[84,57]],count(9,1));
    const box=(x,z,k)=>polygon([[-x,-z],[x,-z],[x,z],[-x,z]],count(k,1));
    const repeat=(n,...a)=>Array.from({length:n},()=>a).flat();
    function strawberry(x,y,z,r){
      ball('berry',x,y,z,r,r*1.3,r,14,10,-.24,.35);
      for(let j=-1;j<=1;j++) ball('leaf',x+j*r*.49,y-r*.86,z+r*.55,r*.32,r*.54,r*.2,8,5,-j*.85);
    }
    function swirl(x,y,z,r,c='cream'){
      const n=count(20,4);
      solid(circle(n,r,.09),[[0,.83,c],[r*.5,1,c],[r*1.12,.49,c],[r*1.56,.055,c]],
        (u,v,w)=>[x+u*cos(v/r*.43)-w*sin(v/r*.43)+v*v/r*.13,y+v,z+w*cos(v/r*.43)+u*sin(v/r*.43)]);
    }
    function tart(){
      solid(circle(count(64,7),83,.033),[[0,.84,'crust'],[4,.9,'crust'],[29,1,'crust'],[34,.99,'sponge'],[35,.9,'sponge'],[31,.86,'crust'],[32,.81,i===3?'lemon':'cream']]);
    }
    switch(i){
      case 0:
        stack(wedge,[['sponge',31],['cream',23],['sponge',29],['cream',10]]);
        for(let j=0;j<5;j++)ball('berry',-63+j*31,42,43+j*2.55,12,10,5,10,6);
        strawberry(29,116,1,21);swirl(-28,93,23,17);swirl(57,93,31,14);break;
      case 1:
        stack(wedge,[...repeat(3,['cocoa',24],['chestnut',7]),['dark',7]]);
        for(let j=0;j<3;j++){
          const g=new T.CylinderGeometry(24,24,3,3);
          g.rotateX(Math.PI/2);g.rotateZ(.4+j*.63);g.rotateY(.3);
          g.translate(-25+j*36,116+j*3,25-j*14);add('dark',g);
          swirl(-28+j*36,100,32-j*14,12,'cocoa');
        }break;
      case 2:
        solid(circle(count(96,9),79),[[0,.93,'sponge'],[5,.99,'sponge'],[55,1,'sponge'],[65,.99,'crust'],[70,.94,'cocoa'],[69,.84,'dark'],[65,.72,'cocoa'],[64,.57,'crust']]);
        solid(circle(count(80,9),82,.038),[[1,.95,'cream'],[46,1.045,'cream'],[46,1.024,'cream'],[1,.92,'cream'],[1,.95,'cream']],
          (x,y,z,j,h)=>[x,y+(h===1||h===2?5*sin(j*2.36)+3*cos(j*.7):0),z],true);
        break;
      case 3:case 4:
        tart();
        if(i===3){
          for(let j=0;j<5;j++){
            const x=42*cos(j*1.257),z=42*sin(j*1.257);
            solid(circle(count(26,3),20,.1),[[30,.88,'cream'],[41,1,'cream'],[56,.52,'cream'],[64,.24,'sponge'],[71,.04,'crust']],(u,v,w)=>[x+u+(v-30)**2*.006,v,z+w]);
          }
        }else{
          for(let j=0;j<3;j++){
            const a=j*tau/3;
            strawberry(45*cos(a),52,45*sin(a),17);
            ball('leaf',45*cos(a+1),42,45*sin(a+1),19,11,17,12,7);
          }
          for(let j=0;j<4;j++)ball('blue',16*cos(j*1.57),51,16*sin(j*1.57),12);
        }break;
      case 5:{
        stack(circle(count(72,12),61),[['tea',109]],0,(x,y,z)=>[x,61-z,y-55]);
        const pts=Array.from({length:70},(_,j)=>{
          const a=j*.19,r=7+j*.66;return [r*cos(a),61+r*sin(a),fine?56:54];
        });
        cord('cream',pts,6,count(115,23),count(8,3));break;
      }
      case 6:
        stack(wedge,repeat(count(12,5),['sponge',count(3,5)],['cream',count(4,11)]));
        ball('sponge',14,86,4,34,3,20);break;
      case 7:{
        stack(circle(count(32,8),69),[['crust',19],['sponge',8]]);
        ball('chestnut',0,60,0,54,45,54);
        const pts=Array.from({length:181},(_,j)=>{
          const t=j/180,a=t*tau*count(9,3),r=58-45*t**1.6;
          return [r*cos(a),30+77*t,r*sin(a)];
        });
        cord('chestnut',pts,count(5,10),count(165,27),count(7,3));
        ball('cocoa',0,119,0,21,17,19,16,9,0,.24);break;
      }
      case 8:
        stack(box(70,66,9),[...repeat(2,['chestnut',21],['cream',22]),['cocoa',4]]);
        for(let y of [11,54])for(let j=-2;j<=2;j++)ball('sponge',j*26,y,65,12,9,4,10,6);break;
      case 9:
        stack(circle(count(64,12),69),[['crust',9],['cream',51],['violet',16]]);
        for(let j=0;j<7;j++)ball('blue',j?29*cos(j*1.047):0,86+j%2*3,j?29*sin(j*1.047):0,13);
        break;
      case 10:
        stack(wedge,repeat(3,['velvet',24],['cream',10]));
        for(let j=0;j<5;j++){
          swirl(-55+j*28,102,32,11);
          ball('velvet',-53+j*28,113,38,5,5,5,8,6);
        }break;
      case 11:
        stack(box(94,45,6),[...repeat(3,['sponge',10],['cocoa',6],['chestnut',7]),['dark',5]]);
        for(let j=-1;j<=1;j++)ball('gold',j*20,76,j*7,5,3,5);break;
    }
    return Array.from(groups,([c,list])=>{
      const g=new T.BufferGeometry();
      for(const key of ['position','normal']){
        const data=list.flatMap(part=>Array.from(part.attributes[key].array));
        g.setAttribute(key,new T.Float32BufferAttribute(data,3));
      }
      g.scale(.001,.001,.001);return [c,g];
    });
  }
});


/* 一款合成一個幾何，顏色寫在頂點上。byte=true 給細緻商品用（sRGB 位元組），否則給手上、桌上的實例用（線性顏色） */
window.CakeShape105 = (T, i, fine, byte) => {
  const all = window.CakeBox105 || (window.CakeBox105 = window.Cakes105(T)), parts = all.make(i, fine);
  const n = parts.reduce((s, [, g]) => s + g.attributes.position.array.length, 0), P = new Float32Array(n), N = new Float32Array(n), C = byte ? new Uint8Array(n) : new Float32Array(n);
  let at = 0;
  for (const [c, g] of parts) {
    const p = g.attributes.position.array, hex = all.palette[c][0], k = new T.Color(hex), rgb = byte ? [hex >> 16, hex >> 8 & 255, hex & 255] : [k.r, k.g, k.b];
    P.set(p, at); N.set(g.attributes.normal.array, at); for (let j = 0; j < p.length; j++) C[at + j] = rgb[j % 3]; at += p.length;
  }
  return {P, N, C};
};
