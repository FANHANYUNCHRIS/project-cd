"""Wrap :hover selectors in @media (hover: hover) so touch screens don't get sticky hover.
usage: python hoverguard.py in.css out.css"""
import re, sys
sys.path.insert(0, __file__.rsplit('\\', 1)[0])
src, dst = sys.argv[1:]
css = open(src, encoding='utf-8').read()

def split_top(sel):
    out, depth, cur = [], 0, ''
    for c in sel:
        if c in '([': depth += 1
        elif c in ')]': depth -= 1
        if c == ',' and depth == 0:
            out.append(cur); cur = ''
        else:
            cur += c
    out.append(cur)
    return out

wrapped = 0
def process(text, in_hover_media=False):
    global wrapped
    out = []; i, n = 0, len(text)
    while i < n:
        if text.startswith('/*', i):
            j = text.find('*/', i) + 2; out.append(text[i:j]); i = j; continue
        if text[i].isspace():
            out.append(text[i]); i += 1; continue
        j = i; depth = 0
        while j < n:
            if text.startswith('/*', j):
                j = text.find('*/', j) + 2; continue
            c = text[j]
            if c in '([': depth += 1
            elif c in ')]': depth -= 1
            elif c in '{;' and depth == 0: break
            j += 1
        if j >= n:
            out.append(text[i:]); break
        prelude = text[i:j]
        if text[j] == ';':
            out.append(text[i:j+1]); i = j + 1; continue
        k = j + 1; d = 1
        while k < n and d:
            if text.startswith('/*', k):
                k = text.find('*/', k) + 2; continue
            if text[k] == '{': d += 1
            elif text[k] == '}': d -= 1
            k += 1
        body = text[j+1:k-1]
        p = prelude.strip()
        if p.startswith('@'):
            if re.match(r'@(media|supports|layer|container)\b', p):
                hov = in_hover_media or ('hover' in p and 'hover: none' not in p and 'hover:none' not in p)
                out.append(prelude + '{' + process(body, hov) + '}')
            else:
                out.append(text[i:k])
        else:
            parts = split_top(prelude)
            hp = [x for x in parts if ':hover' in x]
            if hp and not in_hover_media:
                rest = [x for x in parts if ':hover' not in x]
                lead = prelude[:len(prelude) - len(prelude.lstrip())]
                if rest:
                    out.append(lead + ','.join(rest).strip() + ' {' + body + '}\n')
                out.append(lead + '@media (hover: hover) { ' + ','.join(hp).strip() + ' {' + body + '} }')
                wrapped += 1
            else:
                out.append(text[i:k])
        i = k
    return ''.join(out)

res = process(css)
open(dst, 'w', encoding='utf-8').write(res)
print('wrapped', wrapped)
