/* ===== BOT DIFÍCIL =====
   Planea campañas: desde cada frontera prueba cadenas de conquistas con las probabilidades exactas y se queda con la que
   deja la mejor posición esperada. No mira nada que una persona no pudiera ver (ni misiones ni cartas ajenas, solo cuántas tienen). */
const FGC={};
/* pesos ajustados con miles de partidas simuladas (herramientas/entrenar.js) */
const HW={terr:0.8,mt:0.8,hold:0.8,inc:1.05,reg:0.25,brk:1.15,brt:0.6,par:0.85,parm:1.7,mis:20,kt:0.75,ktr:0.03,elim:5,ecd:2.3,ftop:0.3,foe:0.13,card:5,eps:0.325,pmin:0.369,risk:0.217,rinc:0.45,ftr:0.054,split:1,occ:1,fort:1,fmin:0.15};
/* conquistar con a tropas contra d: [probabilidad, tropas que quedan de media si sale bien] */
function fight(a,d,c){if(d<=0)return [1,a];if(a<=1)return [0,1];let k=1;if(a>60||d>60){k=Math.max(a,d)/60;a=Math.max(2,Math.round(a/k));d=Math.max(1,Math.round(d/k));}
  const key=[c.am,c.dm,c.dd,c.rr,c.tw].join(),F=FGC[key]=FGC[key]||new Map(),rec=(x,y)=>{if(y<=0)return [1,x];if(x<=1)return [0,0];const q=x*100+y;let r=F.get(q);if(r)return r;const na=Math.min(3,x-1),nd=Math.min(c.dd,y),m=Math.min(na,nd),w=rpOf(na,nd,c);let p=0,e=0;for(let l=0;l<=m;l++){const z=rec(x-l,y-(m-l));p+=w[l]*z[0];e+=w[l]*z[0]*z[1];}r=[p,p>0?e/p:0];F.set(q,r);return r;};
  const r=rec(a,d);return [r[0],r[1]*k];}
/* valor de una posición para pi */
function posVal(q,pi,cx){const M=mapOf(q),N=q.own.length,W=cx.W,own=q.own;let v=0,my=0,mt=0;const cnt=new Array(q.P).fill(0),ft=new Array(q.P).fill(0);
  for(let t=0;t<N;t++){const o=own[t];if(o>=0){cnt[o]++;ft[o]+=q.n[t];if(o===pi){my++;mt+=q.n[t];}}}
  if(!my)return -200;
  // riesgo de cada frontera: la mayor pila enemiga que la toca contra lo que hay
  const risk=t=>{let e=0,s2=0;const L=nbs(q,t);for(const u of L){const o=own[u];if(o===pi||o===-2||o===-1||mates(q,o,pi)||truce(q,pi,o))continue;const n=q.n[u]<0?4:q.n[u];if(n>e)e=n;s2+=n;}if(!e)return 0;const f=e+Math.min(s2-e,e)*HW.risk+cx.inc*HW.rinc,d=q.n[t]*(q.fo&&q.fo[t]>0?1.35:1);return 1/(1+Math.pow(d*1.05/Math.max(1,f-1),3));};
  let inc=Math.max(3,my/3);const rk=new Float32Array(N);for(let t=0;t<N;t++)if(own[t]===pi){rk[t]=risk(t);v+=HW.terr*(1-rk[t]*HW.hold);}
  M.regs.forEach((R,r)=>{let a=0,k=0,f=-2,same=true;for(const t of R.t){const o=own[t];if(o===-2)continue;k++;if(o===pi)a+=1-rk[t]*HW.hold;if(f===-2)f=o;else if(f!==o)same=false;}
    if(same&&f===pi){let ok=1;for(const t of R.t)if(own[t]===pi)ok*=1-rk[t]*.85;inc+=R.bonus*(.32+.68*ok);v+=R.bonus*HW.reg;}
    else if(same&&f>=0&&!mates(q,f,pi))v-=R.bonus*(HW.brk+(cx.top===f?HW.brt:0));
    else if(a)v+=Math.pow(a/k,2)*R.bonus*(cx.mr&&cx.mr.includes(r)?HW.parm:HW.par);});
  if(q.cit)for(let t=0;t<N;t++)if(own[t]===pi&&q.cit[t])inc+=.8;
  if(q.cap)q.cap.forEach((t,p)=>{if(p===pi){if(own[t]===pi)v+=(q.x.cast?14:3)*(1-rk[t]);}else if(own[t]===pi)v+=q.goal==='cap'?9:3.2;});
  if(q.goal==='cap'&&q.crown>=0&&q.crown!==pi&&!mates(q,q.crown,pi)&&capsOf(q,q.crown)>=capGoal(q))v-=30;
  v+=inc*W.inc+mt/cx.a0*20*HW.mt;
  // objetivo
  const g=(a,b,k)=>{const z=Math.min(1,a/b);v+=z>=1?500:k*z*z*z;};
  if(cx.mis){const m=cx.mis;if(m.k==='kill'){const o=m.p;v+=cnt[o]?-cnt[o]*HW.kt-ft[o]*HW.ktr:500;}else if(m.k==='two'){let k=0;for(let t=0;t<N;t++)if(own[t]===pi&&q.n[t]>=2)k++;g(k,m.n,HW.mis*.8);}else if(m.k==='cnt')g(my,m.n,HW.mis*.8);else{let a=0,b=0;m.r.forEach(r=>M.regs[r].t.forEach(t=>{if(own[t]===-2)return;b++;if(own[t]===pi)a++;}));g(a,b,HW.mis);}}
  if(q.goal==='dom')g(my,cx.dom,20);else if(q.goal==='cap'&&q.cap)g(capsOf(q,pi),capGoal(q),24);else if(q.goal==='total')g(my,cx.pn,14);
  // los rivales: hacer caer a uno da sus cartas; frenar al que va en cabeza
  for(let o=0;o<q.P;o++){if(o===pi||mates(q,o,pi)||!cx.c0[o])continue;if(!cnt[o])v+=HW.elim+HW.ecd*cx.cd[o];else v-=cnt[o]*(o===cx.top?HW.ftop:HW.foe)+ft[o]*HW.ftr+(q.goal==='dom'&&cnt[o]>cx.dom*.72?(cnt[o]-cx.dom*.72)*2:0);}
  // pila de ataque pegada al enemigo: vale más que la que se queda detrás
  return v;}
