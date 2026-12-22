# Wortschatz: Format
App für eine deutschsprachige Schweizer Kandidatin (Schweizerische Maturitätsprüfung, Englisch, erweitertes Niveau, Ziel B2/C1).
Datei content/w<NN>.txt (NN = Themennummer), UTF-8, eine Zeile pro Eintrag, 5 oder 6 Felder mit `|`:
pos|english|deutsch|stufe|Beispielsatz mit {Zielform}|Hinweis (optional)
- pos: n, v, adj, adv, phr (phr = Phrasal verb, Wendung, Kollokation, Verknüpfer)
- english: Grundform, britische Schreibung. Verben mit "to " ("to blame"), Nomen ohne Artikel. Höchstens 5 Wörter.
- deutsch: 1 bis 3 treffende Bedeutungen, Komma getrennt, Schweizer Rechtschreibung (ss statt ß). Die ERSTE Bedeutung muss zum Beispielsatz passen. Nomen ohne Artikel, Grossschreibung korrekt.
- stufe: 1 = B1, 2 = B2, 3 = C1. Mischung pro Thema etwa 25 % / 50 % / 25 %. KEINE A1/A2-Wörter (house, happy, important, to buy ...), keine exotischen Raritäten.
- Beispielsatz: natürlich, idiomatisch, 6 bis 16 Wörter, Maturaniveau, eigenständig verständlich und so konkret, dass der Kontext das Wort nahelegt. Genau EINE Klammer {…}, die die Zielform am Stück enthält ("She {blamed} her brother for the accident."). Bei trennbaren Phrasal verbs einen ungetrennten Satz wählen. In der Klammer nur das Wort bzw. die Wendung selbst. Das Zielwort darf sonst im Satz nicht vorkommen. Sätze abwechslungsreich, nicht nach Schablone.
- Hinweis: nur wenn nützlich (false friend, Präposition, Verwechslung, Aussprache), auf Deutsch, max. 90 Zeichen. Bei etwa jedem 5. Eintrag.
- Keine Duplikate, keine zwei Einträge derselben Wortform mit gleicher Bedeutung. Nur Wörter, die klar zum Thema gehören, damit sich Themen nicht überschneiden.
- KEINE fremde Liste kopieren (Oxford, Cambridge usw.); selbst auswählen, Sätze selbst schreiben. Kein Skript, das Sätze aus Schablonen erzeugt.
- 285 Einträge pro Thema (ein Teil fällt beim Abgleich zwischen den Themen weg).
Beispiel: v|to resent|übel nehmen, sich ärgern über|3|He {resented} being told what to do by his younger sister.|resent + -ing
Prüfen: python3 tools/check_words.py content/wNN.txt  (bis «OK»)

# Themen
01 Menschen und Beziehungen (Familie, Freundschaft, Konflikt, Umgang, Lebensphasen, Aussehen)
02 Gefühle und Charakter (Emotionen, Charakterzüge, Stimmungen, Verhalten, Denken und Wollen)
03 Alltag, Wohnen, Gesundheit (Haushalt, Essen, Körper, Krankheit, Einkauf, Geld im Alltag, Bewegungen)
04 Schule, Arbeit, Zukunft (Lernen, Studium, Beruf, Bewerbung, Wirtschaft, Erfolg, Pläne)
05 Gesellschaft und Politik (Staat, Recht, Kriminalität, Migration, Gleichheit, Krieg, Protest)
06 Medien und Technik (Nachrichten, soziale Medien, Werbung, Internet, KI, Wissenschaft, Erfindungen)
07 Umwelt und Reisen (Klima, Natur, Landschaft, Tiere, Wetter, Verkehr, Tourismus)
08 Kultur, Geschichte, Identität (Epochen, Empire, Kolonialismus, Religion, Traditionen, Kunst, Musik, Sprache, Zugehörigkeit)
09 Literatur: Figuren, Stil, Motive (Erzähler, Handlung, Stilmittel, Gattungen, Epochen, Verben der Textanalyse, Figurenbeschreibung, Wirkung)
10 Meinung und Argumentation (Meinungsäusserung, Zustimmung, Abwägen, Verknüpfer, Ursache/Folge, Beispiele, Abschwächung, abstrakte Nomen und Verben für Aufsätze, Diskussion mündlich)
11 Phrasal verbs und Wendungen (nur Phrasal verbs und Idiome, thematisch gemischt)
12 Kollokationen, Wortfamilien, false friends (make/do/take/have-Kollokationen, Adjektiv+Präposition, Nomen+Präposition, Verb+Nomen; false friends wie eventually, actually, sensible; Ableitungen auf B2/C1; leicht verwechselte Paare wie affect/effect)
