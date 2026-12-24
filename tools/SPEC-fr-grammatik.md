# Grammatik Französisch: Format
Wie SPEC-grammar.md, mit diesen Abweichungen. Ziel: deutschsprachige Schweizer Kandidatin, Schweizerische Maturitätsprüfung, B1 bis C1.
- Regeln und Stufen: tools/rules-fr.txt (id|Bereich|level|Titel). Datei content/fr/g<Teil>.json.
- Der französische Text steht im Feld "en" ("ex":[{"en":"französischer Satz","de":"…"}]).
- Erklärungen auf Deutsch (ss statt ß), Fachbegriffe französisch mit kurzer deutscher Erklärung, Anführung mit «…».
- gap: Leere Option als "–". Achtung Elision: Lücke so setzen, dass Apostroph und Anfangsbuchstabe die Lösung nicht verraten und jede Option formal einsetzbar ist, ausser die Form ist selbst das Thema. Bindestriche und Apostrophe gehören in die Option.
- error: w muss im Satz genau einmal als ganzes Wort vorkommen. Bei Elision w inklusive Apostroph wählen («l'homme»).
- order: Teile werden mit Leerschlag verbunden. Darum nie an einem Apostroph oder Bindestrich trennen («qu'il», «donne-le-moi» bleiben ein Teil). Frei verschiebbare Zeit- und Ortsangaben meiden oder alle Reihenfolgen in alt nennen.
- rewrite: Akzente müssen stimmen, Satzzeichen, Bindestriche und Gross/Klein sind egal. Bei Angleichung, die vom Geschlecht der sprechenden Person abhängt, beide Formen in a nennen.
- Schriftsprache: ne bei der Verneinung nie weglassen. Rechtschreibung klassisch (connaître, goût), nicht die Reform von 1990.
Prüfen: python3 tools/check_grammar.py content/fr/gX.json. Danach jede Aufgabe selbst lösen und auf Mehrdeutigkeit, Angleichung und Akzente prüfen.
