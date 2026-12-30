from pathlib import Path
import json
import numpy as np
root=Path(__file__).resolve().parents[1]
read=lambda n:json.loads((root/'now'/n).read_text(encoding='utf8'))
objects=[]
for o in read('built.json')['out']:
    v=np.array(o['pos']).reshape(-1,3)+[8,-10.2,8]
    objects.append((o['item'],v.min(0),v.max(0)))
def top(k,x,z,h):
    hits=[b[1] for item,a,b in objects if item==k and abs((a[0]+b[0])/2-x)<.001 and abs((a[2]+b[2])/2-z)<.001]
    assert hits and min(abs(t-h) for t in hits)<.001,(k,x,z,h,hits)
tests=[]
for x,z,levels in [(11.475,1.675,[.2,.65,1.1,1.55]),(12.975,1.675,[.2,.65,1.1,1.55]),(12.35,4.87,[.2,.67,1.14,1.61]),(8.65,5.875,[.28,.72,1.16,1.6]),(9.925,9.45,[.28,.7,1.12,1.54]),(9.925,11.35,[.28,.7,1.12,1.54]),(11.77,5.93,[.14,.54,.98,1.42])]:
    for h in levels:tests.append(('09' if x==11.77 else '03' if x==9.925 else '10',x,z,h))
for key,x,z,h in [('12',3.3,9.05,.745),('12',3.3,8.36,.47),('12',5.08,8.9,.74),('13',3.5,12.75,.435),('13',.75,8.65,.9),('08',12.9,13.975,.44),('03',5.9,10.2,.9),('03',7.9,9.5,.9),('07',12.85,10.2,.9),('07',15.1,9.275,.9),('07',10.8,8.975,.9),('07',10.8,10.3,.9),('07',10.8,11.675,.9),('11',9.875,.725,.8),('10',10.25,4.9,.9),('10',6.1,5.875,.9),('10',9.925,8.225,.9)]:tests.append((key,x,z,h))
for z in [13.175,13.875]:
    for j in range(10):
        tests.append(('08',10.8,z+.272,.167+.165*j))
for x,z in [(3.35,11.46),(4.05,11.46),(4.75,12.3),(4.75,12.95),(4.75,13.6)]:tests.append(('13',x,z,.46))
for args in tests:top(*args)
print(len(tests),'top heights OK')
