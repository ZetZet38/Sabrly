# Sabrly

Persönlicher Habit-Tracker als Web-App. Login und Sync über Firebase, gehostet mit GitHub Pages.

- `index.html` – die App
- `config.js` – Firebase-Konfiguration
- `firestore.rules` – Datenbank-Regeln (in der Firebase-Konsole einfügen)
- `sw.js`, `manifest.webmanifest`, Icons – Home-Bildschirm und Offline
- `gebetszeiten/` – offizielle Diyanet-Gebetszeiten (täglich aktualisiert von `scripts/gebetszeiten.mjs` über die GitHub Action „Gebetszeiten“)
- `fonts/` – Barlow Condensed für Ziffern, Instrument Serif für Überschriften (freie Lizenzen, liegen bei)
- `essen/` – Nährwerte für Lebensmittel ohne Barcode und türkische Gerichte (gebaut von `dev/essen/bauen.py`)
- `scanner/` – freie Bibliothek zum Lesen von Barcodes (zxing-wasm, Lizenz liegt bei)
- `server/`, `wrangler.jsonc` – kleiner Dienst bei Cloudflare, der die Mitteilungen von Sabrly pünktlich verschickt
- `widget/` – Skript für die App „Scriptable“: Mitteilungen und Garmin (`loader.js` einmal in Scriptable einfügen, es lädt `sabrly-widget.js`)

## Aufbau der App

Vier Reiter: **Heute** (Kalender, Habits mit Gebet, Training, Aufgaben, dein Tag), **Habits** (Woche, Monat, Gebet-Statistik), **Training**, **Aufgaben**. Mit Ernährung kommt **Essen** dazu, mit dem Schichtkalender **Kalender**.
Die Reihenfolge unten änderst du unter Einstellungen → Leiste unten: am Griff ziehen. Sie gilt für dein Konto, also auf allen Geräten.
Einstellungen öffnet der runde Knopf oben links auf Heute.

- **Hell oder dunkel:** Sabrly richtet sich nach dem Handy. Fest einstellen: Einstellungen → Darstellung → Hell oder Dunkel (gilt nur auf diesem Gerät).
- **Animationen:** Einstellungen → Darstellung → Animationen. Ohne eigene Wahl richtet sich Sabrly nach „Bewegung reduzieren“ auf dem iPhone; eingeschaltet laufen sie auch dann, wenn das an ist (gilt nur auf diesem Gerät). App-Start und „Alles geschafft“ lassen sich mit einem Tipp überspringen.
- **Farben:** Heute ist grün, Habits pflaumenfarben, Training rot, Aufgaben blau, Essen orange, der Kalender türkis. Erledigtes ist überall grün.
- **Kalender oben:** wischen wechselt die Woche. Der kleine Ring zeigt außen, wie viel vom Tag geschafft ist, innen, wie pünktlich du gebetet hast. Antippen springt zu „Dein Tag“.
- **Dein Tag:** Die Rose füllt sich mit dem Tag: innen der goldene Stern für die fünf Gebete, außen die grünen Blätter für deine Habits, der rote Rahmen für die Trainings der Woche.
- **Profilbild:** Einstellungen → großen Kreis antippen, Foto wählen, Ausschnitt schieben (zwei Finger vergrößern), „Sichern“. Nochmal antippen: neues Foto oder entfernen. Es liegt in deinem Konto und erscheint auf all deinen Geräten.
- **Liegen geblieben:** Wird ein Habit ausgelassen, steht es direkt auf seiner Karte („gestern ausgelassen“, „seit 4 Tagen offen“). Es zählt weiter, bis er wieder
  abgehakt ist. Wochen-Habits erscheinen, sobald das Wochenziel knapp wird.
- **Neues Ziel:** Änderst du bei einem Habit das Ziel oder die Tage, gilt das ab heute. Deine Serie und alles davor bleiben, wie sie waren.
- **Gebet abhaken:** Kreis antippen. Ein abgehaktes Gebet geht durch Antippen nicht mehr verloren: Es öffnet sich ein Blatt mit Uhrzeit, Wertung, „Uhrzeit oder Moschee ändern“
  und „Haken entfernen“. „Rückgängig“ stellt die ursprüngliche Uhrzeit wieder her.
- **Aufgaben:** Text eintippen, Enter. Heute, Morgen, Wichtig und ein Datum lassen sich vorher antippen. Die Kacheln Hoch, Normal, Niedrig filtern die Liste.
  Oben steht, wie viel heute noch offen ist; der Bogen füllt sich mit jeder erledigten Aufgabe. Unter „Erledigt“ stehen nur die Aufgaben dieser Woche oder dieses Monats.

