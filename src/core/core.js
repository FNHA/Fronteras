/* ===== NÚCLEO COMÚN: menú, turnos, bots, sorteo, cronómetro, móviles, emojis, reglas, guardado =====
   El juego concreto vive en src/juego/juego.js y define el objeto GAME (ver README). */
let G=null,ROOM=null;
const UI={modal:'menu',busy:false,menu:null,acts:0};
const PAD={on:false,seat:-1,state:null,lobby:null,emo:false,rules:false};
const ORD=()=>G&&G.order&&G.order.length===G.players.length?G.order:G.players.map((_,i)=>i);
const cur=()=>G.players[G.current];
const isAI=i=>!!(G&&G.players[i]&&G.players[i].ai>0);
function opt(id){const o=(GAME.options||[]).find(x=>x.id===id);return G&&G.opts&&G.opts[id]!=null?G.opts[id]:o?o.def:null;}
function log(m){if(!G)return;(G.log=G.log||[]).push(m);if(G.log.length>60)G.log.shift();}

/* ---------- menú ---------- */
function menuInit(){
  let m=null;try{m=JSON.parse(localStorage.getItem(GAME.id+'-menu')||'null');}catch(e){}
  if(!m||!m.names)m={n:Math.min(GAME.maxP,Math.max(GAME.minP,4)),names:[],ai:[],opts:{},tlim:0};
  for(let i=0;i<8;i++){if(m.names[i]==null)m.names[i]='Jugador '+(i+1);if(m.ai[i]==null)m.ai[i]=i<1?0:2;}
  (GAME.options||[]).forEach(o=>{if(m.opts[o.id]==null)m.opts[o.id]=o.def;});UI.menu=m;}
function menuSave(){try{localStorage.setItem(GAME.id+'-menu',JSON.stringify(UI.menu));}catch(e){}}
function readMenu(){const m=UI.menu;for(let i=0;i<m.n;i++){const a=document.getElementById('nm'+i),b=document.getElementById('ai'+i);if(a)m.names[i]=a.value.trim().slice(0,18)||('Jugador '+(i+1));if(b)m.ai[i]=+b.value;}
  (GAME.options||[]).forEach(o=>{const e=document.getElementById('op_'+o.id);if(e)m.opts[o.id]=isNaN(+e.value)?e.value:+e.value;});const t=document.getElementById('op_tlim');if(t)m.tlim=+t.value;menuSave();}
function hasSave(){try{const s=JSON.parse(localStorage.getItem(KEY())||'null');return s&&s.phase&&s.phase!=='over'?s:null;}catch(e){return null;}}
function menuHTML(){const m=UI.menu;const taken=takenSeats();
  const rows=Array.from({length:m.n},(_,i)=>`<div class="prow"><i class="dot" style="--pc:${GAME.pickColors?NOCOL:COLORS[i]}"></i><input id="nm${i}" value="${esc(m.names[i])}" maxlength="18">${taken.includes(i)?'<span class="ptag">📱</span>':''}<select id="ai${i}">${AIL.map(([v,l])=>`<option value="${v}"${+v===m.ai[i]?' selected':''}>${l}</option>`).join('')}</select></div>`).join('');
  const ops=(GAME.options||[]).map(o=>`<label class="mopt"><span>${o.label}</span><select id="op_${o.id}">${o.vals.map(([v,l])=>`<option value="${v}"${String(v)===String(m.opts[o.id])?' selected':''}>${l}</option>`).join('')}</select></label>`).join('')
    +`<label class="mopt"><span>⏳ Límite de turno</span><select id="op_tlim">${[[0,'sin límite'],[60,'60 segundos'],[90,'90 segundos'],[120,'2 minutos']].map(([v,l])=>`<option value="${v}"${v===m.tlim?' selected':''}>${l}</option>`).join('')}</select></label>`;
  const nb=[];for(let n=GAME.minP;n<=GAME.maxP;n++)nb.push(`<button class="chip${n===m.n?' on':''}" data-act="mn" data-n="${n}">${n}</button>`);
  return `<div class="menu"><div class="mcol"><div class="mtitle">${esc(GAME.title)}</div><div class="msub">${esc(GAME.sub)}</div><div id="offl" class="offl">${offHTML()}</div>
    <div class="mrow"><span>Jugadores:</span>${nb.join('')}</div><div class="prows">${rows}</div>
    <div class="msec"><h3>🎮 Partida</h3><div class="mgrid">${ops}</div>${GAME.menuExtra?GAME.menuExtra(m):''}</div>
    <div class="row"><button class="btn pri" data-act="start">▶ Empezar</button>${GAME.menuBtns?GAME.menuBtns(m):''}${hasSave()?'<button class="btn" data-act="continue">↩ Continuar</button>':''}<button class="btn" data-act="rules">❓ Reglas</button></div></div>
    <div class="mqr"><h3>📱 Uníos con el móvil</h3><div class="qrbox">${STANDALONE?qrOf(joinURL()):'<p style="color:#333;padding:14px 8px">En esta versión se juega solo en la tele. Para usar los móviles hace falta la web publicada.</p>'}</div>${STANDALONE?`<p>Escanead y elegid jugador.<br>Lo privado, solo en vuestro móvil.</p><p id="qrst">${qrStatus()}</p>`:''}${GAME.menuSide?GAME.menuSide(m):''}</div></div>`;}
