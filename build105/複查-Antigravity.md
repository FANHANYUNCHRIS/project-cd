# 105 複查報告（Antigravity，乙段：只看不改）

以下對照舊版 `cafe/scene.js`（及配對的 `cafe/style.css`、`cafe/site.js`、`cafe/mountain.js`），複查 `cafe/scene105.js`、`cafe/app.js`、`cafe/boot.js`、`build105/world.js`，共 12 點，依重要性由高到低排列（本次為純靜態讀碼複查，未執行指令與瀏覽器實測）：

---

### 1. `?new=1` 拔掉會員與購物車腳本導致完全無法買東西，且 `PLACE` 樓層對照漏了聖誕公告
- **檔案與行號**：`cafe/app.js` 第 4、5、27、88–93、173–179 行（對照 `cafe/site.js` 第 13、66 行）
- **問題**：
  1. `preview105`（`?new=1`）把 `./index.html` 的 Firebase、`js/firebase-config.js`、`js/member.js`、`js/demo-login.js` 全部拿掉後塞進 `$('#site').srcdoc`，接著又呼叫 `Site.start()` 設定 `frame.src = './?inner=1...'`。依瀏覽器規範，`iframe` 同時有 `srcdoc` 與 `src` 時永遠以 `srcdoc` 為準，因此 `w.addItemToCart` 不存在、`Site.member()` 恆為 `false`（連加 `&demo=1` 示範下單也失效），按「加入購物車」、右上角購物車或會員全部卡在「場景預覽未連線」，客人完全無法買東西或測結帳。
  2. 第 27 行 `if (preview105) Object.assign(PLACE, { roast: 5, recipe: 5, blind: 5, news: 5, flavors: 5 })` 漏了 `christmas: 5`（第 5 行仍是 `2`）：點「公告」在 3 樓，點「祝大家聖誕節快樂」卻跳去 2 樓座位區，按返回又跳回 3 樓；且未來拿掉 `?new=1` 正式上線時若沒把第 27 行寫回第 5 行 `PLACE`，這些卡片會全部退回 2 樓。
- **怎麼改**：拿掉 `srcdoc` 拔腳本的做法，直接走 `Site.start()`（若要支援無外網環境預覽，也至少保留 `demo-login.js` 或只在 `Site.onData(null)` 失敗時才降級）；第 27 行補上 `christmas: 5`，正式切換 105 時直接合併進第 5 行 `PLACE` 並移除 `broken()` 的 `preview105` 特例。

---

### 2. 三張卡片（盲測／出貨／客服與 LINE）完全打不開、缺 `#pins` 鍵盤導覽、點蛋糕櫃不會換口味、聚焦物被小卡擋住
- **檔案與行號**：`cafe/scene105.js` 第 3、7、200–214、284–295 行（對照 `cafe/scene.js` 第 19–25、433–442、509、535–542、768、786–794 行）
- **問題**：
  1. `zones` 沒有 `blind`（盲測）、`ship`（出貨）、`service`（客服，內含 `#line`「用 LINE 問問題」按鈕），主選單與其他小卡也沒有連過去的按鈕，這 3 張卡在 3D 畫面**完全無法打開**。
  2. 1 樓左櫃 `product` 沒有像舊版分成三格呼叫 `window.cafePick(0..2)`，第 295 行 `flavor(i, zoom)` 也忽略口味編號 `i`；1 樓右側外帶禮盒檯（`inside.js` 第 204–205 行，`x=13.85, z=8.375`）與外帶飲料吧（`x=14.2, z=5.96`）也沒有點擊區。
  3. `#pins` 完全沒塞入 `.pin` 按鈕（只在 `fail()` 清空），用鍵盤 `Tab` 無法選取店內任何區域或樓層入口。
  4. `focus(k)` 把 `target` 對在物件正中心，未如舊版做畫面下移（`drop`／`setViewOffset`），置中小卡打開時主角剛好被卡片整塊蓋住；而且開了不在 `boxes[floor]` 的卡（例如 `news`、`help`、`cart`）也會把 `focused` 設成 `true`，關卡時無故觸發 `reset()`。
