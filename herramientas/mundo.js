// Genera src/juego/mundo.js a partir de Natural Earth (dominio público, paquete world-atlas).
// Uso: node herramientas/mundo.js <carpeta node_modules con world-atlas y topojson-client>
const fs=require('fs'),path=require('path'),vm=require('vm');const nm=path.resolve(process.argv[2]);
const topo=require(path.join(nm,'topojson-client')),W=JSON.parse(fs.readFileSync(path.join(nm,'world-atlas/land-50m.json')));
const ctx={Math,console,Map,Set,Object,Array,Int32Array,Int16Array,Int8Array,Uint8Array,Float32Array,Float64Array,Number,String};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/juego/mapa.js'),'utf8')+';this.X={comps,traceGrid,fbm,seaLink,MW,MH};',ctx);const X=ctx.X;
const G=2,gw=X.MW*G,gh=X.MH*G,n=gw*gh;
// ----- proyección propia: Europa ensanchada, océanos encogidos -----
const wl=l=>l<-132?.62:l<-62?.98:l<-36?.98:l<-13?.42:l<42?1.62:l<62?1.15:l<146?.98:.62, wt=l=>l>72?.32:l>62?.72:l>34?1.32:l>-36?1.02:.85;
const smooth=(f,a,b,s)=>{const o=[];for(let l=a;l<=b;l+=.25){let v=0,w=0;for(let d=-3*s;d<=3*s;d+=.5){const g=Math.exp(-d*d/(2*s*s));v+=g*f(l+d);w+=g;}o.push(v/w);}const c=[0];o.forEach((v,i)=>c.push(c[i]+v*.25));return l=>{const t=(l-a)/.25;if(t<=0)return t*.25*o[0];const i=Math.min(o.length-1,Math.floor(t));return c[i]+(t-i)*.25*o[i];};};
const XA=-170,XB=190,fx=smooth(wl,XA,XB,3),fxE=fx(XB),YA=-55.5,YB=82;
const wy=l=>wt(l)/Math.cos(Math.min(72,Math.abs(l))*Math.PI/180),fy=smooth(wy,YA,YB,2),fyE=fy(YB);
const proj=(lo,la)=>{const s=Math.max(0,Math.min(1,(la-8)/28)),k=.45+.55*s*s*(3-2*s),u=(lo-XA)/(XB-XA);return [((1-k)*u+k*fx(lo)/fxE)*gw,(1-fy(Math.max(-60,Math.min(84,la)))/fyE)*gh];};
// ----- máscara de tierra (relleno par-impar por líneas) -----
const land=new Uint8Array(n),rows=Array.from({length:gh},()=>[]);
topo.feature(W,W.objects.land).features.forEach(f=>{const P=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;P.forEach(poly=>poly.forEach(ring=>{{let k=0;ring=ring.map((c,i)=>{if(i){const d=c[0]-ring[i-1][0];if(d>180)k-=360;else if(d<-180)k+=360;}return [c[0]+k,c[1]];});}
  for(const off of [-360,0,360]){
  const q=ring.map(([a,b])=>proj(a+off,b));if(Math.max(...q.map(p=>p[0]))<0||Math.min(...q.map(p=>p[0]))>gw)continue;
  if(Math.min(...ring.map(p=>p[1]))<-60)continue;
  for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a[1]===b[1])continue;const lo=a[1]<b[1]?a:b,hi=a[1]<b[1]?b:a;for(let y=Math.max(0,Math.ceil(lo[1]-.5));y<gh&&y+.5<hi[1];y++)rows[y].push(lo[0]+(y+.5-lo[1])/(hi[1]-lo[1])*(hi[0]-lo[0]));}}}));});
