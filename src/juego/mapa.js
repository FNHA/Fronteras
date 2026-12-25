/* ===== MAPAS =====
   Un mapa es una rejilla de etiquetas (territorio por celda) convertida en arcos compartidos: así dos vecinos usan
   exactamente la misma frontera. El mundo viene ya calculado (mundo.js); los archipiélagos se generan con una semilla,
   de modo que la tele y los móviles dibujan el mismo mapa enviando solo un número. */
const MW=1030,MH=560;
/* solo raíces y sumas (sin hypot, seno…): así todos los navegadores generan exactamente el mismo mapa */
const hy=(a,b)=>Math.sqrt(a*a+b*b);
function mulb(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash2(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;}
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y);let u=x-xi,v=y-yi;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=hash2(xi,yi,s),b=hash2(xi+1,yi,s),c=hash2(xi,yi+1,s),d=hash2(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y,s,o){let f=0,a=.5,t=0;for(let i=0;i<(o||4);i++){f+=a*vnoise(x,y,s+i*17);t+=a;a*=.5;x=x*2.03+11.3;y=y*2.03+7.1;}return f/t;}
/* componentes conexas de las celdas que cumplen f(i) */
function comps(n,gw,f){const c=new Int32Array(n).fill(-1),size=[],q=new Int32Array(n);let k=0;
  for(let i=0;i<n;i++){if(c[i]>=0||!f(i))continue;let h=0,t=0;q[t++]=i;c[i]=k;while(h<t){const p=q[h++],x=p%gw;
      if(x>0&&c[p-1]<0&&f(p-1)){c[p-1]=k;q[t++]=p-1;}if(x<gw-1&&c[p+1]<0&&f(p+1)){c[p+1]=k;q[t++]=p+1;}
      if(p>=gw&&c[p-gw]<0&&f(p-gw)){c[p-gw]=k;q[t++]=p-gw;}if(p+gw<n&&c[p+gw]<0&&f(p+gw)){c[p+gw]=k;q[t++]=p+gw;}}
    size.push(t);k++;}
  return {c,size};}
function dpSimplify(P,eps){const n=P.length;if(n<3)return P;const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];
  while(st.length){const [a,b]=st.pop();let m=0,k=-1;const ax=P[a][0],ay=P[a][1],dx=P[b][0]-ax,dy=P[b][1]-ay,L=dx*dx+dy*dy;
    for(let i=a+1;i<b;i++){let px=P[i][0]-ax,py=P[i][1]-ay,d;if(L===0)d=px*px+py*py;else{const t=Math.max(0,Math.min(1,(px*dx+py*dy)/L));px-=t*dx;py-=t*dy;d=px*px+py*py;}if(d>m){m=d;k=i;}}
    if(m>eps*eps&&k>0){keep[k]=1;st.push([a,k],[k,b]);}}
  return P.filter((_,i)=>keep[i]);}
