# Training und Läufe (`S.training`, Kopf von `dev/src/js/training.js`)

- `days:[{id,name,sub,col,blocks}]`, `ex` (eigene Übungen), `weeks:{Montag:{d:{0..6:[ids]}, s:{0..6:'F'|'S'|'N'}}}` (Plan + Schicht),
  `habit`/`rhabit` (Habit für Training/Lauf, automatisch abhaken), `hr` (Pulsgrenze locker), `snd`, `wake`.
- Baustein: `{k:'ex',id,e,p:[{k,r}],lo,hi,rest,note}` oder EMOM `{k:'emom',id,v,n,it:[{e,r,k}],note}`.
- **Komplex** (seit 26.12.2026, Kopf von `komplexe.js`): mehrere Übungen in fester Reihenfolge mit derselben Kettlebell (1 oder 2, ein Gewicht), einmal durch = eine Runde. Bibliothek `S.settings.kx=[{id,n,kb,kg,rd,rest,it:[{i,e,r,s?}]}]` (`s:1` = je Seite), geprüft von `normKx`. Ein Komplex steht nur dort, Ändern gilt in jedem Trainingstag.
  - **Warum bei den Einstellungen:** Eine noch offene alte App wirft in `S.training` weg, was sie nicht kennt, in `settings` nicht. Im Tag steht darum ein EMOM-Baustein (`id` = `kx:<Komplex>:<Zufall>`, höchstens 6 Übungen, Name und Gewicht in `note`) als Verweis und Kopie, in der Einheit `{b:'kx:…',em:{…},kx:{id,n,kb,kg,rest,t?}}`.
    Immer über `kxVon(b)` (Baustein) und `kxEin(x)` (Einheit) lesen, nie selbst in `em` rechnen: Beim EMOM ist jede Runde eine Übung, beim Komplex alle. `kxSichern(K)` speichert und hält die Kopien frisch.
    Bearbeitet eine alte App eine Einheit, bleiben nur `b` und `em` ohne `s`. Darum hängt `kxSpur` beim Speichern an `b` an, wie viele Kettlebells es waren und welche Übungen je Seite zählten (`…~2.1.4`).
  - **Stift im laufenden Training:** Sind schon Runden geschafft und ändern sich Gewicht oder Übungen, fragt die App. „Ab der nächsten Runde“ teilt in zwei Karten (`kxTeilen`), so bleiben Tonnen und Verlauf richtig. Angehängte Runden bleiben.
  - Seite „Komplex“: Hat das andere Gerät ihn geändert, während sie offen war, führt `kxsave` mit `m3` zusammen (`UI.page.b` = Stand beim Öffnen). Beim Tippen nie `render()`, sondern `kxFrisch(…)`, sonst geht der Tipp auf „Sichern“ verloren.
  - Seiten `kxs` (Bibliothek, Auswahl), `kxe` (anlegen, ändern; `nur` = nur diese Einheit), `kxd` (Verlauf: Punkt = Runde, Farbe = Gewicht). Im Training `kxKarte`, Zustand `x.kx`, `x.r` = erste offene Runde, `x.tt` = Zeit je Runde. Tonnen = Runden × Wiederholungen × Gewicht (`kxVol`, Körpergewicht zählt nicht), Wochensätze: jede Runde ein Satz je Übung.
  - `LIB`: `kb` = Gruppe „Kettlebell“, `ea` = einarmig (mit einer Kettlebell von selbst je Seite), `kn` = kurzer Name im Komplex. Eine eigene Übung, die in einem Trainingstag oder Komplex steckt, lässt sich nicht löschen. Kommt sie in alten Trainings vor, bleibt sie mit `weg:1` in `T.ex`: nicht mehr in den Listen, aber dort mit Namen (`exBenutzt`).
- EMOM hinzufügen: Auswahlseite `pick` (Modus `add` = Trainingstag, `wadd` = nur heute) zeigt „EMOM“ oben (`pkemom` → `newEmom()` → Seite `blk`, gespeichert erst mit „Sichern“).
- Session pro Tag: `tr:[{id,day,n,st,en,lt?,feel,x:[{b,e,s:[{k,r,q?,t?}]} | {b,em:{v,n,it,ok}}]}]`. `q` = RIR 0–4 (4 = „4+“), fehlt, wenn nicht gewählt.
  `t` = Sekunden seit Start `st`, gesetzt beim Abhaken (nicht beim Nachtragen/Bearbeiten; Abhaken zurücknehmen löscht es). `lt:1` = nachgetragen (Minuten geschätzt, keine Pausenuhr, verfällt erst 14 Tage nach dem Anfangen, nicht nach dem Datum).