- **怎麼改**：在 `zones[5]` 依 3 樓位置補上 `blind`、`ship`、`service`，在 `zones[1]` 補上右側禮盒檯 `gifts` 與外帶飲料吧 `beans`，並將左櫃 `product` 分三格對應 `cafePick(0..2)`；比照 `scene.js` 為各區域建立 `#pins` 按鈕並隨樓層與投影更新；`focus(k)` 只在有對準物件時設 `focused = true`，並搭配 `camera.setViewOffset` 把聚焦物移到小卡下方。

---

### 3. 漏接操作：卡片或導覽列開著時不能轉／移／縮放、中鍵點兩下不會回正、左鍵不能拖曳轉、開卡時鍵盤方向鍵失效
- **檔案與行號**：`cafe/scene105.js` 第 244–271 行、`cafe/boot.js` 第 82 行、`cafe/app.js` 第 38、59–64 行（對照 `cafe/scene.js` 第 475、479–488、506–525 行）
- **問題**：
  1. **卡片開著時／移到介面上時**：事件只綁在 `stage`，漏了舊版 `window` capture 轉發與 `#site` iframe 內指標轉發（擁有者指定滑鼠在導覽列、按鈕、卡片、說明牌上右鍵一樣能轉、按住滾輪一樣能移動）。現在只要中間開著卡片或購物車／會員 iframe，游標在卡片與導覽列上按右鍵會跳瀏覽器選單、按中鍵會觸發瀏覽器自動捲動，滾輪在 `.top／.corner／.online` 及不需捲動的 `.deck／.sheet` 卡片上也不能縮放。
  2. **中鍵（滾輪按兩下回正）**：`boot.js` 第 82 行操作說明寫「回正：連按兩下滑鼠滾輪」，但 `scene105.js` 第 266 行 `if (!p || p.moved || p.button !== 0) return;` 把中鍵（`button === 1`）直接擋掉，連按兩下滾輪完全沒反應。
  3. **左鍵**：第 260 行只接右鍵與觸控旋轉，漏了舊版滑鼠左鍵拖曳旋轉與 Mac `Ctrl + 左鍵` 旋轉；第 268 行左鍵雙擊回正只寫 `key !== 'lid'` 沒寫 `!key`，第一下點空白、350ms 內第二下點到商品會誤觸回正並把卡片關掉。
  4. **鍵盤（卡片開著時）**：`openPanel(k)`（`app.js` 第 38 行）會把焦點移到卡片內的 `#h-k`，而第 60 行寫 `e.target.closest('.panel')` 就直接 `return`，導致任何小卡開著時，鍵盤上下左右旋轉與 `+ / -` 縮放全部失效。
- **怎麼改**：補回非輸入框（排除 `input,textarea,select,[contenteditable=true]`）的 `window` capture 右鍵／中鍵轉發、`iframe#site` 指標轉發與介面滾輪縮放轉發；`pointerup` 接 `p.button === 1` 雙擊（700ms 內）執行 `reset()`，左鍵雙擊限定 `!key`；`pointermove` 補回 `p.button === 0`（超過移動門檻轉鏡頭、放開不當點擊）與 `e.ctrlKey`；`app.js` 第 60 行改為只排除輸入框、`[role=tab]` 的左右鍵，以及真正可上下捲動面板的上下鍵。

---

### 4. 兩指觸控收尾會甩鏡頭、滾輪跨樓層易來回跳、平移無邊界、`resize` 會洗掉視角
- **檔案與行號**：`cafe/scene105.js` 第 177–182、227–238、242–271、282 行（對照 `cafe/scene.js` 第 456、474、477、493–507、521 行）
- **問題**：
  1. **兩指觸控**：雙指縮放結束先放開一指時，`pointers.size` 變回 `1`，另一指微動會立刻落入第 260 行單指旋轉讓鏡頭猛甩一下；三指誤觸也會落入旋轉；未監聽 `lostpointercapture` 且滑鼠 `pointermove` 未檢查 `e.buttons === 0`，若切換視窗吃掉 `pointerup`，殘留指標會讓單指／滑鼠變成雙指縮放；另從未設定 `body.classList.add('knows')` 與 `localStorage['cafe-knows']`，觸控提示字永遠不收起。
  2. **滾輪**：未擋 `e.buttons & 4`（按住滾輪平移時誤滾一格就縮放跳層）、未換算 Firefox `e.deltaMode === 1`（行模式下幾乎滾不動）、跨樓層也沒有冷卻時間（`hush`），在 `145 * base` 分界處慣性滾輪會讓建築（0）與全景（3）來回閃跳。
  3. **平移與視窗縮放**：`pan()` 沒限制範圍，在室內也能把 `target` 拖到幾百公尺外黑底虛空；第 282 行 `resize` 呼叫了 `reset()`，手機網址列收合或拉視窗大小會把轉好的角度和卡片聚焦全部重設。
