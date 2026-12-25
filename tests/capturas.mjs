// Capturas de la tele y del modo vertical para revisarlas a mano. Usa dist/index.html.
import {chromium} from 'playwright';import path from 'path';import {fileURLToPath} from 'url';const here=path.dirname(fileURLToPath(import.meta.url));
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});const U='file://'+path.join(here,'../dist/index.html');const err=[];const sl=ms=>new Promise(r=>setTimeout(r,ms));
const ab=async(v,o={})=>{const c=await b.newContext({viewport:v,...o});const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));await p.goto(U);await sl(300);return p;};
const ini=(p,n,op,ai)=>p.evaluate(([n,op,ai])=>{document.querySelector(`[data-act=mn][data-n="${n}"]`).click();const N=['Fernando','Ana','Luis','Marta','Pablo','Elena','Javi','Sara'];for(let i=0;i<n;i++){document.getElementById('nm'+i).value=N[i];document.getElementById('ai'+i).value=String(ai[i%ai.length]);}for(const k in op)document.getElementById('op_'+k).value=op[k];document.querySelector('[data-act=start]').click();roDoneAll();},[n,op,ai]);
const pre=p=>p.evaluate(()=>{window.roDoneAll=()=>{G.order=G.players.map((_,i)=>i);G.ro.order=G.order;roDone();};});
const p=await ab({width:1366,height:768});await p.screenshot({path:here+'/c_menu.png'});await pre(p);await ini(p,8,{mapa:'azar',ritmo:'2'},[0,2,3,2]);await sl(2500);
await p.evaluate(()=>{const t=terrs(G.s,0).filter(t=>enemyNb(G.s,t).length)[0];doAct(0,'put:'+t+':'+G.s.res);doAct(0,'go');tapT(t);tapT(enemyNb(G.s,t)[0]);});await sl(700);await p.screenshot({path:here+'/c_8.png'});
await p.evaluate(()=>{G.players.forEach(q=>q.ai=2);selClear();render();});await sl(5000);await p.screenshot({path:here+'/c_8b.png'});
await p.evaluate(()=>{const s=G.s;s.own=s.own.map((x,i)=>i%5?0:x);UI.busy=false;G.winner=0;G.phase='over';UI.modal='over';render();});await sl(300);await p.screenshot({path:here+'/c_fin.png'});
const t=await ab({width:1920,height:1080});await pre(t);await ini(t,2,{},[0,3]);await sl(2500);await t.evaluate(()=>{G.s.cards[0]=[0,3,6];SEL.peek=true;render();});await sl(300);await t.screenshot({path:here+'/c_tv.png'});
const m=await ab({width:390,height:844},{isMobile:true,hasTouch:true});await m.screenshot({path:here+'/c_v_menu.png'});await pre(m);await ini(m,4,{},[0,2]);await sl(2500);await m.screenshot({path:here+'/c_v.png'});
console.log(err.length?'❌ '+err.join(' | '):'✅ sin errores');await b.close();
