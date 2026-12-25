#!/usr/bin/env python3
"""Französische Tondateien aus data/fr/words.json mit Piper, Stimme fr_FR-siwis-medium (Datensatz SIWIS, CC BY 4.0).
  audio_fr.py gen   <Stimme.onnx> <Zwischenordner> <Teil/Teile>    pip install piper-tts
  audio_fr.py check <Whisperordner> <Zwischenordner> <Teil/Teile> [w|s]  pip install faster-whisper ; meldet, was anders verstanden wurde
  audio_fr.py fix   <Stimme.onnx> <Zwischenordner> <Teil/Teile> <Whisperordner>  undeutliche Wörter: mehrere Fassungen, die beste gilt
                                                                   (braucht piper-tts und faster-whisper; fix-*.jsonl hält das Ergebnis fest)
  audio_fr.py alt   <Kokoro-Ordner> <Zwischenordner> <Teil/Teile> <Whisperordner>  hört alles ab und nimmt für undeutliche Stücke die Stimme
                                                                   ff_siwis von Kokoro (gleiche Sprecherin), wenn sie besser verstanden wird (pip install kokoro-onnx)
  audio_fr.py pack  <Zwischenordner>                               Pakete audio/*f*.bin und data/fr/audio.json
Stimme: huggingface.co/rhasspy/piper-voices ; Whisper: huggingface.co/Systran/faster-whisper-small"""
import json,re,sys,os,hashlib,subprocess,glob,difflib,unicodedata
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ton_ende import schnitt
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');VOICE='siwis-1'
# Aussprachehilfe: Wörter, die espeak falsch liest, in gleich klingender Schreibung
SAY={'ia':'i a','ue':'u-eux','bd':'bédé','iphone':'aïfaune','xiv':'quatorze','ii':'deux','iii':'trois','ive':'quatrième','xviiie':'dix-huitième','xixe':'dix-neuvième','xxe':'vingtième','elizabeth':'élisabeth','laid':'lait','indulgent':'indulgeant','compagnie':'compagni','polyvalent':'polyvalant','accumulent':'accumule','reculent':'recule','bronzer':'bronzé','fils':'fisse','dos':'dau',
 'thriller':'trileur','vikings':'vikingue','parking':'parkingue','camping':'campingue','ferry':'féri','curry':'curi','foot':'foute','football':'foutebol','gogh':'gogue','jury':'juri','kiev':'kièf','klee':'clé','mail':'mèle','méthane':'métane',
 'pull':'pule','pulls':'pule','spleen':'spline','stress':'stresse','waterloo':'ouaterlo','week':'ouic','end':'ène','wifi':'ouifi','york':'yorque','werth':'verte','schœlcher':'chelchère','everest':'éverèste','exupéry':'exupéri','bovary':'bovari','bizet':'bizé','dolly':'doli'}
def say(t): return re.sub(r"[A-Za-zÀ-ÿœŒ]+",lambda m:SAY.get(m[0].lower(),m[0]),re.sub(r'\bdes os\b','dé-zo',t))
def items():
    yield 'w:testf',"Vous m'entendez ? Voici votre voix française.",'wf0'
    for w in json.load(open(R+'/data/fr/words.json',encoding='utf-8')):
        t=re.sub(r'\s*\([^)]*\)','',w[2]);yield 'w:'+w[0],say(t),f'wf{w[7]}'
        yield 's:'+w[0],say(re.sub(r'[{}«»]','',w[5]).replace('  ',' ').strip()),f'sf{w[7]}'
def key(t): return hashlib.sha1(f'{VOICE}|{t}'.encode()).hexdigest()[:16]
def speak(v,t,ls,ns,nw):
    import numpy as np
    from piper import SynthesisConfig
    x=np.concatenate([q.audio_float_array for q in v.synthesize(t if t[-1] in '.!?' else t+'.',SynthesisConfig(length_scale=ls,noise_scale=ns,noise_w_scale=nw))])
    on=np.where(np.abs(x)>.008*np.abs(x).max())[0];x=x[max(0,on[0]-440):on[-1]+1750].copy()
    r=np.sqrt(np.mean(x[np.abs(x)>.02*np.abs(x).max()]**2));x=x*min(.11/r,.95/np.abs(x).max());m=min(550,len(x));x[-m:]*=np.linspace(1,0,m)
    return np.concatenate([np.zeros(660),x,np.zeros(1100)]).astype('<f4')
def save(x,sr,f):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-write_xing','0','-id3v2_version','0','-map_metadata','-1',f+'.t.mp3'],input=x.tobytes(),check=True);os.replace(f+'.t.mp3',f)
def plain(t): return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',t.lower().replace('œ','oe')))
def lautung(t):   # was im Französischen gleich klingt, gilt als gleich verstanden (polie = poli, admirez = admirer)
    t=unicodedata.normalize('NFC',t.lower());t=re.sub(r"[^a-zà-ÿœ ]",' ',t.replace("'",' ')).strip();o=[]
    for w in t.split(): w=re.sub(r'(er|ez|ées|ée|és)$','é',w) if len(w)>3 else w;w=re.sub(r'(?<=[iu])e$','',w);w=re.sub(r'(?<=..)[sx]$','',w);o.append(w)
    return plain(re.sub('^en ','un ',' '.join(o)))
def hear(M,f):
    import numpy as np
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ar','16000','-ac','1','-'],capture_output=True,check=True).stdout,'<f4')
    g,_=M.transcribe(x,language='fr',beam_size=1,temperature=0,condition_on_previous_text=False,without_timestamps=True,max_new_tokens=60);return ' '.join(z.text for z in g).strip()
