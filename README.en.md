# Mendlume Studio — Photo Repair & Enhancer v1.2.3

Final name (chosen 2026-12-19); see docs/BRAND.md for the name check (not legal advice). Pure front-end Web App + PWA,
zero dependencies, offline-capable, no account, no tracking, no backend.

Honest concepts: true-lossless keeps original pixels (same-size PNG + SHA-256);
on-device mode is interpolation upscale with zero upload; AI mode is BYOK
(max 5 agents: Hugging Face / Replicate / fal.ai / Stability AI / Custom Endpoint),
paid by you, and AI invents new pixels. Keys stay on your device and are
stripped from exports.

Simple mode: choose photo → choose purpose → enhance. Advanced mode adds batch,
scale, model routing, DPI, presets, history, diagnostics. Trilingual UI
(Traditional / Simplified / English); child/teen/adult/senior/SEN entries;
large text, high contrast, reduced motion, voice prompts, keyboard shortcuts.
See README.md and docs/.

> Applying for an AI agent key? Start free: Stability AI gives new accounts 25 free credits with no card required; Replicate / fal.ai / Hugging Face are paid-optional with prices shown. When free credits run out, fall back to on-device enhancement — no paid-upgrade prompts.

## Photo repair (v1.2.0)
General mode: Repair photo → damage-type cards → one-tap repair → before/after → download.
On-device (zero upload, no key): fade/colour-cast, blur/noise, dust/scratches (reduced),
red-eye (tap eyes), repair brush (paint + diffusion fill, undo/redo, touch).
Torn/missing, colourisation and severe face damage use AI guidance: local first
(ComfyUI/chaiNNer) → free first (Stability inpaint 5 credits/photo, 25 free credits) →
paid optional (Replicate GFPGAN ~US$0.002/photo). AI-filled content is generated,
not guaranteed truth. Ad-free and free for everyone to use: no ads are sold, there are no ad slots, and all features are open to everyone.

## License

MIT License — open source, free for anyone to use. See [LICENSE](LICENSE).
