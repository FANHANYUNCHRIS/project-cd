from pathlib import Path
import json,numpy as np
root=Path(__file__).resolve().parents[1]
def classify(name,m,x,y,z):
    if name.startswith('shell') or m=='red' or x<3.1 and z<5.1 or x>15 and z>13.5 or 5.61<z<6.3 and x>13.01 or 4.4<z<5.1 and x>14.8 or 15<x and z<5.8:return '14'
    if z<3:return '11' if 7.99<x<11.2 else '10'
    if z<7.8:return '09' if 10.68<x<12.86 and z>5.61 else '10'
    if x<5.4:return '12' if x>1.9 and z<10 else '13'
    if 9.58<x<10.32 and z<8.53:return '10'
    if x<10.35:
        if z>13 or y>2 or z>11.48 and x<6.6:return '02'
        return '01' if 7.1<x<8.6 and z>11 else '03'
    if x<14.38:return '08' if z>12.82 else '07'
    if z>11.48:return '04'
    if 9.7<z<10.61:return '05'
    return '07' if 8.86<z<9.68 else '06'
def original(material=False):
    for o in json.loads((root/'now/now.json').read_text(encoding='utf8'))['out']:
        name,m=o['name'],o['mat']
        if name.startswith(('shell/ceiling','shell/窗簾','shell/外窗','shell/燈牌','inside/自助檯牌')) or m in ('light','lightCyan','lightWarm'):continue
        for t in np.array(o['pos']).reshape(-1,3,3)+[8,-10.2,8]:
            k=classify(name,m,*t.mean(0))
            if k=='01' and t[:,1].max()>2:k='02'
            yield (k,t,m) if material else (k,t)