rows.forEach((r,y)=>{r.sort((a,b)=>a-b);for(let i=0;i+1<r.length;i+=2)for(let x=Math.max(0,Math.ceil(r[i]-.5));x<gw&&x+.5<r[i+1];x++)land[y*gw+x]=1;});
// ----- territorios: semillas [lon,lat] -----
const RG=[
 ['Norteamérica','#e8b04a',{Alaska:[[-152,65],[-160,60]],'Gran Norte':[[-122,66],[-105,68],[-95,72],[-112,63]],Groenlandia:[[-42,72],[-45,64]],Rocosas:[[-120,54],[-118,45],[-116,38],[-112,34]],Praderas:[[-100,56],[-100,49],[-100,42],[-99,34]],Labrador:[[-77,58],[-74,50],[-64,53],[-84,51]],Apalaches:[[-84,42],[-78,41],[-82,34],[-88,36]]}],
 ['Mesoamérica','#d88ab0',{México:[[-104,25],[-99,19],[-111,28]],Istmo:[[-89,17],[-85,12],[-80,8.6]],Antillas:[[-78,21.6],[-71,19]]}],
 ['Sudamérica','#59b36b',{Orinoco:[[-72,6],[-64,7],[-57,4]],Andes:[[-77,-5],[-75,-12],[-67,-18],[-78,-1]],Amazonia:[[-60,-6],[-47,-7],[-42,-9],[-55,-10]],Pampa:[[-50,-20],[-58,-27],[-52,-29],[-62,-31]],Patagonia:[[-69,-42],[-70,-50],[-71,-34]]}],
 ['Europa','#5a9bd8',{Islandia:[[-18.5,65]],Britania:[[-2,53],[-4,57],[-8,53]],Escandinavia:[[15,62],[24,66],[9,60],[27,62]],Iberia:[[-4,40]],Galia:[[2,47],[5,45]],Centroeuropa:[[11,51],[19,51.5],[15,48]],Adriático:[[12,43],[20,43],[25,43],[23,40]],Volga:[[31,51],[37,56],[45,55],[42,62],[45,49],[28,56]]}],
 ['África','#d9694f',{Atlas:[[-6,31],[3,33],[2,26],[-8,22]],Nilo:[[28,27],[31,18],[18,26],[20,17]],Guinea:[[-8,12],[2,12],[10,10],[-12,16]],Congo:[[23,-3],[17,3],[16,-8],[27,3]],Cuerno:[[40,8],[45,7],[37,-2],[35,-7]],Cabo:[[24,-28],[22,-20],[30,-19],[34,-14]],Madagascar:[[47,-19]]}],
 ['Oriente Medio','#a8a24a',{Anatolia:[[34,39],[39,39.5],[29,39]],Mesopotamia:[[38,34.5],[43.5,33]],Arabia:[[45,24],[50,19],[56,22]],Persia:[[54,33],[60,32],[67,33],[66,28]]}],
 ['Siberia','#8c93a8',{Urales:[[60,58],[64,65],[70,60]],Taimir:[[88,62],[97,68],[88,70],[95,56]],Lena:[[125,66],[118,60],[130,60]],Kamchatka:[[158,64],[160,56],[172,66],[148,64],[140,54]],Estepas:[[62,48],[72,48],[80,47],[62,41]]}],
 ['Asia Oriental','#a77bd1',{Gobi:[[103,46],[112,43],[94,46],[123,47],[128,49]],Tíbet:[[88,32],[96,33],[82,38],[92,38]],Yangtsé:[[113,30],[107,27],[117,35],[108,35]],Japón:[[138,36],[142,43]],Decán:[[78,18],[78,26],[74,24],[86,24]],Mekong:[[102,17],[106,14],[97,20]]}],
 ['Oceanía','#4fb8ae',{Insulindia:[[102,0],[110,-7],[114,1],[121,-3],[121,14],[125,7]],Papúa:[[141,-5]],Outback:[[122,-26],[130,-20]],'Gran Barrera':[[146,-23],[145,-33],[140,-20],[147,-42]],'Nueva Zelanda':[[172,-43],[176,-38.5]]}]];
const names=[],reg=[],regs=[],seeds=[];RG.forEach(([nme,col,T],ri)=>{regs.push({name:nme,color:col});Object.entries(T).forEach(([k,ss])=>{const t=names.length;names.push(k);reg.push(ri);ss.forEach(s=>{const p=proj(s[0]<XA?s[0]+360:s[0],s[1]);seeds.push({t,x:p[0],y:p[1],c:-1,n:k});});});});
const N=names.length,C=X.comps(n,gw,i=>land[i]);
seeds.forEach(s=>{let m=1e9;const x0=Math.round(s.x),y0=Math.round(s.y);for(let r=0;r<40&&m===1e9;r+=1)for(let a=0;a<32;a++){const x=Math.round(x0+r*Math.cos(a/5.1)),y=Math.round(y0+r*Math.sin(a/5.1));if(x>=0&&y>=0&&x<gw&&y<gh&&land[y*gw+x]&&C.size[C.c[y*gw+x]]>60){s.c=C.c[y*gw+x];m=r;break;}}if(s.c<0)console.log('semilla en el mar',s.n);});
const by={};seeds.forEach(s=>(by[s.c]=by[s.c]||[]).push(s));const lab=new Int16Array(n).fill(-1);
// islas sin semilla: enteras al territorio más cercano (si está cerca) o fuera
const cx=new Float64Array(C.size.length),cy=new Float64Array(C.size.length);for(let i=0;i<n;i++)if(C.c[i]>=0){cx[C.c[i]]+=i%gw;cy[C.c[i]]+=Math.floor(i/gw);}
const isl=C.size.map((z,k)=>{if(by[k])return -2;if(z<110)return -1;const x=cx[k]/z,y=cy[k]/z;let m=1e9,t=-1;seeds.forEach(s=>{const d=Math.hypot(s.x-x,s.y-y);if(d<m){m=d;t=s.t;}});return m<190?t:-1;});
for(let i=0;i<n;i++){const k=C.c[i];if(k<0)continue;if(isl[k]!==-2){lab[i]=isl[k];continue;}const x=i%gw,y=Math.floor(i/gw),S=by[k];if(S.every(s=>s.t===S[0].t)){lab[i]=S[0].t;continue;}
  const wx=x+(X.fbm(x/46,y/46,5,4)-.5)*46,wy=y+(X.fbm(x/46+90,y/46,9,4)-.5)*46;let m=1e18,t=-1;for(const s of S){const d=(wx-s.x)**2+(wy-s.y)**2;if(d<m){m=d;t=s.t;}}lab[i]=t;}
