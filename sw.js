// The build stamps every runtime response with its expected SHA-256.
const expected = {"supplements.json":"d61ad57c5db49a6d27bf5076f7e39d78d6bcbcba21ca8bc4c3a1cd84b215f926","manifest.webmanifest":"6f02d60bfc67f2ab9fdbd268cbc08259407c24238892f0a766eb8cf41e4da356","icon192.png":"bfa415621bb21cdc01b12fa9cd6d2af15c8854061716d4fb2bb23dd211cfad76","icon512.png":"d735a6513ccfe3a182010c7a851962ac5ccde96f3daec30c973690d2c42d1402","content.json":"77c2d3026986e7806f9bea8592a855f669750fed3599580925a1764233694da3","index.html":"4d8ce4cf15d6ad5f3ed87c656755e6fd4d32eb95612ef2e78c11d5170c525e9e"};
const base=self.registration.scope;
const prefix="momo-pages:"+base+":";
const cache=prefix+"28a019446aaf15048e17";
const paths=new Map(Object.keys(expected).map(path=>[new URL(path,base).href,path]));
paths.set(base,"index.html");
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const entries=await Promise.all(Object.entries(expected).map(async ([name,hash])=>{
    const url=new URL(name,base).href;
    const res=await fetch(url,{cache:"reload",redirect:"error",credentials:"same-origin"});
    if(!res.ok||res.type==="opaque")throw Error(name);
    const bytes=await res.clone().arrayBuffer();
    const digest=await crypto.subtle.digest("SHA-256",bytes);
    const hex=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
    if(hex!==hash)throw Error("版の不一致 "+name);
    return [url,res];
  }));
  const next=await caches.open(cache);
  await Promise.all(entries.map(([url,res])=>next.put(url,res)));
  // Wait for existing tabs to close, or an explicit update action.
})()));
self.addEventListener("message",event=>{
 if(event.data==="momo-activate")event.waitUntil(self.skipWaiting());
 if(event.data==="momo-revision")event.ports[0]?.postMessage("28a019446aaf15048e17");
});
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 await self.clients.claim();
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cache)await caches.delete(k);
})()));
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);url.hash="";
 const name=paths.get(url.href);
 if(event.request.method!=="GET"||!name)return;
 event.respondWith((async()=>{
   const saved=await (await caches.open(cache)).match(new URL(name,base).href);
   if(name==="supplements.json"){
     try{const r=await fetch(event.request);if(r.ok)return r}catch{}
   }
   return saved||fetch(event.request);
 })());
});
