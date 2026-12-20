const name='wordwild-shell-v1'
self.addEventListener('install',event=>event.waitUntil(
  caches.open(name).then(cache=>cache.addAll(['./','./index.html','./style.css','./wordsmith.mjs','./game.mjs','./lexicon.bin','./licenses.txt'])).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(!url.href.startsWith(self.registration.scope)||event.request.method!=='GET')return
  event.respondWith(caches.open(name).then(async cache=>
    await cache.match(event.request,{ignoreSearch:true})||fetch(event.request)))
})
