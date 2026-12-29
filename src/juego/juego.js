/* ===== FRONTERAS: conquista de territorios para la tele con los móviles como mandos =====
   mundo.js y mapa.js: mapas · reglas.js: reglas y bots · vista.js: dibujo · este archivo: turno, pantallas y mandos */
const SEL={f:-1,t:-1,q:null,pl:null,tool:null,here:false,drag:false,put:1,reg:null,peek:false,key:''};
let TVV=null,PMV=null;
const selClear=()=>{SEL.tool=null;SEL.f=-1;SEL.t=-1;SEL.q=null;};
/* lo que ve quien tiene el mando: igual en la tele y en el móvil */
function env(){if(PAD.on){const S=PAD.state;if(!S||!S.pub)return null;return {s:Object.assign({cards:null},S.pub),me:S.me||{},pi:PAD.seat,names:S.names,colors:S.colors,on:S.phase==='play'&&S.cur===PAD.seat&&!S.ai[PAD.seat],busy:S.busy,q:SEL.q,sel:SEL,skip:S.pub.skip,cur:S.cur,phase:S.phase,pad:true,taken:S.taken||[],ai:S.ai};}
  if(!G)return null;const pi=G.current,ph=phoneOf(pi)&&!SEL.here,pq=UI.pq;return {q:ph?(pq&&pq.k===G.turnN+G.s.sub?pq.q:null):SEL.q,sel:ph&&UI.sel?UI.sel:SEL,remote:ph,s:G.s,me:GAME.privateOf(G,pi),pi,names:G.players.map(p=>p.name),colors:G.players.map(p=>p.color),on:G.phase==='play'&&!isAI(pi),busy:UI.busy,skip:!!UI.skip,cur:pi,phase:G.phase,phone:phoneOf(pi)};}
function gsend(id){if(PAD.on){padSend({a:'act',id});}else doAct(G.current,id);}
function gsel(){if(PAD.on){ROOM.emit('cmd',{a:'sel',f:SEL.f,t:SEL.t,q:SEL.q});GAME.padUpdate();PMV&&PMV.show(SEL.t>=0?SEL.t:SEL.f);}else render();}
/* movimiento de tropas en curso: cuántas quedarían en cada lado con la cantidad elegida */
function moveSt(V){const s=V.s;if(!V.on||V.busy)return null;let f,t,min,max,a0,b0;if(s.sub==='occ'){({from:f,to:t,min,max}=s.occ);a0=s.n[f]+min;b0=s.occ.ex||0;}else if(s.sub==='fort'&&V.sel.f>=0&&V.sel.t>=0&&s.own[V.sel.f]===V.pi&&s.n[V.sel.f]>1){f=V.sel.f;t=V.sel.t;min=1;max=s.n[f]-1;a0=s.n[f];b0=s.n[t];}else return null;
  const q=Math.max(min,Math.min(max,V.q==null?max:V.q));return {f,t,min,max,q,a:a0-q,b:b0+q,occ:s.sub==='occ'};}
/* estado que se pinta en el mapa: con el movimiento ya aplicado, para verlo antes de confirmar */
function previewS(V){const m=moveSt(V);if(!m)return V.s;const n=V.s.n.slice();n[m.f]=m.a;n[m.t]=m.b;return {...V.s,n};}
const goLb=m=>m.occ?`➡️ Avanzar con ${m.q}`:`🚚 Mover ${m.q} y terminar`,goId=m=>m.occ?'occ:'+m.q:`fort:${m.f}:${m.t}:${m.q}`;
function moveBox(V,m,ro){const M=mapOf(V.s);return `<div class="mvb" style="--pc:${V.colors[V.pi]}"><div><small>${esc(M.names[m.f])}</small><b class="mA">${m.a}</b><i>se quedan</i></div><span>➡️<b class="mQ">${m.q}</b></span><div><small>${esc(M.names[m.t])}</small><b class="mB">${m.b}</b><i>${m.occ?'entran':'tendrá'}</i></div></div>`+(ro?'':`${m.max>m.min?`<input type="range" class="rng" min="${m.min}" max="${m.max}" value="${m.q}" aria-label="Tropas que se mueven"><div class="stp">${[[m.min,'Mín'],[m.q-1,'−'],[m.q+1,'+'],[m.max,'Máx']].map(([n,l])=>`<button class="btn" data-act="gx" data-x="q" data-n="${Math.max(m.min,Math.min(m.max,n))}">${l}</button>`).join('')}</div>`:''}<button class="btn pri big mGo" data-act="gx" data-x="send" data-id="${goId(m)}">${goLb(m)}</button>`);}
/* mientras se arrastra el deslizador solo cambian los números (redibujar el botón cortaría el gesto) */
function liveMove(){const V=env(),m=V&&moveSt(V);if(!m)return false;const root=document.getElementById(PAD.on?'pctl':'right'),q=k=>root&&root.querySelector(k);if(!q('.mvb'))return false;q('.mA').textContent=m.a;q('.mB').textContent=m.b;q('.mQ').textContent=m.q;const g=q('.mGo');if(g){g.textContent=goLb(m);g.dataset.id=goId(m);}
  if(PAD.on)GAME.padMap(V);else drawTV();return true;}
let qT=0;
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('rng'))return;SEL.drag=true;SEL.q=+e.target.value;liveMove();if(PAD.on&&!qT)qT=setTimeout(()=>{qT=0;ROOM.emit('cmd',{a:'sel',f:SEL.f,t:SEL.t,q:SEL.q});},70);});
document.addEventListener('change',e=>{if(!e.target.classList||!e.target.classList.contains('rng'))return;SEL.drag=false;SEL.q=+e.target.value;gsel();});
function hlOf(V){if(SEL.pl!=null&&!(V.on&&V.sel.f>=0))return terrs(V.s,SEL.pl);const s=V.s;if(planIs(V)&&!SEL.gt)return terrs(s,V.pi);if(!V.on||V.busy)return [];if(SEL.tool&&SEL.tool.q==='t')return SEL.tool.own?terrs(s,V.pi):s.own.map((o,t)=>t).filter(t=>s.own[t]>=-1&&s.own[t]!==V.pi&&!truce(s,V.pi,s.own[t]));if(s.sub==='atk')return SEL.f>=0?atkNb(s,SEL.f):terrs(s,V.pi).filter(t=>s.n[t]>1&&atkNb(s,t).length);if(s.sub==='fort')return SEL.f>=0?[...linked(s,SEL.f)]:terrs(s,V.pi).filter(t=>s.n[t]>1&&linked(s,t).size);return [];}
/* territorios que se elevan: los que puede atacar el origen elegido (también en la tele cuando se elige desde el móvil) */
function liftOf(V,f){const s=V.s;return V.phase==='play'&&!V.busy&&s.sub==='atk'&&f>=0&&s.own[f]===V.cur&&s.n[f]>1?atkNb(s,f):[];}
function tapT(t){const V=env();if(!V)return;if(!PAD.on)uncurtain();const s=V.s,M=mapOf(s),nm=M.names[t],o=s.own[t],R=M.regs[M.reg[t]],info=`<b>${esc(nm)}</b> · ${esc(R.name)} (+${R.bonus}) · ${o<0?'neutral':esc(V.names[o])} · ${s.n[t]<0?'tropas ocultas':s.n[t]+' tropa'+(s.n[t]===1?'':'s')}`;if(o===-2){toast(`❄️ <b>${esc(nm)}</b> está helado: nadie puede entrar ni pasar`);return;}
  if(SEL.gt&&PAD.on&&!alive(s,V.pi)){if(!ghCan(s,V.pi,SEL.gt,t)){toast(info+'<br>Ahí no se puede lanzar ese suceso');return;}ROOM.emit('cmd',{a:'gh',k:SEL.gt,t});SEL.gt=null;GAME.padUpdate();return;}
  if(planIs(V)){planTap(V,t);return;}
  if(!V.on||V.busy){toast(info);return;}const mine=o===V.pi;
  if(SEL.tool&&SEL.tool.q==='t'){const T=SEL.tool;if(T.own!==mine){toast(T.own?'Tiene que ser un territorio tuyo':'Tiene que ser un territorio enemigo');return;}SEL.tool=null;gsend(`${T.id}:${t}`);return;}
  if(s.sub==='ref'||s.sub==='ini'){if(!mine){toast(info+'<br>Solo puedes reforzar territorios tuyos');return;}if(!s.res){toast('Ya has colocado todas las tropas');return;}const k=Math.min(SEL.put||1e9,s.res,room(s,t));if(k<1){toast(`En el despliegue inicial caben ${INIMAX} tropas como mucho por territorio`);return;}gsend(`put:${t}:${k}`);return;}
  if(s.sub==='atk'){if(mine){if(SEL.f===t){selClear();gsel();return;}if(s.n[t]<2){toast(`${esc(nm)} tiene 1 tropa: hacen falta 2 o más para atacar`);return;}if(!atkNb(s,t).length){toast(`${esc(nm)} no tiene a quién atacar al lado${M.nb[t].filter(u=>s.own[u]!==V.pi).slice(0,3).map(u=>'<br>'+porQueNo(s,V.pi,t,u,i=>V.names[i])).join('')}`);return;}SEL.f=t;SEL.t=-1;gsel();return;}
    if(SEL.f>=0&&atkNb(s,SEL.f).includes(t)){SEL.t=t;gsel();return;}
    const c=terrs(s,V.pi).filter(u=>s.n[u]>1&&atkNb(s,u).includes(t)).sort((a,b)=>s.n[b]-s.n[a]);if(!c.length||(SEL.f>=0&&(casLock(s,t)||truce(s,V.pi,o)))){toast(info+'<br>'+porQueNo(s,V.pi,SEL.f,t,i=>V.names[i]));return;}SEL.f=c[0];SEL.t=t;gsel();return;}
  if(s.sub==='fort'){if(!mine){toast(info+'<br>Aquí solo se mueven tropas entre territorios tuyos');return;}if(SEL.f===t){selClear();gsel();return;}
    if(SEL.f>=0&&linked(s,SEL.f).has(t)){SEL.t=t;SEL.q=null;gsel();return;}if(s.n[t]<2){toast(`${esc(nm)} tiene 1 tropa: no puede enviar`);return;}if(!linked(s,t).size){toast(`${esc(nm)} no está conectado con otros territorios tuyos`);return;}selClear();SEL.f=t;gsel();return;}
  toast(info);}
