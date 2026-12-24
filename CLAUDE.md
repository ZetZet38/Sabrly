# Sabrly – Projektwissen für Claude

Lies diese Datei zuerst. Sie enthält alles, was eine neue Sitzung braucht, um an Sabrly weiterzuarbeiten.
**Am Ende jeder Sitzung:** diese Datei aktualisieren (neues Wissen eintragen, erledigte Punkte aus der offenen Liste streichen).

## Worum es geht

Sabrly ist Zeynels persönlicher Habit-Tracker mit Training, Läufen, Gebeten, Aufgaben, Schichtkalender und Ernährung (beide abschaltbar) und Wochenrückblick. Auch Freunde nutzen die App, jeder mit eigenem Konto.

- **App:** eine einzige Datei `index.html` (Vanilla JS, keine Bibliotheken), als PWA auf dem iPhone-Home-Bildschirm.
  Live unter https://zetzet38.github.io/Sabrly/ (GitHub Pages, Branch `main`).
- **Sync:** Firebase Auth + Firestore (`config.js`, `firestore.rules`).
- **Mitteilungen:** kleiner Dienst bei Cloudflare (`server/mitteilungen.js`), Sabrly schickt sie selbst (Web Push).
- **Scriptable-Skript:** `widget/sabrly-widget.js` für die iPhone-App *Scriptable* (Mitteilungen, Garmin-Import, ein kleines Status-Widget).
- **Claude-Widgets:** private Artefakte in Zeynels Claude-Konto, mit Sabrly verbunden: „Sabrly Gebet“, „Sabrly Heute“, „Sabrly Schicht“, „Sabrly Essen“, „Sabrly Spruch“ (siehe unten).
- **Garmin:** Läufe und Trainings kommen über die Garmin Personal API ins Skript und von dort nach Firestore.
- **Umgebung:** Für Sitzungen in Claude Code die Umgebung „Sabrly“ wählen: Dort sind Open Food Facts, blsdb.de, GitHub Pages und der Dienst für Mitteilungen freigegeben.
- **Sprache:** Oberfläche und Texte Deutsch, Du-Form. Zeynel ist Schichtarbeiter (Tagesbeginn einstellbar, siehe `dayStart`).

## Arbeitsweise mit Zeynel

- Antworten auf Deutsch, kurz und direkt, mit genauen Schritten. Keine Prototypen, wenn er „los“ sagt – direkt bauen.
- Er testet auf dem iPhone. Nach App-Änderungen muss er Sabrly **komplett schließen und neu öffnen**.
  Widget-Änderungen kommen von selbst (der Loader holt die neue Version).
- Anspruch seit 22.12.2026: „absolut premium“ im Stil von Apple und Garmin, Fokus auf das Wichtigste, nichts Überflüssiges. Kein Komplett-Redesign, die App an sich gefällt.
  Neue Funktionen nur, wenn man sie wirklich benutzt; Texte kurz, keine Emojis in der Oberfläche (außer den Habit-Symbolen, die Zeynel selbst wählt).
