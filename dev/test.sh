#!/usr/bin/env bash
# Alle Tests von Sabrly: Bau, Widget-Skript (Scriptable-Nachbau), Garmin-Logik, Web-App im Browser.
# Aufruf: bash dev/test.sh   (von überall). Die Teile laufen gleichzeitig (~1 min).
# Ergebnis am Ende: "ALLES GRÜN" oder "FEHLER".
set -u
cd "$(dirname "$0")"
PORT="${PORT:-8766}"; fail=0; OUT=$(mktemp -d); srv=""; trap '[ -n "$srv" ] && kill "$srv" 2>/dev/null; rm -rf "$OUT"' EXIT
echo "== Bau (dev/src → index.html)"
python3 build.py >/dev/null || { echo "Bau fehlgeschlagen"; echo "FEHLER – siehe oben"; exit 1; }
if git -C .. diff --quiet -- index.html; then echo "index.html unverändert"; else echo "index.html neu gebaut (geändert)"; fi

node tests/widget/run.js ../widget/sabrly-widget.js ../widget/loader.js >"$OUT/widget" 2>&1 & W=$!
node tests/claude-widget/run.mjs >"$OUT/claude" 2>&1; C=$?   # baut zuerst alle Claude-Widgets
node tests/claude-widget/vier.mjs >"$OUT/vier" 2>&1 & V=$!

# Dienst für Mitteilungen in Cloudflares Laufzeit (Miniflare)
D=""; if [ -d node_modules/miniflare ]; then node tests/server/run.mjs >"$OUT/dienst" 2>&1 & D=$!; fi

# Gebet: Ortsliste gegen die Zeiten, Rechnen des Kompasses
node tests/gebet/orte.mjs >"$OUT/orte" 2>&1 & GO=$!
node tests/gebet/kompass.mjs >"$OUT/kompass" 2>&1 & GK=$!
node tests/gebet/feiertage.mjs >"$OUT/feiertage" 2>&1 & GF=$!

G=()
if node -e "require.resolve('@garmin/fitsdk'); require.resolve('fflate')" 2>/dev/null || [ -d node_modules/@garmin/fitsdk ]; then
  for t in detect_test pace_test fit_test; do (cd tests/garmin && exec node "$t.mjs") >"$OUT/$t" 2>&1 & G+=("$t:$!"); done
fi

B=""
if node -e "require('playwright')" 2>/dev/null; then
  python3 tests/web/build_harness.py >/dev/null
  (cd tests/web && exec python3 -m http.server "$PORT") >/dev/null 2>&1 & srv=$!
  sleep 1; PORT="$PORT" node tests/web/runweb.js >"$OUT/web" 2>&1 & B=$!
  PORT="$PORT" node tests/claude-widget/ganz.mjs >"$OUT/ganz" 2>&1 & E=$!
  M=""; if [ -n "$D" ]; then node tests/server/ganz.mjs >"$OUT/dienstganz" 2>&1 & M=$!; fi
fi

echo "== Widget"
wait $W; grep -E '^FAIL' "$OUT/widget"; tail -1 "$OUT/widget"; tail -1 "$OUT/widget" | grep -q ' FAIL 0$' || fail=1
echo "== Claude-Widgets"
grep -E '^FAIL' "$OUT/claude"; echo "Gebet: $(tail -1 "$OUT/claude")"; [ $C -eq 0 ] || fail=1
wait $V || fail=1; grep -E '^FAIL' "$OUT/vier"; echo "Heute, Schicht, Essen, Spruch: $(tail -1 "$OUT/vier")"
echo "== Dienst für Mitteilungen"
if [ -n "$D" ]; then wait $D || fail=1; grep -E '^FAIL' "$OUT/dienst"; tail -1 "$OUT/dienst"; else echo "übersprungen: erst 'npm install' in dev/ ausführen"; fail=1; fi
echo "== Gebet"
wait $GO || fail=1; grep -E '^FAIL' "$OUT/orte"; echo "Ortsliste: $(tail -1 "$OUT/orte")"
wait $GK || fail=1; grep -E '^FAIL' "$OUT/kompass"; echo "Kompass: $(tail -1 "$OUT/kompass")"
wait $GF || fail=1; grep -E '^FAIL' "$OUT/feiertage"; echo "Islamische Feiertage: $(tail -1 "$OUT/feiertage")"
echo "== Garmin-Logik"
if [ ${#G[@]} -eq 0 ]; then echo "übersprungen: erst 'npm install' in dev/ ausführen"; fail=1; fi
for x in "${G[@]}"; do t=${x%%:*}; wait "${x##*:}"; r=$?; grep -E '^FAIL' "$OUT/$t"; echo "$t: $(tail -1 "$OUT/$t")"; [ $r -eq 0 ] || fail=1; done
echo "== Web-App (Browser)"
if [ -n "$B" ]; then
  wait "$B"; grep -E 'FAIL [^0]|^ +FAIL|TIMEOUT|pageerrors' "$OUT/web" | grep -v '^ALL'; tail -1 "$OUT/web"; tail -1 "$OUT/web" | grep -q ' FAIL 0$' || fail=1
  wait "$E" || fail=1; grep -E '^FAIL' "$OUT/ganz"; echo "App und Claude-Widget zusammen: $(tail -1 "$OUT/ganz")"
  if [ -n "$M" ]; then wait "$M" || fail=1; grep -E '^FAIL' "$OUT/dienstganz"; echo "App und Dienst zusammen: $(tail -1 "$OUT/dienstganz")"; fi
else echo "übersprungen: Playwright fehlt ('npm install' in dev/, dann 'npx playwright install chromium')"; fail=1; fi
[ $fail -eq 0 ] && echo "ALLES GRÜN" || echo "FEHLER – siehe oben"
exit $fail
