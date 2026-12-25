# Mitteilungen

Zwei Wege: direkt aus Sabrly über den Dienst bei Cloudflare (seit 24.12.2026, der Hauptweg) und über das Scriptable-Skript (soll wegfallen, sobald der erste zuverlässig läuft).
**Regeln für Zeitpunkte und Texte immer in App (`pnPlan`) und Skript (`buildPlan`) gleich ändern**, `dev/tests/server/ganz.mjs` vergleicht beide.

## Direkt aus Sabrly (Kopf von `dev/src/js/mitteilungen.js` und `server/mitteilungen.js`)

- **Idee:** Das Handy rechnet den ganzen Plan (`pnPlan`, gleiche Regeln wie `buildPlan` im Skript, `dev/tests/server/ganz.mjs` vergleicht beide), verschlüsselt jeden Text für jedes Gerät (`pnChiff`, RFC 8291, auf 64 Bytes aufgefüllt) und legt ihn beim Dienst ab.
  Der Dienst kennt nur Zeitpunkte, Geräteadressen und Prüfwerte (`pnKenn`), nie Inhalte. Ändert man eine Regel für Mitteilungen, **immer in beiden** (App und Skript), solange es Scriptable gibt.
- **Dienst** (Cloudflare, frei): `wrangler.jsonc` im Wurzelordner, Worker `sabrly`, je Konto ein Durable Object `Konto` mit Wecker (kein Minutentakt), `Schluessel` erzeugt das VAPID-Paar selbst und gibt den privaten Teil nie heraus. Es gibt **kein Geheimnis**, das jemand eintragen müsste.
  Cloudflare baut bei jedem Merge auf `main` von selbst. Name im Dashboard und `name` in `wrangler.jsonc` müssen gleich bleiben, sonst schlägt der Bau fehl.
  Rot gemeldete „Workers Builds“ auf anderen Branches sind nur Vorschau-Baue, die hier niemand braucht (Zeynel hat sie am 25.12.2026 abgeschaltet: sabrly → Settings → Builds → Reiter „Previews Base“; unter „Production“ bleibt alles an). Es zählt der Bau auf `main`; ob der Dienst läuft, zeigt `live.mjs`. Frei sind 100.000 Aufrufe je Tag (Reset 0 Uhr UTC), darüber Fehler, keine Kosten.
- **Wege:** `GET /` öffentlicher Schlüssel · `POST /plan` ganzer Plan, Texte nur für Neues (fehlt einer: 409 `{fehlt}`) · `/pause` Ende der Trainingspause, neben dem Plan · `/jetzt` Probe · `/aus` alles löschen · `/still` stummschalten ohne Anmeldung (für die Claude-Widgets). Anmeldung mit dem Firebase-Token, CORS nur für GitHub Pages, nur bekannte Push-Dienste.
- **Abgleich** `pnBald()`/`pnSync()`: nach jeder Änderung (außer Essen und Bild), höchstens alle 4 s ein Aufruf (`pnTakt`, Tests stellen ihn auf 0), beim Schließen sofort (`pnSync(true)`, dazu `pnStill()` = nur Abgehaktes stummschalten), alle 30 Min. offen; nur, wenn sich etwas geändert hat. `pnSync` wartet auf den ersten Eingang der Widgets. Lokaler Stand `lsKey()+':mit'`.
- **Mehrere Geräte:** `pnNr`/`pnOk` zählen Änderungen. Der Plan trägt `v` (Stand, den dieses Gerät kennt), `neu` (hier geändert) und `w` (Eingang der Widgets nicht gelesen); hat ein anderes Gerät den neueren Plan, antwortet der Dienst `alt` und behält ihn. Alte App und alter Dienst kennen die Felder nicht, beides läuft weiter. Höchstens 8 Geräte, unbekannte Push-Dienste meldet er als `fremd`.
- Gebets-Erinnerungen plant die App für heute und morgen ganz, Adhan bis 10 Tage. Fehlen Gebetszeiten, holt `ptNeu()` sie nach, sobald wieder Netz da ist.
- Dienst: Fehler bei Apple wiederholt er fünfmal in knapp 15 Minuten (`NOCH`), ohne Antwort nur dreimal (kann schon angekommen sein). Jeder Weg hat seine eigene Bremse (`#oft(weg,n)`).
- Dokument `push` = `{x: Kennwort für Kennungen, d:{Gerät: {e,p,a,n,t} | 0}, sc: 0 = Scriptable aus, w: zuletzt alle Claude-Widgets getrennt}`. Aus `x` und `w` entsteht der Zugang zum Stummschalten; passt der zuletzt geschickte nicht mehr dazu, plant `pnSync` neu. `w` geht als `sn` mit: Der Dienst behält den jüngsten Zugang, auch wenn danach ein Gerät ohne ihn (alte App) plant, und gibt ihn in `k` zurück. Ein Abo gilt je Gerät; Apple meldet tote Abos (404/410), der Dienst reicht sie als `tot` durch, `pnPruefen` erneuert still.
- **Ohne `PUSH_URL`** (config.js) verhält sich alles wie vorher (Seite `snotif` mit Anleitung für Scriptable).
- `sw.js`: `push` zeigt an und ersetzt Älteres zur selben Sache (`data.g`; iOS beachtet `tag` nicht), `notificationclick` merkt das Ziel im Cache `sabrly-link` (iOS verliert manchmal die Adresse), `pnLink()` springt hin. Texte sind zugleich „Declarative Web Push“ (`web_push:8030`), damit sie auch ohne `sw.js` erscheinen.
- **Grenzen, ehrlich sagen:** keine Knöpfe in der Mitteilung; der Text der täglichen Erinnerung kennt Haken aus Claude-Widgets erst, wenn Sabrly offen war; Haken brauchen kurz Internet.
- **Claude-Widgets:** Der Auszug trägt `m` = `{u: Adresse, k: Zugang, g:{Eingangs-Kennung: Gruppe}}`; `ruhe()` in `verbindung.js` ruft nach jedem Haken `/still`. `bauen.mjs` trägt den Host aus `PUSH_URL` bei „Sabrly Gebet“ und „Sabrly Heute“ ein; ändert er sich, beide neu hochladen.

## Über Scriptable (Skript, seit v15)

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
