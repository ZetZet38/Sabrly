# Oberfläche, Bewegung, Bedienung, iPhone

## Geschmack von Zeynel

- **Kräftige Farbe statt blass:** Die App darf nicht dunkel und matt wirken; hell und dunkel, je nach Handy. Der Grünton von Heute gefällt Zeynel.
- Mag: roter Verlauf, der ausläuft; einladender Verlauf, Serifenschrift und klar abgesetzte schwarze Leiste unten; übersichtlich, ohne Platz zu verschwenden; etwas Verspieltes (runde farbige Symbole, großer Satz), dabei schlicht und seriös.
- Mag nicht: lila-orange Überzüge, gedämpfte Grautöne, dicke Karten, „magere“ Seiten.
- **Kein „AI Slop“:** nichts, was nach jeder anderen App aussieht (z. B. die üblichen Aktivitätsringe). Eigene Formen statt Standard-Bausteine.
- Auf Heute: Spruch groß, Gebetskarte flach, Habits schmal. Emojis ohne farbige Kachel. Zahl und Balken im selben Gold.
- Animationen gern, aber passend, Vorschläge erst nennen. Zeynel hat am iPhone „Bewegung reduzieren“ an und will das so lassen, Sabrly soll sich trotzdem bewegen (Schalter „Animationen“). Zu gewöhnlich, darum nicht gebaut: hochzählende Zahlen.
- Ernährung neutral: kein Rot, keine Serien, keine Strafen, Ziele nie vorschlagen.

## Aufbau und Farben (seit 22.12.2026)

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
- Ebenen (z): `.kante` 14, `.kappe` 16, Kompass `.kaa` 18, Leiste 20, laufendes Training `#wbar` 21, Pausenleiste 35, Blatt 55, Fenster 56, Hinweis 60, Start 70.
- Leiste unten: durchgehend schwarz in beiden Darstellungen, Seite endet darüber mit runden Ecken (`.tabbar::before`).
- Heute von oben: `heuteTop(sel)` = `.top.weekbar` mit Avatar, Gruß (`h1`; andere Tage „Gestern“/Wochentag), Tagesring `.dring` (Tipp springt zu „Dein Tag“), 7 Tage als Ringe `.day .dc`, Spruch `.quote` sehr groß mit goldenem Stern davor und goldener Quelle, `quoteAnim()` schreibt ihn einmal je Spruch Wort für Wort hin; dann **Habits** `#habits` (Gebetskarte `#pray` zuerst, darin das Symbol zum Kaaba-Kompass,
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

## Bedienung

- **Klicks** laufen über `ACT[data-a]` in `bedienung.js`. `doppelt(el,e)`: Ein zweiter Tipp an derselben Stelle innerhalb von 400 ms zählt nur, wenn dort noch derselbe Knopf steht; Aktionen aus `EINMAL` (Löschen, „Nochmal tippen“) nie doppelt. Neue solche Aktionen dort eintragen. `click()` in Tests hat `detail` 0 und umgeht den Schutz, echte Tipps mit `touchscreen.tap`.
- **Neu zeichnen von außen** (Abgleich, Tageswechsel) nur über `renderIdle()`: Es wartet, solange jemand tippt, wischt, ein Blatt offen ist oder eben abgehakte Aufgaben noch stehen (`ABW`), `nachholen()` holt es nach. Felder ohne eigenen Speicher stehen in `LOSE`, ihr Text übersteht das Neuzeichnen.
- `render()` schließt jedes Blatt (`sheet('')`). Soll es nach einem Schalter offen bleiben, nur die betroffenen Stellen dahinter neu schreiben (Beispiel `kxseite`).
- Tippflächen mindestens rund 40 px (per `::before` vergrößert), Test `bed`.

- **Der erste Tipp muss zählen:** Verlässt man ein Eingabefeld durch einen Tipp, kommt erst `change`, dann der Klick. Wer dabei die Seite oder Liste neu zeichnet, verschluckt den Tipp. Darum beim Verlassen nur ändern, was sich ändern muss (`ivNeu`, `pk`, `eq`).
- **Über Nacht offen:** `tagFrei()` setzt alles zurück, was an einem Tag hängt (gewählter Tag, Woche, Monat, „Eintragen“, Wasser). Neues mit einem gemerkten Tag dort aufnehmen.

## iPhone und PWA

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
- Volles Aussehen ab iOS 16.2, Mitteilungen ab 16.4. **Kein Lookbehind in regulären Ausdrücken** (erst ab 16.4, sonst startet die ganze App nicht). Felder mindestens 16 px Schrift, sonst zoomt iOS hinein (Test `rand`).
- „Bildschirm anlassen“ geht vom Home-Bildschirm erst ab iOS 18.4.
- iOS kann die App jederzeit beenden: Wer etwas eingibt, darf sich nicht auf „Fertig“ verlassen, `pagehide` und Verbergen sichern sofort.
