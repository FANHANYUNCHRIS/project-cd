import numpy as np,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def original():
    for ob in json.loads((root/'now/now.json').read_text(encoding='utf8'))['out']:
        m=ob['mat']
        if not ob['visible'] or m=='green' or not m.isascii():continue
        for t in np.array(ob['pos']).reshape(-1,3,3)+[8,3.8,8]:
            x,y,z=t.mean(0)
            if m=='light' and x>0 or m=='red' and y>1.8:continue
            if m=='stone':i=3 if y>1 else 2
            elif m=='lineW' or m in ('grey','steel') and 6.74<x<9.26 and z>=15:i=2
            elif m=='wall':i=1
            elif x< -1.5 and z<18.65 and m not in ('white','grey') or -3.5<x<-1.5 and 5.9<z<12 and m in ('white','grey'):i=5 if z<12.8 else 6
            elif x>17.4:i=8 if 13.5<z<18.45 else 7
            elif x<-.29 and z>18.7 and m=='white':i=7
            elif z>20.44 and any(-.2<x-b<.5 for b in (1.67,4.17,8,11.83,14.33)) and m in ('white','black','dark'):i=4
            elif m=='red' or m=='black' or any(abs(x-u)<.38 and abs(z-v)<.53 and y<1 for u,v in [(3,5),(15.35,6),(-.2,20.3),(16.3,20.3)]) and m in ('white','steel'):i=9
            elif z<5.31 and (m in ('steel','dark','white') or m=='grey' and .4<x<5.41 and z<5.3):i=3
            else:i=1
            yield f'{i:02}',t
