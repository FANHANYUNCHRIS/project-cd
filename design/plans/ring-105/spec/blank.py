# 1 樓前面清空版：只留後面服務帶和櫃檯。執行：python blank.py（1 樓的底圖取自 plan.py）
s=open('plan.py',encoding='utf-8').read();a=s.index('# ---------- 1F');b=s.index('# ---------- 2F')
F=s[a:b].split('\n');out=[]
for l in F:
    if l.startswith(('# 側牆櫃','p.box(14.95,9.4','p.r(4.3,10.45','p.box(15.0,12.65','p.T(3.2,13.95','p.T(3.2,10.85','p.T(8,11.6','p.l([(8.5,14.1)','p.l([(4.75,9.5)','for x,y,n in((8.5')): continue
    if l.startswith(('for x,t,f in((3.2','for x,t,f in((5.7')): skip=1;continue
    if l.startswith('    p.r(x-.62'): continue
    l=l.replace("櫃檯只放冷藏蛋糕，其他商品都在前面賣場；①進門 ②選商品 ③點餐結帳 ④取餐 ⑤搭電梯。所有商品都不靠玻璃。","只留後面和櫃檯，前面全部清空，等重新安排。").replace("'1 樓　點餐、外帶、買商品'","'1 樓　前面已清空'").replace("p.T(3.45,7.0,'通道',11,GR)","0")
    l=l.replace("(3.9,10.1),(3.6,9.3),(3.45,6.6)","(3.45,7.6),(3.45,6.6)").replace("'1d.svg',LEG","'1e.svg',LEG[1:]")
    out.append(l)
t='\n'.join(out);t=t.replace("p.save('1e","p.T(8,11.5,'空白',40,'#b5b8c0',1);p.T(8,12.4,'櫃檯到大門深 5.4，左右寬 15.2，大約 82 平方公尺（25 坪）',16,'#666')\np.save('1e")
exec(s[:a]+t)
