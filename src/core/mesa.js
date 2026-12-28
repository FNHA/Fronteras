/* ===== LA MESA: asientos seguros, anfitrión desde el móvil, nombres, pausa, relevo por un bot y final rápido =====
   Con varios móviles alrededor de una tele, nadie debería levantarse a tocar el portátil. */
const UP={},BOOT=Date.now(),SEATK=()=>GAME.id+'-asientos',HOSTK=()=>GAME.id+'-anfitrion';
const phoneUp=pid=>!!ROOM&&ROOM.phones().some(p=>p.peer===pid);
/* ¿lleva fuera más de ms? Tras recargar la tele se da el mismo margen para volver */
function away(pid,ms){if(phoneUp(pid)){UP[pid]=Date.now();return false;}return Date.now()-(UP[pid]||BOOT)>ms;}
function seatMap(){if(!UI.seats){try{UI.seats=JSON.parse(localStorage.getItem(SEATK())||'{}')||{};}catch(e){UI.seats={};}}return UI.seats;}
const seatSave=()=>{try{localStorage.setItem(SEATK(),JSON.stringify(UI.seats));}catch(e){}};
/* asiento válido de un móvil: el primero que se sienta se lo queda; otro solo puede ocuparlo si aquel lleva 12 s fuera */
function seatOk(pid){if(!ROOM)return -1;const s=ROOM.seatOf(pid);if(s<0||s>=8)return -1;const M=seatMap(),o=M[s];if(o===pid)return s;if(o&&!away(o,12000))return -1;Object.keys(M).forEach(k=>{if(M[k]===pid)delete M[k];});M[s]=pid;seatSave();return s;}
function seatFree(pid){const M=seatMap();let c=false;Object.keys(M).forEach(k=>{if(M[k]===pid&&ROOM.seatOf(pid)!==+k){delete M[k];c=true;}});if(c)seatSave();}
function takenSeats(){if(!ROOM)return [];const o=[];ROOM.phones().forEach(p=>{seatFree(p.peer);const s=seatOk(p.peer);if(s>=0&&!o.includes(s))o.push(s);});return o;}
/* ---------- anfitrión 👑: el primer móvil que entra; puede pasar el mando a otro ---------- */
function setHost(k){UI.host=k;try{localStorage.setItem(HOSTK(),k||'');}catch(e){}}
function hostPid(){if(!ROOM)return null;if(UI.host===undefined)try{UI.host=localStorage.getItem(HOSTK())||null;}catch(e){UI.host=null;}if(UI.host&&!away(UI.host,45000))return UI.host;const P=ROOM.phones().filter(p=>seatOk(p.peer)>=0);if(!P.length)return null;setHost(P[0].peer);return UI.host;}
const hostSeat=()=>{const h=hostPid();return h&&phoneUp(h)?seatOk(h):-1;};
/* ---------- pausa ---------- */
/* la puede pedir y quitar cualquiera, desde la tele o desde su móvil. Para todos los relojes: turno, sorteo y espera de dados y apuestas (GAME.onPause) */
const shiftT=(g,d)=>{if(!(d>0))return;if(g.tT0)g.tT0+=d;if(g.ro&&g.ro.doneAt)g.ro.doneAt+=d;};
function pauseSet(on,by){if(!G||G.phase==='over'||!!G.paused===!!on)return;if(on){G.paused=Date.now();G.pby=by>=0&&G.players[by]?by:-1;if(typeof voz==='function')voz('pausa');if(GAME.onPause)GAME.onPause(true,0);}else{const d=Date.now()-G.paused;shiftT(G,d);UI.actAt=Date.now();G.paused=0;if(GAME.onPause)GAME.onPause(false,d);}changed();pushState(true);}
const pauseBy=()=>G&&G.paused&&G.pby>=0&&G.players[G.pby]?G.players[G.pby].name:'';
/* al recuperar una partida guardada no cuenta el tiempo que ha estado cerrada */
function thaw(g){(g.players||[]).forEach(p=>{p.color=OLDC[p.color]||p.color;});if(!g.paused&&g.svAt)shiftT(g,Date.now()-g.svAt);}
/* ---------- relevo: un bot juega por quien se levanta o pierde la conexión, y puede volver cuando quiera ---------- */
function subOn(i){const p=G&&G.players[i];if(!p||p.ai>0||G.phase==='over')return;p.ai=2;p.sub=1;UI.actAt=Date.now()+600;log(`🤖 Un bot juega por ${p.name} hasta que vuelva`);toast(`🤖 Un bot juega por <b>${esc(p.name)}</b> hasta que vuelva`);changed();}
function subOff(i){const p=G&&G.players[i];if(!p||!p.sub)return;p.ai=0;delete p.sub;if(G.current===i&&G.phase==='play'){G.tKey=null;}log(`🙋 ${p.name} vuelve a jugar`);toast(`🙋 <b>${esc(p.name)}</b> vuelve a jugar`);changed();}
/* el móvil de quien tiene el turno no responde */
function lostNow(){if(!G||!ROOM||G.phase!=='play'||isAI(G.current))return -1;const o=seatMap()[G.current];return o&&!phoneOf(G.current)&&!UI.localOk&&away(o,4000)&&ROOM.phones().length?G.current:-1;}
/* ---------- final rápido: cuando ya solo quedan bots ---------- */
const humansOut=()=>!!G&&G.phase==='play'&&!G.turbo&&!G.players.some((p,i)=>(!p.ai||p.sub)&&!(GAME.dead&&GAME.dead(G,i)));
function turboOn(){if(!humansOut())return;G.turbo=true;pauseSet(false);toast('⏩ Final rápido');changed();}
/* ---------- órdenes del anfitrión ---------- */
const HOSTA=['n','ai','mode','start','express','continue','pause','sub','turbo','skip','again','menu','ritmo'];
function hostCmd(c){const k=c.k;if(!HOSTA.includes(k))return;const m=UI.menu,lob=!G;if(['n','ai','mode','start','express','continue'].includes(k)!==lob)return;
  if(k==='n'){readMenuSafe();const n=m.n+(+c.d>0?1:-1);if(n<GAME.minP||n>GAME.maxP)return;m.n=n;menuSave();render();lobbyAll();}
  else if(k==='ai'){readMenuSafe();const i=+c.i;if(!(i>=0&&i<m.n)||takenSeats().includes(i))return;m.ai[i]=(m.ai[i]+1)%4;menuSave();render();lobbyAll();}
  else if(k==='mode'){readMenuSafe();if(GAME.setMode&&GAME.setMode(String(c.v))){render();lobbyAll();}}
  else if(k==='start'){readMenuSafe();UI.modal=null;newGame();render();}
  else if(k==='express'){if(GAME.express)GAME.express();}
  else if(k==='continue')goOn();
  else if(k==='pause')pauseSet(!G.paused);
  else if(k==='sub'){const i=+c.i;if(!G.players[i])return;G.players[i].sub?subOff(i):subOn(i);}
  else if(k==='turbo')turboOn();
  else if(k==='skip'){if(G.phase==='order')roDone();else if(UI.skip)UI.skip();}
  else if(k==='ritmo'){G.opts.ritmo=((+G.opts.ritmo||0)+1)%5;changed();}
  else if(k==='again'){if(G.phase==='over')again();}
  else if(k==='menu')toMenu();}