function qrOf(text){try{const q=qrcode(0,'L');q.addData(text);q.make();const n=q.getModuleCount();let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c+4},${r+4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;}catch(e){return '';}}
function qrStatus(){if(navigator.onLine===false)return '<span class="warn">📴 Sin internet: los móviles no pueden conectarse</span>';const up=NET.links.some(x=>x==='up');return !up?'<span class="warn">⏳ Conectando…</span>':NET.phones?`✅ ${NET.phones} móvil${NET.phones>1?'es':''} conectado${NET.phones>1?'s':''}`:'✅ Listo: escanead el QR';}
function takenSeats(){return ROOM?ROOM.phones().map(p=>p.presence.seat).filter(x=>typeof x==='number'&&x>=0):[];}
function lobbySnap(){const m=UI.menu;return {title:GAME.title,names:m.names.slice(0,m.n),colors:GAME.pickColors?m.names.slice(0,m.n).map(()=>NOCOL):COLORS.slice(0,m.n),ai:m.ai.slice(0,m.n),taken:takenSeats()};}

/* ---------- partida ---------- */
/* ov (opcional): cambios para esta partida sin tocar el menú: {opts,names,ai,tlim} */
function newGame(ov){const m0=UI.menu;ov=ov||{};const m={n:ov.names?ov.names.length:m0.n,names:ov.names||m0.names,ai:(ov.ai||m0.ai).map((a,i)=>takenSeats().includes(i)?0:a),opts:Object.assign({},m0.opts,ov.opts),tlim:ov.tlim!=null?ov.tlim:m0.tlim};
  G={id:rndId(8),game:GAME.id,players:Array.from({length:m.n},(_,i)=>({name:m.names[i],color:GAME.pickColors?NOCOL:COLORS[i],ai:m.ai[i]})),opts:Object.assign({},m.opts),tlim:m.tlim||0,
    ov,phase:'order',current:0,order:null,turnN:0,log:[],winner:-1};
  GAME.setup(G);log('¡Nueva partida! Primero se sortea quién empieza.');rollOff();}
function startTurn(){G.tKey=null;if(GAME.onTurnStart)GAME.onTurnStart(G,G.current);UI.acts=0;UI.actAt=Date.now();if(!isAI(G.current))sfx('turn');}
function endTurn(){if(checkOver())return;const o=ORD();let k=o.indexOf(G.current);do{k=(k+1)%o.length;}while(GAME.dead&&GAME.dead(G,o[k])&&o[k]!==G.current);G.current=o[k];G.turnN++;startTurn();changed();}
function checkOver(){const w=GAME.winner(G);if(w>=0){G.phase='over';G.winner=w;if(GAME.onOver)GAME.onOver(G);log(`🏆 ¡${G.players[w].name} gana la partida!`);sfx('win');UI.modal='over';changed();return true;}return false;}
function doAct(pi,id){
  if(!G||G.phase!=='play'||G.current!==pi||UI.busy)return;
  if(GAME.can){if(!GAME.can(G,pi,id))return;}else{const acts=GAME.actions(G,pi)||[];if(!acts.some(a=>a.id===id&&!a.off))return;}
  UI.busy=true;UI.acts++;
  let fin=false;const done=res=>{if(fin)return;fin=true;UI.busy=false;UI.actAt=Date.now();
    if(res&&res.msg){toast(res.msg);log(res.msg);}if(res&&res.bad)sfx('bad');
    if(checkOver())return;if(res&&res.end)endTurn();else changed();};
  try{GAME.act(G,pi,id,done);}catch(e){console.error(e);done({msg:'⚠️ Error en la jugada'});}
  if(!fin){render();pushState();}
}
function changed(){save();render();pushState();}
function save(){if(!G)return;try{if(G.phase==='over')localStorage.removeItem(KEY());else localStorage.setItem(KEY(),JSON.stringify(G));}catch(e){}}

/* ---------- bots y tiempo ---------- */
setInterval(()=>{
  if(!G||UI.modal==='menu')return;
  if(G.phase==='order'){roTick();return;}
  if(G.phase!=='play'||UI.busy)return;
  const pi=G.current;
  if(isAI(pi)){if(Date.now()-(UI.actAt||0)>(window.__fast?0:GAME.botDelay?GAME.botDelay():900)){const id=GAME.ai(G,pi,G.players[pi].ai);if(id)doAct(pi,id);}return;}
  if(G.tlim&&G.tT0&&Date.now()-G.tT0>G.tlim*1000){const id=GAME.onTimeout?GAME.onTimeout(G,pi):null;toast(`⏳ Se acabó el tiempo de ${esc(cur().name)}`);if(id)doAct(pi,id);else endTurn();}
},window.__fast?2:250);

