# Sabrly – Projektwissen für Claude

Lies diese Datei zuerst. Sie enthält, was jede Sitzung braucht. Einzelheiten je Bereich stehen in `dev/doku/`: **Vor Arbeit an einem Bereich dessen Datei lesen**, die übrigen nicht.
**Am Ende jeder Sitzung:** Neues dort eintragen, wo es hingehört (Bereich → `dev/doku/`, Allgemeines → hier), Überholtes ersetzen statt anhängen, Erledigtes aus der offenen Liste streichen. Diese Datei bleibt unter 14 KB.

| Arbeit an … | Lies vorher |
|---|---|
| Speichern, Abgleich, Datenmodell, Datum, Start, `sw.js` | `dev/doku/daten.md` |
| Aussehen, Bewegung, Bedienung, iPhone-Eigenheiten | `dev/doku/oberflaeche.md` |
| Training, Läufe | `dev/doku/training.md` |
| Essen, Wasser, Lebensmittelliste | `dev/doku/ernaehrung.md` |
| Schichtkalender, Termine | `dev/doku/kalender.md` |
| Kaaba-Kompass, Ortsliste | `dev/doku/kompass.md` |
| Mitteilungen, Dienst bei Cloudflare | `dev/doku/mitteilungen.md` |
| Claude-Widgets | `dev/doku/claude-widgets.md` |
| Garmin, Scriptable-Skript | `dev/doku/garmin.md` |

## Worum es geht

Sabrly ist Zeynels persönlicher Habit-Tracker mit Training, Läufen, Gebeten, Aufgaben, Schichtkalender und Ernährung (beide abschaltbar) und Wochenrückblick. Auch Freunde nutzen die App, jeder mit eigenem Konto.

- **App:** eine einzige Datei `index.html` (Vanilla JS, keine Bibliotheken), als PWA auf dem iPhone-Home-Bildschirm. Live: https://zetzet38.github.io/Sabrly/ (GitHub Pages, Branch `main`).
- **Konto und Abgleich:** Firebase Auth + Firestore (`config.js`, `firestore.rules`; die Regeln im Repo sind nur eine Kopie, live seit 26.12.2026).
- **Mitteilungen:** eigener kleiner Dienst bei Cloudflare (`server/mitteilungen.js`, Web Push).
- **Scriptable-Skript** `widget/sabrly-widget.js`: Mitteilungen auf dem alten Weg, Garmin-Import, kleines Status-Widget.
- **Claude-Widgets:** fünf private Artefakte in Zeynels Claude-Konto (Gebet, Heute, Schicht, Essen, Spruch), mit Sabrly verbunden.
- **Umgebung** für Claude Code: „Sabrly“ wählen, dort sind Open Food Facts, blsdb.de, GitHub Pages und der Dienst freigegeben.
- **Sprache:** Oberfläche und Texte Deutsch, Du-Form. Zeynel arbeitet Schicht (Tagesbeginn einstellbar, `dayStart`).

## Arbeitsweise mit Zeynel

- Antworten auf Deutsch, kurz und direkt, mit genauen Schritten. Nach „los“ keine Prototypen, direkt bauen.
- Anspruch: „absolut premium“ im Stil von Apple und Garmin, Fokus auf das Wichtigste, nichts Überflüssiges, kein Komplett-Redesign. Neue Funktionen nur, wenn man sie wirklich benutzt. Bei neuen Funktionen erst Entwürfe als iPhone-Bilder zeigen und auf das Ja warten.
- Texte in der App kurz, keine Emojis (außer den selbst gewählten Habit-Symbolen). Geschmack im Einzelnen: `oberflaeche.md`.
- Sichtbare Änderungen vor dem Veröffentlichen per Screenshot prüfen (iPhone-Breite 390 px, mit iPhone-Rand).
- Getestet wird auf dem iPhone. Nach App-Änderungen Sabrly **komplett schließen und neu öffnen**. Änderungen am Skript kommen von selbst, Claude-Widgets müssen neu hochgeladen werden.
- Den Garmin-Schlüssel nicht von selbst ansprechen. Er gehört **nie** in Chat, Repo oder Firestore, nur in den iPhone-Schlüsselbund.

## Regeln, die immer gelten

