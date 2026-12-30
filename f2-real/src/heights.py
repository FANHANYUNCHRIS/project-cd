from pathlib import Path
import json,numpy as np
root=Path(__file__).resolve().parents[1]
read=lambda s:json.loads((root/'now'/s).read_text(encoding='utf8'))
parts=[]
for o in read('built.json')['out']:
    a=np.array(o['pos']).reshape(-1,3)+[8,-5.5,8]
    lo,hi=a.min(0).round(5),a.max(0).round(5)
    parts.append((o['item'],(lo+hi)/2,hi[1],hi-lo))
    assert o['group'] in ('inside','shell','door')
    assert o['mat'] in 'white wall floor black matte grey dark steel mirror glass frost screen light cream cyan coffee red green'.split()
    if o['item']=='12' and o['mat']=='floor' and hi[1]==0:
        assert len(a)<=36
        for l,b,r,t in [(.4,.4,5.4,3.1),(13.55,.65,15.45,2.7),(.48,3.44,2.42,5.2)]:
            assert hi[0]<=l or lo[0]>=r or hi[2]<=b or lo[2]>=t
tests=[]
for p in read('placements.json'):
    name=p['name']
    for prefix,k,y in [('圓背椅','01',.46),('餐桌','02',.75),('圓桌','03',.75),('階梯座','04',.455),('black/0.41','05',.06)]:
        if name.startswith(prefix):tests.append((k,p['x'],p['z'],p['h']+y))
tests.extend([('06',11.3,4.885,.8),('06',11.075,5.915,.9),('06',11.725,5.915,.9),('07',.625,6.7,.9)])
for k,x,z,y in tests:
    assert any(k==j and max(abs(c[0]-x),abs(c[2]-z),abs(h-y))<.0001 for j,c,h,d in parts),(k,x,z,y)
print(len(tests),'seat and work surfaces passed; tile openings and tags passed')