const gb=(id,label,cls)=>`<button class="btn ${cls||''}" data-act="gx" data-x="send" data-id="${id}">${label}</button>`;
const chip=(x,t,V,extra)=>{const s=V.s,o=s.own[t];return `<button class="tchip" data-act="gx" data-x="${x}" data-t="${t}" style="--pc:${o<0?NEU:V.colors[o]}"><i class="dot"></i><span>${esc(mapOf(s).names[t])}</span><b>${s.n[t]<0?'?':s.n[t]}</b>${extra||''}</button>`;};
const pct=p=>p>.995?'99%':p<.005?'0%':Math.round(p*100)+'%';
const STEPS=[['ref','Refuerzos'],['atk','Ataque'],['fort','Movimiento']];
/* mandos del turno (tele y móvil) */
function ctlHTML(V){return tipHTML(V)+ctlBase(V)+xHTML(V);}
function ctlBase(V){const s=V.s,M=mapOf(s),pi=V.pi,k=V.cur+s.sub+s.tc[pi];if(SEL.key!==k){SEL.key=k;selClear();}
  if(SEL.f>=0&&(s.own[SEL.f]!==pi||s.n[SEL.f]<2))selClear();if(SEL.t>=0&&s.sub==='atk'&&s.own[SEL.t]===pi)SEL.t=-1;
  const lim=V.pad?40:8;let h='';if(s.sub!=='ini')h+=`<div class="steps">${STEPS.map(([a,b])=>`<span class="${a===(s.sub==='occ'?'atk':s.sub)?'on':''}">${b}</span>`).join('')}</div>`;
  if(V.busy)return h+`<div class="rwait">${V.skip?'⚔️ Batalla en la tele…':'💥 …'}</div>${V.skip?'<button class="btn big" data-act="gx" data-x="skip">⏩ Saltar los dados</button>':''}`;
  if(s.sub==='ref'||s.sub==='ini'){const H=V.me.cards||[],b=s.sub==='ref'?bestSet(s,H,pi):null,must=s.sub==='ref'&&H.length>=5;
    h+=`<div class="bign">${s.res}<small>tropa${s.res===1?'':'s'} por colocar</small></div>`;
    if(s.inc&&s.sub==='ref')h+=`<p class="sub">${s.inc}</p>`;
    const pl=s.sub==='ref'&&s.res&&PAD.on?planId(V):null;if(pl)h+=gb(pl.id,`📋 Colocar lo que preparé (${pl.k})`,'gold big');
    if(must)h+='<p class="why">Tienes 5 cartas o más: canjea un trío antes de seguir.</p>';
    if(b)h+=gb('cards',`🃏 Canjear trío: +${b.val}${b.plus>=0?` y +2 en ${esc(M.names[b.plus])}`:''}`,'gold');
    if(s.res){h+=`<div class="seg">${[[1,'1'],[3,'3'],[5,'5'],[0,'Todas']].map(([v,l])=>`<button class="${SEL.put===v?'on':''}" data-act="gx" data-x="put" data-n="${v}">${l}</button>`).join('')}</div><p class="sub">Toca un territorio tuyo en el mapa${V.pad?' o aquí':''} para colocarlas.</p>`;
      const T=terrs(s,pi).filter(t=>enemyNb(s,t).length).sort((a,c)=>s.n[c]-s.n[a]);h+=`<div class="tchips">${T.slice(0,V.pad?lim:4).map(t=>chip('tap',t,V)).join('')}</div>`;}
    else if(!must)h+=s.sub==='ini'?gb('fin','✅ Listo','pri big'):gb('go','⚔️ A la batalla','pri big');
    if(s.undo.length)h+=gb('undo','↩ Deshacer última');return h;}
  if(s.sub==='occ'){const m=moveSt(V);return h+`<div class="won">🏳️ ¡${esc(M.names[m.t])} es tuyo!</div><p class="sub">¿Cuántas tropas avanzan?</p>${moveBox(V,m)}`;}
  if(s.sub==='atk'){const f=SEL.f,t=SEL.t;if(s.rep)h+=`<div class="rep">${esc(s.rep)}</div>`;
    if(f<0){if(!terrs(s,pi).some(t=>s.n[t]>1&&atkNb(s,t).length))h+='<p class="sub">Ningún territorio tuyo puede atacar: hacen falta 2 tropas y un enemigo al lado.</p>';}
    else if(t<0)h+=`<p class="sub">Desde <b>${esc(M.names[f])}</b> (${s.n[f]}). ¿A quién? (probabilidad de conquistar)</p><div class="tchips">${atkNb(s,f).sort((a,b)=>s.n[a]-s.n[b]).slice(0,14).map(u=>chip('tap',u,V,`<em>${s.n[u]<0?'?':pct(oddsAt(s,f,u))}</em>`)).join('')}</div>${(K=>K.length?`<p class="sub nope">${K.map(u=>porQueNo(s,pi,f,u,i=>V.names[i])).join('<br>')}</p>`:'')(M.nb[f].filter(u=>s.own[u]!==pi&&!atkNb(s,f).includes(u)))}<button class="btn" data-act="gx" data-x="clr">✖ Cambiar origen</button>`;
    else{const cx=ctx(s,f,t),p=s.n[t]<0?.5:oddsAt(s,f,t);h+=`<div class="vs"><b>${esc(M.names[f])}<i>${s.n[f]}</i></b><span>⚔️</span><b>${esc(M.names[t])}<i>${s.n[t]<0?'?':s.n[t]}</i></b></div><div class="pbar"><i style="width:${p*100}%"></i><span>${s.n[t]<0?'¿? de conquistar (niebla)':pct(p)+' de conquistar'}</span></div>${cx.L.length?`<p class="sub">${cx.L.filter(z=>z[0]==='a').map(z=>z[1]).join(' · ')||'sin mejoras'} ⚔️ ${cx.L.filter(z=>z[0]==='d').map(z=>z[1]).join(' · ')||'sin mejoras'}</p>`:''}<div class="two">${gb(`atk:${f}:${t}:1`,'🎲 A fondo<small>viendo los dados</small>','pri')}${gb(`atk:${f}:${t}:3`,'💥 Bombardeo<small>resultado directo</small>','red')}</div>${gb(`atk:${f}:${t}:0`,'🎲 Una sola tirada')}<button class="btn" data-act="gx" data-x="clr">✖ Elegir otro</button>`;}
    return h+`${f<0?'':'<hr>'}${gb('mov','➡️ Terminar ataques')}`;}
  if(s.sub==='fort'){const f=SEL.f,t=SEL.t;h+='<p class="sub">Un solo movimiento entre territorios tuyos conectados. Después acaba tu turno.</p>';
    if(f<0){const T=terrs(s,pi).filter(t=>s.n[t]>1&&linked(s,t).size).sort((a,b)=>(enemyNb(s,a).length?1:0)-(enemyNb(s,b).length?1:0)||s.n[b]-s.n[a]);h+=T.length?`<div class="tchips">${T.slice(0,lim-1).map(t=>chip('tap',t,V)).join('')}</div>`:'';}
    else if(t<0)h+=`<p class="sub">Desde <b>${esc(M.names[f])}</b>. ¿Hasta dónde?</p><div class="tchips">${[...linked(s,f)].sort((a,b)=>enemyNb(s,b).length-enemyNb(s,a).length).slice(0,lim-1).map(u=>chip('tap',u,V)).join('')}</div><button class="btn" data-act="gx" data-x="clr">✖ Cambiar origen</button>`;
    else h+=`${moveBox(V,moveSt(V))}<button class="btn" data-act="gx" data-x="clr">✖ Elegir otro</button>`;
    return h+`<hr>${gb('fin','✅ Terminar turno',f<0?'pri':'')}${gb('back','⚔️ Volver a atacar')}`;}
  return h;}
