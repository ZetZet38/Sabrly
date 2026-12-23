// Kleiner Nachbau der Claude-App für Widgets: storage, fetch, Knoten als Objekte. Unbekannte Namen werfen, wie in der echten App.
import fs from 'node:fs'; import vm from 'node:vm';
const NODES = ['VStack', 'HStack', 'ZStack', 'Grid', 'GridRow', 'Group', 'Spacer', 'Divider', 'Text', 'Icon', 'Image', 'Rectangle', 'RoundedRectangle', 'Circle', 'Ellipse', 'Capsule', 'Path', 'Gauge', 'Progress', 'Chart', 'Dots', 'Button', 'Toggle', 'Link', 'List', 'Header'];
export function app(file, { fetch, uhr, zone = 'Europe/Berlin' }) {
  const store = new Map(), knoten = type => (...a) => { const n = { type, props: {}, kids: [] }; const add = x => { if (x == null || x === false) return; if (Array.isArray(x)) return x.forEach(add); if (typeof x === 'object' && !x.type) return Object.assign(n.props, x); n.kids.push(typeof x === 'object' ? x : String(x)); }; a.forEach(add); return n; };
  class Zeit extends Date { constructor(...a) { a.length ? super(...a) : super(uhr()); } static now() { return uhr(); } }
  const G = { fetch, storage: { get: (k, f) => (store.has(k) ? JSON.parse(store.get(k)) : f), set: (k, v) => { const s = JSON.stringify(v === undefined ? null : v); if (s.length > 65536) throw new Error('storage voll'); store.set(k, s); }, remove: k => store.delete(k) }, Date: Zeit, Intl, console, setTimeout, sleep: ms => new Promise(r => setTimeout(r, ms)), widget: null };
  for (const n of NODES) G[n] = knoten(n); vm.createContext(G); vm.runInContext(fs.readFileSync(file, 'utf8'), G);
  const w = G.widget, A = { store, state: JSON.parse(JSON.stringify(w.initialState)), fehler: null };
  const ctx = (family = 'medium') => ({ state: JSON.parse(JSON.stringify(A.state)), family, ...{ small: { width: 162, height: 162 }, medium: { width: 342, height: 162 }, large: { width: 342, height: 358 }, extraLarge: { width: 342, height: 554 }, extraWide: { width: 742, height: 358 } }[family], now: uhr(), locale: 'de-DE', timeZone: zone, units: { hours: 24 }, isPreview: false });
  const sichern = c => { const s = JSON.stringify(c.state); if (s.length > 65536) throw new Error('state zu groß'); A.state = JSON.parse(s); };
  A.load = async () => { const c = ctx(); try { await w.load(c); sichern(c); A.fehler = null; } catch (e) { A.fehler = e.message; } };
  A.tip = async (action, args, family) => { const c = ctx(family); await w.actions[action](c, args); sichern(c); };
  A.bild = (f = 'medium') => (w.lockScreen[f] || (f === 'control' ? w.control : f === 'extraWide' ? w.extraWide : w.render))(ctx(f));
  A.text = f => { const T = []; const go = n => { if (typeof n === 'string') return T.push(n); if (n.props.label && !n.kids.length) T.push('[' + n.props.label + ']'); n.kids.forEach(go); }; go(A.bild(f)); return T.join(' | '); };
  A.tasten = f => { const B = []; const go = n => { if (typeof n === 'string') return; if (n.type === 'Button') B.push({ action: n.props.action, args: n.props.args, text: JSON.stringify(n) }); n.kids.forEach(go); }; go(A.bild(f)); return B; };
  A.zeiten = f => w.timeline(ctx(f)); A.hat = f => !!w.lockScreen[f]; A.jetztWichtig = () => w.relevantNow(ctx()); return A;
}
// abgehakte Gebete, wie sie die mittlere Größe zeigt
export const gez = W => (JSON.stringify(W.bild('medium')).match(/, gebetet/g) || []).length;
