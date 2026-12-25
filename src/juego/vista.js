/* ===== MAPA DIBUJADO =====
   Relieve pintado una sola vez en un lienzo (no gasta gráfica) y territorios, tropas y flechas en SVG encima. */
const SVGNS='http://www.w3.org/2000/svg';
function paintRelief(cv,M,q){const W=Math.round(MW*q),H=Math.round(MH*q);let c;try{cv.width=W;cv.height=H;c=cv.getContext('2d',{willReadFrequently:true});}catch(e){}if(!c||!c.getImageData||typeof Path2D==='undefined')return;
  const all=new Path2D(M.d.join(''));
  const mk=(w,h,f)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d',{willReadFrequently:true});f(x);return x.getImageData(0,0,w,h).data;};
  const mask=mk(W,H,x=>{x.scale(q,q);x.fillStyle='#fff';x.fill(all,'evenodd');x.lineWidth=.8;x.strokeStyle='#fff';x.stroke(all);});
  // distancia a la costa a media resolución
  const w2=515,h2=280,m2=mk(w2,h2,x=>{x.scale(.5,.5);x.fillStyle='#fff';x.fill(all,'evenodd');}),n=w2*h2,dl=new Float32Array(n),ds=new Float32Array(n);
  for(let i=0;i<n;i++){const l=m2[i*4+3]>127;dl[i]=l?1e4:0;ds[i]=l?0:1e4;}
  const dt=D=>{for(let i=0;i<n;i++){const x=i%w2;let v=D[i];if(x)v=Math.min(v,D[i-1]+1);if(i>=w2){v=Math.min(v,D[i-w2]+1);if(x)v=Math.min(v,D[i-w2-1]+1.41);if(x<w2-1)v=Math.min(v,D[i-w2+1]+1.41);}D[i]=v;}for(let i=n-1;i>=0;i--){const x=i%w2;let v=D[i];if(x<w2-1)v=Math.min(v,D[i+1]+1);if(i+w2<n){v=Math.min(v,D[i+w2]+1);if(x)v=Math.min(v,D[i+w2-1]+1.41);if(x<w2-1)v=Math.min(v,D[i+w2+1]+1.41);}D[i]=v;}};dt(dl);dt(ds);
  const rd=M.ridge?mk(w2,h2,x=>{x.scale(.5,.5);x.lineCap=x.lineJoin='round';x.strokeStyle='rgba(255,255,255,.13)';for(let k=0;k<11;k++){x.lineWidth=5+k*4.4;M.ridge.forEach(l=>{x.beginPath();l.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();});}}):null;
  const sm=(A,x,y,st,of)=>{x=Math.max(0,Math.min(w2-1.01,x));y=Math.max(0,Math.min(h2-1.01,y));const a=x|0,b=y|0,u=x-a,v=y-b,i=b*w2+a;return (A[i*st+of]*(1-u)+A[(i+1)*st+of]*u)*(1-v)+(A[(i+w2)*st+of]*(1-u)+A[(i+w2+1)*st+of]*u)*v;};
  const im=c.createImageData(W,H),o=im.data,ht=new Float32Array(W*H),sd=(M.seed%9999)+3;
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){if(!mask[i*4+3])continue;const X=x/q,Y=y/q,r=M.ridge?sm(rd,X/2,Y/2,4,3)/255:Math.max(0,(fbm(X/95,Y/95,sd,3)-.5)*3.4),d=sm(dl,X/2,Y/2,1,0),f=fbm(X/13,Y/13,sd+40,4),g=1-Math.abs(2*f-1);
      ht[i]=Math.min(1,d/9)*.16+Math.min(1,d/5)*(r*(.25+1.05*g*g)+(f-.5)*.2);}
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const k=i*4,a=mask[k+3]/255,X=x/q,Y=y/q;let R=0,G=0,B=0;
      if(a<1){const d=sm(ds,X/2,Y/2,1,0)*2,t=Math.exp(-d/26),nz=(vnoise(X/60,Y/60,7)-.5)*10,ring=d>2&&d<30?Math.max(0,Math.cos(d*.85))*(1-d/30)*9:0,vg=1-.26*Math.pow(Math.max(Math.abs(X/MW-.5),Math.abs(Y/MH-.5))*2,3);R=(18+44*t+nz*.5+ring)*vg;G=(62+78*t+nz+ring*1.4)*vg;B=(98+66*t+nz+ring*1.4)*vg;}
      if(a>0){const h=ht[i],hx=(x<W-1?ht[i+1]:h)-(x?ht[i-1]:h),hy2=(y<H-1?ht[i+W]:h)-(y?ht[i-W]:h);const sh=Math.max(.5,Math.min(1.5,1-(hx+hy2)*2.4*q)),t=Math.min(1,h*1.15);let r=204+t*30,g=196+t*26,b=160+t*66;r*=sh;g*=sh;b*=sh;R=R*(1-a)+r*a;G=G*(1-a)+g*a;B=B*(1-a)+b*a;}
      o[k]=R;o[k+1]=G;o[k+2]=B;o[k+3]=255;}
  c.putImageData(im,0,0);}
