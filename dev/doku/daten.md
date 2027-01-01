# Daten, Abgleich, Start und Datum

## Dokumente (Firestore `users/{uid}/data/…`)

- `state`: Habits, Einstellungen (`settings.dayStart`, `nudge:{on,at}` = tägliche Erinnerung in Minuten, `weekNotify`, `revSeen`, `tabs` = eigene Reihenfolge der Leiste …), `training`. Wird beim Laden normalisiert
  (`normalize`, `normTraining`) – **unbekannte Felder in `training` gehen dabei verloren**, neue Felder dort in `normTraining` aufnehmen.
  **Neue Dinge aus dem Training gehören nach `settings`** (wie `settings.kx`, siehe `training.md`): Eine noch offene alte App normalisiert `training` und schreibt es ohne sie zurück; `settings` und die Monatsdokumente lässt sie heil, nur eine Einheit, die sie selbst bearbeitet, schreibt sie mit den Feldern, die sie kennt.
  `settings.qaus:true` = Sätze und Verse ausgeblendet (fehlt = an), gefragt wird nur in `pickQuote()`.
  **Ein neues Habit-Ziel gilt ab heute** (seit 01.01.2027): Der Habit trägt immer das heutige, was davor galt, steht in `settings.hz` = `{Habit:{'JJJJ-MM-TT':{f:Art,t:Ziel,d:Wochentage}}}`, gültig für Tage **vor** dem Datum (`hzMerken` beim Sichern, `hzu` beim Rechnen).
  Darum bei einem bestimmten Tag immer `tgt(h,d)`, `scheduled(h,d)`, `wziel(h,Montag)` fragen, nie `h.target` oder `h.days`. Das Skript rechnet gleich (Vergleich in `server/ganz.mjs`), die Claude-Widgets bekommen alte Werte umgerechnet (`wAlt`).
  Habit: `created` = zählt ab diesem Tag. Wer davor abhakt, zieht `created` vor, `c0` merkt sich dann das echte Datum (`cAb`).
- `m-YYYY-MM`: `days.{YYYY-MM-DD}` mit `h` (Habit-Werte), Stimmung, Aufgaben, `tr` (Krafttrainings), `run` (Läufe), `ga` (Garmin-Einheiten),
  `gdel` (gelöschte Garmin-IDs). Monatsdokumente prüft `tagRein`: Tage sind Objekte, Listen enthalten nur Objekte, auch in Übungen, Sätzen, Läufen und Intervallen (`einheitRein`). Neue Listen dort aufnehmen.
- Gebet je Tag (Monatsdokument): `pt` (Minute des Abhakens), `pe` (Uhrzeit von Hand geändert, ✎), `pm` (in der Moschee, `{Index:true}`),
  `pz`/`pc` (Zeiten/Stadt des Tages; wechselt die Stadt am selben Tag, behält `pzWechsel`, was schon begonnen hat, der Rest folgt der neuen). Abhaken zurücknehmen löscht `pt`/`pe`/`pm` (`prayerSync`). Moschee eintragen: Gebet lange drücken → Seite `ptime`
  (Schalter `#pt-mosq`, Aktion `ptmosq`); unveränderte Uhrzeit bleibt beim Sichern erhalten. Moschee = Wertung immer 100 % (`prayerDay` in App und Widget, Vorschau `ptPreview`). Anzeige: Kuppel `MOSQ` auf dem Chip, Statistik `vPStats`, Wochenrückblick `R.mq`.
