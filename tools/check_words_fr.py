import sys,re,collections
bad=0
for f in sys.argv[1:]:
    seen=set();lv=collections.Counter();n=0
    for i,l in enumerate(open(f,encoding='utf-8'),1):
        l=l.rstrip('\n')
        if not l.strip(): continue
        p=[x.strip() for x in l.split('|')];n+=1;e=[]
        if len(p) not in(5,6): print(f,i,'Feldzahl',l);bad+=1;continue
        pos,fr,de,s,ex=p[:5]
        if pos not in('n','v','adj','adv','phr'):e.append('pos')
        if pos=='n':
            if not re.match(r"(une?|les?|la|des) |l'",fr):e.append('Artikel fehlt')
            if fr.startswith("l'") and not re.search(r'\((m|f)\)$',fr):e.append("l' ohne (m)/(f)")
        elif re.search(r'\(',fr):e.append('Klammer im Eintrag')
        if pos=='v' and not re.search(r'(er|ir|re|oir)\b',fr):e.append('Infinitiv?')
        if s not in('1','2','3'):e.append('stufe')
        if 'ß' in l:e.append('ß')
        if '’' in fr+ex:e.append('gerader Apostroph nötig')
        m=re.findall(r'\{([^{}]+)\}',ex)
        if len(m)!=1:e.append('Klammer')
        else:
            if not re.search(r'[.!?…](\s?»)?$',ex):e.append('Satzende')
            if re.match(r"(un|une|le|la|les|des) ",m[0]) and pos=='n':e.append('Artikel in Klammer')
            if len(re.findall(r'(?<!\w)'+re.escape(m[0])+r'(?!\w)',re.sub('[{}]',' ',ex)))!=1:e.append('Zielwort doppelt')
            if re.search(r'\w\{|\}\w',ex):e.append('Klammer mitten im Wort')
        w=len(ex.split())
        if not 5<=w<=20:e.append(f'Satzlänge {w}')
        if len(p)==6 and len(p[5])>110:e.append('Hinweis lang')
        if re.search(r'\s+(un|une|le|la) ',de.lower()):e.append('Deutsch?')
        k=(fr.lower(),pos)
        if k in seen:e.append('doppelt')
        seen.add(k);lv[s]+=1
        if e:print(f,i,', '.join(e),'→',l);bad+=1
    print(f,n,'Einträge, Stufen',dict(lv))
print('OK' if not bad else f'{bad} Fehler')
