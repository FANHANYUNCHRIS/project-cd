cd "$(dirname "$0")";B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe";F='error:\|Trace\|Error\|tris\|刪\|bake\|差'
python -X utf8 tex.py
for x in "build.py" "cull0" "cull.py" "bake.py -- env" "bake.py -- lm" "dn.py"; do
 if [ "$x" = cull0 ]; then "$B" -b --factory-startup -P quick.py 2>&1|grep "$F"|grep -v HIP; else "$B" -b --factory-startup -P $x 2>&1|grep "$F"|grep -v HIP; fi; done
python -X utf8 pack.py
