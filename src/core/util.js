/* ===== utilidades comunes ===== */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* colores de jugador con buen contraste sobre fondo oscuro (aquí lima en vez de gris: el gris parecía territorio sin dueño) */
const COLORS=['#e11d48','#2b7bff','#1fa35b','#f4d02c','#f97b16','#8b1fa8','#ff74bd','#25cfe8'];
const COLNAMES=['Rojo','Azul','Verde','Amarillo','Naranja','Morado','Rosa','Turquesa'],NOCOL='#8592a8';
/* el morado es oscuro para que no se confunda con el azul en la tele: en los textos se aclara para que se lea */
const txc=c=>c==='#8b1fa8'?'#d98cf0':c,OLDC={'#2f6bff':'#2b7bff','#9a4dff':'#8b1fa8'};
const BOTNAMES=['Lobo Gris','Barbanegra','Lady Arquitecta','Mercader Lucio','Granjera Elsa','Viejo Sabio','Capitana Nora','Doctor Bit'];
const AIL=[['0','👤 Humano'],['1','🤖 Bot fácil'],['2','🤖 Bot medio'],['3','🤖 Bot difícil']];
/* el artefacto de Claude no permite conectar móviles (__ART lo pone build.py en dist/) */
const STANDALONE=!window.__ART&&(/^https?:/.test(location.protocol)||!!window.__STANDALONE);
const KEY=()=>GAME.id+'-partida';
function rnd(n){return Math.floor(Math.random()*n);}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function fmtT(sec){sec=Math.max(0,Math.floor(sec));const m=Math.floor(sec/60),r=sec%60;return m>=60?`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}:${String(r).padStart(2,'0')}`:`${m}:${String(r).padStart(2,'0')}`;}
let TOAST_T=null;
function toast(msg,ms){if(typeof UI!=='undefined'&&UI.mute)return;const t=document.getElementById('toast');if(!t)return;t.innerHTML=msg;t.classList.add('on');clearTimeout(TOAST_T);TOAST_T=setTimeout(()=>t.classList.remove('on'),ms||2600);}