function mapView(host,o){const V={host,o,id:null,tk:[],last:{}};
  V.build=M=>{V.M=M;host.innerHTML=`<div class="mv"><canvas></canvas><svg viewBox="0 0 ${MW} ${MH}" xmlns="${SVGNS}"><defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffe27a"/></marker></defs>
    <g class="terr">${M.d.map((d,i)=>`<path d="${d}" data-t="${i}" fill-rule="evenodd"/>`).join('')}</g><path class="l-cty" d="${M.inner||''}"/><path class="l-in" d="${M.lines.in}"/><path class="l-coast" d="${M.lines.coast}"/><path class="l-reg" d="${M.lines.reg}"/><path class="l-sea" d="${M.seaD}"/><g class="hl"></g><path class="arrow" d="" marker-end="url(#ah)"/>
    <g class="nms">${M.lab.map(l=>`<text style="font-size:${l.z}px;text-anchor:${l.a}" y="${l.y}">${l.L.map((t,k)=>`<tspan x="${l.x}"${k?` dy="${l.z}"`:''}>${esc(t)}</tspan>`).join('')}</text>`).join('')}</g><g class="tks">${M.cen.map((c,i)=>`<g transform="translate(${c[0]} ${c[1]})"><g class="tk"><ellipse cy="4" rx="12.5" ry="11.5" fill="rgba(0,0,0,.45)"/><circle class="k0" cy="1.8" r="12"/><circle class="k1" r="12"/><text y="4.6">1</text></g></g>`).join('')}</g></svg></div>`;
    V.svg=host.querySelector('svg');V.P=[...V.svg.querySelectorAll('.terr path')];V.K=[...V.svg.querySelectorAll('.tk')];V.hl=V.svg.querySelector('.hl');V.ar=V.svg.querySelector('.arrow');V.last={own:[],n:[]};
    const cv=host.querySelector('canvas');setTimeout(()=>{try{paintRelief(cv,M,o.q);}catch(e){}},window.__fast?1e6:30);
    V.svg.addEventListener('click',e=>{const t=V.pick(e.clientX,e.clientY);if(t>=0&&o.tap)o.tap(t);});};
  /* territorio tocado: primero la ficha más cercana, luego la zona */
  V.pick=(cx,cy)=>{const r=V.svg.getBoundingClientRect(),k=r.width/MW,x=(cx-r.left)/k,y=(cy-r.top)/k;let b=-1,m=1e9;V.M.cen.forEach((c,i)=>{const d=hy(c[0]-x,c[1]-y);if(d<m){m=d;b=i;}});if(m<=13)return b;const e=document.elementFromPoint(cx,cy),p=e&&e.closest&&e.closest('[data-t]');if(p)return +p.dataset.t;return m*k<=(o.snap||18)?b:-1;};
  V.set=(s,col,x)=>{if(V.id!==s.map){V.id=s.map;V.build(getMap(s.map));}x=x||{};const L=V.last;
    s.own.forEach((p,t)=>{const c=p<0?NEU:col[p];if(L.own[t]!==p){V.P[t].style.fill=c;V.K[t].style.setProperty('--tc',c);}
      if(L.n[t]!==s.n[t]||L.own[t]!==p){const g=V.K[t],n=s.n[t],e=g.querySelector('text');e.textContent=n;const k=(n>=20?1.22:n>=10?1.14:n>=5?1.05:.97)*(V.M.tr?V.M.cen[t][2]/12:1);g.style.setProperty('--ks',k);if(L.n[t]!=null&&!window.__fast){g.classList.remove('pop');void g.getBoundingClientRect();g.classList.add('pop');}}});
    L.own=s.own.slice();L.n=s.n.slice();
    const H=(x.hl||[]).join()+'|'+x.from+'|'+x.to+'|'+(x.reg==null?'':x.reg);if(H!==L.H){L.H=H;let h=(x.hl||[]).map(t=>`<path class="can" d="${V.M.d[t]}"/>`).join('');if(x.reg!=null)h+=V.M.regs[x.reg].t.map(t=>`<path class="rg" d="${V.M.d[t]}"/>`).join('');if(x.from>=0)h+=`<path class="sf" d="${V.M.d[x.from]}"/>`;if(x.to>=0)h+=`<path class="st" d="${V.M.d[x.to]}"/>`;V.hl.innerHTML=h;
      let d='';if(x.from>=0&&x.to>=0){const a=V.M.cen[x.from],b=V.M.cen[x.to],l=hy(b[0]-a[0],b[1]-a[1]);if(l<600&&l>4){const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,k=Math.min(13,l*.3),X1=a[0]+ux*k,Y1=a[1]+uy*k,X2=b[0]-ux*(k+3),Y2=b[1]-uy*(k+3);d=`M${X1} ${Y1}Q${(X1+X2)/2-uy*l*.14} ${(Y1+Y2)/2+ux*l*.14} ${X2} ${Y2}`;}}V.ar.setAttribute('d',d);}};
  return V;}

