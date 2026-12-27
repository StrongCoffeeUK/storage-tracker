const CACHE='storage-tracker-shell-v2';
const BASE='/storage-tracker/';
const SHELL=['./','./index.html','./styles.css','./app.js','./photos.js','./ai.js','./backup.js','./pwa.js','./labels.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(async cache=>{
    await Promise.allSettled(SHELL.map(path=>cache.add(new Request(path,{cache:'reload'}))));
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('storage-tracker-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(BASE))return;
  // Never cache Supabase data, photos, auth, or user-specific responses.
  const staticAsset=/\.(?:js|css|png|webmanifest)$/.test(url.pathname);
  const navigation=req.mode==='navigate' && (url.pathname===BASE || url.pathname===BASE+'index.html');
  if(!staticAsset&&!navigation)return;
  event.respondWith(fetch(req).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(navigation?new Request(BASE):req,copy));}
    return response;
  }).catch(async()=>{
    const cache=await caches.open(CACHE);
    return (await cache.match(navigation?new Request(BASE):req))||Response.error();
  }));
});
