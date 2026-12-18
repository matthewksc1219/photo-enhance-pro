/* ClearPhoto Pro app — all processing on-device except explicit AI upload
   to the provider the user chose, with their own key. */
(function(){
'use strict';
var Core=window.ClearPhotoCore, I18n=window.ClearPhotoI18n;
var $=function(id){return document.getElementById(id);};
var state={lang:localStorage.getItem('cp-lang')||'zh-Hant',mode:localStorage.getItem('cp-mode')||'general',
 aud:'adult',use:'oldphoto',engine:'ai',photo:null,queue:[],resultUrl:null,resultName:'',fetchCount:0,
 dmg:'fade',mask:null,maskW:0,maskH:0,undoStack:[],redoStack:[],redPoints:[],painting:false};
function t(k){return I18n.t(state.lang,k);}
function speak(msg){ if(!$('speakChk').checked||!window.speechSynthesis)return;
 try{var u=new SpeechSynthesisUtterance(msg);u.lang='zh-HK';speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){} }
function status(msg){$('status').textContent=msg;speak(msg);}

/* ---------- i18n / mode / audience ---------- */
function applyLang(){
 document.documentElement.lang=state.lang;
 document.querySelectorAll('[data-i18n]').forEach(function(el){el.textContent=t(el.getAttribute('data-i18n'));});
 $('langSel').value=state.lang; buildUseGrid(); buildEngGrid(); buildDmgGrid(); buildSliders(); buildSlots(); updateCost(); updateDpi(); updateAdSlot();
}
function setMode(m){state.mode=m;localStorage.setItem('cp-mode',m);
 $('advCard').hidden=(m!=='advanced');
 $('modeGeneral').setAttribute('aria-pressed',m==='general');
 $('modeAdvanced').setAttribute('aria-pressed',m==='advanced');}
function setAud(a){state.aud=a;setTimeout(updateAdSlot,0);
 document.querySelectorAll('#audRow button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.aud===a);});
 document.body.classList.toggle('elder',a==='elder');
 document.body.classList.toggle('sen',a==='sen');
 if(a==='sen'){$('motionChk').checked=true;document.body.classList.add('reduce-motion');}
 var note=$('audNote');
 if(a==='child'){note.hidden=false;note.textContent=t('childNote');$('agentsCard').hidden=true;
   if(state.engine==='ai')setEngine('local');}
 else{$('agentsCard').hidden=false;
   if(a==='teen'){note.hidden=false;note.textContent=t('teenNote');}else note.hidden=true;}
}

/* ---------- use cases & engines ---------- */
var USE_LABEL={oldphoto:['useOld','useOldD'],face:['useFace','useFaceD'],product:['useProduct','useProductD'],
 print:['usePrint','usePrintD'],anime:['useAnime','useAnimeD'],repair:['useRepair','useRepairD'],lossless:['useLossless','useLosslessD']};
function buildUseGrid(){var g=$('useGrid');g.innerHTML='';
 Core.USE_CASES.forEach(function(u){var b=document.createElement('button');b.className='choice';
  b.setAttribute('aria-pressed',state.use===u.id);b.dataset.use=u.id;
  b.innerHTML='<b></b><span></span>';b.querySelector('b').textContent=t(USE_LABEL[u.id][0]);
  b.querySelector('span').textContent=t(USE_LABEL[u.id][1]);
  b.onclick=function(){selectUse(u.id);};g.appendChild(b);});}
function selectUse(id){state.use=id;var u=Core.useCase(id);
 $('repairCard').hidden=(id!=='repair');
 if(id==='repair'){setEngine('local');drawBrushBase();}
 document.querySelectorAll('#useGrid .choice').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.use===id);});
 setEngine(state.aud==='child'&&u.engine==='ai'?'local':u.engine);
 $('scaleSel').value=String(u.scale);$('faceChk').checked=u.face;
 ['denoise','sharpen','color','contrast'].forEach(function(k){var el=$('sl-'+k);if(el){el.value=u[k];$('out-'+k).textContent=u[k];}});
 updateScaleWarn();}
var ENG_LABEL={lossless:['engLossless','engLosslessD'],local:['engLocal','engLocalD'],ai:['engAI','engAID']};
function buildEngGrid(){var g=$('engGrid');g.innerHTML='';
 ['lossless','local','ai'].forEach(function(e){if(state.aud==='child'&&e==='ai')return;
  var b=document.createElement('button');b.className='choice';b.dataset.engine=e;
  b.setAttribute('aria-pressed',state.engine===e);
  b.innerHTML='<b></b><span></span>';b.querySelector('b').textContent=t(ENG_LABEL[e][0]);
  b.querySelector('span').textContent=t(ENG_LABEL[e][1]);
  b.onclick=function(){setEngine(e);};g.appendChild(b);});}
function setEngine(e){state.engine=e;
 document.querySelectorAll('#engGrid .choice').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.engine===e);});}

/* ---------- sliders ---------- */
function buildSliders(){var g=$('sliderGrid');var prev={};
 ['denoise','sharpen','color','contrast'].forEach(function(k){var el=$('sl-'+k);if(el)prev[k]=el.value;});
 g.innerHTML='';
 ['denoise','sharpen','color','contrast'].forEach(function(k){
  var l=document.createElement('label');
  l.innerHTML='<span></span> <output id="out-'+k+'"></output><input id="sl-'+k+'" type="range" min="0" max="100">';
  l.querySelector('span').textContent=t(k);
  var inp=l.querySelector('input');inp.value=prev[k]!=null?prev[k]:Core.useCase(state.use)[k];
  l.querySelector('output').textContent=inp.value;
  inp.oninput=function(){$('out-'+k).textContent=inp.value;};
  g.appendChild(l);});}

/* ---------- photo loading ---------- */
function sha256(buf){if(!crypto.subtle)return Promise.resolve('(unavailable)');
 return crypto.subtle.digest('SHA-256',buf).then(function(h){
  return Array.from(new Uint8Array(h)).map(function(b){return b.toString(16).padStart(2,'0');}).join('');});}
function loadFile(file){return new Promise(function(res,rej){
 var url=URL.createObjectURL(file);var img=new Image();
 img.onload=function(){file.arrayBuffer().then(sha256).then(function(hash){
  res({file:file,name:file.name,url:url,img:img,w:img.naturalWidth,h:img.naturalHeight,
       bytes:file.size,sha:hash});});};
 img.onerror=rej;img.src=url;});}
