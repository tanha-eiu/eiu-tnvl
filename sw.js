/* Service worker — cho phép "cài" trang lên màn hình chính như một app.
   Chiến lược: LẤY TỪ MẠNG TRƯỚC, chỉ dùng bản lưu khi mất mạng. Vì vậy mỗi
   lần đẩy bản mới lên GitHub, người dùng mở app là nhận bản mới ngay — không
   bị kẹt bản cũ. Chỉ xử lý tệp cùng nguồn (trang, modules, labs, ảnh);
   KHÔNG đụng tới Apps Script, Firebase hay thư viện ngoài. */
var CACHE = 'tnvl-v1';
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function(res){
      if (res && res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }); }
      return res;
    }).catch(function(){
      return caches.match(req).then(function(hit){ return hit || caches.match('./index.html'); });
    })
  );
});
