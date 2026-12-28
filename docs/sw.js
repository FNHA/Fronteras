/* copia sin conexión del juego */
const V='1a96b109',ID='fronteras',CACHE=ID+'-'+V,FILES=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-mask.png", "a/bad.eacb1e1f.mp3", "a/boom1.7ca222a6.mp3", "a/boom2.f948a5e4.mp3", "a/clash.6b5cdd25.mp3", "a/dice1.960974f6.mp3", "a/dice2.947482e5.mp3", "a/dice3.1f51a326.mp3", "a/good.9ef7c392.mp3", "a/ko.6d71e42c.mp3", "a/land.c9f7d4fe.mp3", "a/m1.bb0aaacf.mp3", "a/m2.99b699a4.mp3", "a/m3.6506bb4e.mp3", "a/roll.1ed50932.mp3", "a/turn.2a84f96c.mp3", "a/v_azar1.442e27f6.mp3", "a/v_azar2.5f54a15a.mp3", "a/v_batalla1.c84a2a03.mp3", "a/v_batalla2.8d462bce.mp3", "a/v_capital1.4cbd9939.mp3", "a/v_capital2.0ad91db2.mp3", "a/v_corona.2a8c1bc2.mp3", "a/v_final1.26f44fe5.mp3", "a/v_final2.0907a735.mp3", "a/v_fuera1.714c6206.mp3", "a/v_fuera2.46cf8a52.mp3", "a/v_horda.338d4c21.mp3", "a/v_inicio1.0f5657de.mp3", "a/v_inicio2.c3e4f003.mp3", "a/v_pausa.aa15ff70.mp3", "a/v_region1.8e0d8919.mp3", "a/v_region2.7d2d3b78.mp3", "a/v_tension.cec2140c.mp3", "a/v_traicion.95b284a2.mp3", "a/v_tregua.a7142cc9.mp3", "a/v_ultima.cf5e370e.mp3", "a/win.950f2dcb.mp3"];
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