function showPhoto(p){state.photo=p;var pv=$('preview');pv.src=p.url;pv.hidden=false;pv.alt=p.name;
 $('photoInfo').textContent=p.name+' · '+t('size')+' '+p.w+'×'+p.h+' · '+t('fileSize')+' '+
  Math.round(p.bytes/1024)+' KB · '+t('sha256')+': '+p.sha;
 updateDpi();updateScaleWarn();if(state.use==='repair')drawBrushBase();}
function addFiles(files){var arr=Array.from(files||[]).filter(function(f){return f.type.indexOf('image/')===0;});
 if(!arr.length)return;
 Promise.all(arr.map(loadFile)).then(function(ps){
  showPhoto(ps[0]);
  ps.forEach(function(p){if(!state.queue.some(function(q){return q.name===p.name&&q.sha===p.sha;}))state.queue.push(p);});
  renderQueue();status(ps[0].name+' '+ps[0].w+'×'+ps[0].h);})
 .catch(function(e){status(t('errorMsg')+': '+e.message);});}
function renderQueue(){var ul=$('batchList');ul.innerHTML='';
 $('batchEmpty').hidden=state.queue.length>0;
 state.queue.forEach(function(p,i){var li=document.createElement('li');
  li.textContent=p.name+' '+p.w+'×'+p.h+' ';
  var b=document.createElement('button');b.textContent=t('remove');
  b.onclick=function(){state.queue.splice(i,1);renderQueue();};
  li.appendChild(b);ul.appendChild(li);});}
function samplePhoto(){var c=document.createElement('canvas');c.width=320;c.height=240;var x=c.getContext('2d');
 var g=x.createLinearGradient(0,0,320,240);g.addColorStop(0,'#7ec8e3');g.addColorStop(1,'#f7c873');
 x.fillStyle=g;x.fillRect(0,0,320,240);x.fillStyle='#0b5e57';x.beginPath();x.arc(110,100,46,0,7);x.fill();
 x.fillStyle='#fff';x.font='bold 28px sans-serif';x.fillText('ClearPhoto',130,200);
 c.toBlob(function(b){addFiles([new File([b],'sample.png',{type:'image/png'})]);},'image/png');}

/* ---------- on-device processing ---------- */
function settings(){return{scale:+$('scaleSel').value,provider:$('provSel').value,model:$('modelInput').value.trim(),
 fmt:$('fmtSel').value,quality:+$('qRange').value/100,targetW:+$('targetW').value,face:$('faceChk').checked,
 denoise:+($('sl-denoise')||{value:0}).value,sharpen:+($('sl-sharpen')||{value:0}).value,
 color:+($('sl-color')||{value:0}).value,contrast:+($('sl-contrast')||{value:0}).value};}
function sharpenCanvas(c,amount){if(amount<=0)return c;var x=c.getContext('2d');
 var src=x.getImageData(0,0,c.width,c.height),out=x.createImageData(c.width,c.height);
 var a=amount/100*0.6,k=[0,-a,0,-a,1+4*a,-a,0,-a,0],d=src.data,o=out.data,W=c.width,H=c.height;
 for(var y=0;y<H;y++)for(var px=0;px<W;px++){var idx=(y*W+px)*4;
  for(var ch=0;ch<3;ch++){var sum=0,ki=0;
   for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){
    var sx=Math.min(W-1,Math.max(0,px+dx)),sy=Math.min(H-1,Math.max(0,y+dy));
    sum+=d[(sy*W+sx)*4+ch]*k[ki++];}
   o[idx+ch]=Math.max(0,Math.min(255,sum));}
  o[idx+3]=d[idx+3];}
 x.putImageData(out,0,0);return c;}
function processLocal(p,s,engine){
 var scale=engine==='lossless'?1:s.scale;
 var tw=s.targetW>0&&engine!=='lossless'?s.targetW:Math.round(p.w*scale);
 var th=Math.round(p.h*tw/p.w);
 var c=document.createElement('canvas');c.width=tw;c.height=th;var x=c.getContext('2d');
 x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
 if(engine!=='lossless'){
  x.filter='contrast('+(1+s.contrast/200)+') saturate('+(1+s.color/150)+') brightness('+(1+s.color/600)+')'+
   (s.denoise>0?' blur('+(s.denoise/100*0.6).toFixed(2)+'px)':'');}
 x.drawImage(p.img,0,0,tw,th);x.filter='none';
 if(engine!=='lossless'&&s.sharpen>0&&tw*th<=16000000)sharpenCanvas(c,s.sharpen);
 return new Promise(function(res){var mime=s.fmt==='jpeg'?'image/jpeg':s.fmt==='webp'?'image/webp':'image/png';
  if(engine==='lossless')mime='image/png';
  c.toBlob(function(b){res({blob:b,w:tw,h:th,mime:mime});},mime,s.quality);});}
function dataUrlOf(p){return new Promise(function(res){var r=new FileReader();
 r.onload=function(){res(r.result);};r.readAsDataURL(p.file);});}

/* ---------- AI adapters ---------- */
function getKey(id){return sessionStorage.getItem('cp-key-'+id)||localStorage.getItem('cp-key-'+id)||'';}
function trackedFetch(url,opts){state.fetchCount++;return fetch(url,opts);}
function aiEnhance(p,s){
 var key=getKey(s.provider);
 if(!key)return Promise.reject(new Error(t('needKey')));
 var model=s.model||Core.providerById(s.provider).defaultModel;
 return dataUrlOf(p).then(function(dataUrl){
  if(s.provider==='stability'){
   var fd=new FormData();fd.append('image',p.file);fd.append('output_format','png');
   return trackedFetch('https://api.stability.ai/v2beta/stable-image/upscale/'+(model||'fast'),
    {method:'POST',headers:{Authorization:'Bearer '+key,Accept:'image/*'},body:fd})
    .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();})
    .then(function(b){return blobResult(b);});}
  var req=Core.buildRequest(s.provider,{model:model,scale:s.scale,face:s.face,
    imageDataUrl:dataUrl,endpoint:localStorage.getItem('cp-endpoint-custom')||''});
  if(s.provider==='custom'&&!req.url)throw new Error(t('endpoint'));
  var headers={'Content-Type':'application/json'};
  headers.Authorization=(s.provider==='fal'?'Key ':'Bearer ')+key;
  if(s.provider==='replicate')headers.Prefer='wait';
  return trackedFetch(req.url,{method:'POST',headers:headers,body:JSON.stringify(req.body)})
   .then(function(r){return r.json().catch(function(){throw new Error('HTTP '+r.status);})
     .then(function(j){if(!r.ok)throw new Error((j&&(j.detail||j.error))||('HTTP '+r.status));return j;});})
   .then(function(j){
     if(s.provider==='replicate'&&(j.status==='starting'||j.status==='processing')&&j.urls&&j.urls.get)
       return pollReplicate(j.urls.get,key,0);
     var out=Core.parseOutput(s.provider,j);
     if(!out)throw new Error('No output image in response');
     return fetchImageResult(out);});});}