- Geschmack (dritte Runde, 22.12.2026, mit fünf Vorbildern von Zeynel): **kräftige Farbe statt blass**, die App darf nicht dunkel und matt wirken; hell und dunkel, je nach Handy.
  Mag: roter Verlauf, der ausläuft („Luke's Active Club“); einladender Verlauf, Serifenschrift und klar abgesetzte schwarze Leiste unten („Bujang“); übersichtlich und einfach, aber ohne Platz zu verschwenden („purrweb“);
  etwas Verspieltes (Ringe, runde farbige Symbole, großer Satz), dabei schlicht und seriös. Mag nicht: lila-orange Überzüge, gedämpfte Grautöne, dicke Karten. Der Haupt-Grünton gefällt ihm.
  Auf Heute: Spruch groß, Gebetskarte flach, Habits schmal. Seiten dürfen nicht „mager“ wirken.
- Vierte Runde (22.12.2026): „Mega geworden“. Wünsche: Farbe oben bleibt beim Scrollen stehen, Emojis **ohne** farbige Kachel, Aufgaben-Kästchen auf Heute grün und nur auf der Aufgaben-Seite blau,
  helleres Grün im Kalender, Zahl und Balken im selben Gold, Profilbild. **Kein „AI Slop“:** nichts, was nach jeder anderen App aussieht (z. B. die üblichen Aktivitätsringe); eigene Formen statt Standard-Bausteine. Mehr Animationen gern, aber passend – Vorschläge erst nennen, dann bauen. Zeynel hat auf dem iPhone „Bewegung reduzieren“ an und will es anlassen, Sabrly soll sich trotzdem bewegen (Schalter „Animationen“).
- Den Garmin-Schlüssel lässt Zeynel vorerst aus (22.12.2026): nicht von selbst ansprechen.
- Ernährung (22.12.2026): Zeynel wollte keinen Pull Request bestätigen müssen, Entscheidungen durfte Claude selbst treffen – das galt für diesen einen Auftrag, sonst fragen. Ton dort neutral: kein Rot, keine Serien, keine Strafen, Ziele nie vorschlagen.
- Visuelle Änderungen vor dem Veröffentlichen per Screenshot prüfen (iPhone-Breite 390 px, siehe Testen).
- Der Garmin-Schlüssel gehört **nie** in den Chat, ins Repo oder nach Firestore – nur in den iPhone-Schlüsselbund.

## Dateien

| Pfad | Was | Bearbeiten? |
|---|---|---|
| `index.html` | **gebaute** App | nein – wird von `dev/build.py` erzeugt |
| `dev/build.py` | setzt `index.html` aus `dev/src/` zusammen (Reihenfolge der Dateien steht oben im Skript) | ja |
| `dev/src/shell.html` | Gerüst der Seite | ja |
| `dev/src/css/` | `app` (Farben, Grundbausteine, Heute, Habits, Aufgaben, Gebet), `training`, `week`, `essen`, `kalender`, `bars` (Leiste, Pausenleiste) | ja |
| `dev/src/js/symbole.js` | alle Symbole (`ICO`) – eine Strichstärke | ja |
| `dev/src/js/core.js`, `store.js` | Helfer, Datenmodell, Normalisieren; Anmeldung und Sync | ja |
| `dev/src/js/views.js` | Heute, Habits, Aufgaben, Hinweise („liegen geblieben“) | ja |
| `dev/src/js/gebet.js` | Gebetszeiten, Wertung, Gebetskarte, allgemeine Aktionen (`ACT`) | ja |
| `dev/src/js/uebungen.js` | Übungsbibliothek `LIB` (56 Übungen, Muskeln, Tipps) | ja |
| `dev/src/js/training.js`, `training-seiten.js`, `training-aktionen.js` | Training: Logik + Ansicht + Trainingsmodus; Unterseiten; Aktionen | ja |
| `dev/src/js/laufen.js`, `rueckblick.js` | Läufe und Garmin-Anzeige; Wochenrückblick, Pausen-Ton, „Für Claude kopieren“ | ja |
| `dev/src/js/einstellungen.js`, `bedienung.js` | Einstellungen; Gesten, Ereignisse, Start | ja |
| `dev/src/js/bewegung.js` | Bewegung: Schalter, App-Start, Abhaken, „Alles geschafft“ | ja |
| `dev/src/js/foto.js` | Profilbild: Auswahl, Ausschnitt, Verkleinern, Entfernen | ja |
| `dev/src/js/widgets.js` | Verbindung zu den Claude-Widgets: Auszug senden, Haken übernehmen, Seite „Widgets“ | ja |
| `dev/src/js/mitteilungen.js` | Mitteilungen direkt aus Sabrly: Plan, Verschlüsselung, Abgleich, Seite `snotif` | ja |
| `server/mitteilungen.js`, `wrangler.jsonc` | Dienst bei Cloudflare, der sie verschickt | ja – Merge auf `main` spielt ihn ein |
| `dev/src/js/kalender-daten.js` | Kalender: Datenmodell, Schichtsysteme `KSYS`, Mustererkennung `kErkenne`, Feiertage, Termine | ja |
| `dev/src/js/kalender.js` | Kalender: Reiter, Kopfbild, Monat, Kurzwahl, kleine Fenster, Einrichten, Einstellungen | ja |
| `dev/src/js/essen-daten.js` | Ernährung: Datenmodell, Zusammenführen, Rechnen, Open Food Facts, Suche, CSV | ja |
| `dev/src/js/essen.js`, `scanner.js` | Ernährung: Seiten, Aktionen, Eingaben; Barcode-Scanner | ja |
| `dev/src/js/wasser.js` | Wasser: Glas auf Heute, Zeile auf Essen, kleine Fenster | ja |
| `dev/essen/` | Quellen der Lebensmittelliste: `alltag.py` (211 Lebensmittel), `gerichte_haus.py`, `gerichte_aus.py` (180 Gerichte), `halal.py` (was nicht in die Liste kommt), `sorten.py` (fasst Fassungen zu einer Sorte zusammen), `bauen.py` baut `essen/lebensmittel-3.json` | ja |
| `essen/lebensmittel-3.json` | **gebaute** Lebensmittelliste | nein |
| `scanner/` | zxing-wasm 3.1.9 (MIT, enthält zxing-cpp Apache-2.0), unverändert | nein |
| `dev/icon/icon.svg` | Vorlage des App-Symbols (PNGs in 512/192/180 daraus gerendert) | ja |
| `fonts/` | Barlow Condensed 600/700 (Ziffern) und Instrument Serif 400 (Überschriften, Spruch), beide OFL mit Lizenzdatei | selten |
| `widget/sabrly-widget.js` | Scriptable-Skript (einzige Quelle, inkl. Garmin) | ja – erste Zeile `// SABRLY_WIDGET vN` bei jeder Änderung hochzählen |
| `widget/loader.js` | Mini-Skript in Scriptable, lädt das Widget von GitHub Pages | selten |
| `dev/widgets/` | Claude-Widgets: je `<name>.js`/`.json`/`-look.json` (`gebet`, `heute`, `schicht`, `essen`, `spruch`); gemeinsame Teile `verbindung.js`, `grund.js`, `gebetstag.js`, `habits.js`, `rose.js`, eingesetzt über `/* TEIL x */`; Beispieldaten `probe.mjs` (`gebet-probe.mjs`); `bauen.mjs`, `pruefen.sh` | ja |
| `dev/widgets/out/` | **gebaute** Claude-Widgets samt Prüfbildern, nicht im Repo | nein |
| `sw.js` | Service Worker (network-first); neue feste Dateien in `SHELL` eintragen und `CACHE` hochzählen. `FESTE` (Scanner, Lebensmittelliste) kommen immer zuerst vom Handy: Inhalt geändert = **neuer Dateiname** in `sw.js` und `EFILE`/`scanner.js` | selten |
| `gebetszeiten/`, `scripts/gebetszeiten.mjs` | Gebetszeiten-Daten | selten |
| `README.md` | Doku für Zeynel | bei neuen Funktionen ergänzen |
| `dev/tests/…` | alle Tests (siehe unten) | bei neuen Funktionen Tests ergänzen |

## Bauen und testen

```bash
cd dev && npm install          # einmal pro Umgebung (@garmin/fitsdk, fflate)
python3 dev/build.py           # baut index.html
bash dev/test.sh               # alle Tests – Ziel: „ALLES GRÜN“
```

- Playwright + Chromium sind in Claude-Code-Cloud-Umgebungen vorinstalliert (über `NODE_PATH`) – **nicht** neu installieren.
  Nur wenn `node -e "require('playwright')"` fehlschlägt: `cd dev && npm i -D playwright && npx playwright install chromium`.
- `test.sh` führt alles gleichzeitig aus (~60 s, nichts anderes nebenher laufen lassen). Stand 25.12.2026: Skript 286 Tests, Claude-Widgets 51 und 126, Dienst 55, Garmin-Logik (Erkennung, Tempo, FIT/ZIP 98), Web-App 1540 Tests, App und Claude-Widgets zusammen 29, App und Dienst zusammen 18.
- Einzelne Web-Seite: Server in `dev/tests/web` starten, dann `PORT=… node dev/tests/web/runweb.js train` (Filter `run`, `train`, `ern`, `wid`, `kal`, `mit`, `auth`, `nav`, `nocfg`, `rand`, `start`, `zug`). `zug` zieht das laufende Training und die Blätter von unten mit echten Berührungen.
  `rand` prüft jede Unterseite mit echter iPhone-Statusleiste (59 pt): Die Kopfzeile darf den Inhalt nicht verdecken; dazu die kleinen Fenster und dass die Knopfleiste beim Seitenwechsel stillsteht.
- **Web-Tests:** `dev/tests/web/build_harness.py` baut Testseiten aus `index.html` + `fbmock.js` (Firestore-Nachbau, lehnt wie
  das echte Firestore **Arrays in Arrays** und `undefined` ab). `web_train_tests.js` = Training/Garmin, `web_ern_tests.js` = Ernährung (Open Food Facts nachgebaut, Kamera über `captureStream`, Zeitzone Berlin), `web_kal_tests.js` = Kalender, `web_tests.js` = Basis-App.
- **Claude-Widget-Tests:** `dev/tests/web/fbrest.js` baut Firebase-Anmeldung und Firestore-REST nach (Browser und Node). `web_wid_tests.js` = Seite „Widgets“, Auszug, Eingang; `dev/tests/claude-widget/run.mjs` („Gebet“) und `vier.mjs` (die vier anderen, Gemeinsames in `helfer.mjs`) = Widget-Code in einem kleinen Nachbau der Claude-App (`host.mjs`);
  `ganz.mjs` = echte App und echter Widget-Code miteinander. `LIVE=1 PORT=… node dev/tests/claude-widget/ganz.mjs` macht dasselbe gegen das echte Firebase mit Wegwerfkonten und räumt sie wieder weg.
- **Mitteilungen:** `web_mit_tests.js` + `pushmock.js` (Erlaubnis, Abo und Dienst nachgebaut), `dev/tests/server/run.mjs` = Dienst in Cloudflares Laufzeit (Miniflare), `dev/tests/server/ganz.mjs` = echte App, echter Dienst, echte `sw.js`, dazu der Vergleich mit dem Skript.
  `NODE_USE_ENV_PROXY=1 node dev/tests/server/live.mjs` prüft den echten Dienst mit einem Wegwerfkonto (Apple antwortet auf ein erfundenes Gerät mit 400, 401/403 hieße: Ausweis falsch).
- **Widget-Tests:** `dev/tests/widget/run.js` ist ein strenger Scriptable-Nachbau (unbekannte Eigenschaften werfen Fehler).
  `actions.js` enthält einen Firestore-REST-Emulator; `garmin_tests.js` / `garmin_sync_tests.js` testen Garmin mit Aufzeichnungen
  aus `fixtures/` (erzeugt von `dev/tests/garmin/gen_*.mjs`).
- **Screenshots:** nach `build_harness.py` liegt `dev/tests/web/web_shot.html` (App ohne Tests, angemeldet als Testnutzer).
  Mit Playwright öffnen (`devices['iPhone 13']`), Zustand per `page.evaluate` setzen (`S`, `LOGS`, `UI`, `render()`), Screenshot ansehen.
  **Immer mit iPhone-Rand**, sonst bleiben Fehler oben unsichtbar: CDP `Emulation.setSafeAreaInsetsOverride` mit `{insets:{top:59,bottom:34,left:0,right:0}}` (Beispiel in `runweb.js`).

## Veröffentlichen

1. `bash dev/test.sh` grün.
2. `git add -A && git commit -m "…"`, dann `git pull --rebase` und `git push` auf **`main`** – GitHub Pages veröffentlicht nur `main`.
   Arbeitet die Sitzung auf einem eigenen Branch (Standard in Claude Code im Web): am Ende in `main` zusammenführen und `main` pushen.
   Geht das nicht (Push auf `main` verweigert – so war es am 22.12.2026), einen Pull Request erstellen und Zeynel sagen, dass er ihn auf GitHub mit „Merge“ übernimmt.
3. GitHub Pages braucht ~1 min. Prüfen: Datei mit Cache-Buster laden, z. B. `…/widget/sabrly-widget.js?t=<zeit>` (erste Zeile = Version).
   **Hängt Pages länger als ~5 min** (kam vor): leeren Commit pushen – `git commit --allow-empty -m "GitHub Pages neu veröffentlichen"`.
4. Zeynel Bescheid geben: App neu öffnen; bei Garmin-Änderungen in Scriptable „Garmin → Jetzt abrufen“.

## Datenmodell (Firestore `users/{uid}/data/…`)

- `state`: Habits, Einstellungen (`settings.dayStart`, `nudge:{on,at}` = tägliche Erinnerung in Minuten, `weekNotify`, `revSeen`, `tabs` = eigene Reihenfolge der Leiste …), `training`. Wird beim Laden normalisiert
  (`normalize`, `normTraining`) – **unbekannte Felder in `training` gehen dabei verloren**, neue Felder dort in `normTraining` aufnehmen.
- `m-YYYY-MM`: `days.{YYYY-MM-DD}` mit `h` (Habit-Werte), Stimmung, Aufgaben, `tr` (Krafttrainings), `run` (Läufe), `ga` (Garmin-Einheiten),
  `gdel` (gelöschte Garmin-IDs). Monatsdokumente werden **nicht** normalisiert.
- Gebet je Tag (Monatsdokument): `pt` (Minute des Abhakens), `pe` (Uhrzeit von Hand geändert, ✎), `pm` (in der Moschee, `{Index:true}`),
  `pz`/`pc` (Zeiten/Stadt des Tages). Abhaken zurücknehmen löscht `pt`/`pe`/`pm` (`prayerSync`). Moschee eintragen: Gebet lange drücken → Seite `ptime`
  (Schalter `#pt-mosq`, Aktion `ptmosq`); unveränderte Uhrzeit bleibt beim Sichern erhalten. Moschee = Wertung immer 100 % (`prayerDay` in App und Widget, Vorschau `ptPreview`). Anzeige: Kuppel `MOSQ` auf dem Chip, Statistik `vPStats`, Wochenrückblick `R.mq`.
- `lauf`: `{st,n,g}` = laufendes Training (Beginn in ms oder 0, Name, Kennung des Geräts), schreibt nur `wMelden()`, liest das Skript für die Erinnerung ans Beenden.
- `push`: Geräte für Mitteilungen direkt aus Sabrly (siehe dort).
- `notif`: Status vom Skript (`at` zuletzt geplant, `until` letzte geplante Mitteilung, `n`) – die App liest ihn nur (`NST`, Einstellungen → Mitteilungen, Punkt am Avatar).
- `garmin`: Status vom Skript (`at`, `err`, `n`, `last`) – die App liest ihn nur (Einstellungen → Training).
- `pic`: `{img}` = Profilbild als JPEG-Data-URL (320×320, < 60 KB), leer = kein Bild. Eigenes Dokument, damit `state` klein bleibt; lokal unter `lsKey()+':pic'`. Nur über `setPic()` setzen (prüft streng, das Bild landet in einer CSS-Regel).
- Sync: lokale Änderungen → `touch(key)` → Flush schreibt das ganze Dokument. Kommt ein Snapshot für ein Dokument mit
  ungespeicherten lokalen Änderungen, gewinnt lokal.
- **Firestore: keine Arrays direkt in Arrays, kein `undefined`.** Darum überall Objekte in Listen.

### Ernährung (seit 23.12.2026, Kopf von `dev/src/js/essen-daten.js`)

- Eigene Dokumente, `state` und `m-…` werden **nie** angefasst (Test vergleicht Zeichen für Zeichen): `ern` = `{on, z: Ziele, p:{id: Lebensmittel}}`, `e-JJJJ-MM` = `{days:{Tag:{ok, e:{id: Eintrag}}}}`.
  Jedes Lebensmittel und jeder Eintrag steht in Firestore als JSON-**Text** und wird mit `{merge:true}` geschrieben. Zusammengeführt wird je Kennung nach Zeitstempel `t` (`eMerge`), Gelöschtes bleibt als `{x:1}`. Schalter (`on`, `ok`) sind ±Zeit.
- Bei Lebensmitteln haben die **Werte** einen eigenen Stand `tv` (`eBeide`): Eintragen ändert nur `t`, darum überschreibt ein zweites Gerät nie eine Korrektur. `eKeep(id,f,delay,'hand'|'auto')` – automatisch Geholtes zählt immer weniger als Handarbeit.
- Geschrieben wird nur der Unterschied zum Server (`ernBody` gegen `eSrv`), **nie eine leere Liste**: `{}` ersetzt in Firestore auch mit merge das ganze Feld. Der Testnachbau verhält sich genauso.
- Noch nicht bestätigte Dokumente merkt `eOffen` im localStorage (`lsKey()+':ern'`, Feld `D`): So überlebt ein Eintrag ohne Netz auch das Schließen der App. Nach einem abgelehnten Schreiben eine Minute Ruhe (`eStop`), sonst Endlosschleife.
- Beim ersten Einschalten kopiert `ernSichern()` alles nach `users/{uid}/backup/vor-ernaehrung-…`: nur, wenn dort noch nichts liegt, und erst nach dem ersten Abgleich (Merker `:ernsich`).
- Nährwerte `v` = 8 Zahlen (kcal, Protein, KH, Zucker, Fett, gesättigt, Ballaststoffe, Salz), **null = unbekannt, nie 0** (Summen und Schnitte nur über `eGes`, `eKz`, `eGz` ausgeben); Bezug `u`: 100 `g`, 100 `ml` oder `x` = ganze Portion/ganzer Topf. Summen mit Lücken zeigen „mind.“ oder „≥“.
  Ein Eintrag trägt seine Werte selbst: Korrekturen am Produkt ändern nichts Vergangenes. `ok:1` = von Hand geprüft, wird nie überschrieben; ungeprüfte Open-Food-Facts-Produkte frischt `eCode` nach 90 Tagen auf.
- Kennungen: `b<Barcode>` (Ziffern), `b<BLS-Code>` (Buchstabe vorn), `t<Gericht>`, `u…` eigene, `r…` Rezept. Codes und Gerichte-Kennungen nie umbenennen.
- Open Food Facts: API v3.6, höchstens 15 Produkte und 10 Suchen je Minute (Sabrly bremst bei 12/8), **keine Suche beim Tippen**, Quelle nennen, `app_name` nur bei Produkten mitschicken (die Suche antwortet sonst mit Fehler 422), nie persönliche Daten. Datenbank-Lizenz ODbL, darum getrennt vom BLS (CC BY 4.0).
- Gerichte: Zutaten in `dev/essen/gerichte_*.py`, `FETT=1.25` = ein Viertel mehr zugesetztes Öl/Butter (Wunsch von Zeynel). Hackfleisch immer Rind, kein Schwein. Bauen braucht die BLS-Datei (xlsx von blsdb.de): `python3 dev/essen/bauen.py <Datei> [--pruefen]`.
- Kennungen und Tage aus Backups prüft `eKenn` bzw. `normMonat`, sonst landet fremder Text in HTML. Nach jedem Sichern mit Seitenwechsel `eRuhe()` (steckt in `ersetze`, `eBis`, `eZur`), damit der zweite Tipp nicht die nächste Seite auslöst.
- Seiten: Reiter `essen` (nur wenn `ernOn()`; `tabsRender` baut die Leiste neu), Unterseiten `ESP` in `views.js`, Ton `safran`. `.eact` = Knöpfe im schwarzen Sockel über der Leiste, `.eact.fuss` auf Unterseiten.
  `.eact` legt `blatt()` **neben** das bewegte `.blatt`, nie hinein: Ein `transform` am Blatt würde die feste Leiste beim Seitenwechsel mitziehen (sie kam sichtbar verspätet).
  Kopf = Schale `schale()`: Füllhöhe = Anteil am Kalorienziel, Schichten = Protein, Kohlenhydrate, Fett nach Kalorien; über dem Ziel ein kleiner Berg, kein Alarm.
- Scanner: Safari kann `BarcodeDetector` nicht, darum immer zxing. Zwei gleiche Lesungen nötig, wechselnde Ausschnitte (`SCG`). Kamera aus bei Treffer, Seitenwechsel (`render`), Hintergrund. `renderIdle` wartet, solange sie läuft.
  iOS fragt bei Home-Bildschirm-Apps nach jedem Neustart neu nach der Kamera (WebKit-Fehler 327237).
- Wochenschnitt nur aus fertigen Tagen. `eFertig(d)` fragt `eHand(d)`: 1 = von Hand fertig, -1 = **nach** dem Ende von Hand wieder geöffnet (bleibt offen), 0 = sonst; ein Aus vor dem Ende zählt nicht (Fehler bis 25.12.2026: an und wieder aus hielt den Tag für immer offen). Bei 0 fertig, sobald etwas eingetragen ist und der nächste Morgen 6 Uhr war (`EENDE`; `dayStart`, falls später). Das wird nur gerechnet, nie gespeichert. Verbrannte Kalorien nie dazurechnen.
- **Halal** (Wunsch vom 23.12.2026): `dev/essen/halal.py` sortiert beim Bauen aus (Schwein, Blut, Gelatine, Pferd, Schnecken, Wild, alkoholische Getränke und was üblicherweise Schwein enthält; im Zweifel raus). `python3 dev/essen/bauen.py --raus <xlsx>` zeigt, was wegfällt. Geblieben sind auf Wunsch alles aus dem Meer, Gerichte mit Alkohol (Tiramisu …), alkoholfreies Bier, dazu Wachtel und Taube.
  Die Suche bei Open Food Facts filtert `offOk` nach dem Namen; gescannte Produkte werden nicht gefiltert.
- **Suche** (seit 23.12.2026): eine Zeile je Sorte („Weizenbrötchen“), die Fassungen (Sesam, Mohn, tiefgefroren …) wählt man auf der Mengenseite. Format der Liste: `Sorte¦Rest` beginnt eine Sorte, `¦Rest` gehört zur Sorte darüber, `@7¦Sorte¦Rest` hängt sie an das Alltagslebensmittel Nr. 7; nichts geht verloren (`bauen.py` prüft es).
  In `EDB.L` ist `it` eine Sorte mit Fassungen `zs`, `it.k` = so viele davon gehören zur ersten Auswahl; `EDB.byId[Kennung]={it,z}`. `eSuche()` liefert `{own, db:[{n,it,z}]}`, `z` nur, wenn eine Fassung gesucht wurde („brötchen sesam“) – die ist dann schon gewählt.
  Erst 8 Treffer (`EZEIG`), dann „Mehr anzeigen“ (`P.ganz`); oben Eigenes und oft Gegessenes (`eOft`, sechs Wochen). Reihenfolge danach: Alltag, Gerichte, übriger BLS. Mengenseite: übliche Fassungen, „Alle 14 zeigen“ (`P.alle`). `python3 dev/essen/bauen.py --sorten <xlsx>` listet alle Sorten.
- Zustände einer Zeile (roh/gekocht, Öl/eigener Saft): `eZart` wählt die Frage. „gewogen“ nur, wenn es um roh gegen zubereitet geht, sonst „Welche Sorte war es?“.
- **Wasser** (seit 23.12.2026, `wasser.js`): heißt „Wasser“, zählt aber alle Getränke. Gläser liegen je Tag als `w:{Kennung: {t,a,q: ml}}` neben `e` (gleiches Zusammenführen, `{x:1}` = gelöscht), Einstellung in `ern.g` = `{t,on,ml: Glas,z: Ziel in ml|null}`; Standard an, 250 ml, kein Ziel.
  `eMl(d)` = Gläser + Getränke aus der Essensliste. `eTrunk(x)` entscheidet am Namen, was ein Getränk ist (nicht: Soße, Öl, Suppe, Pulver, Sirup, über 150 kcal je 100 ml). Wasser macht einen Tag nie „fertig“ und ändert keine Kalorien.
  Aussehen auf Wunsch zurückhaltend: auf Essen nur eine schmale Zeile über dem Frühstück, nichts im Kopf neben der Schale; auf Heute eine Karte unter der Schale. Plus = ein Glas, langer Druck (`data-lang`) oder Tipp auf die Zeile = Fenster `wasser`, darin „Glas und Ziel ändern“ (`wset`). Keine Erinnerungen.
- Verbrauch: je Eintrag 2 Schreibvorgänge, etwa 30 am Tag je Person (frei sind 20.000 am Tag für alle zusammen).
- `firestore.rules` am 22.12.2026 live mit zwei Testkonten geprüft (fremd lesen, schreiben, löschen, auflisten: abgelehnt).

### Schichtkalender (seit 23.12.2026, Kopf von `dev/src/js/kalender-daten.js`)

- Eigenes Dokument `kal` = `{on,l,a,o,p,d,e,k}` (`k` = eigene Kurzwahlen `[{i,n,c,v?,b?}]`), `state` bleibt unberührt. Lokal in `KAL`, gesichert nur über `kSichern()`, gelesen nur über `normKal`. Gespeichert werden das **Muster** (ein Durchlauf) und Abweichungen (`d`), nie die Tage des Jahres.
- Die zwei Schichtkalender, die Zeynel braucht, stehen in `KSYS` ganz oben (Gruppe „Schichtkalender 2027“): 4 Schichten/28 Tage (aus einem PDF, alle 365 Tage geprüft) und 5 Gruppen/35 Tage (vom Foto, nur Januar bis Juni sichtbar, das Muster läuft weiter). `gr` = um wie viele Tage die Gruppe später dran ist.
  Repo ist öffentlich: nie Arbeitgeber oder Personen zu einem Plan schreiben. Die Namen der vier Gruppen im 28-Tage-Plan sind nicht bekannt, darum „Eine Woche später“ usw.
- Rechnen: `kPlan(d)` = Plan (`null` = nichts bekannt, `''` = frei), `kTag(d)` = Plan samt Abweichung (`x` = „Zusatzschicht“, „Getauscht“ …), `kArbeit(d)`, `kTermine(d)`, `kWieLange(d)` = Satz im Kopf, `schichtKl(d)` = F/S/N für Training und Widgets. `kHat()` = Kalender an und mit Plan oder Schichten.
- Mustererkennung `kErkenne(Q,mo)`: erst die bekannten Systeme an jeder Stelle, dann eigene Durchläufe; einzelne Ausreißer (`ab`) und Lücken (`null`) sind erlaubt, zu wenig Tage = kein Vorschlag.
- Reiter `kalender` (nur wenn `KAL.on`), Ton `petrol` (türkis), Unterseiten `KAP` = `kplan, ksys, kheute, karts, skal`. Vorbild für die Bedienung ist Zeynels App „Supershift“, das Aussehen bleibt Sabrly.
- **Kopf** `kKopf()` + `kHimmel()`: Lauf der Sonne über 14 Tage zum Schieben, Schichten leuchten zur echten Uhrzeit, Termine als Rauten, Sonne/Mond = jetzt; `himmelAnim` zeichnet ihn beim Öffnen einmal.
- **Monat:** Zahlen und Bänder stehen je Woche auf **einer Linie** (kein Versatz je Schicht mehr, Wunsch vom 23.12.2026, Test prüft es). Darunter Einträge mit Namen: `kEintraege(d)` (Termine, Training, Aufgaben), `kZeilen` verteilt sie auf Zeilen, `kNamen` zeigt höchstens `KZ` = 3, dann „+n“.
- **Kurzwahl** `UI.kk={v,alt}`: Leiste unten statt der Reiter (`body.kkurz`), Tipp auf Tage trägt ein, zweiter Tipp nimmt zurück, nach „Fertig“ ein „Rückgängig“ für alles.
- **Blätter von unten** `sheet(html)`: herunterwischen wie ein iOS-Blatt (`BLZ`, Ende in `sheetZu(y,v)`), am Kopf immer, sonst wenn es ganz oben steht. Schließen durch die Person immer über `sheetZu()` (gleitet hinaus), Weiterschalten im Code über `sheet('')` (sofort).
- **Kleine Fenster** `FEN` (`kwahl, kzeit, kev, kart` in `FENS`, gezeichnet in `#fenster`) statt ganzer Seiten: öffnen mit `fenster({t,…})`, schließen `fenZu()`, Eingaben über `data-ff` in `kF()`. Solange eines offen ist, gilt `editing()` (Sync zeichnet erst danach neu). Klassen im Fenster: `.feh .fel .fer .fei .fes .fef`.
- Zeilen unter dem Monat und auf Heute sind `swipeRow`: links wischen = entfernen oder ändern, immer mit „Rückgängig“.
- Trainingswoche: Mit Kalender zeigt `pPlan` dessen Schicht (`.tshift.k`, Tipp führt in den Kalender), `weeks[].s` gilt nur noch ohne Kalender und für Tage ohne Plan.
- Termine erinnern über das Scriptable-Skript (`terminNotifs`, Kennung `sabrly-e-<id>-<tag>`, höchstens 8, 35 Tage voraus). `beginnt()` dort und `kEvAm` in der App müssen gleich rechnen (31. im kurzen Monat = letzter Tag).

### Oberfläche (seit 22.12.2026)

- **Hell/Dunkel:** `setTheme()` im Kopf von `shell.html` setzt `html[data-theme]` vor dem ersten Bild: `localStorage sabrly-theme` (`light`/`dark`, leer = wie das Handy, wechselt live mit).
  Schalter „Darstellung“ `#s-theme` in den Einstellungen, gilt je Gerät (nicht in Firestore). Helle Werte in `:root`, dunkle in `html[data-theme="dark"]`. Neue Farben immer als Variable für beide anlegen, nie fest in JS oder CSS.
- **Seitenton:** `setTone()` (läuft in `render()`) setzt `html[data-tone]`: Heute/Einstellungen `gruen`, Habits samt `habit`/`hform` `pflaume`, Training samt Unterseiten (`TRP`) `rot`, Aufgaben `blau`, Essen samt Unterseiten (`ESP`) `safran`, Kalender `petrol`. Der Ton liefert `--h0…--h3`, `--bar`, `--accent`, `--accent-t` und mit `--l0…--l2`, wo die Lichter im Verlauf sitzen (jede Seite soll so deutlich verlaufen wie Training und Kalender; die helle Stelle sitzt überall **rechts**, Wunsch vom 23.12.2026, Test prüft es). `TONE` in `views.js` muss zu `--bar` passen.
  „Erledigt“ und Verbesserungen sind auf jeder Seite grün (`--ok`, `--ok-t`), nicht im Seitenton.
- **Bewegung an/aus:** `html[data-motion]` = `an`/`aus`, gesetzt von `setMotion()` im Kopf von `shell.html`: `localStorage sabrly-motion` (`an`/`aus`, leer = wie das Handy), je Gerät. In JS immer `RM()` fragen, in CSS `html[data-motion="aus"]` –
  **nie** `@media (prefers-reduced-motion)`, das würde den Schalter umgehen (Test prüft das).
- **App-Start** (nur echter Neustart der Seite): `html.start` = Farbe füllt den Schirm, `html.zu` = Inhalt noch verborgen; die Rose `roseLin()` (in `shell.html`, steht vor den Firebase-Skripten) zeichnet sich ab dem ersten Bild. Steht die App, läuft der `AUFZUG` (0,54 s):
  Blatt und Leiste steigen auf, die Rose fliegt an den Platz des Tagesrings. Zeichnet die App währenddessen neu (Sync), setzt `aufzugBild()` an derselben Stelle fort. Tipp überspringt; nach 6 s ist auf jeden Fall frei.
- **Abhaken:** `tickVor`/`tickNach` im Klick-Verteiler geben nur dem gerade Angetippten `.frisch` (Rand schließt sich, Haken zeichnet sich), Zähler drehen weiter; auf der Aufgaben-Seite klappt die Zeile erst danach ein (`abWeg`). Keine Animation direkt an `.on` hängen, sonst läuft sie bei jedem Neuzeichnen.
- **„Alles geschafft“** (`feier()`): wenn durch einen Tipp der letzte tägliche Habit von heute fertig wird (`tagVoll`), einmal am Tag (`localStorage sabrly-voll`). Farbe wächst aus dem Haken, goldene Welle durch die Rose, dann derselbe `AUFZUG`; auf roten und blauen Seiten zieht sie sich in den Punkt zurück.
- 4 Reiter `heute, habits, training, aufgaben` (`#tab-…`), mit Ernährung `heute, habits, aufgaben, training, essen` (`tabStd`, Wunsch vom 23.12.2026). Eigene Reihenfolge: Einstellungen → „Leiste unten“ (Seite `sleiste`, `tabMove`), gespeichert in `settings.tabs`, gelesen nur über `tabOrder()` – fehlende Reiter kommen ans Ende. Diese eine Unterseite zeigt die echte Leiste; Einstellungen = Seite `mehr` über den Avatar (`[data-a="settings"]`), Unterseiten `spage` → `sgebet, snotif, squote, splan, skonto`, Training → `tset`.
- Farbpalette `--c-g,b,o,r,t,y,p` (Habits über `hcol(x)`, Trainingstage `TCOL`, Pulszonen `ZC`), Symbolkacheln `--i-*`, Gebet/Bestwerte `--gold`. Überschriften und Spruch in Instrument Serif (`--serif`), Ziffern in Barlow Condensed (`.num`).
  `--fill` = Fläche von Feldern, Knöpfen, Chips: auf der Seite wie eine Karte, in Karten eine Stufe abgesetzt (setzt `.card,.list,…` selbst um).
- **Farbfeld und Blatt:** Die Farbe oben steht fest (`.bgfx`, z 0), der Kopf (`.top` bzw. `.phero`) klebt darauf (z 0, tritt beim Scrollen leicht zurück), darüber gleitet das helle/dunkle Blatt `.blatt` und dockt unter der Statusleiste an.
  `blatt(view)` (in `render()`) packt alles außer `.top/.ptopbar/.phero` automatisch hinein: Seiten liefern weiter einfach ihr HTML. Darum stehen Überschriften immer auf dem Blattgrund, eine Farbe für alle.
  `.kante` (z 14) = gleicher Verlauf, nur als Streifen oben mit den runden Ecken; `.kappe` (z 16) = Statusleiste. Kopfzeile von Unterseiten: `.ptopbar` klebt bei `--oben`.
- **iOS-Schleier oben:** iOS 26/27 legt über den oberen Rand einer Home-Bildschirm-App einen Schleier (58 % deckend, läuft bis 30 pt unter die Statusleiste aus, gemessen an Zeynels Bild vom 25.12.2026). Abschalten lässt er sich nicht, aber seine **Farbe** ist die von `html`, darauf `body` (WebKit `documentBackgroundColor`).
  Darum trägt `html` immer den Seitenton `--bar` und `body` **nie** einen Hintergrund (vorher lag dort der helle Seitengrund: blasser Rand, schwarze Uhr). Den Seitengrund malen `.blatt` und `.grund` (festes Element, auch fürs Gummiband unten). Bei offenem Fenster wird `html` mit abgedunkelt (`:has`).
  Der Inhalt beginnt `--luft` (16 px, seit 25.12.2026; bei 10 lag der Name noch leicht im Schleier) unter der Statusleiste (`--oben`). Die feste `#kappe` allein hilft nicht. Statusleisten-Stil `default` nicht nehmen: Er gilt erst nach neuem Hinzufügen zum Home-Bildschirm, dabei gingen Anmeldung und Mitteilungen verloren. Farbe prüfbar mit Test `rand`, der Schleier selbst nur auf dem iPhone.
- **Farbwechsel** zwischen den Seiten: `farbwelle(alt)` legt Kopien in der alten Farbe darunter (`.alt[data-tone]`), die neue steigt vom angetippten Punkt auf (`TIP`). Darum gelten die Seitentöne für jedes Element mit `data-tone`. Bewegt wird nur beim Seitenwechsel, nie beim bloßen Neuzeichnen (`enter`/`push` werden sonst entfernt).
- **Karten auf Heute** haben kräftigeren Rand und Schatten (Wunsch vom 22.12.2026): `.blatt:has(>#habits)` setzt `--edge` und `--shadow` neu, die übrigen Seiten bleiben beim feineren Standard.
- Leiste unten: durchgehend schwarz in beiden Darstellungen, Seite endet darüber mit runden Ecken (`.tabbar::before`).
- Heute von oben: `heuteTop(sel)` = `.top.weekbar` mit Avatar, Gruß (`h1`; andere Tage „Gestern“/Wochentag), Tagesring `.dring` (Tipp springt zu „Dein Tag“), 7 Tage als Ringe `.day .dc`, Spruch `.quote` sehr groß mit goldenem Stern davor und goldener Quelle, `quoteAnim()` schreibt ihn einmal je Spruch Wort für Wort hin; dann **Habits** `#habits` (Gebetskarte `#pray` zuerst,
  dann je Habit eine Karte `.hrow`), Training, Aufgaben (`#f-quick`), Tagesplan nur wenn vorhanden, zuletzt „Dein Tag“ `#recap` mit der Fensterrose (`rose`, `ringRows`), Stimmung und Satz `#moodcard` (Notizfeld `#note-add` erst, wenn ein Satz da ist).
- **Fensterrose** `rose(H,P,T,pc)` statt Ringen: innen goldener Stern = 5 Gebete, außen grüne Blätter = Habits (je Habit `ceil(10/N)` Blätter, damit es bei wenigen nicht leer wirkt), roter Rahmen = Trainings der Woche; ohne Gebet steht die Prozentzahl in der Mitte.
  `roseAnim()`: blüht jedes Mal auf, wenn sie beim Scrollen ins Bild kommt (Wunsch vom 25.12.2026), und schließt sich ungesehen; bleibt sie im Bild, blühen nur neu dazugekommene Felder (`.neu`). `.voll` = alles geschafft, goldener Schein.
- Habit-Emojis stehen frei (`.emo`, ohne Kachel). Kästchen auf Heute grün, „Hoch“ bleibt rot; auf der Aufgaben-Seite Farbe der Priorität. `--ok-2` = Grün für Flächen (Kalender, Haken, Schalter), `--gold-2` = Pünktlichkeit, Zahl und Balken gleich.
- „Liegen geblieben“: kein eigener Kasten mehr. `missOf(x,t)` liefert den Text am Habit (`.miss[data-n]`, Karte `.m1` gelb / `.m2` rot) und zählt weiter, bis abgehakt ist; Wochen-Habits nur, wenn das Wochenziel knapp wird.
- Gebetskarte: `sunPath` zeichnet die flache Bahn hinter den fünf Kreisen (Höhen in `PY`). Kreis, Ring und Haken liegen absolut im selben Quadrat – so bleibt der Haken exakt mittig.
- **Ein abgehaktes Gebet wird nie durch Antippen entfernt:** Tipp öffnet das Blatt `prayerSheet` (`pdone`), entfernt wird nur über „Haken entfernen“ (`prayerRemove`) mit „Rückgängig“, das `pt`/`pe`/`pm` genau wiederherstellt. `calday` öffnet beim Gebets-Habit nur den Tag.
- „Erledigt“ auf der Aufgaben-Seite (`#tdone`): nur diese Woche oder dieser Monat (`UI.doneM`), nie die ganze Historie.
- Aufgaben: Kopf mit Satz `taskLine` („Noch drei Dinge“) und Bogen `taskBow` (Anteil erledigt), Kacheln `.prio.p-h|n|l` (Filter `UI.prio`), Schnelleingabe `.qbox`, Gruppen nach Datum als `.list`; Kästchen `.check` in der Farbe der Priorität, Datum rechts.
- Entfernt und nicht wieder einbauen, außer Zeynel fragt danach: Reiter „Mehr“ und „Statistik“, eigene Hinweistexte, einklappbare Einstellungen, alte Scriptable-Widgets samt Parametern, Morgen-/Abend-Box.

### Mitteilungen über Scriptable (Skript, seit v15)

- `syncNotifs()` baut mit `buildPlan(now)` den ganzen Plan neu und gleicht ihn mit den geplanten Mitteilungen ab. iOS erlaubt 64 → `NMAX = 62`.
  Vorrang, wenn es eng wird: Woche, laufendes Training, tägliche Erinnerung (`NDAYS` = 0–6, 9, 14, 21 Tage voraus), Uhrzeiten, Termine, Adhan der nächsten 3 Tage, letzte Erinnerung je Gebet, übrige Erinnerungen, spätere Adhan.
- Kennungen: `sabrly-n-<tag>` tägliche Erinnerung (Text aus `nudgeFor`, wird mit der Zahl der Tage dringlicher), `sabrly-h-<habit>-<tag>` Habit-Uhrzeit, `sabrly-t-<id>` Aufgabe mit Uhrzeit, `sabrly-e-<id>-<tag>` Termin,
  `sabrly-p-<tag>-<i>` Adhan (bis 6 Tage), `…-r<k>` Erinnerung (nächste 24 h; Abstand `settings.prayer.alle`, 10–60 Min., Standard 15; `pAlle()` in der App, `pEvery()` im Skript, seit v20), `sabrly-p-ende` „laufen aus“, `sabrly-week-<montag>`, `sabrly-l-<minuten>` laufendes Training.
- **Training vergessen** (v18, `trainNotifs`): aus dem Dokument `lauf`, ab 60 Min. alle 15, die nächsten fünf, bis 4 h. Ohne den Dienst kann sich eine Web-App nicht selbst melden, darum muss das Skript während des Trainings einmal laufen (Automation „App“, z. B. WhatsApp).
  Nach dem Beenden verschwinden sie erst beim nächsten Lauf, darum der Knopf „Schon beendet“ (`laufCheck`). `sync` innerhalb von 5 Minuten liest nur `lauf` und plant neu, wenn sich dort etwas geändert hat.
- Aktuell bleibt der Plan nur, wenn das Skript läuft: **eine** Kurzbefehle-Automation „App geöffnet“ mit dem Text `sync` (Anleitung in der App, Seite `snotif`) oder Status-Widget. So läuft es bei Zeynel seit 24.12.2026 (YouTube, WhatsApp); „Verlassen“ am Gym ging nicht, Kurzbefehle nahm dort keine Adresse an.
  Die Scriptable-Aktion heißt neu „Run saved script named Sabrly“ mit „Input Type: Text“; „Beim Ausführen öffnen“ und „Beim Ausführen anzeigen“ müssen aus sein, sonst springt Scriptable auf. Die alte Aktion zeigt Kurzbefehle rot als veraltet an.
  Ohne Lauf gelten die vorausgeplanten bis zu 21 Tage.
- **Aussehen der Mitteilungen:** iOS bestimmt es, Symbol und Name sind immer die von Scriptable. Frei sind Titel, Unterzeile, Text, Ton, Knöpfe.
- Schickt Sabrly selbst (Dokument `push` mit einem Gerät) und steht dort `sc:0`, plant das Skript nichts mehr und räumt auf (`STUMM`, v19). Garmin läuft weiter.
- Zeiten immer über die Wanduhr (`atMin`, `nowMin`), sonst liegt an Umstellungstagen alles eine Stunde daneben. Fehler beim Planen stehen in `sabrly-sync.json` (`err`) und im Menü.

### Mitteilungen direkt aus Sabrly (seit 24.12.2026, Kopf von `dev/src/js/mitteilungen.js` und `server/mitteilungen.js`)

- **Idee:** Das Handy rechnet den ganzen Plan (`pnPlan`, gleiche Regeln wie `buildPlan` im Skript, `dev/tests/server/ganz.mjs` vergleicht beide), verschlüsselt jeden Text für jedes Gerät (`pnChiff`, RFC 8291, auf 64 Bytes aufgefüllt) und legt ihn beim Dienst ab.
  Der Dienst kennt nur Zeitpunkte, Geräteadressen und Prüfwerte (`pnKenn`), nie Inhalte. Ändert man eine Regel für Mitteilungen, **immer in beiden** (App und Skript), solange es Scriptable gibt.
- **Dienst** (Cloudflare, frei): `wrangler.jsonc` im Wurzelordner, Worker `sabrly`, je Konto ein Durable Object `Konto` mit Wecker (kein Minutentakt), `Schluessel` erzeugt das VAPID-Paar selbst und gibt den privaten Teil nie heraus. Es gibt **kein Geheimnis**, das jemand eintragen müsste.
  Cloudflare baut bei jedem Merge auf `main` von selbst. Name im Dashboard und `name` in `wrangler.jsonc` müssen gleich bleiben, sonst schlägt der Bau fehl.
  Rot gemeldete „Workers Builds“ auf anderen Branches sind nur Vorschau-Baue, die hier niemand braucht (Zeynel hat sie am 25.12.2026 abgeschaltet: sabrly → Settings → Builds → Reiter „Previews Base“; unter „Production“ bleibt alles an). Es zählt der Bau auf `main`; ob der Dienst läuft, zeigt `live.mjs`. Frei sind 100.000 Aufrufe je Tag (Reset 0 Uhr UTC), darüber Fehler, keine Kosten.
- **Wege:** `GET /` öffentlicher Schlüssel · `POST /plan` ganzer Plan, Texte nur für Neues (fehlt einer: 409 `{fehlt}`) · `/pause` Ende der Trainingspause, neben dem Plan · `/jetzt` Probe · `/aus` alles löschen · `/still` stummschalten ohne Anmeldung (für die Claude-Widgets). Anmeldung mit dem Firebase-Token, CORS nur für GitHub Pages, nur bekannte Push-Dienste.
- **Abgleich** `pnBald()`/`pnSync()`: nach jeder Änderung (außer Essen und Bild), beim Schließen sofort (`pnSync(true)`), alle 30 Min. offen; nur, wenn sich etwas geändert hat. `pnSync` wartet auf den ersten Eingang der Widgets. Lokaler Stand `lsKey()+':mit'`.
- Dokument `push` = `{x: Kennwort für Kennungen, d:{Gerät: {e,p,a,n,t} | 0}, sc: 0 = Scriptable aus}`. Ein Abo gilt je Gerät; Apple meldet tote Abos (404/410), der Dienst reicht sie als `tot` durch, `pnPruefen` erneuert still.
- **Ohne `PUSH_URL`** (config.js) verhält sich alles wie vorher (Seite `snotif` mit Anleitung für Scriptable).
- `sw.js`: `push` zeigt an und ersetzt Älteres zur selben Sache (`data.g`; iOS beachtet `tag` nicht), `notificationclick` merkt das Ziel im Cache `sabrly-link` (iOS verliert manchmal die Adresse), `pnLink()` springt hin. Texte sind zugleich „Declarative Web Push“ (`web_push:8030`), damit sie auch ohne `sw.js` erscheinen.
- **Grenzen, ehrlich sagen:** keine Knöpfe in der Mitteilung; der Text der täglichen Erinnerung kennt Haken aus Claude-Widgets erst, wenn Sabrly offen war; Haken brauchen kurz Internet.
- **Claude-Widgets:** Der Auszug trägt `m` = `{u: Adresse, k: Zugang, g:{Eingangs-Kennung: Gruppe}}`; `ruhe()` in `verbindung.js` ruft nach jedem Haken `/still`. `bauen.mjs` trägt den Host aus `PUSH_URL` bei „Sabrly Gebet“ und „Sabrly Heute“ ein; ändert er sich, beide neu hochladen.

### Claude-Widgets mit Verbindung zu Sabrly (seit 23.12.2026, Kopf von `dev/src/js/widgets.js`)

- Fünf Artefakte, jede Größe ist ein eigenes Bild; jedes wird **einzeln** mit einem Code verbunden (`storage` gilt je Artefakt):
  - „Sabrly Gebet“ `1e6589fd-322a-4324-b7b3-247b2631b4ae`: klein = nächstes Gebet, mittel/groß = Gebetsbahn zum Abhaken, Taste im Kontrollzentrum. Sperrbildschirm: rund = Name, Zeit und Ring, Rechteck = Countdown und Gebetsbahn.
  - „Sabrly Heute“ `2bc676bb-edc5-49e1-b58f-080b3b54df18`: klein = Fensterrose, mittel = Rose und Liste zum Abhaken, groß = Rosenmonat (alles geschafft = goldene Rose). Sperrbildschirm: Fensterrose, im Rechteck mit dem, was offen ist.
  - „Sabrly Schicht“ `e5c98b72-5ca7-496b-9605-4fc5fd3b0d8c`: klein = Schicht von heute (läuft: „noch 1:39“) und Bänder der nächsten Tage, mittel/groß = Schichtwoche mit Terminen und Training, Pfeil zeigt 30 Min. lang die nächste Woche. Keine Gebete, kein Abhaken (Wunsch vom 23.12.2026: das zeigen die anderen). Ohne Kalender nimmt es die Schicht aus der Trainingswoche.
  - „Sabrly Essen“ `3236591d-de93-45f0-84df-d81895b79f9d`: Schale, was an Kalorien und Protein fehlt; über dem Ziel nur der Stand, ohne Wertung. Tippen auf die Schale aktualisiert. Dazu das Glas Wasser mit „+ Glas“ in jeder Größe und als Taste fürs Kontrollzentrum (`control`); ist Wasser aus (`u` fehlt im Auszug), sieht es aus wie ohne.
  - „Sabrly Spruch“ `f2d6f04a-b380-418c-a8c4-286604797e29`: Spruch so groß, wie er passt; groß dazu die Rose.
- **Was „offen“ heißt** (`dinge()` in `habits.js`): laufendes und verpasste Gebete, wichtige fällige Aufgaben, Habits von heute (Wochen-Habits erst, wenn das Ziel knapp wird), übrige fällige Aufgaben. Aufgaben ohne Datum zählen nicht. Abgehaktes bleibt 10 Min. an seinem Platz.
- **Sperrbildschirm:** alles in Weiß (`INK`, nicht `primary`, das wird schwarz) und nur über Deckkraft und Form unterschieden, iOS nimmt die Farben weg.
- **Hilfskonto statt Passwort:** Sabrly legt `w-…@widget.sabrly.invalid` an (Zugang im eigenen Dokument `wid` `{u,e,p,t}`). Dort liegen `auszug` `{j: JSON-Text, at}` (schreibt nur Sabrly) und `ein` `{o:{Kennung: JSON-Text}}` (Eingang, schreibt das Widget).
  Alle Widgets teilen sich ein Hilfskonto. „Alle Widgets trennen“ löscht es samt Daten. `firestore.rules` blieb unverändert.
- **Verbinden:** Widget legt einen Briefkasten `k-<code>@widget.sabrly.invalid` an und zeigt den Code (8 Zeichen); in Sabrly eingeben (Einstellungen → Widgets); Sabrly legt den Schlüssel hinein; Widget holt ihn („Code eingegeben“) und löscht den Briefkasten. Nach 15 Min. räumt Sabrly auf.
  Zugangsschlüssel entstehen erst zur Laufzeit im `storage` des Widgets, **nie** im Code oder in `state`.
- **Eingang:** `p_<Tag>_<0–4>` `{v,m}` · `h_<Tag>_<Habit>[#Teil]` `{v,b}` · `t_<Aufgabe>` `{v}` · `g_<Tag>_<Kennung>` `{q,a}` oder `{x:1}` = ein Glas Wasser (in Sabrly mit der Kennung `g<Kennung>`). `wNimm()` übernimmt beim Öffnen von Sabrly, jeder Haken darf mehrfach kommen; gelöscht werden nur gelesene Kennungen (Vorbedingung `updateTime`).
  Zurücknehmen geht nur für das, was das Widget selbst eingetragen hat (gleiche Minute), im Widget 10 Min. lang über „Rückgängig“.
- **Auszug** (`wAuszug()`): Habits, letzte Tage (für den Rosenmonat ab Monatsanfang), Gebetszeiten −8 bis +40 Tage, offene Aufgaben, Trainingswochen mit Schicht, `k` = Schichten und Termine für 42 Tage, Sprüche für 14 Tage, Ernährung von heute, `u` = Wasser von heute (`i` = Gläser vom Widget, die schon mitgezählt sind, sonst zählt das Widget sie doppelt). Reicht für alle geplanten Widgets. Nichts Privates darüber hinaus (Stimmung, Notizen, Name).
- **Scriptable** (v16, `widgetHaken`) liest den Eingang mit und rechnet die Haken ein, damit keine Erinnerung mehr kommt. Es schreibt dabei nichts und leert nichts.
- **Ändern:** `bash dev/widgets/pruefen.sh <name>` (braucht den Skill `iphone-widget-builder`) baut und prüft zwei Fassungen: `out/<name>` (kommt ins Artefakt, startet unverbunden) und `out/<name>-probe` (schon verbunden, Beispieltag, nur zum Ansehen; andere Tageszeit mit `PROBE_ZONE=Asia/Dubai`, anderer Wochentag mit `PROBE_TAG=0–6`, anderer Fall mit `PROBE_FALL=fertig|leer|viel`). Bilder ohne Rundenzählung: `check.mjs <Ordner> --pictures --no-rounds`.
  Danach `check.mjs out/<name> --page` und als neue Version **desselben** Artefakts hochladen (`preview.json`, `widget.js`, `widget.json`). Gewollt sind in der Probe die weichen Zeilen `reach(small)`/`reach(large)` (Gebet, Heute) und `medium shows what small shows` (Spruch).
  Neuer Host oder Connector im Widget setzt dessen `state` zurück; `storage` (Verbindung) bleibt, und das Widget findet beim nächsten Laden von selbst zurück.
- Mit Freunden: Claude-Widgets lassen sich **nicht teilen** (Claude-Hilfe, Stand 23.12.2026), der Link öffnet sich nur bei Zeynel. Freunde bräuchten ein eigenes Widget und Claude Pro, Max oder Ultra. Das kleine Scriptable-Widget gefällt Zeynel nicht und soll nicht an Freunde gehen (24.12.2026); für ihre Mitteilungen brauchen sie nur Sabrly selbst (siehe „Mitteilungen direkt aus Sabrly“).

### Training (`S.training`, siehe Kopf von `dev/src/js/training.js`)

- `days:[{id,name,sub,col,blocks}]`, `ex` (eigene Übungen), `weeks:{Montag:{d:{0..6:[ids]}, s:{0..6:'F'|'S'|'N'}}}` (Plan + Schicht),
  `habit`/`rhabit` (Habit für Training/Lauf, automatisch abhaken), `hr` (Pulsgrenze locker), `snd`, `wake`.
- Baustein: `{k:'ex',id,e,p:[{k,r}],lo,hi,rest,note}` oder EMOM `{k:'emom',id,v,n,it:[{e,r,k}],note}`.
  EMOM hinzufügen: Auswahlseite `pick` (Modus `add` = Trainingstag, `wadd` = nur heute) zeigt „EMOM“ oben (`pkemom` → `newEmom()` → Seite `blk`, gespeichert erst mit „Sichern“).
- Session pro Tag: `tr:[{id,day,n,st,en,lt?,feel,x:[{b,e,s:[{k,r,q?,t?}]} | {b,em:{v,n,it,ok}}]}]`. `q` = RIR 0–4 (4 = „4+“), fehlt, wenn nicht gewählt.
  `t` = Sekunden seit Start `st`, gesetzt beim Abhaken (nicht beim Nachtragen/Bearbeiten; Abhaken zurücknehmen löscht es). `lt:1` = nachgetragen (Minuten geschätzt).
- Aufwärmen: `tr[].wu:{m?,t:['rad'|'band'|'mob'|'sets']}` – `m` = Minuten von Trainingsstart bis zum ersten abgehakten Arbeitssatz **oder EMOM-Beginn** (`wFs`/`emBegun`, `UI.w.fs`, nur für heute;
  Uhr `#wwu`), `t` = Auswahl. Aufwärmsätze liegen **getrennt** in `x.ws:[{k,r}]` (im Trainingsmodus `sets[].w=1`, Satznummer antippen = Schalter, ⋯ → „Aufwärmsatz davor“ fügt vorn ein) –
  `x.s` enthält nur Arbeitssätze, darum ignorieren Progression, PRs, Tonnen, Wochensätze, `lastFor`/`histFor` sie automatisch. Im Trainingsmodus überall `wDone(s)` (= erledigt und nicht `w`) und `wNo(x,j)` (Arbeitssatz-Index) benutzen.
- Notiz pro Übung: `x.nq:[Index in NQ]` (Schnellauswahl) + `x.n` (Freitext, ≤ 200); Trainingsmodus: `nq`/`nt`, `UI.wno` = geöffnetes Feld. `noteTxt()`, `wuTxt()` für Anzeige und Claude-Text. Beim nächsten Training „Notiz letztes Mal“ (`ln`). Nur für normale Übungen, nicht für EMOM-Blöcke.
- RIR: Reihe `.trir` unter jedem abgehakten Satz (`wrir`); beim Abhaken vorbelegt mit dem vorigen Satz derselben Übung, sonst dem letzten Training.
  `suggest()`: RIR 0 → halten; alle ≥ 3 → +2 Wdh./+10 s, alle 4+ am oberen Ende → doppelter Gewichtsschritt. `feelFromRir()` belegt „Wie schwer war's?“
  beim Beenden vor (Ø ≤ 1 hart, ≥ 3 leicht; `UI.w.feelAuto`, wird nicht gespeichert). „Für Claude kopieren“: `× 10 (RIR 2)`.
- Lauf: `run:[{id,t:'easy'|'iv',dur,km,hr,max,iv,g}]`; Plan-Einträge `@L` (locker) / `@I` (Intervalle).
- **Zeiten** (`wTimes(W)`, `timesCard(W)` in `training.js`; Text in `sessText`): Sätze mit `t` nach Zeit sortiert, Lücke zwischen zwei Sätzen derselben Übung = Pause,
  zwischen verschiedenen = Wechsel, erster `t` = „bis zum ersten Satz“ (Aufwärmen/Aufbau – Grundlage für Punkt „Aufwärmen“). Lücken > 15 min (`TCAP`) zählen nicht in die Schnitte.
  Zeit je Übung = Summe der Lücken, die an ihren Sätzen enden.
  Haken = Satz**ende** → Pause/Wechsel/`lead` ziehen die geschätzte Dauer des nächsten Satzes ab (`setDur`: 3 s je Wdh. `SREP`, bei `time` die Sekunden, `sd` ×2, + 5 s `SSET`); `span` und `dur` bleiben echte Zeit (seit 15.11.2026). Braucht ≥ 2 Sätze mit `t`; sonst keine Anzeige (alte Einheiten).
- **Zusammenfassung** (`pWSum`, Seite `wsum`, Aktion `wview`): Antippen eines gespeicherten Trainings; „Bearbeiten“ → `wedit` (Swipe „Ändern“ geht direkt dorthin).
  `wFromSess(d,s,edit)` baut den Arbeitszustand aus einer gespeicherten Einheit (für Bearbeiten und Zusammenfassung). Bestwerte dort nur gegen frühere Einheiten (`histFor(e,b,bef)`).
  Nach „Sichern“ im Bearbeiten kehrt man in die Zusammenfassung zurück, wenn man von dort kam.
- **Stand einer Übung** (seit 24.12.2026): eine Übung hat überall denselben Stand. `exStand(e)` = Gewicht und Wdh. vom letzten Mal, Pause/Bereich/Satzzahl/Notiz aus dem zuletzt benutzten Baustein, sonst aus der Einheit (`x.pa`, `x.lo`, `x.hi`).
  `exNeu(e)` baut damit neue Bausteine (überall statt fester Vorgaben benutzen), `exFrisch(D)` füllt unberührte. **Die Pause gehört zur Übung:** `exPause(e,v,tag)` überträgt eine Änderung auf alle Tage; Supersätze bleiben außen vor. Alte, bewusst verschiedene Pausen werden nicht von selbst angeglichen.
- **Mehrere Einheiten am Tag** (24.12.2026): `dayCards` hängt an jeden Tag bis heute, an dem schon etwas geplant oder gemacht ist, die Reihe `#tmehr` an („Weiteres/Anderes Training“ → `wfree`, „Lauf eintragen“ → `runnew`). Vorher gab es die Knöpfe nur an leeren Tagen. Kein Trainingsknopf, solange eins läuft; kein Laufknopf, solange ein geplanter Lauf offen ist.
- **Freies Training** (seit 24.12.2026, `wStartFrei`, `wFrei(W)` = `W.day===''`): in der Auswahl `wfree` ganz oben (`wfrei`), startet leer und öffnet gleich die Übungsauswahl. Alles ohne Baustein (`blockOf` = null), darum speichert jede Übung `pa/lo/hi` selbst.
  Name kommt beim Sichern aus den Hauptmuskeln (`wName`, auch nach dem Bearbeiten). `wBelegt(day,d)` = läuft schon etwas, dann dorthin. Pausenleiste steht auch auf der Übungsauswahl.
  Übungsauswahl beim Hinzufügen (`pickHTML`, `add`/`wadd`): EMOM, „Zuletzt gemacht“ (8, mit Stand aus `pickStand`), „Alle Übungen“; mit Suche oder Muskel eine Liste, Gemachtes zuerst.
- **Training verkleinern** (seit 24.12.2026, Ende von `training.js`): `wAb()` = Blatt gleitet herunter, `wAuf()` = zurück an dieselbe Stelle (`UI.wy`; `UI.uy` = Stelle der Seite darunter). Leiste `#wbar` (`wbar()`, `wbAn()` sagt, wo sie steht), `body.wlauf` erhöht `--tabh`.
  Ziehen = `ZUG`; die Berührungs-Lauscher (nicht passiv) hängen nur auf der Trainingsseite (`zugHoeren`), sonst ruckelt das Scrollen. `renderIdle` wartet, solange gezogen wird. Die Pause überlebt einen Neustart (`rs` in `:wo`). „Verwerfen“ steht nur ganz unten.
- **Pausenende** (seit 25.12.2026): Ton `beep()` in `rueckblick.js`. Normal mischt er sich unter Musik, schweigt aber bei stummem iPhone (iOS behandelt Web Audio so). Schalter `T.laut` („Auch bei stummem iPhone“, nur wo es `navigator.audioSession` gibt): Art `playback` erst im Moment des Tons, danach AudioContext schließen,
  sonst läuft fremde Musik nicht weiter. Ein neuer AudioContext geht nur bei einem Tipp (`acUnlock` bei jedem Haken). Mehr als 4 s verspätet: kein Ton.
  Mitteilung: Schalter `T.pm` (Standard aus), `pzMelden()`/`pzSend()` in `mitteilungen.js`, eigener Weg `/pause` am Dienst: höchstens eine, nur für das Gerät, das trainiert. Nur in Sabrly, nicht im Skript.
- **Beenden vergessen** (`wErinnern`, Schalter `T.rem`): ab 60 Min. alle 15 (`W.er` = zuletzt gemeldet). Wer trainiert, bekommt eine Meldung; nach 15 Min. ohne Haken kommt das Fenster `wlang`. `wLetzt(W)` = letzter Haken (`W.la` oder `t`), `wEnde(W)` = so lange zählt die Zeit, `W.bj` = „Bis jetzt zählen“.
  Ein vergessenes Training mit Sätzen bleibt 14 Tage erhalten (`wRestore`), vorher ging es nach einem Tag verloren.
- **Letzte Trainings** (`#tlast`, immer ganz unten in `vTraining`): Krafttrainings (`sessRow`), Läufe (`runRow(d,r)`) und reine Garmin-Einheiten gemischt nach Datum, max. 5; ab der sechsten Knopf „Ganzer Verlauf“ → Seite `thist` (`pTHist`,
  `histAll()`, nach Monaten gruppiert, Filter Alle/Kraft/Laufen in `UI.page.f`). `runRow` nutzt auch „Letzte Läufe“ (`pRuns`).
- **Supersatz:** `ss` (Kennung) auf Baustein, Trainingsmodus-Eintrag und gespeichertem `x[]` – gilt nur für **direkt aufeinanderfolgende** Einträge mit gleichem `ss`
  (`ssRun(L,i)` liefert die Indizes, `ssClean(L)` entfernt verwaiste `ss`; nach jedem Umsortieren/Entfernen aufrufen). Im Training: `wCur` wählt abwechselnd die Übung mit den wenigsten
  erledigten Arbeitssätzen, `wRestAfter` startet die Pause erst nach der Runde (Pause der letzten Übung, nur dort das Pausen-Rad). `wTimes`: Rückkehr zur ersten Übung = Pause, Wechsel im Supersatz zählt nicht als Übungswechsel.
  Verbinden/Trennen/Entfernen über ⋯ (`wmore` → `wsson`/`wssoff`/`wdelex`, Schalter `ssperm` = auch im Trainingstag, `ssPlan`); im Trainingstag Verbinder `blkss` (`ssLink`).
- Notizfeld im Training ist ein `<textarea data-wn>` (wächst per `noteFit`, Enter = fertig, Zeilenumbrüche werden zu Leerzeichen).
- „Letztes Mal“ (`lastFor`) = jüngste Einheit mit dieser Übungs-ID, **egal an welchem Trainingstag** (Baustein `b` zählt seit 15.11.2026 nicht mehr), ebenso `plateau`. EMOM-Runden zählen nicht. Verschiedene IDs (z. B. `curls` Maschine vs. `kcurls` Kabel) sind verschiedene Übungen.
- Doppelte Progression; „Hart“ hält das Gewicht; Plateau = 5 Einheiten ohne Fortschritt; Wochensätze je Muskel
  (`MUS`: Brust, Rücken, Schultern, Bizeps, Trizeps, Beine, Core).

## Garmin (Widget, `widget/sabrly-widget.js`, Abschnitt „Garmin (Personal API)“)

- Basis `https://personal.connectapi.garmin.com`. Token: `POST /personalapitoken-service/personal-api/personal-api-key/token`
  mit `Authorization: ApiKey <schlüssel>` → JWT (24 h, im Schlüsselbund gecacht). Danach `Authorization: Bearer <jwt>`.
- Genutzt: Aktivitätsliste (`/activitylist-service/activities/search/activities`), Details (`/activity-service/activity/{id}`),
  Aufzeichnung als ZIP (`/download-service/files/activity/{id}`). `/splits`, `/exerciseSets`, `/hrTimeInZones` gibt es **nicht** (404).
- Das Widget entpackt das ZIP (eigenes inflate) und liest die FIT-Datei selbst (`fitParse`); getestet gegen den offiziellen Garmin-Decoder.
- Ablauf: Widget prüft höchstens alle 20 min (2 Einheiten pro Aktualisierung); in Scriptable „Garmin → Jetzt abrufen“ holt alles der
  letzten 14 Tage. Ob eine Einheit schon da ist, entscheidet **nur** Firestore (+ `gdel`) – so kommt ein Import zurück, falls die App ihn
  beim gleichzeitigen Speichern überschrieben hat. Habit-Haken nur für heute/gestern.
- Läufe → `run[]` mit `g` (Uhrwerte): `km` (Splits mit Puls, Kadenz, Höhe), `seg` (Abschnitte), `lap`, `z`/`zb` (Zonen), `cv` (Verlauf je Minute:
  Pace/Puls/Kadenz/Höhe), `dc` (aerobe Entkopplung, nur ohne Intervalle), `ivx` (erkannte Intervalle), `v` (Auswertungs-Version `GV`, aktuell 3).
  Läufe mit `g.v < GV` lädt das Widget neu und wertet sie neu aus (selbst geänderte Intervalle bleiben).
- Intervall-Erkennung: (1) Runden mit Pause (Workout der Uhr); (2) Lauf/Geh-Abschnitte der Uhr – nur echte Gehpausen ≥ 40 s, ≥ 2 gleich lange
  Läufe direkt hintereinander, Pausenanteil ≥ 8 %; (3) Trabpausen am Tempo (`gPaceSegs`): zwei Tempos ≥ 22 % auseinander, ≥ 3 gleiche
  schnelle Blöcke (2, wenn Plan `@I`). Davor/danach = Ein-/Auslaufen (`seg[].p = 'e'/'a'`). Plan `@L`/`@I` entscheidet den Typ.
- Kraft und Sonstiges (ab 20 min, kein Gehen) → `ga[]`; die App ordnet Garmin-Kraft der Sabrly-Session mit der nächsten Startzeit zu.
- Zeynels Stand: Uhr mit metrischen Einheiten, Auto-Lap 1 km. Erster Schlüssel am 10.11.2026 für 30 Tage erstellt
  (seit ~10.12.2026 abgelaufen; neu erstellen in Garmin Connect, in Scriptable „Schlüssel ersetzen“ – erst, wenn Zeynel wieder will).

## iPhone-/PWA-/Scriptable-Eigenheiten (hart erarbeitet)

- Zeit-Rad: transparentes `<input type=time>` über dem Feld (Minuten:Sekunden).
- Haptik-Overlays (iOS-Schalter-Trick) blockieren das Scrollen → nur auf Elementen ≤ 120×64 px.
- Gummiband-Scrollen überall: `body` `min-height: calc(100dvh + 1px)`; Zeilen mit `touch-action: pan-y`.
- Animationen aus (`data-motion="aus"`): Seitenwechsel als kurzes Überblenden (`rmfade`) statt ohne Übergang.
- Datumsfelder: `-webkit-appearance:none` und `min-width:0`, sonst ragen sie über den Rand.
- Ton: Web Audio erst nach Tipp entsperren, `navigator.audioSession.type='transient'`; im Lautlos-Modus evtl. stumm → grünes Aufleuchten als Ersatz.
- Bildschirm an: Wake Lock API während des Trainings.
- Seiten breiter als der Schirm nach Übergängen: `html{overflow-x:clip}` (nicht `hidden`). **`body` bekommt kein `overflow`:** neben `clip` auf `html` wird `body` sonst selbst zum Scroll-Behälter, klebende Kopfzeilen
  rutschen um die Statusleiste nach unten und verdecken die erste Zeile (Fehler in den Einstellungen, 22.12.2026).
- Kleine Kreise (Haken, +, ×) haben per `::before` eine größere Tippfläche.
- Mitteilungen von Scriptable und Widgets können die Home-Bildschirm-PWA **nicht** öffnen (eigene Mitteilungen von Sabrly schon) → Inhalte direkt in die Mitteilung schreiben.
- Scriptable: Widgets haben wenig Zeit/Speicher → Garmin-Import im Widget begrenzt (Zeitbudget, wenige Einheiten).

## Offene Liste

Mit Zeynel besprochen am 11.11.2026, Reihenfolge = Vorschlag (oben zuerst). Gebaut und aus der Liste gestrichen (11.11.2026): „Zeiten automatisch“, „Zusammenfassung wieder ansehen“, „Notiz pro Übung“, „Aufwärmen“; (13.11.2026): „Supersätze“, Übung im Training entfernen, größeres Notizfeld; (15.11.2026): Pausen ohne geschätzte Satzdauer; (29.11.2026): Gebets-Erinnerung alle 15 Min.; (22.12.2026): Überarbeitung der ganzen App, EMOM überall hinzufügen, Erinnerungen über den 3. Tag hinaus, Claude-Widget; zweite bis vierte Runde nach seiner Rückmeldung (hell/dunkel, Verläufe je Seite, Verlauf aller Trainings, stehende Farbe, Fensterrose, Profilbild); (23.12.2026): Schichtkalender mit Mustererkennung, Termine, Umbau „Sabrly Schicht“; sechste Runde: Kurzwahl, kleine Fenster, Einträge im Monat, neues Kopfbild, Wischen, Liste ohne Schwein, Tag endet um 6 Uhr, neue Verläufe, Habits in Pflaume, größerer Spruch; übersichtliche Essenssuche (eine Zeile je Sorte), Liste ohne Wild und alkoholische Getränke; Wasser in App und Widget; (24.12.2026): Training verkleinern, ein Stand je Übung, Erinnerung ans Beenden, freies Training, Blätter herunterwischen. Später möglich: Garmin-Puls je Übung aus der Kraft-Aufzeichnung über die Satz-Zeitstempel `t`.

- **Mitteilungen direkt aus Sabrly** (24.12.2026 live, Dienst `https://sabrly.sabrlyzet.workers.dev`): Erste Mitteilung kam am 24.12.2026 auf Zeynels iPhone an. Rückmeldung aus dem Alltag abwarten (Gebet, Training, gesperrt, Haken im Widget, Freunde). Kommen sie zuverlässig: Schalter „Zusätzlich über Scriptable“ aus.
- **Training:** Rückmeldung einholen – klappt das Herunterziehen am echten iPhone, ist die Pause der Brustpresse jetzt überall gleich, kommen die Erinnerungen bei gesperrtem iPhone (Automation mit WhatsApp und YouTube ist eingerichtet)?
- Ernährung: Rückmeldung von Zeynel einholen – **Scanner am echten iPhone mit 5 Produkten**, Ziele eingetragen, stimmen die Portionen der türkischen Gerichte, gefällt das Orange, passt das Glas Wasser (auch die Taste fürs Kontrollzentrum). Freiwillig: Formular „API usage“ bei Open Food Facts ausfüllen (muss Zeynel selbst machen). Foto-Erkennung höchstens später.
- **Schichtkalender:** Rückmeldung einholen – stimmt die gewählte Gruppe mit dem Aushang überein, wie heißen die vier Gruppen im 28-Tage-Plan, passt das Muster der fünf Gruppen auch ab Juli 2027 (das Foto zeigte nur bis Juni)?
- **Claude-Widgets:** Rückmeldung zu Schriftgrößen und zu den neuen Sperrbildschirm-Fassungen holen. „Sabrly Schicht“ hat Zeynel am 23.12.2026 umgebaut haben wollen (zeigte vorher Gebet, Training und Offenes). Das alte Widget „Gebetszeiten“ ist gelöscht.
- **Vom 25.12.2026, Rückmeldung einholen:** Name oben jetzt frei vom Schleier (Farbe und weiße Uhr hat Zeynel bestätigt)? Hört man das Pausenende mit „Auch bei stummem iPhone“, und läuft die Musik danach von selbst weiter? Kommt „Pause vorbei“ pünktlich, auch gesperrt?
- Animationen: gebaut sind Blatt über stehender Farbe, Farbwechsel vom Reiter aus, aufblühende Rose. Dazu seit der fünften Runde App-Start, Haken und „Alles geschafft“ samt Schalter „Animationen“. Nicht gebaut, weil zu gewöhnlich: Zahlen zählen hoch. Ideenquelle von Zeynel: prompt-motion.com (in Claude Code nur mit Netzfreigabe erreichbar).

Später / Ideen: alternative Übungen (erst wenn Zeynel regelmäßig im Gym trackt), Körpergewicht/Bauchumfang,
Intervall-Farbe Pink statt Orange (falls es ihn stört). Aufräumen auf GitHub: Branch „probe“ löschen (macht Zeynel).
