/* ===== EXPANSIONES =====
   Cada una es un interruptor del menú y se pueden combinar. Mecánicas inspiradas en las ediciones y variantes conocidas de los juegos
   de conquista de territorios; nombres, textos y dibujos propios. El estado vive en s (G.s); s.x dice cuáles están activas. */
const EXPS=[
  ['cap','👑','Capitales','Cada jugador tiene una capital que defiende con 3 dados. Cada capital enemiga que controles da +2 tropas por turno.'],
  ['cast','🏯','Rey en su castillo','Si pierdes tu capital, quedas eliminado y tus demás territorios pasan a ser neutrales. El castillo gana 3 guardias cada turno y no se puede atacar en las dos primeras rondas. Partidas rápidas.'],
  ['cit','🏙️','Ciudades','Territorios con ciudad: +1 tropa por turno a quien los controle.'],
  ['fort','🏰','Fortalezas y búnkeres','Territorios fortificados: +1 al dado más alto del defensor.'],
  ['gen','🎖️','Generales','Cada jugador tiene un general: +1 al dado más alto donde ataca o defiende. Avanza con tus tropas; si lo capturan, vuelve en tu próximo turno.'],
  ['tac','🃏','Cartas de mando','Robas una por turno (máximo 4): refuerzos, general de campo, almirante, espía, diplomático, mariscal y ataque aéreo.'],
  ['mi','🎯','Misiles','Dos por jugador y partida: tu dado más alto pasa a ser un 6 en la siguiente tirada.'],
  ['eco','💰','Monedas y mercado','Cobras 1 moneda por cada 5 territorios, más 1, y compras tropas, fortalezas, máquinas de asedio, cartas de mando y misiles.'],
  ['fac','🧬','Facciones','Cada jugador recibe una facción distinta con un poder propio.'],
  ['dio','⚡','Dioses','Cada turno invocas a un dios: Guerra, Cielo, Magia o Inframundo. No puedes repetir el anterior.'],
  ['luna','🌙','La Luna','Cuatro territorios lunares a los que se llega desde las bases de lanzamiento 🚀 (mundo y España).'],
  ['mar','🌊','Colonias submarinas','Colonias en el mar que abren rutas nuevas (mundo y España).'],
  ['nieb','🌫️','Niebla de guerra','Solo ves las tropas de tus territorios y de sus vecinos. La tele las oculta: hacen falta los móviles.'],
  ['vent','❄️','Ventiscas','Varios territorios quedan helados toda la partida: nadie puede entrar ni pasar.'],
  ['port','🌀','Portales','Tres portales conectan territorios lejanos y cambian de sitio cada 2 rondas.'],
  ['pest','☣️','Peste','Al acabar cada ronda, dos territorios con muchas tropas pierden la mitad.'],
  ['zom','🧟','Horda zombi','Los zombis ocupan parte del mapa, crecen y atacan al acabar cada ronda. Se defienden con un solo dado.'],
  ['ev','📜','Sucesos','Cada ronda pasa algo: cosecha, rebelión, temporal en el mar, levas, deserciones o mercado de cartas.'],
  ['car','🐫','La caravana','Una caravana recorre el mapa: da +3 tropas a quien la tenga. Tras 12 rondas llega a su destino y gana quien tenga más territorios.'],
  ['ali','🤝','Alianzas','Propón treguas de 2 rondas: durante la tregua no os podéis atacar.'],
  ['leg','📖','Legado','El mapa recuerda: tras cada partida, el ganador funda una ciudad y el territorio más disputado queda marcado para las siguientes.']];