/* ---------- batalla en la tele: dados 3D de atacante y defensor ---------- */
const CUBE=()=>[[1,'translateZ(var(--h))'],[6,'rotateY(180deg) translateZ(var(--h))'],[3,'rotateY(90deg) translateZ(var(--h))'],[4,'rotateY(-90deg) translateZ(var(--h))'],[2,'rotateX(90deg) translateZ(var(--h))'],[5,'rotateX(-90deg) translateZ(var(--h))']].map(([n,t])=>`<div class="cf" style="transform:${t}">${pips(n)}</div>`).join('');
function battleShow(G,f,t){const s=G.s,M=mapOf(s),A=G.players[s.own[f]],D=s.own[t]<0?{name:'Neutrales',color:NEU}:G.players[s.own[t]],b=document.getElementById('board');battleHide(true);const e=document.createElement('div');e.id='bat';e.className=(M.cen[f][1]+M.cen[t][1])/2>270?'top':'bot';
  const side=(p,tt,k,c)=>`<div class="bs ${c}" style="--pc:${p.color}"><div class="bn">${esc(p.name)}</div><div class="bt">${esc(M.names[tt])}</div><div class="bnum" id="bn${c}">${s.n[tt]}</div><div class="bl" id="bl${c}"></div><div class="bd">${Array.from({length:k},()=>`<div class="bc"><div class="cdc">${CUBE()}</div></div>`).join('')}</div></div>`;
  e.innerHTML=side(A,f,3,'a')+'<div class="bx">⚔️</div>'+side(D,t,2,'d');b.appendChild(e);}
function battleRoll(r,dur,na,nd){const e=document.getElementById('bat');if(!e)return;[['a',r.a],['d',r.d]].forEach(([c,v])=>{[...e.querySelectorAll('.bs.'+c+' .bc')].forEach((x,i)=>{x.style.visibility=i<v.length?'visible':'hidden';if(i>=v.length)return;const q=x.firstChild,F=CDF[v[i]];q.style.transition='none';q.style.transform=`rotateX(${F[0]-14+540+rnd(3)*90}deg) rotateY(${F[1]+16-630-rnd(3)*90}deg)`;void q.offsetWidth;q.style.transition=`transform ${dur}ms cubic-bezier(.2,.7,.3,1)`;q.style.transform=`rotateX(${F[0]-14}deg) rotateY(${F[1]+16}deg)`;});});
  sfx('dice');['a','d'].forEach(c=>e.querySelector('#bl'+c).textContent='');
  setTimeout(()=>{[['a',na,r.la],['d',nd,r.ld]].forEach(([c,n,l])=>{const N=e.querySelector('#bn'+c);if(N)N.textContent=n;const L=e.querySelector('#bl'+c);if(L)L.textContent=l?'-'+l:'';});if(r.ld||r.la)sfx('land');},dur);}
/* bombardeo: explosión sobre el destino, sin dados */
function boom(t){const h=TVV&&TVV.host.querySelector('.mv');if(!h)return;const c=TVV.M.cen[t],e=document.createElement('div');e.className='boom';e.style.left=100*c[0]/MW+'%';e.style.top=100*c[1]/MH+'%';e.innerHTML='<i></i><i></i><b>💥</b>';h.appendChild(e);setTimeout(()=>e.remove(),900);sfx('boom');}
function battleHide(now){const e=document.getElementById('bat');if(!e)return;e.id='';if(now){e.remove();return;}e.classList.add('out');setTimeout(()=>e.remove(),350);}
/* cartel grande en el mapa: eliminaciones y regiones completas */
function banner(h,ms){if(window.__fast)return;const b=document.getElementById('board');if(!b)return;const e=document.createElement('div');e.className='banner';e.innerHTML=h;b.querySelectorAll('.banner').forEach(x=>x.remove());b.appendChild(e);setTimeout(()=>e.remove(),ms||2800);}