function pollReplicate(url,key,n){if(n>40)throw new Error('Timeout');
 return new Promise(function(r){setTimeout(r,2000);}).then(function(){
  return trackedFetch(url,{headers:{Authorization:'Bearer '+key}}).then(function(r){return r.json();})
  .then(function(j){if(j.status==='succeeded'){var o=Core.parseOutput('replicate',j);
      if(!o)throw new Error('No output');return fetchImageResult(o);}
    if(j.status==='failed'||j.status==='canceled')throw new Error(j.error||j.status);
    return pollReplicate(url,key,n+1);});});}
function fetchImageResult(out){
 if(out.indexOf('data:')===0)return fetch(out).then(function(r){return r.blob();}).then(blobResult);
 return trackedFetch(out).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();}).then(blobResult);}
function blobResult(b){return new Promise(function(res){var url=URL.createObjectURL(b);var img=new Image();
 img.onload=function(){res({blob:b,w:img.naturalWidth,h:img.naturalHeight,mime:b.type||'image/png'});};
 img.onerror=function(){res({blob:b,w:0,h:0,mime:b.type||'image/png'});};img.src=url;});}

/* ---------- enhance flow ---------- */
function showResult(p,r,engine,s){
 if(state.resultUrl)URL.revokeObjectURL(state.resultUrl);
 state.resultUrl=URL.createObjectURL(r.blob);
 var ext=r.mime==='image/jpeg'?'jpg':r.mime==='image/webp'?'webp':'png';
 state.resultName=Core.applyFilenameTemplate($('tplInput').value,
  {name:p.name,scale:s.scale,engine:engine,width:r.w,height:r.h})+'.'+ext;
 $('cmpBefore').src=p.url;$('cmpAfter').src=state.resultUrl;
 $('cmpBefore').alt=t('original');$('cmpAfter').alt=t('result');
 var dl=$('downloadLink');dl.href=state.resultUrl;dl.download=state.resultName;
 $('resultInfo').textContent=t('result')+' '+r.w+'×'+r.h+' · '+Math.round(r.blob.size/1024)+' KB · '+state.resultName;
 $('resultWrap').hidden=false;syncCompare();updateDpi(r.w,r.h);
 var hist=JSON.parse(localStorage.getItem('cp-history')||'[]');
 hist.unshift({name:p.name,engine:engine,w:r.w,h:r.h,at:new Date().toISOString()});
 localStorage.setItem('cp-history',JSON.stringify(hist.slice(0,50)));renderHistory();}
function syncCompare(){var v=+$('cmpRange').value;$('cmpTop').style.width=v+'%';
 var box=$('compareBox');var img=$('cmpBefore');img.style.width=box.clientWidth+'px';}
function enhanceOne(p){
 var s=settings(),engine=state.engine;
 if(state.use==='repair'&&engine!=='ai')return repairOne(p,false);
 if(engine==='ai'){
   var prov=Core.providerById(s.provider);
   if(!getKey(s.provider)){status(t('needKey'));return Promise.reject(new Error(t('needKey')));}
   if(!confirm(t('confirmUploadMsg')+'\n'+prov.name))return Promise.reject(new Error(t('cancel')));
   status(t('working')+' '+prov.name+'…');
   return aiEnhance(p,s).then(function(r){showResult(p,r,'ai-'+s.provider,s);status(t('doneMsg'));return r;});
 }
 status(t('working'));
 return processLocal(p,s,engine).then(function(r){showResult(p,r,engine,s);status(t('doneMsg'));return r;});}
function enhance(){if(!state.photo){status(t('needPhoto'));return;}
 enhanceOne(state.photo).catch(function(e){
  if(e.message!==t('cancel'))status(t('errorMsg')+': '+e.message+' '+t('corsHelp'));});}
function batchRun(){if(!state.queue.length){status(t('batchEmpty'));return;}
 var i=0;function next(){if(i>=state.queue.length){status(t('doneMsg'));return;}
   var p=state.queue[i++];showPhoto(p);
   enhanceOne(p).then(function(){var a=document.createElement('a');
     a.href=state.resultUrl;a.download=state.resultName;a.click();next();})
   .catch(function(e){status(t('errorMsg')+': '+p.name+' '+e.message);next();});}
 next();}

/* ---------- DPI / cost / warnings ---------- */
function updateDpi(w,h){var p=state.photo;var W=w||(p?p.w*settings().scale:0),H=h||(p?p.h*settings().scale:0);
 if(!W){$('dpiOut').textContent='';return;}
 var ps=Core.printSize(W,H,+$('dpiSel').value);
 $('dpiOut').textContent=t('printAt')+' '+ps.widthCm+'×'+ps.heightCm+' cm ('+ps.widthIn+'×'+ps.heightIn+' in) @ '+ps.dpi+' DPI';}
function updateCost(){var s=settings();var c=Core.estimateCost(s.provider,Math.max(1,state.queue.length),s.model);
 $('costOut').textContent=t('costEst')+': '+(c.known?('US$'+c.total+' (~US$'+c.perImage+' × '+Math.max(1,state.queue.length)+')'):'—')+' · '+t('costDisclaimer');}
function updateScaleWarn(){var p=state.photo;var w=p?Core.scaleWarning(p.w,p.h,settings().scale):null;
 $('scaleWarn').hidden=!w;$('scaleWarn').textContent=w?t('scaleWarnLarge'):'';}