const XI=Object.fromEntries(EXPS.map((e,i)=>[e[0],i])),xon=(s,k)=>!!(s.x&&s.x[k]);
const TAC=[['➕','Refuerzos','Tropas extra ahora; cada ronda valen más.'],['⚔️','General de campo','+1 a tu dado más alto en todos los ataques de este turno.'],['⚓','Almirante','Este turno, desembarca una vez de costa a costa, por lejos que esté.'],['🕵️','Espía','Ves la misión y las cartas de un rival y le quitas una carta de mando.'],['🕊️','Diplomático','Tregua obligada con un rival hasta el final de la próxima ronda.'],['🛡️','Mariscal','Se usa sola al defenderte: +1 a tu dado más alto en esa batalla.'],['✈️','Ataque aéreo','Un territorio enemigo pierde de 1 a 6 tropas (siempre queda 1).']];
const FACS=[['🦅','Imperio','+2 tropas de refuerzo por turno.'],['⛰️','Montañeses','+1 al defender territorios con 4 tropas o más.'],['🏴‍☠️','Corsarios','+1 al atacar por mar, portal o cohete.'],['💎','Mercaderes','+3 tropas en cada canje de cartas.'],['🛠️','Ingenieros','+1 tropa en cada territorio que conquistan.'],['🐎','Nómadas','Su movimiento final no necesita territorios conectados.'],['🔥','Conquistadores','Si conquistan 3 territorios en un turno, +3 tropas en el siguiente.'],['🌿','Guerrilleros','Quien les conquista un territorio pierde 1 tropa más.']];
const GODS=[['🗡️','Guerra','Ganas los empates en el primer ataque del turno.'],['🌩️','Cielo','+1 al defenderte hasta tu próximo turno.'],['✨','Magia','Repites los unos al atacar este turno.'],['💀','Inframundo','Recuperas 1 tropa por cada conquista de este turno.']];
const SHOP=[['🪖','2 tropas',2],['🏰','Fortaleza',5],['🃏','Carta de mando',3],['🎯','Misil',4],['🏹','Asedio: +1 al atacar',3]];
const LOGROS=[['Conquista 5 territorios en un turno',(s,p)=>s.ct>=5],['Controla un continente entero',(s,p)=>regsOf(s,p).length>=1],['Controla 2 continentes a la vez',(s,p)=>regsOf(s,p).length>=2],['Controla el 35% del mapa',(s,p)=>terrs(s,p).length>=Math.ceil(playN(s)*.35)],['Reúne 12 tropas en un territorio',(s,p)=>terrs(s,p).some(t=>s.n[t]>=12)],['Conquista en 3 regiones distintas en un turno',(s,p)=>new Set(s.cr||[]).size>=3],['Elimina a un rival',(s,p)=>s.st[p].ko>0],['Ten presencia en 6 regiones (o en todas)',(s,p)=>new Set(terrs(s,p).map(t=>mapOf(s).reg[t])).size>=Math.min(6,mapOf(s).regs.length)],['Gana 4 territorios fronterizos con 3 tropas o más',(s,p)=>terrs(s,p).filter(t=>s.n[t]>=3&&enemyNb(s,t).length).length>=6]];
LOGROS[8][0]='Ten 6 fronteras con 3 tropas o más';
const playN=s=>s.own.filter(o=>o!==-2).length;
const tname=(s,t)=>mapOf(s).names[t];
/* ---------- vecinos: portales, ventiscas, temporal, treguas y desembarcos ---------- */
function nbs(s,t){const M=mapOf(s);let L=M.nb[t];if(s.storm)L=L.filter(u=>!M.sk.has(Math.min(t,u)*1000+Math.max(t,u)));if(s.por&&s.por.includes(t))L=L.concat(s.por.filter(u=>u!==t&&!L.includes(u)));return s.x&&s.x.vent?L.filter(u=>s.own[u]!==-2):L;}
const isSea=(s,a,b)=>{const M=mapOf(s);return M.sk.has(Math.min(a,b)*1000+Math.max(a,b))||!M.nb[a].includes(b);};
const mates=(s,a,b)=>a===b||(!!s.team&&a>=0&&b>=0&&s.team[a]===s.team[b]);
const truce=(s,a,b)=>a>=0&&b>=0&&(mates(s,a,b)||(s.tru||[]).some(z=>(z.a===a&&z.b===b)||(z.a===b&&z.b===a)));
function atkNb(s,t){const o=s.own[t];let L=nbs(s,t).filter(u=>s.own[u]!==o&&!truce(s,o,s.own[u]));if(s.buf&&s.buf.nav&&mapOf(s).coast[t]){const C=mapOf(s).coast;s.own.forEach((q,u)=>{if(C[u]&&q!==o&&q!==-2&&!truce(s,o,q)&&!L.includes(u))L.push(u);});}if(s.x&&s.x.cast&&s.rd<=2&&s.cap)L=L.filter(u=>!(s.cap.includes(u)&&s.own[u]>=0));return L;}
/* Por qué no se puede atacar t (desde f, si ya hay origen elegido): siempre el motivo de verdad */
const casLock=(s,t)=>!!(s.x&&s.x.cast&&s.rd<=2&&s.cap&&s.cap.includes(t)&&s.own[t]>=0);
function porQueNo(s,pi,f,t,nom){const M=mapOf(s),A=t=>`<b>${esc(M.names[t])}</b>`,o=s.own[t];if(o===-2)return `❄️ ${A(t)} está bajo la ventisca: no se puede entrar ni atacar`;
  if(truce(s,pi,o))return s.team&&mates(s,o,pi)?`${A(t)} es de tu equipo`:'🤝 Tenéis una tregua: no puedes atacarle todavía';
  if(casLock(s,t))return `🏯 ${A(t)} es el castillo de ${esc(nom(o))}: no se puede atacar hasta la ronda 3 (vais por la ${s.rd})`;
  const mar=(a,b)=>s.storm&&M.nb[a].includes(b)&&M.sk.has(Math.min(a,b)*1000+Math.max(a,b)),mios=M.nb[t].filter(u=>s.own[u]===pi);
  if(f>=0&&f!==t){if(mar(f,t))return `⛈️ Hay tormenta en el mar: esta ronda no se cruza de ${A(f)} a ${A(t)}`;if(!nbs(s,f).includes(t))return `${A(f)} y ${A(t)} no se tocan`+(mios.length?`. A su lado tienes ${mios.map(A).join(', ')}`:'');}
  if(!mios.length&&!terrs(s,pi).some(u=>nbs(s,u).includes(t)))return `No tienes ningún territorio al lado de ${A(t)}`;
  if(mios.length&&mios.every(u=>mar(u,t)))return `⛈️ Hay tormenta en el mar: esta ronda no se llega a ${A(t)}`;
  return `${mios.map(A).join(' y ')||'Tu territorio de al lado'} ${mios.length>1?'tienen':'tiene'} 1 tropa: hacen falta 2 o más para atacar ${A(t)}`;}