def score(t,h): return max(difflib.SequenceMatcher(None,f(t),f(h)).ratio() for f in (plain,lautung))
KO=None
def kokoro(d,k,t):   # Einzelwörter mitten im Text gesprochen und nach den Lautdauern herausgeschnitten, wie in audio.py
    global KO
    import numpy as np,onnxruntime as o
    from kokoro_onnx import Kokoro
    if not KO: so=o.SessionOptions();so.intra_op_num_threads=1;KO=Kokoro.from_session(o.InferenceSession(d+'/kokoro-dur.onnx',so),d+'/voices-v1.0.bin')
    P=lambda s:KO.tokenizer.phonemize(s,'fr-fr');V=KO.get_voice_style('ff_siwis')
    def norm(x):
        on=np.where(np.abs(x)>.008*np.abs(x).max())[0];x=x[max(0,on[0]-480):on[-1]+1900].copy();r=np.sqrt(np.mean(x[np.abs(x)>.02*np.abs(x).max()]**2));x=x*min(.11/r,.95/np.abs(x).max());m=min(600,len(x));x[-m:]*=np.linspace(1,0,m);return np.concatenate([np.zeros(720),x,np.zeros(1200)]).astype('<f4')
    if k[0]=='s': yield norm(KO.create(P(t),voice='ff_siwis',speed=.92,is_phonemes=True)[0]);return
    for sp,lead,post in [(.75,'Voici le mot suivant.','Répétez, merci.'),(.65,'Voici le mot suivant.','Encore une fois.'),(.8,'Écoutez bien.','Répétez, merci.'),(.7,'Et maintenant, le mot suivant.','Très bien.')]:
        A,B,C=[KO.tokenizer.tokenize(q) for q in(P(lead)+' ',P(t+'.'),' '+P(post))];T=[0,*A,*B,*C,0]
        x,u=KO.sess.run(None,{'tokens':np.array([T]),'style':V[len(T)-3],'speed':np.array([sp],'float32')});u=u.ravel();c=np.concatenate([[0],np.cumsum(u)])*len(x)/u.sum();i=1+len(A);x=x.ravel();j=i+len(B);e=schnitt(x,int(c[j-1])-1200,int(c[j+1]))
        if e: yield norm(x[max(0,int(c[i])-1200):e])   # nur mit klarer Pause vor dem Folgesatz
def main(a):
    if a[0]=='pack':
        P={}
        for k,t,p in items(): b=open(f'{a[1]}/{key(t)}.mp3','rb').read();q=P.setdefault(p,[b'',{}]);q[1][k[2:]]=[len(q[0]),len(b)];q[0]+=b
        old=set(glob.glob(R+'/audio/?f*.bin'));idx={}
        for p,(b,n) in P.items():
            f=f'audio/{p}-{hashlib.sha1(b).hexdigest()[:8]}.bin';open(f'{R}/{f}','wb').write(b);old.discard(f'{R}/{f}');idx[p]={'f':f,'n':n}
        for f in old: os.remove(f)
        json.dump(idx,open(R+'/data/fr/audio.json','w'),separators=(',',':'));print(len(idx),'Pakete,',sum(len(b) for b,_ in P.values())//1000,'kB');return
    i,n=map(int,a[3].split('/'));todo=[x for j,x in enumerate(items()) if (j+1)//2%n==i and (len(a)<5 or a[0]!="check" or x[0][0]==a[4])]
    if a[0] in('gen','fix'):
        from piper import PiperVoice
        os.makedirs(a[2],exist_ok=True);v=PiperVoice.load(a[1]);sr=v.config.sample_rate
    if a[0] in('check','fix','alt'):
        from faster_whisper import WhisperModel
        M=WhisperModel(a[1] if a[0]=='check' else a[4],device='cpu',compute_type='int8',cpu_threads=1)
    for k,t,_ in todo:
        f=f'{a[2]}/{key(t)}.mp3'
        if a[0]=='gen' and not os.path.exists(f): save(speak(v,t,1.18 if k[0]=='w' else 1.08,.5,.6),sr,f)
        if a[0]=='check':
            h=hear(M,f);q=score(t,h)
            if q<1: print(f'{q:.2f} {k} {t} => {h}',flush=True)
        if a[0]=='alt':
            h=hear(M,f);best=q0=score(t,h);H=[h]
            if best>=.955: continue
            for x in kokoro(a[1],k,t):
                g=f+'.v.mp3';save(x,24000,g);h=hear(M,g);q=score(t,h);H.append(h)
                if q>best and (k[0]=='s' or q==1): best=q;os.replace(g,f)
                else: os.remove(g)
                if best==1: break
            print(json.dumps({'k':k,'t':t,'vor':round(q0,2),'q':round(best,2),'h':H},ensure_ascii=False),flush=True)
        if a[0]=='fix' and k[0]=='w':
            h=hear(M,f);best=q0=score(t,h);H=[h]
            if best==1: continue
            for ls,ns,nw in [(1.3,.3,.3),(1.1,.667,.8),(1.25,.667,.8),(1.4,.4,.5),(1.0,.5,.6),(1.2,.8,.9),(1.3,.6,.7),(1.15,.2,.2),(1.45,.667,.8),(1.05,.8,.8)]:
                g=f+'.v.mp3';save(speak(v,t,ls,ns,nw),sr,g);h=hear(M,g);q=score(t,h);H.append(h)
                if q>best: best=q;os.replace(g,f)
                else: os.remove(g)
                if best==1: break
            print(json.dumps({'t':t,'vor':round(q0,2),'q':round(best,2),'h':H},ensure_ascii=False),flush=True)
main(sys.argv[1:])
