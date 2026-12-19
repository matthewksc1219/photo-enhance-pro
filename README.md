# 舊相回光 Mendlume Studio v1.2.2

2026-12-19 改名（Kenny 指示中英文都改）；名稱查核結果見 docs/BRAND.md，非法律意見。純前端 Web App + PWA，零依賴、可離線、無帳號、無追蹤、無後端。

## 誠實核心概念
1. **真無損**：原圖保留、同尺寸無損 PNG 輸出、顯示原檔 SHA-256/尺寸/大小。JPEG 轉 PNG 唔會變返失去嘅細節。
2. **本機增強**：瀏覽器插值放大 2x/4x/8x + 銳化/降噪/色彩/對比，零上傳；係插值，唔係 AI、唔係真無損。
3. **AI 增強**：自帶 Key（BYOK，最多 5 個），上傳去你揀嘅供應商，費用自付；AI 生成新像素，人臉/文字要檢查。

## AI Agent（最多 5 個）引導申請/輸入
推薦精靈（用途/預算/私隱）→ 推薦次序；每家逐步引導卡連官方申請/Key 連結、最小權限、用量上限提醒、
格式檢查、遮罩顯示、測試連線（撳先測，可能收費/CORS）、刪除/一鍵全刪。
組合：1 Hugging Face（入門；免費帳戶現時無 inference credits）2 Replicate Real-ESRGAN+GFPGAN 人臉（易用按次）
3 fal.ai（快速，Clarity/Topaz）4 Stability AI（Fast/Conservative/Creative，25 免費 credits）5 自訂 Endpoint（進階代理）。
Key 預設只存 sessionStorage，勾選先 localStorage；絕不上傳我哋後端（無後端）；匯出自動剔除 Key。

## 使用
開 `index.html` 或任何靜態伺服器。一般模式三步：揀相 → 揀用途 → 一鍵增強。進階模式：批量、倍率、
逐項調整、供應商/模型路由、格式、DPI、檔名範本、預設、歷史、診斷。
三語（繁體香港用字預設/簡體/英文）即時切換並記住；年齡入口：小朋友（家長陪同，隱藏 Key/外連）/
青少年/成年人/長者特大掣/SEN 低刺激；字體三檔、高對比、減少動畫、廣東話朗讀、鍵盤快捷鍵。

文件：`docs/USER_MANUAL.md`、`docs/PRODUCT_COMPARISON.md`、`docs/PLATFORM_RECOMMENDATION.md`、`docs/PRIVACY_LICENSE.md`
測試：`node tests/run-tests.js`；一鍵流水線：`python3 scripts/automate.py`

> 申請 AI Agent Key 先建議免費：Stability AI 新帳戶 25 免費 credits、唔使綁卡優先；Replicate／fal.ai／Hugging Face 為付費可選並明示收費；免費額度用完降級本機增強，唔彈付費升級。

> 本地 Agent（私隱優先）：本機增強即用；ONNX Web Real-ESRGAN（模型 2.4–4.9MB，下一批整合）；Upscayl（需 Vulkan GPU）、chaiNNer（可 CPU）、Real-ESRGAN ncnn、ComfyUI（8GB+ VRAM）全部本機唔上傳。Ollama／LM Studio 只能睇相描述，唔能夠輸出增強像素，已誠實標示唔適合做增強。

## 圖片修復（v1.2.0）
一般模式揀「修復相片」→ 損壞類型大卡 → 一鍵修復 → 前後對比 → 下載。
本機修復（零上傳、唔使 Key）：褪色偏色（灰世界白平衡+對比拉伸）、模糊噪點（降噪+銳化）、
塵點刮痕（中值只處理異常像素，減輕唔係完全消除）、紅眼（撳眼睛位置）、修復筆刷
（塗抹損壞位置、周邊擴散填補、復原/重做、touch 支援）。修復前後顯示亮度/對比/偏色指標。
AI 修復（可選）：撕裂缺失/黑白上色/嚴重人臉損壞——本地優先（ComfyUI/chaiNNer 唔上傳）→
免費優先（Stability inpaint/erase 每張 5 credits，25 免費 credits 約 5 張）→ 付費可選
（Replicate tencentarc/gfpgan 約 US$0.002/張）。AI 補出內容係生成嘅，唔保證還原真相。
另有 Muse Space 版「舊相回光 Mendlume Studio」撳開即用（核心修復/增強流程；批量同完整
5 槽位 Key 管理喺 PWA 版）。

## 廣告變現架構（示範位，未接真廣告）
免費版預留廣告位：清楚標示「廣告（示範位）」、可關閉並記住、唔遮相片唔阻功能；
長者/SEN/小朋友模式自動隱藏；付費去廣告開關（本機 entitlement 旗標示範，唔接真收款）。
唔填假 AdSense 發布商編號、唔載入真廣告 SDK/追蹤。真廣告要 Kenny 本人申請 AdSense
帳戶審核通過並逐次批准先接；正式收款前處理商業登記/稅務。教會用途永不賣廣告。