function planCx(s,pi){const c0=new Array(s.P).fill(0),tr=new Array(s.P).fill(0);s.own.forEach((o,t)=>{if(o>=0){c0[o]++;tr[o]+=Math.max(1,s.n[t]);}});let top=-1,tv=0;for(let o=0;o<s.P;o++){if(o===pi||!c0[o]||mates(s,o,pi))continue;const k=c0[o]*2+tr[o]+regsOf(s,o).reduce((a,r)=>a+mapOf(s).regs[r].bonus*4,0);if(k>tv){tv=k;top=o;}}
  const mis=(s.goal==='mision'||s.goal==='ases')&&s.mis?misNow(s,pi):null,live=c0.filter(x=>x).length;return {a0:Math.max(6,tr.reduce((a,b)=>a+b,0)/Math.max(1,live)),c0,tr,top,cd:s.cards.map((c,i)=>typeof c==='number'?c:c.length),mis,mr:mis&&mis.k==='reg'?mis.r:null,dom:domGoal(s),pn:playN(s),inc:live>1?tr.reduce((a,x,i)=>i===pi||!x?a:a+Math.max(3,c0[i]/3),0)/(live-1):3,W:{inc:s.lim&&s.lim-Math.max(...s.tc)<=1?.35:HW.inc}};}
/* mejor cadena de conquistas desde f con a tropas. Devuelve [valor esperado, primer destino, probabilidad] */
function chain(q,pi,f,a,depth,cx,wide,won){let best=posVal(q,pi,cx)+(won?HW.card:0),to=-1,pr=1;if(a<2||depth<=0||cx.left--<0)return [best,to,pr];const stop=best,L=atkNb(q,f);if(!L.length)return [best,to,pr];const M=mapOf(q);
  const C=L.map(u=>{const c=ctx(q,f,u),n=q.n[u]<0?4:q.n[u],[p,r]=fight(a,n,c);const R=M.regs[M.reg[u]],mine=R.t.reduce((k,t)=>k+(q.own[t]===pi),0);return {u,p,r,n,k:p*(1+(q.own[u]>=0?(cx.c0[q.own[u]]<=4?2:.4):0)+R.bonus*mine/R.t.length+(cx.mr&&cx.mr.includes(M.reg[u])?2.5:0)+(cx.mis&&cx.mis.k==='kill'&&cx.mis.p===q.own[u]?2.5:0)+(q.cap&&q.cap.includes(u)&&q.own[u]>=0?3:0)+enemyNb(q,u).length*.08)-(n*.06)};}).filter(z=>z.p>.3).sort((x,y)=>y.k-x.k).slice(0,wide);
  for(const z of C){const {u,p,r,n}=z,ou=q.own[u],nu=q.n[u],nf=q.n[f];
    // si falla: se pierde la pila y el defensor queda tocado
    q.n[f]=1;q.n[u]=Math.max(1,Math.round(n*.5));const bad=cx.lite?stop-a*.2:posVal(q,pi,cx)+(won?HW.card:0);
    const lose=ou>=0&&q.x&&q.x.cast&&q.cap&&q.cap[ou]===u?q.own.map((o,t)=>o===ou&&t!==u?t:-1).filter(t=>t>=0):null;
    q.own[u]=pi;const mv=Math.max(1,Math.round(r)-1);q.n[u]=mv;if(lose)lose.forEach(t=>q.own[t]=-1);
    const good=chain(q,pi,u,mv,depth-1,cx,Math.max(2,wide-1),true)[0];
    if(lose)lose.forEach(t=>q.own[t]=ou);q.own[u]=ou;q.n[u]=nu;q.n[f]=nf;
    const v=p*good+(1-p)*bad;if(v>best){best=v;to=u;pr=p;}}
  return [best,to,pr];}