/* ---------- modificadores de una batalla ---------- */
function ctx(s,f,t){const a=s.own[f],d=s.own[t],b=s.buf||{};let am=0,dm=0,dd=2,tw=0,rr=0;const L=[];if(!s.x)return {am,dm,dd,tw,rr,L};const add=(q,v,i)=>{q==='a'?am+=v:dm+=v;L.push([q,(v>0?'+':'')+v+' '+i]);};
  if(s.gen){if(s.gen[a]===f)add('a',1,'🎖️');if(d>=0&&s.gen[d]===t)add('d',1,'🎖️');}if(b.am)add('a',1,'⚔️');if(b.sg)add('a',1,'🏹');if(s.fac){if(s.fac[a]===2&&isSea(s,f,t))add('a',1,'🏴‍☠️');if(d>=0&&s.fac[d]===1&&s.n[t]>=4)add('d',1,'⛰️');}
  if(s.fo&&s.fo[t])add('d',s.fo[t],s.fo[t]>0?'🏰':'⚠️');if(s.dio){if(d>=0&&s.dio[d]===1)add('d',1,'🌩️');if(s.dio[a]===2)rr=1;if(s.dio[a]===0&&!b.fst)tw=1;}
  if(s.cap&&s.cap.includes(t)&&d>=0){dd=3;L.push(['d','👑 3 dados']);}if(xon(s,'zom')&&d===-1)dd=1;if(tw)L.push(['a','🗡️ empates']);if(rr)L.push(['a','✨']);
  return {am:Math.min(2,am),dm:Math.max(-1,Math.min(2,dm)),dd,tw,rr,L};}
/* ---------- preparación ---------- */
function xBlock(s,M){if(!xon(s,'vent'))return [];const N=M.N,want=Math.max(2,Math.round(N*.09)),B=new Set();for(const t of shuffle(Array.from({length:N},(_,i)=>i))){if(B.size>=want)break;B.add(t);const st=[...Array(N).keys()].find(i=>!B.has(i)),v=new Set([st]),q=[st];while(q.length)M.nb[q.pop()].forEach(u=>{if(!B.has(u)&&!v.has(u)){v.add(u);q.push(u);}});if(v.size!==N-B.size||M.regs.some(r=>r.t.every(z=>B.has(z))))B.delete(t);}return [...B];}
const LEGK='fronteras-legado',legAll=()=>{try{return JSON.parse(localStorage.getItem(LEGK)||'{}')||{};}catch(e){return {};}};
function xSetup(s,P){const M=mapOf(s),N=M.N,free=()=>shuffle(s.own.map((o,t)=>t).filter(t=>s.own[t]!==-2)),x=s.x;s.rd=1;s.ct=0;s.cr=[];s.buf={};s.bon=new Array(P).fill(0);s.bt={};
  if(x.cap||x.cast||s.goal==='cap'){x.cap=true;s.cap=[];for(let p=0;p<P;p++){const T=terrs(s,p).sort((a,b)=>enemyNb(s,a).length-enemyNb(s,b).length);const t=T[rnd(Math.max(1,Math.ceil(T.length/3)))];s.cap.push(t);s.n[t]+=x.cast?10:3;}}
  if(x.cit||x.fort||x.eco||x.leg)s.fo=new Array(N).fill(0);if(x.cit||x.leg)s.cit=new Array(N).fill(0);
  if(x.cit)free().slice(0,Math.round(N/6)).forEach(t=>s.cit[t]=1);if(x.fort)free().slice(0,Math.round(N/8)).forEach(t=>s.fo[t]=1);
  if(x.leg&&/^(mundo|esp)/.test(s.map)){const L=(s.camp?(CAMP()||{}).leg:legAll()[s.map.split('+')[0]])||{};Object.entries(L).forEach(([k,v])=>{const t=M.names.indexOf(k);if(t<0||s.own[t]===-2)return;if(v.c)s.cit[t]=1;if(v.f)s.fo[t]=v.f;});}
  if(x.gen)s.gen=Array.from({length:P},(_,p)=>s.cap?s.cap[p]:terrs(s,p).sort((a,b)=>s.n[b]-s.n[a])[0]);
  if(x.tac)s.tac=Array.from({length:P},()=>[rnd(7)]);if(x.mi)s.mi=new Array(P).fill(2);if(x.eco)s.oro=new Array(P).fill(2);
  if(x.fac)s.fac=shuffle([0,1,2,3,4,5,6,7]).slice(0,P);if(x.dio){s.dio=new Array(P).fill(-1);s.dp=new Array(P).fill(-1);}
  if(x.port)s.por=free().slice(0,3);if(x.car)s.car={t:free()[0],k:0,max:12};if(x.ali||x.tac){s.tru=[];s.prop=[];s.pd=new Array(P).fill(-1);}
  if(s.goal==='log'){s.lg=[];}}
