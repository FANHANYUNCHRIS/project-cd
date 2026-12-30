# 單 B 廚房驗收報告

## 完成內容

- `build105/kitchen.js`：移除固定麵包清單，改由 `B` 保存麵包／蛋糕階段並按優先序挑工作；發酵與冷卻計時在 `tick()` 持續推進。蛋糕可在麵包第一段發酵時接續製作。
- 冷卻車的麵包與蛋糕數量分開，畫在不同高度；蛋糕須冷卻至少 30 秒才裝飾和入冷藏。
- 烘豆暖機每次開門重做；烘焙進度由 0 到 1 不歸零，散熱開始於烘焙完成後，散熱畫面保持深褐色。缺料等候改在各自區域，烘豆師不再佔麵包師的秤台。
- 新路線及 `exit()` 共用避家具起點選擇；站點面向檢查使用 `walk-test.cjs` 的三樓家具框。
- 咖啡流／蒸氣從三樓流體移除，`Kitchen105View()` 回傳獨立 `counter` 群組，使用同材質 12 顆球，座標依一樓咖啡機出口設定。
- `kitchen-test.cjs` 加入站點面向檢查，並把合法坐下休息排除於靜止卡住判斷外。`work-test.cjs 3f` 加入發酵、蛋糕冷卻、發酵期間蛋糕工作及一小時產量檢查。

## 一小時產量

使用 `git show origin/main:build105/kitchen.js` 的原版流程，在相同 crew 測試環境取得基準：麵包 324、蛋糕 88、禮盒 104。新版驗收結果：

| 品項 | 原版基準 | 新版 | 基準比例 | 門檻 |
| --- | ---: | ---: | ---: | ---: |
| 麵包 | 324 | 288 | 88.9% | 80% |
| 蛋糕 | 88 | 84 | 95.5% | 80% |
| 禮盒 | 104 | 91 | 87.5% | 80% |

## 測試結果

以下均已通過：

- `node build105/kitchen-test.cjs flow`：一小時流程、站點、庫存對帳及人員不重疊；產出麵包 288、蛋糕 84、禮盒 91。
- `node build105/kitchen-test.cjs close`：24 個打烊時間點通過，最久 99 秒完成下班。
- `node build105/kitchen-test.cjs hide`：切換樓層期間持續工作正常。
- `node build105/kitchen-test.cjs sell`：一樓／三樓各兩小時銷售測試通過。
- `node build105/shift-test.cjs`：各樓層上下班測試通過。
- `node build105/work-test.cjs 3f`：通過；麵包 proof1 40.1 秒、蛋糕冷卻 84.4 秒，proof1 期間有蛋糕工作；產量均達原版八成。
- `node --check build105/kitchen.js`、`kitchen-test.cjs`、`work-test.cjs`：語法檢查通過。

依任務範圍，`work-test.cjs` 以 `3f` 執行三樓部分；沒有把單 A 的一樓飲料逾時檢查納入本次驗收。

## 接線位置與未做項目

`Kitchen105View()` 現在回傳 `{root, counter, update}`，`counter` 是獨立一樓群組，應與三樓 `root` 分開加入場景，且每幀呼叫 `update()` 時不得因未顯示三樓而停止更新 counter。`build105/crew.js` 的場景掛載點在第 480–481 行（`hostScene.add(root)`）；請在實際建立 `Kitchen105View` 的呼叫端，將其 `counter` 一併掛到同一個場景。此工作樹的 `build105/index.html`／`view.js` 沒有載入或建立 `Kitchen105View`，因此本次只完成群組與回傳值，沒有改動 crew.js 或做瀏覽器畫面驗收。

任務文件要求不執行 pull、quota、sync、commit。讀到任務文件前曾嘗試一次 `git pull`，但 worktree 的 `.git/worktrees/flowk/FETCH_HEAD` 權限拒絕，沒有拉取成功；之後未再重試，quota、sync、commit 均未執行。