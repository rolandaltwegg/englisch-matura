#!/usr/bin/env python3
"""Übernimmt ausgewählte Lucide-Symbole (ISC-Lizenz) in icons.js. Aufruf: ui-icons.py <Ordner lucide-static/icons>"""
import re,sys,json
N='house book-open pencil-ruler shuffle calendar-days users heart soup briefcase landmark smartphone leaf globe feather message-circle puzzle link text-cursor-input copy-check keyboard ear zap flame layers target handshake piggy-bank chart-line'.split()
o={}
for n in N:
    s=open(f'{sys.argv[1]}/{n}.svg',encoding='utf-8').read();o[n]=re.sub(r'\s+',' ',re.search(r'<svg[^>]*>(.*)</svg>',s,re.S)[1]).strip()
open('icons.js','w',encoding='utf-8').write('// Symbole: Lucide (lucide.dev), ISC-Lizenz, siehe fonts/LICENSE.txt\nconst ICONS = '+json.dumps(o,indent=1)+';\nconst icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;\n')