## Ohne Netz und mit mehreren Geräten

- Sabrly startet auch ohne Netz. Alles, was du dann einträgst, liegt sofort auf dem Handy und geht ins Konto, sobald wieder Netz da ist.
- Nutzt du Sabrly auf zwei Geräten, führt es beide Stände zusammen. Nur wenn beide genau dasselbe geändert haben, zählt das Gerät, das zuletzt speichert.
- Eine neue Fassung kommt beim nächsten Öffnen. War Sabrly nur kurz im Hintergrund, schließ es ganz und öffne es neu.
- Beim Abmelden verschwindet alles vom Gerät, außer dem, was noch nicht im Konto ist.

## Mitteilungen

### Direkt aus Sabrly

Sobald der Dienst läuft (Adresse `PUSH_URL` in `config.js`), schickt Sabrly seine Mitteilungen selbst, bei dir und bei Freunden:

1. Sabrly auf den Home-Bildschirm legen und anmelden (iOS 16.4 oder neuer).
2. Auf Heute „Mitteilungen einschalten“ antippen, dann „Mitteilungen erlauben“.

Mehr ist nicht nötig, kein Scriptable und keine Automation. Es kommt das Gleiche wie bisher: Gebete, Habits und Aufgaben, Termine, „Woche planen“ und das laufende Training. Neu dazu, wenn du sie einschaltest: das Ende einer Pause im Training.
Hakst du etwas in Sabrly ab, sind die übrigen Erinnerungen dafür sofort weg (dein Handy braucht dafür kurz Internet). Ein Tipp öffnet die passende Seite. Knöpfe in der Mitteilung gibt es nicht.
Nutzt du daneben noch Scriptable, kommt alles doppelt, bis du unter Einstellungen → Mitteilungen „Zusätzlich über Scriptable“ ausschaltest. Garmin läuft dort weiter.

**Was der Dienst weiß:** wann er welchem Gerät etwas schicken soll. Die Texte verschlüsselt dein Handy vorher, lesen kann sie nur dein Gerät. Nach 60 Tagen ohne Sabrly löscht er alles.

**Dienst einrichten (einmal, kostenlos):** Bei Cloudflare ein Konto anlegen → „Workers & Pages“ → „Create“ → Repository `Sabrly` verbinden → Name `sabrly` → „Deploy“. Danach die Adresse (`https://sabrly.….workers.dev`) in `config.js` eintragen.
Änderungen an `server/` auf `main` spielt Cloudflare von selbst ein. Frei sind 100.000 Aufrufe am Tag; darüber kommt bis zum nächsten Tag nichts mehr, Kosten entstehen nicht.

### Über Scriptable

Ohne den Dienst übernimmt das Scriptable-Skript:

- **Habits und Aufgaben:** jeden Tag zur eingestellten Uhrzeit (Standard 20:00), solange etwas offen ist – auch nach dem 3., 10. oder 21. ausgelassenen Tag.
  Dazu Habits und Aufgaben mit eigener Uhrzeit.
- **Gebete:** zum Beginn, danach alle 15 Minuten (oder in deinem Abstand), bis abgehakt ist.
- **Termine** aus dem Kalender, wenn du dort eine Erinnerung gewählt hast (die nächsten acht, bis fünf Wochen voraus).
- **Woche planen:** Sonntag um 18 Uhr, wenn die nächste Woche noch leer ist.
- **Laufendes Training:** ab 60 Minuten alle 15, falls du das Beenden vergisst. Dafür muss das Skript während des Trainings einmal laufen.

Das Skript plant im Voraus: die Erinnerung an Habits bis zu 21 Tage, die Gebete bis zu 6 Tage. Damit alles aktuell bleibt, muss es regelmäßig laufen. Einmal einrichten:

1. App „Kurzbefehle“ → „Automation“ → „+“ → „App“.
2. Apps wählen, die du jeden Tag öffnest (z. B. WhatsApp), dazu „Geöffnet“ und „Sofort ausführen“, falls danach gefragt wird.
3. Unter „Suchen“ Scriptable eingeben, „Run Script“ hinzufügen, als Skript „Sabrly“ wählen.
4. Aufklappen: „Input Type“ Text, darunter `sync`; „Beim Ausführen öffnen“ und „Beim Ausführen anzeigen“ aus. (Ältere Fassung der Aktion: Parameter `sync`, „Run In App“ aus.)

