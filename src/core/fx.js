/* ===== sonido y dados =====
   Sonidos cortos sintetizados para la interfaz (clics, dados, avisos, fanfarria).
   Lección aprendida: para ambientes largos (lluvia, mar…) usar grabaciones reales con licencia libre, no ruido sintético. */
const SND={ctx:null,on:true,vol:.85,key:'fronteras-snd'}; /* clave propia: silenciar otro juego de la misma web no silencia este */
function sndUnlock(){if(SND.ctx){if(SND.ctx.state!=='running')SND.ctx.resume();return;}try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;SND.ctx=new C();SND.g=SND.ctx.createGain();SND.g.gain.value=SND.vol;const L=SND.ctx.createDynamicsCompressor?SND.ctx.createDynamicsCompressor():null;if(L){L.threshold.value=-6;L.ratio.value=12;L.release.value=.15;SND.g.connect(L);L.connect(SND.ctx.destination);}else SND.g.connect(SND.ctx.destination);try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}if(SND.ctx.state!=='running')SND.ctx.resume();sndLoad();}catch(e){}}
/* grabaciones: build.py deja en window.__SND la dirección de cada una (o el propio archivo, en la versión de un solo archivo) */
const SMP={},SMPN={dice:3,boom:2},MUS={on:true,g:[],lv:-1};try{MUS.on=localStorage.getItem('juegos-mus')!=='0';}catch(e){}
function sndLoad(){const F=window.__SND;if(!F||PAD.on||typeof fetch==='undefined')return;const get=u=>u.startsWith('data:')?Promise.resolve(Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer):fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();});
  Object.keys(F).sort((a,b)=>/^m\d/.test(a)-/^m\d/.test(b)).forEach(k=>get(F[k]).then(b=>SND.ctx.decodeAudioData(b)).then(b=>{SMP[k]=b;}).catch(()=>{}));}
function smp(k,v){const n=SMPN[k],b=SMP[n?k+(1+rnd(n)):k],C=SND.ctx;if(!b||!C)return false;if(!SND.on)return true;const s=C.createBufferSource(),g=C.createGain();s.buffer=b;g.gain.value=v||1;s.connect(g);g.connect(SND.g);s.start();return true;}
/* música en tres capas sincronizadas: suenan siempre las tres y solo cambia el volumen de cada una según la tensión */
function musTick(){const C=SND.ctx;if(!C||PAD.on||!(SMP.m1&&SMP.m2&&SMP.m3))return;const want=MUS.on&&SND.on&&G&&(G.phase==='play'||G.phase==='order')&&UI.modal!=='menu'&&!document.hidden;
  if(!MUS.g.length){if(!want)return;const t=C.currentTime+.1;MUS.g=[1,2,3].map(i=>{const s=C.createBufferSource(),g=C.createGain();s.buffer=SMP['m'+i];s.loop=true;s.loopStart=.15;s.loopEnd=.15+64*60/84;g.gain.value=0;s.connect(g);if(!SND.mg){SND.mg=C.createGain();SND.mg.connect(SND.g);}g.connect(SND.mg);s.start(t);return g;});}
  const lv=want?(GAME.tension?GAME.tension(G):0):-1;if(lv===MUS.lv)return;MUS.lv=lv;const V=lv<0?[0,0,0]:[[.5,0,0],[.42,.4,0],[.36,.4,.42]][lv];MUS.g.forEach((g,i)=>g.gain.setTargetAtTime(V[i],C.currentTime,lv<0?.4:1.4));}
setInterval(musTick,500);
try{SND.on=localStorage.getItem(SND.key)!=='0';}catch(e){}
/* el navegador no deja sonar nada hasta que alguien toca la página: vale cualquier toque o tecla, y si falta se avisa en pantalla */
['pointerdown','touchend','keydown'].forEach(k=>addEventListener(k,()=>{if(!SND.ctx||SND.ctx.state!=='running')sndUnlock();},true));
function sndAsk(){const w=!PAD.on&&G&&SND.on&&UI.modal!=='menu'&&(!SND.ctx||SND.ctx.state!=='running')&&!window.__fast;let e=document.getElementById('sndask');if(!w){if(e)e.remove();return;}if(!e){e=document.createElement('button');e.id='sndask';e.textContent='🔊 Toca aquí para activar el sonido';document.body.appendChild(e);}}
setInterval(sndAsk,500);
function tone(f,t,d,type,v,slide){const C=SND.ctx;if(!C||!SND.on)return;const o=C.createOscillator(),g=C.createGain(),t0=C.currentTime+(t||0);o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v||.2,t0+.01);g.gain.exponentialRampToValueAtTime(.0008,t0+d);o.connect(g);g.connect(SND.g);o.start(t0);o.stop(t0+d+.05);}
function knock(t,v){const C=SND.ctx;if(!C||!SND.on)return;const n=Math.floor(C.sampleRate*.05),b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(C.sampleRate*.006));
  const s=C.createBufferSource();s.buffer=b;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=1800+Math.random()*900;f.Q.value=1.4;const g=C.createGain();g.gain.value=v||.5;s.connect(f);f.connect(g);g.connect(SND.g);s.start(C.currentTime+(t||0));}
