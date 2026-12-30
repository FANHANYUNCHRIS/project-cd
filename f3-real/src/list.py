import sys
sys.dont_write_bytecode=True
from groups import *
from collections import Counter
counts=Counter(k for k,t in original())
stats=json.loads((root/'now/counts.json').read_text(encoding='utf8'))
rows=['# 三樓三角面','|項目|原始 → 重建|函式|','|---|---:|---|']
for k,(label,fn,n) in stats.items():rows.append(f'|{k} {label}|{counts[k]} → {n}|{fn}()|')
rows.append(f'|合計|{sum(counts.values())} → {sum(x[2] for x in stats.values())}| |')
rows.append('\n原始合併網格依名稱、材質與空間分區推算，跨區邊界可能有少量歸類誤差。重建逐件計入共用網格的每次使用。')
(root/'out/三角面.md').write_text('\n'.join(rows),encoding='utf8')