Ab dann läuft das Skript nebenbei, sobald du eine dieser Apps öffnest: Erinnerungen verstummen, nachdem du abgehakt hast. Fürs Training öffnest du währenddessen einmal eine der Apps,
dann kommen die Erinnerungen ans Beenden auch bei gesperrtem iPhone. Hast du es inzwischen beendet, tippe in der Mitteilung auf „Schon beendet“, dann verschwinden die übrigen.

Ob es läuft, zeigt Sabrly unter Einstellungen → Mitteilungen. Statt der Automation geht auch das kleine Scriptable-Widget
(nächstes Gebet, offene Habits): iOS aktualisiert es von selbst.

Abhaken per Kurzbefehl: „Run Script“ mit einem Habit-Namen (z. B. `Beten`) oder `stimmung: 4` als Text (bzw. Parameter), „Beim Ausführen öffnen“ aus.

## Claude-Widgets mit Sabrly verbunden

Fünf Widgets für die Claude-App (iOS 26.4 oder neuer). Jede Größe zeigt etwas anderes:

| Widget | klein | mittel | groß |
|---|---|---|---|
| **Sabrly Gebet** | laufendes Gebet, abhaken | alle sechs Zeiten (fünf Gebete und Sonnenaufgang), abhaken | dazu Pünktlichkeit der letzten Tage |
| **Sabrly Heute** | Fensterrose von heute | Rose und alles, was offen ist, abhaken | Rosenmonat, goldene Rose = alles geschafft |
| **Sabrly Schicht** | deine Schicht heute, wie lange sie noch geht, die nächsten Tage | Woche mit Früh, Spät, Nacht, Terminen und Training | jeder Tag mit Schicht, Termin und Training |
| **Sabrly Essen** | Schale: was an Kalorien und Protein fehlt, Glas Wasser eintragen | dazu Kohlenhydrate und Fett | große Schale |
| **Sabrly Spruch** | Spruch des Tages | groß auf grünem Verlauf | dazu die Rose |

1. Widget auf den Home-Bildschirm legen und auf „Verbinden“ tippen. Es zeigt einen Code.
2. In Sabrly: Einstellungen → Widgets, Code eingeben.
3. Im Widget auf „Code eingegeben“ tippen.

„Gebet abhaken“ und „Glas Wasser“ gibt es auch als Taste fürs Kontrollzentrum.

Auf den Sperrbildschirm passen alle fünf: „Sabrly Heute“ als Fensterrose, „Sabrly Gebet“ mit Gebetsbahn und Countdown, „Sabrly Schicht“ mit der Schicht von heute.
Klingeln können Claude-Widgets nicht, das machen die Mitteilungen.

Jedes der fünf wird einmal so verbunden, danach gilt es für alle seine Größen.
Haken aus dem Widget übernimmt Sabrly, sobald du es öffnest. Verklickt? Zehn Minuten lang gibt es im Widget „Rückgängig“.
Das Widget sieht nur einen Auszug und nie dein Passwort. „Alle Widgets trennen“ in Sabrly beendet den Zugang sofort.

## Schichtkalender

Einschalten: Einstellungen → Kalender. Dann gibt es den Reiter **Kalender**. Du trägst nicht das ganze Jahr ein, sondern nur, wie dein Plan aufgebaut ist:

- **Schichtplan auswählen:** Ganz oben stehen die beiden Schichtkalender 2027 (4 Schichten mit 28 Tagen, 5 Schichten mit 35 Tagen). Antippen, deine Schicht wählen, Vorschau prüfen, sichern.
  Darunter gut ein Dutzend bekannte Schichtsysteme, vom Wochenwechsel bis zu 24-Stunden-Diensten.
- **Schicht oder System ändern:** Kalender → Zahnrad oben rechts → „Schicht ändern“ oder „System ändern“. Der neue Plan ersetzt den alten ganz. Wechselst du wirklich erst später, wähle „Ab einem Tag“, dann bleibt der alte bis dahin stehen.
- **Plan entfernen** (ebenfalls dort): ganz, samt vergangener Tage, oder nur ab heute. Urlaub, Krank und Termine bleiben.
- **Ein paar Tage eintippen:** Früh, Spät, Nacht, Frei der Reihe nach antippen, wie sie auf deinem Plan stehen. Sabrly erkennt das Muster und zeichnet den Rest blass vor. Ein getauschter Tag stört dabei nicht.
- **Kurzwahl:** Unten „Kurzwahl“ tippen, eine Schicht, Urlaub oder etwas Eigenes auswählen, dann die Tage antippen. Ein zweiter Tipp auf den Tag nimmt es zurück, „Rückgängig“ nach „Fertig“ alles auf einmal.
  Eigene Kurzwahlen legst du ganz rechts mit „Neu“ an (zum Beispiel „Laufen, 18 bis 19 Uhr“), geändert werden sie über „Ändern“.
