"""重新產生首頁「標題明體（Noto Serif TC）」的字型連結。

為什麼：整套中文明體約 1.1 MB，網站其實只用到一百多個字。Google Fonts 的
text= 參數可以只下載指定的字（約 120 KB）。

用法：標題、按鈕標籤這類用明體的文字改了或新增了，把新的字加進
tools/serif-chars.txt，然後在專案資料夾執行：
    python -X utf8 tools/serif_font_link.py
漏加的字不會壞掉，只會用手機內建的明體顯示，看起來字型略不同。
"""
import pathlib, re, urllib.parse

root = pathlib.Path(__file__).resolve().parent.parent
chars = ''.join(sorted(set((root / 'tools' / 'serif-chars.txt').read_text(encoding='utf8').strip())))
ascii_chars = ''.join(chr(i) for i in range(33, 127))
url = ('https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@700;900&display=swap&text='
       + urllib.parse.quote(chars + ascii_chars, safe='')).replace('&', '&amp;')
page = root / 'index.html'
html = page.read_text(encoding='utf8')
html, n = re.subn(r'https://fonts\.googleapis\.com/css2\?family=Noto\+Serif\+TC:[^"]*', url, html)
assert n == 1, f'找到 {n} 個明體連結，預期 1 個'
page.write_text(html, encoding='utf8', newline='')
print(f'已更新：{len(chars)} 個中文字與符號')
