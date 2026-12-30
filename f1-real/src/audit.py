"""Run the unmodified checker and keep all mismatches, including their coordinates."""
from contextlib import redirect_stdout
from collections import Counter
from pathlib import Path
import runpy
root=Path(__file__).resolve().parents[1]
with (root/'out/check-result.txt').open('w',encoding='utf8') as f:
    with redirect_stdout(f):d=runpy.run_path(str(root/'src/check.py'))
    with redirect_stdout(f):
        for title,items in [('原有漏格',d['missing']),('新增格',d['extra'])]:
            print(title,Counter(name.split(' ')[0] for _,name in items))
            with (root/f'out/{title}.txt').open('w',encoding='utf8') as detail:
                for (x,y,z),name in items:
                    print(name,*(round(q*d['step'],3) for q in (x,y,z)),sep='\t',file=detail)