- **Monat:** Unter jeder Zahl stehen Termine, Training und Aufgaben mit Namen, ohne dass du den Tag antippst. Passt nicht alles hin, steht dort „+2“.
- **Oben** siehst du den Lauf der Sonne über die nächsten zwei Wochen, zum Weiterschieben: Deine Schichten leuchten zu ihrer Uhrzeit, Termine sind goldene Rauten, Sonne oder Mond stehen auf jetzt.
- **Tag ändern:** Tag antippen, dann unten in der Liste auf die Schicht: Zusatzschicht, Tausch, frei, Urlaub, krank. „Für mehrere Tage“ trägt zwei Wochen Urlaub auf einmal ein. Der Plan darunter bleibt erhalten.
- **Nach links wischen** in der Liste unter dem Monat: Schicht, Termin, Training oder Aufgabe entfernen oder ändern.
- **Termine:** Unten „Termin“. Mit Uhrzeit oder ganztägig, über mehrere Tage, jede Woche, jeden Monat oder jedes Jahr, auf Wunsch mit Erinnerung. Sie stehen auch auf Heute.
- **Schichten und Zeiten:** Namen, Uhrzeiten und Farben ändern oder eigene Schichten anlegen (Bereitschaft, Schulung …).
- **Feiertage:** Die bundesweiten stehen von selbst mit Namen im Monat, in der Tagesliste und auf Heute. Für alle anderen wählst du in den Kalender-Einstellungen dein Bundesland, „Keine“ blendet sie aus.
- **Ramadan und islamische Feiertage:** Ramadan, Ramadanfest, Opferfest, die Kandil-Nächte, Aschura und Neujahr stehen von selbst im Kalender, in Grün und mit den Terminen von Diyanet. Ausschalten: Kalender-Einstellungen → „Islamische Feiertage“.

Die Schicht steht auch auf Heute, in der Trainingswoche und im Widget „Sabrly Schicht“.

## Gebet

In Sabrly unter Einstellungen → Gebet einschalten und die Stadt wählen. Je früher im Zeitfenster abgehakt wird, desto mehr Prozent
(Fajr: am besten in den letzten 40 Minuten vor Sonnenaufgang; Asr endet 30 Minuten vor Maghrib; Isha bis Mitternacht 100 → 20,
dann 20, im letzten Drittel der Nacht 10; nachgeholt 10). Gesperrt vor Beginn, Uhrzeit ändern per langem Druck (✎).
In der Moschee gebetet: lange auf das Gebet drücken → Schalter „In der Moschee“ → Sichern. Das Gebet bekommt eine kleine
goldene Kuppel; die Statistik zeigt pro Gebet und insgesamt (7/30 Tage), wie oft, der Wochenrückblick ebenfalls. Ein Gebet in der Moschee zählt immer 100 %.
Adhan-Mitteilungen kommen zu Gebetsbeginn, danach alle 15 Minuten, solange das Gebet nicht abgehakt ist (Abstand von 10 bis 60 Minuten wählbar: Einstellungen → Mitteilungen → „Ans Gebet erinnern“) –
bis zum Ende des Zeitfensters (Fajr bis Sonnenaufgang, Asr bis 30 Min. vor Maghrib, Isha bis Mitternacht). Abhaken
stoppt die Erinnerungen sofort. Laufen sie noch über Scriptable, geht das nur in der Mitteilung selbst, sonst erst beim nächsten Lauf des Skripts (siehe Mitteilungen).

**Kaaba-Kompass:** Das kleine Symbol neben den Gebeten auf Heute öffnet ihn. Die Richtung kommt aus deiner eingestellten Stadt und geht auch ohne Netz. Beim ersten Mal fragt das iPhone nach „Bewegung und Ausrichtung“, nach einem Neustart von Sabrly eventuell wieder.
Halte das iPhone flach. Der helle Bogen am Ring zeigt die erlaubten 20 Grad nach links und rechts. Ist der Sensor zu ungenau, warnt Sabrly und sagt, was hilft: Hülle mit Magnet abnehmen, weg von Metall und Auto, das iPhone langsam in einer Acht bewegen.
**Gegenprobe:** „Mit der Sonne“ braucht keinen Sensor. Du richtest die obere Kante zur Sonne aus, der Pfeil zeigt zur Kaaba.
**Straßenkarte:** Auf Wunsch zeigt eine Karte die Linie zur Kaaba über deine Straßen (nur Deutschland, kostenlos von basemap.de, dem Kartendienst von Bund und Ländern). Der Dienst sieht deine IP-Adresse und den Ausschnitt, den du anschaust, nicht den Standort deines iPhones. Er lädt erst, wenn du zustimmst.