/* ---------- AI agent slots ---------- */
var GUIDE={
 hf:['PAID OPTIONAL — free accounts get no inference credits. Register / sign in at Hugging Face','Settings → Access Tokens → New token (Read is enough to start; never share it)','Note: free accounts currently get no monthly inference credits — buy credits or PRO before AI calls','Paste the hf_… token below, choose an upscaling model id, then Test'],
 replicate:['PAID OPTIONAL (about US$0.002/image). Sign in to Replicate (GitHub login works)','Account → API tokens → Create token','Add billing and set a spend limit in account settings','Paste the r8_… token below (default model nightmareai/real-esrgan), then Test'],
 fal:['PAID OPTIONAL (prepaid credits). Sign in to fal.ai dashboard','Dashboard → API Keys → Create key','Buy prepaid credits and watch usage in Billing','Paste the key below, pick a model (clarity-upscaler / topaz), then Test'],
 stability:['FREE FIRST: register at Stability AI Platform — new accounts get 25 free credits, no credit card required to start','Account → API Keys → create key','Use the free credits first (Fast Upscale = 2 credits, so about 12 free images); only buy credits if you choose (1 credit = US$0.01)','Paste the sk-… key below, choose fast/conservative/creative, then Test'],
 custom:['Run your own LOCAL server (e.g. ComfyUI / Real-ESRGAN on localhost — photos stay on your machine) or a proxy server that accepts JSON {image, scale, face_enhance}','Return JSON {image_url} or {image: data-url}; enable CORS for this page','Optional: protect it with a bearer key','Enter the endpoint URL and key below, then Test']};
function tierLabel(p){return t(p.tier==='free'?'tierFree':p.tier==='paid'?'tierPaid':'tierAdvanced');}
function sortedProviders(){var rank={free:0,paid:1,advanced:2};return Core.PROVIDERS.slice().sort(function(a,b){return rank[a.tier]-rank[b.tier];});}
function buildSlots(){var wrap=$('slotList');wrap.innerHTML='';
 var intro=document.createElement('p');intro.className='note';intro.textContent=t('freeFirstNote');wrap.appendChild(intro);
 var loc=document.createElement('div');loc.className='slot';
 loc.innerHTML='<h3>'+t('localTitle')+'</h3><p class="note">'+t('localNote')+'</p>'+
  Core.LOCAL_OPTIONS.map(function(o){return '<p class="note"><b>'+o.name+'</b> ['+t('tierLocal')+' · '+o.status+']<br>'+o.hardware+'<br>'+o.note+
   (o.url?' <a target="_blank" rel="noopener" href="'+o.url+'">'+t('openOfficial')+'</a>':'')+'</p>';}).join('');
 wrap.appendChild(loc);
 sortedProviders().forEach(function(p,idx){
  var d=document.createElement('div');d.className='slot';d.dataset.provider=p.id;
  var saved=getKey(p.id);
  d.innerHTML='<h3>'+(idx+1)+'. '+p.name+' — '+tierLabel(p)+'</h3>'+
   '<p class="note">'+t('priceNote')+': '+p.priceNote+' ('+t('checkedOn')+' '+Core.CHECKED_DATE+')</p>'+
   '<p class="note">'+p.corsNote+'</p>'+
   '<details><summary>'+t('guideSteps')+'</summary><ol>'+
   GUIDE[p.id].map(function(s){return '<li>'+s+'</li>';}).join('')+'</ol>'+
   (p.signupUrl?'<p><a target="_blank" rel="noopener" href="'+p.signupUrl+'">'+t('openOfficial')+'</a> · '+
     '<a target="_blank" rel="noopener" href="'+p.keysUrl+'">'+t('openKeys')+'</a> · '+
     '<a target="_blank" rel="noopener" href="'+p.docsUrl+'">Docs</a></p>':'')+'</details>'+
   (p.id==='custom'?'<label>'+t('endpoint')+'<input type="url" class="ep" placeholder="https://your-server.example/enhance"></label>':'')+
   '<label>'+t('model')+'<input type="text" class="md" value="'+(localStorage.getItem('cp-model-'+p.id)||p.defaultModel)+'" placeholder="'+p.modelHint+'"></label>'+
   '<label>'+t('keyInput')+'<input type="password" class="ki" autocomplete="off" placeholder="'+(saved?Core.maskKey(saved):'••••••••')+'"></label>'+
   '<p class="note kstat">'+(saved?t('keySaved')+': '+Core.maskKey(saved):t('keyNone'))+'</p>'+
   '<label class="check"><input type="checkbox" class="rem"> <span>'+t('rememberKey')+'</span></label>'+
   '<div class="row wrap"><button class="save primary">'+t('saveKey')+'</button>'+
   '<button class="test">'+t('testKey')+'</button><button class="del danger">'+t('deleteKey')+'</button></div>'+
   '<p class="note">'+t('testWarn')+'</p><p class="note tout" aria-live="polite"></p>';
  if(p.id==='custom')d.querySelector('.ep').value=localStorage.getItem('cp-endpoint-custom')||'';
  d.querySelector('.save').onclick=function(){saveSlot(p,d);};
  d.querySelector('.del').onclick=function(){sessionStorage.removeItem('cp-key-'+p.id);
    localStorage.removeItem('cp-key-'+p.id);buildSlots();};
  d.querySelector('.test').onclick=function(){testSlot(p,d);};
  d.querySelector('.ki').addEventListener('paste',function(){setTimeout(function(){
    var g=Core.guessProvider(d.querySelector('.ki').value);
    if(g&&g!==p.id)d.querySelector('.tout').textContent='→ '+Core.providerById(g).name+'?';},0);});
  wrap.appendChild(d);});
 var sel=$('provSel');var cur=sel.value;sel.innerHTML='';
 sortedProviders().forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=p.name+' ('+tierLabel(p)+')';sel.appendChild(o);});
 sel.value=cur&&Core.providerById(cur)?cur:'stability';
 syncModelInput();}
function syncModelInput(){var id=$('provSel').value;
 $('modelInput').value=localStorage.getItem('cp-model-'+id)||Core.providerById(id).defaultModel;updateCost();}
function saveSlot(p,d){var key=d.querySelector('.ki').value.trim();
 var model=d.querySelector('.md').value.trim();
 localStorage.setItem('cp-model-'+p.id,model);
 if(p.id==='custom')localStorage.setItem('cp-endpoint-custom',d.querySelector('.ep').value.trim());
 if(!key){d.querySelector('.tout').textContent=t('keyEmpty');return;}
 var v=Core.validateKeyFormat(p.id,key);
 sessionStorage.removeItem('cp-key-'+p.id);localStorage.removeItem('cp-key-'+p.id);
 (d.querySelector('.rem').checked?localStorage:sessionStorage).setItem('cp-key-'+p.id,key);
 $('provSel').value=p.id;syncModelInput();buildSlots();
 var nd=document.querySelector('.slot[data-provider="'+p.id+'"] .tout');
 if(nd)nd.textContent=t('keySaved')+': '+Core.maskKey(key)+(v.warn?' '+t('keyWarnPrefix'):'');}
