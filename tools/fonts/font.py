import re,sys
from fontTools.ttLib import TTFont
R='../../'
import os,shutil
f=TTFont('ls.woff2');h=f['hhea'];o=f['OS/2'];u=f['head'].unitsPerEm
print(u,h.ascent,h.descent,h.lineGap,o.sCapHeight,o.sxHeight,[(a.axisTag,a.minValue,a.maxValue) for a in f['fvar'].axes],'MVAR' in f)
# 行高基準改成跟中文字一樣（字形完全沒動），免得字在按鈕裡往上飄；iPhone 不支援用樣式校正，所以改在檔案裡
a,d=round(u*.98),round(u*.22)
h.ascent=o.sTypoAscender=o.usWinAscent=a; h.descent=o.sTypoDescender=-d; o.usWinDescent=d; h.lineGap=o.sTypoLineGap=0
os.makedirs(R+'fonts',exist_ok=True)
f.flavor='woff2';f.save(R+'fonts/league-spartan.woff2');shutil.copy('OFL.txt',R+'fonts/OFL.txt')
def rw(p,fn):
    s=open(R+p,encoding='utf8',newline='').read(); crlf='\r\n' in s
    s=fn(s.replace('\r\n','\n')); open(R+p,'w',encoding='utf8',newline='').write(s.replace('\n','\r\n') if crlf else s)
n=0
def css(s):
    global n
    def r(m):
        global n
        t=m.group(0)
        if 'Material Symbols' in t or 'Awesome' in t: return t
        k=t.replace("'League Spartan', ",'').replace(", 'League Spartan'",'')
        q=re.search(r"'(?=[A-Z])|-apple-system|\bInter\b|BlinkMac|\bsans-serif",k)
        if not q: return t
        n+=1
        return k[:q.start()]+"'League Spartan', "+k[q.start():]
    s=re.sub(r"(?<![\w-])(?:font|font-family|--font-[\w-]+)\s*:[^;{}]*(?:'|sans-serif|system)[^;{}]*",r,s)
    face="""/* 英文和數字全站用 League Spartan（擁有者 2026-12-23）。這套字沒有中文，中文自動用後面排的字。
   ——、「」、…、· 這些標點留給中文字型。字型檔放自己網站，行高基準已校正（fonts/，OFL 授權） */
@font-face { font-family: 'League Spartan'; font-weight: 100 900; font-display: swap; src: url("../fonts/league-spartan.woff2") format("woff2"); unicode-range: U+0020-007E, U+00A0-00B6, U+00B8-00FF, U+2013, U+2212; }

"""
    s=face+s
    i=s.index('/* ===================== 新版會員卡'); A,B=s[:i],s[i:]
    B=re.sub(r"overflow: hidden; color: #F5F5F7;\n    background: radial.*?\n    box-shadow:.*?\n","overflow: hidden; color: #1D1D1F;\n    background: #FFFFFF; border: 2px solid #C4C4CB; /* 擁有者 2026-12-23：蘋果白，跟其他卡片同一種邊 */\n",B)
    B=re.sub(r"\.mcard::after \{.*\n","",B)
    B=B.replace('fill: #F5F5F7','fill: #1D1D1F').replace('color: #F5F5F7 !important','color: #1D1D1F !important')
    return A+B
rw('css/style.css',css); print('changed',n)
def html(s):
    s=re.sub(r'    <link href="https://fonts.googleapis.com/css2\?family=Cormorant.*\n','',s)
    s=s.replace('20261223-mcard','20261223-spartan')
    return s.replace('    <link rel="stylesheet" href="css/style.css','    <link rel="preload" href="fonts/league-spartan.woff2" as="font" type="font/woff2" crossorigin>\n    <link rel="stylesheet" href="css/style.css',1)
rw('index.html',html)