- **怎麼改**：設 `pinching` 狀態直到 `pointers.size === 0` 才解除，補 `lostpointercapture` 與滑鼠 `e.buttons === 0` 清理，首次操作後寫入 `knows`；`wheel` 補 `deltaMode` 換算、單步上限、`e.buttons & 4` 攔截與換層後約 400ms 冷卻；`pan()` 依室內／外觀／全景限制 `target` 半徑；`resize` 只跑 `size()` 不跑 `reset()`。

---

### 5. `world.js` 在雲與纜車放上座標前就先裁切實例，導致整片天空的雲和纜車全部消失，且螢火蟲／水霧漏裁進店內
- **檔案與行號**：`build105/world.js` 第 15、31–66、81–84 行（對照 `cafe/mountain.js` 第 433、601–616、740–744 行）
- **問題**：
  1. `mountain.js` 建立 `clouds`（12 朵雲）與 `cabins`（8 台纜車）時尚未寫入實例矩陣，預設都在局部 `(0,0,0)`，要等 `alps.run()` 跑 `idle()` 才會移到高空與遠山。但 `world.js` 在第 31–65 行先跑 `root.traverse` 剔除 `r < 93` 的實例（此時雲與纜車都在 `(0, 0, -36)`，`r = 36 < 93`），把 **`clouds.count` 與 `cabins.count` 全設成 `0`**，第 83 行才跑 `alps.run(...)` 已不會重設 `count`。
  2. `o.isPoints` 只處理了 `#ffdca8` 與 `#ffb85c`，漏了 `mist`（瀑布水霧平移 `-36` 後落在 `(0, 88)` 新園區正前方河道／斑馬線上，該處沒有瀑布）與 `breeze`（夜晚切換成螢火蟲後半徑 `12..60m`，會直接飄進新園區停車場與店內）。
- **怎麼改**：把 `alps.show(true); alps.hideRace(); alps.run(0, false, new T.Color('#ffffff'), 0, 0);` 移到 `root.updateMatrixWorld(true)` 與 `root.traverse(...)` **之前**（壓縮實例後補上 `o.instanceMatrix.needsUpdate = true`），雲朵與纜車就會恢復；並在 `o.isPoints` 內把落在 `r < 93` 的 `mist` 與 `breeze` 頂點剔除或縮小範圍。

---

### 6. `?new=1` 漏接即時天氣，且打烊與日夜材質共用造成杯套／禮盒夜光、停機坪白天亮晚上滅、打烊螢幕不關
- **檔案與行號**：`cafe/app.js` 第 162 行、`cafe/scene105.js` 第 60–61、72–74、113–133、150–175、355–361 行（對照 `cafe/scene.js` 第 408–417 行）
- **問題**：
  1. **天氣漏接**：`app.js` 第 162 行 `if (preview105 && !TRY) return sky();` 直接跳過氣象署 `weather.json` 與挪威氣象局備援，導致 `?new=1` 左上角沒有天氣與溫度，`cafeWeather` 恆為 `null`；另 `scene105.js` 第 355–361 行雨滴未隨 `w.wind` 傾斜，開啟減少動態（`calm`）時雨滴仍持續高速掉落，下雨時鋪面與草地（除柏油外）也未隨 `wetness` 變深。
  2. **打烊與夜間燈光錯亂**：① 第 118–119 行把共用的 `kit.mat.cyan` 在夜晚設成自發光，導致店裡青色禮盒蓋與所有客人手上的青色杯套晚上都會自己發光。② `shell.R` 不在第 133 行 `names` 裡，屋頂停機坪燈共用 `kit.mat.light`，受第 115 行 `open ? 1.6 : .05` 影響變成「大白天營業時亮著、晚上 10 點打烊後反而熄滅」（應跟天黑 `dark` 走）。③ `fill`（第 72–74、124–127、172 行）把外殼 `white` 外牆與 `shell.B1` 也納入營業夜間自發光，晚上整棟白外牆與地下室自己發亮、22:00 打烊連 B1 一起變黑；相反地，收銀機、咖啡機、3 樓電視與烤箱螢幕（`kit.mat.screen`）有初始 `emissive` 未進 `fill`，打烊後整晚亮著。
