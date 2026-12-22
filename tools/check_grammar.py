import sys,json,collections,re
bad=0
for f in sys.argv[1:]:
    d=json.load(open(f,encoding='utf-8'));ids=[r['id'] for r in d]
    if len(set(ids))!=len(ids):print('id doppelt');bad+=1
    if 'ß' in open(f,encoding='utf-8').read():print('ß gefunden');bad+=1
    for r in d:
        def e(m):
            global bad;bad+=1;print(f,'Regel',r['id'],m)
        for k in('level','rule','form','ex','err','tip','q'):
            if not r.get(k):e('fehlt '+k)
        if not 3<=len(r['ex'])<=4:e('ex')
        if any(not r['err'].get(k) for k in('wrong','right','why')):e('err')
        c=collections.Counter(q['t'] for q in r['q'])
        if c!={'gap':3,'error':1,'order':1,'rewrite':1}:e(dict(c))
        for q in r['q']:
            if not q.get('x'):e('x fehlt')
            if q['t']=='gap':
                if q['s'].count('___')!=1 or len(set(q['o']))!=4:e(q)
            if q['t']=='error':
                if len(re.findall(r'(?<!\w)'+re.escape(q['w'])+r'(?!\w)',q['s']))!=1 or not q.get('c'):e(q)
            if q['t']=='order' and not 4<=len(q['p'])<=9:e(q)
            if q['t']=='rewrite' and not(q.get('i') and q.get('a')):e(q)
    print(f,len(d),'Regeln')
print('OK' if not bad else f'{bad} Fehler')
