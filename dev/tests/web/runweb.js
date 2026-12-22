// Web-Tests: alle Testseiten gleichzeitig im Browser. PORT = lokaler Server (siehe dev/test.sh), Argument = nur Seiten mit diesem Text.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const base = 'http://127.0.0.1:' + (process.env.PORT || 8765) + '/';
  const pages = [['web_train.html', 90000], ['web_run.html', 180000], ['web_auth.html', 30000], ['web_nocfg.html', 20000], ['web_nav_aufgaben.html#aufgaben', 20000], ['web_nav_statistik.html#statistik', 20000], ['web_nav_heute.html#mood', 20000]]
    .filter(([p]) => !process.argv[2] || p.includes(process.argv[2]));
  let fails = 0, total = 0;
  await Promise.all(pages.map(async ([p, to]) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
    // echtes Netz sperren (gstatic), damit auch der Weg ohne Konfiguration geprüft wird
    await pg.route(/gstatic|googleapis/, r => r.abort());
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(base + p);
    try { await pg.waitForSelector('#results', { timeout: to, state: 'attached' }); } catch (e) { console.log('TIMEOUT', p, errs.join(' | ')); fails++; await ctx.close(); return; }
    const txt = await pg.$eval('#results', e => e.textContent);
    const lines = txt.split('\n').filter(l => /^(PASS|FAIL)/.test(l)); total += lines.length;
    const f = lines.filter(l => l.startsWith('FAIL')); fails += f.length + (errs.length ? 1 : 0);
    console.log([p + ' ' + lines.length + ' tests ' + f.length + ' fail', ...f.map(l => '    ' + l), ...(errs.length ? ['   pageerrors: ' + errs.join(' | ')] : [])].join('\n'));
    await ctx.close();
  }));
  // iPhone mit Statusleiste (59 pt, dazu 20 pt Abstand wegen des iOS-Schleiers) und Home-Balken: die Kopfzeile darf auf keiner Seite den Inhalt verdecken, auch nicht nach dem Scrollen
  if (!process.argv[2] || 'rand'.includes(process.argv[2])) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
    await pg.route(/gstatic|googleapis/, r => r.abort()); await pg.goto(base + 'web_shot.html'); await pg.waitForSelector('#view h1'); await pg.waitForTimeout(700); // Startanimation abwarten
   
    const bad = await pg.evaluate(async () => {
      const out = [], raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const t of ['mehr', 'sgebet', 'snotif', 'squote', 'splan', 'skonto', 'thist', 'tform']) {
        UI.page = t === 'tform' ? { t, id: null, title: '', prio: 'n', due: '', time: '' } : { t }; UI.stack = []; render(); window.scrollTo(0, 0); await raf();
        const h = document.querySelector('.ptopbar'), a = h.getBoundingClientRect(), n = document.querySelector('.blatt').firstElementChild.getBoundingClientRect();
        if (Math.round(a.top) !== 79 || n.top < a.bottom - 1) out.push(`${t}: Kopf ${Math.round(a.top)}–${Math.round(a.bottom)}, Inhalt ab ${Math.round(n.top)}`);
        document.querySelector('.wrap').style.minHeight = '1600px'; window.scrollTo(0, 300); await raf();
        if (Math.round(h.getBoundingClientRect().top) !== 79) out.push(`${t}: klebt nach dem Scrollen bei ${Math.round(h.getBoundingClientRect().top)}`);
        document.querySelector('.wrap').style.minHeight = ''; }
      return out });
    // Reiter: Kopf steht, das Blatt gleitet darüber und dockt unter der Statusleiste an; Schrift beginnt erst unter dem Schleier von iOS (Statusleiste + 28 pt)
    bad.push(...await pg.evaluate(async () => {
      const out = [], raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), R = s => document.querySelector(s).getBoundingClientRect();
      const k = getComputedStyle(document.querySelector('#kappe')); if (k.position !== 'fixed' || R('#kappe').height !== 59 || !/^(rgb|color)\(/.test(k.backgroundColor)) out.push('Statusleiste ohne festen Grund ' + k.backgroundColor);
      for (const t of ['heute', 'habits', 'training', 'aufgaben']) {
        UI.page = null; UI.stack = []; UI.tab = t; render(); window.scrollTo(0, 0); await raf();
        const y = document.querySelector('.top h1').getBoundingClientRect().top, b = R('.blatt').top, h = R('.top');
        if (y < 87) out.push(`${t}: Überschrift bei ${Math.round(y)}`); if (Math.abs(h.bottom - b) > 1) out.push(`${t}: Lücke zwischen Kopf und Blatt`);
        if (R('.blatt').bottom < innerHeight - 1) out.push(`${t}: Blatt endet vor dem Rand`);
        document.querySelector('.wrap').style.minHeight = '3000px'; window.scrollTo(0, 120); await raf();
        if (Math.abs(R('.blatt').top - (b - 120)) > 1) out.push(`${t}: Blatt gleitet nicht`); if (R('.top').bottom < R('.blatt').top + 20) out.push(`${t}: Kopf steht nicht`);
        document.querySelector('.wrap').style.minHeight = ''; }
      return out }));
    // Darstellung folgt dem Handy, solange „Automatisch“ gewählt ist
    for (const c of ['dark', 'light', 'dark']) { await pg.emulateMedia({ colorScheme: c }); await pg.waitForTimeout(60); const got = await pg.evaluate(() => document.documentElement.dataset.theme); if (got !== c) bad.push(`Darstellung ${got} statt ${c}`); }
    await pg.evaluate(() => { localStorage.setItem('sabrly-theme', 'light'); setTheme(); }); if (await pg.evaluate(() => document.documentElement.dataset.theme) !== 'light') bad.push('Hell von Hand greift nicht');
    total += 1; fails += bad.length ? 1 : 0; console.log('iPhone-Rand 1 tests ' + (bad.length ? 1 : 0) + ' fail' + bad.map(x => '\n    FAIL ' + x).join('')); await ctx.close();
  }
  console.log('ALL', total, 'FAIL', fails); await b.close();
})();
