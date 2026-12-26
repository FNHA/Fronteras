#!/usr/bin/env python3
"""Graba al corresponsal de guerra (recursos/v_*.mp3) a partir de src/juego/frases.json, con sonido de radio antigua.
Voz: Piper es_ES davefx (castellano). Graba varias tomas y se queda con la que mejor entiende un reconocedor de voz (Whisper, opcional).
Uso: python3 herramientas/voz.py <carpeta del modelo> [carpeta sherpa-onnx-whisper-base]   (pip install "sherpa-onnx<2" numpy)"""
import sys,os,json,subprocess,glob,numpy as np,sherpa_onnx as so
D=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));O=os.path.join(H,'../recursos')
m=glob.glob(D+'/*.onnx')[0]
t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=m,tokens=D+'/tokens.txt',data_dir=D+'/espeak-ng-data',noise_scale=.62,noise_scale_w=.8,length_scale=1.1),num_threads=2)))
F=json.load(open(os.path.join(H,'../src/juego/frases.json'),encoding='utf-8'));R=44100;rg=np.random.default_rng(5)
for f in glob.glob(O+'/v_*.mp3'):os.remove(f)
W=None
if len(sys.argv)>2:
    w=sys.argv[2]+'/base-';W=so.OfflineRecognizer.from_whisper(encoder=w+'encoder.int8.onnx',decoder=w+'decoder.int8.onnx',tokens=w+'tokens.txt',language='es',task='transcribe',num_threads=1)
import re
pal=lambda q:re.sub(r'[^a-záéíóúñ ]','',q.lower()).split()
def nota(f,tx):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout,np.float32);q=W.create_stream();q.accept_waveform(16000,a);W.decode_stream(q);A,B=pal(tx),pal(q.result.text);return sum(z in B for z in A)/len(A)
def toma(k,tx,out):
    a=t.generate(tx,sid=0,speed=1.0);x=np.array(a.samples,np.float32);r=a.sample_rate
    n=int(len(x)*R/r);x=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x)
    # clic y soplido de radio al abrir y cerrar el micrófono
    pre,post=int(.24*R),int(.22*R);y=np.zeros(pre+n+post);y[pre:pre+n]=x/np.abs(x).max()*.8
    h=rg.normal(0,1,len(y));e=np.full(len(y),.006);e[:pre]=.05*np.sin(np.linspace(0,np.pi,pre));e[-post:]=.055*np.linspace(1,0,post)**1.4;y+=h*e
    y[int(.01*R):int(.013*R)]+=.35;c=pre+n;y[c:c+120]-=.3
    fl='highpass=f=230,lowpass=f=5200,equalizer=f=2100:t=q:w=1:g=3,acompressor=threshold=-20dB:ratio=4:attack=4:release=90,asoftclip=type=tanh:threshold=.8,loudnorm=I=-16:TP=-1.5'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af',fl,'-ar','32000','-ac','1','-b:a','48k',out],input=y.astype(np.float32).tobytes(),check=True)
for k,tx in F.items():
    fin=os.path.join(O,'v_'+k+'.mp3');best=-1
    for i in range(8 if W else 1):
        tmp='/tmp/toma.mp3';toma(k,tx,tmp);v=nota(tmp,tx) if W else 1
        if v>best:best=v;os.replace(tmp,fin)
        if v==1:break
    print(f'{best:.2f}',k)
print(len(F),'frases')