/* ---------- sorteo del turno: cada jugador tira sus dos dados ---------- */
const RO_WAIT=6000;
function rollOff(){G.ro={groups:[G.players.map((_,i)=>i)],rounds:[],order:null};G.phase='order';roNextRound();}
function roCurRound(){const R=G.ro;return R&&R.rounds.length?R.rounds[R.rounds.length-1]:null;}
function roWho(){const r=roCurRound();if(!r||G.ro.order)return -1;const e=r.e.find(x=>!x.d);return e?e.p:-1;}
function roNextRound(){const R=G.ro,gi=R.groups.findIndex(g=>g.length>1);
  if(gi<0){const fin=R.groups.map(g=>g[0]);R.order=fin;R.doneAt=Date.now();if(GAME.pickColors)R.pickI=0;UI.roAt=Date.now();G.order=fin;G.current=fin[0];sfx('good');changed();return;}
  R.rounds.push({tie:R.rounds.length>0,gi,e:R.groups[gi].map(p=>({p,d:null}))});G.current=roWho();UI.roAt=Date.now();changed();}
function roRoll(pi){
  if(!G||G.phase!=='order'||UI.busy||roWho()!==pi)return;
  const a=1+rnd(6),b=1+rnd(6),r=roCurRound(),e=r.e.find(x=>x.p===pi);UI.busy=true;UI.roRoll=pi;render();pushState();
  rollDice([a,b],()=>{e.d=[a,b];UI.busy=false;UI.roRoll=null;UI.roAt=Date.now();toast(`🎲 ${esc(G.players[pi].name)} saca ${a+b}`);
    if(r.e.every(x=>x.d)){const by={};r.e.forEach(x=>{const t=x.d[0]+x.d[1];(by[t]=by[t]||[]).push(x.p);});
      G.ro.groups.splice(r.gi,1,...Object.keys(by).map(Number).sort((x,y)=>y-x).map(t=>by[t]));const tie=Object.values(by).some(g=>g.length>1);changed();
      setTimeout(()=>{if(G&&G.phase==='order')roNextRound();},window.__fast?0:(tie?1600:1100));}
    else{G.current=roWho();changed();}});
}
/* elegir color: en el orden de los dados, desde la tele o el móvil; los bots eligen solos */
function roPicker(){const R=G&&G.ro;return R&&R.order&&R.pickI!=null&&R.pickI<R.order.length?R.order[R.pickI]:-1;}
const roFree=()=>COLORS.map((c,i)=>i).filter(i=>!G.players.some(p=>p.color===COLORS[i]));
function roPick(pi,c){if(!G||G.phase!=='order'||roPicker()!==pi||!roFree().includes(c))return;const R=G.ro;G.players[pi].color=COLORS[c];R.pickI++;UI.roAt=Date.now();sfx('good');log(`🎨 ${G.players[pi].name} elige el ${COLNAMES[c].toLowerCase()}`);if(roPicker()<0){R.doneAt=Date.now();G.current=R.order[0];}else G.current=roPicker();changed();}
function roDone(){if(!G||G.phase!=='order'||!G.ro||!G.ro.order||roPicker()>=0)return;G.phase='play';G.current=ORD()[0];G.turnN=0;
  log(`🎲 Orden de turno: ${ORD().map(i=>G.players[i].name).join(', ')}. Empieza ${cur().name}.`);startTurn();changed();}
function roTick(){const R=G.ro;if(!R)return;
  const pk=roPicker();if(pk>=0){if((isAI(pk)||window.__fast)&&Date.now()-(UI.roAt||0)>(window.__fast?0:800)){const f=roFree();roPick(pk,f[rnd(f.length)]);}return;}
  if(R.order){const left=Math.ceil((R.doneAt+RO_WAIT-Date.now())/1000);if(left<=0||window.__fast){roDone();return;}document.querySelectorAll('.rocd').forEach(c=>{if(c.textContent!=='('+left+')')c.textContent='('+left+')';});return;}
  const w=roWho();if(w>=0&&(isAI(w)||window.__fast)&&!UI.busy&&Date.now()-(UI.roAt||0)>(window.__fast?0:1100))roRoll(w);}
