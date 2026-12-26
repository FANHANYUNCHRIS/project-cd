"""把人物生成器包成一個檔案（圖片一起包進去），點兩下就能開，不用網路。
用法：python -X utf8 打包.py 輸出.html"""
import base64, os, sys
H = os.path.dirname(os.path.abspath(__file__))
def data(path, mime):
    with open(os.path.join(H, path), 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())
h = open(os.path.join(H, 'index.html'), encoding='utf-8').read()
for old, new in (("'../walk/girl8.webp?v=4'", data('../walk/girl8.webp', 'image/webp')),
                 ("'parts.png?v=1'", data('parts.png', 'image/png'))):
    assert h.count(old) == 1, old
    h = h.replace(old, "'" + new + "'")
link = '<link rel="stylesheet" href="fonts.css?v=1">'
assert h.count(link) == 1, link
h = h.replace(link, '<style>' + open(os.path.join(H, 'fonts.css'), encoding='utf-8').read() + '</style>')
open(sys.argv[1], 'w', encoding='utf-8').write(h)
print('完成', sys.argv[1], round(len(h) / 1024), 'KB')