## Sätze und Verse

Jeden Tag steht einer deiner Sätze oder Verse auf Heute und im Widget „Sabrly Spruch“. Eintragen und löschen: Einstellungen → Sätze und Verse. Dort blendet der Schalter „Anzeigen“ alle zusammen aus, auf all deinen Geräten und im Widget. Gelöscht wird dabei nichts.

## Ernährung

Zuerst aus. Einschalten: Einstellungen → Ernährung. Dann gibt es den Reiter **Essen** und eine Zeile auf Heute. Beim ersten Einschalten legt Sabrly eine Kopie aller bisherigen Daten ab.

- **Scannen:** „Scannen“ tippen, Barcode in den Rahmen halten. Die Kamera geht nach dem Treffer sofort aus. Geht es nicht: Nummer eintippen oder ein Foto vom Barcode wählen.
  Fragt das iPhone nach jedem Neustart wieder nach der Kamera: Das legt iOS für Apps vom Home-Bildschirm so fest.
- **Eintragen:** suchen (Reis, Lahmacun, Mercimek …) oder unter „Zuletzt“ das Plus tippen, dann kommt dieselbe Menge wie beim letzten Mal. „Mahlzeiten“ trägt ein ganzes Essen auf einmal ein,
  „Wie gestern“ steht direkt in der leeren Mahlzeit.
- **Suche:** Jede Sorte steht einmal da, zum Beispiel „Weizenbrötchen“. Sesam, Mohn oder „tiefgefroren“ wählst du danach bei der Menge. Zuerst kommen acht Treffer, der Rest mit „Mehr anzeigen“.
  Was du oft isst, steht oben. Wer genau sucht („brötchen sesam“), bekommt die Sorte gleich richtig ausgewählt.
- **Roh oder zubereitet:** 100 g roher Reis sind gekocht etwa 250 g. Darum fragt Sabrly bei Reis, Nudeln oder Fleisch beim ersten Mal, ob du roh oder zubereitet gewogen hast, und merkt es sich.
  Bei anderem fragt es nach der Sorte, zum Beispiel Thunfisch in Öl oder im eigenen Saft.
- **Halal:** Schwein, Gelatine, Blut, Wild (Hase, Kaninchen, Reh, Hirsch …), alkoholische Getränke und alles, wo Schwein üblich ist, stehen nicht in der Liste. Gerichte mit Alkohol und alles aus dem Meer sind drin. Bei Fertigprodukten aus dem Netz filtert die Suche nach dem Namen; dort im Zweifel auf die Zutaten schauen.
- **Produkt fehlt:** Werte einmal vom Etikett abtippen, danach kennt Sabrly es. Falsche Werte: „Werte korrigieren“. Deine Korrektur gilt ab dann immer. Leere Felder heißen „unbekannt“, nicht 0.
- **Rezepte:** Zutaten eintragen, fertigen Topf wiegen (ohne Topfgewicht), dann nach Gramm oder als Anteil eintragen („¼ vom Topf“). Beim nächsten Kochen das Gewicht anpassen; alte Einträge bleiben, wie sie waren.
- **Auswärts und bei der Familie:** 180 türkische Gerichte mit üblichen Größen, gerechnet aus üblichen Zutaten mit einem Viertel mehr Öl und Butter. Sie stehen mit „ca.“ da. Für Hochzeit und Kantine reicht „Nur Kalorien“.
- **Wasser:** Plus am Glas trägt ein Glas ein, auf Heute oder auf der Essen-Seite. Andere Mengen: aufs Glas tippen oder das Plus lange drücken. Dort stehen auch die Einträge des Tages und „Glas und Ziel ändern“; ein Ziel ist freiwillig.
  Kaffee, Tee, Saft oder Ayran aus deiner Essensliste zählen von selbst mit. Den Schnitt zeigt die Wochenübersicht. Ausschalten: Einstellungen → Ernährung → Wasser.
