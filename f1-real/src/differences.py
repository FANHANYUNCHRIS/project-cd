"""Summarize every recorded mismatch without changing check.py or its tolerance."""
from collections import Counter
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'out'
notes={
    'F1-glass':'轉角玻璃下段避開麵包架及商品，保留上方玻璃及兩端短邊。',
    '10 ':'窗框壓條與轉角收邊增加的表面。',
    '剖面地坪':'原場景的剖面鋪面延伸到建築外，這次只建一樓。',
    'park-':'原園區地面、草地延伸到店外，不在一樓模型內。',
    'F1-wall':'樓板外緣與牆面切分改變，含 4.6 m 截面以上的大三角形端點。',
    'F1-floor':'樓板分塊、井口及地下側面與舊版三角劃分不同。',
    'F1-steel':'貨梯井前緣原為獨立鋼板，重建併入地坪；另有梯扶手端點取樣差。',
    '踏階':'踏步拆成面板和基座，4.6 m 截面附近納入的三角形不同。',
    '一樓-':'原本的平面水槽、洗手盆換成凹盆，另有磨豆機與咖啡機的曲面差異。',
    '00':'後排水槽內壁、排水和咖啡設備的細部輪廓。',
    '01':'自助檯義式機與磨豆機的細部輪廓。',
    '05':'原本開放的櫃背新增門片、導軌、門框及把手。',
    '06':'洗手盆和衛浴曲面與舊版簡模不同。',
    '09':'樓梯立柱與焊接座、踏步分層及高度截面。',
    '11':'地坪、牆面實體分割改變取樣，含樓板下緣與高牆截面。',
    'cake':'原始擷取有缺貨位置，新版沿用既有滿架蛋糕位置與細模。',
    '禮盒':'原擷取有缺貨位置，沿用既有滿架禮盒與緞帶。',
    '豆袋':'原擷取有缺貨位置，沿用既有滿架豆袋及封邊。',
    '麵包':'沿用既有麵包位置與細模，外輪廓不同。'
}
rows=['# 位置差異','每一列保留檢查器記錄的物件名稱。原因按分區和座標推定。原始模型按材質合批，無法反查到每一個原始零件。','']
for side in ('原有漏格','新增格'):
    names=Counter(line.split('\t')[0] for line in (root/(side+'.txt')).read_text(encoding='utf8').splitlines())
    rows.extend([f'## {side}，共 {sum(names.values())} 格','','| 物件 | 格數 | 判讀 |','|---|---:|---|'])
    for name,n in names.most_common():
        note=next((v for k,v in notes.items() if name.startswith(k)),'需核對座標')
        rows.append(f'| {name} | {n} | {note} |')
    rows.append('')
    print(side,Counter({k:sum(n for name,n in names.items() if name.startswith(k)) for k in notes if any(name.startswith(k) for name in names)}))
(root/'位置差異.md').write_text('\n'.join(rows),encoding='utf8')