function testSlot(p,d){var key=getKey(p.id)||d.querySelector('.ki').value.trim();
 var out=d.querySelector('.tout');
 if(!key){out.textContent=t('keyEmpty');return;}
 var req=Core.testRequest(p.id,{endpoint:p.id==='custom'?d.querySelector('.ep').value.trim():''});
 if(!req.url){out.textContent=t('endpoint');return;}
 out.textContent=t('working');
 var headers={Authorization:(p.id==='fal'?'Key ':'Bearer ')+key};
 trackedFetch(req.url,{method:req.method,headers:headers})
  .then(function(r){out.textContent=(r.ok?t('testOk'):t('testFail')+' HTTP '+r.status)+' · '+p.name;
    if(!r.ok)out.textContent+=' '+t('corsHelp');})
  .catch(function(e){out.textContent=t('testFail')+': '+e.message+' '+t('corsHelp');});}

/* ---------- wizard / presets / history / diagnostics ---------- */
function wizard(){var a={purpose:$('wizPurpose').value,budget:$('wizBudget').value,privacy:$('wizPrivacy').value};
 var r=Core.recommend(a);var out=$('wizOut');
 if(r.engine==='local'){out.innerHTML='<p></p><p class="note"></p>';out.querySelector('p').textContent=t('wizLocalResult');out.querySelector('.note').textContent=t('localTitle')+': '+r.localOptions.map(function(id){return Core.LOCAL_OPTIONS.filter(function(o){return o.id===id;})[0].name;}).join(' → ');setEngine('local');return;}
 out.innerHTML='<p><b>'+t('wizResult')+':</b> '+
  r.providers.map(function(id,i){var p=Core.providerById(id);return (i+1)+'. '+p.name+' ('+tierLabel(p)+')';}).join(' → ')+'</p><p class="note">'+t('freeFirstNote')+'</p>';
 $('provSel').value=r.providers[0];syncModelInput();setEngine('ai');}
function collectSettings(){var s=settings();return{app:'ClearPhotoPro',version:Core.VERSION,use:state.use,
 engine:state.engine,settings:s,lang:state.lang};}
function applySettings(o){if(!o||!o.settings)return;var s=o.settings;
 if(o.use)selectUse(o.use);if(o.engine)setEngine(o.engine);
 $('scaleSel').value=String(s.scale||2);$('provSel').value=s.provider||'stability';
 $('modelInput').value=s.model||'';$('fmtSel').value=s.fmt||'png';
 $('qRange').value=Math.round((s.quality||0.92)*100);$('targetW').value=s.targetW||0;
 $('faceChk').checked=!!s.face;
 ['denoise','sharpen','color','contrast'].forEach(function(k){var el=$('sl-'+k);
   if(el&&s[k]!=null){el.value=s[k];$('out-'+k).textContent=s[k];}});}
function renderPresets(){var all=JSON.parse(localStorage.getItem('cp-presets')||'{}');
 var sel=$('presetSel');sel.innerHTML='';
 Object.keys(all).forEach(function(n){var o=document.createElement('option');o.value=n;o.textContent=n;sel.appendChild(o);});
 sel.onchange=function(){applySettings(all[sel.value]);};}
function renderHistory(){var hist=JSON.parse(localStorage.getItem('cp-history')||'[]');
 var ul=$('historyList');ul.innerHTML='';
 hist.slice(0,20).forEach(function(h){var li=document.createElement('li');
  li.textContent=h.at.slice(0,16).replace('T',' ')+' · '+h.name+' · '+h.engine+' · '+h.w+'×'+h.h;ul.appendChild(li);});}
function downloadText(name,text,type){var a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain'}));a.download=name;a.click();}
function diagnostics(){var lines=['ClearPhoto Pro '+Core.VERSION+' diagnostics',new Date().toISOString(),
 'lang='+state.lang+' mode='+state.mode+' audience='+state.aud+' engine='+state.engine+' use='+state.use,
 'photo='+(state.photo?state.photo.name+' '+state.photo.w+'x'+state.photo.h+' sha256='+state.photo.sha:'none'),
 'queue='+state.queue.length,'ua='+navigator.userAgent];
 Core.PROVIDERS.forEach(function(p){lines.push('provider '+p.id+' key='+(getKey(p.id)?'set(masked)':'none')+
   ' model='+(localStorage.getItem('cp-model-'+p.id)||p.defaultModel));});
 downloadText('clearphoto-diagnostics.txt',lines.join('\n'));}


/* ---------- photo repair (on-device) ---------- */
var DMG_LABEL={fade:['dmgFade','dmgFadeD'],blur:['dmgBlur','dmgBlurD'],dust:['dmgDust','dmgDustD'],
 redeye:['dmgRedeye','dmgRedeyeD'],brush:['dmgBrush','dmgBrushD'],torn:['dmgTorn','dmgTornD'],
 colorize:['dmgColorize','dmgColorizeD'],facebad:['dmgFacebad','dmgFacebadD']};
function buildDmgGrid(){var g=$('dmgGrid');if(!g)return;g.innerHTML='';
 Core.REPAIR_TYPES.forEach(function(r){var b=document.createElement('button');b.className='choice';
  b.setAttribute('aria-pressed',state.dmg===r.id);b.dataset.dmg=r.id;
  b.innerHTML='<b></b><span></span>';b.querySelector('b').textContent=t(DMG_LABEL[r.id][0]);
  b.querySelector('span').textContent=t(DMG_LABEL[r.id][1]);
  b.onclick=function(){selectDmg(r.id);};g.appendChild(b);});
 $('brushHint').textContent=t(state.dmg==='redeye'?'redeyeHint':'brushHint');
 var ai=['torn','colorize','facebad'].indexOf(state.dmg)>=0;
 $('aiRepairBox').open=ai;}
function selectDmg(id){state.dmg=id;buildDmgGrid();
 if(['torn','colorize','facebad'].indexOf(id)>=0&&state.aud!=='child')setEngine('ai');
 else setEngine('local');}
function brushScale(){var p=state.photo;if(!p)return 1;
 return Math.min(1,1280/Math.max(p.w,p.h));}
function drawBrushBase(){var p=state.photo,c=$('brushCanvas');if(!p||!c)return;
 var sc=brushScale();c.width=Math.round(p.w*sc);c.height=Math.round(p.h*sc);
 var x=c.getContext('2d');x.drawImage(p.img,0,0,c.width,c.height);
 if(!state.mask||state.maskW!==c.width||state.maskH!==c.height){
   state.mask=new Uint8Array(c.width*c.height);state.maskW=c.width;state.maskH=c.height;
   state.undoStack=[];state.redoStack=[];state.redPoints=[];}
 paintMaskOverlay();}
function paintMaskOverlay(){var c=$('brushCanvas');if(!state.photo||!state.mask)return;
 var x=c.getContext('2d');x.drawImage(state.photo.img,0,0,c.width,c.height);
 var img=x.getImageData(0,0,c.width,c.height),d=img.data;
 for(var i=0;i<state.mask.length;i++)if(state.mask[i]){
   d[i*4]=255;d[i*4+1]=60;d[i*4+2]=60;d[i*4+3]=200;}
 x.putImageData(img,0,0);
 x.fillStyle='rgba(255,60,60,.9)';
 state.redPoints.forEach(function(pt){x.beginPath();
   x.arc(pt.x*brushScale(),pt.y*brushScale(),10,0,7);x.fill();});}
function pushUndo(){state.undoStack.push({mask:new Uint8Array(state.mask),
 redPoints:state.redPoints.slice()});
 if(state.undoStack.length>30)state.undoStack.shift();state.redoStack=[];}
function canvasPos(e){var c=$('brushCanvas'),r=c.getBoundingClientRect();
 return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};}
