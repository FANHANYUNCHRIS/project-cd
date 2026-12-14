"""把樣式檔「去掉註解和多餘空白」，給正式網站用（2026-12-14）。

為什麼：css/style.css 有大量中文說明註解，壓縮後仍約 115 KB，而且要下載完才會出現畫面。
去掉註解與空白後約 46 KB。原始檔不動，說明都保留；只有 GitHub 發布時
（.github/workflows/pages.yml）會在發布用的複本上跑這支程式，所以：
- 平常照舊改 css/style.css，本機預覽看到的就是原始檔。
- 推上 GitHub 後，正式網站自動拿到精簡版。

用法：python -X utf8 tools/css_minify.py 輸入.css [輸出.css]（沒給輸出就覆蓋輸入）
保守做法：只刪註解、把連續空白縮成一個、刪掉 { } ; , 旁邊的空白；字串內容原封不動。
"""
import re
import sys


def minify(css):
    out, i, n = [], 0, len(css)
    buf = []

    def flush():
        if not buf:
            return
        s = re.sub(r'\s+', ' ', ''.join(buf))
        s = re.sub(r'\s*([{};,])\s*', r'\1', s).replace(';}', '}')
        out.append(s)
        buf.clear()

    while i < n:
        ch = css[i]
        if css.startswith('/*', i):
            j = css.find('*/', i + 2)
            i = n if j < 0 else j + 2
            buf.append(' ')
            continue
        if ch in '"\'':
            flush()
            j = i + 1
            while j < n and css[j] != ch:
                j += 2 if css[j] == '\\' else 1
            out.append(css[i:j + 1])
            i = j + 1
            continue
        buf.append(ch)
        i += 1
    flush()
    return ''.join(out).strip() + '\n'


if __name__ == '__main__':
    src = sys.argv[1]
    dst = sys.argv[2] if len(sys.argv) > 2 else src
    text = open(src, encoding='utf8').read()
    small = minify(text)
    open(dst, 'w', encoding='utf8', newline='\n').write(small)
    print(f'{src}: {len(text.encode()) // 1024} KB -> {len(small.encode()) // 1024} KB')
