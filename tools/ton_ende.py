#!/usr/bin/env python3
"""Kontrolliert und bereinigt das Ende der Einzelwort-Aufnahmen: Nach dem Wort darf nichts vom Folgesatz mitklingen,
aus dem es geschnitten wurde.   ton_ende.py            prüft alle Pakete audio/w*.bin (Fehlercode 1, wenn etwas übrig ist)"""
import json,os,subprocess,sys
import numpy as np
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');LEISE=-58
def pegel(x): n=len(x)//240; return 20*np.log10(np.sqrt((x[:n*240].reshape(n,240)**2).mean(1))+1e-5)   # je 10 ms bei 24 kHz
def hoeren(b): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','mp3','-i','-','-f','f32le','-ar','24000','-ac','1','-'],input=b,capture_output=True,check=True).stdout,'<f4')
def schluss(e):   # Beginn und Länge des letzten Geräuschs, Länge der Pause davor, Stille danach
    on=np.where(e>LEISE)[0];z=a=int(on[-1])
    while a>0 and e[a-1]>LEISE: a-=1
    g=a
    while g>0 and e[g-1]<=LEISE: g-=1
    return a,z-a+1,a-g,len(e)-1-z
def rest(e):   # Anfang des nächsten Wortes: bricht in digitale Stille ab, statt auszuklingen, oder die Pause wird ganz am Schluss wieder lauter
    a,n,_,s=schluss(e);z=e[a+n:]
    return s<9 and (z<=-88).any() and (z>-88).sum()<5 or len(z)>1 and e[-1]>max(z[:-1].min()+8,-75)
def kappen(b):   # MP3 mit festen 96-Byte-Rahmen (24 kHz, 32 kbit/s) in der Pause enden lassen, ohne neu zu kodieren; None = keine klare Pause
    e=pegel(hoeren(b));a,n,g,_=schluss(e)
    if g<4 or n>8 or len(b)%96: return None
    for k in range(a*240//576,(a-g+2)*240//576,-1):
        c=b[:k*96];f=pegel(hoeren(c))
        if (f[a-g+1:]<=LEISE).all() and f[-2:].max()<f[a-g:].min()+8: return c   # auch kein leiser Anstieg ganz am Schluss
    return None
def schnitt(x,von,bis):   # leiseste Stelle zwischen Wortende und Folgesatz; None, wenn dort keine Pause ist
    p=pegel(x[von:bis]*.11/np.sqrt(np.mean(x**2)));m=np.convolve(p,np.ones(3)/3,'valid')
    if not len(m) or m.min()>-60: return None
    i=j=int(m.argmin())
    while j+1<len(m) and m[j+1]<-58: j+=1
    return von+(max(i,j-1)+1)*240   # Pause fast ganz behalten, damit das Wort ruhig ausklingt
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    J=[]
    for f in('audio','fr/audio'):
        for p,v in json.load(open(f'{R}/data/{f}.json')).items():
            if p[0]=='w': B=open(f'{R}/{v["f"]}','rb').read();J+=[(p,i,B[o:o+l]) for i,(o,l) in v['n'].items()]
    J=[j for j in J if j[2][1]&8==0 and j[2][2]>>2&3==1]   # nur 24 kHz: die Stimme, deren Wörter aus Sätzen geschnitten sind
    with ThreadPoolExecutor(4) as X: bad=[(p,i) for (p,i,_),r in zip(J,X.map(lambda j:rest(pegel(hoeren(j[2]))),J)) if r]
    print(len(J),'geschnittene Wörter geprüft,',len(bad),'mit Rest am Ende',bad[:20]);sys.exit(bool(bad))
