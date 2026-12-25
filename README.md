# Englisch und Französisch für die Matura

Lern-App fürs iPad (Web-App, offline nutzbar): je Sprache 3000 Wörter und 96 Grammatikregeln mit 576 Aufgaben zur Vorbereitung
auf die Sprachprüfungen der Schweizerischen Maturitätsprüfung, erweitertes Niveau.

## Auf dem iPad installieren
1. Adresse der App in **Safari** öffnen (mit Internet).
2. **Teilen**, dann **Zum Home-Bildschirm**.
3. Die App immer über das neue Symbol starten. Unter «Plan» lässt sich zusätzlich eine Sicherungsdatei erstellen.

## Personen, Anmeldung und Abgleich
Jede Person meldet sich mit Name und Passwort an und hat auf jedem Gerät ihren aktuellen Lernstand. Ohne Internet lernt man weiter, der Abgleich folgt bei der nächsten Verbindung. Haben zwei Geräte gleichzeitig etwas geändert, werden die Stände zusammengeführt (`L.join` in `logic.js`). Nach 30 Minuten Pause ist eine neue Anmeldung nötig. Neue Konten und vergessene Passwörter brauchen den Familiencode.

Der gemeinsame Speicher ist ein Supabase-Projekt (Zürich), eingerichtet mit `db/schema.sql`, die Adresse steht in `sync-config.js`. Die App erreicht nur die Funktionen `lern_*`, nicht die Tabellen. Passwörter und Familiencode sind nur als bcrypt-Prüfwert gespeichert, nach 8 falschen Versuchen ist ein Konto 10 Minuten gesperrt. `lern.daily` hält je Person den Stand der letzten 14 Tage. Auf dem Gerät selbst liegt der Lernstand unverschlüsselt.

## Nur Verben

Einzelne Konten (`NV` in `app.js`, Anfang der Kontonummer) haben auf der Übersicht den Schalter «Nur Verben». Er gilt für beide Sprachen: Wörter, Karten, Spiele und Stichproben zeigen dann nur Verben und Wendungen mit Verb, Grammatik kommt nicht in die tägliche Einheit. Der übrige Lernstand ruht und bleibt erhalten. Test: `tools/verben-test.js`, Aufruf wie `person-test.js`.

## Business und Banking
Unter Plan lässt sich je Person ein Zusatzwortschatz mit 397 Einträgen in vier Themen zuschalten (`content/x13.txt` bis `x16.txt`). Er zählt nicht zu den 3000 Matura-Wörtern und ist zu Beginn ausgeschaltet.

## Französisch
Auf der Übersicht wählt man Englisch oder Französisch. Die App merkt sich die Wahl je Person und Gerät. Der französische Lernstand liegt im selben Konto unter `fr`, mit eigenen Wörtern, Karten, Statistik und Tagesplan. Umfang wie Englisch: 3000 Wörter (`content/fr/w*.txt`), 70 Basiswörter (`base.txt`), 96 Regeln (`g*.json`, Katalog `tools/rules-fr.txt`). Format: `tools/SPEC-fr.md` und `tools/SPEC-fr-grammatik.md`, Prüfung `tools/check_words_fr.py` und `tools/check_grammar.py`.
Der Verbtrainer im Bereich Grammatik fragt Verbformen in sieben Zeiten ab (`content/fr/verbes.txt`, Formen aus `tools/verbes.py`, abgeglichen mit der Bibliothek verbecc). Fällige Formen kommen in die tägliche Einheit; der Stand liegt unter `vb`.
Beim Schreiben zählen Artikel und Akzente. Fehlt der Artikel, ein Akzent oder ein Teil der Wendung, gibt es einen Hinweis und einen zweiten Versuch. Ein falsches Geschlecht ist ein Fehler.
Aufnahmen: `tools/audio_fr.py` (gen, fix, alt, check, pack), Stimme Piper `fr_FR-siwis-medium`, trainiert mit dem Datensatz SIWIS der Universität Edinburgh (CC BY 4.0) und Hi-Fi TTS (CC BY 4.0). Prüfung: `node tools/fr-test.js <Ordner>`, wie `person-test.js`.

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

`db/local.sh <leerer Ordner>` startet eine lokale Testdatenbank, `node tools/person-test.js <Ordner>` prüft damit Anmeldung und Abgleich zwischen zwei Geräten. `node tools/e2e.js <Ordner>` spielt die App im Browser durch (braucht Playwright). Ein Eintrag behält seinen Lernstand, solange Wortart und englische Form gleich bleiben.

## Aufnahmen
Alle Wörter und Beispielsätze sind als Tondateien dabei (`audio/`, britische Computerstimme [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0).
Die App lädt sie beim ersten Start in den Gerätespeicher. Nach Änderungen an Wörtern oder Sätzen zuerst `tools/audio.py gen`, dann `tools/audio.py pack` und nochmals `tools/build.py` ausführen
(Anleitung im Kopf der Datei). `node tools/sound-test.js` prüft das Abspielen. `python3 tools/ton_ende.py` prüft, dass kein Einzelwort mit einem Rest des Folgesatzes aufhört.

Schrift: Figtree (SIL Open Font License), Symbole: Lucide (ISC-Lizenz), siehe `fonts/LICENSE.txt`.
