# Garmin und Scriptable-Skript (`widget/sabrly-widget.js`)

Der Import läuft seit 02.01.2027 wieder (Zeynel hat den Schlüssel erneuert). Den Schlüssel nicht von selbst ansprechen, nie nach ihm fragen.

## Garmin (Abschnitt „Garmin (Personal API)“)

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
- Kraft und Sonstiges (ab 20 min, kein Gehen) → `ga[]`; die App ordnet Garmin-Kraft der Sabrly-Session mit der nächsten Startzeit zu. `kcal` daraus und aus `run[].g` steht auch im Kopf der Essen-Seite (`eBrand`).
- Zeynels Stand: Uhr mit metrischen Einheiten, Auto-Lap 1 km. Erster Schlüssel am 10.11.2026 für 30 Tage erstellt
  (abgelaufen ~10.12.2026), am 02.01.2027 erneuert. Neu erstellen in Garmin Connect, in Scriptable „Schlüssel ersetzen“.
- Seit v21 (25.12.2026): Einmal Geladenes merkt sich das Skript (`gFit`), ob es im Konto schon da ist, prüft `gDa` über die Nachbarmonate. Einheiten, deren Aufzeichnung noch fehlt, versucht es bis zu achtmal; `g.v=0` = noch nicht ausgewertet. Mit einem von Hand eingetragenen Lauf legt es nur zusammen, wenn Strecke und Dauer passen. `garmin.err`: `key` = Schlüssel, `net` = einen Tag lang kein Netz, `teil` = etwas fehlt noch.
- Offen: Ein ohne Netz von Hand eingetragener Lauf, den das Skript im selben Moment importiert, steht doppelt da.

## Scriptable

- Erste Zeile `// SABRLY_WIDGET vN` bei jeder Änderung am Skript hochzählen, `loader.js` lädt es von GitHub Pages.
- `tagAb`, `kalTag`, `frueh` rechnen wie die App. Abmelden im Skript räumt alle eigenen Dateien weg.
- Mitteilungen von Scriptable und Widgets können die Home-Bildschirm-PWA **nicht** öffnen (eigene Mitteilungen von Sabrly schon) → Inhalte direkt in die Mitteilung schreiben.
- Scriptable: Widgets haben wenig Zeit/Speicher → Garmin-Import im Widget begrenzt (Zeitbudget, wenige Einheiten).
