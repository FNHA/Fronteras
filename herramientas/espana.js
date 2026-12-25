// Genera src/juego/espana.js: provincias reales de España (Natural Earth 1:10m, dominio público), con Canarias en recuadro y los países vecinos de fondo.
// Uso: node herramientas/espana.js <carpeta con es10.geojson (provincias) y vec10.geojson (países vecinos)>
const fs=require('fs'),path=require('path'),vm=require('vm');const D=path.resolve(process.argv[2]),rd=f=>JSON.parse(fs.readFileSync(path.join(D,f))).features;
const ctx={Math,console,Map,Set,Object,Array,Int32Array,Int16Array,Int8Array,Uint8Array,Float32Array,Float64Array,Number,String};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/juego/mapa.js'),'utf8')+';this.X={comps,traceGrid,seaLink,MW,MH};',ctx);const X=ctx.X,G=3,gw=X.MW*G,gh=X.MH*G,n=gw*gh;
const merc=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360)),B0=merc(35.02),B1=merc(43.98),pr=X.MH/(B1-B0),X0=226;
const main=(lo,la)=>[(X0+(lo+9.45)*Math.PI/180*pr)*G,(X.MH-(merc(la)-B0)*pr)*G],BOX=[8,428,224,550],cb=merc(27.45),can=(lo,la)=>[(BOX[0]+6+(lo+18.25)*Math.PI/180*pr*.86)*G,(BOX[3]-6-(merc(la)-cb)*pr*.86)*G];
function fill(g,P,v,pj){const R=new Map();P.forEach(r=>{const q=r.map(c=>pj(c[0],Math.max(20,Math.min(60,c[1]))));for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a[1]===b[1])continue;const s=a[1]<b[1]?a:b,e=a[1]<b[1]?b:a;for(let y=Math.max(0,Math.ceil(s[1]-.5));y<gh&&y+.5<e[1];y++){if(!R.has(y))R.set(y,[]);R.get(y).push(s[0]+(y+.5-s[1])/(e[1]-s[1])*(e[0]-s[0]));}}});R.forEach((r,y)=>{r.sort((a,b)=>a-b);for(let i=0;i+1<r.length;i+=2)for(let x=Math.max(0,Math.ceil(r[i]-.5));x<gw&&x+.5<r[i+1];x++)g[y*gw+x]=v;});}
const RG=[['Galicia','#5a9bd8',{'La Coruña':'C',Lugo:'LU',Orense:'OR',Pontevedra:'PO'}],
 ['Norte','#59b36b',{Asturias:'O',Cantabria:'S',Vizcaya:'BI',Guipúzcoa:'SS',Álava:'VI',Navarra:'NA','La Rioja':'LO'}],
 ['Castilla y León','#e8b04a',{León:'LE',Zamora:'ZA',Salamanca:'SA',Valladolid:'VA',Palencia:'P',Burgos:'BU',Soria:'SO',Segovia:'SG',Ávila:'AV'}],
 ['Aragón','#d9694f',{Huesca:'HU',Zaragoza:'Z',Teruel:'TE'}],['Cataluña','#a8a24a',{Lérida:'L',Gerona:'GI',Barcelona:'B',Tarragona:'T'}],
 ['Levante y Baleares','#4fb8ae',{Castellón:'CS',Valencia:'V',Alicante:'A',Murcia:'MU',Baleares:'PM'}],
 ['Madrid y La Mancha','#a77bd1',{Madrid:'M',Guadalajara:'GU',Cuenca:'CU',Toledo:'TO','Ciudad Real':'CR',Albacete:'AB'}],['Extremadura','#d88ab0',{Cáceres:'CC',Badajoz:'BA'}],
 ['Andalucía','#e07b8a',{Huelva:'H',Sevilla:'SE',Córdoba:'CO',Jaén:'J',Cádiz:'CA',Málaga:'MA',Granada:'GR',Almería:'AL'}],['Canarias, Ceuta y Melilla','#8c93a8',{Tenerife:'TF','Las Palmas':'GC','Ceuta y Melilla':'CE ML'}]];
