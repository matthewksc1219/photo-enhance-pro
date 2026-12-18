/* ClearPhoto Pro core logic — pure functions, testable in Node and browser.
   No network, no storage of keys here. Keys never leave the user's browser
   except to the provider the user explicitly chose. */
(function (root) {
  'use strict';
  var VERSION = '1.2.0';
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


  /* ---------- photo repair (on-device, pure pixel functions) ----------
     Honest tiers: fade/dust/red-eye/brush are local approximations that
     reduce damage; they cannot restore lost truth. Torn/missing parts,
     colourisation and severe face damage need AI (see REPAIR_TYPES). */
  var REPAIR_TYPES = [
    { id:'fade', tier:'local' }, { id:'blur', tier:'local' },
    { id:'dust', tier:'local' }, { id:'redeye', tier:'local' },
    { id:'brush', tier:'local' },
    { id:'torn', tier:'ai' }, { id:'colorize', tier:'ai' }, { id:'facebad', tier:'ai' }
  ];
  /* AI repair routes, privacy/free first. Checked 2026-12-19:
     Stability edit inpaint/erase = 5 credits each (25 free credits cover
     ~5 repairs); Replicate tencentarc/gfpgan ~US$0.002/run (paid optional).
     Colourisation: no single verified model pinned — generic guidance. */
  var AI_REPAIR = {
    torn:{ free:{provider:'stability',endpoint:'https://api.stability.ai/v2beta/stable-image/edit/inpaint',credits:5},
           local:['comfyui','chainner'], paid:{provider:'replicate',model:'',note:'inpaint model of your choice; confirm price on model page'} },
    colorize:{ free:{provider:'stability',endpoint:'https://api.stability.ai/v2beta/stable-image/edit/search-and-recolor',credits:5},
           local:['comfyui'], paid:{provider:'replicate',model:'',note:'colourisation model (e.g. DeOldify family); confirm model + price on Replicate'} },
    facebad:{ free:{provider:'stability',endpoint:'https://api.stability.ai/v2beta/stable-image/upscale/fast',credits:2},
           local:['upscayl','comfyui'], paid:{provider:'replicate',model:'tencentarc/gfpgan',note:'about US$0.002/run; confirm on model page'} }
  };
  function cloneImg(img){ return { data:new Uint8ClampedArray(img.data), width:img.width, height:img.height }; }
  function clamp255(v){ return v<0?0:v>255?255:v; }

  /* Faded / colour-cast repair: gray-world white balance + percentile
     contrast stretch, blended by strength 0..1. */
  function repairFade(img, strength){
    strength = strength==null?0.85:Math.max(0,Math.min(1,strength));
    var d=img.data, n=img.width*img.height, sums=[0,0,0], i, ch;
    var hist=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)];
    for(i=0;i<d.length;i+=4) for(ch=0;ch<3;ch++){ sums[ch]+=d[i+ch]; hist[ch][d[i+ch]]++; }
    var means=sums.map(function(x){return x/n;});
    var gray=(means[0]+means[1]+means[2])/3;
    var gains=means.map(function(m){ return m>1?Math.max(0.6,Math.min(1.8,gray/m)):1; });
    /* common luminance stretch (per-channel stretch would re-add cast) */
    var lumHist=new Uint32Array(256);
    for(i=0;i<d.length;i+=4){
      var lum=Math.round(0.299*d[i]*gains[0]+0.587*d[i+1]*gains[1]+0.114*d[i+2]*gains[2]);
      lumHist[Math.max(0,Math.min(255,lum))]++; }
    var acc=0,lo=0,hi=255;
    for(i=0;i<256;i++){ acc+=lumHist[i]; if(acc>=n*0.01){lo=i;break;} }
    acc=0; for(i=255;i>=0;i--){ acc+=lumHist[i]; if(acc>=n*0.01){hi=i;break;} }
    hi=Math.max(lo+1,hi);
    var out=cloneImg(img), o=out.data;
    for(i=0;i<d.length;i+=4) for(ch=0;ch<3;ch++){
      var v=d[i+ch]*gains[ch];
      v=(v-lo)/(hi-lo)*255;
      o[i+ch]=clamp255(d[i+ch]*(1-strength)+clamp255(v)*strength);
    }
    return out;
  }

  /* Dust / scratches / noise reduction: 3x3 median applied only to pixels
     that deviate strongly from their median (outliers), so detail survives.
     sensitivity 0..1 (higher = lower threshold = stronger). Reduces, not removes. */
  function repairDust(img, sensitivity){
    sensitivity = sensitivity==null?0.5:Math.max(0,Math.min(1,sensitivity));
    var W=img.width,H=img.height,d=img.data,out=cloneImg(img),o=out.data;
    var thr=70-sensitivity*55; // 15..70
    var vals=[0,0,0,0,0,0,0,0,0];
    for(var y=0;y<H;y++) for(var x=0;x<W;x++){
      var idx=(y*W+x)*4;
      for(var ch=0;ch<3;ch++){ var k=0;
        for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){
          var sx=Math.min(W-1,Math.max(0,x+dx)), sy=Math.min(H-1,Math.max(0,y+dy));
          vals[k++]=d[(sy*W+sx)*4+ch];
        }
        var sorted=vals.slice().sort(function(a,b){return a-b;});
        var med=sorted[4];
        if(Math.abs(d[idx+ch]-med)>thr) o[idx+ch]=med;
      }
    }
    return out;
  }

  /* Red-eye: desaturate/darken strongly red pixels. points=[{x,y,r}] in
     pixel coords limits to tapped eyes; no points = whole image (strict). */
  function repairRedEye(img, points){
    var W=img.width,H=img.height,d=img.data,out=cloneImg(img),o=out.data;
    function fix(i){ var r=d[i],g=d[i+1],b=d[i+2];
      if(r>70 && r>g*1.45 && r>b*1.45){ var v=Math.round((g+b)/2*0.75); o[i]=v; o[i+1]=Math.round(g*0.9); o[i+2]=Math.round(b*0.9); } }
    if(points&&points.length){
      points.forEach(function(p){ var r=p.r||Math.max(8,Math.round(W*0.03));
        for(var y=Math.max(0,p.y-r);y<Math.min(H,p.y+r);y++)
          for(var x=Math.max(0,p.x-r);x<Math.min(W,p.x+r);x++)
            if((x-p.x)*(x-p.x)+(y-p.y)*(y-p.y)<=r*r) fix((y*W+x)*4);
      });
    } else { for(var i=0;i<d.length;i+=4) fix(i); }
    return out;
  }

  /* Brush inpaint approximation: diffusion fill of masked pixels from
     surrounding pixels (multi-pass neighbour averaging). mask = Uint8Array
     W*H, 1 = repair here. Unmasked pixels are returned unchanged. */
  function inpaintBrush(img, mask){
    var W=img.width,H=img.height,out=cloneImg(img),o=out.data;
    var known=new Uint8Array(W*H), remaining=0, i;
    for(i=0;i<W*H;i++){ known[i]=mask[i]?0:1; if(!known[i]) remaining++; }
    if(!remaining||remaining===W*H) return out;
    var guard=0;
    while(remaining>0 && guard++<Math.max(W,H)*2){
      var filled=[];
      for(var y=0;y<H;y++) for(var x=0;x<W;x++){
        var p=y*W+x; if(known[p]) continue;
        var sum=[0,0,0],cnt=0;
        var nb=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]];
        for(var k=0;k<4;k++){ var nx=nb[k][0],ny=nb[k][1];
          if(nx<0||ny<0||nx>=W||ny>=H) continue;
          var q=ny*W+nx; if(!known[q]) continue;
          sum[0]+=o[q*4]; sum[1]+=o[q*4+1]; sum[2]+=o[q*4+2]; cnt++;
        }
        if(cnt){ filled.push([p,sum[0]/cnt,sum[1]/cnt,sum[2]/cnt]); }
      }
      if(!filled.length) break;
      filled.forEach(function(f){ o[f[0]*4]=f[1]; o[f[0]*4+1]=f[2]; o[f[0]*4+2]=f[3]; known[f[0]]=1; remaining--; });
    }
    /* a few smoothing passes inside the mask only */
    for(var pass=0;pass<3;pass++){
      var src=new Uint8ClampedArray(o);
      for(var y2=0;y2<H;y2++) for(var x2=0;x2<W;x2++){
        var p2=y2*W+x2; if(!mask[p2]) continue;
        for(var ch=0;ch<3;ch++){ var s2=0,c2=0;
          [[x2-1,y2],[x2+1,y2],[x2,y2-1],[x2,y2+1],[x2,y2]].forEach(function(nb){
            if(nb[0]<0||nb[1]<0||nb[0]>=W||nb[1]>=H) return;
            s2+=src[(nb[1]*W+nb[0])*4+ch]; c2++; });
          o[p2*4+ch]=s2/c2;
        }
      }
    }
    return out;
  }

  /* Simple quality metrics for before/after comparison. */
  function qualityMetrics(img){
    var d=img.data,n=img.width*img.height,sums=[0,0,0],lum=0,lum2=0,i,ch;
    for(i=0;i<d.length;i+=4){ for(ch=0;ch<3;ch++) sums[ch]+=d[i+ch];
      var l=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]; lum+=l; lum2+=l*l; }
    var means=sums.map(function(x){return +(x/n).toFixed(1);});
    var mean=lum/n, std=Math.sqrt(Math.max(0,lum2/n-mean*mean));
    var cast=+(Math.max.apply(null,means)-Math.min.apply(null,means)).toFixed(1);
    return { brightness:+mean.toFixed(1), contrast:+std.toFixed(1),
             channelMeans:means, colorCast:cast };
  }

  /* Ad-slot architecture (demo only): show unless paid / elder / SEN /
     child / user-closed. No real ad SDK, no publisher id, no tracking. */
  function adSlotVisible(o){
    o=o||{};
    if(o.paid||o.closed) return false;
    if(o.audience==='elder'||o.audience==='sen'||o.audience==='child') return false;
    return true;
  }

  var USE_CASES = [
    { id:'oldphoto', engine:'ai', scale:2, face:true,  denoise:40, sharpen:30, color:20, contrast:15 },
    { id:'face',     engine:'ai', scale:2, face:true,  denoise:25, sharpen:35, color:10, contrast:10 },
    { id:'product',  engine:'ai', scale:2, face:false, denoise:15, sharpen:45, color:25, contrast:20 },
    { id:'print',    engine:'local', scale:4, face:false, denoise:10, sharpen:40, color:10, contrast:10 },
    { id:'anime',    engine:'ai', scale:2, face:false, denoise:20, sharpen:50, color:30, contrast:20 },
    { id:'repair', engine:'local', scale:1, face:false, denoise:30, sharpen:25, color:20, contrast:15 },
    { id:'lossless', engine:'lossless', scale:1, face:false, denoise:0, sharpen:0, color:0, contrast:0 }
  ];
  function useCase(id){ for (var i=0;i<USE_CASES.length;i++) if (USE_CASES[i].id===id) return USE_CASES[i]; return USE_CASES[0]; }

  var api = { VERSION:VERSION, CHECKED_DATE:CHECKED_DATE, PROVIDERS:PROVIDERS, LOCAL_OPTIONS:LOCAL_OPTIONS, providerById:providerById,
    recommend:recommend, validateKeyFormat:validateKeyFormat, maskKey:maskKey, guessProvider:guessProvider,
    stripKeys:stripKeys, containsKeyLike:containsKeyLike, applyFilenameTemplate:applyFilenameTemplate,
    printSize:printSize, neededPixels:neededPixels, estimateCost:estimateCost, scaleWarning:scaleWarning,
    buildRequest:buildRequest, testRequest:testRequest, parseOutput:parseOutput,
    USE_CASES:USE_CASES, useCase:useCase, REPAIR_TYPES:REPAIR_TYPES, AI_REPAIR:AI_REPAIR,
    repairFade:repairFade, repairDust:repairDust, repairRedEye:repairRedEye,
    inpaintBrush:inpaintBrush, qualityMetrics:qualityMetrics, adSlotVisible:adSlotVisible };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ClearPhotoCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