function paintAt(pos){var c=$('brushCanvas');
 if(state.dmg==='redeye'){var sc=brushScale();
   state.redPoints.push({x:Math.round(pos.x/sc),y:Math.round(pos.y/sc),
     r:Math.max(8,Math.round(+$('brushSize').value/sc/2))});
   paintMaskOverlay();return;}
 var rad=+$('brushSize').value/2*(c.width/Math.max(1,c.getBoundingClientRect().width));
 var hard=+$('brushHard').value/100;
 for(var y=Math.max(0,Math.floor(pos.y-rad));y<Math.min(c.height,pos.y+rad);y++)
  for(var x=Math.max(0,Math.floor(pos.x-rad));x<Math.min(c.width,pos.x+rad);x++){
   var dist=Math.hypot(x-pos.x,y-pos.y);
   if(dist<=rad*(0.4+0.6*hard))state.mask[y*c.width+x]=1;}
 paintMaskOverlay();}
function photoImageData(p){var sc=Math.min(1,2048/Math.max(p.w,p.h));
 var c=document.createElement('canvas');c.width=Math.round(p.w*sc);c.height=Math.round(p.h*sc);
 var x=c.getContext('2d');x.drawImage(p.img,0,0,c.width,c.height);
 return {img:x.getImageData(0,0,c.width,c.height),canvas:c,scale:sc};}
function scaledMask(w,h){if(!state.mask)return null;
 var out=new Uint8Array(w*h);
 for(var y=0;y<h;y++)for(var x=0;x<w;x++){
   var sx=Math.floor(x/w*state.maskW),sy=Math.floor(y/h*state.maskH);
   out[y*w+x]=state.mask[sy*state.maskW+sx];}
 return out;}
function repairOne(p,interactive){
 var s=settings();status(t('working'));
 return new Promise(function(resolve,reject){
  setTimeout(function(){try{
   var pd=photoImageData(p),img={data:pd.img.data,width:pd.img.width,height:pd.img.height};
   var before=Core.qualityMetrics(img),out=img;
   var str=+$('repStr').value/100;
   if(state.dmg==='fade')out=Core.repairFade(img,str);
   else if(state.dmg==='dust')out=Core.repairDust(img,+$('dustSens').value/100);
   else if(state.dmg==='blur'){out=Core.repairDust(img,0.35);
     var c0=document.createElement('canvas');c0.width=img.width;c0.height=img.height;
     c0.getContext('2d').putImageData(new ImageData(out.data,img.width,img.height),0,0);
     sharpenCanvas(c0,45);out={data:c0.getContext('2d').getImageData(0,0,img.width,img.height).data,
       width:img.width,height:img.height};}
   else if(state.dmg==='redeye'){
     if(interactive&&!state.redPoints.length){status(t('needMask'));reject(new Error(t('needMask')));return;}
     var pts=state.redPoints.map(function(pt){return{x:Math.round(pt.x*pd.scale),
       y:Math.round(pt.y*pd.scale),r:Math.round(pt.r*pd.scale)};});
     out=Core.repairRedEye(img,interactive?pts:null);}
   else if(state.dmg==='brush'||state.dmg==='torn'){
     var m=scaledMask(img.width,img.height);
     if(!m||!m.some(function(v){return v;})){
       if(interactive){status(t('needMask'));reject(new Error(t('needMask')));return;}
       out=Core.repairFade(img,str*0.7);}
     else out=Core.inpaintBrush(img,m);}
   else out=Core.repairFade(img,str*0.7); /* colorize/facebad local fallback: gentle fade fix only */
   var c=document.createElement('canvas');c.width=img.width;c.height=img.height;
   c.getContext('2d').putImageData(new ImageData(out.data,img.width,img.height),0,0);
   var after=Core.qualityMetrics(out);
   $('metricsOut').textContent=t('metrics')+': '+t('mBrightness')+' '+before.brightness+' → '+after.brightness+
     ' · '+t('mContrast')+' '+before.contrast+' → '+after.contrast+
     ' · '+t('mCast')+' '+before.colorCast+' → '+after.colorCast;
   c.toBlob(function(b){var r={blob:b,w:img.width,h:img.height,mime:'image/png'};
     showResult(p,r,'repair-'+state.dmg,s);status(t('repairDone'));resolve(r);},'image/png');
  }catch(e){reject(e);}},30);});}
