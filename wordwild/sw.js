const name='wordwild-shell-v12'
self.addEventListener('install',event=>event.waitUntil(
  caches.open(name).then(cache=>cache.addAll(['./','./index.html','./style.css?v=12','./panels.mjs?v=12','./economy.mjs?v=12','./wordsmith.mjs?v=12','./game.mjs?v=12','./feedback.mjs?v=12','./lexicon.bin','./licenses.txt'].map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.delete('wordwild-shell-v11')])))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(!url.href.startsWith(self.registration.scope)||event.request.method!=='GET')return
  event.respondWith(caches.open(name).then(async cache=>
    await cache.match(event.request,{ignoreSearch:true})||fetch(event.request)))
})
