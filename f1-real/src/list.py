"""Count the original triangles by group and centroid, and the new instances by job."""
from pathlib import Path
from collections import Counter
import json
root=Path(__file__).resolve().parents[1]
def classify(name,x,y,z):
    kind=name.split('/')[0]
    if kind.startswith('商品'):return 'G'
    if kind.startswith(('燈牌','滅火器')):return '07'
    if kind.startswith(('自動門',)):return '08'
    if kind.startswith(('入口門框','店招','外窗燈框')):return '10'
    if kind=='踏階':return '09'
    if kind=='品項螢幕':return '12'
    if kind=='麵包名牌':return '02' if x>13.8 and z<12 else '13'
    if kind=='冷藏展示櫃':return '05'
    if kind=='夾子架':return '04'
    if kind=='分類桶':return '06'
    if kind.startswith('F1-'):
        if kind in ('F1-steel','F1-floor') and x<=5.42 and z<=3.11 and y>0:return '09'
        if kind in ('F1-glass','F1-frost','F1-light') and not (.46<x<2.44 and 3.4<z<5.21 or 13.5<x<15.5 and .6<z<3):return '10'
        if kind in ('F1-wall','F1-floor','F1-frost'):return '11'
        if kind=='F1-black' and z>15:return '10'
        if kind=='F1-dark' and y>3.3:return '11'
        return '08'
    if '/一樓/' not in name:return '外部'
    if z<3.11:return '06' if x<10.5 else '13'
    if z<5.15:return '13'
    if z<6.7:return '01' if x>13 else '00'
    if z<8.78:return '05' if 7.1<x<11.61 else '03' if x>13 else '00'
    if 10.3<x<10.86 and 11.12<z<11.69 and y>=.75:return '04'
    if z<13.3 and (x<1.1 or x>=13.96):return '02'
    return '00' if z<10 and x<9 else '03'
old=Counter()
for part in json.loads((root/'now/parts.json').read_text(encoding='utf8'))['parts']:
    a=part['positions']
    for i in range(0,len(a),9):
        old[classify(part['name'],*(sum(a[i+j:i+9:3])/3 for j in range(3)))]+=1
stats=json.loads((root/'now/counts.json').read_text(encoding='utf8'))
rows=['| 項次 | 物件 | 舊三角面（分區估計） | 新三角面 | 來源函式 |','|---|---|---:|---:|---|']
for key in sorted(set(stats)|{f'{i:02}' for i in range(13)}):
    label,fn,n=stats.get(key,('沒做','沒做',0))
    rows.append(f'| {key} | {label} | {old[key]:,} | {n:,} | {fn if n else "沒做"} |')
rows.append(f'| 合計 | 一樓 | {sum(old.values())-old["外部"]:,} | {sum(v[2] for v in stats.values()):,} | |')
rows.append(f'\n舊版取 parts.json，排除地坪外景等 {old["外部"]} 面。舊版按材質合批，以名稱及三角形中心分區估算，跨界可能歸入鄰項。新版統計完整模型，含高度 4.6 公尺以上及所有實例。')
table='\n'.join(rows)
(root/'out/三角面.md').write_text(table,encoding='utf8')
print(table)
