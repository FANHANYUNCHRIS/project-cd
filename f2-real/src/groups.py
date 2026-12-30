from pathlib import Path
import json,numpy as np
root=Path(__file__).resolve().parents[1]
def classify(name,m,x,y,z):
    if name.startswith('shell'):
        if '踏階' in name or (m=='floor' and y>1) or (m=='steel' and z<3.1 and x<5.6):return '10'
        if m=='glass' and z>13.18 and z<13.22 and y<2.7 and (3.08<=x<=4.62 or 11.38<=x<=12.92):return '11'
        if m=='glass' and .47<x<2.43 and 3.43<z<5.11:return '11'
        if m=='wall' and .4<=z<=3.1 and any(a<=x<=b for a,b in [(6.8,7.05),(9.15,9.6),(10.65,10.75),(11.8,11.9),(13.2,13.4)]):return '08'
        if m in ('steel','white','mirror','black') or '自動門' in name or m=='dark' and z>.5:return '11'
        return '12'
    if '圓背椅' in name:return '01'
    if '線條' in name:return '12'
    if z<3:return '09' if 11.89<x<12.25 and z>1.3 else '08'
    if 2.65<x<3.1 and z<5 or 10.24<x<10.57 and 5.59<z<5.82:return '10'
    if x<1 and z<7.6:return '07'
    if z<7.8:return '04' if x<10.2 and z>5.61 else '06'
    if z>13.3 and z<13.86 and (x<3 or x>13):return '05'
    if 9.35<z<12.25 and 4<x<12 or 7.45<x<8.55 and z>13.3:return '02'
    return '03'
def original():
    for o in json.loads((root/'now/now.json').read_text(encoding='utf8'))['out']:
        name,m=o['name'],o['mat']
        if name.startswith(('shell/ceiling','shell/窗簾','shell/外窗','shell/燈牌','inside/自助檯牌')) or m in ('light','lightCyan'):continue
        for t in np.array(o['pos']).reshape(-1,3,3)+[8,-5.5,8]:
            k=classify(name,m,*t.mean(0))
            if m=='wall' and name.startswith('shell'):
                x,y,z=t.T
                k='08' if z.min()>=.4-1e-5 and z.max()<=3.10001 and y.min()>=0 and any(x.min()>=a-1e-5 and x.max()<=b+1e-5 for a,b in [(6.8,7.05),(9.15,9.6),(10.65,10.75),(11.8,11.9),(13.2,13.4)]) else '12'
            yield k,t