- `lauf`: `{st,n,g}` = laufendes Training (Beginn in ms oder 0, Name, Kennung des Geräts), schreibt nur `wMelden()`, liest das Skript für die Erinnerung ans Beenden.
- `notif`: Status vom Skript (`at` zuletzt geplant, `until` letzte geplante Mitteilung, `n`) – die App liest ihn nur (`NST`, Einstellungen → Mitteilungen, Punkt am Avatar).
- `garmin`: Status vom Skript (`at`, `err` = `key`/`net`/`teil`, `n`, `last`) – die App liest ihn nur (Einstellungen → Training).
- `pic`: `{img}` = Profilbild als JPEG-Data-URL (320×320, < 60 KB), leer = kein Bild. Eigenes Dokument, damit `state` klein bleibt; lokal unter `lsKey()+':pic'`. Nur über `setPic()` setzen (prüft streng, das Bild landet in einer CSS-Regel).
- **Firestore: keine Arrays direkt in Arrays, kein `undefined`.** Darum überall Objekte in Listen.
- Weitere Dokumente: `ern`, `e-JJJJ-MM` (`ernaehrung.md`), `kal` (`kalender.md`), `push` (`mitteilungen.md`), `wid` (`claude-widgets.md`).
- Alles, was aus Firestore, Backup oder Speicher kommt, wird beim Laden geprüft: `normalize`, `normTraining`, `normKal`, `normMonat`, `tagRein`; Kennungen nur über `kennung`/`eKenn`, sonst landet fremder Text in HTML.
  Scheitert das Zeichnen einer Seite trotzdem, zeigt `nichtDa()` einen Hinweis statt einer leeren App.

## Abgleich (seit 25.12.2026, Kopf von `dev/src/js/abgleich.js`)

- `state`, `m-…`, `kal`, `pic` (`dSyn`) haben drei Stände: **lokal** (gilt beim Start immer), **`SRV[k]`** (letzter Stand des Servers als Text) und **offen** = localStorage `<Konto>:o:<Dokument>` `{b: SRV, l: lokal, u?: abgeschickt}`.
  Offen entsteht mit jeder Änderung sofort, übersteht Neustart und Abmelden und verschwindet erst, wenn der Server bestätigt hat und die Hauptkopie steht.
- Änderung → `touch(k)` → `offenMerken(k)` → `flush()` → `dSenden(k)`: eine Transaktion aus Lesen, `m3(b,l,s)` und Schreiben, nur mit Netz. **Nie ein blindes `set` auf diese Dokumente:** Es liegt sonst ohne Netz in Firestores Warteschlange und überschreibt später Neueres.
- Geht die Antwort verloren (Netz weg, App gleich geschlossen), weiß das Gerät nicht, ob es ankam. `UNT[k]` (im Merkzettel `u`) hält fest, was abgeschickt wurde; `dAnkam` erkennt es am Stand des Servers wieder. Sonst käme ein danach zurückgenommener Haken zurück.
- `m3` führt Feld für Feld zusammen: Nur wenn beide Seiten dasselbe geändert haben, gewinnt dieses Gerät. Listen mit Kennung (`id`, `i`, `ab`) je Eintrag, geändert schlägt gelöscht, Zähler zählen beide weiter. Sonderfälle je Feld stehen in `M3W`. Neue Felder in `state` oder `m-…` brauchen dort nur dann etwas, wenn sie unteilbar sind.
- Empfangen: `dKommt` (Meldung vom Server), `dAlt` (Stand aus Firestores Zwischenspeicher, füllt nur Lücken), `dNeu` (gibt es dort noch nicht). `ohneGdel` hält gelöschte Garmin-Einheiten gelöscht.
- Fehler: `dNein` wiederholt immer seltener; Netz, Öffnen und jede neue Änderung versuchen es sofort. Bei unbekanntem Fehlercode hängt eine Transaktion des SDK für immer, darum davor `getIdToken()` mit Frist.
- `ern`/`e-…` gehen weiter über `set` mit `merge` je Eintrag. `eRoh` überspringt unveränderte Dokumente, `eMerkJetzt()` sichert einmal je Schwung.
- Gäste (ohne Konto) senden nie: `pendingKeys()` ist bei ihnen nie leer, darum immer erst `USER&&` prüfen.
- „Rückgängig“ über `dMisch` (Kalender: `kZurueck(alt)`): nimmt nur die eigene Änderung zurück, nicht das, was inzwischen von einem anderen Gerät kam.
- Abmelden (`leaveAccount`, `spurWeg`): Vom Gerät verschwindet alles außer Offenem und einem laufenden Training dieses Kontos; der Zwischenspeicher der Datenbank braucht dafür einen Neustart (`neuStart`), der Hinweis dazu überlebt ihn in sessionStorage `sabrly-info`.

