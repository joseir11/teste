const cacheName='farofa-season-20261214-12';
const assets=['./','./assets/season.css?v=8','./manifest.webmanifest','./fm192.png','./fm512.png',...['squad','forward','athletes','coach','deal','draw','faces','manager','stands','training','trophy'].map(n=>'./media/'+n+'.webp')];
const urls=new Set(assets.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await c.addAll(assets.map(x=>new Request(x,{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('farofa-season-')&&k!==cacheName)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 const nav=req.mode==='navigate'&&[self.registration.scope,self.registration.scope+'index.html'].includes(u.origin+u.pathname);
 if(nav&&[...u.searchParams.keys()].some(k=>k!=='v'))return;
 if(!nav&&!urls.has(req.url))return;
 e.respondWith((async()=>{
 const c=await caches.open(cacheName);
 try{
 const res=await fetch(req);
 if(res.ok&&!nav)await c.put(req,res.clone());
 return res
 }catch{return await c.match(nav?self.registration.scope:req)||Response.error()}
 })())
})