function orderHTML(){const R=G.ro,who=roWho(),md=['🥇','🥈','🥉'];let h=`<div class="ropanel"><h3>🎲 Sorteo del turno</h3>`;
  if(!R.order){const p=G.players[who],r=roCurRound();h+=`<p class="sub">Cada uno tira sus dos dados: quien saque más empieza y los demás siguen de mayor a menor.</p>`;
    if(r&&r.tie)h+=`<div class="rot">⚖️ ¡Empate! Desempatan ${r.e.map(x=>esc(G.players[x.p].name)).join(' y ')}</div>`;
    if(p){h+=`<div class="rowho" style="--pc:${p.color}">Tira <b>${esc(p.name)}</b></div>`;h+=UI.busy?'<div class="roing">🎲 Rodando…</div>':isAI(who)?'<div class="roing">🤖 Va a tirar…</div>':'<button class="btn pri big" data-act="roroll">🎲 Tirar dados</button><p class="sub">También desde su móvil.</p>';}}
  else if(roPicker()>=0){const k=roPicker(),p=G.players[k];h+=`<p class="sub">${R.order.map((i,q)=>`${q+1}º ${esc(G.players[i].name)}`).join(' · ')}</p><div class="rowho">🎨 Elige color <b>${esc(p.name)}</b></div>`+(isAI(k)?'<div class="roing">🤖 Está eligiendo…</div>':`<div class="cols">${roFree().map(c=>`<button data-act="ropick" data-c="${c}" style="--pc:${COLORS[c]}"><i></i>${COLNAMES[c]}</button>`).join('')}</div><p class="sub">También desde su móvil.</p>`);}
  else h+=`<div class="rowin" style="--pc:${G.players[R.order[0]].color}">🎉 Empieza <b>${esc(G.players[R.order[0]].name)}</b></div><button class="btn pri big" data-act="rogo">▶ ¡A jugar! <span class="rocd"></span></button><div class="rolist">${R.order.map((i,k)=>`<span style="--pc:${G.players[i].color}">${md[k]||(k+1)+'º'} ${esc(G.players[i].name)}</span>`).join('')}</div>`;
  R.rounds.forEach((r,ri)=>{h+=`<div class="ror">${ri?'<div class="rorh">Desempate</div>':''}`;r.e.forEach(x=>{const p=G.players[x.p],now=UI.roRoll===x.p;
    h+=`<div class="rorow${now||(!x.d&&x.p===who)?' act':''}" style="--pc:${p.color}"><i class="dot"></i><b>${esc(p.name)}</b><span class="rods">${x.d?dieHTML(x.d[0],'sm')+dieHTML(x.d[1],'sm'):now?'🎲':'…'}</span><span class="rosum">${x.d?x.d[0]+x.d[1]:''}</span></div>`;});h+='</div>';});
  return h+'</div>';}

/* ---------- cronómetro del turno ---------- */
function turnClock(){if(!G||G.phase!=='play')return;const key=G.turnN+'-'+G.current;if(G.tKey!==key){G.tKey=key;G.tT0=Date.now();}}
const turnSecs=()=>G&&G.tT0?(Date.now()-G.tT0)/1000:0;
setInterval(()=>{const el=document.getElementById('ttime');if(el){if(!G||G.phase!=='play'||!G.tT0){el.textContent='';}else{const t=turnSecs(),lim=G.tlim;el.textContent=lim?`⏳ ${fmtT(Math.max(0,lim-t))}`:`⏱️ ${fmtT(t)}`;el.className='ttime'+((lim?lim-t<=10:t>=240)?' t2':(lim?lim-t<=30:t>=120)?' t1':'');}}
  const pe=document.getElementById('pttime');if(pe&&PAD.state&&PAD.state.tel!=null){const S=PAD.state,t=S.tel+(Date.now()-(PAD.tRecv||Date.now()))/1000;pe.textContent=S.tlim?`⏳ ${fmtT(Math.max(0,S.tlim-t))}`:`⏱️ ${fmtT(t)}`;pe.className='pttime'+((S.tlim?S.tlim-t<=10:t>=240)?' t2':(S.tlim?S.tlim-t<=30:t>=120)?' t1':'');}},1000);

