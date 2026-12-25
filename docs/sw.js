/* copia sin conexión del juego */
const V='4a039603',ID='fronteras',CACHE=ID+'-'+V,FILES=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-mask.png"];
const tell=m=>self.clients.matchAll({includeUncontrolled:true,type:'window'}).then(cs=>cs.forEach(c=>c.postMessage(m)));
let busy=null;
const precache=()=>busy||(busy=(async()=>{
  const c=await caches.open(CACHE);let n=0,bad=0;const tot=FILES.length,todo=FILES.slice();
  const run=async()=>{while(todo.length){const f=todo.shift();try{if(!(await c.match(f))){let r=/^(\.\/|index\.html|manifest\.webmanifest|icon-)/.test(f)?null:await caches.match(f);if(!r){r=await fetch(f,{cache:'reload'});if(!r.ok)throw 0;}await c.put(f,r);}}catch(x){bad++;}n++;if(n%8===0||n===tot)tell({t:'swprog',n,tot});}};
  await Promise.all([run(),run(),run(),run()]);
  if(!bad){await c.put('ready.txt',new Response(V));tell({t:'swready',v:V});}else tell({t:'swfail',bad});
  busy=null;
})());
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(precache().catch(()=>{}));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith(ID+'-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener('message',e=>{if(e.data!=='status')return;caches.open(CACHE).then(c=>c.match('ready.txt')).then(r=>{if(r)e.source&&e.source.postMessage({t:'swready',v:V});else if(self.navigator.onLine!==false)precache();});});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);if(u.origin!==location.origin)return;
  if(/version\.json$/.test(u.pathname))return;
  if(req.mode==='navigate'){e.respondWith((async()=>{
    try{const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4000);const r=await fetch(req,{signal:ctl.signal});clearTimeout(to);return r;}
    catch(x){return (await caches.match('index.html',{ignoreSearch:true}))||(await caches.match('./',{ignoreSearch:true}))||Response.error();}})());return;}
  e.respondWith((async()=>{
    const hit=await caches.match(req)||await caches.match(req,{ignoreSearch:true});if(hit)return hit;
    try{const r=await fetch(req);if(r.ok&&/\/a\//.test(u.pathname)){const c=await caches.open(CACHE);c.put(req,r.clone());}return r;}catch(x){return Response.error();}})());
});