function aiRepair(){
 var p=state.photo;if(!p){status(t('needPhoto'));return;}
 var s=settings(),prov=Core.providerById(s.provider);
 if(state.aud==='child'){status(t('childNote'));return;}
 if(!getKey(s.provider)){status(t('needKey'));return;}
 if(!confirm(t('confirmUploadMsg')+'\n'+prov.name+'\n'+t('aiRepairBody')))return;
 status(t('working')+' '+prov.name+'…');
 var key=getKey(s.provider);
 var done=function(r){showResult(p,r,'ai-repair-'+state.dmg,s);status(t('repairDone'));};
 var fail=function(e){status(t('errorMsg')+': '+e.message+' '+t('corsHelp'));};
 if(s.provider==='stability'){
   var ep=state.dmg==='colorize'
     ?'https://api.stability.ai/v2beta/stable-image/edit/search-and-recolor'
     :'https://api.stability.ai/v2beta/stable-image/edit/inpaint';
   var fd=new FormData();fd.append('image',p.file);fd.append('output_format','png');
   fd.append('prompt',state.dmg==='colorize'
     ?'natural realistic colours, restore this photograph'
     :'restore the damaged area, match surrounding photo content seamlessly');
   if(state.dmg==='colorize')fd.append('select_prompt','the whole photograph');
   var m=scaledMask(state.maskW,state.maskH);
   if(m&&m.some(function(v){return v;})){
     var mc=document.createElement('canvas');mc.width=state.maskW;mc.height=state.maskH;
     var mx=mc.getContext('2d'),mi=mx.createImageData(mc.width,mc.height);
     for(var i=0;i<m.length;i++){var v=m[i]?255:0;
       mi.data[i*4]=v;mi.data[i*4+1]=v;mi.data[i*4+2]=v;mi.data[i*4+3]=255;}
     mx.putImageData(mi,0,0);
     mc.toBlob(function(mb){fd.append('mask',mb,'mask.png');sendStability();},'image/png');
   } else sendStability();
   function sendStability(){
     trackedFetch(ep,{method:'POST',headers:{Authorization:'Bearer '+key,Accept:'image/*'},body:fd})
     .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();})
     .then(blobResult).then(done).catch(fail);}
   return;
 }
 if(s.provider==='replicate'){
   var model=state.dmg==='facebad'?'tencentarc/gfpgan':(s.model||'nightmareai/real-esrgan');
   dataUrlOf(p).then(function(dataUrl){
     var input=state.dmg==='facebad'?{img:dataUrl,version:'v1.4',scale:2}
       :{image:dataUrl,scale:2,face_enhance:true};
     return trackedFetch('https://api.replicate.com/v1/models/'+model+'/predictions',
       {method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'wait'},
        body:JSON.stringify({input:input})});
   }).then(function(r){return r.json().then(function(j){
       if(!r.ok)throw new Error((j&&(j.detail||j.error))||('HTTP '+r.status));return j;});})
   .then(function(j){
     if((j.status==='starting'||j.status==='processing')&&j.urls&&j.urls.get)
       return pollReplicate(j.urls.get,key,0);
     var out=Core.parseOutput('replicate',j);
     if(!out)throw new Error('No output image in response');
     return fetchImageResult(out);})
   .then(done).catch(fail);
   return;
 }
 status(t('aiRepairBody'));}
/* ---------- ad slot (demo architecture only) ---------- */
function updateAdSlot(){var el=$('adSlot');if(!el)return;
 var paid=localStorage.getItem('cp-paid')==='1';
 var closed=localStorage.getItem('cp-ad-closed')==='1';
 $('paidChk').checked=paid;
 el.hidden=!Core.adSlotVisible({paid:paid,closed:closed,audience:state.aud});}

/* ---------- wiring ---------- */
function init(){
 $('langSel').onchange=function(){state.lang=this.value;localStorage.setItem('cp-lang',state.lang);applyLang();};
 $('modeGeneral').onclick=function(){setMode('general');};
 $('modeAdvanced').onclick=function(){setMode('advanced');};
 document.querySelectorAll('#audRow button').forEach(function(b){
   b.onclick=function(){setAud(b.dataset.aud);buildEngGrid();};});
 $('fontSel').onchange=function(){document.body.classList.remove('font-large','font-xl');
   if(this.value!=='normal')document.body.classList.add('font-'+this.value);};
 $('contrastChk').onchange=function(){document.body.classList.toggle('contrast',this.checked);};
 $('motionChk').onchange=function(){document.body.classList.toggle('reduce-motion',this.checked);};
 $('chooseBtn').onclick=function(e){e.stopPropagation();$('fileInput').click();};
 $('drop').onclick=function(){$('fileInput').click();};
 $('drop').onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();$('fileInput').click();}};
 ['dragover','dragleave','drop'].forEach(function(ev){$('drop').addEventListener(ev,function(e){
   e.preventDefault();$('drop').classList.toggle('drag',ev==='dragover');
   if(ev==='drop')addFiles(e.dataTransfer.files);});});
 document.addEventListener('paste',function(e){var f=[];
   Array.from(e.clipboardData.files||[]).forEach(function(x){f.push(x);});if(f.length)addFiles(f);});
 $('fileInput').onchange=function(){addFiles(this.files);};
 $('camInput').onchange=function(){addFiles(this.files);};
 $('sampleBtn').onclick=function(e){e.stopPropagation();samplePhoto();};
 $('enhanceBtn').onclick=enhance;
 $('cmpRange').oninput=syncCompare;
 $('zoomRange').oninput=function(){$('compareBox').style.transform='scale('+(this.value/100)+')';
   $('compareBox').style.transformOrigin='top left';};
 window.addEventListener('resize',syncCompare);
 $('provSel').onchange=syncModelInput;
 $('modelInput').onchange=function(){localStorage.setItem('cp-model-'+$('provSel').value,this.value.trim());updateCost();};
 $('scaleSel').onchange=function(){updateScaleWarn();updateDpi();};
 $('qRange').oninput=function(){$('qOut').textContent=this.value;};
 $('dpiSel').onchange=function(){updateDpi();};
 $('batchAddBtn').onclick=function(){$('fileInput').click();};
 $('batchRunBtn').onclick=batchRun;
 $('wizBtn').onclick=wizard;
 $('deleteAllBtn').onclick=function(){Core.PROVIDERS.forEach(function(p){
   sessionStorage.removeItem('cp-key-'+p.id);localStorage.removeItem('cp-key-'+p.id);});buildSlots();};
 $('presetSaveBtn').onclick=function(){var n=$('presetName').value.trim()||'Preset';
   var all=JSON.parse(localStorage.getItem('cp-presets')||'{}');
   all[n]=Core.stripKeys(collectSettings());
   localStorage.setItem('cp-presets',JSON.stringify(all));renderPresets();};
 $('presetExportBtn').onclick=function(){
   downloadText('clearphoto-settings.json',JSON.stringify(Core.stripKeys(collectSettings()),null,2),'application/json');};
 $('presetImportInput').onchange=function(){var f=this.files[0];if(!f)return;
   f.text().then(function(txt){applySettings(Core.stripKeys(JSON.parse(txt)));status(t('doneMsg'));})
   .catch(function(e){status(t('errorMsg')+': '+e.message);});};
 $('historyClearBtn').onclick=function(){localStorage.removeItem('cp-history');renderHistory();};
 $('diagBtn').onclick=diagnostics;
 document.addEventListener('keydown',function(e){
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='o'){e.preventDefault();$('fileInput').click();}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='e'){e.preventDefault();enhance();}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();
     if(state.resultUrl)$('downloadLink').click();}});
 $('repairBtn').onclick=function(){if(!state.photo){status(t('needPhoto'));return;}
   repairOne(state.photo,true).catch(function(e){
     if(e.message!==t('needMask'))status(t('errorMsg')+': '+e.message);});};
 $('aiRepairBtn').onclick=aiRepair;
 var bc=$('brushCanvas');
 bc.addEventListener('pointerdown',function(e){if(!state.photo)return;
   e.preventDefault();bc.setPointerCapture(e.pointerId);pushUndo();
   state.painting=true;paintAt(canvasPos(e));});
 bc.addEventListener('pointermove',function(e){if(state.painting&&state.dmg!=='redeye')
   paintAt(canvasPos(e));});
 ['pointerup','pointercancel'].forEach(function(ev){
   bc.addEventListener(ev,function(){state.painting=false;});});
 $('undoBtn').onclick=function(){if(!state.undoStack.length)return;
   state.redoStack.push({mask:new Uint8Array(state.mask),redPoints:state.redPoints.slice()});
   var u=state.undoStack.pop();state.mask=u.mask;state.redPoints=u.redPoints;paintMaskOverlay();};
 $('redoBtn').onclick=function(){if(!state.redoStack.length)return;
   state.undoStack.push({mask:new Uint8Array(state.mask),redPoints:state.redPoints.slice()});
   var u=state.redoStack.pop();state.mask=u.mask;state.redPoints=u.redPoints;paintMaskOverlay();};
 $('clearMaskBtn').onclick=function(){pushUndo();
   state.mask=new Uint8Array(state.maskW*state.maskH);state.redPoints=[];paintMaskOverlay();};
 [['brushSize','brushSizeOut'],['brushHard','brushHardOut'],
  ['repStr','repStrOut'],['dustSens','dustSensOut']].forEach(function(pair){
   $(pair[0]).oninput=function(){$(pair[1]).textContent=this.value;};});
 $('adCloseBtn').onclick=function(){localStorage.setItem('cp-ad-closed','1');updateAdSlot();};
 $('paidChk').onchange=function(){localStorage.setItem('cp-paid',this.checked?'1':'0');updateAdSlot();};
 applyLang();setMode(state.mode);selectUse('oldphoto');renderQueue();renderPresets();renderHistory();
 if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)
   navigator.serviceWorker.register('sw.js').catch(function(){});
 if(new URLSearchParams(location.search).get('autotest')==='1')autotest();
}

