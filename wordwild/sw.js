const name='wordwild-shell-v11'
self.addEventListener('install',event=>event.waitUntil(
  caches.open(name).then(cache=>cache.addAll(['./','./index.html','./style.css?v=11','./panels.mjs?v=11','./economy.mjs?v=11','./wordsmith.mjs?v=11','./game.mjs?v=11','./feedback.mjs?v=11','./lexicon.bin','./licenses.txt'].map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.delete('wordwild-shell-v10')])))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(!url.href.startsWith(self.registration.scope)||event.request.method!=='GET')return
  event.respondWith(caches.open(name).then(async cache=>
    await cache.match(event.request,{ignoreSearch:true})||fetch(event.request)))
})
