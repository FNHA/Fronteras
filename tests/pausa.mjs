// Pausa en la partida exprés: desde cualquier móvil, desde la tele y con la tecla P; se paran todos los relojes. Uso: node pausa.mjs (en directo: URL=...)
import {chromium} from 'playwright';import {spawn} from 'child_process';import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),LIVE=!!process.env.URL,URL=process.env.URL||'http://127.0.0.1:8092/';let mal=0;const E=[];const ok=(t,b,x)=>{console.log(b?'✔':'✘',t,x===undefined?'':JSON.stringify(x));if(!b)mal++;};
let broker,server;if(!LIVE){broker=spawn(process.execPath,[path.join(here,'broker.js'),'8892'],{stdio:'ignore'});const root=path.join(here,'../docs');server=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';const p=path.join(root,f);fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(d);});}).listen(8092);await new Promise(r=>setTimeout(r,800));}
const init=LIVE?'':"window.__MQTT=['ws://127.0.0.1:8892'];",sl=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms=20000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch(e){}await sl(150);}return false;};
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
try{
  const tv=await(await b.newContext({viewport:{width:1366,height:768}})).newPage();await tv.addInitScript(init);tv.on('pageerror',e=>E.push('tele: '+e.message));await tv.goto(URL+'?t='+Date.now());await sl(1500);const join=await tv.evaluate(()=>__JOIN()),hash=join.slice(join.indexOf('#')),P=[];
  for(let i=0;i<3;i++){const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();await p.addInitScript(init);p.on('pageerror',e=>E.push('móvil '+i+': '+e.message));await p.goto(URL+hash);await until(()=>p.$('[data-act=pseat]'),40000);await p.click(`[data-act=pseat][data-i="${i}"]`);P.push(p);}
  const [A,B,C]=P;await until(()=>tv.evaluate(()=>ROOM.phones().length===3));await tv.click('[data-act=mn][data-n="3"]');await tv.click('[data-x=expres]');ok('exprés en marcha con 60 s por turno',await tv.evaluate(()=>G.tlim===60));
  await tv.evaluate(()=>{G.order=[0,1,2];G.ro.order=G.order;G.ro.pickI=9;G.players.forEach((p,i)=>{p.color=COLORS[i];p.name=['Fernando','Ana','Luis'][i];});roDone();});
  const queda=()=>tv.evaluate(()=>G.tlim-((G.paused||Date.now())-G.tT0)/1000);
  ok('el botón de la tele lleva la palabra Pausa',/Pausa/.test(await tv.innerText('.hbtns [data-act=pause]')));await tv.screenshot({path:here+'/pa_tv0.png'});
  // Ana no dirige ni es su turno, y puede pausar
  ok('Ana no dirige y tiene el botón',!await B.$('.phst')&&await until(()=>B.$('[data-act=ppause]')));await sl(500);await B.screenshot({path:here+'/pa_movil0.png'});await B.click('[data-act=ppause]');ok('Ana para la partida',await until(()=>tv.evaluate(()=>!!G.paused)));
  ok('la tele dice quién',await until(async()=>/pedido Ana/.test(await tv.innerText('.paub'))));ok('y los móviles también',await until(async()=>/pedido Ana/.test(await A.innerText('#pad'))));
  const q0=await queda();await tv.evaluate(()=>{const d=200000;G.paused-=d;G.tT0-=d;});await sl(1500);ok('200 s de pausa: el turno sigue siendo de Fernando y queda lo mismo',Math.abs(await queda()-q0)<.2&&await tv.evaluate(()=>G.current===0&&G.phase==='play'),[q0,await queda()]);
  await tv.screenshot({path:here+'/pa_tv.png'});await B.screenshot({path:here+'/pa_movil.png'});
  await C.click('[data-act=ppause]:not([data-on])');ok('Luis la reanuda',await until(()=>tv.evaluate(()=>!G.paused)));await sl(600);ok('el reloj sigue donde estaba',Math.abs(await queda()-q0)<4,[q0,await queda()]);
  // tecla y botón de la tele
  await tv.keyboard.press('p');ok('la tecla P para',await tv.evaluate(()=>!!G.paused&&G.pby===-1));await tv.click('.paub [data-act=pause]');ok('el botón de la tele sigue',await tv.evaluate(()=>!G.paused));
  // espera de los dados del defensor
  await tv.evaluate(()=>{const s=G.s;s.res=0;s.sub='atk';const f=s.own.findIndex((o,t)=>o===0&&atkNb(s,t).some(u=>s.own[u]===1)),t=atkNb(s,f).find(u=>s.own[u]===1);s.n[f]=12;s.n[t]=11;UI.bw=null;changed();doAct(0,`atk:${f}:${t}:1`);});
  ok('el defensor tiene que tirar',await tv.evaluate(()=>!!UI.bat&&!UI.bat.go));await A.click('[data-act=ppause][data-on="1"]');ok('Fernando para con los dados pendientes',await until(()=>tv.evaluate(()=>!!G.paused),4000));await sl(11000);ok('11 s en pausa y los dados no han caído solos',await tv.evaluate(()=>!!UI.bat&&!UI.bat.go));
  const q1=await queda();await B.click('[data-act=ppause]:not([data-on])');await until(()=>tv.evaluate(()=>!G.paused));await until(()=>B.$('[data-x=def]'));await B.click('[data-x=def]');await C.click('[data-x=bet][data-y="1"]');ok('al seguir, Ana tira, Luis apuesta y ruedan los dados',await until(()=>tv.evaluate(()=>!UI.bat||UI.bat.go),5000));ok('la batalla termina',await until(()=>tv.evaluate(()=>!UI.busy),15000));const q2=await queda();ok('el reloj no gana ni pierde tiempo de más',q2<=q1+7&&q2>q1-14,[q1,q2]);
  // salir al menú y continuar
  await tv.evaluate(()=>{if(G.s.occ)doAct(0,'occ:'+G.s.occ.min);});await sl(300);const q3=await queda();await tv.evaluate(()=>{toMenu();const k=KEY(),s=JSON.parse(localStorage.getItem(k));s.tT0-=9e5;s.svAt-=9e5;localStorage.setItem(k,JSON.stringify(s));goOn();});await sl(800);ok('15 minutos en el menú no gastan el turno',Math.abs(await queda()-q3)<3&&await tv.evaluate(()=>G.current===0),[q3,await queda()]);
  // sin pausa el límite sigue funcionando
  await tv.evaluate(()=>{G.tT0-=61000;});ok('sin pausa, a los 60 s pasa el turno',await until(()=>tv.evaluate(()=>G.current===1),6000));
}catch(e){ok('sin excepciones',false,String(e).slice(0,400));}
ok('sin errores de página',!E.length,E.slice(0,5));await b.close();if(broker)broker.kill();if(server)server.close();console.log(mal?`❌ ${mal} fallos`:'✅ pausa');process.exit(mal?1:0);
