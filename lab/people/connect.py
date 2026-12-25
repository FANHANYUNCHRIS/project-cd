# 把新的小人物接進咖啡廳：在專案根目錄執行一次 python -X utf8 lab/people/connect.py，再把 boot.js 的 ?v= 加一。擁有者同意才做。
f='cafe/street.js'; t=open(f,encoding='utf-8').read()
a=t.index("    function person(o) {"); b=t.index("        if (o.case) { root.userData.case"); c=t.index("        if (o.pack) part(body"); d=t.index("        const p = { root, body, head, arms, legs, parts };")
t=t[:a]+"    const design = window.cafePeople({ T, low });   // 長相都在 people.js\n    function person(o) {\n        const p = design(o), { root, arms, parts, part, joint } = p;\n"+t[b:c]+t[d+len("        const p = { root, body, head, arms, legs, parts };\n"):]
t=t.replace("apron: '#ff7eb3', pants: '#1d1d1f', hair: '#3a2a22', long: true","collar: '#ffffff', slim: 1, apron: '#ff7eb3', pants: '#1d1d1f', hair: '#3a2a22', bob: 1").replace("person({ shirt: '#ffffff', sleeve: '#ffffff', pants: '#1d1d1f', hair: '#3a2a22', long: true })","person({ shirt: '#ffffff', sleeve: '#ffffff', collar: '#ffffff', slim: 1, pants: '#1d1d1f', hair: '#3a2a22', bob: 1 })")
open(f,'w',encoding='utf-8',newline='\n').write(t)
f='cafe/boot.js'; t=open(f,encoding='utf-8').read(); k='<script src="cafe/street.js'
assert t.count(k)==1 and 'people.js' not in t
open(f,'w',encoding='utf-8',newline='\n').write(t.replace(k,'<script src="cafe/people.js?v=1" defer><\\/script>\n<script src="cafe/chibi.js?v=1" defer><\\/script>\n'+k))
# 兩位店員改用手繪 Q 版
def ed(f,L):
    t=open(f,encoding='utf-8').read()
    for a,b in L:
        assert t.count(a)==1,(f,a[:60]); t=t.replace(a,b)
    open(f,'w',encoding='utf-8',newline='\n').write(t)
ed('cafe/street.js',[("const all = crowd([...guests, baker, porter,","const chibi = window.cafeChibi({ T, scene }); chibi('images/chibi/girl.webp', baker);\n    const all = crowd([...guests, porter,"),("worker, crowd, update,","worker, chibi, crowd, update,")])
ed('cafe/scene.js',[("staff = town.crowd(team, up); up.children.forEach(cast);","staff = town.crowd([], up); up.children.forEach(cast); town.chibi('images/chibi/boy.webp', team[0], 2.05, up);")])
