/* ===== ENLACE TELE-MÓVILES =====
   Varios repetidores públicos MQTT (protocolo de mensajería) a la vez, por WebSocket seguro, con cifrado AES-GCM.
   La tele es el anfitrión; cada móvil es un mando. Probado en Colonos de la Isla (mosquitto falló: no usarlo). */
const BROKERS=(window.__MQTT||['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker-cn.emqx.io:8084/mqtt']);
const NET={links:[],ok:false,phones:0,err:null,lastTv:0};
const B64U={enc:u=>{let s='';u.forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');},
  dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}};
function rndId(n){const a='abcdefghijkmnpqrstuvwxyz23456789';const u=new Uint8Array(n);try{crypto.getRandomValues(u);}catch(e){u.forEach((x,i)=>u[i]=Math.random()*256);}let s='';u.forEach(x=>s+=a[x%a.length]);return s;}
/* sala de la tele: estable entre recargas, así los móviles vuelven solos */
function netRoom(){let r=null;try{r=JSON.parse(localStorage.getItem(GAME.id+'-sala')||'null');}catch(e){}
  if(!r||!r.id||!r.k){const k=new Uint8Array(16);try{crypto.getRandomValues(k);}catch(e){k.forEach((x,i)=>k[i]=Math.random()*256);}r={id:rndId(10),k:B64U.enc(k)};try{localStorage.setItem(GAME.id+'-sala',JSON.stringify(r));}catch(e){}}
  return r;}
function joinURL(){const r=netRoom();return location.origin+location.pathname+'#j='+r.id+'.'+r.k;}
/* ---- cliente MQTT 3.1.1 mínimo (QoS 0) con reconexión ---- */
function mqttLink(url,onMsg,onState){
  const te=new TextEncoder(),cid='j'+rndId(14);let ws=null,buf=new Uint8Array(0),ping=null,alive=false,closed=false,subs=[],cto=null,pid=1,back=1500;
  const str=s=>{const b=te.encode(s);const o=new Uint8Array(2+b.length);o[0]=b.length>>8;o[1]=b.length&255;o.set(b,2);return o;};
  const len=n=>{const o=[];do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d);}while(n>0);return o;};
  const pkt=(h,parts)=>{let n=0;parts.forEach(p=>n+=p.length);const L=len(n);const o=new Uint8Array(1+L.length+n);o[0]=h;o.set(L,1);let i=1+L.length;parts.forEach(p=>{o.set(p,i);i+=p.length;});return o;};
  const raw=u=>{try{if(ws&&ws.readyState===1){ws.send(u);return true;}}catch(e){}return false;};
  const subP=t=>pkt(0x82,[new Uint8Array([0,(pid++%250)+1]),str(t),new Uint8Array([0])]);
  const parse=()=>{for(;;){if(buf.length<2)return;let m=1,v=0,i=1,b;do{if(i>=buf.length)return;b=buf[i++];v+=(b&127)*m;m*=128;}while(b&128&&i<6);
      if(buf.length<i+v)return;const h=buf[0],body=buf.subarray(i,i+v);buf=buf.slice(i+v);const ty=h>>4;
      if(ty===2){if(body[1]===0){alive=true;back=1500;clearTimeout(cto);subs.forEach(t=>raw(subP(t)));onState('up');}else{onState('refused');try{ws.close();}catch(e){}}}
      else if(ty===3){const tl=(body[0]<<8)|body[1];const topic=new TextDecoder().decode(body.subarray(2,2+tl));let p=2+tl;if((h>>1)&3)p+=2;try{onMsg(topic,body.slice(p));}catch(e){}}}};
  const open=()=>{if(closed)return;buf=new Uint8Array(0);try{ws=new WebSocket(url,'mqtt');}catch(e){onState('down');setTimeout(open,back=Math.min(20000,back*1.7));return;}ws.binaryType='arraybuffer';
    cto=setTimeout(()=>{if(!alive){try{ws.close();}catch(e){}}},8000);
    ws.onopen=()=>{raw(pkt(0x10,[str('MQTT'),new Uint8Array([4,2,0,40]),str(cid)]));};
    ws.onmessage=e=>{const u=new Uint8Array(e.data);const n=new Uint8Array(buf.length+u.length);n.set(buf);n.set(u,buf.length);buf=n;parse();};
    ws.onclose=ev=>{const was=alive;alive=false;clearInterval(ping);clearTimeout(cto);if(closed)return;onState(was?'lost':'down');if(!was)back=Math.min(20000,back*1.7);setTimeout(open,was?700:back);};
    ws.onerror=()=>{};clearInterval(ping);ping=setInterval(()=>raw(new Uint8Array([0xC0,0])),25000);};
  open();
  return {ok:()=>alive,sub(t){subs.push(t);if(alive)raw(subP(t));},send(addr,u){return alive&&raw(pkt(0x30,[str(addr),u]));},close(){closed=true;clearInterval(ping);try{ws&&ws.close();}catch(e){}}};
}
/* ---- cifrado ---- */
async function relayKey(k){try{if(!crypto.subtle||!k)return null;return await crypto.subtle.importKey('raw',B64U.dec(k),'AES-GCM',false,['encrypt','decrypt']);}catch(e){return null;}}
async function seal(key,obj){const pt=new TextEncoder().encode(JSON.stringify(obj));if(!key){const o=new Uint8Array(pt.length+1);o[0]=0;o.set(pt,1);return o;}
  const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,pt));const o=new Uint8Array(13+ct.length);o[0]=1;o.set(iv,1);o.set(ct,13);return o;}
