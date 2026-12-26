# Kaaba-Kompass (seit 26.12.2026)

Seiten `kaaba` (Kompass), `kaabas` (mit der Sonne), `kaabak` (Straßenkarte). Symbol neben den Gebeten auf Heute (`.pray-h .kn`), nur wenn Gebet an ist und ein Gebets-Habit da ist (`kaAn`). Kopf von `dev/src/js/kompass.js`.

## Regeln

- **Nie überzeugt falsch.** Gezeigt wird nur, was der Sensor als gültig meldet, immer mit seiner Genauigkeit. Sonst sagt die Seite, was los ist und was hilft (`kaLage`): keine Erlaubnis, kein Sensor, ungültig, über 20° ungenau, geneigt, quer gehalten, Stadt unbekannt, Stadt keine 50 km von der Kaaba entfernt. Der weiße Zeiger oben ist nur da, wenn sich die Karte wirklich mitdreht; liegt sie fest, steht dabei, dass Norden oben ist.
  Schweigt der Sensor 3 s, verschwindet die Richtung.
- **Erlaubt sind 20° nach links und rechts** (`KAFREI`, Vorgabe von Zeynel): als Bogen auf dem Ring und als „Schon im erlaubten Bereich“. Angezeigt wird trotzdem so genau wie möglich.
- **Ort** ist die eingestellte Stadt, unterwegs die dortige, nie der Standort des iPhones. Ein paar Kilometer ändern die Richtung in Deutschland um weniger als 0,1°. Die Lage kommt aus `gebetszeiten/orte.json` und bleibt je Stadt unter `sabrly-ort:<Stadt>` auf dem Gerät, danach geht alles ohne Netz. Gemerkt wird nur aus einer Liste mit `"lage":2` (`ORTE.neu`): Der Service Worker liefert bei schwachem Netz noch die alte mit falschen Lagen. Werden Lagen berichtigt, `lage` in `scripts/gebetszeiten.mjs`, `orte.json` und `loadOrte` hochzählen und die gemerkten verwerfen.

## Rechnen (`kompass-daten.js`, ohne Bildschirm und Netz)

- `kaabaVon(la,lo)` = Großkreis, geografisch Nord. `webkitCompassHeading` zeigt **magnetisch** Nord, darum + `missweisung()` (World Magnetic Model 2025, gilt bis Ende 2029; danach mit `dev/kompass/daten.cjs` neu erzeugen). `webkitCompassAccuracy` unter 0 = ungültig.
- `sonneBei`/`sonneWende` = Sonnenstand, Auf- und Untergang: die Gegenprobe ohne Sensor. Umrisse der Länder liegen im Bau, kein Netz.
- iOS fragt nach der Erlaubnis nur direkt im Tipp (`kaFragen`) und nach jedem Neustart der App neu. Nach „Nicht erlauben“ erst wieder, wenn Sabrly ganz geschlossen war.
- Der Sensor läuft nur, solange die Seite offen und zu sehen ist (`kaHoeren`, von `render()` aufgerufen).

## Straßenkarte

- basemap.de (BKG): kostenlos, ohne Schlüssel, nur Deutschland, Quellenvermerk Pflicht (CC BY 4.0). Lädt erst nach Zustimmung (`<Konto>:karte`, je Gerät). Der Dienst sieht IP-Adresse und Ausschnitt; die Karte beginnt in der Stadtmitte.
- `referrerPolicy=no-referrer`, damit er nicht erfährt, woher der Aufruf kommt. **Kein `crossOrigin`:** Das schickte die Herkunft doch mit.

## Prüfen

- `dev/tests/gebet/kompass.mjs` (Richtung, Missweisung und Sonne gegen veröffentlichte Werte), `orte.mjs` (Lage jeder deutschen Stadt gegen ihre Gebetszeiten), Filter `kaa` (Seiten), `rand`.
- `orte.json` hatte 65 falsche Lagen (Namensvettern). `scripts/gebetszeiten.mjs` hält die berichtigten fest; `orte.mjs` schlägt an, wenn neue dazukommen.