/* rejilla de etiquetas -> arcos, anillos, centros y vecinos */
function traceGrid(lab,gw,gh,N,eps,minB){
  const VW=gw+1,L=(x,y)=>x<0||y<0||x>=gw||y>=gh?-1:lab[y*gw+x];
  // grado de cada vértice de la rejilla
  const deg=new Uint8Array(VW*(gh+1));
  for(let y=0;y<=gh;y++)for(let x=0;x<=gw;x++){const a=L(x-1,y-1),b=L(x,y-1),c=L(x-1,y),d=L(x,y);let g=0;if(a!==b)g++;if(c!==d)g++;if(a!==c)g++;if(b!==d)g++;deg[y*VW+x]=g;}
  const D=[[1,0],[0,1],[-1,0],[0,-1]];
  // borde dirigido desde (x,y) en dirección d con la etiqueta t a la derecha
  const right=(x,y,d)=>d===0?L(x,y):d===1?L(x-1,y):d===2?L(x-1,y-1):L(x,y-1);
  const left=(x,y,d)=>d===0?L(x,y-1):d===1?L(x,y):d===2?L(x-1,y):L(x-1,y-1);
  const seen=new Uint8Array(VW*(gh+1)*4),arcs=[],akey=new Map(),rings=Array.from({length:N},()=>[]);
  const S=MW/gw,addArc=(pts,t,o)=>{ // pts: vértices enteros; se orienta de forma canónica
    const n=pts.length,A=pts[0],B=pts[n-1],closed=A[0]===B[0]&&A[1]===B[1];let P=pts,rev=false;
    const id=p=>p[1]*VW+p[0];
    if(closed){let m=0;for(let i=1;i<n-1;i++)if(id(pts[i])<id(pts[m]))m=i;if(deg[id(A)]<3){const Q=pts.slice(0,n-1);P=Q.slice(m).concat(Q.slice(0,m));P.push(P[0]);}
      if(id(P[1])>id(P[P.length-2])){P=P.slice().reverse();rev=true;}}
    else if(id(A)>id(B)||(id(A)===id(B)&&id(P[1])>id(P[n-2]))){P=pts.slice().reverse();rev=true;}
    const k=id(P[0])+'_'+id(P[P.length-1])+'_'+id(P[1])+'_'+P.length;let ix=akey.get(k);
    if(ix==null){let q=P.map(p=>[p[0],p[1]]);const M=q.length;
      for(let it=0;it<3;it++){const r=q.map(p=>p.slice());for(let i=1;i<M-1;i++){r[i][0]=(q[i-1][0]+2*q[i][0]+q[i+1][0])/4;r[i][1]=(q[i-1][1]+2*q[i][1]+q[i+1][1])/4;}q=r;}
      if(closed&&q.length>6){const h=q.length>>1;const a=dpSimplify(q.slice(0,h+1),eps/S),b=dpSimplify(q.slice(h),eps/S);q=a.concat(b.slice(1));}else q=dpSimplify(q,eps/S);
      ix=arcs.length;arcs.push({a:Math.min(t,o),b:Math.max(t,o),p:q.map(p=>[Math.round(p[0]*S*10)/10,Math.round(p[1]*S*10)/10])});akey.set(k,ix);}
    return rev?-ix-1:ix;};
  const walk=(sx,sy,sd,t)=>{let x=sx,y=sy,d=sd;const V=[[x,y]],O=[];
    for(;;){seen[(y*VW+x)*4+d]=1;O.push(left(x,y,d));x+=D[d][0];y+=D[d][1];V.push([x,y]);
      let nd=-1;for(const k of [1,0,3]){const e=(d+k)%4;if(right(x,y,e)===t&&left(x,y,e)!==t){nd=e;break;}}
      if(nd<0)break;d=nd;if(x===sx&&y===sy&&d===sd)break;}
    return {V,O};};
  for(let y=0;y<=gh;y++)for(let x=0;x<=gw;x++)for(let d=0;d<4;d++){if(seen[(y*VW+x)*4+d])continue;const t=right(x,y,d);if(t<0||left(x,y,d)===t)continue;
      const {V,O}=walk(x,y,d,t),n=O.length;
      // partir por cruces
      let st=-1;for(let i=0;i<n;i++)if(deg[V[i][1]*VW+V[i][0]]>=3){st=i;break;}
      const ring=[];if(st<0)ring.push(addArc(V,t,O[0]));
      else{let cur=[V[st]],o=O[st];for(let j=0;j<n;j++){const i=(st+j)%n;cur.push(V[(i+1)%n]);const v=V[(i+1)%n];if(deg[v[1]*VW+v[0]]>=3){ring.push(addArc(cur,t,o));cur=[v];o=O[(i+1)%n];}}}
      rings[t].push(ring);}
  // centros: punto más alejado del borde (transformada de distancia)
  const n=gw*gh,dist=new Float32Array(n).fill(1e6);
  for(let i=0;i<n;i++){const x=i%gw,t=lab[i];if(x===0||x===gw-1||i<gw||i>=n-gw||lab[i-1]!==t||lab[i+1]!==t||lab[i-gw]!==t||lab[i+gw]!==t)dist[i]=.5;}
  const R2=1.4142;for(let i=0;i<n;i++){const x=i%gw;let v=dist[i];if(x>0)v=Math.min(v,dist[i-1]+1);if(i>=gw){v=Math.min(v,dist[i-gw]+1);if(x>0)v=Math.min(v,dist[i-gw-1]+R2);if(x<gw-1)v=Math.min(v,dist[i-gw+1]+R2);}dist[i]=v;}
  for(let i=n-1;i>=0;i--){const x=i%gw;let v=dist[i];if(x<gw-1)v=Math.min(v,dist[i+1]+1);if(i+gw<n){v=Math.min(v,dist[i+gw]+1);if(x>0)v=Math.min(v,dist[i+gw-1]+R2);if(x<gw-1)v=Math.min(v,dist[i+gw+1]+R2);}dist[i]=v;}
  const best=new Float32Array(N),bi=new Int32Array(N).fill(-1),area=new Int32Array(N),sx=new Float64Array(N),sy=new Float64Array(N);
  for(let i=0;i<n;i++){const t=lab[i];if(t<0)continue;area[t]++;sx[t]+=i%gw;sy[t]+=Math.floor(i/gw);}
  for(let i=0;i<n;i++){const t=lab[i];if(t<0)continue;const x=i%gw,y=(i-x)/gw,cx=sx[t]/area[t],cy=sy[t]/area[t],v=Math.min(dist[i],15/S)-.02*hy(x-cx,y-cy);if(bi[t]<0||v>best[t]){best[t]=v;bi[t]=i;}}
  const cen=[...bi].map(i=>i<0?[0,0,0]:[Math.round((i%gw+.5)*S),Math.round((Math.floor(i/gw)+.5)*S),Math.round(dist[i]*S*10)/10]);
  const cnt=new Map();for(let i=0;i<n;i++){const a=lab[i];if(a<0)continue;for(const j of [(i%gw<gw-1)?i+1:-1,i+gw<n?i+gw:-1]){if(j<0)continue;const b=lab[j];if(b>=0&&b!==a){const k=Math.min(a,b)*1000+Math.max(a,b);cnt.set(k,(cnt.get(k)||0)+1);}}}
  const adj=[...cnt].filter(([,c])=>c*S>=(minB||5)).map(([k])=>[Math.floor(k/1000),k%1000]);
  return {arcs,rings,cen,adj,area:[...area].map(a=>a*S*S)};}