function regsHTML(V){const s=V.s,M=mapOf(s);return `<div class="regs">${M.regs.map((r,i)=>{const o=regOwner(s,i);return `<button data-act="gx" data-x="reg" data-n="${i}" class="${SEL.reg===i?'on':''}${o>=0?' full':''}" style="--pc:${o>=0?V.colors[o]:'transparent'}"><span>${esc(r.name)}</span><b>+${r.bonus}</b><em>${r.t.map(t=>s.own[t]).sort((a,b)=>a-b).map(p=>`<i style="background:${p<0?NEU:V.colors[p]}"></i>`).join('')}</em></button>`;}).join('')}</div>`;}
/* panel lateral de la tele: territorios y cartas de cada jugador (de las cartas, solo cuántas) */
function playersHTML(V){const s=V.s;return `<div class="plh"><span></span><span title="Territorios">🗺️</span><span title="Tropas">🪖</span><span title="Cartas">🃏</span></div>${ORD().map(i=>{const d=s.killer[i]!=null;return `<button class="plr${i===V.cur?' cur':''}${d?' dead':''}${SEL.pl===i?' on':''}" data-act="gx" data-x="pl" data-n="${i}" style="--pc:${V.colors[i]}"><b>${esc(V.names[i])}${isAI(i)?' <small>🤖</small>':phoneOf(i)?' <small>📱</small>':''}</b>${d?'<span class="ko">💀</span>':`<span>${terrs(s,i).length}</span><span>${xon(s,'nieb')&&!(V.on&&!V.remote&&mates(s,i,V.pi))?'?':troops(s,i)}</span><span>${s.cards[i].length}</span>`}</button>`;}).join('')}`;}
function remoteHTML(V){const s=V.s,M=mapOf(s),m=moveSt(V),x=V.sel;let h='';if(V.busy)h='⚔️ En batalla…';else if(s.sub==='ref'||s.sub==='ini')h=`🪖 Colocando tropas: quedan <b>${s.res}</b>`;else if(m)return moveBox(V,m,true);else if(s.sub==='atk')h=x.f>=0&&x.t>=0&&s.own[x.t]!==V.pi?`<div class="vs"><b>${esc(M.names[x.f])}<i>${s.n[x.f]}</i></b><span>⚔️</span><b>${esc(M.names[x.t])}<i>${s.n[x.t]}</i></b></div>`:'⚔️ Eligiendo ataque…';else h='🚚 Moviendo tropas…';return `<div class="rmt">${h}</div>`;}
function goalText(s,V){return ((s.crown>=0&&V&&capsOf(s,s.crown)>=capGoal(s)?`<b style="color:${txc(V.colors[s.crown])}">⚠️ ${esc(V.names[s.crown])} gana si conserva sus capitales</b><br>`:'')+s.goal==='mision'?'🎯 Misión secreta':s.goal==='ases'?'🗡️ Asesino secreto':s.goal==='cap'?`👑 Controlar ${capGoal(s)} capitales`:s.goal==='log'?'🏅 Conseguir 3 objetivos públicos':s.goal==='dom'?`🎯 Dominar ${domGoal(s)} territorios`:'🎯 Conquista total')+(s.lim?` · Ronda ${Math.min(s.lim,Math.max(...s.tc)+(s.ended?0:1))} de ${s.lim}`:'');}
function secretHTML(V){const s=V.s,m=V.me.mis,N=mapOf(s).N;let h='';if(m){const [a,b]=V.me.prog;h+=`<div class="mis"><small>🎯 Tu misión secreta</small><b>${esc(misText(s,m,V.names))}</b>${m.k==='kill'?'':`<div class="pbar"><i style="width:${Math.min(100,100*a/b)}%"></i><span>${a} de ${b}</span></div>`}</div>`;}
  const H=V.me.cards||[];h+=`<div class="hand"><small>🃏 Tus cartas (${H.length})</small><div>${H.map(c=>`<span class="card">${c>=N?WILD:SYM[cSym(c,N)]}<em>${c>=N?'Comodín':esc(mapOf(s).names[c])}</em></span>`).join('')||'<em class="sub">Ganas una al acabar un turno en el que conquistas algo.</em>'}</div></div>`;return h;}
function drawTV(){if(!G)return;const h=document.getElementById('boardc');if(!TVV||!h.contains(TVV.box)){h.innerHTML='<div class="tvm"></div><div class="pz"><button class="ib" data-act="gx" data-x="zoom" data-n="1" title="Ampliar">➕</button><button class="ib" data-act="gx" data-x="zoom" data-n="-1" title="Alejar">➖</button><button class="ib" data-act="gx" data-x="zoom" data-n="0" title="Ver todo">🌍</button></div>';TVV=mapView(h.firstChild,{bq:2.4,zb:1/Math.max(1,1280/innerWidth)*.9,q:Math.min(2,Math.max(1,innerWidth/1280*(window.devicePixelRatio||1))),tap:t=>{sndUnlock();tapT(t);}});TVV.box=h.firstChild;}
  TVV.box.classList.toggle('esp',G.s.map.startsWith(EID));const V=env(),r=!isAI(G.current)&&(SEL.f>=0||!UI.sel)&&!UI.busy?SEL:(UI.sel||SEL);const lf=isAI(G.current)?[]:liftOf(V,r.f),m=moveSt(V);const ps=previewS(V),vs=xon(G.s,'nieb')?{...ps,n:ps.n.map((n,t)=>{const k=maskN(G.s,V.on&&!V.remote?V.pi:-1);return k[t]<0?-1:n;})}:ps,marks=marksOf(G.s);TVV.set(vs,V.colors,m?{marks,from:m.f,to:m.t,mv:true,reg:SEL.reg}:{marks,hl:lf.length?[]:hlOf(V),lift:lf,from:r.f,to:r.t,reg:SEL.reg});
  // pantalla vertical: empezar llenando el alto, sobre tus territorios
  if(TVV.v0!==G.id){TVV.v0=G.id;const b=TVV.box,w=b.clientWidth,h=b.clientHeight;if(w&&h/MH>w/MW*1.4){const T=terrs(G.s,G.current),M=TVV.M;TVV.look(T.reduce((a,t)=>a+M.cen[t][0],0)/T.length,MH/2,h/MH);}else TVV.zoom(0);}}

