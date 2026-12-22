# Englisch für die Matura

Lern-App fürs iPad (Web-App, offline nutzbar): 3000 Wörter und 96 Grammatikregeln mit 576 Aufgaben zur Vorbereitung
auf die Englischprüfung der Schweizerischen Maturitätsprüfung, erweitertes Niveau.

## Auf dem iPad installieren
1. Adresse der App in **Safari** öffnen (mit Internet).
2. **Teilen**, dann **Zum Home-Bildschirm**.
3. Die App immer über das neue Symbol starten. Der Lernstand liegt nur auf diesem Gerät; unter «Plan» lässt sich eine Sicherung erstellen.

## So lernt die App
- «Abgefragt» = mindestens einmal beantwortet. «Sitzt» = an drei verschiedenen Tagen richtig.
- Wiederholung nach 1, 3, 7, 16, 35 und 60 Tagen. Nach einem Fehler geht es zwei Stufen zurück und das Wort kommt am nächsten Tag wieder.
- Eine neue Regel gilt als bestanden, wenn höchstens eine von vier Aufgaben falsch ist.

## Grundlage
Die [SBFI-Richtlinien ab 1.10.2026](https://www.sbfi.admin.ch/de/schweizerische-maturitaetspruefung) verlangen «Kenntnis des Grundwortschatzes» und der grundlegenden
Regeln, nennen aber weder Wörterliste noch Regelkatalog. Auswahl, Umfang, Stufen (B1 bis C1), Sätze und Aufgaben sind eigens für diese App
mit KI-Unterstützung erstellt und keine amtliche Vorgabe.

## Inhalte ändern
Quellen in `content/`, Format in `tools/SPEC-*.md`. Danach:

```bash
python3 tools/check_words.py content/w*.txt && python3 tools/check_grammar.py content/g*.json && python3 tools/build.py && node tools/test.js
```

`node tools/e2e.js <Ordner>` spielt die App im Browser durch (braucht Playwright). Ein Eintrag behält seinen Lernstand, solange Wortart und englische Form gleich bleiben.

Schrift: Figtree (SIL Open Font License), Symbole: Lucide (ISC-Lizenz), siehe `fonts/LICENSE.txt`.
