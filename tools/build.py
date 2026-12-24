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
# Französisch: content/fr/wNN.txt, base.txt, g*.json -> data/fr/*.json. Die Aufnahmen macht tools/audio_fr.py.
os.makedirs('data/fr',exist_ok=True);fr=[];fid=set();seen={}
def add(w,t,pre):
    w['id']=pre+wid(w);w['t']=t;k=re.sub(r"^(une?|les?|la|des|l')\s*|\s*\([mf]\)$",'',w['en'].lower())+'|'+w['pos']
    if k in seen: print('Französisch doppelt:',w['en'],'Thema',seen[k],'und',t);return
    seen[k]=t;assert w['id'] not in fid,w;fid.add(w['id']);fr.append(w)
if os.path.exists('content/fr/base.txt'):
    for w in read('content/fr/base.txt'): add(w,0,'b_f')
# Doppelte zwischen Themen: Thema 1 ist schon veröffentlicht und behält alles, sonst gewinnt das Thema mit dem kleinsten Vorrat. Je Thema höchstens 250.
fkey=lambda w:(lambda s:s if ' ' in s else s+'|'+w['pos'])(re.sub(r"^(une?|les?|la|des) |^l'|\s*\([mf]\)$",'',w['en'].lower()))
FR={t:list(read(f'content/fr/w{t:02d}.txt')) for t in range(1,13) if os.path.exists(f'content/fr/w{t:02d}.txt')}
kb={fkey(w) for w in read('content/fr/base.txt')} if os.path.exists('content/fr/base.txt') else set()
wo=collections.defaultdict(set);fa={t:len(v) for t,v in FR.items()}
for t,v in FR.items():
    for w in v: wo[fkey(w)].add(t)
fown={}
for k,ts in wo.items():
    fown[k]=0 if k in kb and 1 not in ts else 1 if 1 in ts else min(ts,key=lambda t:(fa[t],t))
    for t in ts:
        if t!=fown[k]: fa[t]-=1
for _ in range(20):   # ausgleichen, bis kein Thema unnötig knapp ist
    for k,ts in sorted(wo.items()):
        o=fown[k];b=min(ts,key=lambda t:(fa[t],t))
        if o>1 and fa[b]<fa[o]-1: fown[k]=b;fa[b]+=1;fa[o]-=1
for t,v in FR.items():
    c={}
    for w in v:
        if fown[fkey(w)]==t: c.setdefault(fkey(w),w)
    c=list(c.values());voll=len(c)
    while len(c)>250:
        cnt=collections.Counter(w['lv'] for w in c);lv=max(cnt,key=lambda l:cnt[l]/250-{1:.25,2:.5,3:.25}[l]);c.pop(max((i for i,w in enumerate(c) if w['lv']==lv),key=lambda i:(not c[i]['n'],i)))
    print('Französisch Thema',t,'verfügbar',voll,'davon',len(c))
    for w in sorted(c,key=lambda w:(w['lv'],wid(w))): add(w,t,'f')
fr_=[l.strip().split('|') for l in open('tools/rules-fr.txt',encoding='utf-8')]
fG={r['id']:r for f in sorted(glob.glob('content/fr/g*.json')) for r in json.load(open(f,encoding='utf-8'))}
# französische Zeichensetzung: geschütztes Leerzeichen vor ? ! ; : und in «  »
ty=lambda s:re.sub(r'\s*»','\u00a0»',re.sub(r'«\s*','«\u00a0',re.sub(r'(?<=[\w»…)])\s*([?!;]|:(?=\s|$))','\u00a0\\1',s)))
for r in fG.values():
    for e in r['ex']: e['en']=ty(e['en'])
    for k in ('wrong','right'): r['err'][k]=ty(r['err'][k])
    for q in r['q']:
        if 's' in q: q['s']=ty(q['s'])
        if 'a' in q: q['a']=[ty(x) for x in q['a']]
fg=[dict(fG[int(i)],area=a,level=int(l),title=t) for i,a,l,t in fr_ if int(i) in fG]
import sys;sys.path.insert(0,'tools')
from verbes import verbs
dump(list(verbs()),'data/fr/verbs.json')
dump([row(w) for w in fr],'data/fr/words.json');dump(fg,'data/fr/grammar.json')
print('Französisch:',sum(w['t']>0 for w in fr),'Wörter,',sum(w['t']==0 for w in fr),'Basiswörter,',len(fg),'Regeln')
h=hashlib.sha1()
for f in ['index.html','style.css','icons.js','logic.js','fonts/figtree.woff2','icons/180.png','audio.js','sync-config.js','sync.js','app.js','data/words.json','data/grammar.json','data/audio.json','data/fr/words.json','data/fr/grammar.json','data/fr/audio.json','data/fr/verbs.json']: h.update(open(f,'rb').read())
s=open('sw.js',encoding='utf-8').read();s=re.sub(r"const V = '.*?'","const V = '"+h.hexdigest()[:10]+"'",s);open('sw.js','w',encoding='utf-8').write(s)
print(sum(w['t']<13 for w in out),'Wörter,',sum(w['t']>12 for w in out),'Business-Wörter,',len(base),'Basiswörter,',len(gr),'Regeln')
