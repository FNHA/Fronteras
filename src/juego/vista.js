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
function mapView(host,o){const V={host,o,id:null,last:{},z:0,x:0,y:0};
  V.build=M=>{V.M=M;host.innerHTML=`<div class="mv"><canvas></canvas><svg preserveAspectRatio="none" viewBox="0 0 ${MW} ${MH}" xmlns="${SVGNS}"><defs></defs>
    <g class="terr">${M.d.map((d,i)=>`<path d="${d}" data-t="${i}" fill-rule="evenodd"/>`).join('')}</g><path class="l-prov" d="${M.prov||''}"/><path class="l-cty" d="${M.inner||''}"/><path class="l-coast" d="${M.lines.coast}"/><path class="l-in" d="${M.lines.in}"/><path class="l-reg" d="${M.lines.reg}"/><path class="l-sea" d="${M.seaD}"/><g class="dts">${(M.cn||[]).filter(c=>c[5]===1).map(c=>`<circle cx="${c[1]}" cy="${c[2]}" r=".9" data-t="${c[4]}"/>`).join('')}</g><g class="ros">${M.regs.map(r=>`<g style="display:none"><path class="l-rb" d="${r.out}"/><path class="l-ro" d="${r.out}"/></g>`).join('')}</g><g class="hl"></g>
    <g class="cns">${(M.cn||[]).map(c=>`<text class="${c[5]===2?'pv':''}" x="${c[1]}" y="${c[2]+(c[5]===1?2.1:c[3]*.35)}" style="font-size:${c[3]}px;stroke-width:${c[3]*.22}px">${esc(c[0])}</text>`).join('')}</g>
    <g class="nms">${M.lab.map((l,i)=>`<g transform="translate(${M.cen[i][0]} ${M.cen[i][1]})"><text style="font-size:${l.z}px;text-anchor:${l.a}" y="${l.y-M.cen[i][1]}">${l.L.map((t,k)=>`<tspan x="${l.x-M.cen[i][0]}"${k?` dy="${l.z}"`:''}>${esc(t)}</tspan>`).join('')}</text></g>`).join('')}</g><g class="tks">${M.cen.map(c=>`<g transform="translate(${c[0]} ${c[1]})"><g class="tk"><ellipse cy="4" rx="12.5" ry="11.5" fill="rgba(0,0,0,.45)"/><circle class="k0" cy="1.8" r="12"/><circle class="k1" r="12"/><text y="4.6">1</text></g></g>`).join('')}</g></svg><canvas class="lc"></canvas><svg class="ars" viewBox="0 0 ${MW} ${MH}"><defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffe27a" stroke="#0b0806" stroke-width="1.4"/></marker></defs><path class="arb" d=""/><path class="arrow" d="" marker-end="url(#ah)"/></svg><canvas class="mo"></canvas></div>`;V.P2=null;V.lv=[];V.dirty=true;cancelAnimationFrame(V.raf);V.raf=0;V.mov=false;V.an=null;
    V.svg=host.querySelector('svg');V.cv=host.querySelector('canvas');V.P=[...V.svg.querySelectorAll('.terr path')];V.K=[...V.svg.querySelectorAll('.tk')];V.CN=[...V.svg.querySelectorAll('.cns text')];V.hl=V.svg.querySelector('.hl');V.RO=[...V.svg.querySelectorAll('.ros>g')];V.ro=M.regs.map(()=>false);V.as=host.querySelector('.ars');V.ar=V.as.querySelector('.arrow');V.lc=host.querySelector('.lc');V.ls=[];V.lu=0;V.lt=0;cancelAnimationFrame(V.lr);V.lr=0;V.mo=host.querySelector('.mo');V.last={own:[],n:[],c:[]};V.rel=false;V.x_={};V.ks=[];V.z=0;V.nz=null;V.ord=null;V.ap();
    const cv=V.cv;setTimeout(()=>{try{paintRelief(cv,M,o.q);}catch(e){}V.rel=true;V.stale();},window.__fast?1e6:30);};
  /* ---- zoom: se mueve la ventana del SVG (siempre nítido) y el relieve se estira debajo ---- */
  const W=()=>host.clientWidth||MW,H=()=>host.clientHeight||MH,mz=()=>Math.min(W()/MW,H()/MH),sk=()=>{const r=host.getBoundingClientRect();return r.width&&host.clientWidth?r.width/host.clientWidth:1;};
  V.clamp=()=>{const w=W(),h=H(),m=mz(),k=sk();V.z=Math.max(m,Math.min(12/k,V.z||m));const A=MW*V.z,B=MH*V.z;V.x=A<w+.5?(w-A)/2:Math.max(w-A,Math.min(0,V.x||0));V.y=B<h+.5?(h-B)/2:Math.max(h-B,Math.min(0,V.y||0));};
  const zbf=()=>Math.max(mz(),o.zb||0),tzf=(z,zb)=>z>zb?Math.pow(zb/z,.74):1;
  /* ap: dibujo nítido y definitivo (caro). Mientras hay movimiento se usa frame(), que solo compone imágenes ya hechas */
  V.ap=()=>{if(!V.svg)return;V.clamp();const w=W(),h=H(),m=mz(),k=sk(),z=V.z;
    V.svg.setAttribute('viewBox',`${-V.x/z} ${-V.y/z} ${w/z} ${h/z}`);V.as.setAttribute('viewBox',V.svg.getAttribute('viewBox'));V.cv.style.transform=`translate(${V.x}px,${V.y}px) scale(${z})`;
    // al ampliar, fichas, rótulos y líneas crecen menos que el mapa y aparecen los nombres de los países
    const zb=zbf(),tz=V.tz=tzf(z,zb),S=V.svg.style;S.setProperty('--tz',tz.toFixed(3));
    if(V.nz!==z){V.nz=z;V.names(z,k,zb);}V.svg.classList.toggle('zoomed',z>zb*1.7);V.svg.classList.toggle('far',z>zb*2.6);V.as.style.setProperty('--tz',tz.toFixed(3));V.arrow();V.lift();};
  /* nombres de países: de mayor a menor, esquivando fichas, rótulos y otros nombres; el que no cabe sale al ampliar más */
  V.names=(z,k,zb)=>{const M=V.M,q=z*k,tz=V.tz,on=z>zb*1.7,B=[],hit=(a,b,c,d)=>B.some(r=>a<r[2]&&c>r[0]&&b<r[3]&&d>r[1]);
    if(on)M.cen.forEach((c,i)=>{const l=M.lab[i],r=(M.tr?c[2]:12)*1.1*tz,w=Math.max(...l.L.map(t=>t.length))*l.z*.54*tz,lx=c[0]+(l.x-c[0])*tz,ly=c[1]+(l.y-c[1])*tz,x0=l.a==='middle'?lx-w/2:l.a==='end'?lx-w:lx;B.push([c[0]-r,c[1]-r,c[0]+r,c[1]+r],[x0,ly-l.z*tz*.8,x0+w,ly+((l.L.length-1)*l.z+1.5)*tz]);});
    if(!V.ord)V.ord=V.CN.map((_,i)=>i).sort((a,b)=>(M.cn[a][5]===2)-(M.cn[b][5]===2)||M.cn[b][3]-M.cn[a][3]);
    V.ord.forEach(i=>{const t=V.CN[i],c=M.cn[i],px=Math.min(c[5]===2?14:17,c[3]*q);let ok=false;if(on&&px>=(c[5]===2?9.5:8)){const f=px/q,w=c[0].length*f*.56,h=f*1.05,y0=c[2]+(c[5]===1?1+f:f*.35);for(const [dx,dy] of [[0,0],[0,1.1],[0,-1.1],[0,2.2],[0,-2.2],[.4,.6],[-.4,.6],[.4,-.6],[-.4,-.6],[0,3.2],[0,-3.2]]){const x=c[1]+dx*w,y=y0+dy*f;if(hit(x-w/2,y-h*.8,x+w/2,y+h*.25))continue;B.push([x-w/2,y-h*.8,x+w/2,y+h*.25]);t.setAttribute('x',x);t.setAttribute('y',y);t.style.fontSize=f+'px';t.style.strokeWidth=f*.22+'px';ok=true;break;}}
      if(t.__on!==ok){t.__on=ok;t.style.display=ok?'block':'none';}});};
  /* ---- movimiento fluido ----
     Tres copias del mapa coloreado, con las líneas al grosor de tres ampliaciones, se preparan en los ratos libres.
     En cada fotograma se estira la que toca (mezclando con la siguiente) y se pintan encima fichas y rótulos: apenas cuesta.
     Al parar se redibuja el SVG nítido, con los mismos tamaños, y se quita la capa. */
  const LZ=[1,2.3,5.2],still=()=>window.__fast||!V.rel||!V.mo||typeof Path2D==='undefined'||!V.mo.getContext;
  V.stale=()=>{V.dirty=true;clearTimeout(V.bt);if(!window.__fast)V.bt=setTimeout(()=>{if(!V.mov&&V.dirty)V.bake();},350);};
  V.bake=()=>{if(still())return;const M=V.M,q=o.bq||1.6;if(!V.P2){const p=d=>new Path2D(d||'');V.P2={t:M.d.map(p),prov:p(M.prov),cty:p(M.inner),coast:p(M.lines.coast),in:p(M.lines.in),reg:p(M.lines.reg),sea:p(M.seaD),ro:M.regs.map(r=>p(r.out))};}
    const P=V.P2,zb=zbf();let base=V.bs;if(!base){base=V.bs=document.createElement('canvas');}base.width=MW*q;base.height=MH*q;let c=base.getContext('2d');if(!c)return;c.drawImage(V.cv,0,0,base.width,base.height);c.scale(q,q);c.globalAlpha=.6;P.t.forEach((p,i)=>{c.fillStyle=V.last.c[i]||NEU;c.fill(p,'evenodd');});
    V.lv=LZ.map((f,i)=>{const cv=(V.lv&&V.lv[i])||document.createElement('canvas');cv.width=base.width;cv.height=base.height;const c=cv.getContext('2d'),t=tzf(zb*f,zb),st=(p,s,w,dash)=>{c.strokeStyle=s;c.lineWidth=w*t;c.setLineDash(dash||[]);c.stroke(p);};c.drawImage(base,0,0);c.scale(q,q);c.lineJoin=c.lineCap='round';
      if(f>1.7)st(P.prov,'rgba(20,14,6,.4)',.45,[1.6,1]);st(P.cty,'rgba(14,9,4,.88)',f>1.7?1.1:.75);st(P.coast,'#0b0806',1.4);st(P.in,'#0b0806',2);st(P.reg,'#0b0806',3.8);st(P.sea,'rgba(255,255,255,.8)',1.6,[1,5]);P.ro.forEach((p,j)=>{if(V.ro[j]){st(p,'#0b0806',5.4);st(p,'#ffd23f',3.1);}});return cv;});V.dirty=false;};
  V.frame=()=>{const cv=V.mo,w=W(),h=H(),k=Math.min(2,sk()*(window.devicePixelRatio||1)),cw=Math.round(w*k),ch=Math.round(h*k),M=V.M,z=V.z,zb=zbf(),tz=tzf(z,zb),f=z/zb;if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;}
    const c=cv.getContext('2d',{alpha:false});if(!c)return;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#164a70';c.fillRect(0,0,cw,ch);const X=V.x*k,Y=V.y*k,q=V.lv[0].width/MW,sx=Math.max(0,-V.x/z),sy=Math.max(0,-V.y/z),sw=Math.min(MW-sx,w/z),sh=Math.min(MH-sy,h/z),im=l=>c.drawImage(V.lv[l],sx*q,sy*q,sw*q,sh*q,X+sx*z*k,Y+sy*z*k,sw*z*k,sh*z*k);
    let a=f<=LZ[1]?0:1,u=Math.max(0,Math.min(1,Math.log(Math.max(1,f)/LZ[a])/Math.log(LZ[a+1]/LZ[a])));if(u<.98)im(a);if(u>.02){c.globalAlpha=u<.98?u:1;im(a+1);c.globalAlpha=1;}
    c.setTransform(z*k,0,0,z*k,X,Y);V.over(c,true);};
  V.over=(c,mo)=>{const M=V.M,z=V.z,w=W(),h=H(),zb=zbf(),tz=tzf(z,zb),f=z/zb,sx=Math.max(0,-V.x/z),sy=Math.max(0,-V.y/z),sw=Math.min(MW-sx,w/z),sh=Math.min(MH-sy,h/z);c.lineJoin='round';const x=V.x_,up=LH*tz*V.lu,el=t=>V.lu>0&&V.ls.includes(t),fl=(t,fi,s,lw)=>{const p=V.P2.t[t];c.fillStyle=fi;c.fill(p,'evenodd');c.strokeStyle=s;c.lineWidth=lw/z;c.stroke(p);};
    if(mo)(x.hl||[]).forEach(t=>fl(t,'rgba(255,255,255,.13)','#fff',1.5));if(mo&&x.reg!=null)M.regs[x.reg].t.forEach(t=>fl(t,'rgba(255,255,255,.34)','#fff',2.4));if(mo&&x.from>=0)fl(x.from,'rgba(255,255,255,.28)','#ffe27a',3);if(V.lu>0)V.raise(c,z,tz,up);if(mo&&x.to>=0&&!el(x.to))fl(x.to,x.mv?'rgba(255,255,255,.28)':'rgba(255,40,40,.32)',x.mv?'#ffe27a':'#ff5a4a',3);
    const x0=sx-40,x1=sx+sw+40,y0=sy-40,y1=sy+sh+40,out=(a,b)=>a<x0||a>x1||b<y0||b>y1,F='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',tx=(t,a,b)=>{c.strokeText(t,a,b);c.fillText(t,a,b);};c.textAlign='center';c.strokeStyle='rgba(10,12,18,.85)';
    if(f>1.55)V.CN.forEach((t,i)=>{if(!t.__on)return;const n=M.cn[i],a=+t.getAttribute('x'),b=+t.getAttribute('y')-(el(n[4])?up:0);if(out(a,b))return;const s=parseFloat(t.style.fontSize);c.font=(n[5]===2?'italic 500 ':'700 ')+s+'px '+F;c.lineWidth=s*.22;c.fillStyle=n[5]===2?'#e9eefc':'#fff';tx(n[0],a,b);});
    M.cen.forEach((p,i)=>{if(out(p[0],p[1]))return;const l=M.lab[i];c.save();c.translate(p[0],p[1]-(el(i)?up:0));c.scale(tz,tz);c.font='700 '+l.z+'px '+F;c.textAlign=l.a==='middle'?'center':l.a==='end'?'right':'left';c.strokeStyle='rgba(10,12,18,.85)';c.lineWidth=2.4;c.fillStyle=f>1.7?'#ffe27a':'#fff';l.L.forEach((t,j)=>tx(t,l.x-p[0],l.y-p[1]+j*l.z));c.restore();});
    M.cen.forEach((p,i)=>{if(out(p[0],p[1]))return;const n=V.last.n[i],s=tz*(V.ks[i]||1);c.save();c.translate(p[0],p[1]-(el(i)?up:0));c.scale(s,s);const o=(y,rx,ry,co)=>{c.beginPath();c.ellipse(0,y,rx,ry,0,0,7);c.fillStyle=co;c.fill();},co=V.last.c[i]||NEU;o(4,12.5,11.5,'rgba(0,0,0,.45)');o(1.8,12,12,co);o(1.8,12,12,'rgba(0,0,0,.55)');o(0,12,12,co);c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke();c.font='900 13px '+F;c.textAlign='center';c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=2.4;c.fillStyle='#fff';tx(n,0,4.6);c.restore();});};
  /* ---- territorios atacables elevados: sombra, canto y cara superior con su relieve ---- */
  const LH=8;
  /* flecha de ataque: del origen a la ficha de destino (elevada si toca), a la medida de la ampliación */
  V.arrow=()=>{const x=V.x_,z=V.tz||1;let d='';if(x.from>=0&&x.to>=0){const a=V.M.cen[x.from],b0=V.M.cen[x.to],b=[b0[0],b0[1]-((x.lift||[]).includes(x.to)?LH*z:0)],l=hy(b[0]-a[0],b[1]-a[1]),r=t=>(V.M.tr?V.M.cen[t][2]:12)*z*(V.ks[t]&&V.M.tr?V.ks[t]*12/V.M.cen[t][2]:1)+1.5*z,ra=r(x.from),rb=r(x.to)+3*z;
      if(l<600&&l>ra+rb+3*z){const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,X1=a[0]+ux*ra,Y1=a[1]+uy*ra,X2=b[0]-ux*rb,Y2=b[1]-uy*rb;d=`M${X1} ${Y1}Q${(X1+X2)/2-uy*l*.14} ${(Y1+Y2)/2+ux*l*.14} ${X2} ${Y2}`;}}V.ar.setAttribute('d',d);V.ar.previousElementSibling.setAttribute('d',d);};
  V.raise=(c,z,tz,up)=>{const M=V.M,P=V.P2,x=V.x_,px=1/z;V.ls.slice().sort((a,b)=>M.cen[a][1]-M.cen[b][1]).forEach(t=>{const p=P.t[t],co=V.last.c[t]||NEU,hot=t===x.to;
      c.save();c.translate(up*.35,up*.3);c.fillStyle='rgba(4,8,16,.38)';c.fill(p,'evenodd');c.restore();
      const n=Math.max(1,Math.min(16,Math.ceil(up*z/1.5)));for(let i=0;i<n;i++){c.save();c.translate(0,-up*i/n);c.fillStyle=co;c.fill(p,'evenodd');c.fillStyle='rgba(8,8,14,.55)';c.fill(p,'evenodd');c.restore();}
      c.save();c.translate(0,-up);c.save();c.clip(p,'evenodd');if(V.bs&&V.bs.width>10)c.drawImage(V.bs,0,0,MW,MH);else{c.fillStyle=co;c.fill(p,'evenodd');}c.strokeStyle='rgba(14,9,4,.8)';c.lineWidth=.8*tz;c.stroke(P.cty);c.fillStyle=hot?'rgba(255,40,40,.38)':'rgba(255,255,255,.17)';c.fill(p,'evenodd');c.restore();
      c.strokeStyle='#0b0806';c.lineWidth=3.6*px;c.stroke(p);c.strokeStyle=hot?'#ff5a4a':'#fff';c.lineWidth=(hot?2.6:1.7)*px;c.stroke(p);c.restore();});};
  /* dibuja la capa elevada en reposo (nítida a cualquier ampliación) */
  V.lift=()=>{const on=V.lu>0&&V.ls.length>0&&!still();V.svg.classList.toggle('lift',on);V.lc.style.display=on?'block':'none';if(!on)return;if(V.dirty||!V.P2)V.bake();if(!V.P2)return;const cv=V.lc,k=Math.min(2,sk()*(window.devicePixelRatio||1)),cw=Math.round(W()*k),ch=Math.round(H()*k);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;}const c=cv.getContext('2d');if(!c)return;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);c.setTransform(V.z*k,0,0,V.z*k,V.x*k,V.y*k);V.over(c,false);};
  V.rise=(set)=>{const same=set.join()===V.ls.join();if(set.length){if(!same){V.ls=set;V.lu=0;}V.lt=1;}else V.lt=0;if(same&&V.lu===V.lt){V.lift();return;}
    if(still()||matchMedia('(prefers-reduced-motion:reduce)').matches){V.lu=V.lt;if(!V.lt)V.ls=[];V.lift();return;}
    cancelAnimationFrame(V.lr);const a=V.lu,t0=performance.now(),T=V.lt?300:150,st=n=>{const u=Math.max(0,Math.min(1,(n-t0)/T)),e=V.lt?1+1.9*Math.pow(u-1,3)+.9*Math.pow(u-1,2):u;V.lu=Math.max(.001,a+(V.lt-a)*e);if(u>=1){V.lu=V.lt;if(!V.lt)V.ls=[];}V.nf='';if(!V.mov)V.lift();V.lr=u<1?requestAnimationFrame(st):0;};V.lr=requestAnimationFrame(st);};
  /* bucle: avanza la animación, pinta y, tras un momento quieto, deja el dibujo nítido */
  V.kick=()=>{if(!V.svg)return;if(still()){if(V.an){const a=V.an;V.an=null;V.z=a.z;if(a.cx!=null){}V.x=a.x!=null?a.x:V.x;V.y=a.y!=null?a.y:V.y;}V.ap();return;}
    V.tq=performance.now();if(V.raf)return;if(!V.mov){if(V.dirty||!V.lv.length)V.bake();if(!V.lv.length){V.ap();return;}V.mov=true;V.pt=performance.now();V.clamp();V.frame();V.mo.style.display='block';V.svg.style.visibility=V.cv.style.visibility=V.lc.style.visibility=V.as.style.visibility='hidden';}
    V.raf=requestAnimationFrame(V.loop);};
  V.loop=now=>{V.raf=0;const dt=Math.min(50,Math.max(1,now-V.pt));V.pt=now;const a=V.an;
    if(a){if(a.t0!=null){const u=Math.min(1,(now-a.t0)/a.T),e=1-Math.pow(1-u,3);V.z=a.a[2]*Math.pow(a.z/a.a[2],e);V.x=a.a[0]+(a.x-a.a[0])*e;V.y=a.a[1]+(a.y-a.a[1])*e;if(u>=1)V.an=null;}
      else{const p=V.z,l=Math.log(a.z/p),n=Math.abs(l)<.002?a.z:p*Math.exp(l*(1-Math.exp(-dt/62)));V.x=a.cx-(a.cx-V.x)*n/p;V.y=a.cy-(a.cy-V.y)*n/p;V.z=n;if(n===a.z)V.an=null;}V.tq=now;}
    V.clamp();if(V.nf!==V.x+'|'+V.y+'|'+V.z){V.nf=V.x+'|'+V.y+'|'+V.z;V.frame();}
    if(!V.an&&now-V.tq>(PT.size?320:110)){V.mov=false;V.svg.style.visibility=V.cv.style.visibility=V.lc.style.visibility=V.as.style.visibility='';V.ap();requestAnimationFrame(()=>{if(!V.mov)V.mo.style.display='none';});if(V.dirty)V.stale();return;}
    V.raf=requestAnimationFrame(V.loop);};
  const lim=z=>Math.max(mz(),Math.min(12/sk(),z));
  V.at=(nz,cx,cy)=>{const a=V.z;V.an=null;nz=lim(nz);V.x=cx-(cx-V.x)*nz/a;V.y=cy-(cy-V.y)*nz/a;V.z=nz;V.clamp();V.kick();};
  /* rueda y botones: persiguen una ampliación objetivo con frenado suave */
  V.to=(f,cx,cy)=>{const g=V.an&&V.an.t0==null?V.an.z:V.z,z=lim(g*f);if(still()){V.at(z,cx,cy);return;}V.an={z,cx,cy};V.kick();};
  V.fly=(cx,cy,z)=>{z=lim(z||V.z);if(still()){V.look(cx,cy,z);return;}const A=[V.x,V.y,V.z],w=W(),h=H();let x=w/2-cx*z,y=h/2-cy*z;const a=MW*z,b=MH*z;x=a<w+.5?(w-a)/2:Math.max(w-a,Math.min(0,x));y=b<h+.5?(h-b)/2:Math.max(h-b,Math.min(0,y));V.an={a:A,x,y,z,t0:performance.now(),T:300};V.kick();};
  V.zoom=n=>{if(!n)V.fly(MW/2,MH/2,mz());else V.to(n>0?1.7:1/1.7,W()/2,H()/2);};
  V.look=(cx,cy,z)=>{V.an=null;V.z=lim(z||V.z);V.x=W()/2-cx*V.z;V.y=H()/2-cy*V.z;V.ap();};
  V.show=t=>{if(!V.M||t<0)return;const c=V.M.cen[t],a=V.an&&V.an.t0!=null?V.an:V,X=a.x+c[0]*a.z,Y=a.y+c[1]*a.z;if(X>34&&X<W()-64&&Y>30&&Y<H()-34)return;V.fly(c[0],c[1]);};
  const PT=new Map();let mv=0,t0=0,pd=0;const loc=(x,y)=>{const r=host.getBoundingClientRect(),k=sk();return [(x-r.left)/k,(y-r.top)/k];};
  host.addEventListener('pointerdown',e=>{if(e.button>0)return;PT.set(e.pointerId,loc(e.clientX,e.clientY));try{host.setPointerCapture(e.pointerId);}catch(x){}if(PT.size===1){mv=0;t0=Date.now();}else mv=99;pd=0;});
  host.addEventListener('pointermove',e=>{const p=PT.get(e.pointerId);if(!p||!V.svg)return;const q=loc(e.clientX,e.clientY),dx=q[0]-p[0],dy=q[1]-p[1];PT.set(e.pointerId,q);
    if(PT.size===1){mv+=Math.abs(dx)+Math.abs(dy);if(mv>9){V.an=null;V.x+=dx;V.y+=dy;V.kick();}}else if(PT.size===2){const [a,b]=[...PT.values()],d=hy(a[0]-b[0],a[1]-b[1]);V.x+=dx/2;V.y+=dy/2;if(pd)V.at(V.z*d/pd,(a[0]+b[0])/2,(a[1]+b[1])/2);pd=d;}});
  const up=e=>{if(!PT.has(e.pointerId))return;PT.delete(e.pointerId);pd=0;if(e.type==='pointerup'&&!PT.size&&mv<=9&&Date.now()-t0<700&&V.svg){const t=V.pick(e.clientX,e.clientY);if(t>=0&&o.tap)o.tap(t);}};host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);
  host.addEventListener('wheel',e=>{e.preventDefault();const p=loc(e.clientX,e.clientY);V.to(Math.exp(-(e.deltaMode===1?e.deltaY*33:e.deltaY)*.0021),p[0],p[1]);},{passive:false});
  addEventListener('resize',()=>{if(V.svg&&host.isConnected){V.an=null;const was=V.last.mz;if(was&&V.z<=was*1.01)V.z=0;V.ap();V.last.mz=mz();}});
  /* territorio tocado: primero la ficha más cercana, luego la zona */
  V.pick=(cx,cy)=>{const p=loc(cx,cy),x=(p[0]-V.x)/V.z,y=(p[1]-V.y)/V.z;const up=V.lu>0?LH*V.tz*V.lu:0;let b=-1,m=1e9;V.M.cen.forEach((c,i)=>{const d=hy(c[0]-x,c[1]-(up&&V.ls.includes(i)?up:0)-y);if(d<m){m=d;b=i;}});if(b>=0&&m<=(V.M.tr?V.M.cen[b][2]:12)*V.tz+1)return b;if(up&&V.P2){const g=V.lc.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);const h=V.ls.slice().sort((p,q)=>V.M.cen[q][1]-V.M.cen[p][1]).find(t=>g.isPointInPath(V.P2.t[t],x,y+up,'evenodd'));g.restore();if(h!=null)return h;}const e=document.elementsFromPoint?document.elementsFromPoint(cx,cy).find(q=>q.dataset&&q.dataset.t!=null&&host.contains(q)):null;if(e)return +e.dataset.t;return m*V.z*sk()<=(o.snap||18)?b:-1;};
  V.set=(s,col,x)=>{if(V.id!==s.map){V.id=s.map;V.build(getMap(s.map));V.last.mz=mz();}x=x||{};V.x_=x;V.ks=V.ks||[];let dirt=false;const L=V.last;
    s.own.forEach((p,t)=>{const c=p<0?NEU:col[p],nc=L.c[t]!==c;if(nc){V.P[t].style.fill=c;V.K[t].style.setProperty('--tc',c);L.c[t]=c;dirt=true;}
      if(L.n[t]!==s.n[t]||L.own[t]!==p){const g=V.K[t],n=s.n[t],e=g.querySelector('text');e.textContent=n;const k=(n>=20?1.22:n>=10?1.14:n>=5?1.05:.97)*(V.M.tr?V.M.cen[t][2]/12:1);g.style.setProperty('--ks',k);V.ks[t]=k;if(L.n[t]!=null&&!window.__fast){g.classList.remove('pop');void g.getBoundingClientRect();g.classList.add('pop');}}});
    V.M.regs.forEach((r,i)=>{const on=regOwner(s,i)>=0;if(V.ro[i]!==on){V.ro[i]=on;V.RO[i].style.display=on?'':'none';dirt=true;}});
    L.own=s.own.slice();L.n=s.n.slice();if(dirt)V.stale();V.nf='';
    const LF=x.lift||[],lk=LF.join()+'|'+x.to;if(lk!==L.lk||dirt){L.lk=lk;V.rise(LF);}else if(V.lu>0&&!V.mov&&!V.lr)V.lift();
    const H=(x.hl||[]).join()+'|'+LF.length+(x.mv?'m':'')+'|'+x.from+'|'+x.to+'|'+(x.reg==null?'':x.reg);if(H!==L.H){L.H=H;let h=(x.hl||[]).map(t=>`<path class="can" d="${V.M.d[t]}"/>`).join('');if(x.reg!=null)h+=V.M.regs[x.reg].t.map(t=>`<path class="rg" d="${V.M.d[t]}"/>`).join('');if(x.from>=0)h+=`<path class="sf" d="${V.M.d[x.from]}"/>`;if(x.to>=0&&!LF.includes(x.to))h+=`<path class="${x.mv?'sf':'st'}" d="${V.M.d[x.to]}"/>`;V.hl.innerHTML=h;
      V.arrow();}};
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
function boom(t){const h=TVV&&TVV.host.querySelector('.mv');if(!h)return;const c=TVV.M.cen[t],e=document.createElement('div');e.className='boom';e.style.left=TVV.x+c[0]*TVV.z+'px';e.style.top=TVV.y+c[1]*TVV.z+'px';e.innerHTML='<i></i><i></i><b>💥</b>';h.appendChild(e);setTimeout(()=>e.remove(),900);sfx('boom');}
function battleHide(now){const e=document.getElementById('bat');if(!e)return;e.id='';if(now){e.remove();return;}e.classList.add('out');setTimeout(()=>e.remove(),350);}
/* cartel grande en el mapa: eliminaciones y regiones completas */
function banner(h,ms){if(window.__fast)return;const b=document.getElementById('board');if(!b)return;const e=document.createElement('div');e.className='banner';e.innerHTML=h;b.querySelectorAll('.banner').forEach(x=>x.remove());b.appendChild(e);setTimeout(()=>e.remove(),ms||2800);}