/* enlace marítimo: puntos de costa más cercanos entre dos territorios */
function coastPts(arcs,t){const o=[];arcs.forEach(a=>{if(a.a<0&&a.b===t)a.p.forEach((p,i)=>{if(i%2===0||a.p.length<12)o.push(p);});});return o;}
function seaLink(M,a,b){const A=coastPts(M.arcs,a),B=coastPts(M.arcs,b);let m=1e9,r=null;for(const p of A)for(const q of B){const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<m){m=d;r=[p[0],p[1],q[0],q[1]];}}return {a,b,p:r,d:Math.sqrt(m)};}
/* acabado común: vecinos, primas de región, trazados SVG */
function finishMap(M){const N=M.names.length;M.N=N;M.nb=Array.from({length:N},()=>[]);
  const add=(a,b)=>{if(!M.nb[a].includes(b))M.nb[a].push(b);if(!M.nb[b].includes(a))M.nb[b].push(a);};M.adj.forEach(([a,b])=>add(a,b));M.sea.forEach(l=>add(l.a,l.b));
  M.regs.forEach((r,ri)=>{r.t=[];M.reg.forEach((x,t)=>{if(x===ri)r.t.push(t);});const bo=r.t.filter(t=>M.nb[t].some(u=>M.reg[u]!==ri)).length;if(r.bonus==null)r.bonus=Math.max(2,Math.round((r.t.length+bo)/2.6));});
  const f=v=>Math.round(v*10)/10;
  /* rótulos: los largos en dos líneas; el mapa puede traer posición y tamaño a mano */
  M.lab=M.names.map((nm,i)=>{const o=M.lb&&M.lb[i],z=o?o[3]:M.tr?8.4:9.5,c=M.cen[i];let L=[nm];if(nm.length>11&&nm.includes(' ')&&!(o&&o[4])){let b=null,bd=99;for(let k=0;k<nm.length;k++)if(nm[k]===' '){const d=Math.abs(k-nm.length/2)-(/^(de|y|del)$/.test(nm.slice(0,k).split(' ').pop())?-3:0);if(d<bd){bd=d;b=k;}}L=[nm.slice(0,b),nm.slice(b+1)];}
    const up=o&&o[1]<-10&&o[2]==='m',mid=o&&o[2]!=='m';return {x:c[0]+(o?o[0]:0),y:c[1]+(o?o[1]:22)-(mid&&L.length>1?z*.35:0)+(up&&L.length<2?z:0),a:o?{m:'middle',e:'end',s:'start'}[o[2]]:'middle',z,L};});
  M.d=M.rings.map(rs=>rs.map(ring=>{let s='',first=true;ring.forEach(k=>{const a=k>=0?M.arcs[k].p:M.arcs[-k-1].p.slice().reverse();a.forEach((p,i)=>{if(i===0&&!first)return;s+=(first?'M':'L')+f(p[0])+' '+f(p[1]);first=false;});});return s+'Z';}).join(''));
  const ad=a=>'M'+a.p.map(p=>f(p[0])+' '+f(p[1])).join('L');M.lines={coast:'',reg:'',in:''};
  M.arcs.forEach(a=>{const k=a.a<0?'coast':M.reg[a.a]!==M.reg[a.b]?'reg':'in';M.lines[k]+=ad(a);});
  // contorno completo de cada región (costa incluida): se dibuja en dorado cuando alguien la controla entera
  M.regs.forEach((r,ri)=>{r.out=M.arcs.filter(a=>(a.a>=0&&M.reg[a.a]===ri)!==(a.b>=0&&M.reg[a.b]===ri)).map(ad).join('');});
  /* cartel de cada región: el hueco libre de fichas y rótulos más cercano a su centro */
  const bx=[];M.cen.forEach((c,i)=>{const l=M.lab[i],w=Math.max(...l.L.map(t=>t.length))*l.z*.56,x0=l.a==='middle'?l.x-w/2:l.a==='end'?l.x-w:l.x;bx.push([c[0]-13,c[1]-13,c[0]+13,c[1]+13],[x0,l.y-l.z,x0+w,l.y+(l.L.length-1)*l.z+2]);});
  M.regs.forEach((r,ri)=>{const T=r.name.toUpperCase()+' +'+r.bonus,w=T.length*5.9+10,h=15,mx=r.t.reduce((a,t)=>a+M.cen[t][0],0)/r.t.length,my=r.t.reduce((a,t)=>a+M.cen[t][1],0)/r.t.length;let b=null,bv=1e9;
    for(let y=10;y<MH-8;y+=4)for(let x=w/2+3;x<MW-w/2-3;x+=6){if(bx.some(k=>x+w/2>k[0]&&x-w/2<k[2]&&y+h/2>k[1]&&y-h/2<k[3]))continue;let m=1e9,mt=0;M.cen.forEach((c,t)=>{const d=hy(c[0]-x,c[1]-y);if(d<m){m=d;mt=t;}});const v=m+hy(x-mx,y-my)*.35+(M.reg[mt]===ri?0:60);if(v<bv){bv=v;b=[x,y];}}
    if(r.tag)b=r.tag;b=b||[mx,my];r.tg={x:b[0],y:b[1],w,h,T};bx.push([b[0]-w/2,b[1]-h/2,b[0]+w/2,b[1]+h/2]);});
  M.seaD=M.sea.map(l=>{const [x1,y1,x2,y2]=l.p;if(l.wrap)return `M${x1} ${y1}L0 ${l.wy}M${x2} ${y2}L${MW} ${l.wy}`;const mx=(x1+x2)/2,my=(y1+y2)/2,dx=x2-x1,dy=y2-y1;return `M${x1} ${y1}Q${f(mx-dy*.14)} ${f(my+dx*.14)} ${x2} ${y2}`;}).join('');
  return M;}