/* ---------- pantalla de la tele ---------- */
function render(){
  if(PAD.on){padRender();return;}
  fit();turnClock();
  const M=$('#modal');
  if(UI.modal==='menu'||!G){M.innerHTML=GAME.modals&&GAME.modals[UI.modal]?GAME.modals[UI.modal]():UI.modal==='rules'?rulesHTML():menuHTML();M.className='on';$('#stage').classList.add('dim');return;}
  $('#stage').classList.remove('dim');
  const p=cur(),ph=G.phase==='order'?(G.ro&&G.ro.order?(roPicker()>=0?'🎨 elige color':'🎉 Orden decidido'):'🎲 Sorteo del turno'):G.phase==='over'?'🏆 Fin de la partida':(isAI(G.current)?'🤖 pensando…':'su turno');
  $('#hdr').innerHTML=`<div class="htitle">${esc(GAME.title)}</div><div id="turn"><i class="dot" style="--pc:${p.color}"></i><b>${esc(p.name)}</b><span>${ph}</span><span id="ttime" class="ttime"></span></div><div class="hbtns"><button class="ib" data-act="rules" title="Reglas">❓</button><button class="ib" data-act="snd" title="Sonido">${SND.on?'🔊':'🔇'}</button><button class="ib${MUS.on&&SND.on?'':' offi'}" data-act="mus" title="Música">🎵</button>${STANDALONE?'<button class="ib" data-act="qr" title="Unir móviles">📱</button>':''}<button class="ib" data-act="full" title="Pantalla completa">⛶</button><button class="ib" data-act="menu" title="Menú">☰</button></div>`;
  $('#left').innerHTML=GAME.tvLeft?GAME.tvLeft(G):ORD().map(i=>{const q=G.players[i];const sc=GAME.score?GAME.score(G,i):'';const hid=GAME.hiddenBadge?GAME.hiddenBadge(G,i):'';
    return `<div class="pcard${i===G.current?' cur':''}${GAME.dead&&GAME.dead(G,i)?' out':''}" style="--pc:${q.color}"><i class="dot"></i><div class="pn">${esc(q.name)}${q.ai?' <small>🤖</small>':''}${phoneOf(i)?' <small>📱</small>':''}</div><div class="ps">${sc}</div>${hid?`<div class="ph">${hid}</div>`:''}</div>`;}).join('');
  if(GAME.tvRender)GAME.tvRender(G);else $('#boardc').innerHTML=GAME.tvHTML(G);
  let r='';
  if(G.phase==='order')r=orderHTML();
  else if(G.phase==='play'&&GAME.tvSide)r=GAME.tvSide(G,G.current);
  else if(G.phase==='play'){const pi=G.current;if(isAI(pi))r=`<div class="rwait">🤖 ${esc(p.name)} está pensando…</div>`;
    else if(UI.busy)r='<div class="rwait">⏳ …</div>';
    else r=`<h3>Turno de ${esc(p.name)}</h3>${phoneOf(pi)?'<p class="sub">Puede jugar desde su móvil o aquí.</p>':''}<div class="acts">${(GAME.actions(G,pi)||[]).map(a=>`<button class="btn${a.pri?' pri':''}${a.off?' off':''}" data-act="ga" data-id="${a.id}"${a.off?' disabled':''}>${a.label}</button>${a.off&&a.why?`<small class="why">${a.why}</small>`:''}`).join('')}</div>`;}
  $('#right').innerHTML=r;
  $('#log').innerHTML=(G.log||[]).slice(-3).map(l=>`<div>${esc(l)}</div>`).join('');
  if(UI.modal==='rules'){M.innerHTML=rulesHTML();M.className='on';}else if(UI.modal==='over'){M.innerHTML=overHTML();M.className='on';}else if(UI.modal==='qr'){M.innerHTML=`<div class="panel"><h2>📱 Uníos con el móvil</h2><div class="qrbox big">${qrOf(joinURL())}</div><p id="qrst">${qrStatus()}</p><div class="row"><button class="btn" data-act="close">Cerrar</button></div></div>`;M.className='on';}else{M.innerHTML='';M.className='';}
}
function phoneOf(i){return takenSeats().includes(i);}
function rulesHTML(){return `<div class="panel rules"><h2>❓ Cómo se juega</h2><ul>${(GAME.rules||[]).map(l=>`<li>${l}</li>`).join('')}<li><b>Quién empieza:</b> antes de la partida cada jugador tira dos dados; quien saque más empieza y los demás siguen de mayor a menor. Los empatados vuelven a tirar.</li><li><b>Tiempo:</b> arriba se ve cuánto lleva el turno (amarillo a los 2 minutos, rojo a los 4). Si en el menú hay límite de turno, se cuenta hacia atrás.</li><li><b>Móviles:</b> escanead el QR y elegid jugador. Lo privado de cada uno solo se ve en su móvil.</li></ul>${GAME.rulesX?`<h3>🧩 Expansiones</h3><ul>${GAME.rulesX.map(l=>`<li>${l}</li>`).join('')}</ul>`:''}${GAME.credits?`<p class="credits">${GAME.credits}</p>`:''}<div class="row"><button class="btn" data-act="close">Cerrar</button></div></div>`;}
function overHTML(){if(GAME.overHTML)return GAME.overHTML(G);const w=G.players[G.winner];const rank=G.players.map((p,i)=>i).sort((a,b)=>(GAME.rankValue?GAME.rankValue(G,b)-GAME.rankValue(G,a):0));
  return `<div class="panel"><h2>🏆 ¡Gana <span style="color:${w.color}">${esc(w.name)}</span>!</h2><div class="olist">${rank.map((i,k)=>`<div class="orow" style="--pc:${G.players[i].color}"><span>${['🥇','🥈','🥉'][k]||(k+1)+'º'}</span><i class="dot"></i><b>${esc(G.players[i].name)}</b><span>${GAME.score?GAME.score(G,i,true):''}</span></div>`).join('')}</div><div class="row"><button class="btn pri" data-act="again">🔁 Revancha</button><button class="btn" data-act="menu">☰ Menú</button></div></div>`;}
function fit(){const s=$('#stage');if(!s)return;const k=Math.min(innerWidth/1280,innerHeight/720);s.style.transform=`translate(-50%,-50%) scale(${k})`;const md=$('#modal');if(md)md.style.setProperty('--k',k);}
addEventListener('resize',()=>{fit();});

