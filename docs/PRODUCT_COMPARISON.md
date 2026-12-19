# 產品比較（查核 2026-12-19，價格以官網為準）

| 產品 | 功能 | 易用/雙模式 | 不同人士 | 價格/變現 | 平台 | 私隱/授權 |
|---|---|---|---|---|---|---|
| Topaz Gigapixel/Photo AI | 專業 AI 放大、人臉/文字模型、本地 GPU | 專業為主，無長者/SEN 模式 | 攝影師 | 約 US$29/月或 $149/年（Personal，第三方查核） | Win/Mac 桌面 | 本地處理私隱好；商業授權有營收上限條款 |
| Upscayl | 免費開源 Real-ESRGAN 本機放大 | 簡單桌面介面 | 一般用戶，需 Vulkan GPU | 免費 AGPL-3.0 | Win/Mac/Linux | 零上傳；AGPL 授權 |
| Adobe Super Resolution / Generative Upscale | Camera Raw 2x；PS 生成放大至 4x | 專業軟件內 | Adobe 用戶 | 攝影計劃約 US$19.99/月起 | Win/Mac/iPad | 生成放大上雲；訂閱 |
| LetsEnhance | 網頁 AI 放大/修復、批量、API | 網頁易用 | 電商/列印 | 約 US$9/月（年付）起，免費額度有水印 | 網頁/API | 上傳雲端 |
| Real-ESRGAN/GFPGAN（開源模型） | 放大 + 人臉修復模型 | 要自己部署/寫碼 | 開發者 | BSD-3 等開源授權，GPU 自付 | 自架/API 託管 | 自架最私隱 |
| Magnific | 創意生成放大 | 網頁 | AI 藝術 | 訂閱 credits | 網頁 | 上傳雲端，生成性強 |
| **舊相回光 Mendlume Studio（我哋）** | 真無損+本機插值+BYOK AI（5 Agent 引導） | 一般三步 + 進階雙模式 | 小朋友至長者/SEN、三語、無障礙 | 免費本機；AI 按用戶自己 Key 付費 | PWA 跨平台離線 | 本機零上傳；Key 只存裝置 |

## 強項 / 缺口 / 定位
強項：誠實區分真無損/本機/AI、零安裝 PWA、BYOK 唔綁供應商、引導申請 Key、雙模式+全年齡無障礙+三語、版面寬鬆。
缺口：本機質素不及 Topaz/Upscayl 本地 AI 模型（未內置 ONNX Real-ESRGAN）；瀏覽器直連部分供應商受 CORS 限；
無 RAW 支援、無本地批量 ZIP、商標未查。
定位：唔同 Topaz 鬥專業畫質，做「任何人一開就用到、私隱優先、誠實標示」嘅入門至進階工具。
優化排期：1) ONNX Web 本機 Real-ESRGAN（可選下載模型）2) 批量 ZIP 下載 3) RAW 預覽
4) 供應商代理範本（Cloudflare Worker）5) 商標/域名查核。

## 修復功能對照（v1.2.0 補充，查核 2026-12-19）
- Topaz Photo AI / Remini：AI 修復畫質強，但付費訂閱、相片上雲（Remini）或專業桌面門檻高。
- Photoshop Generative Fill：撕裂缺失補圖強，綁 Adobe 訂閱，生成內容要檢查。
- LetsEnhance：雲端修復/上色按 credits 收費，要上傳。
- 我哋定位：褪色/塵點/紅眼/筆刷本機免費零上傳先行（減輕損壞，誠實標示），
  重損壞先引導本地（ComfyUI）→免費 credits（Stability inpaint 5 credits/張）→
  付費可選（Replicate GFPGAN 約 US$0.002/張）；缺口係本機未內置 AI 修復模型
  （ONNX 排下一批）、黑白上色未有本機模型。