/* aviso corto en el móvil: el iPhone no vibra */
function padBeep(n){try{for(let i=0;i<n;i++){tone(880,i*.16,.12,'triangle',.3);tone(1320,i*.16+.05,.1,'sine',.2);}}catch(e){}}
/* botón «Probar sonido»: cañonazo y explicación de lo que pasa */
function sndTest(){SND.on=MUS.on=true;try{localStorage.setItem(SND.key,'1');localStorage.setItem('juegos-mus','1');}catch(e){}sndUnlock();const t0=Date.now(),go=()=>{const r=SND.ctx&&SND.ctx.state==='running';if((!r||!SMP.boom1||!SMP.boom2)&&Date.now()-t0<4000){setTimeout(go,150);return;}if(!r){toast('⚠️ Este navegador está bloqueando el sonido',6000);return;}sfx('boom');setTimeout(()=>sfx('good'),1300);toast('🔊 Suenan un cañón y una fanfarria. Si no los oyes, sube el volumen o elige la tele como salida de sonido',7000);};go();}
function sfx(k){try{if((PAD.on&&k!=='dice'&&k!=='land')||UI.mute)return;if(k==='fw'){smp('boom',.28);return;}if(smp(k,{land:.7,turn:.6,clash:.7,roll:.6,boom:1.1}[k]))return;if(k==='ko')k='bad';
  if(k==='dice'){for(let i=0;i<7;i++)knock(i*.06+Math.random()*.03,.35+Math.random()*.3);}
  else if(k==='boom'){tone(150,0,.5,'sine',.5,38);knock(0,.9);knock(.05,.6);knock(.12,.35);}
  else if(k==='land')knock(0,.5);
  else if(k==='click')tone(880,0,.06,'triangle',.08);
  else if(k==='turn'){tone(660,0,.12,'sine',.12);tone(990,.1,.18,'sine',.1);}
  else if(k==='bad')tone(220,0,.25,'sawtooth',.08,140);
  else if(k==='good'){tone(523,0,.12,'triangle',.12);tone(784,.08,.16,'triangle',.11);}
  else if(k==='win'){[523,659,784,1047].forEach((f,i)=>tone(f,i*.13,.35,'triangle',.14));tone(1047,.55,.7,'sine',.1);}
}catch(e){}}

/* dados: cubos en CSS 3D que caen, ruedan y rebotan en el centro del tablero.
   Funcionan siempre (no necesitan WebGL) y se ven igual en cualquier portátil. */
function pips(v){const P={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[v]||[];let h='';for(let k=0;k<9;k++)h+=`<i${P.includes(k)?' class="on"':''}></i>`;return h;}
function dieHTML(v,cls){return `<span class="die ${cls||''}">${pips(v)}</span>`;}
const CDF={1:[0,0],6:[0,180],3:[0,-90],4:[0,90],2:[-90,0],5:[90,0]};
function rollDice(vals,done){
  if(window.__fast){done&&done();return;}
  const host=document.getElementById('board')||document.body;let ov=document.getElementById('cdice');if(ov)ov.remove();
  ov=document.createElement('div');ov.id='cdice';
  const faces=()=>[[1,'translateZ(var(--h))'],[6,'rotateY(180deg) translateZ(var(--h))'],[3,'rotateY(90deg) translateZ(var(--h))'],[4,'rotateY(-90deg) translateZ(var(--h))'],[2,'rotateX(90deg) translateZ(var(--h))'],[5,'rotateX(-90deg) translateZ(var(--h))']].map(([n,t])=>`<div class="cf" style="transform:${t}">${pips(n)}</div>`).join('');
  ov.innerHTML=vals.map(()=>`<div class="cdw"><div class="cdsh"></div><div class="cdc">${faces()}</div></div>`).join('');host.appendChild(ov);
  const W=[...ov.querySelectorAll('.cdw')],t0=performance.now(),T=1350,n=vals.length,R=vals.map(()=>({sx:(Math.random()<.5?-1:1)*(300+Math.random()*160),sy:-360-Math.random()*80,rx:720+rnd(3)*360,ry:540+rnd(3)*360,rz:(Math.random()-.5)*40,land:0}));
  sfx('dice');let fired=false;
  const step=now=>{if(!ov.isConnected)return;const u=Math.min(1,(now-t0)/T);
    W.forEach((w,i)=>{const r=R[i],e=1-Math.pow(1-u,2.4),ox=(i-(n-1)/2)*130,x=ox+r.sx*(1-e);let y;
      if(u<.18)y=r.sy*(1-u/.18)-60*(u/.18);else{const v=(u-.18)/.82;y=-Math.abs(Math.cos(v*Math.PI*2.5))*Math.pow(1-v,1.7)*100;const bb=Math.floor(v*2.5+.5);if(bb>r.land){r.land=bb;if(bb>1)sfx('land');}}
      const f=CDF[vals[i]],k=Math.pow(1-u,2.2);
      w.style.transform=`translate(${x}px,${y}px)`;w.querySelector('.cdc').style.transform=`rotateX(${f[0]-18+r.rx*k}deg) rotateY(${f[1]+20+r.ry*k}deg) rotateZ(${r.rz*k}deg)`;
      const sh=w.querySelector('.cdsh'),hk=Math.max(.3,1+y/240);sh.style.transform=`translate(-50%,${-y}px) scale(${hk})`;sh.style.opacity=hk;});
    if(u<1){requestAnimationFrame(step);return;}
    if(!fired){fired=true;try{done&&done();}catch(x){console.error(x);}}
    setTimeout(()=>{ov.classList.add('out');setTimeout(()=>ov.remove(),450);},1400);};
  requestAnimationFrame(step);
}
