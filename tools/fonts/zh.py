import json,re,glob,os,sys
from concurrent.futures import ProcessPoolExecutor
from fontTools.ttLib import TTFont
from fontTools import subset
R='../../'
SRC='fz/line-seed-tw/package/files/line-seed-tw-chinese-traditional-%s-normal.woff2'
RNG={'400':'400 500','700':'600 800','800':'900'}
def ok(c): return ord(c)>0x7e and not(0xA0<=ord(c)<=0xFF and ord(c)!=0xB7) and ord(c) not in(0x2013,0x2212)
def make(a):
    w,name,chars=a
    o=subset.Options();o.flavor='woff2';o.layout_features=[];o.hinting=False;o.name_IDs=[0,1,2,3,4,5,6,13,14]
    f=TTFont(SRC%w);s=subset.Subsetter(o);s.populate(unicodes=[ord(c) for c in chars]);s.subset(f)
    u=f['head'].unitsPerEm;h=f['hhea'];q=f['OS/2'];A,D=round(u*.98),round(u*.22)
    h.ascent=q.sTypoAscender=q.usWinAscent=A;h.descent=q.sTypoDescender=-D;q.usWinDescent=D;h.lineGap=q.sTypoLineGap=0
    for n in list(f['name'].names):   # 授權規定：改過的檔案不能再叫原名
        if n.nameID in(1,3,4,6): n.string='CDSansTC' if n.nameID==6 else 'CD Sans TC'
    p=f'tc-{w}-{name}.woff2';f.save(R+'fonts/'+p);return w,name,p,chars,os.path.getsize(R+'fonts/'+p)
def rg(cs):
    c=sorted(map(ord,cs));out=[];i=0
    while i<len(c):
        j=i
        while j+1<len(c) and c[j+1]==c[j]+1:j+=1
        out.append(f'U+{c[i]:X}'+(f'-{c[j]:X}' if j>i else ''));i=j+1
    return ', '.join(out)
if __name__=='__main__':
    U=json.load(open('used.json',encoding='utf8'))
    cm=set(map(chr,TTFont(SRC%'400').getBestCmap()))
    F=lambda s:{c for c in s if ok(c) and c in cm}
    site=F(U['all'])
    for g in ['index.html','js/*.js']:
        for p in glob.glob(R+g):
            t=open(p,encoding='utf8').read()
            t=re.sub(r'<!--.*?-->|/\*.*?\*/|(?<!:)//[^\n]*','',t,flags=re.S);site|=F(t)
    big=[]
    for hi in range(0xA4,0xC7):
        for lo in list(range(0x40,0x7f))+list(range(0xa1,0xff)):
            try:c=bytes([hi,lo]).decode('big5')
            except: continue
            if c in cm and ok(c): big.append(c)
    big+=[c for c in '，。、；：？！「」『』（）《》〈〉【】…—～・·％＋／' if c in cm]
    jobs=[]
    for w in RNG:
        a=F(U['main'][w]);b=site-a;r=[c for c in dict.fromkeys(big) if c not in a and c not in b]
        jobs+=[(w,'a',a),(w,'b',b)]+[(w,f'r{i//420+1}',set(r[i:i+420])) for i in range(0,len(r),420)]
    with ProcessPoolExecutor(6) as ex: res=list(ex.map(make,jobs))
    for w,n,p,c,s in res:
        if n in('a','b','r1'):print(w,n,len(c),s//1024,'KB')
    print(len(res),'files',sum(x[4] for x in res)//1024,'KB')
    line=lambda w,n,p,c,pre:f"@font-face {{ font-family: 'CD Sans TC'; font-weight: {RNG[w]}; font-display: swap; src: url(\"{pre}{p}\") format(\"woff2\"); unicode-range: {rg(c)}; }}\n"
    open('tc.css','w',encoding='utf8',newline='').write(''.join(line(w,n,p,c,'../fonts/') for w,n,p,c,z in res if n in 'ab'))
    R2=sorted((x for x in res if x[1] not in 'ab'),key=lambda x:(x[1],x[0]))
    open(R+'fonts/tc-rest.css','w',encoding='utf8',newline='').write('/* 網站原文以外的常用字（例如會員打的名字），用到才下載 */\n'+''.join(line(w,n,p,c,'') for w,n,p,c,z in R2))