/* ---------- ingresos y comienzo de turno ---------- */
function xIncome(s,p){let k=0;const L=[];const a=(v,t)=>{if(v){k+=v;L.push(`${v} ${t}`);}};if(!s.x)return {k,L};if(s.cit)a(terrs(s,p).filter(t=>s.cit[t]).length,'por ciudades');if(s.cap)a(2*s.cap.filter((t,q)=>q!==p&&s.own[t]===p).length,'por capitales');if(s.fac&&s.fac[p]===0)a(2,'del Imperio');if(s.car&&s.own[s.car.t]===p)a(3,'de la caravana');if(s.bon&&s.bon[p])a(s.bon[p],'de premio');return {k,L};}
function xTurn(G,pi){const s=G.s;if(!s.x)return;if(s.x.cast&&s.cap&&s.own[s.cap[pi]]===pi)s.n[s.cap[pi]]+=3;s.ct=0;s.cr=[];s.buf={};s.bon[pi]=0;s.spy=null;if(s.gen&&(s.gen[pi]<0||s.own[s.gen[pi]]!==pi))s.gen[pi]=terrs(s,pi).sort((a,b)=>s.n[b]-s.n[a])[0];if(s.dio){if(s.dio[pi]>=0)s.dp[pi]=s.dio[pi];s.dio[pi]=-1;}
  if(s.tac&&s.tac[pi].length<4)s.tac[pi].push(rnd(7));if(s.oro)s.oro[pi]+=1+Math.floor(terrs(s,pi).length/5);}
/* ---------- final de ronda: lo que ocurre en el mapa ---------- */
function xRound(G){const s=G.s,M=mapOf(s),out=[];if(!s.x)return out;s.rd++;s.storm=false;const live=G.players.map((_,i)=>i).filter(i=>alive(s,i)),nm=i=>G.players[i].name,own=t=>s.own[t]>=0;
  if(s.tru){s.tru=s.tru.filter(z=>s.rd<=z.r);s.prop=s.prop.filter(z=>s.rd<=z.r);}
  if(s.x.port&&s.rd%2===1){s.por=shuffle(s.own.map((o,t)=>t).filter(t=>s.own[t]!==-2)).slice(0,3);out.push(`🌀 Los portales se mueven a ${s.por.map(t=>M.names[t]).join(', ')}`);}
  if(s.car){const L=nbs(s,s.car.t);if(L.length)s.car.t=L[rnd(L.length)];s.car.k++;if(s.car.k>=s.car.max){s.fin=true;out.push('🐫 La caravana llega a su destino: fin de la partida');}else out.push(`🐫 La caravana llega a ${M.names[s.car.t]} (quedan ${s.car.max-s.car.k} rondas)`);}
  if(s.x.pest)shuffle(s.own.map((o,t)=>t).filter(t=>own(t)&&s.n[t]>=4)).slice(0,2).forEach(t=>{const k=Math.floor(s.n[t]/2);s.n[t]-=k;out.push(`☣️ La peste mata ${k} tropas en ${M.names[t]}`);});
  if(s.x.ev&&s.rd>1){const e=rnd(6),rk=live.slice().sort((a,b)=>terrs(s,b).length-terrs(s,a).length),top=rk[0],low=rk[rk.length-1];
    if(e===0){live.forEach(p=>{const T=terrs(s,p);s.n[T[rnd(T.length)]]+=2;});out.push('📜 Buena cosecha: +2 tropas para todos');}
    else if(e===1){const T=terrs(s,top).filter(t=>!(s.cap&&s.cap.includes(t)));if(T.length>3){const t=T[rnd(T.length)];s.own[t]=-1;out.push(`📜 Rebelión: ${nm(top)} pierde ${M.names[t]}`);}}
    else if(e===2){s.storm=true;out.push('📜 Temporal: esta ronda no se puede cruzar el mar');}
    else if(e===3){const T=terrs(s,low);s.n[T[rnd(T.length)]]+=4;out.push(`📜 Levas: +4 tropas para ${nm(low)}`);}
    else if(e===4){let b=-1;s.own.forEach((o,t)=>{if(o>=0&&(b<0||s.n[t]>s.n[b]))b=t;});const k=Math.floor(s.n[b]/3);if(k){s.n[b]-=k;out.push(`📜 Deserción: ${M.names[b]} pierde ${k} tropas`);}}
    else{live.forEach(p=>{if(!s.deck.length)s.deck=shuffle(s.disc.splice(0));if(s.deck.length)s.cards[p].push(s.deck.pop());});out.push('📜 Mercado: todos ganan una carta');}}
  if(s.x.zom){const Z=()=>s.own.map((o,t)=>t).filter(t=>s.own[t]===-1),tot=s.n.reduce((a,n,t)=>a+(s.own[t]>=0?n:0),0);if(!Z().length){const T=s.own.map((o,t)=>t).filter(t=>own(t)&&terrs(s,s.own[t]).length>3&&s.n[t]<=2&&!(s.cap&&s.cap.includes(t)));if(T.length){const t=T[rnd(T.length)];s.own[t]=-1;s.n[t]=3;out.push(`🧟 Los zombis resurgen en ${M.names[t]}`);}}
    let zt=Z().reduce((a,t)=>a+s.n[t],0);Z().forEach(t=>{if(zt<tot*.45){s.n[t]++;zt++;}});let k=1+Math.floor(s.rd/3);const done=new Set();
    for(const z of shuffle(Z())){if(k<=0)break;const T=nbs(s,z).filter(t=>own(t)&&!done.has(t)&&s.n[z]>=2*s.n[t]+1&&terrs(s,s.own[t]).length>1);if(!T.length)continue;const t=T.sort((a,b)=>s.n[a]-s.n[b])[0],p=s.own[t],loss=s.n[t],mv=Math.max(1,s.n[z]-loss-1);if(s.cap&&s.x.cast&&s.cap[p]===t)continue;s.own[t]=-1;s.n[t]=mv;s.n[z]=1;done.add(t);k--;xLost(G,p,t);voz('horda',60000);out.push(`🧟 Los zombis toman ${M.names[t]} a ${nm(p)}`);}}
  xFix(s);return out;}
