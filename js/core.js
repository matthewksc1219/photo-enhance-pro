/* ClearPhoto Pro core logic — pure functions, testable in Node and browser.
   No network, no storage of keys here. Keys never leave the user's browser
   except to the provider the user explicitly chose. */
(function (root) {
  'use strict';
  var VERSION = '1.1.0';
  var CHECKED_DATE = '2026-12-19';

  /* At most 5 AI agent slots. Prices checked 2026-12-19 against official
     pages; always confirm on the provider site before paying. */
  var PROVIDERS = [
    { id:'hf', name:'Hugging Face', role:'entry', tier:'paid', keyPrefix:'hf_',
      signupUrl:'https://huggingface.co/join', keysUrl:'https://huggingface.co/settings/tokens',
      docsUrl:'https://huggingface.co/docs/inference-providers/en/pricing',
      defaultModel:'', modelHint:'user-chosen image-to-image / upscaling model id',
      priceNote:'PAID OPTIONAL. Free account: no monthly inference credits (official pricing page, checked '+CHECKED_DATE+'); buy credits or PRO. Provider rates passed through.',
      corsNote:'Router API may allow browser calls for some models; if blocked, use Custom Endpoint proxy.' },
    { id:'replicate', name:'Replicate', role:'easy-payg', tier:'paid', keyPrefix:'r8_',
      signupUrl:'https://replicate.com/signin', keysUrl:'https://replicate.com/account/api-tokens',
      docsUrl:'https://replicate.com/nightmareai/real-esrgan',
      defaultModel:'nightmareai/real-esrgan', modelHint:'nightmareai/real-esrgan (face_enhance = GFPGAN-style face fix)',
      priceNote:'PAID OPTIONAL. Real-ESRGAN listed about US$0.002 per output image (checked '+CHECKED_DATE+'); confirm on model page.',
      corsNote:'Replicate API is not designed for direct browser calls (CORS may block). Fallback: Custom Endpoint proxy you control.' },
    { id:'fal', name:'fal.ai', role:'fast', tier:'paid', keyPrefix:'',
      signupUrl:'https://fal.ai/dashboard', keysUrl:'https://fal.ai/dashboard/keys',
      docsUrl:'https://fal.ai/models/fal-ai/topaz/upscale/image',
      defaultModel:'fal-ai/clarity-upscaler', modelHint:'fal-ai/clarity-upscaler, fal-ai/seedvr/upscale/image or fal-ai/topaz/upscale/image',
      priceNote:'PAID OPTIONAL. Prepaid credits, per-model pricing; e.g. Topaz upscale listed US$0.08 up to 24MP output (checked '+CHECKED_DATE+'). Confirm on model page.',
      corsNote:'fal recommends a server proxy to protect keys; direct browser calls may work but expose the key to this device only.' },
    { id:'stability', name:'Stability AI', role:'quality', tier:'free', keyPrefix:'sk-',
      signupUrl:'https://platform.stability.ai/', keysUrl:'https://platform.stability.ai/account/keys',
      docsUrl:'https://platform.stability.ai/docs/api-reference',
      defaultModel:'fast', modelHint:'fast (4x) / conservative / creative upscale',
      priceNote:'FREE FIRST: new accounts get 25 free credits, no credit card required to start (checked '+CHECKED_DATE+'); after that 1 credit = US$0.01, Fast Upscale 2 credits, Conservative 40, Creative 60. Confirm on pricing page.',
      corsNote:'Direct browser calls may be blocked by CORS; fallback: Custom Endpoint proxy.' },
    { id:'custom', name:'Custom Endpoint', role:'advanced', tier:'advanced', keyPrefix:'',
      signupUrl:'', keysUrl:'', docsUrl:'',
      defaultModel:'', modelHint:'Your own / proxy server URL accepting JSON {image, scale, face_enhance}',
      priceNote:'Depends on your own server / provider.',
      corsNote:'Your server must allow CORS from this page origin.' }
  ];

  /* Local agents/options (privacy first): no key, photos never uploaded.
     Checked 2026-12-19. Ollama/LM Studio are local LLM runners: their vision
     models can describe/assess a photo but cannot output enhanced pixels,
     so they are listed honestly as NOT suitable for enhancement itself. */
  var LOCAL_OPTIONS = [
    { id:'builtin', name:'ClearPhoto 本機增強 (built-in)', url:'', status:'available',
      hardware:'Any device / browser, no download', privacy:'local-no-upload',
      note:'Interpolation upscale + sharpen/denoise in this app. Free, offline, zero upload. Not AI.' },
    { id:'onnx-web', name:'ONNX Web Real-ESRGAN x4v3 (browser)', url:'https://huggingface.co/vlad-grig/realesr-general-x4v3-onnx', status:'planned',
      hardware:'Model 2.4MB (fp16) / 4.9MB (fp32); WebGPU fast, WASM CPU fallback slow', privacy:'local-no-upload',
      note:'Real AI super-resolution inside the browser once integrated (next batch); model downloads once, photos stay on device.' },
    { id:'upscayl', name:'Upscayl (desktop)', url:'https://github.com/upscayl/upscayl', status:'external',
      hardware:'Free/AGPL; needs Vulkan-compatible GPU (most iGPUs/CPUs will not work); Win10+/macOS12+/Linux', privacy:'local-no-upload',
      note:'Easiest local AI upscaler (Real-ESRGAN based), one-click desktop app.' },
    { id:'chainner', name:'chaiNNer (desktop)', url:'https://github.com/chaiNNer-org/chaiNNer', status:'external',
      hardware:'Free/GPL; NVIDIA CUDA/TensorRT, AMD/Intel NCNN, Apple Silicon MPS, CPU fallback (slow)', privacy:'local-no-upload',
      note:'Node-graph batch chains (PyTorch/NCNN/ONNX models); best when no usable GPU.' },
    { id:'realesrgan-ncnn', name:'Real-ESRGAN ncnn-vulkan (CLI)', url:'https://github.com/xinntao/Real-ESRGAN', status:'external',
      hardware:'Free/BSD-3; Vulkan GPU (Intel/AMD/NVIDIA), portable builds, tile option saves VRAM', privacy:'local-no-upload',
      note:'Scriptable folder batch upscaling, general + anime models.' },
    { id:'comfyui', name:'ComfyUI (local server)', url:'https://github.com/comfyanonymous/ComfyUI', status:'external',
      hardware:'Free; GPU recommended, diffusion upscale models want 8GB+ VRAM (16GB+ comfortable)', privacy:'local-no-upload',
      note:'Heavy local workflows; can connect here via Custom Endpoint pointing to your localhost server.' },
    { id:'ollama', name:'Ollama (local LLM)', url:'https://ollama.com', status:'not-suitable',
      hardware:'RAM/VRAM depends on model (vision models several GB download)', privacy:'local-no-upload',
      note:'Vision models can describe/assess a photo, but cannot output enhanced pixels. Not an enhancer; listed for honesty.' },
    { id:'lmstudio', name:'LM Studio (local LLM)', url:'https://lmstudio.ai', status:'not-suitable',
      hardware:'RAM/VRAM depends on model (vision models several GB download)', privacy:'local-no-upload',
      note:'Same as Ollama: local vision chat/assessment only, no pixel enhancement output.' }
  ];

  function providerById(id){ for (var i=0;i<PROVIDERS.length;i++) if (PROVIDERS[i].id===id) return PROVIDERS[i]; return null; }

  /* Recommendation wizard: purpose + budget + privacy -> ranked provider ids */
  function recommend(a){
    a = a || {};
    if (a.privacy === 'local') return { engine:'local', providers:[], localOptions:['builtin','onnx-web','upscayl','chainner','realesrgan-ncnn','comfyui'], reason:'privacy-local' };
    /* Free-first rule: always recommend the free-credit provider first
       (Stability AI, 25 free credits, no card to start); paid providers are
       optional extras ranked by purpose, with prices shown. */
    if (a.budget === 'free') return { engine:'ai', providers:['stability'], reason:'free-first' };
    var paid = [];
    if (a.purpose === 'face' || a.purpose === 'oldphoto') paid = ['replicate','fal'];
    else if (a.purpose === 'product' || a.purpose === 'document') paid = ['fal','replicate'];
    else if (a.purpose === 'anime') paid = ['replicate','hf'];
    else if (a.purpose === 'batch') paid = ['replicate','custom'];
    else paid = ['replicate','fal'];
    return { engine:'ai', providers:['stability'].concat(paid), reason:'free-first' };
  }

  function validateKeyFormat(providerId, key){
    key = (key||'').trim();
    if (!key) return { ok:false, code:'empty' };
    if (key.length < 8) return { ok:false, code:'too-short' };
    var p = providerById(providerId);
    if (p && p.keyPrefix && key.indexOf(p.keyPrefix) !== 0)
      return { ok:true, code:'prefix-mismatch', warn:true }; // warn, never hard-block: formats change
    return { ok:true, code:'ok' };
  }

  function maskKey(key){
    key = (key||'').trim();
    if (!key) return '';
    if (key.length <= 8) return '••••';
    return key.slice(0,4) + '••••••••' + key.slice(-2);
  }

  /* Guess provider from a pasted key prefix (helps user fill the right slot) */
  function guessProvider(key){
    key = (key||'').trim();
    if (key.indexOf('hf_')===0) return 'hf';
    if (key.indexOf('r8_')===0) return 'replicate';
    if (key.indexOf('sk-')===0) return 'stability';
    return null;
  }

  /* Deep-copy an export object with every key-like field removed. */
  function stripKeys(obj){
    if (Array.isArray(obj)) return obj.map(stripKeys);
    if (obj && typeof obj === 'object'){
      var out = {};
      Object.keys(obj).forEach(function(k){
        if (/^(apiKey|key|token|secret|password|authorization)$/i.test(k)) return;
        out[k] = stripKeys(obj[k]);
      });
      return out;
    }
    return obj;
  }
  function containsKeyLike(obj){
    var s = JSON.stringify(obj||{});
    return /hf_[A-Za-z0-9]{10,}|r8_[A-Za-z0-9]{10,}|sk-[A-Za-z0-9]{16,}/.test(s);
  }

  function applyFilenameTemplate(tpl, info){
    info = info || {};
    var base = (info.name||'photo').replace(/\.[^.]+$/,'');
    return (tpl||'{name}_enhanced')
      .replace(/\{name\}/g, base)
      .replace(/\{scale\}/g, String(info.scale||1)+'x')
      .replace(/\{engine\}/g, info.engine||'local')
      .replace(/\{w\}/g, String(info.width||''))
      .replace(/\{h\}/g, String(info.height||''))
      .replace(/[\\/:*?"<>|]/g,'_');
  }

  function printSize(widthPx, heightPx, dpi){
    dpi = dpi || 300;
    return { widthIn: +(widthPx/dpi).toFixed(2), heightIn: +(heightPx/dpi).toFixed(2),
             widthCm: +(widthPx/dpi*2.54).toFixed(1), heightCm: +(heightPx/dpi*2.54).toFixed(1), dpi:dpi };
  }
  function neededPixels(widthCm, heightCm, dpi){
    dpi = dpi || 300;
    return { width: Math.round(widthCm/2.54*dpi), height: Math.round(heightCm/2.54*dpi) };
  }

  /* Rough cost estimate only — disclaimer required in UI. USD. */
  var COST_PER_IMAGE = { hf:null, replicate:0.002, fal:0.03, stability:0.02, custom:null };
  function estimateCost(providerId, count, model){
    var per = COST_PER_IMAGE[providerId];
    if (providerId==='stability'){
      per = model==='creative' ? 0.60 : model==='conservative' ? 0.40 : 0.02;
    }
    if (per==null) return { known:false, total:null, perImage:null };
    return { known:true, perImage:per, total:+(per*(count||1)).toFixed(4) };
  }

  function scaleWarning(width, height, scale){
    var mp = width*height*scale*scale/1e6;
    if (mp > 100) return 'huge';
    if (mp > 40) return 'large';
    return null;
  }

  /* Build (but do not send) a provider request. imageDataUrl for JSON APIs.
     Stability uses multipart in app.js; here we describe it. */
  function buildRequest(providerId, opts){
    opts = opts || {};
    var model = opts.model || (providerById(providerId)||{}).defaultModel || '';
    var scale = opts.scale || 2;
    if (providerId==='replicate') return {
      method:'POST', url:'https://api.replicate.com/v1/models/'+model+'/predictions',
      headers:{ 'Authorization':'Bearer <KEY>', 'Content-Type':'application/json', 'Prefer':'wait' },
      body:{ input:{ image:opts.imageDataUrl||'<data-url>', scale:scale, face_enhance:!!opts.face } } };
    if (providerId==='fal') return {
      method:'POST', url:'https://fal.run/'+model,
      headers:{ 'Authorization':'Key <KEY>', 'Content-Type':'application/json' },
      body:{ image_url:opts.imageDataUrl||'<data-url>', scale:scale } };
    if (providerId==='hf') return {
      method:'POST', url:'https://router.huggingface.co/hf-inference/models/'+model,
      headers:{ 'Authorization':'Bearer <KEY>', 'Content-Type':'application/json' },
      body:{ inputs:opts.imageDataUrl||'<data-url>', parameters:{ scale:scale } } };
    if (providerId==='stability') return {
      method:'POST', url:'https://api.stability.ai/v2beta/stable-image/upscale/'+(model||'fast'),
      headers:{ 'Authorization':'Bearer <KEY>', 'Accept':'image/*' },
      body:{ multipart:{ image:'<file>', output_format:'png' } } };
    if (providerId==='custom') return {
      method:'POST', url:opts.endpoint||'<your-endpoint>',
      headers:{ 'Authorization':'Bearer <KEY>', 'Content-Type':'application/json' },
      body:{ image:opts.imageDataUrl||'<data-url>', scale:scale, face_enhance:!!opts.face, model:model } };
    return null;
  }

  function testRequest(providerId, opts){
    opts = opts || {};
    if (providerId==='hf') return { method:'GET', url:'https://huggingface.co/api/whoami-v2', headers:{Authorization:'Bearer <KEY>'} };
    if (providerId==='replicate') return { method:'GET', url:'https://api.replicate.com/v1/account', headers:{Authorization:'Bearer <KEY>'} };
    if (providerId==='stability') return { method:'GET', url:'https://api.stability.ai/v1/user/balance', headers:{Authorization:'Bearer <KEY>'} };
    if (providerId==='fal') return { method:'GET', url:'https://rest.alpha.fal.ai/tokens/current', headers:{Authorization:'Key <KEY>'} };
    if (providerId==='custom') return { method:'GET', url:opts.endpoint||'', headers:{Authorization:'Bearer <KEY>'} };
    return null;
  }

  /* Extract an output image reference from assorted provider responses. */
  function parseOutput(providerId, data){
    if (!data) return null;
    if (typeof data === 'string') return data;
    if (data.output) return Array.isArray(data.output) ? data.output[0] : data.output;
    if (data.image && data.image.url) return data.image.url;
    if (data.images && data.images[0]) return data.images[0].url || data.images[0];
    if (data.image_url) return data.image_url;
    if (data.image && typeof data.image==='string') return data.image;
    if (data.url) return data.url;
    return null;
  }

  var USE_CASES = [
    { id:'oldphoto', engine:'ai', scale:2, face:true,  denoise:40, sharpen:30, color:20, contrast:15 },
    { id:'face',     engine:'ai', scale:2, face:true,  denoise:25, sharpen:35, color:10, contrast:10 },
    { id:'product',  engine:'ai', scale:2, face:false, denoise:15, sharpen:45, color:25, contrast:20 },
    { id:'print',    engine:'local', scale:4, face:false, denoise:10, sharpen:40, color:10, contrast:10 },
    { id:'anime',    engine:'ai', scale:2, face:false, denoise:20, sharpen:50, color:30, contrast:20 },
    { id:'lossless', engine:'lossless', scale:1, face:false, denoise:0, sharpen:0, color:0, contrast:0 }
  ];
  function useCase(id){ for (var i=0;i<USE_CASES.length;i++) if (USE_CASES[i].id===id) return USE_CASES[i]; return USE_CASES[0]; }

  var api = { VERSION:VERSION, CHECKED_DATE:CHECKED_DATE, PROVIDERS:PROVIDERS, LOCAL_OPTIONS:LOCAL_OPTIONS, providerById:providerById,
    recommend:recommend, validateKeyFormat:validateKeyFormat, maskKey:maskKey, guessProvider:guessProvider,
    stripKeys:stripKeys, containsKeyLike:containsKeyLike, applyFilenameTemplate:applyFilenameTemplate,
    printSize:printSize, neededPixels:neededPixels, estimateCost:estimateCost, scaleWarning:scaleWarning,
    buildRequest:buildRequest, testRequest:testRequest, parseOutput:parseOutput,
    USE_CASES:USE_CASES, useCase:useCase };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ClearPhotoCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
