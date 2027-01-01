// Web-Tests: alle Testseiten gleichzeitig im Browser. PORT = lokaler Server (siehe dev/test.sh), Argument = nur Seiten mit diesem Text.
const { chromium } = require('playwright');
// Manche Tests stellen die Uhr ein paar Minuten vor: kurz vor Mitternacht laufen sie darum in einer anderen Zeitzone
const NACHT = new Date().getHours() >= 23;
const KACHEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch(); const base = 'http://127.0.0.1:' + (process.env.PORT || 8765) + '/';
  const pages = [['web_train.html', 90000], ['web_run.html', 180000], ['web_ern.html', 60000], ['web_wid.html', 60000], ['web_kal.html', 60000], ['web_bed.html', 30000], ['web_mit.html', 60000], ['web_kaa.html', 60000], ['web_kom.html', 60000], ['web_auth.html', 30000], ['web_nocfg.html', 20000], ['web_nav_aufgaben.html#aufgaben', 20000], ['web_nav_statistik.html#statistik', 20000], ['web_nav_heute.html#mood', 20000]]
    .filter(([p]) => !process.argv[2] || p.includes(process.argv[2]));
  let fails = 0, total = 0;
  // web_run wartet viel und rechnet wenig: Die Prüfungen am Bild (rand, zug, start) laufen daneben, sobald die übrigen Seiten fertig sind
  const seite = async ([p, to]) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: /web_(ern|wid|kal|mit|kaa)/.test(p) ? 'Europe/Berlin' : NACHT ? 'America/New_York' : undefined }); const pg = await ctx.newPage();
    await pg.route(/\/(essen|scanner|gebetszeiten)\//, r => { const f = require('path').join(__dirname, '../../..', new URL(r.request().url()).pathname); require('fs').existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); });
    // echtes Netz sperren (gstatic), damit auch der Weg ohne Konfiguration geprüft wird
    await pg.route(/gstatic|googleapis/, r => r.abort());
    await pg.route(/geodatenzentrum/, r => r.fulfill({ contentType: 'image/png', body: KACHEL })); // Straßenkarte: nie das Original
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(base + p);
    try { await pg.waitForSelector('#results', { timeout: to, state: 'attached' }); } catch (e) { console.log('TIMEOUT', p, errs.join(' | ')); fails++; await ctx.close(); return; }
    const txt = await pg.$eval('#results', e => e.textContent);
    const lines = txt.split('\n').filter(l => /^(PASS|FAIL)/.test(l)); total += lines.length;
    const f = lines.filter(l => l.startsWith('FAIL')); fails += f.length + (errs.length ? 1 : 0);
    console.log([p + ' ' + lines.length + ' tests ' + f.length + ' fail', ...f.map(l => '    ' + l), ...(errs.length ? ['   pageerrors: ' + errs.join(' | ')] : [])].join('\n'));
    await ctx.close();
  }, LANG = pages.filter(([p]) => p === 'web_run.html').map(seite); await Promise.all(pages.filter(([p]) => p !== 'web_run.html').map(seite));
  // iPhone mit Statusleiste (59 pt, dazu 20 pt Abstand wegen des iOS-Schleiers) und Home-Balken: die Kopfzeile darf auf keiner Seite den Inhalt verdecken, auch nicht nach dem Scrollen
  if (!process.argv[2] || 'rand'.includes(process.argv[2])) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
    await pg.route(/gstatic|googleapis/, r => r.abort()); await pg.route(/geodatenzentrum/, r => r.fulfill({ contentType: 'image/png', body: KACHEL })); await pg.route(/\/fonts\//, r => r.fulfill({ path: __dirname + '/../../..' + new URL(r.request().url()).pathname })); // echte Schriften, sonst stimmen Breiten und Umbrüche nicht
    await pg.goto(base + 'web_shot.html'); await pg.waitForSelector('#view h1'); await pg.waitForTimeout(700); // Startanimation abwarten
    if (!await pg.evaluate(async () => { const F = ['43px "Instrument Serif"', '600 20px "Barlow Condensed"', '700 20px "Barlow Condensed"']; await Promise.all(F.map(f => document.fonts.load(f))); return F.every(f => document.fonts.check(f)) && document.fonts.size > 2 })) throw new Error('Schriften fehlen')
   
    const bad = await pg.evaluate(async () => {
      const out = [], raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      ERN.on = 1; const E = { d: today(), m: 'f' }, F = normFood({ n: 'Testkeks', v: [480, 6, 60, 20, 22] });
      const X = { tform: { id: null, title: '', prio: 'n', due: '', time: '' }, ein: { ...E, q: '', tab: 'z' }, escan: { ...E, nr: '', st: '' }, esuch: { ...E, code: '20724696', st: 'none' }, emenge: { ...E, id: '', f: F, q: '50', s: '' }, efood: eForm({}, E), efrei: eFreiP(E), erez: { ...E, n: '', w: '', z: [] }, eziele: eZForm(), ewoche: { ws: weekStart(today()) }, kplan: kpNeu(), kheute: { i: 1, k: 0, ab: '' } }; KAL.on = 1; kArtenDa(); kUebernehmen(KSYS[0].m, today());
      for (const t of ['mehr', 'sgebet', 'snotif', 'squote', 'splan', 'skonto', 'sleiste', 'swidget', 'thist', 'tform', 'sessen', 'emeine', 'ein', 'escan', 'esuch', 'emenge', 'efood', 'efrei', 'erez', 'eziele', 'ewoche', 'skal', 'ksys', 'kheute', 'kplan', 'karts']) {
        UI.page = { t, ...X[t] }; UI.stack = []; render(); window.scrollTo(0, 0); await raf();
        const h = document.querySelector('.ptopbar'), a = h.getBoundingClientRect(), n = document.querySelector('.blatt').firstElementChild.getBoundingClientRect();
        if (Math.round(a.top) !== 75 || n.top < a.bottom - 1) out.push(`${t}: Kopf ${Math.round(a.top)}–${Math.round(a.bottom)}, Inhalt ab ${Math.round(n.top)}`);
        document.querySelector('.wrap').style.minHeight = '1600px'; window.scrollTo(0, 300); await raf();
        if (Math.round(h.getBoundingClientRect().top) !== 75) out.push(`${t}: klebt nach dem Scrollen bei ${Math.round(h.getBoundingClientRect().top)}`);
        document.querySelector('.wrap').style.minHeight = ''; }
      // kleine Fenster: unter der Statusleiste, ganz auf dem Schirm, nichts ragt heraus
      const ev = { id: 'e-1', n: 'Zahnarzt', d: today(), z: today(), v: '09:30', b: '10:15', w: '60', r: '', c: 'p' };
      for (const f of [{ t: 'kwahl', d: today() }, { t: 'kzeit', d: today(), z: today(), w: '-u' }, { t: 'kev', ...ev }, { t: 'kart', art: 's', id: 'F', ...KAL.a.F }, { t: 'kart', kk: 1, art: 'e', id: '', n: '', k: '', c: 't', v: '18:00', b: '19:00' }]) {
        UI.page = null; UI.tab = 'kalender'; render(); fenster({ ...f }); await new Promise(r => setTimeout(r, 330));
        const w = document.querySelector('#fenster .fen'), r = w.getBoundingClientRect(), raus = [...w.querySelectorAll('input,button,select,b,span')].some(e => { const x = e.getBoundingClientRect(); return x.width && (x.left < r.left - 1 || x.right > r.right + 1) });
        if (r.top < 88 || r.left < 8 || r.right > 382 || r.bottom > 810 || raus) out.push(`Fenster ${f.t}: ${Math.round(r.left)}–${Math.round(r.right)}, ${Math.round(r.top)}–${Math.round(r.bottom)}${raus ? ', Inhalt ragt heraus' : ''}`); fenZu(1); }
      // die schwarze Knopfleiste steht vom ersten Bild an an ihrem Platz, auch während die Seite aufsteigt
      for (const t of ['essen', 'kalender']) { UI.tab = t; render('enter'); const e = document.querySelector('.eact'), y = e.getBoundingClientRect().bottom, o = document.querySelector('.tabbar').getBoundingClientRect().top; if (Math.abs(y - o) > 2) out.push(`${t}: Knopfleiste bei ${Math.round(y)} statt ${Math.round(o)}`); await raf(); if (document.querySelector('.eact').getBoundingClientRect().bottom !== y) out.push(t + ': Knopfleiste bewegt sich') }
      return out });
    // Reiter: Kopf steht, das Blatt gleitet darüber und dockt unter der Statusleiste an; Schrift beginnt erst, wo der Schleier von iOS ausläuft (er reicht bis Statusleiste + 30 pt)
    bad.push(...await pg.evaluate(async () => {
      const out = [], raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), R = s => document.querySelector(s).getBoundingClientRect();
      const k = getComputedStyle(document.querySelector('#kappe')); if (k.position !== 'fixed' || R('#kappe').height !== 59 || !/^(rgb|color)\(/.test(k.backgroundColor)) out.push('Statusleiste ohne festen Grund ' + k.backgroundColor);
      S.quotes = [{ id: 'q1', t: 'Disziplin ist, das zu tun, was du willst, auch wenn du gerade nicht willst.', src: 'Unbekannt', type: 'satz' }]; // mit Spruch: sein Schatten darf die Seite nicht breiter machen
      for (const t of ['heute', 'kalender', 'habits', 'essen', 'training', 'aufgaben']) {
        UI.page = null; UI.stack = []; UI.tab = t; render(); window.scrollTo(0, 0); await raf();
        if (document.documentElement.scrollWidth > 390 || innerWidth > 390) out.push(`${t}: Seite ist ${Math.max(document.documentElement.scrollWidth, innerWidth)} px breit`);
        const y = document.querySelector('.top h1').getBoundingClientRect().top, b = R('.blatt').top, h = R('.top');
        if (y < 83) out.push(`${t}: Überschrift bei ${Math.round(y)}`); if (Math.abs(h.bottom - b) > 1) out.push(`${t}: Lücke zwischen Kopf und Blatt`);
        if (R('.blatt').bottom < innerHeight - 1) out.push(`${t}: Blatt endet vor dem Rand`);
        document.querySelector('.wrap').style.minHeight = '3000px'; window.scrollTo(0, 120); await raf();
        // iOS färbt seinen Schleier über der Statusleiste mit html, darauf body: beides muss auch beim Scrollen der Seitenton sein, sonst wird der Rand oben blass
        await new Promise(r => setTimeout(r, 320)); const G = s => getComputedStyle(document.querySelector(s)).backgroundColor;
        if (G('body') !== 'rgba(0, 0, 0, 0)' || G('html') !== G('#kappe')) out.push(`${t}: Rand oben ${G('html')} / ${G('body')} statt ${G('#kappe')}`);
        if (G('.grund') !== getComputedStyle(document.querySelector('.blatt'), '::before').backgroundColor) out.push(`${t}: Grund unten ${G('.grund')}`);
        if (Math.abs(R('.blatt').top - (b - 120)) > 1) out.push(`${t}: Blatt gleitet nicht`); if (R('.top').bottom < R('.blatt').top + 20) out.push(`${t}: Kopf steht nicht`);
        document.querySelector('.wrap').style.minHeight = ''; }
      return out }));
    // Darstellung folgt dem Handy, solange „Automatisch“ gewählt ist
    for (const c of ['dark', 'light', 'dark']) { await pg.emulateMedia({ colorScheme: c }); await pg.waitForTimeout(60); const got = await pg.evaluate(() => document.documentElement.dataset.theme); if (got !== c) bad.push(`Darstellung ${got} statt ${c}`); }
    await pg.evaluate(() => { localStorage.setItem('sabrly-theme', 'light'); setTheme(); }); if (await pg.evaluate(() => document.documentElement.dataset.theme) !== 'light') bad.push('Hell von Hand greift nicht');
    // Kleinster Schirm (iPhone SE der ersten Reihe oder Anzeigezoom „Größerer Text“), übliches Android und iPhone: nichts ragt heraus, nichts liegt übereinander, die Uhr im Training ist immer ganz zu sehen
    for (const [w, h] of [[320, 568], [360, 740], [390, 844]]) { await pg.setViewportSize({ width: w, height: h }); bad.push(...(await pg.evaluate(async () => {
      const out = [], raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), B = innerWidth, $$ = s => [...document.querySelectorAll(s)], t = today(), text = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() };
      const pruef = n => { if (document.documentElement.scrollWidth > screen.width || document.documentElement.scrollWidth > B) out.push(`${n}: ${document.documentElement.scrollWidth} px breit`);
        // Felder unter 16 px: iOS zoomt beim Antippen hinein und bleibt gezoomt
        const k = $$('input,select,textarea').filter(e => !['checkbox', 'radio', 'file', 'range'].includes(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16); if (k.length) out.push(`${n}: Feld mit ${getComputedStyle(k[0]).fontSize} (${k[0].id || k[0].className || JSON.stringify(k[0].dataset)})`);
        for (const e of $$('.card .tmini')) { const c = e.closest('.card'), r = c.getBoundingClientRect().right - parseFloat(getComputedStyle(c).paddingRight), x = e.getBoundingClientRect().right; if (x > r + 1) { out.push(`${n}: Feld „${e.textContent.trim()}“ ragt ${Math.round(x - r)} px über den Rand der Karte`); break } } };
      S.settings.userName = 'Maximiliane'; S.settings.prayer = { ...PDEF, on: true, habit: S.habits[0].id }; Object.assign(S.habits[0], { target: 5, freq: 'daily', labels: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] });
      S.training = normTraining({ days: tplDays(TPLS[0]) }); const D = S.training.days[2] || S.training.days[0]; D.name = 'Ganzkörper Donnerstag'; D.sub = 'Brust und Schultern'; S.training.weeks = { [weekStart(t)]: { d: { [wd(t)]: [D.id] } } };
      const ex = S.training.days.flatMap(d => d.blocks).find(b => b.k === 'ex'), bl = clone(ex); bl.p = [{ k: 102.5, r: 10 }, { k: 97.5, r: 11 }, { k: 95, r: 12 }];
      for (const x of ['heute', 'kalender', 'habits', 'essen', 'training', 'aufgaben']) { UI.page = null; UI.stack = []; UI.tab = x; render(); await raf(); pruef(x);
        if (x === 'heute') { const Z = $$('.hstats button'); if (Z.length < 2) out.push('Dein Tag fehlt'); for (const z of Z) if (text(z.querySelector('.lb').firstChild).right > z.querySelector('.v').getBoundingClientRect().left) out.push('Dein Tag: Zahl liegt auf „' + z.querySelector('.lb').firstChild.textContent + '“') } }
      for (const [x, p] of [['blk', { day: D.id, i: 0, b: bl }], ['blk', { day: D.id, i: null, b: newEmom() }], ['dayed', { id: D.id }], ['plan', { ws: weekStart(t) }], ['run', { od: null, r: runDraft(t, 'iv') }], ['tset'], ['habit', { id: S.habits[0].id }], ['tform', { id: null, title: '', prio: 'n', due: t, time: '09:30' }], ['mehr'], ['sgebet'], ['skal'], ['eziele', eZForm()], ['ein', { d: t, m: 'f', q: '', tab: 'z' }], ['efood', eForm({}, { d: t, m: 'f' })]]) { UI.tab = 'training'; UI.stack = []; UI.page = { t: x, ...p }; render(); await raf(); pruef(x) }
      // Training: kein Gewicht und keine Zahl ist abgeschnitten („27,5“ darf nie wie „27“ aussehen), die Zeile mit „− Satz +“ passt
      { const K = Object.keys(LIB), alle = [K.find(e => !LIB[e].t), K.find(e => LIB[e].t === 'bw'), K.find(e => LIB[e].du), K.find(e => LIB[e].sd), K.find(e => LIB[e].sd && LIB[e].t === 'bw'), K.find(e => LIB[e].t === 'time')].filter(Boolean);
        UI.w = { d: t, day: D.id, n: 'Kraft', st: NOW(), edit: null, lt: 0, feel: null, wt: [], fs: null, it: alle.map(x => ({ ...wItemFromBlock(exNeu(x, { id: 'z' + x })), sets: [[107.5, 12], [27.5, 12], [22.5, LIB[x].t === 'time' ? 120 : 15]].map(([k, r]) => ({ k, r, done: false })) })) }; UI.stack = []; UI.page = { t: 'work' }; render(); await raf(); pruef('Training');
        const F = $$('.tsrow input'); if (F.length < alle.length * 3) out.push('Training: Sätze fehlen ' + F.length); for (const f of F) if (f.scrollWidth > f.clientWidth) { out.push(`Training: „${f.value}“ abgeschnitten (${f.clientWidth} statt ${f.scrollWidth} px, ${f.getAttribute('aria-label')})`); break }
        UI.w = null; UI.page = null }
      // Komplexe: lange Namen, krumme Gewichte, viele Runden
      S.settings.kx = normKx([{ id: 'k1', n: 'Ganzkörper Donnerstag abends', kb: 2, kg: 16.5, rd: 12, it: ['swings', 'kbclean', 'kblunge', 'plank', 'liegestuetz', 'kbtgu'].map((e, j) => ({ i: 'u' + j, e, r: 110, s: 1 })) }, { id: 'k2', n: 'Kurz', kb: 1, kg: 24, rd: 5, it: [{ i: 'a', e: 'kbpress', r: 5 }] }]); const KM = S.settings.kx[0];
      { const e = dayEnsure(addDays(t, -1)); e.tr = [16.5, 12, 32].map((kg, j) => ({ id: 'sx' + j, day: D.id, n: 'Kraft', st: NOW() - 9e7, en: NOW() - 87e6, x: [{ b: 'kx:k1:' + j, em: { v: 60, n: 14, it: kxIts({ ...KM, kg }), ok: Array(14).fill(true) }, kx: { id: 'k1', n: KM.n, kb: 2 - j % 2, kg, rest: 90 } }] })) }
      D.blocks.push(kxBau(KM)); UI.w = { d: t, day: D.id, n: 'Ganzkörper Donnerstag', st: NOW(), edit: null, lt: 0, feel: null, wt: [], fs: null, it: [kxItem(KM), kxItem(S.settings.kx[1])] }; UI.w.it[0].ok[0] = true; UI.w.it[0].r = 1;
      for (const [x, p] of [['kxs', { m: 'add', day: D.id }], ['kxe', { id: 'k1', x: clone(KM), day: D.id, bid: 'x' }], ['kxe', { id: null, x: kxNeu() }], ['kxd', { id: 'k1' }], ['kxd', { id: 'k2' }], ['work'], ['wdone'], ['wsum', { d: addDays(t, -1), id: 'sx0' }], ['dayed', { id: D.id }], ['exl'], ['thist', { f: '' }], ['pick', { m: 'kxit', q: '', mu: '' }]]) { UI.tab = 'training'; UI.stack = []; UI.page = { t: x, ...p }; render(); await raf(); pruef('Komplex ' + x);
        for (const s of ['.kxr button', '.kxl button', '.kxz button', '.kxz input', '.kxv', '.kxsegm button', '.kxe .cbtn', '.kxc .tib']) for (const e of $$(s)) { const r = e.getBoundingClientRect(); if (Math.min(r.width, r.height) < 40) { out.push(`${x}: ${s} nur ${Math.round(r.width)} × ${Math.round(r.height)}`); break } }
        for (const s of ['.kbs', '.kxh .g', '.kxz .n b', '.kxl span', '.kxl small', '.kxch em', '.kxv b', '.kxk b']) for (const e of $$(s)) { const c = e.closest('.card,.list,.texc,.tbrow'), r = e.getBoundingClientRect(); if (c && (r.right > c.getBoundingClientRect().right - 6 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')) { out.push(`${x}: ${s} „${e.textContent}“ ragt heraus`); break } } }
      UI.w = null; UI.page = null;
      for (const f of [{ t: 'kwahl', d: t }, { t: 'kzeit', d: t, z: t, w: '-u' }, { t: 'kev', id: 'e-1', n: 'Zahnarzt', d: t, z: t, v: '09:30', b: '10:15', w: '60', r: '', c: 'p' }, { t: 'kart', art: 's', id: 'F', ...KAL.a.F }, { t: 'wasser', d: t, q: '' }, { t: 'wset', on: 1, ml: '250', z: '' }]) { UI.page = null; UI.tab = 'kalender'; render(); fenster({ ...f }); await raf(); pruef('Fenster ' + f.t); fenZu(1) }
      // Mit der Sonne: mittags und nachts, damit das Ergebnis nicht davon abhängt, wann der Test läuft (mittags ist der Text am längsten)
      const echt = window.__now, uhr = h => { window.__now = h ? () => pdate(t).getTime() + h * 36e5 : echt; if (UI.w) UI.w.st = NOW() };
      // Kaaba-Kompass: eigene Fläche über dem ganzen Schirm. Kopf unter dem Schleier von iOS, nichts ragt heraus oder liegt übereinander, das Ende ist erreichbar
      S.settings.prayer.city = { id: 11002, name: 'Berlin' }; localStorage.setItem('sabrly-ort:11002', '[52.52,13.4]'); localStorage.setItem(lsKey() + ':karte', '1'); UI.tab = 'heute';
      for (const [x, erl, hd, g, st] of [['kaaba', 'ja', 100, 9], ['kaaba', 'ja', 136, 9], ['kaaba', 'ja', 90, 40], ['kaaba', 'ungültig'], ['kaaba', 'nein'], ['kaaba', 'ohne'], ['kaaba', ''], ['kaabas', 'ja', 0, 0, 12], ['kaabas', 'ja', 0, 0, 22], ['kaabak', 'ja']]) { uhr(st); UI.page = { t: x }; KO.erl = erl === 'ungültig' ? 'ja' : erl; render(); if (erl === 'ungültig') { KO.hd = null; KO.ung = 1; kaMalen() } if (hd) { Object.assign(KO, { hd, roh: hd, g, z: Date.now() }); kaMalen() } await raf(); const n = `${x} ${erl} ${g || ''}`, K = document.querySelector('#kaa'); pruef(n);
        const R = s => K.querySelector(s)?.getBoundingClientRect(), k = R('.kaa-h button'), a = R('.kaa-s'), c = R('.kaa-t'), d = R('.kaa-f'); if (k.top < 75) out.push(`${n}: Kopf bei ${Math.round(k.top)}`); if (getComputedStyle(K).overflowX !== 'hidden') out.push(`${n}: lässt sich seitlich schieben`);
        if (a && (a.top < k.bottom || c.top < a.bottom || d.top < c.bottom - 1)) out.push(`${n}: liegt übereinander`); K.scrollTop = 1e6; const e = [...K.querySelectorAll('.kaa-f>*')].pop()?.getBoundingClientRect(); if (e && e.bottom > innerHeight - 34) out.push(`${n}: Ende bei ${Math.round(e.bottom)}`); if (innerHeight >= 844 && K.scrollHeight > innerHeight) out.push(`${n}: muss scrollen`);
        for (const e of K.querySelectorAll('.kaa-t *,.kaa-f *')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > B)) { out.push(`${n}: „${e.textContent.trim().slice(0, 20)}“ ragt heraus`); break } } }
      // läuft nebenher ein Training, verdeckt seine Leiste keinen Knopf
      UI.w = { d: t, day: D.id, n: 'Kraft', st: NOW(), edit: null, lt: 0, feel: null, wt: [], fs: null, it: [kxItem(KM)] };
      for (const [x, erl, hd, g, st] of [['kaaba', 'ja', 100, 9], ['kaaba', 'ja', 90, 40], ['kaaba', 'ungültig'], ['kaaba', 'nein'], ['kaaba', ''], ['kaabas', 'ja', 0, 0, 12], ['kaabas', 'ja', 0, 0, 22], ['kaabak', 'ja']]) { uhr(st); UI.page = { t: x }; KO.erl = erl === 'ungültig' ? 'ja' : erl; render(); if (erl === 'ungültig') { KO.hd = null; KO.ung = 1; kaMalen() } if (hd) { Object.assign(KO, { hd, roh: hd, g, z: Date.now() }); kaMalen() } await raf(); const K = document.querySelector('#kaa'); K.scrollTop = 1e6; await raf();
        if (!document.body.classList.contains('wlauf')) out.push('Leiste fehlt'); if (innerHeight >= 844 && K.scrollHeight > innerHeight) out.push(`${x} ${erl} mit laufendem Training: muss scrollen`); for (const e of K.querySelectorAll('.kaa-f button,.kaa-f .kaa-z,.kaa-q a')) { const r = e.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, r.bottom - 4); if (!o || !o.closest('#kaa')) out.push(`${x} ${erl} mit laufendem Training: „${e.textContent.trim().slice(0, 24)}“ liegt unter der Leiste`) } }
      uhr(); UI.w = null; UI.page = null; render();
      UI.tab = 'training'; UI.page = null; render(); wStart(D.id, t); UI.w.st = NOW() - 4e6; UI.w.er = 99; sheet(''); FEN && fenZu(1); render(); await raf(); pruef('Trainingsmodus'); const u = document.querySelector('#wtime'), k = document.querySelector('.ptopbar h2').getBoundingClientRect(), z = text(u); if (z.right > k.right + 1 || z.left < k.left - 1 || !z.width) out.push(`Trainingsmodus: Uhr ${Math.round(z.left)}–${Math.round(z.right)} liegt außerhalb der Kopfzeile ${Math.round(k.left)}–${Math.round(k.right)}`); wClear(); UI.page = null; render();
      return out })).map(x => w + ' px, ' + x)) }
    total += 1; fails += bad.length ? 1 : 0; console.log('iPhone-Rand 1 tests ' + (bad.length ? 1 : 0) + ' fail' + bad.map(x => '\n    FAIL ' + x).join('')); await ctx.close();
  }
  // ohne Netz, schwaches Netz, zwei Geräte, Speicher voll: nichts geht verloren
  if (!process.argv[2] || 'netz'.includes(process.argv[2])) { const r = await require('./netz.js')(b, base); total += r.zahl; fails += r.bad.length; console.log(`Netz und zwei Geräte ${r.zahl} tests ${r.bad.length} fail` + r.bad.map(x => '\n    FAIL ' + x).join('')); }
  // Start über den Service Worker: ohne Netz, schwaches Netz, neue Version
  if (!process.argv[2] || 'worker'.includes(process.argv[2])) { const r = await require('./worker.js')(b); total += r.zahl; fails += r.bad.length; console.log(`Service Worker ${r.zahl} tests ${r.bad.length} fail` + r.bad.map(x => '\n    FAIL ' + x).join('')); }
  // Trainingsblatt mit dem Finger: ganz oben oder am Kopf herunterziehen verkleinert, sonst wird gescrollt; Leiste hochwischen führt zurück
  if (!process.argv[2] || 'zug'.includes(process.argv[2])) {
    const bad = []; await Promise.all(['', 'aus'].map(async m => {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg); pg.on('pageerror', e => bad.push(e.message));
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } }); await pg.addInitScript(m => { if (m) localStorage.setItem('sabrly-motion', m) }, m);
      await pg.route(/gstatic|googleapis/, r => r.abort()); await pg.goto(base + 'web_shot.html'); await pg.waitForSelector('#view h1'); await pg.waitForTimeout(900);
      const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      const wisch = async (x, y, dx, dy, ms = 220, n = 12, mitte) => { await T('touchStart', x, y); for (let i = 1; i <= n; i++) { await T('touchMove', x + dx * i / n, y + dy * i / n); await pg.waitForTimeout(ms / n) } const r = mitte ? await pg.evaluate(mitte) : null; await T('touchEnd'); await pg.waitForTimeout(520); return r };
      const st = () => pg.evaluate(() => ({ p: UI.page && UI.page.t, w: !!UI.w, y: Math.round(scrollY), wb: !!document.querySelector('.wb'), z: ZUG, tr: document.querySelector('.blatt').style.transform, h: zugHoert }));
      const soll = async (n, f) => { const s = await st(); if (!f(s)) bad.push(`${m || 'an'}: ${n} ${JSON.stringify(s)}`) };
      await pg.evaluate(() => { S.training = normTraining({ days: tplDays(TPLS[0]) }); touch('state'); UI.tab = 'training'; render(); ACT.wstart({ dataset: { day: S.training.days[0].id } }) }); await pg.waitForTimeout(400);
      await soll('Start', s => s.p === 'work' && s.h);
      const mid = await wisch(200, 420, 0, 60, 500, 12, () => ({ t: document.querySelector('.blatt').style.transform, k: Math.round(document.querySelector('.ptopbar').getBoundingClientRect().top), y: scrollY })); if (!/translateY\((5\d|60)/.test(mid.t) || mid.k !== 75 || mid.y) bad.push('Blatt folgt dem Finger nicht ' + JSON.stringify(mid)); await soll('kurzes Ziehen springt zurück', s => s.p === 'work' && !s.tr && !s.z);
      await wisch(300, 420, -160, 12); await soll('seitlich passiert nichts', s => s.p === 'work' && !s.tr);
      await wisch(200, 420, 0, 260); await soll('ganz oben herunterziehen verkleinert', s => !s.p && s.w && s.wb && !s.h);
      const l = await pg.evaluate(() => { const r = document.querySelector('.wb').getBoundingClientRect(); return [r.left + 80, r.top + 30, r.top, r.bottom, document.querySelector('.tabbar').getBoundingClientRect().top] }); if (l[3] > l[4] + 1) bad.push('Leiste liegt auf den Reitern ' + l);
      await wisch(l[0], l[1], 0, -90); await soll('Leiste hochwischen öffnet', s => s.p === 'work' && !s.wb);
      await wisch(200, 700, 0, -420, 300); await soll('nach unten scrollen', s => s.p === 'work' && s.y > 200); const y = (await st()).y;
      await wisch(200, 420, 0, 120, 300); await soll('weiter unten scrollt es', s => s.p === 'work' && s.y < y && !s.tr); const y2 = (await st()).y;
      if (y2 > 0) { await wisch(195, 105, 0, 300); await soll('am Kopf geht es immer', s => !s.p && s.wb); await pg.touchscreen.tap(120, l[1]); await pg.waitForTimeout(520); await soll('zurück an dieselbe Stelle', s => s.p === 'work' && Math.abs(s.y - y2) < 3) } else bad.push('zu weit gescrollt');
      // Auswahlblatt von unten: überall herunterwischen, langes Blatt scrollt erst; die Seite dahinter steht still
      const bl = () => pg.evaluate(() => { const s = document.querySelector('#sheet .tsheet'), r = s && s.getBoundingClientRect(); return { da: !!s, top: r ? Math.round(r.top) : 0, y: Math.round(scrollY), st: s ? Math.round(s.scrollTop) : 0, tr: s ? s.style.transform : '', t: UI.page && UI.page.t, w: UI.w && UI.w.day } }), blatt = async (n, f) => { const s = await bl(); if (!f(s)) bad.push(`${m || 'an'}: Blatt ${n} ${JSON.stringify(s)}`); return s };
      await pg.evaluate(() => { wClear(); UI.stack = []; UI.page = null; UI.tab = 'training'; render(); scrollTo(0, 60); ACT.wfree({ dataset: { d: today() } }) }); await pg.waitForTimeout(400); let b0 = await blatt('offen', s => s.da && s.y === 60);
      await wisch(200, b0.top + 30, 0, 50, 500); await blatt('kurz gezogen bleibt', s => s.da && s.top === b0.top && !s.tr && s.y === 60);
      const mb = await wisch(200, b0.top + 130, 0, 70, 400, 10, () => { const s = document.querySelector('#sheet .tsheet'); return [s.style.transform, Math.round(s.getBoundingClientRect().top)] }); if (Math.abs(mb[1] - b0.top - 66) > 3) bad.push('Blatt folgt dem Finger nicht ' + mb);
      await blatt('auf einer Zeile gezogen löst nichts aus', s => s.da && !s.w && !s.t);
      await wisch(200, b0.top - 80, 0, 200); await blatt('daneben gezogen: Seite steht', s => s.da && s.y === 60);
      await wisch(200, b0.top + 130, 0, 230); await blatt('auf einer Zeile heruntergewischt', s => !s.da && s.y === 60 && !s.w);
      await pg.evaluate(() => ACT.wfree({ dataset: { d: today() } })); await pg.waitForTimeout(700); await wisch(200, b0.top + 14, 0, 72, 30, 3); await blatt('kurzer Schwung reicht', s => !s.da);
      await pg.evaluate(() => { sheet('<h3>Lang</h3>' + '<button type="button" class="opt">Zeile</button>'.repeat(30)) }); await pg.waitForTimeout(400); b0 = await bl();
      await wisch(200, 700, 0, -300, 300); const b1 = await blatt('langes Blatt scrollt', s => s.da && s.st > 150 && s.y === 60); await wisch(200, 500, 0, 120, 300); await blatt('weiter unten scrollt es zurück', s => s.da && s.st < b1.st && !s.tr);
      await wisch(200, b0.top + 20, 0, 260); await blatt('am Kopf geht es immer', s => !s.da);
      await pg.evaluate(() => ACT.wfree({ dataset: { d: today() } })); await pg.waitForTimeout(700); const zb = await pg.evaluate(() => { const r = document.querySelector('[data-a="wfrei"]').getBoundingClientRect(); return [r.left + 90, r.top + 30] }); await pg.touchscreen.tap(...zb); await pg.waitForTimeout(500); await blatt('Tipp wählt weiterhin', s => !s.da && s.t === 'pick' && s.w === '');
      await pg.evaluate(() => { wClear(); ACT.wstart({ dataset: { day: S.training.days[0].id } }); wAb(0) }); await pg.waitForTimeout(600);
      // auf Unterseiten: Leiste ganz unten, Knopfleiste darüber, nichts verdeckt
      await pg.evaluate(() => { UI.stack = []; UI.page = null; render() }); await pg.waitForTimeout(500);
      const u = await pg.evaluate(() => { const out = [], R = s => document.querySelector(s).getBoundingClientRect(); ERN.on = 1; const E = { d: today(), m: 'f' };
        for (const [t, x] of [['exl', {}], ['exd', { e: 'dips' }], ['thist', { f: '' }], ['mehr', {}], ['efrei', eFreiP(E)], ['efood', eForm({}, E)]]) { UI.stack = []; UI.page = { t, ...x }; render(); const w = R('.wb'), b = R('#wbar'), f = document.querySelector('.eact.fuss');
          if (b.bottom < innerHeight - 1 || w.bottom > innerHeight - 20) out.push(`${t}: Leiste ${Math.round(w.top)}–${Math.round(w.bottom)}`); if (f && Math.abs(f.getBoundingClientRect().bottom - b.top) > 2) out.push(`${t}: Knopfleiste bei ${Math.round(f.getBoundingClientRect().bottom)}, Leiste ab ${Math.round(b.top)}`);
          scrollTo(0, 1e6); const L = [...document.querySelectorAll('.blatt>*')].pop().getBoundingClientRect(); if (L.bottom > (f ? f.getBoundingClientRect().top : b.top) - 6) out.push(`${t}: Ende verdeckt, ${Math.round(L.bottom)}`) }
        UI.page = null; for (const t of ['essen', 'heute']) { UI.tab = t; render(); const e = document.querySelector('.eact'), b = R('#wbar'); if (e && Math.abs(e.getBoundingClientRect().bottom - b.top) > 2) out.push(t + ': Knopfleiste und Leiste') } return out }); bad.push(...u);
      await ctx.close(); }));
    total += 1; fails += bad.length ? 1 : 0; console.log('Training ziehen 1 tests ' + (bad.length ? 1 : 0) + ' fail' + bad.map(x => '\n    FAIL ' + x).join(''));
  }
  // App-Start: Farbe füllt den Schirm, dann steigt das Blatt auf; danach bleibt nichts übrig. Bei „Bewegung reduzieren“ sofort da, außer der Schalter in Sabrly steht auf an.
  if (!process.argv[2] || 'start'.includes(process.argv[2])) {
    const bad = []; await Promise.all([['no-preference', '', true], ['reduce', '', false], ['reduce', 'an', true], ['no-preference', 'aus', false]].map(async ([rm, v, an]) => {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm }), pg = await ctx.newPage(), n = `${rm}/${v || 'wie Handy'}`; pg.on('pageerror', e => bad.push(n + ': ' + e.message));
      await pg.route(/gstatic|googleapis/, r => r.abort());
      await pg.addInitScript(v => { if (v) localStorage.setItem('sabrly-motion', v); window.K = []; new MutationObserver(() => { const c = document.documentElement.className; if (K.at(-1) !== c) K.push(c); }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] }); }, v);
      await pg.goto(base + 'web_shot.html'); await pg.waitForTimeout(100); const vis = await pg.evaluate(() => getComputedStyle(document.querySelector('#view')).visibility); if (!an && vis !== 'visible') bad.push(n + ': Inhalt nicht sofort da');
      await pg.waitForTimeout(2200); const r = await pg.evaluate(() => ({ K, c: document.documentElement.className, h1: !!document.querySelector('#view h1'), v: getComputedStyle(document.querySelector('#view')).visibility, s: getComputedStyle(document.querySelector('#start') || document.head).display, a: document.querySelector('.blatt').getAnimations().length, t: getComputedStyle(document.querySelector('.tabbar')).transform, k: document.querySelectorAll('#kappe').length }));
      if (an !== (r.K.includes('start zu') && r.K.includes('start'))) bad.push(n + ': Auftakt ' + JSON.stringify(r.K));
      if (r.c || !r.h1 || r.v !== 'visible' || r.s !== 'none' || r.a || r.t !== 'none' || r.k !== 1) bad.push(n + ': Rest ' + JSON.stringify(r)); await ctx.close(); }));
    total += 1; fails += bad.length ? 1 : 0; console.log('App-Start 1 tests ' + (bad.length ? 1 : 0) + ' fail' + bad.map(x => '\n    FAIL ' + x).join(''));
  }
  await Promise.all(LANG); console.log('ALL', total, 'FAIL', fails); await b.close();
})();