**localStorage:** `sabrly-v1:<uid|guest>` = `{S,LOGS,o:1}` (`o:1` = geschrieben von einer Fassung, die `:o:` kennt), dazu `:pic :ern :kal :ernsich :mit :wo` (laufendes Training) `:wid :wein :wam :wkasten :karte :vor-ernaehrung` und `:o:<Dokument>`; je Gerät `sabrly-last -theme -motion -voll -ger -mit-tipp`, `sabrly-pt:<Stadt>` (Gebetszeiten), `sabrly-ort:<Stadt>` (Lage für den Kompass).
Ist der Speicher voll, fallen zuerst alte Monate vom Gerät (sie liegen im Konto), erst bis auf sechs, dann bis auf zwei. Passt der Merkzettel trotzdem nicht, steht dort nur `{"l":0}`: Die Hauptkopie trägt die Änderung (`offenKurz`). Neue Einträge auch in die Liste in `leaveAccount` aufnehmen.

**Zurückdrehen:** Eine ältere Fassung kommt mit den Daten zurecht, zeigt aber nicht an, was unter `:o:` noch offen ist; es kommt mit der neuen zurück. Darum lieber nach vorn reparieren.

## Start und neue Fassungen

- `sw.js`: Seite und `gebetszeiten/` erst aus dem Netz, nach 2,5 s (`GRENZE`) vom Handy; `SHELL` erst vom Handy, `config.js` wird im Hintergrund erneuert; `FESTE` (Scanner, Lebensmittelliste, Firebase) nur vom Handy. Versagt der Zwischenspeicher, hilft immer das Netz.
  **Inhalt einer Datei aus `SHELL` geändert = `CACHE` hochzählen. Feste Datei geändert = neuer Dateiname**, die alte eine Fassung lang liegen lassen. **Firebase-Version steht an zwei Stellen:** `LIBS` in `sw.js` und `shell.html`.
- Die Firebase-Skripte laden mit `defer`: Der Start wartet nie auf sie. Fehlen sie, arbeitet Sabrly mit dem, was auf dem Gerät liegt, und lädt sie nach.
- Neue Fassung bei offener App: `build.py` schreibt eine Kennung in `<meta name="fassung">`. `neuSehen()` vergleicht höchstens einmal je Stunde, `neuLaden()` lädt nur neu, wenn die App mindestens 10 Minuten weg war und nichts offen ist (`ruht()`).

## Datum

- `today()` = Sabrly-Tag nach `settings.dayStart`, `kalTag()` = Kalendertag (Gebete, Termine), beide über die **Wanduhr**. Tage nur mit `addDays` rechnen, nie mit `864e5`: An Umstellungstagen stimmt es sonst nicht. In Tests `window.__now`.
- Uhrzeiten vor dem Tagesbeginn gehören in die Nacht danach (`frueh` in App und Skript). Läuft vor dem Tagesbeginn schon das nächste Fajr (`fajrFrueh(d)`), meinen Kopf, Kreis und Knopf auf der Gebetskarte dieses, und es heißt überall „Heute“ (`gTitel`).
- Neuer Tag bei offener App: `tagPruefen()` zeichnet neu, `tagFrei()` vergisst eine gestern gewählte Auswahl.
- Tests, die von Wochentag oder Monatsanfang abhängen, an mehreren simulierten Tagen laufen lassen (1.1., 1.2., letzter Sonntag im Jahr, 28.3.).
