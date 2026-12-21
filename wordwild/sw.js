const name='wordwild-shell-v25'
self.addEventListener('install',event=>event.waitUntil(
  caches.open(name).then(cache=>cache.addAll(['./','./index.html','./style.css?v=16','./panels.mjs?v=25','./economy.mjs?v=25','./wordsmith.mjs?v=25','./game.mjs?v=25','./feedback.mjs?v=16','./clues.mjs?v=23','./speech.mjs?v=19','./lexicon.bin','./licenses.txt'].map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.delete('wordwild-shell-v24')])))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(!url.href.startsWith(self.registration.scope)||event.request.method!=='GET')return
  event.respondWith(caches.open(name).then(async cache=>
    await cache.match(event.request,{ignoreSearch:true})||fetch(event.request)))
})