const copyS=s=>({...s,own:s.own.slice(),n:s.n.map(x=>x<0?4:x)});
function botHard(G,pi){const s0=G.s,s=xon(s0,'nieb')?{...s0,n:maskN(s0,pi)}:s0,T=terrs(s,pi),cx=planCx(s,pi),q=copyS(s),bord=T.filter(t=>enemyNb(s,t).length),base=posVal(q,pi,cx),won=!!s.won;
  if(s.sub==='ref'||s.sub==='ini'){if(s.sub==='ref'&&canDo(s,pi,'cards'))return 'cards';if(s.res<=0)return s.sub==='ini'?'fin':'go';const B=(bord.length?bord:T).filter(t=>room(s,t)>0);const A=B.length?B:T.filter(t=>room(s,t)>0);if(!A.length)return null;
    let b=A[0],bv=-1e9,bk=1;const ini=s.sub==='ini',per=Math.max(40,Math.floor(2600/A.length));
    const tryPut=(t,k)=>{const n0=q.n[t];q.n[t]+=k;cx.left=per;const v=ini?posVal(q,pi,cx)+q.n[t]*.02:chain(q,pi,t,q.n[t],5,cx,4,won)[0];q.n[t]=n0;return v;};
    A.forEach(t=>{const k=Math.min(s.res,room(s,t)),v=tryPut(t,k);if(v>bv){bv=v;b=t;bk=k;}});
    // con muchas tropas se reparte: si con la mitad se logra casi lo mismo, el resto va a otro frente
    if(HW.split&&!ini&&s.res>=6&&s.undo.length<3){for(const fr of [.4,.6,.8]){const k=Math.ceil(s.res*fr),v=tryPut(b,k);const n0=q.n[b];q.n[b]+=k;let o=-1e9;A.forEach(t=>{if(t===b)return;const m0=q.n[t];q.n[t]+=s.res-k;cx.left=60;o=Math.max(o,chain(q,pi,t,q.n[t],3,cx,3,won)[0]-base);q.n[t]=m0;});q.n[b]=n0;if(v-bv>-.6&&o>1.2+(bv-v)){bk=k;break;}}}
    return `put:${b}:${Math.max(1,bk)}`;}
  if(s.sub==='occ'){const {from,to,min,max}=s.occ;if(!enemyNb(s,from).length||!HW.occ)return 'occ:'+max;let b=max,bv=-1e9;const S=q.n[from]+q.n[to];for(const k of [...new Set([max,Math.round((min+max)/2),min,Math.round(min+(max-min)*.75)])]){const mv=k-min;q.n[from]=s.n[from]-mv;q.n[to]=s.n[to]+mv;cx.left=500;const v=Math.max(chain(q,pi,to,q.n[to],4,cx,3,true)[0],chain(q,pi,from,q.n[from],3,cx,3,true)[0]);if(v>bv+1e-6){bv=v;b=k;}}return 'occ:'+b;}
  if(s.sub==='atk'){let b=null,bv=won?HW.eps:.02;const F=T.filter(f=>s.n[f]>1&&atkNb(s,f).length).sort((x,y)=>s.n[y]-s.n[x]).slice(0,14),st=base+(won?HW.card:0);F.forEach(f=>{cx.left=700;const [v,u,p]=chain(q,pi,f,q.n[f],5,cx,4,won);if(u>=0&&v-st>bv&&p>HW.pmin){bv=v-st;b=[f,u];}});
    // pilas enormes frente a frente: con ventaja se ataca, para que la partida avance
    if(!b){let m=0;F.forEach(f=>{if(s.n[f]<18)return;atkNb(s,f).forEach(u=>{const p=oddsAt(s,f,u);if(p>.62&&p+s.n[f]/900>m){m=p+s.n[f]/900;b=[f,u];}});});}
    if(b){if(s.mi&&s.n[b[1]]>3&&canDo(s,pi,'mi')&&Math.random()<.6)return 'mi';return `atk:${b[0]}:${b[1]}:2`;}return 'mov';}
  if(s.sub==='fort'){let b=null,bv=HW.fmin;T.filter(f=>s.n[f]>1).forEach(f=>{const inner=!enemyNb(s,f).length;const k=s.n[f]-1;let L=[...linked(s,f)].filter(t=>enemyNb(s,t).length);if(!L.length)return;for(const t of L)for(const m of inner?[k]:[k,Math.ceil(k/2)]){if(m<1)continue;q.n[f]-=m;q.n[t]+=m;const v=posVal(q,pi,cx)-base+(inner?m*.06+.1:0);q.n[f]+=m;q.n[t]-=m;if(v>bv){bv=v;b=[f,t,m];}}});return b?`fort:${b[0]}:${b[1]}:${b[2]}`:'fin';}
  return null;}

