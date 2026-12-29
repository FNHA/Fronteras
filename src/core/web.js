/* ===== web: actualización automática y copia sin conexión =====
   Solo actúan en la web publicada (window.__BUILD lo pone build.py). */
function offHTML(){
  const O=UI.off,on=navigator.onLine!==false;let h='';
  if(!on)h+='<span class="offw">📴 Sin internet: se juega con la copia guardada. Los móviles no pueden conectarse.</span>';
  if(O&&O.ready)h+='<span class="offok">📴 Listo para jugar sin conexión</span>';
  else if(O&&O.fail)h+=`<span class="offw">⚠️ No se pudo guardar todo para jugar sin conexión (faltan ${O.fail} archivos). Se reintentará.</span>`;
  else if(O&&O.tot)h+=`<span class="offp">📦 Guardando el juego para jugar sin conexión… ${Math.floor(100*O.n/O.tot)}%</span>`;
  if(UI.instEv)h+='<button class="btn" data-act="install">⬇️ Instalar como aplicación</button>';
  return h;
}
/* copia sin conexión: solo en la tele (los móviles del QR necesitan internet igualmente) */
(function(){
  if(!('serviceWorker' in navigator)||!window.__BUILD||!window.isSecureContext||/^#j=/.test(location.hash))return;
  const upd=()=>{const el=document.getElementById('offl');if(el)el.innerHTML=offHTML();};
  navigator.serviceWorker.addEventListener('message',e=>{const m=e.data||{};
    if(m.t==='swprog'){UI.off={n:m.n,tot:m.tot};upd();}
    else if(m.t==='swready'){const first=!UI.off||!UI.off.ready;UI.off={ready:true,v:m.v};upd();let seen='';try{seen=localStorage.getItem(GAME.id+'-offv')||'';localStorage.setItem(GAME.id+'-offv',m.v);}catch(x){}if(first&&!seen)toast('✅ Listo para jugar sin conexión en este ordenador');}
    else if(m.t==='swfail'){UI.off={fail:m.bad};upd();}});
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();UI.instEv=e;upd();});
  addEventListener('appinstalled',()=>{UI.instEv=null;upd();toast('✅ Instalado como aplicación');});
  addEventListener('online',upd);addEventListener('offline',upd);
  addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').then(r=>{const ask=()=>{const w=r.active||navigator.serviceWorker.controller;if(w)w.postMessage('status');};ask();navigator.serviceWorker.ready.then(ask);setTimeout(()=>{try{r.update();}catch(x){}},8000);}).catch(()=>{});});
})();
/* actualización automática: si se publica una versión nueva, se recarga sola en un momento tranquilo y sigue la partida */
(function(){
  const B=window.__BUILD;if(!B||!/^https?:/.test(location.protocol))return;
  try{if(sessionStorage.getItem(GAME.id+'-autocont')==='1'){sessionStorage.removeItem(GAME.id+'-autocont');if(!/^#j=/.test(location.hash))setTimeout(()=>{const s=hasSave();if(s){thaw(s);G=s;UI.modal=null;UI.busy=false;changed();toast('✅ Juego actualizado: la partida sigue');}},400);}}catch(e){}
  let want=null,tries=0;
  const calm=()=>{
    if(IDEAS.abierta)return false;
    if(PAD.on){const S=PAD.state;return !(S&&S.phase==='play'&&S.cur===PAD.seat);}
    if(!G)return !(document.activeElement&&/INPUT|SELECT/.test(document.activeElement.tagName));
    if(G.phase==='over')return true;
    return G.phase==='play'&&!UI.busy&&(UI.modal==null)&&UI.acts===0;
  };
  const go=()=>{if(!want)return;if(!calm()&&tries++<200){setTimeout(go,3000);return;}
    try{if(G&&!PAD.on){save();sessionStorage.setItem(GAME.id+'-autocont','1');}}catch(e){}
    try{toast('🔄 Hay una versión nueva: actualizando…');}catch(e){}
    try{navigator.serviceWorker&&navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{});}catch(e){}
    const q=new URLSearchParams(location.search);q.set('v',want);setTimeout(()=>location.replace(location.pathname+'?'+q.toString()+location.hash),1200);want=null;};
  const check=()=>fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.v&&j.v!==B&&!want){want=j.v;tries=0;go();}}).catch(()=>{});
  setTimeout(check,20000);setInterval(check,60000);
})();
