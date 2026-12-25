#!/usr/bin/env python3
"""Genera recursos/*.mp3: música propia en tres capas (misma duración, se suman según la tensión) y efectos.
Muestras CC0 (dominio público): VSCO 2 Community Edition (Versilian Studios) y paquetes de Kenney, rubberduck, rpg y starninjas.
Uso: python3 herramientas/sonidos.py <carpeta con VSCO-2-CE y atomcut-library>"""
import sys,os,re,glob,subprocess,tempfile,random
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
SRC=sys.argv[1];VS=os.path.join(SRC,'VSCO-2-CE');AT=os.path.join(SRC,'atomcut-library/packs')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../recursos');os.makedirs(OUT,exist_ok=True)
R=44100;random.seed(7);np.random.seed(7);cache={}
def load(p):
    if p in cache:return cache[p]
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(R),'-'],capture_output=True,check=True).stdout
    a=np.frombuffer(raw,np.float32).reshape(-1,2).copy();m=np.abs(a).max(1);i=int(np.argmax(m>m.max()*.03));a=a[max(0,i-60):];cache[p]=a;return a
PC={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def bank(d,v):
    B={}
    for f in glob.glob(os.path.join(VS,d,'*.wav')):
        m=re.search(r'_([A-G]#?)(-?\d)_(v\d)',os.path.basename(f))
        if m and m[3]==v:B.setdefault(12*(int(m[2])+2)+PC[m[1]],[]).append(f)
    return {k:sorted(x) for k,x in B.items()}
def pitch(a,r):
    n=len(a);i=np.arange(0,n-1,r);j=i.astype(int);f=(i-j)[:,None].astype(np.float32);return a[j]*(1-f)+a[j+1]*f
def note(B,m,dur,g,att=.01,rel=.25,pan=0):
    k=min(B,key=lambda x:abs(x-m));a=pitch(load(random.choice(B[k])),2**((m-k)/12));n=int((dur+rel)*R)
    if len(a)<n:  # alarga la nota mezclando su parte estable consigo misma
        s,e=int(len(a)*.35),int(len(a)*.75);x=min(8000,(e-s)//3)
        while len(a)<n:
            seg=a[s:e].copy();w=np.linspace(0,1,x)[:,None];head=a[:e].copy();head[-x:]=head[-x:]*(1-w)+seg[:x]*w;a=np.concatenate([head,seg[x:],a[e:]]) if len(head)+len(seg)-x>=n else np.concatenate([head,seg[x:]]);e=len(head)+len(seg)-x;s=e-len(seg)
    a=a[:n].copy();rn=min(int(rel*R),n);a[-rn:]*=np.linspace(1,0,rn)[:,None]**1.5;an=int(att*R);a[:an]*=np.linspace(0,1,an)[:,None]
    rms=np.sqrt((a[:int(max(.2,min(dur,1.5))*R)]**2).mean())+1e-6
    return a*(g*.1/rms)*np.array([min(1,1-pan),min(1,1+pan)],np.float32)
BPM=84;BEAT=60/BPM;BARS=16;L=round(BARS*4*BEAT*R)
class Mix:
    def __init__(s):s.b=np.zeros((L+12*R,2),np.float32)
    def add(s,t,a):
        i=int(t*R)%L;a=a[:len(s.b)-i];s.b[i:i+len(a)]+=a
    def out(s,wet):
        n=int(2.2*R);ir=(np.random.randn(n,2)*np.exp(-np.arange(n)/(R*.5))[:,None]).astype(np.float32);ir=sosfilt(butter(2,3800,output='sos',fs=R),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
        w=np.stack([fftconvolve(s.b[:,c],ir[:,c]) for c in (0,1)],1)*wet;y=np.zeros((L*2+R*20,2));y[:len(s.b)]+=s.b;y[:len(w)]+=w
        o=np.zeros((L,2));  # la cola se dobla sobre el principio: bucle sin corte
        for i in range(0,len(y),L):
            q=y[i:i+L];o[:len(q)]+=q
        return o
bar=lambda b,q=0:(b*4+q)*BEAT
D,F,G,A,Bb,C='D F G A Bb C'.split()
ROOT={'Dm':38,'Bb':34,'Gm':31,'A':33,'F':29,'C':36}
CH={'Dm':[57,62,65],'Bb':[58,62,65],'Gm':[55,58,62],'A':[57,61,64],'F':[57,60,65],'C':[55,60,64]}
PR=['Dm','Dm','Bb','F','Gm','Dm','A','A','Dm','F','C','Gm','Bb','Gm','A','A']
vc=bank('Strings/Cello Section/susvib','v1');va=bank('Strings/Viola Section/susvib','v1');vn=bank('Strings/Violin Section/susVib','v1');cb=bank('Strings/Solo Contrabass/SusVib','v1')
vcs=bank('Strings/Cello Section/spic','v2');vns=bank('Strings/Violin Section/Spic','v2');hn=bank('Brass/F Horn/sus','v2');tb=bank('Brass/Tenor Trombone/sus','v2');tp=bank('Brass/Trumpet/sus','v3')
P1=os.path.join(VS,'VSCO 1 Percussion');dr=lambda p,g:load(os.path.join(P1,p))*g
def timp(m,v,g):  # el timbal más cercano en altura
    best=None
    for i in range(1,6):
        f=os.path.join(VS,f'Percussion/Timpani/Timpani{i}_Hit_v{v}_rr1_Sum.wav')
        if not os.path.exists(f):continue
        a=load(f)[int(.05*R):int(1.2*R)].mean(1);S=np.abs(np.fft.rfft(a*np.hanning(len(a)),R*4));fr=np.arange(len(S))/4;ok=(fr>60)&(fr<240);p=69+12*np.log2(fr[ok][np.argmax(S[ok])]/440)
        if best is None or abs(p-m)<abs(best[0]-m):best=(p,f)
    a=pitch(load(best[1]),2**((m-best[0])/12));return a/np.abs(a).max()*g
# --- capa 1: calma ---
c=Mix()
for b,h in enumerate(PR):
    c.add(bar(b),note(cb,ROOT[h] if ROOT[h]>=30 else ROOT[h]+12,4*BEAT,.75,.12,.6));c.add(bar(b),note(vc,ROOT[h]+12,4*BEAT,.7,.15,.6,-.2))
    for i,m in enumerate(CH[h]):c.add(bar(b),note(va if i<2 else vn,m,4*BEAT,.42,.25,.7,.25 if i%2 else -.1))
MEL=[(0,0,62,3),(0,3,65,1),(1,0,69,4),(2,0,70,2),(2,2,69,1),(2,3,65,1),(3,0,67,2),(3,2,65,2),(4,0,67,3),(4,3,70,1),(5,0,69,4),(6,0,64,2),(6,2,67,2),(7,0,69,4),(8,0,74,3),(8,3,72,1),(9,0,69,4),(10,0,72,3),(10,3,70,1),(11,0,67,4),(12,0,70,2),(12,2,74,2),(13,0,70,2),(13,2,67,2),(14,0,69,4),(15,0,61,4)]
for b,q,m,d in MEL:c.add(bar(b,q),note(hn,m-(12 if b<8 else 12),d*BEAT*.96,.8,.05,.35,.15))
for b in (0,4,8,12):c.add(bar(b),timp(ROOT[PR[b]]+(12 if ROOT[PR[b]]<38 else 0),1,.16))
# --- capa 2: marcha ---
d=Mix()
for b,h in enumerate(PR):
    r=ROOT[h]+12
    for q,m in enumerate([0,0,7,0,12,0,7,0]):d.add(bar(b,q/2),note(vcs,r+m if r+m>=36 else r+m+12,.3,.95 if q%4==0 else .6,.002,.12,-.15))
    d.add(bar(b),dr('drums/bass/bdrum_f_1.wav',1.0));d.add(bar(b,2.5),dr('drums/bass/bdrum_mp_1.wav',1.0))
    for q,s,g in [(0,'f_1',.5),(1,'p_1',.7),(1.5,'p_2',.7),(2,'mp_1',.7),(3,'p_3',.7),(3.25,'p_4',.7),(3.5,'mp_1',.55),(3.75,'p_1',.7)]:d.add(bar(b,q),dr(f'drums/snare/drum3_marching/snare3_{s}.wav',g*.55))
    t=ROOT[h]+(12 if ROOT[h]<38 else 0);d.add(bar(b),timp(t,3,.34));d.add(bar(b,3),timp(t,1,.2))
    if b%4==3:
        for q in (2,2.5,3,3.5):d.add(bar(b,q),timp(t,3,.2+q*.05))
# --- capa 3: asalto final ---
e=Mix()
for b,h in enumerate(PR):
    for i,m in enumerate(CH[h]):e.add(bar(b),note(tb,m-12 if i else ROOT[h]+12,1.4*BEAT,.75,.01,.2,-.2+.2*i));e.add(bar(b,2.5),note(tb,m-12 if i else ROOT[h]+12,1.2*BEAT,.7,.01,.2,-.2+.2*i))
    for q in range(16):
        m=CH[h][[0,1,2,1][q%4]]+12;e.add(bar(b,q/4),note(vns,m,.16,.55 if q%4 else .8,.002,.1,.3))
    e.add(bar(b),dr('drums/bass/bdrum_fff_1.wav',.8));e.add(bar(b,1.5),dr('drums/tenor/tenor_lower/tenor_ff_1.wav',.4));e.add(bar(b,3),dr('drums/tenor/tenor_lower/tenor_ff_2.wav',.4));e.add(bar(b,3.5),dr('drums/tenor/tenor_higher/tenorH_ff_1.wav',.4))
    if b%4==0:e.add(bar(b),dr('varMetal/Cymbals/clash/crash_hit_ff_loose.wav',.35))
for b,q,m,dd in MEL:e.add(bar(b,q),note(tp,m,dd*BEAT*.92,.85,.01,.25,.1))
def save(n,a,br,peak=.89):
    a=np.asarray(a,np.float32)
    if n in('m1','m2','m3'):a=np.concatenate([a,a[:int(.4*R)]])  # sobra un trozo repetido: el bucle se cierra igual aunque el navegador añada silencio al principio
    mx=np.abs(a).max();a=np.tanh(a/mx*1.35)/np.tanh(1.35)*peak
    f=tempfile.mktemp('.wav');wavfile.write(f,R,(a*32767).astype(np.int16));o=os.path.join(OUT,n+'.mp3');subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-c:a','libmp3lame','-b:a',{'48k':'80k','56k':'96k','64k':'112k'}[br],'-ar','44100','-map_metadata','-1',o],check=True);os.remove(f);print(n,round(len(a)/R,2),'s',os.path.getsize(o)//1024,'KB')
save('m1',c.out(.35),'56k');save('m2',d.out(.22),'64k');save('m3',e.out(.25),'64k')
# --- efectos ---
def fx(n,parts,dur,wet=.0,br='56k',peak=.89):
    b=np.zeros((int(dur*R),2),np.float32)
    for t,a in parts:
        i=int(t*R);a=a[:len(b)-i];b[i:i+len(a)]+=a
    if wet:
        k=int(1.6*R);ir=(np.random.randn(k,2)*np.exp(-np.arange(k)/(R*.35))[:,None]);ir=sosfilt(butter(2,2600,output='sos',fs=R),ir,axis=0);ir/=np.sqrt((ir**2).sum(0));b=b+np.stack([fftconvolve(b[:,q],ir[:,q])[:len(b)] for q in (0,1)],1)*wet
    k=int(.12*R);b[-k:]*=np.linspace(1,0,k)[:,None];save(n,b,br,peak)
at=lambda p,g=1:(lambda a:a/np.abs(a).max()*g)(load(os.path.join(AT,p)))
pk=lambda p,g=1:(lambda a:a/np.abs(a).max()*g)(load(os.path.join(P1,p)))
CN='opengameart-25-cc0-bang-firework-sfx/audio/'
fx('boom1',[(0,at(CN+'cannon-02.m4a')),(0,pk('drums/bass/bdrum_fff_1.wav',.7))],2.2,.35)
fx('boom2',[(0,at(CN+'cannon-01.m4a')),(.02,pk('drums/bass/bdrum_fff_2.wav',.7))],2.0,.35)
for i,k in enumerate((10,24,7),1):fx(f'dice{i}',[(0,at(f'opengameart-2-dice-roll-29-throws/audio/dice-{k}.m4a'))],1.15,0,'48k')
fx('land',[(0,at('kenney-casino-audio/audio/chips-stack-4.m4a'))],.25,0,'48k',.6)
fx('clash',[(0,at('opengameart-20-sword-sound-effects-attacks-and-clashes/audio/sword-clash-3.m4a'))],1.0,.15,'48k',.7)
fx('turn',[(0,note(hn,62,.18,1.2,.01,.12)),(.22,note(hn,69,.7,1.3,.01,.5))],1.5,.35,'48k',.7)
fx('good',[(0,pk('drums/snare/drum3_marching/snare3_f_1.wav',.5)),(0,note(tp,69,.14,1,.005,.08)),(.16,note(tp,69,.1,1,.005,.06)),(.28,note(tp,74,.55,1.2,.005,.4)),(.28,note(tb,62,.55,.9,.005,.4))],1.4,.3,'48k',.75)
fx('bad',[(0,note(tb,50,.5,1,.01,.3)),(0,note(tb,56,.5,.8,.01,.3)),(0,timp(38,3,.5))],1.4,.3,'48k',.75)
fx('ko',[(0,pk('varMetal/Gong/gong_hit_ff.wav',.9)),(0,pk('drums/bass/bdrum_fff_1.wav',.8)),(0,note(tb,38,1.3,1,.01,.8))],4.0,.2,'56k')
fx('roll',[(0,at('kenney-casino-audio/audio/dice-shake-2.m4a',.5)),(0,pk('drums/snare/drum2/snare2_nosnare_roll_ff_1.wav',.5))],2.2,.2,'48k',.7)
W=[(0,62,.2),(.24,62,.1),(.38,62,.1),(.52,66,.42),(1.0,69,.42),(1.48,74,.3),(1.84,69,.22),(2.12,74,1.9)]
fx('win',[(t,note(tp,m,d_,1.1,.005,.25,.1)) for t,m,d_ in W]+[(t,note(tb,m-12,d_,.9,.005,.25,-.2)) for t,m,d_ in W]+[(2.12,note(hn,66,1.9,1,.01,.6)),(2.12,pk('varMetal/Cymbals/clash/crash_hit_fff_loose.wav',.6)),(2.12,timp(38,3,.7)),(0,timp(38,3,.5)),(1.0,timp(45,3,.5)),(2.12,pk('drums/bass/bdrum_fff_1.wav',.8))],5.2,.4,'64k')
