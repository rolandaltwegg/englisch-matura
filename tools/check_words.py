import sys,re,collections
bad=0
for f in sys.argv[1:]:
    seen=set();lv=collections.Counter();n=0;starts=collections.Counter();notes=0
    for i,l in enumerate(open(f,encoding='utf-8'),1):
        l=l.rstrip('\n')
        if not l.strip(): continue
        p=[x.strip() for x in l.split('|')];n+=1;e=[]
        if len(p) not in(5,6): print(f,i,'Feldzahl',l);bad+=1;continue
        pos,en,de,s,ex=p[:5]
        if pos not in('n','v','adj','adv','phr'):e.append('pos')
        if pos=='v' and not en.startswith('to '):e.append('Verb ohne to')
        if len(en.split())>8:e.append('zu lang')
        if s not in '123' or not s:e.append('stufe')
        if 'ß' in l:e.append('ß')
        m=re.findall(r'\{([^{}]+)\}',ex)
        if len(m)!=1:e.append('Klammer')
        elif not re.search(r'[.!?][’\'"”]?$',ex):e.append('Satzende')
        w=len(ex.split())
        if not 5<=w<=20:e.append(f'Satzlänge {w}')
        if len(p)==6 and len(p[5])>110:e.append('Hinweis lang')
        k=(en.lower(),pos)
        if k in seen:e.append('doppelt')
        seen.add(k);lv[s]+=1;notes+=len(p)==6 and bool(p[5])
        if e:print(f,i,', '.join(e),'→',l);bad+=1
    print(f,n,'Einträge, Stufen',dict(lv),'Hinweise',notes)
print('OK' if not bad else f'{bad} Fehler')
