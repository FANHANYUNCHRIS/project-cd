# 切字型檔
平常不用跑：改文案沒收到的字會自動從 `fonts/tc-rest.css` 補。要重切時，在這個資料夾裡：
1. `npm pack @fontsource/line-seed-tw`，解開到 `fz/line-seed-tw/`；Python 裝 `fonttools brotli`。
2. `node used.cjs`（收集各粗細用到的字）→ `python zh.py`（切檔）→ `python em.py`（寫回 style.css）。
`font.py` 是第一次把英文字型檔行高校正、全站換字用的，留作記錄，不要再跑。
