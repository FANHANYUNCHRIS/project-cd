"""重新產生 css/icons.css（網站用到的圖示，取代整套 Font Awesome 字型）。

先下載圖示原始檔：在任一暫存資料夾執行
    npm pack @fortawesome/fontawesome-free@6.4.0 && tar xzf fortawesome-fontawesome-free-6.4.0.tgz
再在專案資料夾執行：
    python -X utf8 tools/build_icons.py <解壓出來的 package/svgs 路徑>
要加新圖示，把名稱加進下面 ICONS 對應的分類。
"""
import pathlib, re, sys, urllib.parse

ICONS = {
    'solid': 'check chevron-down chevron-left chevron-right chevron-up circle-question copy envelope eye eye-slash '
             'file-lines paper-plane rotate-left spinner trash triangle-exclamation xmark cheese cookie-bite cube egg '
             'ice-cream layer-group leaf lemon mound mug-hot seedling wheat-awn image cat'.split(),
    'regular': ['calendar'],
    'brands': 'facebook-f instagram line youtube'.split(),
}
base = pathlib.Path(sys.argv[1])
root = pathlib.Path(__file__).resolve().parent.parent
out = ['/* 2026-12-14 取代整套 Font Awesome 字型（約 270 KB）：只留網站用到的圖示，畫成遮罩。',
       '   圖示圖形來自 Font Awesome Free 6.4.0（圖示 CC BY 4.0，https://fontawesome.com/license/free）。',
       '   要加新圖示：見 tools/build_icons.py 的說明。 */',
       '.fa-solid, .fa-regular, .fa-brands { display: inline-block; font-style: normal; font-variant: normal; line-height: 1; }',
       '.fa-solid::before, .fa-regular::before, .fa-brands::before { content: ""; display: inline-block; vertical-align: -0.125em; width: var(--fa-w, 1em); height: 1em; background-color: currentColor; -webkit-mask: var(--fa-i) center / contain no-repeat; mask: var(--fa-i) center / contain no-repeat; }',
       '.fa-spin { animation: fa-spin 2s linear infinite; }',
       '@keyframes fa-spin { to { transform: rotate(360deg); } }',
       '@media (prefers-reduced-motion: reduce) { .fa-spin { animation-duration: 6s; } }']
for style, names in ICONS.items():
    for n in names:
        svg = (base / style / f'{n}.svg').read_text(encoding='utf8')
        w, h = map(int, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())
        d = re.search(r'<path d="([^"]+)"', svg)[1]
        data = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}'><path d='{d}'/></svg>"
        uri = urllib.parse.quote(data, safe=" '=/:.,-")
        sel = f'.fa-{n}' if style == 'solid' else f'.fa-{style}.fa-{n}'
        width = '' if w == h else f' --fa-w: {w / h:.4g}em;'
        out.append(f'{sel} {{ --fa-i: url("data:image/svg+xml,{uri}");{width} }}')
(root / 'css' / 'icons.css').write_text('\n'.join(out) + '\n', encoding='utf8', newline='\n')
print('css/icons.css 已更新')