- **Nach Mitternacht** fragt Sabrly, zu welchem Tag das Essen gehört.
- **Ziele** gibst du selbst ein, auf Wunsch eigene für Trainingstage. Verbrannte Kalorien rechnet Sabrly nicht dazu: Was deine Garmin-Uhr für Trainings und Läufe misst, steht nur als Anmerkung oben auf der Essen-Seite („412 verbrannt“).
- **Tag fertig:** Der Tag endet am nächsten Morgen um 6 Uhr von selbst (oder früher mit dem Schalter) und zählt dann für den Wochenschnitt. Fehlt danach noch etwas, schalte ihn an dem Tag wieder aus, dann bleibt er offen. Leere Tage zählen nie.
- **Export:** Einstellungen → Ernährung → „Als CSV exportieren“.

Werte: Fertigprodukte von [Open Food Facts](https://de.openfoodfacts.org) (ODbL), alles andere vom Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS), Version 4.0,
DOI 10.25826/Data20251217-134202-0, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), gerundet und ausgewählt. Die Gerichte hat Sabrly daraus berechnet.

## Training

Beim ersten Öffnen eine Vorlage wählen (Push · Pull · Tag C, Push · Pull · Beine, Oberkörper · Unterkörper, Ganzkörper oder leer),
danach ist alles änderbar: Trainingstage, Übungen aus der Bibliothek oder eigene, Sätze, Wiederholungsbereich, Pause (Zeitrad).
**EMOM:** steht beim Hinzufügen einer Übung ganz oben und lässt sich suchen – im Trainingstag und im laufenden Training (nur für heute). Takt, Runden und Übungen sind frei.
**Komplex:** mehrere Übungen am Stück mit derselben Kettlebell, einmal durch ist eine Runde. Anlegen: im Trainingstag auf „Komplex“ oder unter Übungen und Bestwerte. Name, eine oder zwei Kettlebells, Gewicht, Runden und Pause einstellen, dann die Übungen in deiner Reihenfolge.
Antippen einer Übung in der Liste: Wiederholungen je Seite, tauschen, entfernen. Übungen mit Körpergewicht wie Liegestütze passen dazwischen. Im Training hakst du Runde für Runde ab, danach läuft die Pause; mit „+“ kommt eine Runde dazu.
Ein Komplex lässt sich in jedem Trainingstag und im freien Training wiederverwenden. Änderst du ihn, gilt das überall; alte Trainings bleiben, wie sie waren. Der Verlauf zeigt je Einheit das Gewicht (Farbe) und die Runden (Punkte).
**Freies Training:** Spontan im Gym? „Training starten“ (oder „Weiteres“ bzw. „Anderes Training“) → „Freies Training“. Du suchst dir eine Übung nach der anderen aus, ohne Trainingstag.
Zuletzt Gemachtes steht oben, jede Übung bringt ihren Stand mit, die Pause läuft beim Aussuchen weiter. Gespeichert heißt es nach den Muskeln, z. B. „Rücken & Bizeps“.
Auswahlblätter von unten schließt du mit einem Wisch nach unten.
Mehrere Einheiten am Tag gehen immer: Unter dem heutigen Training stehen „Weiteres Training“ und „Lauf eintragen“, an vergangenen Tagen zum Nachtragen.
Die Woche wird pro Woche geplant (die Schicht je Tag kommt aus dem Kalender, ohne Kalender trägst du sie hier ein). Im Training: Sätze abhaken, Pausen-Timer (±10 s), ⓘ für Ausführung und Video,
⇄ für Alternativen. Vorschläge nach doppelter Progression, Plateau-Hinweis ab 5 Einheiten ohne Fortschritt.
Nach dem Abhaken eines Satzes erscheint die Reserve-Reihe (RIR) `0 · 1 · 2 · 3 · 4+` – optional, der letzte Wert ist vorbelegt, nochmal
antippen löscht ihn. RIR 0 hält das Gewicht, viel Luft (überall 3+) steigert stärker; „Wie schwer war's?“ wird aus der RIR vorgeschlagen.
Sabrly merkt sich automatisch, wann du jeden Satz abhakst. Daraus entstehen nach dem Training **Zeiten**: Zeit bis zum ersten Satz
(Aufwärmen/Aufbau), echte Pausen zwischen den Sätzen (im Vergleich zur geplanten Pause), Wechselzeit zur nächsten Übung und Zeit pro Übung –
in der Zusammenfassung und im Text „Für Claude kopieren“. Weil du einen Satz erst an seinem Ende abhakst, zieht Sabrly bei Pause, Wechsel und
„Bis zum ersten Satz“ die geschätzte Satzdauer ab (ca. 3 s pro Wdh. + 5 s Ansetzen, bei Übungen auf Zeit die Sekunden, je Seite doppelt).
Nachgetragene Trainings haben keine Zeiten (Minuten sind dann geschätzt).
Ein gespeichertes Training antippen öffnet die **Zusammenfassung** (Minuten, Sätze, Tonnen, Bestwerte, Zeiten, Übungen, Garmin, Vorschläge);
oben rechts „Bearbeiten“, nach dem Speichern bist du wieder in der Zusammenfassung. Wischen → „Ändern“ öffnet direkt die Bearbeitung.
Ganz unten unter „Letzte Trainings“ stehen die letzten fünf Krafttrainings und Läufe, neueste zuerst; einen Lauf antippen öffnet ihn.
„Ganzer Verlauf“ zeigt die letzten sechs Monate, ältere holst du mit „Ältere anzeigen“ dazu, auf Wunsch nur Kraft oder nur Läufe.
**Aufwärmen:** Oben im Training läuft die Aufwärmzeit bis zu deinem ersten abgehakten Arbeitssatz oder bis du einen EMOM startest; tippe an, was du gemacht hast
(Rad, Laufband, Mobility, Aufwärmsätze). Die Satznummer antippen macht den Satz zum Aufwärmsatz (blaues „A“), ⋯ → „Aufwärmsatz davor“ fügt einen mit halbem Gewicht ein.
Aufwärmsätze zählen nicht für Progression, Bestwerte, Tonnen und Wochensätze.
**Stand einer Übung:** „Letztes Mal“ und der Vorschlag kommen immer vom letzten Mal, als du die Übung gemacht hast – egal an welchem Trainingstag.
Fügst du sie einem anderen Tag oder dem laufenden Training hinzu, bringt sie Gewicht, Wiederholungen, Pause, Wiederholungsbereich und Notiz von dort mit.
Eine geänderte Pause gilt sofort an jedem Tag mit dieser Übung (nur im Supersatz bleibt sie eigen).
**Training verkleinern:** Zieh das Training oben herunter oder tippe auf den Pfeil. Es läuft als rote Leiste unten weiter, mit Übung, Satz und Pause, während du überall in Sabrly nachsehen kannst.
Tippen oder hochwischen bringt dich an dieselbe Stelle zurück. Verwerfen steht ganz unten im Training, mit „Rückgängig“.
**Pausenende:** Sabrly spielt einen Ton und leuchtet kurz auf, auf jeder Seite. Ist dein iPhone stumm, bleibt der Ton aus, außer du schaltest „Auch bei stummem iPhone“ ein (laufende Musik setzt dafür kurz aus).
Mit „Mitteilung am Pausenende“ meldet sich Sabrly auch bei gesperrtem iPhone und nennt den nächsten Satz; dafür müssen die Mitteilungen direkt aus Sabrly an sein. Beides steht unter Einstellungen → Training.
**Beenden vergessen?** Ab 60 Minuten erinnert dich Sabrly alle 15 Minuten. Hast du länger nichts abgehakt, fragt ein Fenster nach, auch erst beim nächsten Öffnen; die Dauer zählt dann bis zum letzten Satz.
Bei gesperrtem iPhone erinnern die Mitteilungen (siehe dort). Abschalten: Einstellungen → Training.
**Notiz pro Übung:** „+ Notiz“ unter der Übung – Schnellauswahl (Pause verlängert, links/rechts ungleich, Technik unsauber) und Freitext.
Die Notiz erscheint in der Zusammenfassung, beim nächsten Training („Notiz letztes Mal“) und im Text für Claude.
Das Notizfeld wächst mit dem Text (mehrere Zeilen, kein Scrollen zur Seite).
**Mehr oder weniger Sätze:** „− Satz +“ steht direkt unter den Sätzen, neben „+ Notiz“. Ein entfernter Satz kommt mit „Rückgängig“ samt Werten zurück.
**⋯ an jeder Übung im Training:** Aufwärmsatz davor, Übung für heute entfernen (mit „Rückgängig“) oder als **Supersatz** mit einer anderen Übung verbinden.
Im Supersatz stehen beide Übungen in einem Rahmen, du machst abwechselnd je einen Satz – die Pause startet erst, wenn beide dran waren
(„Pause je Runde“ unter der zweiten Übung). Mit „Auch im Trainingstag speichern“ bleibt der Supersatz für die nächsten Trainings;
im Trainingstag verbindet bzw. trennt das Ketten-Symbol zwischen zwei Übungen den Supersatz.
Läufe (locker/lang oder Intervalle nach Zeit oder Strecke) mit Auswertung „Pace bei Puls unter …“, Kilometer pro KW und Intervall-Verlauf.
Nach dem Speichern wird der Habit „Training“ (bzw. „Laufen“) automatisch abgehakt.
Am Ende der Pause gibt es einen kurzen Ton und der Bildschirm leuchtet grün auf; während des Trainings bleibt der Bildschirm an (beides unter Einstellungen → Training).
„Für Claude kopieren“ (Woche, einzelnes Training, einzelner Lauf) erzeugt einen kompakten Text mit allen Sätzen, Gewichten, Läufen und Habits zum Einfügen in einen Chat.

