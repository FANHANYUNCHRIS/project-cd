"""Find & strip CSS selectors whose class/id never appears in any source file.
usage: python deadcss.py <css> <out_css> <src files...>"""
import re, sys

css_path, out_path, *srcs = sys.argv[1:]
css = open(css_path, encoding='utf-8').read()
src = '\n'.join(open(p, encoding='utf-8', errors='ignore').read() for p in srcs)
tokens = set(re.findall(r'[A-Za-z_][\w-]*', src))
dyn_prefixes = set(m for m in re.findall(r'([A-Za-z_][\w-]*-)(?:\$\{|[\'"]\s*\+)', src))

def present(name):
    if name in tokens:
        return True
    for p in dyn_prefixes:
        if name.startswith(p):
            return True
    return False

def split_top(sel, ch=','):
    out, depth, cur = [], 0, ''
    for c in sel:
        if c in '([':
            depth += 1
        elif c in ')]':
            depth -= 1
        if c == ch and depth == 0:
            out.append(cur); cur = ''
        else:
            cur += c
    out.append(cur)
    return out

def strip_parens(sel):
    # remove contents of :not(...), :is(...), :where(...), :has(...) etc. (any-of / negation) -> not required
    res, depth = '', 0
    i = 0
    while i < len(sel):
        c = sel[i]
        if c == '(':
            depth += 1
        elif c == ')':
            depth -= 1
            i += 1
            continue
        if depth == 0:
            res += c
        i += 1
    return res

def strip_attr(sel):
    return re.sub(r'\[[^\]]*\]', '', sel)

def dead(complex_sel):
    s = strip_attr(strip_parens(complex_sel))
    names = re.findall(r'[.#]([A-Za-z_][\w-]*)', s)
    return any(not present(n) for n in names)

removed_sel = 0
removed_rules = 0

def process(text):
    """text = sequence of rules/at-rules; returns cleaned text"""
    global removed_sel, removed_rules
    out = []
    i, n = 0, len(text)
    while i < n:
        # copy comments / whitespace
        if text.startswith('/*', i):
            j = text.find('*/', i) + 2
            out.append(text[i:j]); i = j; continue
        if text[i].isspace():
            out.append(text[i]); i += 1; continue
        # find prelude end ({ or ;)
        j = i; depth = 0
        while j < n:
            if text.startswith('/*', j):
                j = text.find('*/', j) + 2; continue
            c = text[j]
            if c in '([': depth += 1
            elif c in ')]': depth -= 1
            elif c == '{' and depth == 0: break
            elif c == ';' and depth == 0: break
            j += 1
        if j >= n:
            out.append(text[i:]); break
        prelude = text[i:j]
        if text[j] == ';':
            out.append(text[i:j+1]); i = j + 1; continue
        # find matching brace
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
                inner = process(body)
                if inner.strip() == '' or re.fullmatch(r'(\s|/\*.*?\*/)*', inner, re.S):
                    removed_rules += 1
                else:
                    out.append(prelude + '{' + inner + '}')
            else:
                out.append(text[i:k])
        else:
            parts = split_top(prelude)
            keep = [x for x in parts if not dead(x)]
            removed_sel += len(parts) - len(keep)
            if not keep:
                removed_rules += 1
            elif len(keep) == len(parts):
                out.append(text[i:k])
            else:
                # preserve leading whitespace style of first selector
                newp = ','.join(keep).strip()
                lead = prelude[:len(prelude) - len(prelude.lstrip())]
                out.append(lead + newp + ' {' + body + '}')
        i = k
    return ''.join(out)

res = process(css)
res = re.sub(r'\n{3,}', '\n\n', res)
open(out_path, 'w', encoding='utf-8').write(res)
print('selectors removed', removed_sel, 'rules removed', removed_rules, 'bytes', len(css.encode()), '->', len(res.encode()))
