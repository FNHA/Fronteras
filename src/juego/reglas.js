/* ===== REGLAS Y BOTS =====
   Todo trabaja sobre el estado s (G.s), que en su parte pública es igual en la tele y en los móviles. */
const SYM=['🗡️','🛡️','⛵'],WILD='🌟',NEU='#8a7a5c';
const mapOf=s=>getMap(s.map);
const terrs=(s,p)=>{const o=[];s.own.forEach((x,t)=>{if(x===p)o.push(t);});return o;};
const troops=(s,p)=>s.own.reduce((a,x,t)=>a+(x===p?s.n[t]:0),0);
const regOwner=(s,r)=>{const T=mapOf(s).regs[r].t,o=s.own[T[0]];return T.every(t=>s.own[t]===o)?o:-2;};
const regsOf=(s,p)=>mapOf(s).regs.map((_,r)=>r).filter(r=>regOwner(s,r)===p);
const income=(s,p)=>Math.max(3,Math.floor(terrs(s,p).length/3))+regsOf(s,p).reduce((a,r)=>a+mapOf(s).regs[r].bonus,0);
const enemyNb=(s,t)=>mapOf(s).nb[t].filter(u=>s.own[u]!==s.own[t]);
function linked(s,f){const M=mapOf(s),o=s.own[f],v=new Set([f]),q=[f];while(q.length){const t=q.pop();M.nb[t].forEach(u=>{if(s.own[u]===o&&!v.has(u)){v.add(u);q.push(u);}});}v.delete(f);return v;}
/* cartas: 0..N-1 son territorios (símbolo t%3); N y N+1 son comodines */
const cSym=(c,N)=>c>=N?3:c%3;
const FIX=[4,6,8,10];
function setKind(cs,N){const k=cs.map(c=>cSym(c,N)),w=k.filter(x=>x===3).length,r=[...new Set(k.filter(x=>x<3))];if(r.length<=1)return r.length?r[0]:3;if(r.length+w===3)return 3;return -1;}
function tradeVal(s,kind){if(s.fix)return FIX[kind];const e=[4,6,8,10,12,15];return s.tradeN<6?e[s.tradeN]:15+(s.tradeN-5)*5;}
/* mejor trío: el que más tropas da y menos comodines gasta */
function bestSet(s,cards,pi){const N=mapOf(s).N;let b=null,bv=-1;for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++)for(let k=j+1;k<cards.length;k++){const cs=[cards[i],cards[j],cards[k]],kd=setKind(cs,N);if(kd<0)continue;
    const mine=cs.find(c=>c<N&&s.own[c]===pi),v=tradeVal(s,kd)*10+(mine!=null?20:0)-cs.filter(c=>c>=N).length*3;if(v>bv){bv=v;b={cs,kind:kd,val:tradeVal(s,kd),plus:mine!=null?mine:-1};}}return b;}
/* ---------- probabilidades exactas ---------- */
const RP=(()=>{const o={};for(let a=1;a<=3;a++)for(let d=1;d<=2;d++){const c={},n=a+d,T=6**n;for(let k=0;k<T;k++){let q=k;const v=[];for(let i=0;i<n;i++){v.push(q%6);q=Math.floor(q/6);}const A=v.slice(0,a).sort((x,y)=>y-x),D=v.slice(a).sort((x,y)=>y-x);let la=0;const m=Math.min(a,d);for(let i=0;i<m;i++)if(A[i]<=D[i])la++;c[la]=(c[la]||0)+1/T;}o[a+'-'+d]=c;}return o;})();
const OD=[];
/* probabilidad de conquistar atacando hasta el final con a tropas en origen y d en destino */
function odds(a,d){if(d<=0)return 1;if(a<=1)return 0;if(a>90||d>90){const k=90/Math.max(a,d);a=Math.max(2,Math.round(a*k));d=Math.max(1,Math.round(d*k));}
  for(let i=OD.length;i<=90;i++)OD.push(new Float64Array(91).fill(-1));if(OD[a][d]>=0)return OD[a][d];
  for(let x=2;x<=a;x++)for(let y=1;y<=d;y++){if(OD[x][y]>=0)continue;const na=Math.min(3,x-1),nd=Math.min(2,y),m=Math.min(na,nd),c=RP[na+'-'+nd];let p=0;for(let l=0;l<=m;l++){const X=x-l,Y=y-(m-l);p+=(c[l]||0)*(Y<=0?1:X<=1?0:OD[X][Y]);}OD[x][y]=p;}
  return OD[a][d];}