## Wochenrückblick

Sonntags (und montags für die vergangene Woche) zeigt Heute einen Rückblick: Habits in % mit Vergleich zur Vorwoche, Training, Kilometer,
Stimmung, was gut lief und wo mehr drin ist – mit „Nächste Woche planen“. Sonntags um 18 Uhr kommt dazu eine Mitteilung
mit Kurzfassung (abschaltbar unter Einstellungen → Mitteilungen; entfällt, wenn die nächste Woche schon geplant ist).

## Garmin

Läufe und Trainings kommen automatisch von der Garmin-Uhr. Einrichten: in Scriptable das Sabrly-Skript öffnen → „Garmin“ →
Schlüssel eingeben (Garmin Connect im Browser → Einstellungen → Personal API Key, direkt: connect.garmin.com/app/settings/personalApiToken).
Der Schlüssel liegt nur im Schlüsselbund des iPhones, nie im Code oder in Firestore.

- Das Skript prüft bei jedem Lauf, höchstens alle 20 Minuten, auf neue Einheiten (2 pro Lauf), „Jetzt abrufen“ im Skript holt alles der letzten 14 Tage.
- Läufe werden Lauf-Einträge mit den Werten der Uhr (`run[].g`): km-Splits (aus der Aufzeichnung berechnet), Lauf/Geh-Abschnitte,
  Runden, Pulszonen, Kadenz, Höhenmeter, Trainingseffekt. Intervalle erkennt Sabrly aus Runden mit Pause oder aus den Lauf/Geh-Abschnitten –
  dort nur bei echten Gehpausen (≥ 40 s) zwischen mindestens zwei gleich langen, direkt aufeinanderfolgenden Läufen. Was davor bzw. danach liegt,
  ist Ein- bzw. Auslaufen (`seg[].p` = 'e'/'a') und steht auf der Lauf-Seite getrennt. Der Wochenplan entscheidet, ob ein Lauf als locker oder
  Intervall zählt. Intervalle mit Trabpausen (die Uhr erkennt nur Gehen) findet Sabrly am Tempo: zwei klar getrennte Tempos (≥ 22 %),
  mindestens 3 gleich lange schnelle Blöcke (2, wenn der Plan „Intervalle“ sagt). Bei lockeren Läufen zeigt die Lauf-Seite keine Tabelle,
  nur die Summe der kurzen Gehpausen. Läufe mit älterer Auswertung (`g.v` < 3) lädt das Skript einmal neu; selbst geänderte Intervalle bleiben.
