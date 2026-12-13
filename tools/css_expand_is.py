"""把「最右邊是 :is(甲, 乙, 丙)」的選擇器拆成「甲, 乙, 丙」三條。

為什麼：瀏覽器只能用最右邊的 class／id／標籤名稱快速篩選規則。最右邊是 :is(...)
的規則沒辦法篩，每個元素都要逐條比對，網站在載入和開關彈窗時因此多花時間計算樣式。
拆開後每一條都能被快速篩選。

不改變樣式結果：:is() 的優先權取清單裡最高的那個，拆開後較低的會補上
:not(#x-none)／:not(.x-none)／:not(x-none)（永遠成立的條件），讓優先權一模一樣。
補不平的（例如清單裡一個是 id、另一個是兩個 class）就保留原樣不拆。

用法（專案資料夾）：python -X utf8 tools/css_expand_is.py css/style.css [--loose]
--loose：清單混了 id 和 class 時也拆，優先權可能略高；用了一定要做畫面比對。
"""
import re
import sys

LOOSE = '--loose' in sys.argv
PAD = {0: ':not(#x-none)', 1: ':not(.x-none)', 2: ':not(x-none)'}


def split_top(s, sep=','):
    """Split on sep at paren/bracket depth 0, respecting quotes."""
    out, depth, cur, q = [], 0, '', None
    for ch in s:
        if q:
            cur += ch
            if ch == q:
                q = None
            continue
        if ch in '"\'':
            q = ch
        elif ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == sep and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    out.append(cur)
    return out


def match_paren(s, i):
    depth = 0
    for j in range(i, len(s)):
        if s[j] == '(':
            depth += 1
        elif s[j] == ')':
            depth -= 1
            if depth == 0:
                return j
    raise ValueError(s)


def spec(sel):
    """Specificity (a, b, c) of one complex selector."""
    a = b = c = 0
    i, n = 0, len(sel)
    while i < n:
        ch = sel[i]
        if ch == '#':
            a += 1
            i += 1
            while i < n and (sel[i].isalnum() or sel[i] in '-_\\'):
                i += 1
        elif ch == '.':
            b += 1
            i += 1
            while i < n and (sel[i].isalnum() or sel[i] in '-_\\'):
                i += 1
        elif ch == '[':
            b += 1
            depth = 0
            while i < n:
                if sel[i] == '[':
                    depth += 1
                elif sel[i] == ']':
                    depth -= 1
                    if depth == 0:
                        break
                i += 1
            i += 1
        elif ch == ':':
            if sel.startswith('::', i):
                c += 1
                i += 2
                m = re.match(r'[\w-]+', sel[i:])
                i += m.end() if m else 0
                if i < n and sel[i] == '(':
                    i = match_paren(sel, i) + 1
                continue
            i += 1
            m = re.match(r'[\w-]+', sel[i:])
            name = m.group(0).lower() if m else ''
            i += m.end() if m else 0
            if name in ('before', 'after', 'first-line', 'first-letter'):
                c += 1
                continue
            if i < n and sel[i] == '(':
                j = match_paren(sel, i)
                arg = sel[i + 1:j]
                i = j + 1
                if name == 'where':
                    continue
                if name in ('is', 'not', 'has', 'matches'):
                    best = max((spec(x.strip()) for x in split_top(arg)), default=(0, 0, 0))
                    a, b, c = a + best[0], b + best[1], c + best[2]
                    continue
                if name in ('nth-child', 'nth-last-child') and ' of ' in arg:
                    best = max(spec(x.strip()) for x in split_top(arg.split(' of ', 1)[1]))
                    a, b, c = a + best[0], b + best[1] + 1, c + best[2]
                    continue
            b += 1
        elif ch.isalpha() or ch == '-' or ch == '_':
            m = re.match(r'[\w-]+', sel[i:])
            c += 1
            i += m.end()
        else:
            i += 1
    return (a, b, c)


def last_compound_start(sel):
    """Index where the rightmost compound selector starts."""
    depth, q = 0, None
    for i in range(len(sel) - 1, -1, -1):
        ch = sel[i]
        if ch in ')]':
            depth += 1
        elif ch in '([':
            depth -= 1
        elif depth == 0 and (ch.isspace() or ch in '>+~'):
            return i + 1
    return 0


