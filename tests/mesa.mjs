// La mesa: 3 móviles + 1 intruso contra un broker local. Nombres, anfitrión, asiento disputado, pausa, notas secretas, relevo por un bot, vuelta y revancha.
// Uso: node mesa.mjs     (en directo: URL=https://fnha.github.io/Fronteras/ node mesa.mjs)
import {chromium} from 'playwright';import {spawn} from 'child_process';import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),LIVE=!!process.env.URL,URL=process.env.URL||'http://127.0.0.1:8091/';let mal=0;const E=[];const ok=(t,b,x)=>{console.log(b?'✔':'✘',t,x===undefined?'':JSON.stringify(x));if(!b)mal++;};
let broker,server;if(!LIVE){broker=spawn(process.execPath,[path.join(here,'broker.js'),'8889'],{stdio:'ignore'});const root=path.join(here,'../docs');server=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';const p=path.join(root,f);fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(d);});}).listen(8091);await new Promise(r=>setTimeout(r,800));}
const init=LIVE?'':"window.__MQTT=['ws://127.0.0.1:8889'];",sl=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms=20000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch(e){}await sl(250);}return false;};
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
try{
  const tv=await(await b.newContext({viewport:{width:1366,height:768}})).newPage();await tv.addInitScript(init);tv.on('pageerror',e=>E.push('tele: '+e.message));await tv.goto(URL+'?t='+Date.now());await sl(1500);const join=await tv.evaluate(()=>__JOIN()),hash=join.slice(join.indexOf('#'));
  const movil=async n=>{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}),p=await c.newPage();await p.addInitScript(init);p.on('pageerror',e=>E.push(n+': '+e.message));await p.goto(URL+hash);await until(async()=>/Conectado a la tele/.test(await p.innerText('#pad')));return p;};
  const A=await movil('A'),B=await movil('B');await A.click('[data-act=pseat][data-i="0"]');await until(()=>A.$('.phst'));ok('el primer móvil dirige la partida 👑',!!await A.$('.phst'));
  await A.fill('#pnm','Fernando');await A.click('[data-act=pname]');ok('el nombre puesto en el móvil sale en la tele',await until(()=>tv.evaluate(()=>UI.menu.names[0]==='Fernando'&&document.getElementById('nm0').value==='Fernando')));
  await B.click('[data-act=pseat][data-i="1"]');await until(()=>B.$('#pnm'));ok('el segundo no dirige',!await B.$('.phst'));
  // escribir sin que un refresco de la tele borre lo escrito
  await B.focus('#pnm');await B.keyboard.type('Ana <b>');await A.click('[data-act=phost][data-k="n"][data-d="-1"]');await sl(900);ok('lo que se está escribiendo no se pierde al refrescar',await B.inputValue('#pnm')==='Ana <b>');await B.click('[data-act=pname]');ok('nombre limpio de símbolos',await until(()=>tv.evaluate(()=>UI.menu.names[1]==='Ana b')),await tv.evaluate(()=>UI.menu.names[1]));
  ok('el anfitrión cambia el número de jugadores',await until(()=>tv.evaluate(()=>UI.menu.n===3)));
  await A.click('[data-act=phost][data-v="esp"]');ok('y el modo de juego',await until(()=>tv.evaluate(()=>modeNow()==='esp'&&UI.menu.opts.mapa==='esp')));await A.screenshot({path:here+'/p_anfitrion.png',fullPage:true});await tv.screenshot({path:here+'/t_menu.png'});
  // asiento disputado
  const X=await movil('X');ok('el asiento ocupado sale bloqueado',await X.$eval('[data-act=pseat][data-i="0"]',e=>e.disabled));
  await X.evaluate(()=>{PAD.seat=0;PAD.seatT=Date.now()-5000;ROOM.presence({seat:0});});ok('quien fuerza un asiento ajeno es devuelto a elegir',await until(()=>X.evaluate(()=>PAD.seat===-1),15000));
  const C=X;await C.click('[data-act=pseat][data-i="2"]');await until(()=>C.$('#pnm'));await C.fill('#pnm','Luis');await C.click('[data-act=pname]');await until(()=>tv.evaluate(()=>UI.menu.names[2]==='Luis'));
  // empezar desde el móvil
  await A.click('[data-act=phost][data-k="start"]');ok('la partida empieza desde el móvil',await until(()=>tv.evaluate(()=>!!G&&G.phase==='order')));
  await until(async()=>{for(const p of [A,B,C])for(const s of ['[data-act=proll]','[data-act=ppick]','[data-act=pgo]']){const e=await p.$(s);if(e)try{await e.click({timeout:800});}catch(x){}}return tv.evaluate(()=>G.phase==='play');},70000);ok('sorteo y colores',await tv.evaluate(()=>G.phase==='play'));
  // pausa
  await A.click('.phst summary');await A.click('[data-act=phost][data-k="pause"]');ok('pausa desde el móvil',await until(()=>tv.evaluate(()=>!!G.paused&&!!document.querySelector('.paub'))));ok('los demás móviles lo ven',await until(async()=>/en pausa/i.test(await B.innerText('#pad'))));
  const bl=await tv.evaluate(()=>{const s=G.s,r=s.res;doAct(G.current,'put:'+terrs(s,G.current)[0]+':1');return s.res===r;});ok('en pausa no se puede jugar',bl);await tv.screenshot({path:here+'/t_pausa.png'});
  await A.click('[data-act=phost][data-k="pause"]');ok('y seguir',await until(()=>tv.evaluate(()=>!G.paused)));
  // notas secretas
  await A.click('.nts summary');await A.click('[data-x=nota][data-to="1"]');await A.click('[data-x=nota][data-k="ata"]');await A.click('[data-x=nota][data-v="2"]');ok('nota secreta: le llega a Ana',await until(async()=>/Vamos los dos a por Luis/.test(await B.innerText('#pnot'))));
  await sl(700);ok('nadie más la ve',!/Vamos los dos/.test(await C.innerText('#pad'))&&!/Vamos los dos/.test(await tv.innerText('body')));ok('la tele solo dice que ha pasado una nota',await tv.evaluate(()=>/nota secreta a Ana/.test(document.body.innerText)));
  await B.screenshot({path:here+'/p_nota.png',fullPage:true});
  await B.click('[data-x=nota][data-to="0"]');await B.click('[data-x=nota][data-k="ok"]');ok('respuesta',await until(()=>tv.evaluate(()=>G.s.nts.length===2&&!!G.s.pal['1-0'])));
  ok('romper la palabra cuenta para el traidor',await tv.evaluate(()=>{const t0=hiOf(G.s).tr[1];notaBreak(G.s,1,0);return hiOf(G.s).tr[1]===t0+1&&G.s.rota.length===1;}));
  ok('tope de notas por ronda',await tv.evaluate(()=>{let k=0;for(let i=0;i<9;i++)if(notaSend(G,2,{b:0,k:'gra'}))k++;return k===4;}));
  // relevo voluntario y vuelta
  await C.click('[data-act=prest]');ok('«me levanto»: un bot juega por Luis',await until(()=>tv.evaluate(()=>G.players[2].ai===2&&G.players[2].sub===1)));ok('Luis puede volver',await until(async()=>!!await C.$('.pau [data-act=prest]')));await C.click('.pau [data-act=prest]');ok('y vuelve',await until(()=>tv.evaluate(()=>G.players[2].ai===0&&!G.players[2].sub)));
  // móvil perdido en su turno
  const cur=await tv.evaluate(()=>{G.current=1;startTurn();changed();return G.current;});await B.context().setOffline(true);await B.close();ok('la tele avisa de que un móvil no responde',await until(()=>tv.evaluate(()=>{render();return !!document.querySelector('.lost');}),45000));
  await until(async()=>!!await A.$('[data-act=phost][data-k="sub"].pri'),12000);await tv.screenshot({path:here+'/t_perdido.png'});await A.click('[data-act=phost][data-k="sub"].pri');ok('el anfitrión pone un bot en su sitio',await until(()=>tv.evaluate(()=>!!G.players[1].sub)));
  // otro móvil ocupa el asiento de quien se fue y recupera el mando
  const D=await movilTarde();async function movilTarde(){const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage();await p.addInitScript(init);p.on('pageerror',e=>E.push('D: '+e.message));await p.goto(URL+hash);await until(async()=>/Quién eres/.test(await p.innerText('#pad')));return p;}
  ok('en partida, los asientos ocupados salen bloqueados',await D.$eval('[data-act=pseat][data-i="0"]',e=>e.disabled));await D.click('[data-act=pseat][data-i="1"]');ok('se entra con otro móvil en el asiento libre',await until(async()=>!!await D.$('.pau [data-act=prest]')));await D.click('.pau [data-act=prest]');ok('y se retoma la partida',await until(()=>tv.evaluate(()=>!G.players[1].sub&&G.players[1].ai===0)));
  // pasar el mando
  if(!await A.$('[data-act=pcrown]'))await A.click('.phst summary');await A.click('[data-act=pcrown][data-i="2"]');ok('el mando pasa a Luis',await until(async()=>!!await C.$('.phst')&&!await A.$('.phst')));
  // la tele se recarga: cada uno conserva su asiento y el mando
  await tv.reload();await sl(2500);ok('tras recargar la tele, el mando sigue en su sitio',await until(async()=>!!await C.$('.phst [data-k="continue"]'),20000));await C.click('.phst [data-k="continue"]');ok('«Continuar» desde el móvil',await until(()=>tv.evaluate(()=>!!G&&G.phase==='play')));ok('mismos asientos',await until(()=>tv.evaluate(()=>takenSeats().sort().join()==='0,1,2')));
  // final y revancha
  await tv.evaluate(()=>{G.s.lim=1;G.s.tc=G.s.tc.map(()=>1);G.s.ended=true;checkOver();});ok('escena de victoria y panel final',await until(()=>tv.evaluate(()=>!!document.querySelector('.ovr')),12000));await sl(1500);await tv.screenshot({path:here+'/t_final.png'});ok('las notas salen a la luz al final',await tv.evaluate(()=>/al descubierto/.test(document.querySelector('.ovr').innerText)));
  await until(()=>C.$('[data-act=phost][data-k="again"]'));await C.click('[data-act=phost][data-k="again"]');ok('revancha desde el móvil',await until(()=>tv.evaluate(()=>!!G&&G.phase==='order')));
  await tv.click('[data-act=menu]');ok('al salir al menú, los móviles vuelven a la sala',await until(async()=>/Conectado a la tele/.test(await A.innerText('#pad'))));
}catch(e){mal++;console.log('✘ '+e.message.slice(0,600));}
if(E.length){mal++;console.log('errores',E.slice(0,6));}console.log(mal?'❌ '+mal+' fallos':'✅ la mesa funciona');await b.close();if(broker)broker.kill();if(server)server.close();process.exit(mal?1:0);