/* emojis que mandan los móviles: burbuja grande en la tele */
function showEmo(seat,e){if(!G||!G.players[seat]||!EMOS.includes(e))return;const p=G.players[seat];const d=document.createElement('div');d.className='emo';d.style.setProperty('--pc',p.color);d.style.left=(20+Math.random()*60)+'%';d.innerHTML=`<span>${e}</span><small>${esc(p.name)}</small>`;$('#board').appendChild(d);setTimeout(()=>d.remove(),2800);sfx('click');}
const EMOS=['😂','😮','😡','👏','🔥','🤔','😎','🙏'];

/* ---------- acciones de la tele ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(!t)return;sndUnlock();const a=t.dataset.act;
  if(PAD.on){padAct(a,t);return;}
  switch(a){
    case 'mn':readMenu();UI.menu.n=+t.dataset.n;menuSave();render();lobbyAll();break;
    case 'start':readMenu();UI.modal=null;newGame();render();break;
    case 'continue':{const s=hasSave();if(s){G=s;UI.modal=null;UI.busy=false;if(G.phase==='play'&&!G.tKey)startTurn();changed();}break;}
    case 'again':{const m=UI.menu,ov=G.ov;m.n=G.players.length;G.players.forEach((p,i)=>{m.names[i]=p.name;m.ai[i]=p.ai;});UI.modal=null;newGame(ov&&ov.opts&&!ov.opts.camp?ov:null);render();break;}
    case 'menu':if(G&&G.phase!=='over')save();UI.modal='menu';G=null;render();lobbyAll();break;
    case 'rules':UI.prevModal=UI.modal;UI.modal='rules';render();break;
    case 'qr':UI.modal='qr';render();break;
    case 'close':UI.modal=UI.prevModal==='menu'?'menu':null;UI.prevModal=null;render();break;
    case 'snd':SND.on=!SND.on;try{localStorage.setItem(SND.key,SND.on?'1':'0');}catch(x){}render();break;
    case 'sndtest':sndTest();break;
    case 'mus':MUS.on=!MUS.on;if(MUS.on)SND.on=true;try{localStorage.setItem('juegos-mus',MUS.on?'1':'0');localStorage.setItem(SND.key,SND.on?'1':'0');}catch(x){}render();break;
    case 'full':try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>toast('Este navegador no deja poner la pantalla completa aquí'));}catch(x){}break;
    case 'gx':GAME.ui(t.dataset);break;
    case 'roroll':roRoll(roWho());break;
    case 'ropick':roPick(roPicker(),+t.dataset.c);break;
    case 'rogo':roDone();break;
    case 'ga':doAct(G.current,t.dataset.id);break;
    case 'install':{const ev=UI.instEv;if(ev){UI.instEv=null;ev.prompt();}break;}
  }});
document.addEventListener('change',e=>{if(!PAD.on&&UI.modal==='menu'&&e.target.closest('.menu')){readMenu();lobbyAll();}});

/* ---------- conexión con los móviles (tele) ---------- */
let pushT=null;
function snapshot(seat){if(!G)return null;
  const S={id:G.id,title:GAME.title,names:G.players.map(p=>p.name),colors:G.players.map(p=>p.color),ai:G.players.map(p=>p.ai),cur:G.current,phase:G.phase,order:ORD(),
    scores:G.players.map((p,i)=>GAME.score?GAME.score(G,i):''),pub:GAME.publicOf?GAME.publicOf(G,seat):null,me:seat>=0&&GAME.privateOf?GAME.privateOf(G,seat):null,
    acts:G.phase==='play'&&G.current===seat&&!isAI(seat)&&!UI.busy?(GAME.actions(G,seat)||[]):[],busy:UI.busy,tel:G.phase==='play'&&G.tT0?Math.round(turnSecs()):null,tlim:G.tlim,
    log:(G.log||[]).slice(-3),winner:G.winner,rules:GAME.rules,
    ro:G.phase==='order'&&G.ro?{who:roWho(),busy:UI.busy,res:G.ro.rounds.map(r=>r.e.map(x=>[x.p,x.d?x.d[0]+x.d[1]:0])),ord:G.ro.order,pick:roPicker(),free:roPicker()>=0?roFree():[]}:null};
  return S;}