def expand_selector(sel):
    sel = sel.strip()
    k = last_compound_start(sel)
    prefix, comp = sel[:k], sel[k:]
    m = re.match(r':(is|where)\(', comp)
    if not m:
        return None
    j = match_paren(comp, m.end() - 1)
    args = [x.strip() for x in split_top(comp[m.end():j])]
    # :is(#x-none, .甲) 是拉高優先權用的假選項，拆的時候拿掉（優先權仍以它計算）
    real = [x for x in args if x not in ('#x-none', '.x-none', 'x-none')]
    target = max(spec(x) for x in args)
    rest = comp[j + 1:]
    if len(args) < 2 or any('::' in x or x.startswith(':') or not x for x in real):
        return None
    args = real
    if m.group(1) == 'where':
        # :where adds nothing; the rest of the selector carries the specificity.
        return [prefix + '%s' % x + rest for x in args] if all(spec(x) == (0, 0, 0) for x in args) else None
    out = []
    for x in args:
        s = spec(x)
        diff = [t - v for t, v in zip(target, s)]
        if any(d < 0 for d in diff):
            if not LOOSE:
                return None
            # 補到「不低於」原本的優先權（會略高一點），之後一定要跑畫面比對確認
            k = next(i for i, d in enumerate(diff) if d != 0)
            diff = [0, 0, 0]
            diff[k] = target[k] - s[k]
        pad = ''.join(PAD[i] * d for i, d in enumerate(diff))
        # A complex argument keeps its own combinators; pad its last compound.
        out.append(prefix + x + pad + rest)
    return out


def process(css):
    out, i, n, changed = [], 0, len(css), 0
    stack = []  # track @keyframes nesting
    while i < n:
        if css.startswith('/*', i):
            j = css.index('*/', i) + 2
            out.append(css[i:j])
            i = j
            continue
        if css[i] in '"\'':
            q = css[i]
            j = i + 1
            while css[j] != q:
                j += 2 if css[j] == '\\' else 1
            out.append(css[i:j + 1])
            i = j + 1
            continue
        if css[i] == '}':
            if stack:
                stack.pop()
            out.append('}')
            i += 1
            continue
        # find the next { ; or } to get a prelude
        m = re.compile(r'[{};]|/\*').search(css, i)
        if not m:
            out.append(css[i:])
            break
        if m.group(0) == '/*':
            out.append(css[i:m.start()])
            i = m.start()
            continue
        if m.group(0) in ';}':
            out.append(css[i:m.end() if m.group(0) == ';' else m.start()])
            i = m.end() if m.group(0) == ';' else m.start()
            continue
        prelude = css[i:m.start()]
        body_start = m.end()
        p = prelude.strip()
        in_kf = any(s == 'kf' for s in stack)
        if p.startswith('@'):
            stack.append('kf' if re.match(r'@(-webkit-)?keyframes', p) else 'at')
            out.append(prelude + '{')
            i = body_start
            continue
        stack.append('rule')
        if not in_kf:
            lead = prelude[:len(prelude) - len(prelude.lstrip())]
            trail = prelude[len(prelude.rstrip()):]
            parts, did = [], False
            for s in split_top(p):
                e = expand_selector(s)
                if e:
                    parts.extend(e)
                    did = True
                else:
                    parts.append(s.strip())
            if did:
                changed += 1
                prelude = lead + ', '.join(parts) + trail
        out.append(prelude + '{')
        # copy declarations verbatim up to matching }
        depth, j, q = 1, body_start, None
        while depth:
            ch = css[j]
            if q:
                if ch == '\\':
                    j += 2
                    continue
                if ch == q:
                    q = None
            elif css.startswith('/*', j):
                j = css.index('*/', j) + 2
                continue
            elif ch in '"\'':
                q = ch
            elif ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0:
                    break
            j += 1
        out.append(css[body_start:j] + '}')
        stack.pop()
        i = j + 1
    return ''.join(out), changed


if __name__ == '__main__':
    path = sys.argv[1]
    css = open(path, encoding='utf8').read()
    new, changed = process(css)
    open(path, 'w', encoding='utf8', newline='').write(new)
    print(f'拆開 {changed} 條規則')
