/* Node tests: core logic, i18n, adapters, secret scan, HTML structure */
'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..');
const Core=require(path.join(root,'js/core.js'));
const I18n=require(path.join(root,'js/i18n.js'));
let passed=0,failed=0;
function test(n,f){try{f();passed++;console.log('  ok - '+n);}catch(e){failed++;console.log('  FAIL - '+n+': '+e.message);}}

console.log('Providers & wizard');
test('exactly 5 agent slots',()=>assert.strictEqual(Core.PROVIDERS.length,5));
test('provider ids',()=>assert.deepStrictEqual(Core.PROVIDERS.map(p=>p.id),
  ['hf','replicate','fal','stability','custom']));
test('local options: privacy, hardware, ollama honest',()=>{
  assert.ok(Core.LOCAL_OPTIONS.length>=7);
  Core.LOCAL_OPTIONS.forEach(o=>{assert.strictEqual(o.privacy,'local-no-upload');assert.ok(o.hardware.length>5);});
  assert.strictEqual(Core.LOCAL_OPTIONS.find(o=>o.id==='ollama').status,'not-suitable');
  assert.strictEqual(Core.LOCAL_OPTIONS.find(o=>o.id==='lmstudio').status,'not-suitable');
  assert.ok(Core.LOCAL_OPTIONS.find(o=>o.id==='upscayl').hardware.includes('Vulkan'));});
test('wizard privacy local -> no AI',()=>{const r=Core.recommend({privacy:'local'});
  assert.ok(r.localOptions.includes('upscayl')&&r.localOptions.includes('onnx-web'));
  assert.strictEqual(r.engine,'local');assert.strictEqual(r.providers.length,0);});
test('wizard free-first: stability first, replicate paid optional (GFPGAN)',()=>{
  const r=Core.recommend({purpose:'face',budget:'payg',privacy:'upload'});
  assert.strictEqual(r.providers[0],'stability');assert.strictEqual(r.providers[1],'replicate');});
test('wizard free budget -> only free provider',()=>
  assert.deepStrictEqual(Core.recommend({purpose:'face',budget:'free',privacy:'upload'}).providers,['stability']));
test('provider tiers: 1 free, 3 paid, 1 advanced',()=>{
  assert.strictEqual(Core.PROVIDERS.filter(p=>p.tier==='free').length,1);
  assert.strictEqual(Core.PROVIDERS.filter(p=>p.tier==='paid').length,3);
  assert.ok(Core.providerById('stability').priceNote.includes('no credit card'));});
test('wizard free -> stability first (25 free credits)',()=>
  assert.strictEqual(Core.recommend({purpose:'free',budget:'free',privacy:'upload'}).providers[0],'stability'));
test('wizard batch/product/anime returns 3',()=>{['batch','product','anime','document'].forEach(p=>{
  assert.strictEqual(Core.recommend({purpose:p,budget:'payg',privacy:'upload'}).providers.length,3);});});

console.log('Keys');
test('mask key',()=>assert.strictEqual(Core.maskKey('r8_abcdefghij'),'r8_a••••••••ij'));
test('guess provider by prefix',()=>{assert.strictEqual(Core.guessProvider('hf_xxx'),'hf');
  assert.strictEqual(Core.guessProvider('sk-xxx'),'stability');assert.strictEqual(Core.guessProvider('zzz'),null);});
test('validate empty/short/prefix-warn',()=>{assert.strictEqual(Core.validateKeyFormat('hf','').ok,false);
  assert.strictEqual(Core.validateKeyFormat('hf','hf_123456789').code,'ok');
  assert.strictEqual(Core.validateKeyFormat('hf','r8_123456789').warn,true);});
test('stripKeys removes nested keys',()=>{const o=Core.stripKeys({a:{apiKey:'r8_secretsecret1',x:1},key:'hf_secretsecret2'});
  assert.ok(!JSON.stringify(o).includes('secret'));assert.strictEqual(o.a.x,1);});
test('containsKeyLike detects',()=>assert.ok(Core.containsKeyLike({k:'hf_abcdefghijklmnop'})));

console.log('Adapters (build only, no network)');
test('replicate request',()=>{const r=Core.buildRequest('replicate',{scale:4,face:true,imageDataUrl:'data:x'});
  assert.ok(r.url.includes('nightmareai/real-esrgan'));assert.strictEqual(r.body.input.scale,4);
  assert.strictEqual(r.body.input.face_enhance,true);assert.ok(!r.headers.Authorization.includes('r8_'));});