const xFix=s=>{if(s.gen)s.gen.forEach((t,p)=>{if(t>=0&&s.own[t]!==p)s.gen[p]=-1;});};
function xLost(G,p,t){const s=G.s;if(p>=0&&s.gen&&s.gen[p]===t)s.gen[p]=-1;}
/* ---------- acciones ---------- */
const xNoAtk=(s,p)=>s.sub==='ref'||s.sub==='atk';
function xCan(s,pi,k,n,H){const alv=q=>q!==pi&&q<s.P&&alive(s,q);switch(k){
    case 'tac':{const h=s.tac&&s.tac[pi];if(!h||!xNoAtk(s)||h[n[0]]==null)return false;const c=h[n[0]];if(c===5)return false;if(c===0)return s.sub==='ref';if(c===2)return s.sub==='atk'&&!s.buf.nav;if(c===1)return !s.buf.am;if(c===3)return alv(n[1]);if(c===4)return alv(n[1])&&!truce(s,pi,n[1]);return n[1]!=null&&s.own[n[1]]>=-1&&s.own[n[1]]!==pi&&!truce(s,pi,s.own[n[1]])&&s.n[n[1]]>1;}
    case 'mi':return !!s.mi&&s.mi[pi]>0&&s.sub==='atk'&&!s.buf.mi;
    case 'god':return !!s.dio&&xNoAtk(s)&&s.dio[pi]<0&&n[0]<4&&n[0]!==s.dp[pi];
    case 'buy':{if(!s.oro||!xNoAtk(s)||!SHOP[n[0]]||s.oro[pi]<SHOP[n[0]][2])return false;if(n[0]===0)return s.sub==='ref';if(n[0]===1)return s.own[n[1]]===pi&&s.fo[n[1]]<1;if(n[0]===2)return !!s.tac&&s.tac[pi].length<4;if(n[0]===3)return !!s.mi;return !s.buf.sg;}
    case 'pact':return xon(s,'ali')&&xNoAtk(s)&&alv(n[0])&&!truce(s,pi,n[0])&&s.pd[pi]!==s.rd;
  }return null;}
function xAct(G,pi,k,x,done){const s=G.s,n=G.players[pi].name,nm=i=>G.players[i].name;
  if(k==='tac'){const c=s.tac[pi].splice(x[0],1)[0],T=TAC[c];sfx('good');let m=`${T[0]} ${n} juega ${T[1]}`;
    if(c===0){const v=Math.min(8,3+Math.floor(s.rd/2));s.res+=v;m+=`: +${v} tropas`;}else if(c===1)s.buf.am=1;else if(c===2)s.buf.nav=1;
    else if(c===3){s.spy={by:pi,of:x[1]};if(s.tac[x[1]].length)s.tac[x[1]].splice(rnd(s.tac[x[1]].length),1);m+=` contra ${nm(x[1])}`;}
    else if(c===4){s.tru.push({a:pi,b:x[1],r:s.rd+1});m+=`: tregua con ${nm(x[1])}`;}
    else if(c===6){const q=Math.min(s.n[x[1]]-1,1+rnd(6));s.n[x[1]]-=q;boom(x[1]);m+=`: ${tname(s,x[1])} pierde ${q} tropa${q===1?'':'s'}`;}
    done({msg:m});return true;}
  if(k==='mi'){s.mi[pi]--;s.buf.mi=1;done({msg:`🎯 ${n} prepara un misil: su próximo dado más alto será un 6`});return true;}
  if(k==='god'){s.dio[pi]=x[0];sfx('good');done({msg:`${GODS[x[0]][0]} ${n} invoca al dios de ${GODS[x[0]][1]==='Guerra'||GODS[x[0]][1]==='Magia'?'la '+GODS[x[0]][1]:'el '+GODS[x[0]][1]}`.replace('de el ','del ')});return true;}
  if(k==='buy'){const I=SHOP[x[0]];s.oro[pi]-=I[2];if(x[0]===0)s.res+=2;else if(x[0]===1)s.fo[x[1]]=1;else if(x[0]===2)s.tac[pi].push(rnd(7));else if(x[0]===3)s.mi[pi]++;else s.buf.sg=1;sfx('land');done({msg:`💰 ${n} compra: ${I[1]}${x[0]===1?' en '+tname(s,x[1]):''}`});return true;}
  if(k==='pact'){s.pd[pi]=s.rd;const q=x[0];if(isAI(q)){const m=s.mis&&misNow(s,q),yes=!(m&&m.k==='kill'&&m.p===pi)&&Math.random()<.55;if(yes){s.tru.push({a:pi,b:q,r:s.rd+2});voz('tregua');}done({msg:yes?`🤝 ${n} y ${nm(q)} firman una tregua de 2 rondas`:`🙅 ${nm(q)} rechaza la tregua de ${n}`});}else{s.prop.push({a:pi,b:q,r:s.rd+1});done({msg:`🤝 ${n} propone una tregua a ${nm(q)}`});}return true;}
  return false;}
