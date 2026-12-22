# Grammatik: Format
Für eine deutschsprachige Schweizer Kandidatin (Schweizerische Maturitätsprüfung, Englisch, erweitertes Niveau, B1 bis C1). Britisches Englisch, Erklärungen auf Deutsch (ss statt ß), klar und knapp, wie eine sehr gute Lehrperson, Anrede vermeiden oder «du».
Datei content/g<Teil>.json: Array, pro Regel (Nummer = id aus der Liste):
{"id":1,"level":1|2|3,
 "rule":"Erklärung, 2 bis 5 Sätze. Wann und wie bildet man es?",
 "form":"Bauplan, kurz, z. B. have/has + 3. Form",
 "ex":[{"en":"…","de":"…"} x3 bis 4],
 "err":{"wrong":"…","right":"…","why":"… (typischer Fehler Deutschsprachiger)"},
 "tip":"Merkhilfe, 1 Satz",
 "q":[ 6 Aufgaben ]}
Aufgaben, pro Regel genau: 3x gap, 1x error, 1x order, 1x rewrite.
- gap: {"t":"gap","s":"She ___ here since 2019.","h":"live","o":["has lived","lives","lived","is living"],"x":"Begründung auf Deutsch, 1 Satz"}
  o[0] ist die richtige Lösung, 3 klar FALSCHE Ablenker (App mischt). Genau eine Lücke ___. Nur EINE Option darf im Satz grammatisch und sinngemäss möglich sein; sorgfältig prüfen, Kontext ergänzen, wenn nötig. h optional (Verb/Stichwort in Klammern). Leere Option (kein Artikel) als "–".
- error: {"t":"error","s":"I live here since 2019.","w":"live","c":"have lived","x":"…"}  Satz enthält genau einen Fehler; w = falsches Wort oder Wortgruppe exakt wie im Satz (kommt nur einmal vor), c = Ersatz, sodass der Satz dann korrekt ist. Fehlt ein Wort, w so wählen, dass das Nachbarwort ersetzt wird. Fehler muss als FALSCH gelten, nicht nur als stilistisch schwächer.
- order: {"t":"order","p":["I","have","known","him","for years"],"alt":["weitere korrekte Reihenfolge als ganzer Satz"],"x":"…"}  p = richtige Reihenfolge, 5 bis 8 Teile, ohne Satzpunkt; erstes Wort nur gross, wenn es Eigenname oder I ist. alt nur, wenn andere Reihenfolgen auch richtig sind (dann ALLE nennen); besser Sätze mit eindeutiger Reihenfolge.
- rewrite: {"t":"rewrite","s":"Ausgangssatz","i":"Anweisung auf Deutsch, z. B. Beginne mit «The letter».","a":["The letter was written by Tom.","weitere Varianten"],"x":"…"}  Kurz halten (max. 12 Wörter Lösung), Anweisung so eng, dass praktisch nur die Lösungen in a möglich sind. App ignoriert Gross/Klein, Satzzeichen und gleicht Kurzformen (don't = do not) ab.
Jede Aufgabe muss genau diese Regel prüfen. Sätze abwechslungsreich, interessant, teils mit Bezug zu Literatur, Gesellschaft, Alltag. Keine Schablonen per Skript, nichts aus Lehrbüchern kopieren.
Prüfen: python3 tools/check_grammar.py content/gX.json  (bis «OK»). Danach jede gap- und error-Aufgabe nochmals selbst lösen und auf Mehrdeutigkeit prüfen.