const names=[],reg=[],regs=[],K={};RG.forEach(([name,color,T],r)=>{regs.push({name,color});Object.entries(T).forEach(([k,c])=>{c.split(' ').forEach(z=>K['ES-'+z]=names.length);names.push(k);reg.push(r);});});const N=names.length,lab=new Int16Array(n).fill(-1),bg=new Int16Array(n).fill(-1);
const po=f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
rd('vec10.geojson').forEach(f=>{if(f.properties.ADM0_A3==='ESP')return;po(f).forEach(P=>{const c=P[0];let a=0,b=0;c.forEach(q=>{a+=q[0];b+=q[1];});a/=c.length;b/=c.length;if(a<-12||a>12||b<20||b>55)return;fill(bg,P,0,main);});});
let usado=0;rd('es10.geojson').forEach(f=>{const iso=f.properties.iso_3166_2,t=K[iso];if(t==null)throw 'sin sitio '+iso;usado++;po(f).forEach(P=>fill(lab,P,t,/TF|GC/.test(iso)?can:main));});
{const C=X.comps(n,gw,i=>lab[i]>=0),ce=K['ES-CE'];for(let i=0;i<n;i++)if(lab[i]>=0&&lab[i]!==ce&&C.size[C.c[i]]<20)lab[i]=-1;}
// rendijas entre provincias, y mar del recuadro limpio
{for(let it=0;it<2;it++){const o=lab.slice();for(let i=gw;i<n-gw;i++)if(o[i]<0){const v=[o[i-1],o[i+1],o[i-gw],o[i+gw]].filter(z=>z>=0);if(v.length>=3)lab[i]=v[0];}}}
for(let i=0;i<n;i++){const x=(i%gw)/G,y=Math.floor(i/gw)/G;if(lab[i]>=0||(x<BOX[2]+4&&y>BOX[1]-4))bg[i]=-1;}
const M=X.traceGrid(lab,gw,gh,N,.35,3),ix=k=>{const i=names.indexOf(k);if(i<0)throw k;return i;};
const r1=v=>Math.round(v*10)/10,BG=X.traceGrid(bg,gw,gh,1,.6),back=BG.rings[0].map(ring=>{let s='',f=true;ring.forEach(k=>{const a=k>=0?BG.arcs[k].p:BG.arcs[-k-1].p.slice().reverse();a.forEach((p,i)=>{if(i===0&&!f)return;s+=(f?'M':'L')+r1(p[0])+' '+r1(p[1]);f=false;});});return s+'Z';}).join('');
const mel=main(-2.94,35.29).map(v=>Math.round(v/G));M.cen[ix('Ceuta y Melilla')]=[mel[0],mel[1]-2,10];M.cen.forEach(c=>c[2]=Math.min(12,Math.max(9.5,c[2])));
const has=(a,b)=>M.adj.some(([p,q])=>(p===a&&q===b)||(p===b&&q===a)),sea=[];
[['Baleares','Valencia'],['Baleares','Barcelona'],['Tenerife','Las Palmas'],['Las Palmas','Huelva'],['Las Palmas','Cádiz'],['Ceuta y Melilla','Cádiz'],['Ceuta y Melilla','Almería']].forEach(([a,b])=>{a=ix(a);b=ix(b);if(!has(a,b))sea.push({a,b,p:X.seaLink(M,a,b).p});});
{const l=sea.find(l=>l.a===ix('Ceuta y Melilla')&&l.b===ix('Almería'));l.p=[mel[0]+6,mel[1]-10,M.cen[ix('Almería')][0]-8,M.cen[ix('Almería')][1]+16];}
const RL=[[[-8,42.9],[-6,43.05],[-4.5,43.1],[-3,43]],[[-1.7,43.1],[0,42.7],[1.5,42.5],[2.8,42.4]],[[-7,40.3],[-5.3,40.35],[-4,40.8],[-3.2,41.2]],[[-3,42],[-2,41.8],[-1.5,40.6],[-.7,40.3]],[[-5.5,36.8],[-4,37],[-3,37.1],[-2.2,37.3],[-1.6,38]],[[-6.5,38],[-5,38.3],[-3.5,38.4]],[[-6.5,42.4],[-6.8,42]]],ridge=RL.map(l=>l.map(p=>main(...p).map(v=>Math.round(v/G))));
{const T={Vizcaya:[540,49,8.5],Guipúzcoa:[577,60,8.5],Álava:[557,79,8.5],'La Coruña':[268,54,11.5],Pontevedra:[272,96,10.5]};Object.keys(T).forEach(k=>M.cen[ix(k)]=T[k]);}
const LB={'Ceuta y Melilla':[13,2,'s',8,1],Vizcaya:[-4,-13,'m',7.4,1],Guipúzcoa:[4,-13,'s',7.4,1],Álava:[0,15.5,'m',7.4]};
const out={lb:names.map(k=>LB[k]||0),tr:1,back,box:BOX,names,reg,regs,cen:M.cen,adj:M.adj,sea,rings:M.rings,ridge,arcs:M.arcs.map(a=>{const o=[a.a,a.b];let x=0,y=0;a.p.forEach(p=>{const U=Math.round(p[0]*10),V=Math.round(p[1]*10);o.push(U-x,V-y);x=U;y=V;});return o;})};
const js='/* Generado por herramientas/espana.js con datos de Natural Earth (dominio público). No editar a mano. */\nconst SPAIN='+JSON.stringify(out)+';\n';fs.writeFileSync(path.join(__dirname,'../src/juego/espana.js'),js);
console.log(usado,'provincias →',N,'territorios',Math.round(js.length/1024)+'KB');names.forEach((k,i)=>console.log(k,M.cen[i].join(','),Math.round(M.area[i]),'→',M.adj.filter(a=>a.includes(i)).map(a=>names[a[0]===i?a[1]:a[0]]).join(', ')));
