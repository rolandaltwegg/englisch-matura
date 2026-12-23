# Englisch für die Matura

Lern-App fürs iPad (Web-App, offline nutzbar): 3000 Wörter und 96 Grammatikregeln mit 576 Aufgaben zur Vorbereitung
auf die Englischprüfung der Schweizerischen Maturitätsprüfung, erweitertes Niveau.

## Auf dem iPad installieren
1. Adresse der App in **Safari** öffnen (mit Internet).
2. **Teilen**, dann **Zum Home-Bildschirm**.
3. Die App immer über das neue Symbol starten. Der Lernstand liegt nur auf diesem Gerät; unter «Plan» lässt sich eine Sicherung erstellen.

## Personen und Anmeldung
Jede Person meldet sich mit Name und Passwort an und hat auf dem Gerät ihren eigenen Lernstand, eigene Stapel und einen eigenen Tagesplan. Nach 30 Minuten Pause ist eine neue Anmeldung nötig. Die Namen stehen nur auf dem Gerät, nicht in diesem Repository. Geräte gleichen sich nicht ab.

Das Passwort ordnet Lernstände zu, es schützt keine Daten: Alles liegt unverschlüsselt im Speicher des Browsers, und «Passwort vergessen?» setzt ohne weitere Prüfung ein neues. Gespeichert ist vom Passwort nur ein Prüfwert (PBKDF2), in der Sicherungsdatei steht es nicht.

## Business und Banking
Unter Plan lässt sich je Person ein Zusatzwortschatz mit 397 Einträgen in vier Themen zuschalten (`content/x13.txt` bis `x16.txt`). Er zählt nicht zu den 3000 Matura-Wörtern und ist zu Beginn ausgeschaltet.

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
python3 tools/check_words.py content/w*.txt content/x*.txt && python3 tools/check_grammar.py content/g*.json && python3 tools/build.py && node tools/test.js
```

`node tools/person-test.js <Ordner>` prüft Anmeldung, Trennung der Personen und den Zusatzwortschatz. `node tools/e2e.js <Ordner>` spielt die App im Browser durch (braucht Playwright). Ein Eintrag behält seinen Lernstand, solange Wortart und englische Form gleich bleiben.

## Aufnahmen
Alle Wörter und Beispielsätze sind als Tondateien dabei (`audio/`, britische Computerstimme [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0).
Die App lädt sie beim ersten Start in den Gerätespeicher. Nach Änderungen an Wörtern oder Sätzen zuerst `tools/audio.py gen`, dann `tools/audio.py pack` und nochmals `tools/build.py` ausführen
(Anleitung im Kopf der Datei). `node tools/sound-test.js` prüft das Abspielen.

Schrift: Figtree (SIL Open Font License), Symbole: Lucide (ISC-Lizenz), siehe `fonts/LICENSE.txt`.