/* respuesta a una tregua: puede llegar fuera de turno, desde el móvil o la tele */
function xReply(a,b,ok){const s=G&&G.s;if(!s||!s.prop)return;const i=s.prop.findIndex(z=>z.a===a&&z.b===b);if(i<0)return;s.prop.splice(i,1);const A=G.players[a].name,B=G.players[b].name;if(ok&&!truce(s,a,b)){s.tru.push({a,b,r:s.rd+2});voz('tregua');}const m=ok?`🤝 ${A} y ${B} firman una tregua de 2 rondas`:`🙅 ${B} rechaza la tregua de ${A}`;toast(esc(m));log(m);changed();}
/* tras una conquista */
function xWon(G,pi,foe,f,t){const s=G.s;if(!s.x)return '';let m='';s.ct++;s.cr.push(mapOf(s).reg[t]);s.buf.nav=0;xLost(G,foe,t);if(s.fac){if(s.fac[pi]===4)s.n[t]++;if(foe>=0&&s.fac[foe]===7&&s.n[f]>1)s.n[f]--;}if(s.dio&&s.dio[pi]===3)s.n[t]++;
  if(s.cap&&foe>=0&&s.cap[foe]===t){m=` 👑 ¡Era la capital de ${G.players[foe].name}!`;if(s.x.cast&&alive(s,foe)){s.own.forEach((o,u)=>{if(o===foe)s.own[u]=-1;});xFix(s);}}return m;}
/* ---------- marcas junto a las fichas ---------- */
function marksOf(s){if(!s.x)return null;const M=mapOf(s),K=s.own.map(()=>'');if(M.pad&&!M.pad0)M.pad.forEach(t=>K[t]+='🚀');if(s.cap)s.cap.forEach((t,p)=>K[t]+='👑'+(casLock(s,t)?'🔒':''));if(s.gen)s.gen.forEach((t,p)=>{if(t>=0&&s.own[t]===p)K[t]+='🎖️';});if(s.fo)s.fo.forEach((v,t)=>{if(v)K[t]+=v>0?'🏰':'⚠️';});if(s.cit)s.cit.forEach((v,t)=>{if(v)K[t]+='🏙️';});if(s.por)s.por.forEach(t=>K[t]+='🌀');if(s.car)K[s.car.t]+='🐫';s.own.forEach((o,t)=>{if(o===-2)K[t]='❄️';});return K;}
/* ---------- niebla ---------- */
function seen(s,p){const v=new Set();if(p<0)return v;s.own.forEach((o,t)=>{if(o>=0&&mates(s,o,p)){v.add(t);nbs(s,t).forEach(u=>v.add(u));}});return v;}
const maskN=(s,p)=>{if(!xon(s,'nieb')||p==='all')return s.n;const v=seen(s,p);return s.n.map((n,t)=>v.has(t)?n:-1);};
/* ---------- legado ---------- */
function xLegacy(G){const s=G.s;if(!xon(s,'leg')||!/^(mundo|esp)/.test(s.map))return;const A=legAll(),k=s.map.split('+')[0],L=s.camp?((CAMP()||{}).leg||{}):A[k]=A[k]||{},M=mapOf(s),out=[];const T=terrs(s,G.winner).filter(t=>t<(k===EID?SPAIN:WORLD).names.length&&!(L[M.names[t]]||{}).c);if(T.length){const t=T[rnd(T.length)];(L[M.names[t]]=L[M.names[t]]||{}).c=1;out.push(`🏙️ ${G.players[G.winner].name} funda una ciudad en ${M.names[t]}`);}
  const b=Object.entries(s.bt||{}).sort((x,y)=>y[1]-x[1])[0];if(b&&+b[0]<(k===EID?SPAIN:WORLD).names.length){const v=Math.random()<.6?1:-1;(L[M.names[b[0]]]=L[M.names[b[0]]]||{}).f=v;out.push(`${v>0?'🏰 Un búnker':'⚠️ Una cicatriz (escasez de munición: -1 al defender)'} queda en ${M.names[b[0]]}, el más disputado`);}
  if(s.camp){s.legL=L;const p2=G.players.map((_,i)=>i).sort((a,b)=>rankOf(s,b)-rankOf(s,a)).find(i=>i!==G.winner&&alive(s,i)),T2=p2==null?[]:terrs(s,p2).filter(t=>t<(k===EID?SPAIN:WORLD).names.length&&!(L[M.names[t]]||{}).f);if(T2.length){const t=T2[rnd(T2.length)];(L[M.names[t]]=L[M.names[t]]||{}).f=1;out.push(`🏰 ${G.players[p2].name} deja un búnker en ${M.names[t]}`);}}else try{localStorage.setItem(LEGK,JSON.stringify(A));}catch(e){}s.legm=out;out.forEach(log);}
