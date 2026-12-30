import json
d=json.load(open('now/now.json',encoding='utf8'));out=[];tops=[]
for o in d['out']:
    if o['mat'] in('screen','') and 'x' in o: pass
    P,N,U=o['pos'],o['nor'],o['uv'];p=[];n=[];u=[]
    if '剖面' in o['name']: continue
    big=o['mat'] in('floor','wall')
    for t in range(len(P)//9):
        a=P[t*9:t*9+9];cx=(a[0]+a[3]+a[6])/3+8;cz=(a[2]+a[5]+a[8])/3+8;cy=(a[1]+a[4]+a[7])/3
        if a[0]==a[3]==a[6] and a[2]==a[5]==a[8] and a[1]==a[4]==a[7]: continue
        if not big and (cx>11.66 or (cz>9 and cy>.05)): continue
        p+=a;n+=N[t*9:t*9+9];u+=U[t*6:t*6+6]
        if '商品' in o['name'] and o['mat'] in('white','pink'): tops.append((cx,cy,cz))
    if p: out.append({**{k:v for k,v in o.items() if k not in('pos','nor','uv','name','b')},'pos':p,'nor':n,'uv':u})
json.dump({'out':out,'lights':d['lights']},open('now/crop.json','w'))
c=[]
for x in(7.85,9.35,10.85):
    for j in range(3):
        for i in range(5):
            for z in(8.22,8.52):
                X=x+(i-2)*.27;y=.335+.28*j
                if sum(abs(a-X)<.13 and abs(b-z)<.13 and y+.08<h<y+.14 for a,h,b in tops)>5:c.append([round(X,3),round(y,3),z,(i+j)%3])
json.dump(c,open('out/cakes.json','w'));print(len(c),[(o['mat'],len(o['pos'])//9) for o in out])