/* ---------- misiones ---------- */
function cntGoal(N,P){const sh=1/(P===2?3:P);return Math.min(Math.ceil(N*.62),Math.ceil(N*Math.max(.42,sh+.19)));}
function dealMissions(s,P){const M=mapOf(s),N=M.N,pool=[];const R=M.regs,[lo,hi]=P===2?[.28,.42]:P===3?[.21,.32]:[.17,.27];
  for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const z=(R[i].t.length+R[j].t.length)/N;if(z>=lo&&z<=hi)pool.push({k:'reg',r:[i,j]});}
  shuffle(pool);pool.length=Math.min(pool.length,P+2);pool.push({k:'cnt',n:cntGoal(N,P)},{k:'two',n:Math.ceil(cntGoal(N,P)*.82)});
  if(P>2)for(let i=0;i<P;i++)pool.push({k:'kill',p:i});shuffle(pool);
  return Array.from({length:P},(_,i)=>{const j=pool.findIndex(m=>m.k!=='kill'||m.p!==i);return pool.splice(j,1)[0];});}
function misNow(s,pi){const m=s.mis&&s.mis[pi];if(!m)return null;if(m.k==='kill'&&s.killer[m.p]!=null&&s.killer[m.p]!==pi)return {k:'cnt',n:cntGoal(mapOf(s).N,s.P),alt:m.p};return m;}
function misProg(s,pi,m){const T=terrs(s,pi);if(m.k==='reg'){const M=mapOf(s),al=m.r.flatMap(r=>M.regs[r].t);return [al.filter(t=>s.own[t]===pi).length,al.length];}
  if(m.k==='cnt')return [T.length,m.n];if(m.k==='two')return [T.filter(t=>s.n[t]>=2).length,m.n];return [s.killer[m.p]===pi?1:0,1];}
function misText(s,m,names){const M=mapOf(s);if(!m)return '';if(m.k==='reg')return `Conquista por completo ${M.regs[m.r[0]].name} y ${M.regs[m.r[1]].name}`;if(m.k==='cnt')return `Controla ${m.n} territorios${m.alt!=null?` (${names[m.alt]} ya cayó a manos de otro)`:''}`;if(m.k==='two')return `Controla ${m.n} territorios con 2 tropas o más en cada uno`;return `Elimina a ${names[m.p]} (tú le quitas su último territorio)`;}
/* ---------- preparación ---------- */
function newState(P,o){const nT=Math.max(26,Math.min(46,20+P*4));let id='mundo';
  if(o.mapa!=='mundo'){const m=randomMap(1+rnd(2000000000),nT);id=m.seed?m.seed+'-'+nT:'mundo';if(m.seed)MAPS[id]=m;}
  const M=getMap(id),N=M.N,s={map:id,P,own:new Array(N).fill(-1),n:new Array(N).fill(1),sub:'ref',res:0,occ:null,cards:Array.from({length:P},()=>[]),deck:shuffle(Array.from({length:N+2},(_,i)=>i)),disc:[],tradeN:0,
    fix:o.cartas==='fijas',goal:o.obj,lim:+o.rondas||0,won:false,ended:false,killer:{},out:[],tc:new Array(P).fill(0),undo:[],st:Array.from({length:P},()=>({con:0,ba:0,ko:0})),ini:new Array(P).fill(0)};
  const sh=shuffle(Array.from({length:N},(_,i)=>i)),K=P===2?3:P;sh.forEach((t,i)=>{const p=i%K;s.own[t]=p<P?p:-1;});
  const each=Math.round(N/K*1.45)+(P<=3?3:2);
  for(let p=0;p<P;p++){if(o.reparto==='manual'){s.ini[p]=each+Math.floor(N/K)-terrs(s,p).length;continue;}
    // quien recibe un territorio menos lleva una tropa más
    const T=terrs(s,p);let k=each+Math.floor(N/K)-T.length;const B=T.filter(t=>enemyNb(s,t).length);while(k-->0)s.n[(Math.random()<.85&&B.length?B:T)[rnd(Math.random()<.85&&B.length?B.length:T.length)]]++;}
  if(K>P)terrs(s,-1).forEach(t=>s.n[t]=2);
  s.mis=o.obj==='mision'?dealMissions(s,P):null;return s;}
