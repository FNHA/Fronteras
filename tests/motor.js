// Motor de partidas sin pantalla: motor() devuelve una ventana con jugar(n, opciones, nivel o niveles, tope de jugadas) → {w: ganador, r: rondas, l: nivel del ganador}
const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path');
function motor(){const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8'),{runScripts:'dangerously',url:'https://x.local/',beforeParse(w){w.__fast=true;w.__MQTT=[];w.setInterval=()=>0;w.fetch=()=>new Promise(()=>{});w.matchMedia=()=>({matches:true});w.TextEncoder=require('util').TextEncoder;w.TextDecoder=require('util').TextDecoder;w.HTMLCanvasElement.prototype.getContext=()=>null;}}),w=dom.window;
  w.eval(`window.jugar=function(n,opts,ai,max){UI.modal='x';render=()=>{};drawTV=()=>{};save=()=>{};pushState=()=>{};sfx=()=>{};toast=()=>{};banner=()=>{};
 G={id:'t',players:Array.from({length:n},(_,i)=>({name:'B'+i,color:COLORS[i],ai:Array.isArray(ai)?ai[i%ai.length]:ai})),opts:Object.assign({mapa:'mundo',obj:'mision',rondas:0,reparto:'auto',cartas:'crec',eq:0,ritmo:3,exp:[]},opts),phase:'play',current:0,order:shuffle(Array.from({length:n},(_,i)=>i)),turnN:0,log:[],winner:-1};
 GAME.setup(G);G.current=G.order[0];UI.busy=false;startTurn();let k=0;while(G.phase==='play'&&k++<max){const id=GAME.ai(G,G.current,G.players[G.current].ai);if(!id||!GAME.can(G,G.current,id))throw new Error('jugada ilegal '+id);doAct(G.current,id);}
 return {w:G.winner,r:Math.max(...G.s.tc),l:G.winner>=0?G.players[G.winner].ai:0};};`);return w;}
module.exports=motor;
