# 房子背面（擁有者 2026-12-25：電梯放在建築外面）：載貨升降梯、載人電梯、逃生樓梯、二樓後走廊。形狀在 shopfront.py 的 rear()
# 重建：blender -b --factory-startup -P tools/blender/rear.py -- cafe/models 2048 64
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shopfront import rear

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
rear(ROOT, 9)
bake_and_export('Rear', OUT, RES, SAMPLES, wall_z=-40)