const alive=(s,p)=>s.killer[p]==null;
function misDone(s,p){const m=misNow(s,p);if(!m)return false;const [a,b]=misProg(s,p,m);return a>=b;}
const domGoal=s=>Math.ceil(mapOf(s).N*(s.P===2?.7:.6));
function whoWins(G){const s=G.s,p=G.current,A=G.players.map((_,i)=>i).filter(i=>alive(s,i));if(A.length===1)return A[0];if(s.sub==='ini'||s.ini.some(x=>x>0))return -1;
  const my=terrs(s,p).length;if(my===mapOf(s).N)return p;if(s.goal==='mision'&&misDone(s,p))return p;if(s.goal==='dom'&&my>=domGoal(s))return p;
  if(s.lim&&s.ended&&A.every(i=>s.tc[i]>=s.lim))return A.slice().sort((a,b)=>rankOf(s,b)-rankOf(s,a))[0];return -1;}
const rankOf=(s,i)=>alive(s,i)?1e6+terrs(s,i).length*1000+troops(s,i):s.out.indexOf(i);
/* despliegue inicial: como mucho 6 tropas por territorio, para que nadie arrase en el primer turno */
const INIMAX=6,room=(s,t)=>s.sub==='ini'?Math.max(0,INIMAX-s.n[t]):1e9;
/* ---------- validación: ¿se puede hacer esta acción? ---------- */
function canDo(s,pi,id){const a=String(id).split(':'),n=a.slice(1).map(Number),mine=t=>s.own[t]===pi;if(n.some(x=>!Number.isInteger(x)||x<0))return false;const H=s.cards?s.cards[pi]:[];
  switch(a[0]){
    case 'put':return (s.sub==='ref'||s.sub==='ini')&&mine(n[0])&&n[1]>=1&&n[1]<=Math.min(s.res,room(s,n[0]));
    case 'undo':return (s.sub==='ref'||s.sub==='ini')&&s.undo.length>0;
    case 'cards':return s.sub==='ref'&&!!bestSet(s,H,pi);
    case 'go':return s.sub==='ref'&&s.res===0&&H.length<5;
    case 'atk':return s.sub==='atk'&&mine(n[0])&&s.own[n[1]]!=null&&!mine(n[1])&&s.n[n[0]]>1&&mapOf(s).nb[n[0]].includes(n[1])&&n[2]<=2;
    case 'occ':return s.sub==='occ'&&n[0]>=s.occ.min&&n[0]<=s.occ.max;
    case 'mov':return s.sub==='atk';
    case 'back':return s.sub==='fort';
    case 'fort':return s.sub==='fort'&&mine(n[0])&&mine(n[1])&&n[0]!==n[1]&&n[2]>=1&&n[2]<s.n[n[0]]&&linked(s,n[0]).has(n[1]);
    case 'fin':return s.sub==='atk'||s.sub==='fort'||(s.sub==='ini'&&s.res===0);
  }return false;}
/* ---------- bots ---------- */
function tScore(s,pi,u,lvl){const M=mapOf(s),r=M.reg[u],R=M.regs[r],own=R.t.filter(t=>s.own[t]===pi).length,o=s.own[u];let v=Math.pow(own/R.t.length,2)*R.bonus*1.6;if(own===R.t.length-1)v+=R.bonus*2.5;
  if(o>=0){if(regOwner(s,r)===o)v+=R.bonus*(lvl>2?2.4:1.2);const k=terrs(s,o).length;if(lvl>1&&k<=3)v+=(4-k)*1.4+(s.cards[o].length)*.9;}
  if(lvl>1&&s.goal==='mision'){const m=misNow(s,pi);if(m.k==='reg'&&m.r.includes(r))v+=lvl>2?5:3;if(m.k==='kill'&&m.p===o)v+=lvl>2?4:2.5;}
  v-=enemyNb({...s,own:s.own.map((x,i)=>i===u?pi:x)},u).length*.25;return v;}