function pushState(now){if(!ROOM||PAD.on||!G)return;clearTimeout(pushT);const go=()=>{try{ROOM.emit('state',seat=>snapshot(typeof seat==='number'?seat:-1));}catch(e){}};if(now||window.__fast)go();else pushT=setTimeout(go,120);}
function lobbyAll(){if(!ROOM||PAD.on)return;if(!G)ROOM.emit('lobby',lobbySnap());}
function hostInit(){if(!STANDALONE)return;const r=netRoom();
  ROOM=relayRoom(true,r.id,r.k,{net:()=>{const e=document.getElementById('qrst');if(e)e.innerHTML=qrStatus();},
    peers:()=>{const e=document.getElementById('qrst');if(e)e.innerHTML=qrStatus();if(!G){if(UI.modal==='menu'){readMenuSafe();takenSeats().forEach(i=>{if(i<UI.menu.n)UI.menu.ai[i]=0;});menuSave();render();}lobbyAll();}else{render();pushState(true);}},
    hello:pid=>{if(!G)ROOM.emitTo(pid,'lobby',lobbySnap());else pushState(true);},tick:()=>{if(!G)lobbyAll();else pushState(true);}});
  ROOM.on('cmd',({data,peer})=>{const seat=ROOM.seatOf(peer);if(!data||seat<0||!G)return;
    if(data.a==='act'&&G.phase==='play'&&G.current===seat&&!isAI(seat))doAct(seat,data.id);
    else if(data.a==='roll'&&G.phase==='order')roRoll(seat);
    else if(data.a==='pick'&&G.phase==='order')roPick(seat,+data.c);
    else if(data.a==='go'&&G.phase==='order')roDone();
    else if(data.a==='emo')showEmo(seat,data.e);
    else if(GAME.onCmd&&G.phase!=='order')GAME.onCmd(seat,data);});
}
function readMenuSafe(){try{if(document.getElementById('nm0'))readMenu();}catch(e){}}

/* ---------- móvil (mando) ---------- */
function padInit(){const m=/^#j=([a-z0-9]+)\.([A-Za-z0-9_-]+)/.exec(location.hash);if(!m)return false;
  PAD.on=true;document.body.classList.add('padmode');try{const s=sessionStorage.getItem(GAME.id+'-seat');if(s!==null)PAD.seat=+s;}catch(e){}
  ROOM=relayRoom(false,m[1],m[2],{net:padRender});
  ROOM.on('lobby',({data})=>{PAD.lobby=data;if(!PAD.state)padRender();});
  ROOM.on('state',({data})=>{PAD.state=data;PAD.tRecv=Date.now();if(data&&data.cur===PAD.seat&&data.phase==='play'&&PAD.lastCur!==data.cur+'-'+data.tel){try{if(PAD.lastTurn!==data.id+data.cur){padBeep(1);navigator.vibrate&&navigator.vibrate(80);}}catch(e){}PAD.lastTurn=data.id+data.cur;}if(data&&data.cur!==PAD.seat)PAD.lastTurn=null;padRender();});
  if(PAD.seat>=0)ROOM.presence({seat:PAD.seat});
  padRender();return true;}
function padSend(c){if(!ROOM)return;ROOM.emit('cmd',c);try{navigator.vibrate&&navigator.vibrate(15);}catch(e){}}
function padAct(a,t){
  switch(a){
    case 'pseat':PAD.seat=+t.dataset.i;try{sessionStorage.setItem(GAME.id+'-seat',PAD.seat);}catch(e){}ROOM.presence({seat:PAD.seat});padRender();break;
    case 'pchange':PAD.seat=-1;try{sessionStorage.removeItem(GAME.id+'-seat');}catch(e){}ROOM.presence({seat:-1});padRender();break;
    case 'pact':padSend({a:'act',id:t.dataset.id});break;
    case 'gx':GAME.ui(t.dataset);break;
    case 'proll':padSend({a:'roll'});break;
    case 'ppick':padSend({a:'pick',c:+t.dataset.c});break;
    case 'pgo':padSend({a:'go'});break;
    case 'pemo':PAD.emo=!PAD.emo;padRender();break;
    case 'pe':padSend({a:'emo',e:t.dataset.e});PAD.emo=false;padRender();break;
    case 'prules':PAD.rules=!PAD.rules;padRender();break;
    case 'pretry':ROOM.retry();padRender();break;
  }}
