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
  console.log('ALL', total, 'FAIL', fails); await b.close();
})();