/* ---------- bots ---------- */
function xBot(G,pi,lvl){const s=G.s;if(!s.x||!xNoAtk(s))return null;const go=id=>canDo(s,pi,id)?id:null;let a=null;
  if(s.dio&&s.dio[pi]<0){const L=[0,1,2,3].filter(i=>i!==s.dp[pi]);if(a=go('god:'+L[rnd(L.length)]))return a;}
  const E=terrs(s,pi).flatMap(t=>atkNb(s,t).filter(u=>nbs(s,t).includes(u))),riv=[...new Set(E.map(u=>s.own[u]).filter(o=>o>=0))].sort((x,y)=>troops(s,y)-troops(s,x));
  if(s.tac)for(let i=0;i<s.tac[pi].length;i++){const c=s.tac[pi][i];if(c===0&&(a=go('tac:'+i)))return a;if(c===1&&s.sub==='atk'&&s.ct===0&&(a=go('tac:'+i)))return a;if(c===3&&riv.length&&(a=go(`tac:${i}:${riv[0]}`)))return a;if(c===4&&riv.length>1&&(a=go(`tac:${i}:${riv[0]}`)))return a;if(c===2&&s.tac[pi].length>=4&&(a=go('tac:'+i)))return a;if(c===6&&E.length){const t=E.slice().sort((x,y)=>s.n[y]-s.n[x])[0];if(s.n[t]>3&&(a=go(`tac:${i}:${t}`)))return a;}}
  if(s.oro){if(s.mi&&s.oro[pi]>=9&&(a=go('buy:3')))return a;if(s.oro[pi]>=6){const B=terrs(s,pi).filter(t=>enemyNb(s,t).length).sort((x,y)=>s.n[y]-s.n[x]);if(B.length&&lvl>1&&(a=go('buy:1:'+(s.cap&&s.own[s.cap[pi]]===pi&&s.fo[s.cap[pi]]<1?s.cap[pi]:B[0]))))return a;}if(s.sub==='ref'&&s.oro[pi]>=2&&(lvl===1||s.oro[pi]<5)&&(a=go('buy:0')))return a;}
  if(xon(s,'ali')&&lvl>1&&s.sub==='ref'&&riv.length>1&&Math.random()<.12&&(a=go('pact:'+riv[0])))return a;return null;}
/* ---------- mandos ---------- */
const pName=(V,i)=>`<b style="color:${txc(V.colors[i])}">${esc(V.names[i])}</b>`;
function xHTML(V){const s=V.s,pi=V.pi;if(!s.x||V.busy||!(s.sub==='ref'||s.sub==='atk'))return '';const T=SEL.tool,riv=V.names.map((_,i)=>i).filter(i=>i!==pi&&alive(s,i)),B=(id,l,c)=>canDo({...s,tac:s.tac||(V.me.tac?Object.assign([],{[pi]:V.me.tac}):null)},pi,id)?gb(id,l,c||'xb'):'';let h='';
  if(T){h+=`<div class="xtool">${T.q==='p'?`<p>${T.l}: ¿contra quién?</p>${riv.filter(i=>!(T.nt&&truce(s,pi,i))).map(i=>`<button class="btn xb" data-act="gx" data-x="send" data-id="${T.id}:${i}">${pName(V,i)}</button>`).join('')}`:`<p>${T.l}: toca ${T.own?'un territorio tuyo':'un territorio enemigo'} en el mapa.</p>`}<button class="btn sm" data-act="gx" data-x="tool">✖ Cancelar</button></div>`;return `<div class="xbox">${h}</div>`;}
  const tool=(id,l,q,o)=>`<button class="btn xb" data-act="gx" data-x="tool" data-id="${id}" data-l="${esc(l)}" data-q="${q}" data-o="${o||''}">${l}</button>`;
  if(s.dio)h+=s.dio[pi]<0?`<p class="sub">⚡ Invoca a un dios:</p><div class="two">${GODS.map((g,i)=>B('god:'+i,`${g[0]} ${g[1]}<small>${g[2]}</small>`)).join('')}</div>`:`<p class="sub">${GODS[s.dio[pi]][0]} ${GODS[s.dio[pi]][1]}: ${GODS[s.dio[pi]][2]}</p>`;
  const tc=V.me.tac||[];if(tc.length)h+=`<p class="sub">🃏 Cartas de mando</p><div class="two">${tc.map((c,i)=>{const K=TAC[c],l=`${K[0]} ${K[1]}<small>${K[2]}</small>`;if(c===5)return `<div class="xpas">${l}</div>`;if(c===3||c===4)return tool('tac:'+i,l,'p',c===4?'nt':'');if(c===6)return tool('tac:'+i,l,'t');return B('tac:'+i,l)||`<div class="xpas">${l}</div>`;}).join('')}</div>`;
  if(s.mi)h+=s.buf.mi?'<p class="sub">🎯 Misil listo para la próxima tirada</p>':B('mi',`🎯 Usar misil (quedan ${s.mi[pi]})`);
  if(s.oro)h+=`<p class="sub">💰 ${s.oro[pi]} monedas</p><div class="two">${SHOP.map((I,i)=>i===1?(s.oro[pi]>=I[2]?tool('buy:1',`${I[0]} ${I[1]}<small>${I[2]} monedas</small>`,'t','own'):''):B('buy:'+i,`${I[0]} ${I[1]}<small>${I[2]} monedas</small>`)).join('')}</div>`;
  if(xon(s,'ali')&&s.pd[pi]!==s.rd&&riv.some(i=>!truce(s,pi,i)))h+=tool('pact','🤝 Proponer tregua','p','nt');
  return h?`<details class="xbox"${SEL.xo===false?'':' open'}><summary>🧩 Expansiones</summary>${h}</details>`:'';}