- **怎麼改**：刪掉 `app.js` 第 162 行對 `preview105` 的攔截；雨滴在 `!calm` 才更新並加上風偏；停機坪環與坪燈改用獨立材質跟隨 `dark`，不要改共用的 `kit.mat.cyan`；`fill` 排除外牆與 `B1`，並在 `light()` 讓 `kit.mat.screen.emissiveIntensity = open ? .5 : .02`。

---

### 7. 退回照片（`no-3d`）機制：初始化例外漏釋放、切分頁與省電鎖幀易誤判降級、照片模式缺 B1／3 樓畫面與按鈕
- **檔案與行號**：`cafe/scene105.js` 第 5–7、12–17、281、322–324、363–374 行、`cafe/app.js` 第 5、27、181 行、`cafe/boot.js` 第 77、84 行（配對 `cafe/style.css` 第 17、70、73 行；對照 `cafe/scene.js` 第 60–62、581–603 行）
- **問題**：
  1. `release` 到第 281 行才賦值，第 12–280 行之間若拋錯或 `webglcontextlost`，`fail()` 清不掉已建好的 `renderer` 與監聽器。
  2. 第 363 行在第一格畫面就加上 `body.ready`（早於 `World105` 載完），開場會先露出一片無山空地再跳出山脈，且 `World105` 若卡住超過 12 秒也不會觸發 `app.js` 第 181 行的 12 秒照片備援；反過來 `World105` 若載入失敗（第 324 行 `catch -> fail()`），連已經畫好的店面與園區也會被整個毀掉退回照片。
  3. 降畫質沒監聽 `visibilitychange`（切分頁回來單格 `dt = 0.25s` 會拉高平均幀時）、沒等 `#site` 載完、也沒排除 30Hz 省電模式鎖幀（33ms > 28ms），筆電／手機開省電會一路被誤降到最糊的 `level = 3`，切分頁卡頓還可能誤觸 `avg > .09` 退回照片；預設 `level` 寫死 `1` 讓桌機獨顯跑不到 `LEVEL[0]`，降到 `level = 3` 也沒關陰影救效能。
  4. 退回 `.no-3d` 後，按「B1」（`data-floor="4"`）或「3樓」（`data-floor="5"`）因無對應樣式都會顯示 1 樓照片；`.desks` 六顆按鈕只在 `data-floor="2"` 出現，在 105 點任一顆跳到 3 樓（`floor=5`）後按鈕列就消失。
- **怎麼改**：建立 `renderer` 與 `AbortController` 後立刻定義 `release`；`World105` 失敗時只略過遠山不呼叫 `fail()`；補回 `visibilitychange` 重置、等待 `.open-now,.no-site`、30Hz 鎖幀判斷與 `level = 3` 關閉陰影；`.no-3d` 補齊 105 各樓照片並讓 `.desks` 跟隨 3 樓 `data-floor="5"`（【沒把握】105 新店備用照片是否由本階段重拍並改 `style.css`，請先確認）。

---