- Für die Auswertung mit Claude speichert Sabrly je Lauf einen Minuten-Verlauf (`g.cv`: Pace, Puls, Kadenz, Höhe), die aerobe Entkopplung
  (`g.dc`, nur bei Läufen ohne Intervalle), die Puls-Erholung in Gehpausen (`seg[].d`) sowie Kadenz und Höhenänderung je km.
  „Für Claude kopieren“ nimmt alles mit. Ein selbst eingetragener Lauf am selben Tag bekommt die Werte dazu.
- Krafttraining und sonstige Einheiten (z. B. Indoor-Radfahren, ab 20 min; Gehen nicht) landen in `ga` und werden der Sabrly-Session
  mit der nächsten Startzeit zugeordnet. Gelöschte oder ausgeblendete Einheiten merkt sich der Tag in `gdel`.
- Für heute und gestern hakt der Import den Lauf- bzw. Trainings-Habit ab, ältere Tage bleiben unverändert.
- Status für die App: Dokument `garmin` (zuletzt geprüft, Fehler, letzte Einheiten), sichtbar unter Einstellungen → Training.
- „Bericht für Claude (Test)“ im Skript zeigt, was die Garmin-Schnittstelle liefert (ohne Standort und Personendaten).

## Entwicklung

Quellen, Bau-Skript und Tests liegen in `dev/`. Wie man baut, testet und veröffentlicht, steht in `CLAUDE.md`.
