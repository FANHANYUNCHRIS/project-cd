import re,shutil
p='../../css/style.css'
s=open(p,encoding='utf8',newline='').read();c='\r\n' in s;s=s.replace('\r\n','\n')
n=open('tc.css',encoding='utf8').read()
s,k=re.subn(r"(?:@font-face \{ font-family: 'CD Sans TC';.*\n)+",lambda m:n,s,count=1);print('embedded',k)
open(p,'w',encoding='utf8',newline='').write(s.replace('\n','\r\n') if c else s)