### 8. 看 B1 時坡道與第二逃生梯消失；外景轉角度整座山會瞬移消失、近平面固定 `0.1` 造成遠景嚴重閃爍、園區無陰影
- **檔案與行號**：`cafe/scene105.js` 第 18、21–22、184–185、321–328 行（對照 `build105/view.js` 第 36、39、48 行與 `cafe/scene.js` 第 570、756–774 行）
- **問題**：
  1. **B1 破洞**：第 184 行 `key==='surface' && n!==4` 在看 B1（`n === 4`）時把 `shell.surface` 整組隱藏，連裡面的 **B1 車道坡面與後方第二逃生直梯**一起消失，B1 後牆留下兩個通往黑底的空洞。
  2. **深度閃爍與遠山裁切**：`camera.near` 固定 `0.1`、`far = 3000`，在全景（`distance = 720`）深度精度只剩約 15～30 公分，園區與山路錯開 `0.01m` 的標線、鋪面與河岸會劇烈閃爍；拉到 `780` 時遠山後緣（`>3000m`）也會被 `far` 切掉，且全景未放寬 `fov`。
  3. **整座山突然消失與穿山**：第 321 行 `wide` 條件在預設外觀距離（約 60m）只要右鍵稍微往上轉到 `el >= 0.4`（約 23 度，畫面仍看得到地平線），整圈山脈、雲和星星就瞬間消失；壓低角度拉到 120～144m 旋轉時又沒有 `alps.land()` 防穿模，鏡頭會鑽進 19.5m 高的外圈山坡裡。
  4. **園區無陰影**：`sun.shadow.camera` 固定 `±17m`、`top: 15`，半徑 91.5m 園區裡的噴水池、樹、車、候車亭完全沒影子，低太陽仰角時連 16m 屋頂矮牆都被切掉影子。
- **怎麼改**：`shell.surface` 在 `n === 4` 保持顯示，只在第 185 行把 `surface` 內的 `ceiling` 在 `n === 4` 設為隱藏；依 `distance` 動態更新 `camera.near = Math.max(0.2, Math.min(16, distance * 0.04))`、`far = 4000`；`!room()` 時載好 `world` 就保持顯示（或把 `el` 門檻拉高到 `> 1.15`），並用 `world?.alps.land()` 限制鏡頭最低高度；依樓層調整 `sun.shadow.camera` 範圍。

---

### 9. 一直沒釋放的 GPU 貼圖、陰影緩衝與非同步山景競態
- **檔案與行號**：`cafe/scene105.js` 第 39、51、281、322–324 行、`build105/world.js` 第 8 行（連同 `cafe/mountain.js` 第 536–538 行）
- **問題**：
  1. `material.dispose()` 不會釋放貼圖、`renderer.dispose()` 不會釋放陰影緩衝：`release()` 漏了屋頂 `emblem.dispose()`、`sun.shadow.map?.dispose()`（最高 4096×4096）、`world.js` 的 `glow.map.dispose()`，以及 `mountain.js` 城市地面的 `day／dusk` 兩張 `CanvasTexture`；材質若為陣列也不會被釋放。
  2. `World105` 分段建立期間若先觸發 `fail()`，`release()` 跑完後 `World105.then` 仍會把整座山加進已停用場景，整座山的幾何、材質與貼圖永遠漏在記憶體裡。
  3. 第 322 行傳了第三次全新的 `Kit105(T)` 給 `World105`，多建 39 個材質卻只用到 2 個。
- **怎麼改**：`release()` 補上 `sun.shadow.map?.dispose()`、`emblem.dispose()`，並走訪材質（含陣列）釋放 `map／emissiveMap／aoMap`；`World105(...).then` 開頭檢查 `if (stopped)` 立即釋放 `w.root` 並返回；第 322 行直接傳既有的 `outdoor`。

---