function goOn(){const s=hasSave();if(!s)return;thaw(s);G=s;UI.modal=null;UI.busy=false;if(G.paused)pauseSet(false);if(G.phase==='play'&&!G.tKey)startTurn();changed();}
function again(){const m=UI.menu,ov=G.ov;m.n=G.players.length;G.players.forEach((p,i)=>{m.names[i]=p.name;m.ai[i]=p.sub?0:p.ai;});UI.modal=null;newGame(ov&&ov.opts&&!ov.opts.camp?ov:null);render();}
function toMenu(){if(G&&G.phase!=='over')save();UI.modal='menu';G=null;render();lobbyAll();}
const cleanName=n=>String(n||'').replace(/[<>&"'`]/g,'').replace(/\s+/g,' ').trim().slice(0,14);
/* órdenes que llegan antes de empezar o que no dependen del turno */
function mesaCmd(pid,seat,d){if(d.a==='host'){if(pid===hostPid())hostCmd(d);return true;}
  if(d.a==='crown'){if(pid===hostPid()){const o=seatMap()[+d.i];if(o&&phoneUp(o)&&o!==pid){setHost(o);toast(`👑 Ahora manda <b>${esc((G?G.players[+d.i]:{name:UI.menu.names[+d.i]}).name)}</b>`);G?pushState(true):lobbyAll();}}return true;}
  if(d.a==='name'){const n=cleanName(d.n);if(seat<0||!n)return true;if(!G){readMenuSafe();if(seat<UI.menu.n){UI.menu.names[seat]=n;menuSave();if(UI.modal==='menu')render();lobbyAll();}}else if(G.players[seat]){G.players[seat].name=n;changed();}return true;}
  if(d.a==='pause'){if(G&&seat>=0)pauseSet(!!d.on,seat);return true;}
  if(d.a==='rest'){if(G&&seat>=0)G.players[seat].sub?subOff(seat):subOn(seat);return true;}
  return false;}
/* ---------- móvil ---------- */
const hb=(k,l,c,x)=>`<button class="btn ${c||''}" data-act="phost" data-k="${k}"${x||''}>${l}</button>`;
function hostLobby(L){const H=L.host;if(!H)return '';return `<div class="pbox phst"><h3>👑 Diriges la partida</h3><div class="stp"><button class="btn" data-act="phost" data-k="n" data-d="-1">−</button><b>${L.names.length} jugadores</b><button class="btn" data-act="phost" data-k="n" data-d="1">+</button></div>${hb('start','▶ Empezar la partida','pri big')}${H.sv?hb('continue','↩ Continuar la guardada'):''}${H.sum?`<p class="sub">${H.sum}</p>`:''}${H.modes?`<div class="pmodes">${H.modes.map(m=>`<button class="${m[0]===H.mode?'on':''}" data-act="phost" data-k="mode" data-v="${m[0]}"><b>${m[1]} ${m[2]}</b><small>${m[3]}</small></button>`).join('')}</div>`:''}${H.exp?hb('express',H.exp,'gold'):''}</div>`;}
function hostGame(S){const H=S.host;if(!H)return '';const o=S.phase==='over';return `<details class="pbox phst"${PAD.hostOpen||o?' open':''}><summary data-act="phopen">👑 Dirigir la partida</summary>${o?hb('again','🔁 Revancha','pri big')+hb('menu','☰ Volver al menú'):`${H.lost>=0?`<p>📴 El móvil de <b>${esc(S.names[H.lost])}</b> no responde.</p>${hb('sub','🤖 Que siga un bot por ahora','pri',` data-i="${H.lost}"`)}`:''}${H.out?hb('turbo','⏩ Solo quedan bots: acabar rápido','pri big'):''}<div class="two">${hb('pause',S.paused?'▶ Seguir':'⏸️ Pausa')}${hb('ritmo','🤖 Bots: '+H.ritmo)}</div>${H.subs.map(([i,on])=>hb('sub',on?`🙋 Devolver el sitio a ${esc(S.names[i])}`:`🤖 Bot por ${esc(S.names[i])}`,'sm',` data-i="${i}"`)).join('')}${H.pass.length?`<p class="sub">Pasar el mando a:</p>${H.pass.map(i=>`<button class="btn sm" data-act="pcrown" data-i="${i}">👑 ${esc(S.names[i])}</button>`).join('')}`:''}${PAD.sure?hb('menu','¿Seguro? Toca otra vez para salir al menú','red sm'):'<button class="btn sm" data-act="psure">☰ Salir al menú (se guarda)</button>'}`}</details>`;}
/* lo que la tele cuenta al móvil sobre la mesa */
function mesaSnap(pid){const seat=seatOk(pid),h=pid===hostPid(),o={taken:takenSeats(),you:seat,crown:hostSeat(),paused:!!G.paused,pby:pauseBy(),sub:seat>=0&&!!(G.players[seat]||{}).sub};
  if(h)o.host={lost:lostNow(),out:humansOut(),ritmo:['normal','rápidos','muy rápidos','al instante','resumidos'][+opt('ritmo')||0],subs:G.players.map((p,i)=>[i,!!p.sub]).filter(([i,on])=>i!==seat&&(on||(!G.players[i].ai&&!(GAME.dead&&GAME.dead(G,i))))),pass:o.taken.filter(i=>i!==seat)};return o;}

/* tecla P en la tele: pausa y seguir */
addEventListener('keydown',e=>{if(PAD.on||!G||UI.modal||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!/^p$/i.test(e.key)||/^(INPUT|SELECT|TEXTAREA)$/.test((e.target||{}).tagName||''))return;pauseSet(!G.paused);});
