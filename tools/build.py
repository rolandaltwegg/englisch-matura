#!/usr/bin/env python3
"""content/*.txt und content/g*.json -> data/words.json, data/grammar.json; setzt die Version im Service Worker."""
import json,re,hashlib,glob,collections,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
def read(f):
    for l in open(f,encoding='utf-8'):
        p=[x.strip() for x in l.rstrip('\n').split('|')]
        if len(p)>=5: yield dict(pos=p[0],en=p[1],de=p[2],lv=int(p[3]),ex=p[4],n=p[5] if len(p)>5 else '')
def wid(w): return hashlib.sha1((w['pos']+'|'+w['en'].lower()).encode()).hexdigest()[:7]
key=lambda w:re.sub(r'^to ','',w['en'].lower().replace('-',' '))+'|'+('phr' if ' ' in re.sub(r'^to ','',w['en']) else w['pos'])
drop={l.strip().lower() for l in open('content/drop.txt',encoding='utf-8') if l.strip()}  # zu leicht
raw={t:[w for w in read(f'content/w{t:02d}.txt') if w['en'].lower() not in drop] for t in range(1,13)}
# Doppelte zwischen Themen: der Eintrag bleibt im Thema mit dem kleinsten Vorrat
own={};avail={t:len(v) for t,v in raw.items()}
where=collections.defaultdict(list)
for t,v in raw.items():
    for w in v: where[key(w)].append(t)
for k,ts in where.items():
    u=sorted(set(ts),key=lambda t:avail[t]);own[k]=u[0]
    for t in u[1:]: avail[t]-=1
out=[];ids=set()
for t,v in raw.items():
    c=[];s=set()
    for w in v:
        if own[key(w)]==t and key(w) not in s: s.add(key(w));c.append(w)
    print('Thema',t,'verfügbar',len(c))
    # 250 behalten, Stufen etwa 25/50/25
    if len(c)>250:
        n=len(c)-250;cnt=collections.Counter(w['lv'] for w in c);want={1:.25,2:.5,3:.25}
        for _ in range(n):
            lv=max(cnt,key=lambda l:cnt[l]/250-want[l])
            i=max(i for i,w in enumerate(c) if w['lv']==lv and not w['n'] or i==0) or max(i for i,w in enumerate(c) if w['lv']==lv)
            cnt[lv]-=1;c.pop(i)
    for w in c:
        w['id']=wid(w);assert w['id'] not in ids,w;ids.add(w['id']);w['t']=t
        out.append(w)
out.sort(key=lambda w:(w['t'],w['lv'],w['id']))
# Zusatzwortschatz Business und Banking (Themen 13 bis 16): was gleichbedeutend schon vorkommt, fällt weg
have=collections.defaultdict(set);mean=lambda s:{x.strip().lower() for x in re.sub(r'\([^)]*\)','',s).split(',')};xkey=lambda w:re.sub(r'^to ','',w['en'].lower())
for w in out: have[xkey(w)]|=mean(w['de'])
weg=[]
for t in range(13,17):
    for w in read(f'content/x{t}.txt'):
        if have[xkey(w)]&mean(w['de']): weg.append(w['en']);continue
        have[xkey(w)]|=mean(w['de']);w['id']='z_'+wid(w);assert w['id'] not in ids,w;ids.add(w['id']);w['t']=t;out.append(w)
print('Business: schon vorhanden:',', '.join(weg))
base=[]
for w in read('content/base.txt'): w['id']='b_'+wid(w);w['t']=0;base.append(w)
rules=[l.strip().split('|') for l in open('tools/rules-num.txt',encoding='utf-8')]
G={r['id']:r for f in sorted(glob.glob('content/g*.json')) for r in json.load(open(f,encoding='utf-8'))}
gr=[]
for i,a,t in rules:
    if int(i) in G: gr.append(dict(G[int(i)],area=a,title=t))
    else: print('Regel fehlt',i)
row=lambda w:[w['id'],w['pos'],w['en'],w['de'],w['lv'],w['ex'],w['n'],w['t']]
def dump(o,f):open(f,'w',encoding='utf-8').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in o)+'\n]\n')
dump([row(w) for w in base+out],'data/words.json');dump(gr,'data/grammar.json')
h=hashlib.sha1()
for f in ['index.html','style.css','icons.js','logic.js','fonts/figtree.woff2','icons/180.png','audio.js','sync-config.js','sync.js','app.js','data/words.json','data/grammar.json','data/audio.json']: h.update(open(f,'rb').read())
s=open('sw.js',encoding='utf-8').read();s=re.sub(r"const V = '.*?'","const V = '"+h.hexdigest()[:10]+"'",s);open('sw.js','w',encoding='utf-8').write(s)
print(sum(w['t']<13 for w in out),'Wörter,',sum(w['t']>12 for w in out),'Business-Wörter,',len(base),'Basiswörter,',len(gr),'Regeln')
