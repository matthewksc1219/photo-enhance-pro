# 舊相回光 Mendlume Studio 用戶手冊（繁體中文）

## 一般模式（預設）
1. 揀相：拖放、撳「揀相」、貼上（Ctrl+V）、影相，或用示範圖。
2. 揀用途大卡：舊相修復 / 人臉清晰 / 產品相 / 放大列印 / 動漫插畫 / 只做無損轉換。
3. 揀處理方式（真無損 / 本機 / AI），撳「一鍵增強」，拉前後對比滑桿，下載結果。
無 Key 都用到真無損同本機增強。

## 三種處理方式點揀？
- 只想轉格式、保留原圖：真無損（PNG，同尺寸，附 SHA-256 核對）。
- 免費放大、唔想上傳：本機增強（插值，質素有限）。
- 想要 AI 修復/放大：AI 增強，先申請 Key（見下），上傳前會再確認供應商同收費。

## AI Agent Key 引導（最多 5 個）
先用推薦精靈答用途/預算/私隱，佢會排推薦次序。然後喺對應槽位開「逐步申請引導」：
去官方頁註冊 → 建立 Key（最小權限）→ 設定用量/費用上限 → 貼入 → 儲存 → 測試連線。
- Hugging Face：免費帳戶現時無 inference credits，要買 credits 或 PRO；模型自選。
- Replicate：預設 nightmareai/real-esrgan，開人臉修復即 GFPGAN 式修復；約 US$0.002/張。
- fal.ai：預付 credits，Clarity/SeedVR/Topaz 等模型，速度快。
- Stability AI：新帳戶 25 免費 credits；Fast 2 / Conservative 40 / Creative 60 credits。
- 自訂 Endpoint：你自己/代理伺服器，收 JSON {image, scale, face_enhance}，回 {image_url}，要開 CORS。
收費以官網為準（查核日期見程式內標示）。Key 預設只存 session，勾「記住」先存 localStorage；
匯出設定自動剔除 Key；可逐個刪或一鍵全刪。CORS 失敗會如實報錯，可改用自訂 Endpoint 代理。

## 進階模式
批量佇列、倍率 1/2/4/8（大輸出有警告）、降噪/銳化/色彩/對比、人臉修復、供應商/模型、
PNG/WebP/JPEG（WebP 未必真無損）、目標闊度、列印 DPI 計算、檔名範本 {name}_{engine}_{scale}、
預設儲存/匯入匯出（無 Key）、歷史（只存資料唔存相）、診斷報告、費用粗略估算。

## 不同人士
小朋友（家長陪同，隱藏 Key/外連）/ 青少年（私隱同收費提示）/ 成年人 / 長者特大掣 / SEN 低刺激專注；
字體三檔、高對比、減少動畫、廣東話朗讀（視裝置）、鍵盤 Ctrl+O/E/D、螢幕閱讀器標籤。

## 申請 AI Key：免費優先
先申請 Stability AI（新帳戶 25 免費 credits、唔使綁卡，Fast Upscale 每張 2 credits，約 12 張免費）。付費供應商（Replicate、fal.ai、Hugging Face）只列可選並明示收費。免費額度用完，改用本機增強即可，唔使付費。

## 本地 Agent（私隱優先）
唔想上傳相片：先用內置本機增強；想要本機 AI 畫質，可裝 Upscayl（Vulkan GPU）、chaiNNer（無 GPU 可 CPU 慢行）、Real-ESRGAN ncnn（指令批量）或 ComfyUI（8GB+ VRAM，可經自訂 Endpoint 連 localhost）。ONNX Web 瀏覽器版 Real-ESRGAN 排下一批整合。Ollama／LM Studio 係本地語言模型，只能描述相片，唔能夠增強像素。

## 圖片修復
1. 揀相 → 用途揀「修復相片」。
2. 揀損壞類型：褪色偏色／模糊噪點／塵點刮痕直接撳「一鍵修復」；
   紅眼先撳相入面每隻紅眼；修復筆刷先塗抹損壞位置（可復原/重做/清除，
   筆刷大小同硬度可調）。進階參數：修復強度、塵點敏感度。
3. 睇前後對比同質素指標（亮度/對比/偏色），滿意先下載。
誠實界線：本機修復減輕損壞，唔係還原真相；大面積缺失、黑白上色、嚴重人臉
損壞要用 AI（本地 ComfyUI 唔上傳優先；Stability 免費 credits inpaint；
Replicate GFPGAN 付費可選），AI 生成內容要自己檢查，唔好當史實證據。
批量修復：進階模式批量佇列用同一損壞類型（手動筆刷/紅眼位置唔套用批量）。

## 冇廣告版
- 冇廣告版、免費、任何人都可以用：唔賣廣告、冇廣告位、冇去廣告開關，無廣告 SDK、無追蹤 Cookie，全部功能開放任何人使用。