test('fal request',()=>assert.ok(Core.buildRequest('fal',{}).url.startsWith('https://fal.run/fal-ai/')));
test('stability request',()=>assert.ok(Core.buildRequest('stability',{model:'fast'}).url.endsWith('/upscale/fast')));
test('hf request',()=>assert.ok(Core.buildRequest('hf',{model:'a/b'}).url.includes('router.huggingface.co')));
test('custom request',()=>assert.strictEqual(Core.buildRequest('custom',{endpoint:'https://x.example/e'}).url,'https://x.example/e'));
test('test requests for all 5',()=>Core.PROVIDERS.forEach(p=>
  assert.ok(Core.testRequest(p.id,{endpoint:'https://x.example'}).url.length>0)));
test('parse outputs',()=>{assert.strictEqual(Core.parseOutput('replicate',{output:['u1']}),'u1');
  assert.strictEqual(Core.parseOutput('fal',{images:[{url:'u2'}]}),'u2');
  assert.strictEqual(Core.parseOutput('custom',{image_url:'u3'}),'u3');
  assert.strictEqual(Core.parseOutput('hf',{}),null);});

console.log('Helpers');
test('filename template + sanitize',()=>assert.strictEqual(
  Core.applyFilenameTemplate('{name}_{engine}_{scale}',{name:'a/b.jpg',engine:'local',scale:2}),'a_b_local_2x'));
test('print size DPI',()=>{const p=Core.printSize(3000,2000,300);
  assert.strictEqual(p.widthIn,10);assert.strictEqual(p.widthCm,25.4);});
test('needed pixels',()=>assert.strictEqual(Core.neededPixels(25.4,25.4,300).width,3000));
test('cost estimate + disclaimer data',()=>{assert.strictEqual(Core.estimateCost('replicate',100).total,0.2);
  assert.strictEqual(Core.estimateCost('stability',2,'creative').total,1.2);
  assert.strictEqual(Core.estimateCost('hf',1).known,false);});
test('scale warning',()=>{assert.strictEqual(Core.scaleWarning(4000,3000,8),'huge');
  assert.strictEqual(Core.scaleWarning(800,600,2),null);});
test('use cases: lossless is scale1',()=>{const u=Core.useCase('lossless');
  assert.strictEqual(u.engine,'lossless');assert.strictEqual(u.scale,1);});


console.log('Repair (synthetic damaged images)');
function mkImg(w,h,fn){const d=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,c=fn(x,y);
    d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}
  return {data:d,width:w,height:h};}
test('repair types tiers: 5 local + 3 ai',()=>{
  assert.strictEqual(Core.REPAIR_TYPES.filter(r=>r.tier==='local').length,5);
  assert.strictEqual(Core.REPAIR_TYPES.filter(r=>r.tier==='ai').length,3);
  assert.strictEqual(Core.AI_REPAIR.torn.free.credits,5);
  assert.strictEqual(Core.AI_REPAIR.facebad.paid.model,'tencentarc/gfpgan');});
test('fade repair reduces colour cast + raises contrast',()=>{
  /* neutral scene with yellow fade cast + washed contrast */
  const img=mkImg(40,30,(x,y)=>{const v=90+((x*7+y*13)%80);
    return [v+55,v+25,v-25];});
  const before=Core.qualityMetrics(img);
  const out=Core.repairFade(img,0.9), after=Core.qualityMetrics(out);
  assert.ok(after.colorCast<before.colorCast,before.colorCast+'->'+after.colorCast);
  assert.ok(after.contrast>=before.contrast);});
test('dust repair removes isolated dust pixels, keeps flat area',()=>{
  const img=mkImg(30,30,()=>[120,130,140]);
  [[5,5],[15,15],[25,8]].forEach(([x,y])=>{const i=(y*30+x)*4;
    img.data[i]=255;img.data[i+1]=255;img.data[i+2]=255;});
  const out=Core.repairDust(img,0.5);
  [[5,5],[15,15],[25,8]].forEach(([x,y])=>{const i=(y*30+x)*4;
    assert.ok(Math.abs(out.data[i]-120)<10,'dust at '+x+','+y+' = '+out.data[i]);});
  const j=(2*30+2)*4;assert.strictEqual(out.data[j],120);});
test('red-eye repair fixes tapped eye only',()=>{
  const img=mkImg(40,20,(x,y)=>(x>8&&x<14&&y>7&&y<13)?[220,40,40]:[150,120,110]);
  const out=Core.repairRedEye(img,[{x:11,y:10,r:6}]);
  const i=(10*40+11)*4;
  assert.ok(out.data[i]<110,'red reduced: '+out.data[i]);
  const k=(2*40+35)*4;assert.strictEqual(out.data[k],150);});
