import sys
sys.dont_write_bytecode=True
from groups import *
from collections import Counter
old=Counter(k for k,t in original())
data=json.loads((root/'now/counts.json').read_text(encoding='utf8'))
lines=['# 地下一樓三角面','原始依材質與座標分區，分界附近的面數為估計。原始快照未含員工車。重建按實例計，排除 carview。','|項目|原始|重建|函式|','|---|---:|---:|---|']
for k,(label,fn,n) in data.items():
    lines.append(f"|{k} {label}|{old[k] if k!='10' else '未收錄'}|{n}|{fn}|")
lines.append(f'|合計|{sum(old.values())}|{sum(q[2] for q in data.values())}| |')
cars=Counter()
for ob in json.loads((root/'now/built.json').read_text(encoding='utf8'))['out']:
    if ob['item']=='10':cars[ob['group']]+=len(ob['pos'])//9
lines.extend(['',*(f'- {k}　{v} 面' for k,v in cars.items())])
(root/'out/三角面.md').write_text('\n'.join(lines),encoding='utf8')