/* ---------- in-browser autotest (used by tests, ?autotest=1) ---------- */
function autotest(){
 var R=[];function ok(name,cond){R.push({name:name,pass:!!cond});}
 var realFetch=window.fetch;var netCalls=0;
 window.fetch=function(){netCalls++;return Promise.reject(new TypeError('Failed to fetch (mock CORS)'));};
 samplePhoto();
 var tries=0;
 (function waitPhoto(){ if(state.photo||++tries>40) run(); else setTimeout(waitPhoto,300); })();
 function run(){
  ok('sample loaded',!!state.photo&&state.photo.w===320);
  ok('sha256 present',state.photo&&/^[0-9a-f]{64}$/.test(state.photo.sha));
  ok('key slots <=5 (+local list)',document.querySelectorAll('.slot[data-provider]').length===5);
  ok('i18n counts equal',Object.values(I18n.I18N).every(function(d){
    return Object.keys(d).length===Object.keys(I18n.I18N['zh-Hant']).length;}));
  setMode('advanced');ok('advanced visible',!$('advCard').hidden);
  setMode('general');ok('general hides advanced, photo kept', $('advCard').hidden&&!!state.photo);
  setMode('advanced');
  selectUse('lossless');
  enhanceOne(state.photo).then(function(r){
    ok('lossless same size PNG',r.w===320&&r.h===240&&r.mime==='image/png');
    ok('local mode zero network',netCalls===0);
    selectUse('print');$('scaleSel').value='2';
    return enhanceOne(state.photo);
  }).then(function(r){
    ok('local enhance 2x output',r.w===640&&r.h===480);
    ok('compare slider exists',!!$('cmpRange')&&!$('resultWrap').hidden);
    ok('no horizontal overflow',document.documentElement.scrollWidth<=window.innerWidth+1);
    ok('aria labels',!!document.querySelector('[aria-live]')&&!!$('cmpRange').getAttribute('aria-label'));
    /* fake key honest error */
    sessionStorage.setItem('cp-key-replicate','r8_faketestkey123456');
    $('provSel').value='replicate';setEngine('ai');
    var origConfirm=window.confirm;window.confirm=function(){return true;};
    return enhanceOne(state.photo).then(function(){ok('fake key must fail',false);},
      function(e){ok('fake key honest error',/Failed to fetch|mock/.test(e.message));})
     .then(function(){window.confirm=origConfirm;
       sessionStorage.removeItem('cp-key-replicate');
       var exp=Core.stripKeys({settings:{apiKey:'r8_secretsecret'},x:1});
       ok('export strips keys',!Core.containsKeyLike(exp)&&!JSON.stringify(exp).includes('secret'));
       var rec=Core.recommend({purpose:'face',budget:'payg',privacy:'upload'});
       ok('wizard free-first stability, replicate paid optional',rec.providers[0]==='stability'&&rec.providers[1]==='replicate');
       ok('wizard local privacy',Core.recommend({privacy:'local'}).engine==='local');
       setAud('child');ok('child hides agents',$('agentsCard').hidden&&state.engine!=='ai');
       setAud('adult');
       window.fetch=realFetch;
       var pre=$('autotest-results');pre.hidden=false;
       pre.textContent=JSON.stringify({passed:R.filter(function(x){return x.pass;}).length,
         total:R.length,results:R});
       document.title='AUTOTEST-DONE';
     });
  }).catch(function(e){var pre=$('autotest-results');pre.hidden=false;
    pre.textContent=JSON.stringify({passed:0,total:R.length,error:String(e),results:R});
    document.title='AUTOTEST-DONE';});
 }
}
document.addEventListener('DOMContentLoaded',init);
})();