### 10. 每格浪費的計算：閒置未鎖 60 格、`calm` 每格重傳山景緩衝、靜止每格重算鏡頭、小雨跑滿 900 點、全景滑鼠測屋頂蓋
- **檔案與行號**：`cafe/scene105.js` 第 217、252、314–366 行（對照 `cafe/scene.js` 第 732 行）
- **問題**：
  1. 漏掉舊版「3 秒沒操作就限制約每秒 60 張（`<14ms` 跳過）」的省電鎖幀，高更新率螢幕閒置時仍跑滿 120～240 格。
  2. `calm === true` 時第 327 行仍每格呼叫 `world.alps.run(0, ...)`，害 `idle(0)` 每格重算纜車、雲、微風、水霧、溫泉煙並標記 `needsUpdate = true` 重傳 GPU。
  3. 鏡頭與 `aim` 已完全靜止時，第 335–346 行仍每格算三角函數、`lookAt`、`atan2` 與 `cut`；第 363 行每格查 `classList.contains('ready')`。
  4. 小雨（如 `rain = 0.2` 只畫 180 點）時第 359 行仍在 CPU 更新全部 900 點並整包上傳。
  5. 第 217 行 `!room() && camera.position.y > 14.9` 在全景 `floor === 3` 也成立，滑鼠在全景每動一下都對屋頂鐵板門 `lid` 做網格射線檢測（點到還會從 720m 外掀開屋頂蓋，從外觀低於 16m 女兒牆後面點也會穿牆觸發）。
- **怎麼改**：記錄最後操作時間，閒置 3 秒後限制 60fps；`calm` 時只在 `light()` 更新一次 `world.alps.run`；鏡頭收斂後跳過矩陣與切面重算；雨滴迴圈只更新前 `Math.ceil(900 * rain) * 3` 個值；`lid` 拾取限制在 `floor === 0` 且未被女兒牆遮擋。

---

### 11. 文字核對：「店裡的兩個角色」樓層寫錯，且部分展示品漏接「目前沒有販售」小卡
- **檔案與行號**：`cafe/boot.js` 第 76、140、156、165–175 行、`cafe/scene105.js` 第 200–205 行
- **問題**：
  1. **「沒有實體門市」與「其他商品沒有販售」核對**：右下角 `.online`（「線上虛擬咖啡甜點店／沒有實體門市」）持續可見，無店址、無營業時間、無歡迎來店字樣；`#p-roast`、`#p-sweets／bread／gifts／beans` 皆有寫明「目前沒有販售。現在只賣磅蛋糕」。但因第 2 點提到的 1 樓右側外帶禮盒檯與外帶飲料吧漏設點擊區，客人點那裡的禮盒與咖啡機不會跳出「場景展示，目前沒有販售」提示。
  2. **樓層文字與 105 新店矛盾**：`boot.js` 第 156 行 `#p-office` 仍寫「男生：**二樓**做甜點、烘咖啡豆」（105 的 2 樓已改內用座位，烘焙與烘豆搬到 **3 樓**，點下去也是跳 3 樓）；第 140 行 `#p-store` 寫「去三樓 看辦公室」，但 105 的 3 樓左側實為員工休息室、中右為烘豆與烘焙，並無辦公桌。
  3. 【沒把握】2 樓整層內用座位與桌上餐點目前無任何點擊區（`zones[2]` 未定義），雖未違反「沒有實體門市」，但是否要在 2 樓點座位時打開 `#p-store`（「人物和店都是畫出來的……目前只賣磅蛋糕」）由擁有者／Claude 決定。
- **怎麼改**：正式切換 105 時把 `boot.js` 第 156 行改為「三樓做甜點、烘咖啡豆」、第 140 行「看辦公室」改為「看製作與休息區」（若仍與舊版共用 `boot.js`，可依 `preview` 切換字樣）；並補上 1 樓右側禮盒檯與外帶飲料吧點擊區。

---

### 12. `boot.js` 載入 105 七支腳本漏加數字版號 `?v=`，更新後回訪客人會讀到舊快取
- **檔案與行號**：`cafe/boot.js` 第 6、55 行
- **問題**：檔頭規定改檔時 `?v=` 要一起加數字版號，舊版腳本皆有 `?v=104`，但第 55 行載入 `build105/kit.js`～`crew.js` 與 `cafe/scene105.js` 共 7 支腳本完全沒加 `?v=`，後續修完程式上線時，回訪客人的瀏覽器會繼續使用舊快取或新舊檔混用報錯。
- **怎麼改**：第 55 行輸出 `<script defer src="...">` 時統一加上數字版號（如 `src + '.js?v=105'`），上線時連同 `index.html` 的 `boot.js?v=` 一起遞增。