const GAME={
  id:'fronteras',title:'FRONTERAS',sub:'Refuerza, ataca y conquista el mapa. Tu misión, solo en tu móvil.',minP:2,maxP:8,
  options:[
    {id:'mapa',label:'🗺️ Mapa',vals:[['mundo','El mundo real (60 territorios)'],['esp','España por provincias (51)'],['azar','Archipiélago nuevo cada vez']],def:'mundo'},
    {id:'obj',label:'🎯 Objetivo',vals:[['mision','Misión secreta'],['dom','Dominar el 60%'],['cap','Conquistar capitales'],['log','3 objetivos públicos'],['ases','Asesino secreto'],['total','Conquista total (larga)']],def:'mision'},
    {id:'rondas',label:'⏱️ Rondas máximas',vals:[[0,'sin límite'],[6,'6 rondas'],[10,'10 rondas'],[15,'15 rondas']],def:0},
    {id:'reparto',label:'🪖 Tropas iniciales',vals:[['auto','Ya colocadas'],['manual','Las coloca cada uno']],def:'auto'},
    {id:'cartas',label:'🃏 Canje de cartas',vals:[['crec','Creciente: 4, 6, 8…'],['fijas','Fijo: 4 a 10']],def:'crec'},
    {id:'eq',label:'👥 Equipos',vals:[[0,'todos contra todos'],[2,'2 equipos (desde 4 jugadores)'],[3,'3 equipos (desde 4 jugadores)']],def:0},
    {id:'ritmo',label:'🤖 Ritmo de los bots',vals:[[0,'normal'],[1,'rápido'],[2,'muy rápido'],[3,'al instante, sin dados'],[4,'resumido: solo se ven los ataques a personas']],def:1}],
  rules:[
    '<b>Objetivo:</b> cumple tu misión secreta (solo la ves en tu móvil), domina el 60% del mapa (70% si sois 2) o conquístalo entero, según el menú. Si hay rondas máximas, al acabarlas gana quien tenga más territorios.',
    '<b>Color:</b> en el orden que salga de los dados, cada jugador elige su color entre los que quedan. Los bots eligen solos.',
    '<b>El mapa:</b> la línea fina separa países y la negra gruesa separa territorios, donde van las fichas. Cuando alguien conquista un continente entero, su contorno se vuelve dorado. Amplía con la rueda, los dedos o ➕ para ver los nombres de los países.',
    '<b>Los paneles:</b> a la derecha, los territorios, tropas y cartas de cada jugador (toca uno para ver sus territorios). Debajo, los continentes con las tropas extra que da cada uno (toca uno para ver qué abarca).',
    '<b>1. Refuerzos:</b> recibes un tercio de tus territorios en tropas (mínimo 3) más la prima de cada región que controles entera. En el primer turno, quien sale más tarde recibe hasta 4 tropas extra para compensar.',
    '<b>Tropas iniciales:</b> si las coloca cada uno, caben 6 como mucho por territorio.',
    '<b>2. Ataque:</b> desde un territorio con 2 tropas o más a uno vecino o unido por línea de puntos. El atacante tira hasta 3 dados y el defensor hasta 2 (siempre los máximos). Se comparan de mayor a menor: el más bajo pierde 1 tropa y en empate gana el defensor. Puedes atacar las veces que quieras.',
    '<b>A quién puedes atacar:</b> al elegir el territorio de origen, los que puedes atacar desde él se elevan sobre el mapa.',
    '<b>A fondo o una tirada:</b> «A fondo» sigue tirando hasta conquistar o quedarte sin tropas para atacar. Antes ves la probabilidad exacta de conquistar.',
    '<b>Bombardeo 💥:</b> es lo mismo que «A fondo», con las mismas tiradas y probabilidades, pero sin ver los dados: el resultado sale al instante. Si estás viendo los dados, «Saltar» termina la batalla en el acto.',
    '<b>Conquista:</b> si el defensor se queda sin tropas, el territorio es tuyo y decides cuántas avanzan. Siempre queda 1 atrás.',
    '<b>3. Movimiento:</b> una sola vez, lleva tropas entre dos territorios tuyos conectados por territorios tuyos. Con eso acaba el turno.',
    '<b>Cartas 🃏:</b> si en tu turno conquistas algo, ganas una carta al terminarlo. Tres iguales, tres distintas o con comodín 🌟 se canjean por tropas al empezar el turno. Canje creciente: 4, 6, 8, 10, 12, 15, 20… Canje fijo: 4 (espadas), 6 (escudos), 8 (barcos), 10 (una de cada). Si una carta del trío es de un territorio tuyo, +2 tropas allí. Con 5 cartas hay que canjear.',
    '<b>Eliminar a alguien:</b> te quedas con sus cartas. Si juntas 5 o más, las canjeas en el momento.',
    '<b>Misión de eliminar:</b> tienes que quitarle tú el último territorio. Si cae a manos de otro, tu misión pasa a ser controlar cierto número de territorios.',
    '<b>Otros objetivos:</b> capitales (controla todas si sois 2 o 3, o el 60% si sois más, y consérvalas hasta que te vuelva a tocar), objetivos públicos (el primero en lograr 3), o asesino secreto (elimina a tu objetivo; si cae a manos de otro, heredas el suyo).',
    '<b>Equipos:</b> los compañeros no se atacan y ganan juntos.',
    '<b>Si te atacan 🛡️:</b> tu móvil vibra y tienes 5 segundos para tirar tus dados. Si no, caen solos.',
    '<b>Apuestas 🎰:</b> en batallas grandes e igualadas a fondo, quienes no luchan apuestan en secreto desde el móvil si habrá conquista. Con 3 aciertos ganas una carta.',
    '<b>Preparar el turno 📋:</b> mientras juegan otros, reparte en tu móvil los refuerzos que esperas y confírmalos cuando te toque.',
    '<b>Pausa ⏸️:</b> cualquiera puede parar la partida y seguirla, con el botón de la tele (o la tecla P) o el de su móvil. Mientras tanto no corre ningún tiempo, tampoco en la partida exprés.',
    '<b>Quien dirige 👑:</b> el primer móvil que entra puede elegir modo y número de jugadores, empezar, cambiar el ritmo de los bots, poner un bot por quien se levante y pedir la revancha. Puede pasar el mando a otro.',
    '<b>Venganza del eliminado 👻:</b> quien cae lanza desde su móvil un suceso por ronda: levas, epidemia, motín o temporal.',
    '<b>Partida de 2:</b> un tercio del mapa empieza en manos neutrales: se defienden, pero no atacan.'],
  pickColors:true,
  setup(G){selClear();SEL.reg=null;UI.sel=null;UI.bat=null;UI.cam=null;SEL.tip=null;G.s=newState(G.players.length,{mapa:opt('mapa'),obj:opt('obj'),rondas:opt('rondas'),reparto:opt('reparto'),cartas:opt('cartas'),eq:opt('eq'),exp:(G.opts&&G.opts.exp)||[],camp:G.opts&&G.opts.camp});if(G.s.camp)campSetup(G);hiRound(G.s);},
  menuExtra(m){const E=expOn();return `<button class="btn expb" data-act="gx" data-x="expopen">🧩 Expansiones: ${E.size?EXPS.filter(e=>E.has(e[0])).map(e=>e[1]).join(' '):'ninguna'} <b>${E.size?'('+E.size+')':'Elegir'}</b></button>`;},
  menuSide(m){return `<div class="mx"><button class="btn" data-act="gx" data-x="mod" data-id="camp">📖 Campaña${CAMP()&&!CAMP().end?` <small>capítulo ${CAMP().ch+1} de ${CAPS.length}</small>`:'<small>5 partidas, un mapa que cambia</small>'}</button><button class="btn" data-act="gx" data-x="mod" data-id="liga">🏅 Liga de amigos<small>victorias y rivalidades</small></button><button class="btn" data-act="gx" data-x="mod" data-id="xp">🎛️ Experiencia<small>${XPS.length-(m.opts.xpo||[]).length} de ${XPS.length} activadas</small></button><button class="btn" data-act="gx" data-x="tut" data-id="open">🎓 Aprende a jugar<small>2 minutos</small></button></div>`;},
  menuBtns(m){return `<button class="btn gold" data-act="gx" data-x="expres" title="Misión secreta, ${exRounds(m.n)} rondas, 60 segundos por turno, con pausa cuando queráis">⚡ Exprés, unos 30 min</button><button class="btn" data-act="sndtest">🔊 Probar sonido</button>`;},
  modals:{exp:expMenuHTML,camp:campHTML,liga:ligaHTML,xp:xpHTML},
  onOver(G){G.t1=Date.now();hiRound(G.s);xLegacy(G);ligaAdd(G);campEnd(G);},
  overHTML:overX,tension,ideas:['Más mapas','Más expansiones','Partidas más cortas','Bots más listos','Reglas más claras'],
  victory(G){const w=G.players[G.winner],W=G.s.team?G.players.filter((_,i)=>mates(G.s,i,G.winner)):[w];TVV&&TVV.zoom(0);battleHide(true);fxAdd({k:'fw',c:w.color,T:7500,t:-1});voz('final');const b=document.getElementById('board');if(!b)return;const e=document.createElement('div');e.className='vict';e.style.setProperty('--pc',w.color);e.innerHTML=`<small>🏆 Victoria</small><b>${W.map(p=>esc(p.name)).join(' y ')}</b>${G.s.mis&&misDone(G.s,G.winner)?`<span>🎯 ${esc(misText(G.s,misNow(G.s,G.winner),G.players.map(p=>p.name)))}</span>`:''}`;b.appendChild(e);setTimeout(()=>e.remove(),6200);},
  voice:()=>VOZ.on,express:expressGo,expressLabel:()=>`⚡ Exprés: ${exRounds(UI.menu.n)} rondas, unos 30 min`,menuTop:modeHTML,modes:()=>MODES.map(q=>q.slice(0,4)),modeNow,setMode,
  modeSum(){const o=UI.menu.opts,L=GAME.options.filter(q=>['mapa','obj'].includes(q.id)||(q.id==='rondas'&&+o.rondas)).map(q=>(q.vals.find(v=>String(v[0])===String(o[q.id]))||['',''])[1]);return L.concat((o.exp||[]).length?['🧩 '+o.exp.map(k=>EXPS[XI[k]][1]).join('')]:[]).join(' · ');},
  padTools(){return '<button class="btn" data-act="gx" data-x="tut" data-id="open">🎓 Aprender</button>';},
  dead(G,i){return !alive(G.s,i);},
  botDelay(){return G.turbo?0:[1000,550,200,320,350][+opt('ritmo')||0];},
  quick(G,pi){return window.__fast?false:G.turbo?deprisa(G):+opt('ritmo')===4?resumen(G,pi):false;},
  onTurnStart(G,pi){const s=G.s;selClear();hiTurn(s);UI.sayN=0;if(s.goal==='cap'){s.capwin=s.crown===pi&&capsOf(s,pi)>=capGoal(s)?pi:-1;if(s.crown===pi)s.crown=-1;}setTimeout(()=>{if(!G||G.phase!=='play'||G.current!==pi)return;curtain(G,pi);const s=G.s;if(G.turnN===0)setTimeout(()=>voz('inicio'),500);else if(s.lim&&s.lim>1&&!s.vlu&&ORD().filter(i=>alive(s,i)).every(i=>s.tc[i]>=s.lim-1)){s.vlu=1;voz('ultima');banner('⏳ ¡Última ronda!',2600);}else if(!s.vte&&tension(G)>1){s.vte=1;voz('tension');}else if(isAI(pi)&&G.turnN<G.players.length)botSay(pi,'ini',.35);},60);SEL.pl=null;SEL.here=false;UI.pq=null;UI.sel=null;SEL.peek=false;s.won=false;s.ended=false;s.occ=null;s.undo=[];s.force=false;s.rep='';s.at=0;
    if(s.ini[pi]>0){s.sub='ini';s.res=s.ini[pi];s.inc='';return;}
    s.sub='ref';const x=s.tc[pi]===0?Math.min(4,ORD().indexOf(pi)):0,R=regsOf(s,pi),b=R.reduce((a,r)=>a+mapOf(s).regs[r].bonus,0),base=Math.max(3,Math.floor(terrs(s,pi).length/3));const xi=xIncome(s,pi);s.res=base+b+x+xi.k;xTurn(G,pi);
    s.inc=`${base} por territorios${b?` + ${b} por regiones`:''}${x?` + ${x} por salir ${ORD().indexOf(pi)+1}º`:''}${xi.L.map(z=>' + '+z).join('')}`;log(`🪖 ${G.players[pi].name} recibe ${s.res} tropas (${s.inc})`);},
  score(G,i,fin){const s=G.s;if(!alive(s,i))return `💀 Eliminado${s.killer[i]>=0?' por '+esc(G.players[s.killer[i]].name):''}`;const T=terrs(s,i).length;if(fin)return `${T} territorio${T===1?'':'s'} · ${s.st[i].con} conquista${s.st[i].con===1?'':'s'}${s.mis?`<br><small>🎯 ${esc(misText(s,misNow(s,i),G.players.map(p=>p.name)))}</small>`:''}`;
    return `<span title="territorios">🗺️ ${T}</span> <span title="tropas">🪖 ${troops(s,i)}</span> <span title="cartas">🃏 ${s.cards[i].length}</span> <span title="refuerzo por turno">+${income(s,i)}</span>`;},
  rankValue(G,i){return i===G.winner?1e9:rankOf(G.s,i);},
  actions(){return [];},
  can(G,pi,id){return canDo(G.s,pi,id);},
  winner(G){return whoWins(G);},
  ai(G,pi,l){return botPlay(G,pi,l);},
  onTimeout(G,pi){const s=G.s;if(s.sub==='ref'||s.sub==='ini'){if(s.sub==='ref'&&s.cards[pi].length>=5)return 'cards';if(s.res)return botPlay(G,pi,2);return s.sub==='ini'?'fin':'go';}if(s.sub==='occ')return 'occ:'+s.occ.max;return 'fin';},
  act(G,pi,id,done){uncurtain();const s=G.s,M=mapOf(s),n=G.players[pi].name,a=id.split(':'),x=a.slice(1).map(Number),bot=isAI(pi),H=s.cards[pi];
    const end=m=>{if(s.sub==='ini'){s.ini[pi]=0;done({msg:`🪖 ${n} ha desplegado sus tropas`,end:true});return;}
      if(s.won){if(!s.deck.length)s.deck=shuffle(s.disc.splice(0));if(s.deck.length){H.push(s.deck.pop());m=(m?m+'. ':'')+`🃏 ${n} gana una carta`;}}s.tc[pi]++;s.ended=true;UI.sel=null;if(s.goal==='cap'&&capsOf(s,pi)>=capGoal(s)){s.crown=pi;const q=`👑 ${n} tiene ${capsOf(s,pi)} capitales: si las conserva hasta su próximo turno, ¡gana!`;log(q);banner(esc(q),4200);voz('corona');}if(s.x){if(s.fac&&s.fac[pi]===6&&s.ct>=3)s.bon[pi]+=3;if(s.lg){const i=LOGROS.findIndex((L,i)=>!s.lg.some(z=>z.i===i)&&L[1](s,pi));if(i>=0){s.lg.push({i,by:pi});s.bon[pi]+=3;const q=`🏅 ${n} logra «${LOGROS[i][0]}» (+3 tropas en su próximo turno)`;log(q);banner(esc(q));}}
        const al=ORD().filter(i=>alive(s,i));if(al[al.length-1]===pi){const R=xRound(G);hiRound(s);R.forEach(log);if(R.length)banner(`<div class="rdn"><small>Fin de la ronda ${s.rd-1}</small>${R.slice(0,6).map(z=>`<div>${esc(z)}</div>`).join('')}</div>`,1600+R.length*900);}}done({msg:m,end:true});};
    if(s.x&&xAct(G,pi,a[0],x,done))return;
    switch(a[0]){
      case 'put':s.n[x[0]]+=x[1];s.res-=x[1];if(!xon(s,'nieb'))fxAdd({k:'num',t:x[0],s:'+'+x[1],c:G.players[pi].color,T:1150});s.undo.push([x[0],x[1]]);sfx('land');if(bot){if(!xon(s,'nieb'))log(`➕ ${n} refuerza ${M.names[x[0]]} con ${x[1]}`);UI.sel={f:x[0],t:-1};}done();return;
      case 'plan':{const N=[];for(let i=0;i<x.length;i+=2){s.n[x[i]]+=x[i+1];s.res-=x[i+1];s.undo.push([x[i],x[i+1]]);N.push(M.names[x[i]]);}sfx('land');if(!xon(s,'nieb'))log(`📋 ${n} despliega lo que tenía preparado en ${N.join(', ')}`);done();return;}
      case 'undo':{const [t,k]=s.undo.pop();s.n[t]-=k;s.res+=k;done();return;}
      case 'cards':{const b=bestSet(s,H,pi);b.cs.forEach(c=>{H.splice(H.indexOf(c),1);s.disc.push(c);});s.tradeN++;if(s.fac&&s.fac[pi]===3)b.val+=3;s.res+=b.val;if(b.plus>=0)s.n[b.plus]+=2;s.inc='';sfx('good');done({msg:`🃏 ${n} canjea un trío: +${b.val} tropas${b.plus>=0?` y +2 en ${M.names[b.plus]}`:''}`});return;}
      case 'go':s.sub='atk';s.undo=[];UI.sel=null;sfx('turn');done();return;
      case 'mov':s.sub='fort';UI.sel=null;done();return;
      case 'back':s.sub='atk';done();return;
      case 'fin':end();return;
      case 'fort':fxMarch(s,x[0],x[1],x[2],G.players[pi].color);s.n[x[0]]-=x[2];s.n[x[1]]+=x[2];if(s.gen&&s.gen[pi]===x[0])s.gen[pi]=x[1];sfx('land');end(`🚚 ${n} mueve ${x[2]} de ${M.names[x[0]]} a ${M.names[x[1]]}`);return;
      case 'occ':{const o=s.occ,k=x[0]-o.min;fxMarch(s,o.from,o.to,k,G.players[pi].color);s.n[o.from]-=k;s.n[o.to]+=k;s.occ=null;if(s.gen&&s.gen[pi]===o.from)s.gen[pi]=o.to;s.sub=s.force?'ref':'atk';s.force=false;s.undo=[];
        // lo cómodo: si el territorio recién ocupado puede seguir atacando, queda elegido
        done();if(!bot&&!PAD.on&&G&&G.phase==='play'&&s.sub==='atk'&&s.n[o.to]>1&&enemyNb(s,o.to).length&&!phoneOf(pi)){SEL.key=G.current+s.sub+s.tc[pi];SEL.f=o.to;SEL.t=-1;render();}return;}
      case 'atk':{const [f,t,mode]=x;s.at=(s.at||0)+1;let A=s.n[f],D=s.n[t];const rolls=[],cx={...ctx(s,f,t)};if(s.x){if(s.tac&&s.own[t]>=0){const h=s.tac[s.own[t]],i=h.indexOf(5);if(i>=0&&D>=2){h.splice(i,1);cx.dm=Math.min(2,cx.dm+1);cx.L=cx.L.concat([['d','+1 🛡️']]);log(`🛡️ El mariscal de ${G.players[s.own[t]].name} defiende ${M.names[t]}`);}}s.bt[t]=(s.bt[t]||0)+1;s.buf.fst=1;}const B0={pi,foe:s.own[t],f,t,mode,A,D,p:odds(A,D,cx)};let msl=s.buf&&s.buf.mi;if(msl){s.buf.mi=0;cx.L=cx.L.concat([['a','🎯']]);}
        do{const na=Math.min(3,A-1),nd=Math.min(cx.dd,D),d=(k,rr)=>Array.from({length:k},()=>{let v=1+rnd(6);if(rr&&v===1)v=1+rnd(6);return v;}).sort((p,q)=>q-p),r={a:d(na,cx.rr),d:d(nd),la:0,ld:0};if(msl){r.a[0]=6;msl=0;}for(let i=0;i<Math.min(na,nd);i++){const p=r.a[i]+(i?0:cx.am),q=r.d[i]+(i?0:cx.dm);p>q||(cx.tw&&p===q)?r.ld++:r.la++;}A-=r.la;D-=r.ld;rolls.push(r);}while(mode>0&&A>1&&D>0&&!(mode===2&&odds(A,D,cx)<.4));
        const foe=s.own[t],fn=foe<0?(xon(s,'zom')?'los zombis':'los neutrales'):G.players[foe].name;s.st[pi].ba++;UI.sel={f,t};const n0=s.n[f],d0=s.n[t];
        const finish=()=>{const la=n0-s.n[f],ld=d0-s.n[t];hiBattle(s,B0,rolls,cx,s.n[t]<1,s.n[f]);betEnd(G,s.n[t]<1);camBack(s.n[t]<1?900:350);s.rep=bot?'':`${mode===3?'💥':'⚔️'} ${M.names[t]}: pierdes ${la}, ${fn} ${ld}${s.n[t]>0?`. Quedan ${s.n[f]} contra ${s.n[t]}`:''}`;
          if(s.n[t]>0){battleHide();if(bot&&B0.p>.75)botSay(pi,'bad',.6);done({msg:`⚔️ ${M.names[f]} → ${M.names[t]}: ${n} pierde ${la} y ${fn} ${ld}`,bad:mode>0&&!bot&&s.n[f]<2});return;}
          const mn=Math.min(rolls[rolls.length-1].a.length,s.n[f]-1),hadR=foe>=0&&regOwner(s,M.reg[t])===foe;s.own[t]=pi;s.n[t]=mn;s.n[f]-=mn;s.won=true;s.st[pi].con++;sfx('good');fxConq(s,f,t,G.players[pi].color);const xm=xWon(G,pi,foe,f,t);hiMap(s);if(xm)voz('capital');const epic=B0.p<.25&&rolls.length>1;if(epic){voz('azar',9000);if(!bot)banner(`🤯 ¡Tenía un ${pct(B0.p)}! <b style="color:${txc(G.players[pi].color)}">${esc(n)}</b> lo consigue`);}let msg=`🏳️ ${n} conquista ${M.names[t]} a ${fn}${xm}`;
          if(foe>=0&&!terrs(s,foe).length){s.killer[foe]=pi;s.out.push(foe);s.st[pi].ko++;const c=s.cards[foe].splice(0);H.push(...c);if(H.length>=5&&c.length)s.force=true;msg=`💀 ¡${n} elimina a ${fn}!${c.length?` Se queda con ${c.length} carta${c.length>1?'s':''}`:''}`;banner(`💀 <b style="color:${txc(G.players[foe].color)}">${esc(fn)}</b> queda eliminado`,4200);fxAdd({k:'ko',c:G.players[foe].color,T:2600,t:-1});voz('fuera');botSay(foe,'dead',.9);botSay(pi,'ko',.6);sfx('ko');}
          else if(regOwner(s,M.reg[t])===pi){const R=M.regs[M.reg[t]];msg+=`. ⭐ ¡Controla ${R.name}! (+${R.bonus} por turno)`;banner(`⭐ <b style="color:${txc(G.players[pi].color)}">${esc(n)}</b> controla ${esc(R.name)} <b>+${R.bonus}</b>`);fxAdd({k:'reg',r:M.reg[t],c:G.players[pi].color,T:2400,t:-1});voz('region',12000);botSay(pi,'reg',.5);}
          else if(hadR){msg+=` y le rompe ${M.regs[M.reg[t]].name}`;botSay(foe,'bro',.7);}else if(epic)botSay(pi,'luck',.6);else if(bot)botSay(pi,'con',.14);
          const ex=s.n[t]-mn,mx=mn+s.n[f]-1;if(mn<mx&&s.n[f]>1){s.sub='occ';s.occ={from:f,to:t,min:mn,max:mx,ex};}else{if(s.gen&&s.gen[pi]===f)s.gen[pi]=t;s.sub=s.force?'ref':'atk';s.force=false;s.undo=[];}
          UI.sel=null;battleHide();done({msg});};
        if(window.__fast||UI.mute||(G.turbo&&bot)||typeof requestAnimationFrame==='undefined'){rolls.forEach(r=>{s.n[f]-=r.la;s.n[t]-=r.ld;});finish();return;}
        if(mode===3||(bot&&+opt('ritmo')===3)){const me=G;drawTV();boom(t);setTimeout(()=>{if(G!==me)return;rolls.forEach(r=>{s.n[f]-=r.la;s.n[t]-=r.ld;});finish();},bot?260:420);return;}
        const rt=+opt('ritmo')||0,imp=important(s,B0),base=imp&&xp('cam')?560:bot?[620,340,130,130,340][rt]:rolls.length>1?560:800,dur=Math.max(bot&&rt===2?60:150,Math.min(base,3000/rolls.length)),gap=Math.max(70,dur*.45);
        drawTV();battleShow(G,f,t,cx,imp?camGo(G,f,t):null);if(imp){sfx('clash');voz('batalla',45000);}let i=0,tm=0,fin=false;const me=G,wait=(fn,ms)=>{tm=setTimeout(fn,ms);};
        UI.skip=()=>{if(fin||G!==me)return;fin=true;clearTimeout(tm);UI.skip=null;while(i<rolls.length){const r=rolls[i++];s.n[f]-=r.la;s.n[t]-=r.ld;}if(pend){s.n[f]-=pend.la;s.n[t]-=pend.ld;pend=null;}finish();};let pend=null;const last=()=>{if(fin||G!==me)return;fin=true;UI.skip=null;finish();};
        const step=()=>{if(fin||G!==me)return;const r=pend=rolls[i++];battleRoll(r,dur,s.n[f]-r.la,s.n[t]-r.ld);wait(()=>{if(fin||G!==me)return;s.n[f]-=r.la;s.n[t]-=r.ld;pend=null;drawTV();wait(i<rolls.length?step:last,i<rolls.length?gap:bot?Math.max(200,base*.9):650);},dur);};preBattle(G,B0,()=>wait(step,imp?500:bot?150:250));return;}
    }done();},
  tvRender(){drawTV();},
  tvSide(G,pi){const V=env(),s=G.s;let h=(SEL.peek&&!isAI(pi)&&!V.remote?'':`<div class="plw">${playersHTML(V)}</div>`)+`<div class="goal">${goalText(s,V)}</div>`+propHTML(V,b=>!phoneOf(b)&&!isAI(b));if(isAI(pi))h+=`<div class="rwait sm">🤖 Juega <b style="color:${txc(G.players[pi].color)}">${esc(G.players[pi].name)}</b></div>`;
    else if(V.remote)h+=`<div class="rwait sm">📱 Juega <b style="color:${txc(G.players[pi].color)}">${esc(G.players[pi].name)}</b></div>${remoteHTML(V)}<button class="btn sm" data-act="gx" data-x="here">Jugar aquí, sin el móvil</button>`;
    else{h+=`${SEL.peek?secretHTML(V):''}${xInfo(V)}<div class="ctl">${ctlHTML(V)}</div>`;if(s.sub!=='ini')h+=`<button class="btn sm" data-act="gx" data-x="peek">${SEL.peek?'🙈 Ocultar':'👁️ Ver mi misión y cartas'}</button>`;}
    return h;},
  tvLeft(G){return regsHTML(env());},
  ui(d){const x=d.x;if(x==='tut'){tutUI(d.id);return;}if(x==='mode'){readMenuSafe();setMode(d.id);render();lobbyAll();return;}if(x==='voz'){VOZ.on=!VOZ.on;try{localStorage.setItem('fronteras-voz',VOZ.on?'1':'0');}catch(e){}if(VOZ.on)voz('inicio');render();return;}if(x==='mod'){readMenuSafe();UI.modal=d.id;render();return;}if(x==='expres'){expressGo();return;}if(x==='xpt'){const O=new Set(UI.menu.opts.xpo||[]);O.has(d.id)?O.delete(d.id):O.add(d.id);UI.menu.opts.xpo=[...O];menuSave();render();return;}
    if(x==='campnew'){campNew(d.id);campGo();return;}if(x==='campgo'){campGo();return;}if(x==='campdel'){const C=CAMP();if(C&&!C.end&&!SEL.cd){SEL.cd=true;setTimeout(()=>{SEL.cd=false;if(UI.modal==='camp')render();},4000);}else{SEL.cd=false;lsSet(CAMK,null);}render();return;}
    if(x==='ligadel'){if(!SEL.ld){SEL.ld=true;setTimeout(()=>{SEL.ld=false;if(UI.modal==='liga')render();},4000);}else{SEL.ld=false;lsSet(LIGK,null);}render();return;}
    if(x==='expopen'){readMenuSafe();UI.modal='exp';render();return;}if(x==='expback'){UI.modal='menu';render();return;}if(x==='exp'||x==='preset'){const E=expOn();if(x==='exp'){E.has(d.id)?E.delete(d.id):E.add(d.id);if(d.id==='cast'&&E.has('cast'))E.add('cap');if(d.id==='cap'&&!E.has('cap'))E.delete('cast');}UI.menu.opts.exp=x==='exp'?[...E]:PRESETS[+d.n][1].slice();menuSave();const y=(document.querySelector('.egrid')||{}).scrollTop;render();const g=document.querySelector('.egrid');if(g)g.scrollTop=y||0;return;}
    const V=env();if(!V)return;
    if(x==='tipok'){markTip(SEL.tip&&SEL.tip.id);if(SEL.tip)SEL.tip.id=null;if(PAD.on)GAME.padUpdate();else render();return;}
    if(x==='def'){padSend({a:'def'});return;}if(x==='bet'){SEL.bet={k:V.s.bat&&V.s.bat.k,y:!!d.y};padSend({a:'bet',y:!!d.y});GAME.padUpdate();return;}
    if(x==='plan'){SEL.planOn=!SEL.planOn;GAME.padUpdate();return;}if(x==='planx'){delete SEL.plan[d.t];GAME.padUpdate();return;}
    if(x==='gh'){if(!d.id)SEL.gt=null;else if(d.id==='tem')ROOM.emit('cmd',{a:'gh',k:'tem',t:-1});else SEL.gt=d.id;GAME.padUpdate();return;}
    if(x==='send'){if(/^plan/.test(d.id)){SEL.plan=null;SEL.planOn=false;}gsend(d.id);if(/^(occ|fort)/.test(d.id))selClear();return;}
    if(x==='tap'){tapT(+d.t);return;}
    if(x==='skip'){if(PAD.on)ROOM.emit('cmd',{a:'sel',skip:1});else UI.skip&&UI.skip();return;}
    if(x==='tool'){SEL.tool=d.id?{id:d.id,l:d.l.replace(/<small>.*/,''),q:d.q,own:d.o==='own',nt:d.o==='nt'}:null;const T=SEL.tool;if(PAD.on)GAME.padUpdate();else render();return;}
    if(x==='reply'){if(PAD.on)padSend({a:'reply',p:+d.a,ok:!!d.ok});else xReply(+d.a,+d.b,!!d.ok);return;}
    if(x==='q'){SEL.q=+d.n;gsel();return;}
    if(x==='pl'){SEL.pl=SEL.pl===+d.n?null:+d.n;SEL.reg=null;render();return;}if(x==='here'){SEL.here=true;selClear();render();return;}
    if(x==='reg')SEL.pl=null;
    if(x==='put')SEL.put=+d.n;else if(x==='clr'){if(SEL.t>=0)SEL.t=-1;else selClear();SEL.q=null;}
    else if(x==='reg')SEL.reg=SEL.reg===+d.n?null:+d.n;else if(x==='peek')SEL.peek=!SEL.peek;else if(x==='zoom'){const Z=PAD.on?PMV:TVV;Z&&Z.zoom(+d.n,true);return;}
    if(x==='clr')gsel();else if(PAD.on)GAME.padUpdate();else render();},
  onPause:batPause,
  onCmd(seat,data){if(data.a==='def'||data.a==='bet'){batCmd(seat,data);return;}if(data.a==='gh'){ghDo(G,seat,String(data.k),+data.t);return;}if(data.a==='reply'){if(Number.isInteger(data.p))xReply(data.p,seat,!!data.ok);return;}if(data.skip){if(G.phase==='play'&&seat===G.current&&UI.skip)UI.skip();return;}if(data.a==='sel'&&G.phase==='play'&&seat===G.current&&!UI.busy){const N=mapOf(G.s).N,ok=v=>Number.isInteger(v)&&v>=-1&&v<N?v:-1;UI.sel={f:ok(data.f),t:ok(data.t)};UI.pq={k:G.turnN+G.s.sub,q:Number.isInteger(data.q)?data.q:null};SEL.here=false;selClear();if(!(G.s.sub==='occ'||G.s.sub==='fort')||!liveMove())render();}},
  publicOf(G,seat){const s=G.s;return {x:s.x,bat:batPub(),be:s.be,gh:s.gh,ghx:s.ghx,xpo:G.opts&&G.opts.xpo,awd:G.phase==='over'?awards(G):null,cap:s.cap,cit:s.cit,fo:s.fo,gen:s.gen,por:s.por,car:s.car,buf:s.buf,tru:s.tru,prop:s.prop,pd:s.pd,dio:s.dio,dp:s.dp,fac:s.fac,oro:s.oro,mi:s.mi,lg:s.lg,team:s.team,storm:s.storm,rd:s.rd,st:s.st,ct:s.ct,map:s.map,P:s.P,own:s.own,n:maskN(s,seat==null?-1:seat),sub:s.sub,res:s.res,inc:s.inc,rep:s.rep||'',skip:!!UI.skip,occ:s.occ,undo:s.undo.length?[1]:[],nc:s.cards.map(c=>c.length),tradeN:s.tradeN,fix:s.fix,goal:s.goal,lim:s.lim,crown:s.crown,tc:s.tc,ended:s.ended,killer:s.killer};},
  privateOf(G,pi){const s=G.s,m=misNow(s,pi);return {cards:s.cards[pi].slice(),mis:m,prog:m?misProg(s,pi,m):null,tac:s.tac?s.tac[pi].slice():null,spy:s.spy&&s.spy.by===pi?{of:s.spy.of,m:misNow(s,s.spy.of),c:s.cards[s.spy.of].slice()}:null};},
  /* móvil: mapa propio con zoom, mandos, misión y cartas */
  padMount(el){el.innerHTML='<div class="pmw"><div class="pm"></div><div class="pz"><button class="ib" data-act="gx" data-x="zoom" data-n="1">➕</button><button class="ib" data-act="gx" data-x="zoom" data-n="-1">➖</button><button class="ib" data-act="gx" data-x="zoom" data-n="0">🌍</button></div></div><div class="pbox ctl" id="pctl"></div><div class="pbox" id="psec"></div><div class="pbox" id="ptab"></div>';PMV=padMap(el.querySelector('.pm'));},
  padMap(V){const s=V.s,m=moveSt(V),lf=V.on?liftOf(V,SEL.f):[];let marks=marksOf(s);if(planIs(V)&&SEL.plan){marks=marks||s.own.map(()=>'');Object.entries(SEL.plan).forEach(([t,k])=>marks[t]='+'+k+marks[t]);}PMV.set(previewS(V),V.colors,m?{marks,from:m.f,to:m.t,mv:true,reg:SEL.reg}:{marks,lift:lf,hl:lf.length?[]:hlOf(V),from:V.on?SEL.f:-1,to:V.on?SEL.t:-1,reg:SEL.reg},V.pi);},
  padUpdate(){const V=env();if(!V||!PMV)return;const s=V.s,c=document.getElementById('pctl'),put=(e,h)=>{if(e.__h!==h){e.__h=h;e.innerHTML=h;}};const dead=s.killer[V.pi]!=null;const b=s.bat;if(b&&SEL.bk!==b.k&&((b.wd&&b.d===V.pi)||b.who.includes(V.pi))){SEL.bk=b.k;padBeep(b.d===V.pi?3:2);try{navigator.vibrate&&navigator.vibrate(b.d===V.pi?[180,70,180,70,260]:[60,50,60]);}catch(e){}scrollTo(0,0);document.body.scrollTop=0;}if(!dead)SEL.gt=null;
    const pr=batHTML(V)+(dead?'':propHTML(V,b=>b===V.pi));if(!(SEL.drag&&V.on&&moveSt(V)))put(c,pr+(V.phase!=='play'?(s.awd?`<h3>🏆 Premios</h3>${s.awd.map(a=>`<p>${a.ic} <b>${a.t}</b>: <b style="color:${txc(V.colors[a.i])}">${esc(V.names[a.i])}</b><br><small>${a.d}</small></p>`).join('')||'<p>Partida terminada</p>'}`:''):dead?ghHTML(V):V.on?ctlHTML(V):`<p class="sub">Juega <b style="color:${txc(V.colors[V.cur])}">${esc(V.names[V.cur])}</b>. Toca un territorio para ver sus datos.</p>`+planHTML(V)));c.style.display=c.innerHTML?'':'none';
    GAME.padMap(V);
    put(document.getElementById('psec'),dead?goalText(s,V):(s.goal==='mision'?'':`<div class="goal">${goalText(s,V)}</div>`)+secretHTML(V)+xInfo(V));
    put(document.getElementById('ptab'),`<div class="ptb">${V.names.map((n,i)=>`<div class="${s.killer[i]!=null?'out':''}" style="--pc:${V.colors[i]}"><i class="dot"></i><b>${esc(n)}</b>${s.killer[i]!=null?'<span>💀</span>':`<span>🗺️ ${terrs(s,i).length}</span><span>🪖 ${xon(s,'nieb')&&!mates(s,i,V.pi)?'?':troops(s,i)}</span><span>🃏 ${s.nc[i]}</span><span>+${income(s,i)}</span>`}</div>`).join('')}</div><small class="sub">Regiones y primas (toca una para verla en el mapa)</small>${regsHTML(V)}`);},
  get rulesX(){return EXPS.map(e=>`<b>${e[1]} ${e[2]}:</b> ${e[3]}`).concat(TAC.map(t=>`<b>Carta de mando ${t[0]} ${t[1]}:</b> ${t[2]}`),FACS.map(t=>`<b>Facción ${t[0]} ${t[1]}:</b> ${t[2]}`),GODS.map(t=>`<b>Dios ${t[0]} ${t[1]}:</b> ${t[2]}`));},
  credits:'Países, provincias y costas: Natural Earth 1:50m (dominio público), en proyección de Mercator. Los territorios son agrupaciones hechas para el juego, no una postura sobre fronteras en disputa. Relieve ilustrativo y arte propios. Códigos QR: Kazuhiko Arase (licencia MIT). Música propia, tocada con las muestras de orquesta VSCO 2 Community Edition de Versilian Studios (CC0). Voz del corresponsal: Piper, modelo davefx (datos CC0). Cañones de rubberduck, dados de rpg, espadas de starninjas y fichas de Kenney (todos CC0, dominio público).'
};
/* mapa del móvil: empieza ampliado sobre lo tuyo */
function padMap(box){const V=mapView(box,{q:1.15,snap:26,zb:.95,tap:tapT}),base=V.set;let first=null;
  V.set=(s,c,o,pi)=>{base(s,c,o);if(first!==s.map&&box.clientWidth){first=s.map;const T=terrs(s,pi),M=V.M;let cx=MW/2,cy=MH/2;if(T.length){cx=T.reduce((a,t)=>a+M.cen[t][0],0)/T.length;cy=T.reduce((a,t)=>a+M.cen[t][1],0)/T.length;}V.look(cx,cy,(box.clientHeight/MH||.5)*1.6);}};return V;}