- **Live stellen nur nach Zeynels Ja**, auch keinen Pull Request ohne Auftrag. Ein Ja zum Bauen ist noch kein Ja zum Veröffentlichen.
- **Echte Daten bei Firebase und Cloudflare nicht anfassen**, auch nicht zum Testen: dafür gibt es die Nachbauten.
- **Es dürfen nie Daten verloren gehen.** Geschrieben wird nur über die vorhandenen Wege: `touch(k)`, `eKeep`, `kSichern`, `setPic` … Nie ein eigenes `set` auf ein Dokument.
- **Altes muss weiter gehen:** gespeicherte Daten in Firestore und localStorage, alte App mit neuem Dienst und neue App mit altem Dienst (sie gehen nie im selben Moment live, und manche Handys haben noch die alte App offen).
- **Neues speichern:** Unbekannte Felder in `S.training` löscht eine noch offene alte App, in `S.settings` und den Monatsdokumenten nicht. Neues muss auch im Abgleich zweier Geräte heil bleiben (Test `netz`).
- Werte eines Habits an einem bestimmten Tag immer mit dem Ziel von damals: `tgt(h,d)`, `scheduled(h,d)`, `wziel(h,ws)` (`daten.md`).
- Firestore: keine Arrays direkt in Arrays, kein `undefined`. Darum überall Objekte in Listen.
- **Neuer Dokumentname in Firestore:** Die Regeln lassen nur bekannte Namen zu. Erst `firestore.rules` ergänzen und von Zeynel in der Konsole veröffentlichen lassen, dann die App live stellen. Der Nachbau `fbmock.js` prüft das nicht.
- Alle JS-Dateien teilen sich **einen Namensraum**: Ein doppelt vergebener Name heißt, dass die App gar nicht startet. Auch Schlüssel in `ACT`, `PAGES` und `ICO` nie doppelt vergeben (Test `kaa`).
- Tage nur mit `today()`, `kalTag()`, `addDays()` rechnen, nie mit Millisekunden.
- In `wrangler.jsonc` Name, Klassennamen und `migrations` nie ändern: Daran hängen die Pläne aller Konten und der Schlüssel, mit dem alle Geräte angemeldet sind.
- Das Repo ist **öffentlich**: keine Geheimnisse, keine Namen, Orte oder Arbeitgeber, auch nicht in Testdaten und Commit-Texten. Sicherheitslücken nur im Chat beschreiben, nie in Dateien, Commits oder Pull Requests.
- **Fremde Dienste** nur kostenlos und nach Zeynels Ja. Vorher sagen, was sie erfahren; geladen wird erst nach Zustimmung in der App.
- Fehler erst nachstellen, dann einen Test schreiben, der rot ist, dann reparieren. Tests nie abschwächen.

## Dateien

`index.html` ist **gebaut** (`dev/build.py` aus `dev/src/`, die Reihenfolge der Teile steht oben im Skript), ebenso `essen/lebensmittel-3.json` und `dev/widgets/out/`: nie von Hand ändern.