function botPlay(G,pi,lvl){const s=G.s,M=mapOf(s),T=terrs(s,pi),thr=t=>enemyNb(s,t).reduce((a,u)=>a+(s.own[u]>=0?Math.max(0,s.n[u]-1):0),0);
  if(s.sub==='ref'||s.sub==='ini'){
    if(s.sub==='ref'&&canDo(s,pi,'cards')&&(lvl>1||s.cards[pi].length>=5))return 'cards';
    if(s.res>0){let B=T.filter(t=>enemyNb(s,t).length&&room(s,t)>0);if(!B.length)B=T.filter(t=>room(s,t)>0);const rm=t=>Math.min(s.res,room(s,t));
      if(lvl===1){const t=B[rnd(B.length)];return `put:${t}:${Math.min(rm(t),1+rnd(3))}`;}
      let b=B[0],bv=-1e9;B.forEach(t=>{enemyNb(s,t).forEach(u=>{const v=tScore(s,pi,u,lvl)+odds(s.n[t]+s.res,s.n[u])*5+Math.min(6,s.n[t]*.25)-s.n[u]*.12;if(v>bv){bv=v;b=t;}});});
      // el difícil guarda parte para tapar la frontera de una región completa
      if(lvl>2&&s.res>=5&&!s.undo.length){let d=-1,dv=2;B.forEach(t=>{if(regOwner(s,M.reg[t])===pi){const k=thr(t)-s.n[t];if(k>dv){dv=k;d=t;}}});if(d>=0&&d!==b)return `put:${d}:${Math.min(Math.ceil(s.res*.4),dv)}`;}
      return `put:${b}:${rm(b)}`;}
    return s.sub==='ini'?'fin':'go';}
  if(s.sub==='occ'){const {from,to,min,max}=s.occ,ef=enemyNb(s,from).length,et=enemyNb(s,to).length;if(!ef)return 'occ:'+max;if(!et)return 'occ:'+min;
    if(lvl===1)return 'occ:'+(min+rnd(max-min+1));const need=regOwner(s,M.reg[from])===pi?Math.min(max-min,Math.ceil(thr(from)*.6)):0;return 'occ:'+Math.max(min,max-need);}
  if(s.sub==='atk'){let b=null,bv=-1e9;const lim=lvl===1?.6:lvl===2?.64:.6;
    if(!(lvl===1&&UI.acts>3+rnd(4)))T.forEach(f=>{if(s.n[f]<2)return;enemyNb(s,f).forEach(u=>{const p=odds(s.n[f],s.n[u]);let v=tScore(s,pi,u,lvl),L=lim-(s.won?0:.08)-(lvl>1?Math.min(.12,Math.max(0,v)*.015):0);if(s.n[f]>25)L-=.1;if(p<L)return;
        if(lvl>1&&s.won&&v<.6&&s.n[f]<9&&p<.85)return;v+=p*5+(lvl===1?Math.random()*6:Math.random()*.4)+(s.own[u]<0?-.4:0);if(v>bv){bv=v;b=[f,u];}});});
    if(b)return `atk:${b[0]}:${b[1]}:2`;return 'mov';}
  if(s.sub==='fort'){let b=null,bv=0;T.forEach(f=>{if(s.n[f]<2)return;const inner=!enemyNb(s,f).length;if(!inner&&lvl<3)return;const k=inner?s.n[f]-1:Math.max(0,s.n[f]-1-thr(f));if(k<1)return;
      linked(s,f).forEach(t=>{if(!enemyNb(s,t).length)return;const g=Math.min(k,30)*(inner?1:.4)+Math.min(8,Math.max(0,thr(t)-s.n[t]))*.6+(regOwner(s,M.reg[t])===pi?2:0);if(g>bv+(inner?0:3)){bv=g;b=[f,t,k];}});});
    return b?`fort:${b[0]}:${b[1]}:${b[2]}`:'fin';}
  return 'fin';}