// trozos sueltos en tierra firme: al vecino
for(let it=0;it<3;it++){for(let t=0;t<N;t++){const c=X.comps(n,gw,i=>lab[i]===t);const mx=Math.max(...c.size);c.size.forEach((z,k)=>{if(z>=mx||z>2500)return;const cells=[];const nb={};for(let i=0;i<n;i++)if(c.c[i]===k){cells.push(i);for(const j of [i-1,i+1,i-gw,i+gw])if(lab[j]>=0&&lab[j]!==t)nb[lab[j]]=(nb[lab[j]]||0)+1;}const e=Object.entries(nb).sort((a,b)=>b[1]-a[1])[0];if(e)cells.forEach(i=>lab[i]=+e[0]);});}}
const M=X.traceGrid(lab,gw,gh,N,.45),ix=k=>{const i=names.indexOf(k);if(i<0)throw k;return i;};
const LK=[['Gran Norte','Groenlandia'],['Labrador','Groenlandia'],['Groenlandia','Islandia'],['Islandia','Britania'],['Islandia','Escandinavia'],['Britania','Galia'],['Britania','Escandinavia'],['Iberia','Atlas'],['Adriático','Atlas'],['Adriático','Anatolia'],['Escandinavia','Centroeuropa'],['Guinea','Amazonia'],['Cabo','Madagascar'],['Cuerno','Madagascar'],['Cuerno','Arabia'],['Decán','Insulindia'],['Mekong','Insulindia'],['Insulindia','Papúa'],['Insulindia','Outback'],['Papúa','Gran Barrera'],['Gran Barrera','Nueva Zelanda'],['Yangtsé','Japón'],['Kamchatka','Japón'],['Apalaches','Antillas'],['Istmo','Antillas'],['Antillas','Orinoco']];
const has=(a,b)=>M.adj.some(([p,q])=>(p===a&&q===b)||(p===b&&q===a));
const sea=[];LK.forEach(([a,b])=>{a=ix(a);b=ix(b);if(has(a,b)){console.log('ya vecinos',names[a],names[b]);return;}const l=X.seaLink(M,a,b);sea.push({a,b,p:l.p});});
{const a=ix('Alaska'),b=ix('Kamchatka'),A=M.arcs.filter(z=>z.a<0&&z.b===a).flatMap(z=>z.p).sort((p,q)=>p[0]-q[0])[0],B=M.arcs.filter(z=>z.a<0&&z.b===b).flatMap(z=>z.p).sort((p,q)=>q[0]-p[0])[0];sea.push({a,b,p:[...A,...B],wrap:1,wy:Math.round((A[1]+B[1])/2)});}
const RL=[[[-150,63],[-135,60],[-122,52],[-114,46],[-108,40],[-106,33]],[[-105,28],[-99,18]],[[-83,35],[-75,42]],[[-76,8],[-78,-2],[-76,-10],[-68,-17],[-69,-28],[-71,-38],[-72,-48]],[[-1,42.7],[2,42.5]],[[6,45],[10,46.5],[14,47]],[[20,49],[25,46],[22,43]],[[7,60],[14,65],[19,68]],[[59,52],[59,60],[64,67]],[[-8,31],[0,33.5],[8,35.5]],[[38,12],[39,7],[36,0],[34,-8]],[[29,-29],[31,-26]],[[36,38],[43,41],[48,38],[52,33],[57,29]],[[67,35],[74,36],[80,31],[88,28],[96,29]],[[78,42],[88,43],[92,48],[100,51]],[[88,35],[98,36]],[[115,55],[128,56]],[[133,66],[145,64],[160,66]],[[158,54],[162,58]],[[137,36],[140,38]],[[148,-22],[150,-30],[147,-37]],[[137,-4],[145,-6]],[[169,-44.5],[172,-42]],[[-44,67],[-40,76]],[[14,43],[16,40.5]],[[110,31],[104,27]]];
const ridge=RL.map(l=>l.map(p=>{const q=proj(...p);return [Math.round(q[0]/G),Math.round(q[1]/G)];}));
const out={names,reg,regs,cen:M.cen,adj:M.adj,sea,rings:M.rings,ridge,arcs:M.arcs.map(a=>{const o=[a.a,a.b];let x=0,y=0;a.p.forEach(p=>{const X=Math.round(p[0]*10),Y=Math.round(p[1]*10);o.push(X-x,Y-y);x=X;y=Y;});return o;})};
const js='/* Generado por herramientas/mundo.js con datos de Natural Earth (dominio público). No editar a mano. */\nconst WORLD='+JSON.stringify(out)+';\n';
fs.writeFileSync(path.join(__dirname,'../src/juego/mundo.js'),js);console.log(N,'territorios',Math.round(js.length/1024)+'KB');
names.forEach((k,i)=>console.log(k,M.cen[i].join(','),'área',Math.round(M.area[i]),'→',M.adj.filter(a=>a.includes(i)).map(a=>names[a[0]===i?a[1]:a[0]]).join(', ')));