| Pfad | Was |
|---|---|
| `dev/src/shell.html`, `dev/src/css/` | Gerüst; `app` (Farben, Grundbausteine, Heute, Habits, Aufgaben, Gebet), `kompass`, `training`, `komplexe`, `week`, `essen`, `kalender`, `bars` |
| `…/js/core.js`, `store.js`, `abgleich.js` | Helfer, Datenmodell, Normalisieren; Anmeldung, Speichern, Zuhören; Zusammenführen mit dem Konto |
| `…/js/views.js`, `gebet.js`, `symbole.js` | Heute, Habits, Aufgaben, „liegen geblieben“; Gebetszeiten, Wertung, allgemeine Aktionen (`ACT`); alle Symbole (`ICO`, eine Strichstärke) |
| `…/js/kompass-daten.js`, `kompass.js` | Kaaba-Kompass: Rechnen (Richtung, Missweisung, Sonne); Seiten, Sensor, Straßenkarte |
| `…/js/training.js`, `training-seiten.js`, `training-aktionen.js`, `uebungen.js`, `komplexe.js`, `laufen.js` | Training: Logik und Trainingsmodus, Unterseiten, Aktionen; Übungsbibliothek `LIB`; Kettlebell-Komplexe; Läufe und Garmin-Anzeige |
| `…/js/essen-daten.js`, `essen.js`, `wasser.js`, `scanner.js` | Ernährung: Daten und Suche, Seiten, Wasser, Barcode |
| `…/js/kalender-daten.js`, `kalender.js` | Schichtsysteme `KSYS`, Mustererkennung, Termine; Seiten |
| `…/js/mitteilungen.js`, `widgets.js` | Plan der Mitteilungen und Abgleich mit dem Dienst; Verbindung zu den Claude-Widgets |
| `…/js/bedienung.js`, `bewegung.js`, `einstellungen.js`, `rueckblick.js`, `foto.js` | Gesten, Ereignisse, Start; Animationen; Einstellungen; Wochenrückblick, Pausen-Ton, „Für Claude kopieren“; Profilbild |
| `sw.js` | Service Worker (Regeln in `daten.md`) |
| `server/mitteilungen.js`, `wrangler.jsonc` | Dienst, ein Merge auf `main` spielt ihn ein |
| `widget/sabrly-widget.js`, `loader.js` | Scriptable-Skript (erste Zeile = Version, bei jeder Änderung hochzählen) und sein Mini-Lader |
| `dev/widgets/` | Quellen der Claude-Widgets |
| `dev/essen/`, `dev/kompass/` | Quellen der Lebensmittelliste; Umrisse der Länder und Missweisung |
| `scanner/`, `fonts/`, `dev/icon/icon.svg` | zxing-wasm 3.1.9 unverändert; Barlow Condensed und Instrument Serif (OFL); Vorlage des App-Symbols |
| `gebetszeiten/`, `scripts/gebetszeiten.mjs` | Gebetszeiten, ein täglicher Lauf auf GitHub hält sie aktuell |
| `README.md` | Doku für Zeynel, bei neuen Funktionen ergänzen |

## Bauen und testen

```bash
cd dev && npm install          # einmal pro Umgebung (@garmin/fitsdk, fflate, miniflare)
python3 dev/build.py           # baut index.html
bash dev/test.sh               # alle Tests, Ziel: „ALLES GRÜN“
```

- `test.sh` führt alles gleichzeitig aus (knapp 2 Min.). Nichts anderes nebenher laufen lassen, sonst kippen Tests mit Uhrzeiten. Stand 01.01.2027: Skript 329 Tests, Claude-Widgets 61 und 182, Dienst 66, Gebet 5 und 57, Garmin-Aufzeichnungen 98, Web-App 2339, App mit Claude-Widgets 29, App mit Dienst 18.
- Playwright und Chromium sind in den Cloud-Umgebungen vorinstalliert, **nicht** neu installieren.
- **Einzelne Teile:** nach `python3 dev/tests/web/build_harness.py` einen Server in `dev/tests/web` starten, dann `PORT=… node dev/tests/web/runweb.js <Filter>`:
  `run` Basis · `train` · `kom` Komplexe · `kaa` Kaaba-Kompass · `ern` · `kal` · `wid` Seite „Widgets“ · `mit` Mitteilungen · `bed` Bedienung · `auth` Anmeldung, Kontowechsel · `nav` · `nocfg` ohne `config.js` · `netz` ohne Netz, zwei Geräte, voller Speicher (`NETZ=<Text>` wählt aus) · `worker` Service Worker (`SW=<Text>`) ·
  `rand` jede Seite mit iPhone-Rand bei 320, 360 und 390 px · `start` · `zug` echte Berührungen.
- **Nachbauten:** `fbmock.js` = Firebase (lehnt wie das echte Arrays in Arrays und `undefined` ab). Mit localStorage `fb-fest` übersteht er einen Neustart; Schalter `__netz(false)`, `__verloren` (kommt an, Antwort nicht), `__lat`, `__denyWrites`, `__denyListen`, `__abbruch(e)`, `__zwischen`. `fbrest.js` = Anmeldung und Firestore über REST, `pushmock.js` = Erlaubnis, Abo und Dienst.
- **Weitere Tests:** `dev/tests/widget/run.js` (strenger Scriptable-Nachbau), `dev/tests/garmin/*.mjs`, `dev/tests/gebet/*.mjs` (Kompass, Ortsliste), `dev/tests/server/run.mjs` (Dienst in Miniflare) und `ganz.mjs` (App, Dienst und `sw.js` zusammen, dazu Vergleich mit dem Skript), `dev/tests/claude-widget/run.mjs`, `vier.mjs`, `ganz.mjs`.
- **Gegen das Echte** gehen nur `dev/tests/server/live.mjs` und `LIVE=1 … claude-widget/ganz.mjs` (mit Wegwerfkonten, räumen auf): nur, wenn Zeynel es will. `index.html` nie lokal öffnen und anmelden, `config.js` zeigt auf das echte Firebase.
- **Screenshots:** `dev/tests/web/web_shot.html` ist die App ohne Tests, angemeldet als Testnutzer. Mit `devices['iPhone 13']` öffnen, Zustand per `page.evaluate` setzen (`S`, `LOGS`, `UI`, `render()`),
  **immer mit iPhone-Rand:** CDP `Emulation.setSafeAreaInsetsOverride` mit `{insets:{top:59,bottom:34,left:0,right:0}}` (Beispiel in `runweb.js`).

