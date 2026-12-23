// The build stamps every runtime response with its expected SHA-256.
const expected = {"LICENSE-icons.txt":"ec839080fbf1d99f0f6cb40b1d8d136d1c231d1feefe3972a8dc09baceceafc2","LICENSE-three.txt":"852e0e8699169bf9f6fdc6bda3e682d078dcbc738b5d33e74df594721bff271d","content.json":"2335f8e2945db825965cda212225d2a1ede277b8f3cc9dd7c8509327d9e3c4aa","icon192.png":"bfa415621bb21cdc01b12fa9cd6d2af15c8854061716d4fb2bb23dd211cfad76","icon512.png":"d735a6513ccfe3a182010c7a851962ac5ccde96f3daec30c973690d2c42d1402","index.html":"5c755741a09cd23f5488bdf0f257b7c4bf45e765741b8d1a83cc3d65f0c3d168","manifest.webmanifest":"6f02d60bfc67f2ab9fdbd268cbc08259407c24238892f0a766eb8cf41e4da356","supplements.json":"d61ad57c5db49a6d27bf5076f7e39d78d6bcbcba21ca8bc4c3a1cd84b215f926","three.module.min.js":"3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6"};
const base=self.registration.scope;
const prefix="momo-pages:"+base+":";
const cache=prefix+"1109a5e998cf52a4253c";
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
 if(event.data==="momo-revision")event.ports[0]?.postMessage("1109a5e998cf52a4253c");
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
