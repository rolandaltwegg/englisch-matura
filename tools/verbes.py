"""content/fr/verbes.txt -> Formen je Zeit. Zeiten: pr imp pc fut con sub ps. Verb: [Infinitiv, Deutsch, Stufe, {Zeit: [6 Formen, null = gibt es nicht]}]"""
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
HA={'avoir':'ai as a avons avez ont','être':'suis es est sommes êtes sont'}
def verbs():
    for l in open(R+'/content/fr/verbes.txt',encoding='utf-8'):
        if l[0]=='#' or not l.strip(): continue
        p=l.rstrip('\n').split('|');inf,de,lv,aux,pp,pr,fu,ps=p[:8];pr=pr.split();only=pr[0]=='-'
        cut=lambda f:[x if x!='-' else None for x in f]
        if only: st={'falloir':'fall','pleuvoir':'pleuv'}[inf]
        else: st=pr[3][:-3]
        if inf=='être': st='ét'
        soft={'ge':('ge','g'),'ç':('ç','c')};k=next((x for x in soft if st.endswith(x)),None);a,b=(st,st) if not k or inf in('être',) else (st,st[:-len(k)]+soft[k][1])
        imp=[a+'ais',a+'ais',a+'ait',b+'ions',b+'iez',a+'aient']
        if len(p)>8: sub=p[8].split()
        else: s=pr[5][:-3];sub=[s+'e',s+'es',s+'e',imp[3],imp[4],s+'ent']
        F={'pr':pr,'imp':imp,'pc':[f'{h} {pp}'+('s' if aux=='être' and i>2 and pp[-1]!='s' else '') for i,h in enumerate(HA[aux].split())],'fut':[fu+e for e in 'ai as a ons ez ont'.split()],'con':[fu+e for e in 'ais ais ait ions iez aient'.split()],'sub':sub,'ps':['-','-',ps.split()[0],'-','-',ps.split()[1]]}
        if only: F={t:[x if i==2 else '-' for i,x in enumerate(f)] for t,f in F.items()}
        yield [inf,de,int(lv),{t:cut(f) for t,f in F.items()}]
if __name__=='__main__':
    for v in verbs(): print(v)
