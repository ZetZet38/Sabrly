#!/usr/bin/env bash
# Baut und prüft beide Fassungen eines Claude-Widgets mit check.mjs aus dem Skill iphone-widget-builder. Aufruf: bash dev/widgets/pruefen.sh gebet
cd "$(dirname "$0")"; G=$(ls -d /root/.claude/skills/synced/*/iphone-widget-builder 2>/dev/null | head -1); n=$1; shift
[ -n "$G" ] || { echo "Skill iphone-widget-builder fehlt"; exit 1; }
node bauen.mjs "$n" || exit 1
for o in "$n" "$n-probe"; do cp "$n-look.json" "out/$o/look.json"; done
node "$G/check.mjs" "$PWD/out/$n" "$@" >"out/$n.txt" 2>&1 & a=$!; node "$G/check.mjs" "$PWD/out/$n-probe" "$@" >"out/$n-probe.txt" 2>&1; wait $a
for o in "$n" "$n-probe"; do echo "===== $o"; cat "out/$o.txt"; done