async function unseal(key,u){try{if(u[0]===0)return key?null:JSON.parse(new TextDecoder().decode(u.subarray(1)));if(u[0]!==1||!key)return null;
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(1,13)},key,u.subarray(13));return JSON.parse(new TextDecoder().decode(pt));}catch(e){return null;}}
/* ---- sala ----
   Tele: room.emit(tema, datos) envía a todos los móviles. Si datos es una función, se llama con el asiento de cada móvil
   para que cada uno reciba solo lo suyo (sus cartas, su atril…). room.on(tema, f) recibe {data, peer}.
   Móvil: room.emit(tema, datos) envía a la tele. room.presence({seat}) dice qué jugador es. */
function relayRoom(isHost,roomId,keyStr,hooks){
  hooks=hooks||{};const st={h:{},pres:{},others:{}};const base=GAME.id+'/v1/'+roomId;let key=null,ready=false;const q=[];
  let pidMe=null;if(!isHost){try{pidMe=sessionStorage.getItem(GAME.id+'-pid');}catch(e){}if(!pidMe){pidMe=rndId(12);try{sessionStorage.setItem(GAME.id+'-pid',pidMe);}catch(e){}}}
  const fire=(t,d,peer)=>(st.h[t]||[]).forEach(f=>{try{f({topic:t,data:d,peer:peer||'tv'});}catch(e){console.error(e);}});
  const L=[];let cur=-1;
  const sendTo=async(li,addr,obj)=>{const l=L[li];if(!l||!l.ok())return false;const u=await seal(key,obj);return l.send(addr,u);};
  const linkState=()=>{NET.links=L.map(l=>l&&l.ok()?'up':'down');NET.ok=L.some(l=>l&&l.ok());hooks.net&&hooks.net();};
  const peersChange=()=>{NET.phones=Object.keys(st.others).length;hooks.peers&&hooks.peers(Object.keys(st.others).map(k=>({peer:k,presence:st.others[k].p||{}})));};
  const hostMsg=async(li,u)=>{const m=await unseal(key,u);if(!m||typeof m!=='object'||typeof m.pid!=='string'||m.pid.length>40)return;
    let o=st.others[m.pid];if(m.k==='bye'){if(o){delete st.others[m.pid];peersChange();}return;}
    const isNew=!o;if(!o)o=st.others[m.pid]={p:{},li,addr:'',last:0,seen:[]};
    o.li=li;o.addr=base+'/p/'+m.pid;o.last=Date.now();
    if(m.u){if(o.seen.includes(m.u))return;o.seen.push(m.u);if(o.seen.length>60)o.seen.shift();}
    let pc=false;if(m.p&&typeof m.p==='object'&&JSON.stringify(m.p)!==JSON.stringify(o.p)){o.p=m.p;pc=true;}
    if(m.k==='emit'&&typeof m.t==='string')fire(m.t,m.d,m.pid);
    if(isNew||pc)peersChange();if(isNew&&hooks.hello)hooks.hello(m.pid);};
  let seq=Date.now()%100000;
  const padSendRaw=async obj=>{obj.pid=pidMe;obj.u=++seq;const tgt=cur>=0&&L[cur]&&L[cur].ok()?[cur]:L.map((l,i)=>i).filter(i=>L[i]&&L[i].ok());for(const i of tgt)await sendTo(i,base+'/tv',obj);};
  const padMsg=async(li,u)=>{const m=await unseal(key,u);if(!m)return;NET.lastTv=Date.now();if(cur<0||!L[cur]||!L[cur].ok())cur=li;
    if(NET.err){NET.err=null;hooks.net&&hooks.net();}
    if(m.k==='emit'&&typeof m.t==='string')fire(m.t,m.d);};
  const room={
    emit:async(t,d)=>{if(!ready)return;if(isHost){for(const k of Object.keys(st.others)){const o=st.others[k];const D=typeof d==='function'?d((o.p||{}).seat):d;await sendTo(o.li,o.addr,{k:'emit',t,d:D});}}
      else padSendRaw({k:'emit',t,d});},
    emitTo:async(pid,t,d)=>{const o=st.others[pid];if(o)await sendTo(o.li,o.addr,{k:'emit',t,d});},
    on:(t,f)=>{(st.h[t]=st.h[t]||[]).push(f);},
    seatOf:pid=>{const o=st.others[pid];return o&&o.p&&typeof o.p.seat==='number'?o.p.seat:-1;},
    phones:()=>Object.keys(st.others).map(k=>({peer:k,presence:st.others[k].p||{}})),
    presence:p=>{Object.assign(st.pres,p);Object.keys(st.pres).forEach(k=>{if(st.pres[k]===null)delete st.pres[k];});if(!isHost){if(ready)padSendRaw({k:'pres',p:st.pres});else q.push(()=>padSendRaw({k:'pres',p:st.pres}));}},
    retry:()=>{NET.err=null;NET.t0=Date.now();NET.lastTv=0;cur=-1;padSendRaw({k:'hi',p:st.pres});}
  };
  startLinks();
  async function startLinks(){key=await relayKey(keyStr);if(keyStr&&!key&&!isHost)NET.err='nocrypto';
    BROKERS.forEach((url,i)=>{const l=mqttLink(url,(topic,u)=>isHost?hostMsg(i,u):padMsg(i,u),s=>{if(s==='up'&&!isHost)padSendRaw({k:'hi',p:st.pres});if(s!=='up'&&i===cur)cur=-1;linkState();});
      L[i]=l;l.sub(isHost?base+'/tv':base+'/p/'+pidMe);});
    linkState();ready=true;q.splice(0).forEach(f=>f());
    if(isHost){setInterval(()=>{const now=Date.now();let ch=false;Object.keys(st.others).forEach(k=>{if(now-st.others[k].last>25000){delete st.others[k];ch=true;}});if(ch)peersChange();hooks.tick&&hooks.tick();},5000);}
    else{NET.t0=Date.now();setInterval(()=>{padSendRaw({k:'ping',p:st.pres});const quiet=Date.now()-(NET.lastTv||NET.t0);
        if(quiet>11000){cur=-1;if(NET.err!=='notv'&&NET.err!=='nocrypto'){NET.err='notv';hooks.net&&hooks.net();}}},3500);
      addEventListener('pagehide',()=>{padSendRaw({k:'bye'});});}}
  return room;
}
