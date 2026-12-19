# Changelog

## 1.2.3 — 2026-12-19
- 冇廣告版（Kenny 2026-12-19 定案）：移除廣告示範位、付費去廣告開關、adSlotVisible 邏輯同相關 i18n／CSS，唔賣廣告，全部功能開放任何人使用。

## 1.2.2 — 2026-12-19
- 改名「舊相回光 Mendlume Studio」（Kenny 指示中英文都改；舊名清相修復 ClearPhoto Pro 停用）：PWA 標題/manifest/README 三語/文件/圖示 alt/WebApp Space 全面套用；10 組候選逐組網上查核，定案衝突風險最低（docs/BRAND.md，搜尋層面非法律查冊，官方商標查冊未做）。倉庫名維持 photo-enhance-pro。

## 1.2.1 — 2026-12-19
- 定名「清相修復 ClearPhoto Pro」（Kenny 拍板）：PWA 標題/manifest/README 三語/文件/圖示 alt 全面套用，WebApp Space 標題同步；docs/BRAND.md 記錄名稱查核（中文名未見同名衝突；英文近似同類名眾多、美國 CLEARPHOTO 商標屬金融類別；域名/社交未註冊，非法律意見）。
- GitHub 打包 workflow 升級：測試+密鑰掃描+打包 zip artifact+版本標籤觸發（唔自動出公開 Release）。

## 1.2.0 — 2026-12-19
- 圖片修復：一般模式「修復相片」流程，損壞類型大卡（褪色/模糊噪點/塵點刮痕/紅眼/筆刷/撕裂/上色/嚴重人臉）。
- 本機修復零上傳：灰世界白平衡+對比拉伸、中值塵點減輕、紅眼點選修正、筆刷擴散填補（復原/重做/touch）、質素指標前後對比；合成損壞圖測試驗證。
- AI 修復引導+實作：Stability inpaint/search-and-recolor（5 credits/張，免費 credits 先行）、Replicate tencentarc/gfpgan 人臉修復（付費可選）；本地優先清單不變。
- 廣告變現架構：示範位標示/可關閉記住/長者 SEN 小朋友自動隱藏/付費去廣告開關（本機旗標示範）；無真廣告 SDK、無假發布商編號；文件加 AdSense 申請準備清單。
- Muse Space 版「ClearPhoto Pro 相片修復增強」撳開即用（核心流程，批量/完整 Key 槽位喺 PWA 版）。
- 三語 195 字串；測試 43 項。

## 1.1.0 — 2026-12-19
- 本地 Agent 推薦清單（私隱優先）：內置本機增強、ONNX Web Real-ESRGAN（規劃中，標示模型大小/WebGPU）、Upscayl、chaiNNer、Real-ESRGAN ncnn-vulkan、ComfyUI，逐個標示本機唔上傳與硬件要求；Ollama／LM Studio 誠實標示只能睇相描述、唔能夠輸出增強像素。精靈揀私隱本機時列出本地選項；自訂 Endpoint 引導加 localhost 本地伺服器。

## 1.0.1 — 2026-12-19
- 免費優先：申請 AI Agent Key 先建議免費（Stability AI 25 免費 credits、唔使綁卡）；推薦精靈永遠免費排第一，付費供應商標示「付費可選」並明示收費；免費預算只推薦免費供應商；預設供應商改為 Stability AI；額度用完降級本機，唔彈付費升級。

## 1.0.0 — 2026-12-19
- 首版：真無損（原尺寸 PNG + SHA-256 驗證）、本機插值增強、AI 增強（BYOK，最多 5 個 Agent 槽位）。
- 推薦精靈 + 逐步申請引導（Hugging Face / Replicate / fal.ai / Stability AI / 自訂 Endpoint）。
- 一般／進階雙模式、三語（繁/簡/英）、年齡入口（小朋友/青少年/成年人/長者/SEN）、無障礙（字體三檔/高對比/減少動畫/朗讀/鍵盤）。
- 批量佇列、前後對比、列印 DPI、預設匯入匯出（剔除 Key）、歷史（唔存相）、診斷報告、PWA 離線。
