f=open('v12/draw.py',encoding='utf8').read().replace(".replace('plan3/','v12/')",".replace('plan3/','t5/_')").replace("exec(src)","src=src.replace(\"'打包|桌'\",\"'打包桌|＋電腦'\").replace(\"-7.7,'層架'\",\"-7.7,'補貨架'\"); exec(src)")
f1=open('v12/f1.py',encoding='utf8').read().replace("d.flow([(1.0,.75)","")
i=f1.index("d.flow([(-1.56,1.0) if 0"); j=f1.index("d.flow([(1.8,-.8)",i)
f1=f1[:i]+"d.flow([(.9,.35),(-1.35,.35),(-1.35,-.8)],K); d.t(-.1,.08,'排隊往中間轉，不擋走道',13,K,1); [d.r(x-.13,3.95,x+.13,4.21,K,K,0) for x in(-2.35,2.35)]; "+f1[j:]
open('t5/f1.py','w',encoding='utf8').write(f1)
f=f.replace('v12/f1.py','t5/f1.py').replace("exec(open('v12/","exec(open('t5/")
exec(f)