/* información siempre visible: facción, treguas, objetivos públicos y situación */
function xInfo(V){const s=V.s,p=V.pi;if(!s.x)return '';let h='';if(s.team)h+=`<div>👥 Equipo: ${V.names.map((_,i)=>i).filter(i=>i!==p&&mates(s,i,p)).map(i=>pName(V,i)).join(', ')||'solo'}</div>`;if(s.fac){const f=FACS[s.fac[p]];h+=`<div>${f[0]} <b>${f[1]}</b>: ${f[2]}</div>`;}
  if(V.me.spy)h+=`<div>🕵️ ${pName(V,V.me.spy.of)}: ${V.me.spy.m?esc(misText(s,V.me.spy.m,V.names)):'sin misión secreta'} · cartas ${V.me.spy.c.map(c=>c>=mapOf(s).N?WILD:SYM[c%3]).join('')||'ninguna'}</div>`;
  (s.tru||[]).filter(z=>z.a===p||z.b===p).forEach(z=>h+=`<div>🤝 Tregua con ${pName(V,z.a===p?z.b:z.a)} hasta acabar la ronda ${z.r}</div>`);if(s.storm)h+='<div>🌊 Temporal: no se puede cruzar el mar</div>';if(s.car)h+=`<div>🐫 Caravana en ${esc(tname(s,s.car.t))}: quedan ${s.car.max-s.car.k} rondas</div>`;if(s.buf&&s.buf.nav&&V.on)h+='<div>⚓ Puedes desembarcar en cualquier costa</div>';
  if(s.lg)h+=`<details><summary>🏅 Objetivos públicos: llevas ${s.lg.filter(z=>z.by===p).length} de 3</summary>${LOGROS.map((L,i)=>{const z=s.lg.find(z=>z.i===i);return `<div class="${z?'done':''}">${z?'✅':'▫️'} ${L[0]}${z?' · '+pName(V,z.by):''}</div>`;}).join('')}</details>`;return h?`<div class="xinfo">${h}</div>`:'';}
function propHTML(V,who){const s=V.s;return (s.prop||[]).filter(z=>who(z.b)).map(z=>`<div class="xprop">🤝 ${pName(V,z.a)} propone una tregua de 2 rondas a ${pName(V,z.b)}<div class="two"><button class="btn pri" data-act="gx" data-x="reply" data-a="${z.a}" data-b="${z.b}" data-ok="1">Aceptar</button><button class="btn" data-act="gx" data-x="reply" data-a="${z.a}" data-b="${z.b}" data-ok="">Rechazar</button></div></div>`).join('');}
/* ---------- menú ---------- */
const expOn=()=>new Set((UI.menu&&UI.menu.opts.exp)||[]);
const PRESETS=[['Ninguna',[]],['Clásica ampliada',['cap','cit','fort','gen']],['Futurista',['gen','eco','tac','luna','mar','mi','fac']],['Mitología',['dio','pest','gen','fort','ev']],['Medieval',['cap','cast','eco','fort','tac','ali']],['Caos digital',['nieb','vent','port','zom','ali']],['¡Todas!',EXPS.map(e=>e[0])]];
function expMenuHTML(){const E=expOn();return `<div class="panel exps"><h2>🧩 Expansiones <small>${E.size} activa${E.size===1?'':'s'}</small></h2><div class="mrow">${PRESETS.map((p,i)=>`<button class="chip" data-act="gx" data-x="preset" data-n="${i}">${p[0]}</button>`).join('')}</div><div class="egrid">${EXPS.map(e=>`<button class="ecard${E.has(e[0])?' on':''}" data-act="gx" data-x="exp" data-id="${e[0]}"><b>${e[1]} ${e[2]}</b><span>${e[3]}</span></button>`).join('')}</div><div class="row"><button class="btn pri" data-act="gx" data-x="expback">✔ Listo</button></div></div>`;}
