// Baut die Claude-Widgets: <name>.js holt sich mit „/* TEIL x */“ die gemeinsamen Teile (verbindung, grund, gebetstag, habits) → out/<name>/widget.js. Dazu out/<name>-probe/: dasselbe Widget, schon verbunden und mit einem Beispieltag,
// damit check.mjs (Skill iphone-widget-builder) auch die Ansichten nach dem Verbinden prüft. Veröffentlicht wird nur out/<name>/.
// Aufruf: node dev/widgets/bauen.mjs [name …]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const W = path.dirname(fileURLToPath(import.meta.url)), lies = p => fs.readFileSync(path.join(W, p), 'utf8'), C = lies('../../config.js'), wert = k => new RegExp(k + ':\\s*"([^"]+)"').exec(C)[1];
const alle = fs.readdirSync(W).filter(f => f.endsWith('.json') && !f.includes('-')).map(f => f.slice(0, -5));
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : alle) {
  const code = lies(n + '.js').replace(/\/\* TEIL (\w+) \*\/\n/g, (_, t) => lies(t + '.js')).replace('@WEBKEY@', wert('apiKey')).replace('@PROJEKT@', wert('projectId'));
  const J = JSON.parse(lies(n + '.json')), DIENST = (/PUSH_URL\s*=\s*"([^"]*)"/.exec(C) || [])[1]; // Wer Gebete, Habits oder Aufgaben abhakt, stoppt die Erinnerungen beim Dienst für Mitteilungen (ruhe in verbindung.js)
  const schreib = (o, c) => { fs.mkdirSync(path.join(W, 'out', o), { recursive: true }); fs.writeFileSync(path.join(W, 'out', o, 'widget.js'), c); fs.writeFileSync(path.join(W, 'out', o, 'widget.json'), JSON.stringify({ ...J, hosts: [...J.hosts, ...(DIENST && ['gebet', 'heute'].includes(n) ? [new URL(DIENST).host] : [])], ...(o === n ? { updates: [] } : {}) })); }; // Vor dem Verbinden ändert sich nichts von selbst, darum prüft check.mjs die Zeilen „updates“ nur an der Probe
  schreib(n, code);
  const probe = await import(fs.existsSync(path.join(W, n + '-probe.mjs')) ? './' + n + '-probe.mjs' : './probe.mjs'), eins = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(n + ': ' + a); return s.replace(a, () => b); };
  const zeit = new Date();
  let p = eins(code, 'initialState: LEER', 'initialState: ' + (probe.beispiel ? JSON.stringify(probe.beispiel(zeit)) : `{ ...LEER, st: "da", a: kurz(${JSON.stringify(probe.auszug(zeit, process.env.PROBE_FALL || ''))}) }`)); p = eins(p, 'storage.get("zugang", null)', '({ r: "probe", u: "probe" })');
  const zone = process.env.PROBE_ZONE || 'Europe/Berlin'; p = p.replaceAll('ctx.timeZone', JSON.stringify(zone)); schreib(n + '-probe', p); // andere Tageszeit ansehen: PROBE_ZONE=Asia/Dubai
  console.log(n, code.length, 'Zeichen,', code.split('\n').length, 'Zeilen');
}