/* ---------- archipiélago aleatorio ---------- */
const RCOL=['#e8b04a','#59b36b','#d9694f','#5a9bd8','#a77bd1','#4fb8ae','#d88ab0','#a8a24a','#8c93a8'];
function randomMap(seed,nT){for(let k=0;k<60;k++){const m=tryMap((seed+k*7919)|0,nT);if(m)return m;}return worldMap();}
function tryMap(seed,nT){const R=mulb(seed),gw=344,gh=187,n=gw*gh,nR=Math.max(4,Math.min(9,Math.round(nT/5))),asp=.92;
  const rc=[];for(let i=0;i<nR;i++){let b=null,bd=-1;for(let k=0;k<30;k++){const p=[(.11+.78*R())*gw,(.16+.68*R())*gh];let d=1e9;rc.forEach(q=>d=Math.min(d,hy((p[0]-q[0])*asp*.8,p[1]-q[1])));if(d>bd){bd=d;b=p;}}rc.push(b);}
  const s=Math.floor(R()*1e6),rl=new Int8Array(n).fill(-1),rad=Math.sqrt(gw*gh/nR/3.14)*1.12;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const wx=x+(fbm(x/26,y/26,s,3)-.5)*34,wy=y+(fbm(x/26+50,y/26,s+5,3)-.5)*34;let a=1e9,b=1e9,ai=0;for(let i=0;i<nR;i++){const d=hy(wx-rc[i][0],wy-rc[i][1]);if(d<a){b=a;a=d;ai=i;}else if(d<b)b=d;}
      const edge=(Math.min(x,gw-1-x,y*1.1,(gh-1-y)*1.1)-22*fbm(x/17+9,y/17,s+13,2)+4)/11,gap=(b-a)/rad,h=1.02-a/rad*.78+(fbm(x/20,y/20,s+9,4)-.5)*1.05-(gap<.13?(vnoise(x/38,y/38,s+3)>.42?.75:0):0)-Math.max(0,1-edge)*1.2;
      if(h>.33)rl[y*gw+x]=ai;}
  let C=comps(n,gw,i=>rl[i]>=0);for(let i=0;i<n;i++)if(rl[i]>=0&&C.size[C.c[i]]<150)rl[i]=-1;
  // lagos pequeños fuera
  C=comps(n,gw,i=>rl[i]<0);for(let i=0;i<n;i++)if(rl[i]<0&&C.size[C.c[i]]<40)rl[i]=rl[i-1]>=0?rl[i-1]:rl[i-gw];
  // trozos de cada región: sueltos pequeños pasan al vecino o al mar
  const lab=new Int16Array(n).fill(-1),reg=[];const cells=Array.from({length:nR},()=>[]);for(let i=0;i<n;i++)if(rl[i]>=0)cells[rl[i]].push(i);
  const tot=cells.reduce((a,c)=>a+c.length,0);if(tot<n*.36||cells.some(c=>c.length<450))return null;
  const quota=cells.map(c=>Math.max(3,Math.round(nT*c.length/tot)));let T=0;
  for(let r=0;r<nR;r++){const cs=cells[r],k=quota[r];let S=[];for(let i=0;i<k;i++){let b=null,bd=-1;for(let q=0;q<14;q++){const c=cs[Math.floor(R()*cs.length)],p=[c%gw,Math.floor(c/gw)];let d=1e9;S.forEach(z=>d=Math.min(d,hy(p[0]-z[0],p[1]-z[1])));if(d>bd){bd=d;b=p;}}S.push(b);}
    const near=(x,y)=>{let a=1e9,ai=0;for(let i=0;i<k;i++){const d=(x-S[i][0])**2+(y-S[i][1])**2;if(d<a){a=d;ai=i;}}return ai;};
    for(let it=0;it<8;it++){const m=S.map(()=>[0,0,0]);cs.forEach(c=>{const x=c%gw,y=Math.floor(c/gw),i=near(x,y);m[i][0]+=x;m[i][1]+=y;m[i][2]++;});S=S.map((p,i)=>m[i][2]?[m[i][0]/m[i][2],m[i][1]/m[i][2]]:p);}
    cs.forEach(c=>{const x=c%gw,y=Math.floor(c/gw);lab[c]=T+near(x+(fbm(x/9,y/9,s+21,3)-.5)*13,y+(fbm(x/9+31,y/9,s+22,3)-.5)*13);});for(let i=0;i<k;i++)reg.push(r);T+=k;}
  // fragmentos sueltos de territorio: al vecino con más contacto
  for(let it=0;it<3;it++){const sz=new Map(),cc=new Int32Array(n).fill(-1),q=new Int32Array(n);let id=0;const info=[];
    for(let i=0;i<n;i++){if(lab[i]<0||cc[i]>=0)continue;let h=0,t=0;q[t++]=i;cc[i]=id;const L=lab[i],nbs={};while(h<t){const p=q[h++],x=p%gw;for(const j of [x>0?p-1:-1,x<gw-1?p+1:-1,p-gw,p+gw]){if(j<0||j>=n)continue;if(lab[j]===L){if(cc[j]<0){cc[j]=id;q[t++]=j;}}else if(lab[j]>=0)nbs[lab[j]]=(nbs[lab[j]]||0)+1;}}
      info.push({L,t,nbs});if(!sz.has(L)||info[sz.get(L)].t<t)sz.set(L,id);id++;}
    for(let i=0;i<n;i++){if(lab[i]<0)continue;const c=cc[i],f=info[c];if(sz.get(f.L)===c)continue;const e=Object.entries(f.nbs).sort((a,b)=>b[1]-a[1])[0];if(e)lab[i]=+e[0];else if(f.t<60)lab[i]=-1;}}
  const M=traceGrid(lab,gw,gh,T,.8);if(M.cen.some(c=>c[2]<11)||M.area.some(a=>a<900))return null;
  // islas unidas por mar: árbol mínimo entre componentes y algunos enlaces extra
  const comp=Array.from({length:T},(_,i)=>i),fd=x=>comp[x]===x?x:(comp[x]=fd(comp[x]));M.adj.forEach(([a,b])=>{comp[fd(a)]=fd(b);});
  const land=comp.map((_,i)=>fd(i)),L=[];for(let a=0;a<T;a++)for(let b=a+1;b<T;b++)if(land[a]!==land[b]||reg[a]!==reg[b]){if(M.adj.some(([p,q])=>p===a&&q===b))continue;const c1=M.cen[a],c2=M.cen[b];if(hy(c1[0]-c2[0],c1[1]-c2[1])<330){const l=seaLink(M,a,b);if(l.p)L.push(l);}}
  L.sort((x,y)=>x.d-y.d);M.sea=[];const deg=new Array(T).fill(0);
  L.forEach(l=>{if(fd(l.a)!==fd(l.b)){comp[fd(l.a)]=fd(l.b);M.sea.push(l);deg[l.a]++;deg[l.b]++;}});
  L.forEach(l=>{if(M.sea.includes(l)||land[l.a]===land[l.b]||l.d>75||deg[l.a]>1||deg[l.b]>1)return;if(M.sea.some(o=>o.a===l.a&&o.b===l.b))return;M.sea.push(l);deg[l.a]++;deg[l.b]++;});
  if(new Set(comp.map((_,i)=>fd(i))).size>1)return null;
  const A=shuf(['Val','Mor','Tir','Cal','Bren','Sar','Lun','Ost','Fer','Gal','Nor','Dor','Zan','Ker','Alt','Bal','Rav','Tor','Ner','Isk','Sel','Hal','Vor','Pel','Mar','Ard'],R),B=['dora','mar','goth','via','nia','quen','dur','thas','mera','lia','gard','bria','cena','vento','rosa','luna','zar','tania'],used=new Set();
  const nm=()=>{for(;;){const w=A[Math.floor(R()*A.length)]+B[Math.floor(R()*B.length)];if(!used.has(w)&&!/(.)\1\1/.test(w)){used.add(w);return w;}}};
  M.names=reg.map(nm);M.reg=reg;const pre=shuf(['Tierras de ','Islas de ','Reino de ','Costa de ','Marca de ','Bosques de ','Cumbres de ','Llanos de ','Confines de '],R);
  M.regs=quota.map((_,i)=>({name:pre[i%9]+nm(),color:RCOL[i]}));M.seed=seed;M.ridge=null;
  return finishMap(M);}
function shuf(a,R){for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const WM=new Map();
function worldMap(w,old){w=w||WORLD;const k=old?'v2':w;if(WM.has(k))return WM.get(k);const arcs=w.arcs.map(a=>{let x=0,y=0;const p=[];for(let i=2;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([x/10,y/10]);}return {a:a[0],b:a[1],p};});
  const m=finishMap({arcs,rings:w.rings,cen:w.cen,adj:w.adj,sea:w.sea,names:w.names,reg:old?w.reg2:w.reg,regs:(old?w.regs2:w.regs).map(r=>({...r})),ridge:w.ridge,lb:w.lb,tr:w.tr,inner:w.inner||'',prov:w.prov||'',cn:w.cn||[],seed:0});WM.set(k,m);return m;}
/* 'mundo3' es el mapa actual (continentes); 'mundo2' y 'mundo', los anteriores (partidas guardadas) */
const MAPS={},WID='mundo3';
function getMap(id){id=String(id);if(MAPS[id])return MAPS[id];const m=id===WID?worldMap():id==='mundo2'?worldMap(WORLD,true):id==='mundo'?worldMap(WORLD1):randomMap(+id.split('-')[0],+id.split('-')[1]);return MAPS[id]=m;}