function padRender(){if(!PAD.on)return;const S=PAD.state,L=PAD.lobby;let h='';
  if(!S){
    if(NET.err==='nocrypto')h='<div class="pbox"><h2>⚠️ Navegador antiguo</h2><p>Este navegador no admite la conexión cifrada. Prueba con Chrome o Safari actualizados.</p></div>';
    else if(!L)h=`<div class="pbox"><h2>${NET.err?'📡 Buscando la tele…':'📱 Conectando…'}</h2><p>${NET.err?'La tele todavía no responde. Comprueba que tiene el juego abierto y conexión a internet.':'Un momento…'}</p>${NET.err?'<button class="btn" data-act="pretry">🔄 Reintentar</button>':''}</div>`;
    else h=`<div class="pbox"><h2>✅ Conectado a la tele</h2><p>${esc(L.title)}</p><h3>¿Quién eres?</h3><div class="pseats">${L.names.map((n,i)=>`<button class="btn seat${i===PAD.seat?' on':''}" data-act="pseat" data-i="${i}" style="--pc:${L.colors[i]}"${L.taken.includes(i)&&i!==PAD.seat?' disabled':''}><i class="dot"></i>${esc(n)}${L.ai[i]?' 🤖':''}${L.taken.includes(i)&&i!==PAD.seat?' (ocupado)':''}</button>`).join('')}</div>${PAD.seat>=0?'<p>Perfecto. Cuando la tele pulse <b>Empezar</b>, aquí aparecerá lo tuyo.</p>':''}</div>${GAME.padTools?`<div class="ptools">${GAME.padTools()}</div>`:''}`;
  }else{
    const me=PAD.seat,mine=S.cur===me,col=S.colors[me]||'#888';
    if(me<0||me>=S.names.length){h=`<div class="pbox"><h2>¿Quién eres?</h2><div class="pseats">${S.names.map((n,i)=>`<button class="btn seat" data-act="pseat" data-i="${i}" style="--pc:${S.colors[i]}"><i class="dot"></i>${esc(n)}</button>`).join('')}</div></div>`;}
    else{
      h+=`<div class="phead" style="--pc:${col}"><i class="dot"></i><b>${esc(S.names[me])}</b><button class="ib" data-act="pchange" title="Cambiar de jugador">🔁</button></div>`;
      const ph=S.phase==='order'?'🎲 Sorteo del turno':S.phase==='over'?'🏆 Fin de la partida':'';
      h+=`<div class="pturn${mine&&S.phase==='play'?' mine':''}">${S.phase==='over'?`🏆 Gana ${esc(S.names[S.winner])}`:S.phase==='order'?ph:mine?'¡Es tu turno!':'Turno de '+esc(S.names[S.cur])}${S.tel!=null?'<small id="pttime" class="pttime"></small>':''}</div>`;
      if(S.ro){const R=S.ro;if(R.ord&&R.pick>=0){h+=`<div class="pbox">${R.ord.map((i,k)=>`<span style="white-space:nowrap">${k+1}º ${esc(S.names[i])}</span>`).join(' · ')}</div>`;h+=R.pick===me?`<div class="pbox"><h2>🎨 Elige tu color</h2><div class="cols">${R.free.map(c=>`<button data-act="ppick" data-c="${c}" style="--pc:${COLORS[c]}"><i></i>${COLNAMES[c]}</button>`).join('')}</div></div>`:`<p class="sub">🎨 Elige color ${esc(S.names[R.pick])}…</p>`;}else if(R.ord)h+=`<div class="pbox">🎉 Orden: ${R.ord.map((i,k)=>(k+1)+'º '+esc(S.names[i])).join(' · ')}<button class="btn pri big" data-act="pgo">▶ ¡A jugar!</button></div>`;
        else{h+=`<div class="pbox">${R.res.map(r=>r.filter(x=>x[1]).map(x=>esc(S.names[x[0]])+' '+x[1]).join(' · ')).filter(x=>x).join('<br>')||'🎲 Nadie ha tirado todavía'}</div>`;
          if(R.who===me&&!R.busy)h+='<button class="btn pri big" data-act="proll">🎲 ¡Tira tus dados!</button><p class="sub">Mira la tele: los dados caen en el centro.</p>';else if(R.who===me)h+='<p class="sub">🎲 Rodando en la tele…</p>';}}
      if(GAME.padMount)h+='<!--J-->';else if(S.phase!=='order')h+=GAME.padHTML?GAME.padHTML(S,me):'';
      if(S.acts&&S.acts.length)h+=`<div class="pacts">${S.acts.map(a=>`<button class="btn big${a.pri?' pri':''}${a.off?' off':''}" data-act="pact" data-id="${a.id}"${a.off?' disabled':''}>${a.label}</button>${a.off&&a.why?`<small class="why">${a.why}</small>`:''}`).join('')}</div>`;
      h+=`<div class="ptools"><button class="btn" data-act="pemo">💬 …</button><button class="btn" data-act="prules">📖 Reglas</button>${GAME.padTools?GAME.padTools():''}</div>`;
      if(PAD.emo)h+=`<div class="pemos">${EMOS.map(e=>`<button data-act="pe" data-e="${e}">${e}</button>`).join('')}</div>`;
      if(PAD.rules)h+=`<div class="pbox prules"><ul>${(S.rules||[]).map(l=>`<li>${l}</li>`).join('')}</ul></div>`;
      if(S.log&&S.log.length)h+=`<div class="plog">${S.log.map(l=>`<div>${esc(l)}</div>`).join('')}</div>`;
    }}
  if(GAME.padMount){let a=document.getElementById('pa');if(!a){$('#pad').innerHTML='<div id="pa"></div><div id="pj"></div><div id="pb"></div>';a=document.getElementById('pa');}
    const j=document.getElementById('pj'),b=document.getElementById('pb'),[u,v]=h.split('<!--J-->');if(a.__h!==u){a.__h=u;a.innerHTML=u;}if(b.__h!==(v||'')){b.__h=v||'';b.innerHTML=v||'';}
    j.style.display=v==null?'none':'';if(v!=null){if(!j.__m){j.__m=true;GAME.padMount(j);}GAME.padUpdate();}return;}
  $('#pad').innerHTML=h;}

/* ---------- arranque ---------- */
function boot(){menuInit();window.__PADSTATE=()=>PAD.state;if(padInit())return;hostInit();render();
  window.__G=()=>G;window.__UI=UI;window.__RA=()=>{render();pushState(true);};window.__JOIN=()=>joinURL();window.__GAME=GAME;}
