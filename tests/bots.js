// Bots: que ninguna partida se eternice, que el difícil gane de verdad al medio y el medio al fácil, y la regla de las capitales.
// Uso: node bots.js [partidas por mesa, 40]   (compila antes con: python3 ../build.py)
const N=+process.argv[2]||40;let mal=0;const ck=(t,b,x)=>{console.log(b?'✔':'✘',t,x===undefined?'':x);if(!b)mal++;};
const motor=require('./motor.js');
const w=motor();
for(const [t,ai] of [['solo fáciles',1],['solo medios',2],['solo difíciles',3],['mezclados',[1,2,3]]]){let et=0,mx=0,R=[];for(let i=0;i<N;i++){const r=w.jugar(2+i%7,{mapa:['mundo','esp','azar'][i%3],obj:['mision','total','dom','ases'][i%4]},ai,30000);if(r.w<0)et++;else{R.push(r.r);mx=Math.max(mx,r.r);}}R.sort((a,b)=>a-b);ck(`${t}: todas acaban`,!et,`mediana ${R[R.length>>1]} rondas, máxima ${mx}`);}
const duelo=(a,b,x)=>{let g=0,k=0;for(let i=0;i<N*(x||4);i++){const r=w.jugar([2,4,4,6][i%4],{mapa:i%2?'esp':'mundo',obj:['mision','dom','mision','total'][i%4]},(i>>2)%2?[a,b]:[b,a],30000);k++;if(r.l===a)g++;}return g/k;};
const d=duelo(3,2,10),m=duelo(2,1);ck('el difícil gana al medio',d>.5,Math.round(d*100)+' % (50 sería empate)');ck('el medio gana al fácil',m>.7,Math.round(m*100)+' %');
{let min=99;for(let i=0;i<N;i++){const r=w.jugar(3+i%6,{obj:'cap',mapa:i%2?'esp':'mundo'},[2,3],30000);if(r.w<0){min=-1;break;}min=Math.min(min,r.r);}ck('capitales: nadie gana en la primera ronda y todas acaban',min>=1);
  ck('capitales: se gana al conservarlas hasta el siguiente turno, no al tomarlas',w.eval(`(()=>{jugar(3,{obj:'cap'},2,3);const s=G.s;G.phase='play';G.winner=-1;const p=G.current;s.cap.forEach(t=>{s.own[t]=p;s.n[t]=30;});s.capwin=-1;s.crown=-1;s.occ=null;s.sub='fort';const a=whoWins(G);G.players.forEach(q=>q.ai=2);doAct(p,'fin');const b=s.crown===p&&G.phase==='play';const o=[0,1,2].filter(x=>x!==p);G.current=o[0];startTurn();if(s.crown!==p)return false;G.current=p;startTurn();const c=whoWins(G)===p;s.own[s.cap[o[0]]]=o[0];return a===-1&&b&&c&&whoWins(G)===-1;})()`));}
ck('final rápido: solo cuando no quedan personas en juego',w.eval(`(()=>{jugar(3,{},2,2);G.phase='play';G.winner=-1;G.players[0].ai=0;const a=!humansOut();G.s.killer[0]=1;return a&&humansOut();})()`));
console.log(mal?'❌ '+mal:'✅ bots correctos');process.exit(mal?1:0);