- Aufwärmen: `tr[].wu:{m?,t:['rad'|'band'|'mob'|'sets']}` – `m` = Minuten von Trainingsstart bis zum ersten abgehakten Arbeitssatz **oder EMOM-Beginn** (`wFs`/`emBegun`, `UI.w.fs`, nur für heute;
  Uhr `#wwu`), `t` = Auswahl. Aufwärmsätze liegen **getrennt** in `x.ws:[{k,r}]` (im Trainingsmodus `sets[].w=1`, Satznummer antippen = Schalter, ⋯ → „Aufwärmsatz davor“ fügt vorn ein) –
  `x.s` enthält nur Arbeitssätze, darum ignorieren Progression, PRs, Tonnen, Wochensätze, `lastFor`/`histFor` sie automatisch. Im Trainingsmodus überall `wDone(s)` (= erledigt und nicht `w`) und `wNo(x,j)` (Arbeitssatz-Index) benutzen.
- **Satz mehr oder weniger** (Wunsch vom 01.01.2027): Knopf „− Satz +“ (`.stz`, `wdelset`/`waddset`) in der Zeile mit „+ Notiz“, nicht unter ⋯. Weg kommt der letzte Arbeitssatz, einer bleibt immer, mit „Rückgängig“ (samt `W.fs`). `wStill(el,fn)` hält den Knopf beim Neuzeichnen unter dem Finger. Nur beim Komplex steht „Letzte Runde entfernen“ weiter unter ⋯, in der Runden-Zeile ist kein Platz.
- Unter 375 px Breite steht die Einheit **unter** der Zahl, sonst wird „27,5“ zu „27“ abgeschnitten (Test `rand`).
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
  `histAll()`, nach Monaten gruppiert, erst 6 Monate, dann „Ältere anzeigen“, Filter Alle/Kraft/Laufen in `UI.page.f`). `runRow` nutzt auch „Letzte Läufe“ (`pRuns`).
- **Supersatz:** `ss` (Kennung) auf Baustein, Trainingsmodus-Eintrag und gespeichertem `x[]` – gilt nur für **direkt aufeinanderfolgende** Einträge mit gleichem `ss`
  (`ssRun(L,i)` liefert die Indizes, `ssClean(L)` entfernt verwaiste `ss`; nach jedem Umsortieren/Entfernen aufrufen). Im Training: `wCur` wählt abwechselnd die Übung mit den wenigsten
  erledigten Arbeitssätzen, `wRestAfter` startet die Pause erst nach der Runde (Pause der letzten Übung, nur dort das Pausen-Rad). `wTimes`: Rückkehr zur ersten Übung = Pause, Wechsel im Supersatz zählt nicht als Übungswechsel.
  Verbinden/Trennen/Entfernen über ⋯ (`wmore` → `wsson`/`wssoff`/`wdelex`, Schalter `ssperm` = auch im Trainingstag, `ssPlan`); im Trainingstag Verbinder `blkss` (`ssLink`).
- Notizfeld im Training ist ein `<textarea data-wn>` (wächst per `noteFit`, Enter = fertig, Zeilenumbrüche werden zu Leerzeichen).
- „Letztes Mal“ (`lastFor`) = jüngste Einheit mit dieser Übungs-ID, **egal an welchem Trainingstag** (Baustein `b` zählt seit 15.11.2026 nicht mehr), ebenso `plateau`. EMOM-Runden zählen nicht. Verschiedene IDs (z. B. `curls` Maschine vs. `kcurls` Kabel) sind verschiedene Übungen.
- Doppelte Progression; „Hart“ hält das Gewicht; Plateau = 5 Einheiten ohne Fortschritt; Wochensätze je Muskel
  (`MUS`: Brust, Rücken, Schultern, Bizeps, Trizeps, Beine, Core).
- Der laufende Stand liegt je Konto in localStorage `:wo` (`wPersistSoon`, beim Verbergen der App sofort über `wJetzt()`), beim Kontowechsel bleibt er beim richtigen Konto.
- Videolinks nur über `vidUrl()` (ergänzt `https://`, lässt nichts anderes zu).
