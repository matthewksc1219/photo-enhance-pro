/* Offline cache: app shell only. Never cache provider API calls or keys. */
var CACHE='clearphoto-v1.1.0';
var SHELL=['.','index.html','css/app.css','js/core.js','js/i18n.js','js/app.js','assets/icon.svg','manifest.webmanifest'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}));});
self.addEventListener('fetch',function(e){
 if(e.request.method!=='GET')return;
 var u=new URL(e.request.url);
 if(u.origin!==location.origin)return; /* provider calls: network only, never cached */
 e.respondWith(caches.match(e.request).then(function(hit){return hit||fetch(e.request);}));
});
