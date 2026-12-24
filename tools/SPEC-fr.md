# Wortschatz Französisch: Format
Wie SPEC-words.md (6 Felder mit `|`, Stufen 25/50/25, eine Klammer {…} im Beispielsatz, Hinweis auf Deutsch), Dateien content/fr/wNN.txt. Abweichungen:
- Nomen immer mit Artikel: un/une, le/la bei Abstrakta, des bei reinen Mehrzahlwörtern. Bei l' das Geschlecht dazu: l'adolescence (f). Die Klammer im Satz enthält das Nomen ohne Artikel.
- Verben im Infinitiv, reflexive mit se oder s'. Adjektive männlich; unregelmässige weibliche Form im Hinweis.
- Verben mit fester Präposition als ganzer Eintrag (obéir à); der Satz enthält dann die Wendung am Stück im Infinitiv.
- Die erste deutsche Bedeutung passt zum Beispielsatz. Schweizer Rechtschreibung, kein ß.
Themen: siehe SPEC-words.md; 11 = Verben mit Präposition und Wendungen, 12 = Wortfamilien, Kollokationen, falsche Freunde (Deutsch und Englisch).
Prüfen: python3 tools/check_words_fr.py content/fr/wNN.txt (bis «OK»). 285 Einträge pro Thema.
Zusätzlich beachten:
- Der Satz muss den Kontext liefern, das Zielwort darf sonst im Satz nicht vorkommen. Keine Sätze, in denen man die Bedeutung nicht erkennt.
- Elision vor der Klammer ist erlaubt (l'{enfance}, d'{éduquer}). Die Klammer enthält nie den Artikel.
- Bei Verben mit wechselnder Form (konjugiert) steht die konjugierte Form in der Klammer, reflexive Verben im Satz entweder ganz im Infinitiv ({se taire}) oder nur mit Verbform ohne Pronomen vermeiden.
- Echtes, heutiges Französisch, Schriftsprache, klassische Rechtschreibung. Keine Übersetzungen aus dem Deutschen, keine Schablonen.
- Artikel und Geschlecht jedes Nomens doppelt prüfen, ebenso Angleichung und Akzente in den Sätzen, auch auf Grossbuchstaben (À, É).
