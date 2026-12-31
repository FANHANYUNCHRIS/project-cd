"""把人物生成器包成一個檔案（圖片一起包進去），點兩下就能開，不用網路。
用法：python -X utf8 打包.py 輸出.html"""
import base64, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__))
def data(path, mime):
    with open(os.path.join(H, path), 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())
h = open(os.path.join(H, 'index.html'), encoding='utf-8').read()
D = os.path.join('人物', '成品')
files = sorted(f for f in os.listdir(os.path.join(H, D)) if f.endswith(('.webp', '.png')))
assert len(files) > 100 and len(files) % 2 == 0, len(files)
slot = 'var OFFICE_DATA = null;'
assert h.count(slot) == 1, slot
pack = {f: data(os.path.join(D, f), 'image/webp' if f.endswith('webp') else 'image/png') for f in files}
N = os.path.join('人物', '新走路')      # 八格走路，檔名前面加「新走路-」
walk = sorted(f for f in os.listdir(os.path.join(H, N)) if f.endswith('.webp'))
assert len(walk) == 18, len(walk)
pack.update({'新走路-' + f: data(os.path.join(N, f), 'image/webp') for f in walk})
h = h.replace(slot, 'var OFFICE_DATA = ' + json.dumps(pack, ensure_ascii=False) + ';')
link = re.search(r'<link rel="stylesheet" href="fonts\.css\?v=\d+">', h)
assert link
h = h.replace(link[0], '<style>' + open(os.path.join(H, 'fonts.css'), encoding='utf-8').read() + '</style>')
open(sys.argv[1], 'w', encoding='utf-8').write(h)
print('完成', sys.argv[1], round(len(h) / 1024), 'KB')