## Veröffentlichen

**Ein Push oder Merge auf `main` stellt sofort live:** App über GitHub Pages, Dienst über Cloudflare, je etwa 1 Minute. Andere Branches stellen nichts live. `firestore.rules` spielt kein Push ein, das macht Zeynel in der Firebase-Konsole.

1. `bash dev/test.sh` grün, committen, mit dem neuesten `main` abgleichen (der tägliche Lauf für die Gebetszeiten schiebt `main` weiter).
2. Auf dem eigenen Branch pushen, mit Zeynels Auftrag einen Pull Request erstellen, Zeynel übernimmt ihn auf GitHub mit „Merge“.
3. Prüfen: Datei mit Cache-Buster laden, z. B. `…/widget/sabrly-widget.js?t=<zeit>`. Hängt Pages länger als 5 Minuten: leeren Commit auf `main`.
4. Bescheid geben: App neu öffnen. Nach Änderungen an Widgets die Artefakte neu hochladen (nur mit Zeynels Auftrag).
5. Zurück zur alten Fassung: „Revert“ am übernommenen Pull Request, dann den neuen Pull Request mergen.

## Offene Liste

- **Rückmeldung vom iPhone holen:** Name oben frei vom Schleier; Pausenende mit „Auch bei stummem iPhone“ hörbar, und läuft fremde Musik danach weiter; „Pause vorbei“ pünktlich, auch gesperrt; Training herunterziehen; Erinnerung ans Beenden; Scanner mit fünf Produkten.
- **Mitteilungen direkt aus Sabrly:** Kommen sie im Alltag zuverlässig (Gebet, Training, gesperrt, Haken im Widget, Freunde), den Schalter „Zusätzlich über Scriptable“ ausmachen, danach kann das Skript bis auf Garmin weg.
- **Claude-Widgets:** Schriftgrößen und Sperrbildschirm-Fassungen ansehen lassen.
- **Schichtkalender:** Stimmt die Schicht mit dem Aushang überein, wie heißen die vier Schichten im 28-Tage-Plan, passt das Muster der fünf Schichten auch ab Juli 2027?
- **Neu, am iPhone prüfen:** Widget „Gebet“ mit sechs Zeiten, Kompass (Frage nach der Erlaubnis, Genauigkeit gegen Sonne und Apple-Kompass, Straßenkarte), ein Komplex im echten Training, „Sätze und Verse“ aus auf einem zweiten Gerät.
- **Widget „Spruch“** neu hochladen: nur für den Text „Ausgeblendet“, eilt nicht.
- **Ernährung:** Stimmen die Portionen der türkischen Gerichte? Freiwillig: Formular „API usage“ bei Open Food Facts (macht Zeynel selbst).
- **Istanbul und Izmir** fehlten in der Ortsliste. Nach dem nächsten täglichen Lauf nachsehen, ob sie in `gebetszeiten/orte.json` stehen (Vermutung: Diyanet schreibt sie mit „İ“, seit 01.01.2027 berücksichtigt).
- **Gebetszeiten** reichen bis 31.12.2027, die Missweisung im Kompass bis Ende 2029.
- Aufräumen auf GitHub (macht Zeynel): alte `claude/…`-Branches, Ordner `prototyp/`.
- Ideen für später: alternative Übungen (erst bei regelmäßigem Training im Gym), Körpergewicht und Bauchumfang, Garmin-Puls je Übung aus den Satz-Zeitstempeln `t`, Pink statt Orange für Intervalle.
