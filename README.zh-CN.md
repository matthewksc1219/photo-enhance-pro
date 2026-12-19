# 旧相回光 Mendlume Studio v1.2.3

2026-12-19 改名（Kenny 指示中英文都改）；名称查核结果见 docs/BRAND.md，非法律意见。纯前端 Web App + PWA，零依赖、可离线、无账号、无追踪、无后端。

诚实概念：真无损只保留原图（同尺寸 PNG + SHA-256）；本机增强是插值放大、零上传；
AI 增强自带 Key（最多 5 个：Hugging Face / Replicate / fal.ai / Stability AI / 自订 Endpoint），
费用自付，AI 生成新像素。Key 只存你的装置，导出自动剔除。

一般模式三步：选照片 → 选用途 → 一键增强。进阶模式含批量、倍率、模型路由、DPI、预设、历史、诊断。
三语即时切换（繁/简/英）；小朋友/青少年/成年人/长者/SEN 入口；大字、高对比、减少动画、朗读、键盘。
详见 README.md 与 docs/。

> 申请 AI Agent Key 先建议免费：Stability AI 新账户 25 免费 credits、无需绑卡优先；Replicate／fal.ai／Hugging Face 为付费可选并明示收费；免费额度用完降级本机增强，不弹付费升级。

## 图片修复（v1.2.0）
一般模式选「修复照片」→ 损坏类型大卡 → 一键修复 → 前后对比 → 下载。
本机修复（零上传、无需 Key）：褪色偏色、模糊噪点、尘点划痕（减轻）、红眼（点眼睛）、
修复笔刷（涂抹填补、撤销/重做）。撕裂缺失/黑白上色/严重人脸损坏走 AI 引导：
本地优先 → 免费优先（Stability inpaint 每张 5 credits，25 免费 credits）→ 付费可选
（Replicate GFPGAN 约 US$0.002/张）。AI 内容是生成的，不保证还原真相。
无广告版、免费、任何人都可以使用：不卖广告、没有广告位，全部功能开放任何人使用。

## 授权

MIT License 开源，免费、任何人都可以用。见 [LICENSE](LICENSE)。
