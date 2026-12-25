#!/usr/bin/env python3
"""Erzeugt die Tondateien aus data/words.json mit Kokoro-82M (Apache 2.0), britische Stimme.
  pip install kokoro-onnx soundfile faster-whisper onnx ; ffmpeg muss vorhanden sein
  audio.py prep <Modellordner>                                 legt im Modell die Lautdauern frei (einmalig)
  audio.py gen  <Modellordner> <Zwischenordner> <Teil/Teile> <Whisperordner>
                                                               fehlende oder geänderte Stücke als MP3, Wörter mit Hörkontrolle
                                                               (log-*.jsonl: q = 1 heisst richtig verstanden)
  audio.py pack <Zwischenordner>                               Pakete audio/*.bin und data/audio.json
  (danach ton_ende.py: hört kein Wort mit einem Rest des Folgesatzes auf?)
  audio.py ipa                                                 Lautschrift aller Texte zeigen
Modellordner: kokoro-v1.0.onnx, voices-v1.0.bin (huggingface.co/fastrtc/kokoro-onnx)
Whisperordner: huggingface.co/Systran/faster-whisper-small.en"""
import json,re,sys,os,hashlib,subprocess,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ton_ende import schnitt,rest,pegel
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
VOICE='bf_emma';TEST=('w:test','Can you hear me? This is your English voice.')
O='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
Z='_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n):
    if n<20:return O[n]
    if n<100:return Z[n//10]+('-'+O[n%10] if n%10 else '')
    if n<1000:return O[n//100]+' hundred'+(' and '+num(n%100) if n%100 else '')
    return num(n//1000)+' thousand'+((' ' if n%1000>=100 else ' and ')+num(n%1000) if n%1000 else '')
def year(m):
    a,b=int(m[1][:2]),int(m[1][2:]);s=num(a)+' '+('hundred' if b==0 else 'oh '+O[b] if b<10 else num(b))
    return re.sub('y$','ies',s) if m[2] else s
ORD={'1':'first','11':'eleventh'}
def spoken(t):
    t=re.sub(r'[{}“”"«»]','',t).replace('’',"'")
    t=re.sub(r"\bsb's\b","somebody's",t);t=re.sub(r'\bsb\b','somebody',t);t=re.sub(r'\bsth\b','something',t)
    t=re.sub(r'£(\d+) (book|fine)\b',lambda m:num(int(m[1]))+'-pound '+m[2],t)
    t=re.sub(r'£([\d,]+\d)',lambda m:num(int(m[1].replace(',','')))+' pounds',t)
    t=re.sub(r'\b(\d+) (January|May|November)\b',lambda m:f'the {ORD[m[1]]} of {m[2]}',t)
    t=re.sub(r'\bAD 79','A D seventy-nine',t).replace('8.15','eight fifteen').replace('7 p.m.','seven p m.')
    t=t.replace('ABAB CDCD EFEF GG','A B A B, C D C D, E F E F, G G')
    t=re.sub(r'\b(1[0-9]\d\d|20\d\d)(s?)\b',year,t)
    t=re.sub(r'\b\d{1,3}(?:,\d{3})+\b|(?<![\d.])\b\d+\b(?!\.\d|D)',lambda m:num(int(m[0].replace(',',''))),t)
    return t if re.search(r'[.!?]$',t) else t+'.'
# Eigennamen: überall dieselbe Aussprache
NAMES={'excerpt':'ˈɛksɜːpt','terraced':'tˈɛɹəst','savoury':'sˈeɪvəɹi','coursework':'kˈɔːswɜːk','Achebe':'ətʃˈeɪbeɪ','Chinua':'tʃˈɪnuːə','Eyre':'ˈɛː','Gutenberg':'ɡˈuːtənbɜːɡ','Hus':'hˈʊs','Icarus':'ˈɪkəɹəs','Kyoto':'kiˈəʊtəʊ','Maldives':'mˈɔːldiːvz','Pompeii':'pɒmpˈeɪ','Rembrandt':'ɹˈɛmbɹant','Tutankhamun':'tˌuːtənkˈɑːmən','Wilde':'wˈaɪld','Lucerne':'luːsˈɜːn','Fukushima':'fˌuːkuːʃˈiːmə','Lisa':'lˈiːzə'}
# Gleich geschrieben, anders gesprochen: (Textstelle, falsch, richtig). «=» am Anfang: der ganze Eintrag.
FIX=[('=articulate','ɑːtˈɪkjʊlˌeɪt','ɑːtˈɪkjʊlət'),('was articulate','ɑːtˈɪkjʊlˌeɪt','ɑːtˈɪkjʊlət'),('=to overdraw','ˈəʊvədɹˌɔː','ˌəʊvədɹˈɔː'),('not to overdraw','ˈəʊvədɹˌɔː','ˌəʊvədɹˈɔː'),('no longer use','jˈuːs','jˈuːz'),('FINMA is','fˈɪnməɹ','fˈɪnmə'),
('=to insult','ˈɪnsʌlt','ɪnsˈʌlt'),('=row','ɹˈəʊ','ɹˈaʊ'),('=to have a row','ɹˈəʊ','ɹˈaʊ'),('huge row last','ɹˈəʊ','ɹˈaʊ'),('had a row last','ɹˈəʊ','ɹˈaʊ'),
('=content','kˈɒntɛnt','kəntˈɛnt'),('=elaborate','ɪlˈabəɹˌeɪt','ɪlˈabəɹət'),('elaborate metaphors','ɪlˈabəɹˌeɪt','ɪlˈabəɹət'),("devil's advocate",'ˈadvəkˌeɪt','ˈadvəkət'),
('to read twenty','ɹˈɛd','ɹˈiːd'),('partner read','ɹˈiːd','ɹˈɛd'),('I read the paragraph','ɹˈiːd','ɹˈɛd'),('I read an','ɹˈiːd','ɹˈɛd'),('page read','ɹˈiːd','ɹˈɛd'),('I read in','ɹˈiːd','ɹˈɛd'),('poet read','ɹˈiːd','ɹˈɛd'),('teacher read','ɹˈiːd','ɹˈɛd'),('I read it','ɹˈiːd','ɹˈɛd'),
('grandparents live','lˈaɪv','lˈɪv'),('animals live','lˈaɪv','lˈɪv'),('women live','lˈaɪv','lˈɪv'),('governments use','jˈuːs','jˈuːz'),('Teenagers use','jˈuːs','jˈuːz'),('suspect arson','sˈʌspɛkt','səspˈɛkt')]
used=set();tok=None
def ph(t):
    global tok
    if not tok:
        from kokoro_onnx.tokenizer import Tokenizer
        tok=Tokenizer()
    p=tok.phonemize(t,'en-gb-x-rp').replace('æ','a').replace('ɐ','ə')
    p=re.sub(r'(?<=[^aeɔˈˌ\W])ɪ(?=[ ,.;:!?]|$)','i',p)            # happy, city
    return p
def fin(p):                                                       # Schreibweise, mit der das Modell trainiert ist
    for a,b in [('eə','ɛː'),('iə','ɪə'),('əʊ','Q'),('eɪ','A'),('aɪ','I'),('aʊ','W'),('ɔɪ','Y'),('dʒ','ʤ'),('tʃ','ʧ'),('x','k')]: p=p.replace(a,b)
    return p
def ipa(text):
    t=spoken(text);p=ph(t)
    for n,r in NAMES.items():
        if re.search(rf'\b{n}\b',t):
            w=ph(n);assert w in p,(t,n,w,p);p=p.replace(w,r);used.add(n)
    for f in FIX:
        if (t==f[0][1:]+'.') if f[0][0]=='=' else f[0] in t: assert f[1] in p,(t,f,p);p=p.replace(f[1],f[2],1);used.add(f[0])
    return t,fin(p)
def items():
    yield (*TEST,'w0')
    for w in json.load(open(R+'/data/words.json',encoding='utf-8')):
        yield 'w:'+w[0],w[2],f'w{w[7]}'
        yield 's:'+w[0],w[5].replace('{','').replace('}',''),f's{w[7]}'
# Einzelwörter spricht das Modell nur mitten im Text sauber (allein hängt es Laute an). Darum: Vorspann + Wort + Nachspann,
# herausgeschnitten nach den Lautdauern des Modells. Jede Fassung wird abgehört; die erste, die richtig klingt, zählt.
LEAD='Here is the next word.'
TRY=[('Please repeat it.',.7),('Have you got it?',.7),('Please repeat it.',.62),('Say it again.',.7),('Have you got it?',.8),('Say it again.',.6),
  ('',.9,'Here is one more.'),('Have you got it?',.7,'Here is one more.'),('Please repeat it.',.7,'Listen to me.'),('Please repeat it.',.55,'Here is one more.'),('',.9),('',.8),
  ('Now you.',.7,'Here is one more.'),('Now you.',.7),('Have you got it?',.55,'Here is one more.'),('Please repeat it.',.7,'Here is one more.'),('',.9,'Try this one.')]
def word(K,voice,p,post,sp,lead=LEAD):
    import numpy as np
    A,B,C=[K.tokenizer.tokenize(q) for q in(ipa(lead)[1]+' ',p,post and ' '+ipa(post)[1])];T=[0,*A,*B,*C,0]
    x,d=K.sess.run(None,{'tokens':np.array([T]),'style':voice[len(T)-3],'speed':np.array([sp],'float32')})
    d=d.ravel();c=np.concatenate([[0],np.cumsum(d)])*len(x)/d.sum();i=1+len(A);j=i+len(B)
    e=schnitt(x,int(c[j-1])-1200,int(c[j+1])) if post else int(c[j]-2400)   # in der Pause enden, sonst klingt der Anfang des Nachspanns mit
    if not e: return None
    y=x[max(0,int(c[i])-(2000 if p[0]=='ʃ' else 1200)):e].copy();y[-700:]*=np.linspace(1,0,700);y[:240]*=np.linspace(0,1,240);return y
def hear(M,x):
    import numpy as np
    q=-len(x)%3;X=np.fft.rfft(np.pad(x,(0,q)));m=(len(x)+q)*2//3;y=(np.fft.irfft(X[:m//2+1],m)*2/3).astype('float32');z=np.zeros(4800,'float32')
    g,_=M.transcribe(np.concatenate([z,y,z]),language='en',beam_size=1,temperature=0,condition_on_previous_text=False,without_timestamps=True,max_new_tokens=24)
    return ' '.join(s.text for s in g).strip()
def near(t,p,h):                                                  # 1 = gleiche Schreibung oder gleiche Lautung
    import difflib
    n=lambda s:re.sub(r'[^a-z0-9]','',s.lower())
    if n(t)==n(h): return 1
    if not n(h): return 0
    m=lambda s:re.sub(r'[ˈˌː.,!? ]','',s)
    try: return difflib.SequenceMatcher(None,m(p),m(ipa(h.strip(' .!?,').lower()+'.')[1])).ratio()
    except Exception: return .1
def key(k,p): return hashlib.sha1(f'{VOICE}|{"w3" if k[0]=="w" else k[0]}|{p}'.encode()).hexdigest()[:16]
def main(a):
    if a[0]=='ipa':
        for k,t,_ in items(): print(k,*ipa(t),sep=' | ')
        miss=[x for x in [*NAMES,*[f[0] for f in FIX]] if x not in used];print('Unbenutzte Regeln:',miss,file=sys.stderr);return
    if a[0]=='prep':
        import onnx
        m=onnx.load(a[1]+'/kokoro-v1.0.onnx');m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0',onnx.TensorProto.FLOAT,None))
        onnx.save(m,a[1]+'/kokoro-dur.onnx');return
    if a[0]=='gen':
        import numpy as np,onnxruntime as o
        from kokoro_onnx import Kokoro
        so=o.SessionOptions();so.intra_op_num_threads=1
        K=Kokoro.from_session(o.InferenceSession(a[1]+'/kokoro-dur.onnx',so),a[1]+'/voices-v1.0.bin')
        i,n=map(int,a[3].split('/'));os.makedirs(a[2],exist_ok=True)
        from faster_whisper import WhisperModel
        M=WhisperModel(a[4],device='cpu',compute_type='int8',cpu_threads=1);V=K.get_voice_style(VOICE);log=open(f'{a[2]}/log-{i}.jsonl','a')
        for j,(k,t,_) in enumerate(items()):
            if (j+1)//2%n!=i: continue
            p=ipa(t)[1];f=f'{a[2]}/{key(k,p)}.mp3'
            if os.path.exists(f): continue
            if k[0]=='w':
                sr=24000;best=-1;H=[];x=None
                for v in TRY:
                    y=word(K,V,p,*v)
                    if y is None: continue
                    h=hear(M,y);q=near(ipa(t)[0],p,h);H.append(h)
                    if q>best: best,x=q,y
                    if q==1: break
                assert x is not None,t+': keine Fassung mit klarer Pause'
                log.write(json.dumps({'t':t,'p':p,'q':round(best,2),'h':H},ensure_ascii=False)+'\n');log.flush()
            else: x,sr=K.create(p,voice=VOICE,speed=.95,is_phonemes=True)
            on=np.where(np.abs(x)>.008*max(np.abs(x).max(),.01))[0];x=x[max(0,on[0]-480):on[-1]+1900]
            r=np.sqrt(np.mean(x[np.abs(x)>.02*np.abs(x).max()]**2));x=x*min(.11/r,.95/np.abs(x).max())
            x[-600:]*=np.linspace(1,0,min(600,len(x)));x=np.concatenate([np.zeros(720,x.dtype),x,np.zeros(1200,x.dtype)])
            subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-write_xing','0','-id3v2_version','0','-map_metadata','-1',f+'.t.mp3'],input=x.astype('<f4').tobytes(),check=True)
            os.replace(f+'.t.mp3',f)
        return
    if a[0]=='pack':
        P={}
        for k,t,p in items():
            b=open(f'{a[1]}/{key(k,ipa(t)[1])}.mp3','rb').read();q=P.setdefault(p,[b'',{}]);q[1][k[2:]]=[len(q[0]),len(b)];q[0]+=b
        os.makedirs(R+'/audio',exist_ok=True);old={f for f in glob.glob(R+'/audio/*.bin') if os.path.basename(f)[1]!='f'};idx={}   # ohne die französischen Pakete
        for p,(b,n) in P.items():
            f=f'audio/{p}-{hashlib.sha1(b).hexdigest()[:8]}.bin';open(f'{R}/{f}','wb').write(b);old.discard(f'{R}/{f}');idx[p]={'f':f,'n':n}
        for f in old: os.remove(f)
        json.dump(idx,open(R+'/data/audio.json','w'),separators=(',',':'))
        print(len(idx),'Pakete,',sum(len(b) for b,_ in P.values())//1000,'kB')
main(sys.argv[1:])