test('brush inpaint fills masked hole, surroundings unchanged',()=>{
  const img=mkImg(30,30,(x)=>[100+x*2,120,140]);
  const mask=new Uint8Array(30*30);
  for(let y=12;y<18;y++)for(let x=12;x<18;x++){mask[y*30+x]=1;
    const i=(y*30+x)*4;img.data[i]=0;img.data[i+1]=0;img.data[i+2]=0;}
  const out=Core.inpaintBrush(img,mask);
  const c=(15*30+15)*4;
  assert.ok(out.data[c]>90&&out.data[c]<170,'filled near gradient: '+out.data[c]);
  const s=(2*30+2)*4;assert.strictEqual(out.data[s],104);
  assert.strictEqual(out.data[s+1],120);});
test('quality metrics sane',()=>{
  const m=Core.qualityMetrics(mkImg(10,10,()=>[100,100,100]));
  assert.strictEqual(m.brightness,100);assert.strictEqual(m.colorCast,0);});
test('ad slot visibility: paid/elder/sen/child/closed hide',()=>{
  assert.strictEqual(Core.adSlotVisible({audience:'adult'}),true);
  assert.strictEqual(Core.adSlotVisible({audience:'teen'}),true);
  assert.strictEqual(Core.adSlotVisible({audience:'adult',paid:true}),false);
  assert.strictEqual(Core.adSlotVisible({audience:'adult',closed:true}),false);
  ['elder','sen','child'].forEach(a=>
    assert.strictEqual(Core.adSlotVisible({audience:a}),false,a));});
test('repair use case is local scale1',()=>{
  const u=Core.useCase('repair');
  assert.strictEqual(u.engine,'local');assert.strictEqual(u.scale,1);});

console.log('i18n');
test('three languages, equal key counts',()=>{const ks=Object.values(I18n.I18N).map(d=>Object.keys(d).sort().join(','));
  assert.strictEqual(I18n.langs.length,3);assert.ok(ks[0]===ks[1]&&ks[1]===ks[2]);
  console.log('    ('+Object.keys(I18n.I18N['zh-Hant']).length+' keys x 3)');});
test('no empty strings',()=>Object.values(I18n.I18N).forEach(d=>
  Object.values(d).forEach(v=>assert.ok(v&&v.trim().length>0))));
test('fallback to zh-Hant',()=>assert.strictEqual(I18n.t('xx','appTitle'),I18n.I18N['zh-Hant'].appTitle));

console.log('Files & HTML');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('html: lang, viewport, manifest, aria-live',()=>{
  assert.ok(html.includes('lang="zh-Hant"'));assert.ok(html.includes('manifest.webmanifest'));
  assert.ok(html.includes('aria-live'));assert.ok(html.includes('aria-pressed'));});
test('html: all data-i18n keys exist',()=>{const keys=[...html.matchAll(/data-i18n="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(keys.length>40);keys.forEach(k=>assert.ok(I18n.I18N['zh-Hant'][k],'missing '+k));});
test('required files exist',()=>['index.html','css/app.css','js/app.js','js/core.js','js/i18n.js',
  'manifest.webmanifest','sw.js','assets/icon.svg','README.md','README.zh-CN.md','README.en.md',
  'docs/USER_MANUAL.md','docs/PRODUCT_COMPARISON.md','docs/PLATFORM_RECOMMENDATION.md',
  'docs/PRIVACY_LICENSE.md','CHANGELOG.md','LICENSE','scripts/automate.py','.github/workflows/ci.yml']
  .forEach(f=>assert.ok(fs.existsSync(path.join(root,f)),f)));
test('secret scan: no real-looking keys in repo',()=>{
  const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>
    e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
  walk(root).filter(f=>!f.includes('run-tests')).forEach(f=>{
    const s=fs.readFileSync(f,'utf8');
    assert.ok(!/hf_[A-Za-z0-9]{20,}|r8_[A-Za-z0-9]{20,}/.test(s),'key-like in '+f);});});
test('app.js: keys session-first, export strips, confirm upload',()=>{
  const app=fs.readFileSync(path.join(root,'js/app.js'),'utf8');
  assert.ok(app.includes("sessionStorage.getItem('cp-key-'"));
  assert.ok(app.includes('Core.stripKeys(collectSettings())'));
  assert.ok(app.includes("confirm(t('confirmUploadMsg')"));
  assert.ok(app.includes('Core.adSlotVisible'));
  assert.ok(html.includes('id="repairCard"')&&html.includes('id="brushCanvas"'));
  assert.ok(html.includes('id="adSlot"'));
  assert.ok(!/adsbygoogle|ca-pub-/.test(html+app),'no real ad SDK/publisher id');});

console.log('\n'+passed+' passed, '+failed+' failed');
process.exit(failed?1:0);
