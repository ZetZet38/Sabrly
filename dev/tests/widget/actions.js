// Tests for the new widget variants and the in-app actions, against a small Firestore REST emulator
// that applies updateMask / currentDocument preconditions like the real service.
module.exports = async ({ run, ok, makeEnv, runScript, code, state, logs, tv, T, ad, loggedIn, goodRoute }) => {
  const clone = x => JSON.parse(JSON.stringify(x));
  const fv = v => { if (!v) return undefined; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(fv); if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = fv(x); return o; } };
  function makeStore(mut) {
    const s = clone(state), l = clone(logs); if (mut) mut(s, l);
    const docs = new Map(); let clock = 1; const ts = () => '2026-11-08T10:00:00.' + String(clock++).padStart(6, '0') + 'Z';
    docs.set('state', { fields: tv(s).mapValue.fields, updateTime: ts() });
    for (const [k, v] of Object.entries(l)) docs.set(k, { fields: tv(v).mapValue.fields, updateTime: ts() });
    return { docs, ts, failNext: 0, netFail: false, patches: [], status: [], gets: [] };
  }
  function parsePath(p) {
    const segs = []; let cur = '', inq = false, quoted = false;
    const push = () => { if (!quoted && !/^[A-Za-z_][A-Za-z_0-9]*$/.test(cur)) throw new Error('INVALID path segment ' + cur); segs.push(cur); cur = ''; quoted = false; };
    for (let i = 0; i < p.length; i++) { const c = p[i];
      if (inq) { if (c === '\\') cur += p[++i]; else if (c === '`') inq = false; else cur += c; }
      else if (c === '`') { inq = true; quoted = true; } else if (c === '.') push(); else cur += c; }
    push(); return segs;
  }
  const getAt = (fields, segs) => { let f = fields; for (let i = 0; i < segs.length; i++) { const v = f && f[segs[i]]; if (!v) return undefined; if (i === segs.length - 1) return v; f = v.mapValue && v.mapValue.fields; } };
  const setAt = (fields, segs, val) => { let f = fields; for (let i = 0; i < segs.length - 1; i++) { let v = f[segs[i]]; if (!v || !v.mapValue) v = f[segs[i]] = { mapValue: { fields: {} } }; if (!v.mapValue.fields) v.mapValue.fields = {}; f = v.mapValue.fields; } f[segs[segs.length - 1]] = val; };
  const delAt = (fields, segs) => { let f = fields; for (let i = 0; i < segs.length - 1; i++) { const v = f[segs[i]]; if (!v || !v.mapValue || !v.mapValue.fields) return; f = v.mapValue.fields; } delete f[segs[segs.length - 1]]; };
  const storeRoute = st => async r => {
    if (!r.url.includes('firestore.googleapis.com')) return goodRoute(r);
    const u = new URL(r.url);
    if (!/Bearer ID/.test(r.headers.Authorization || '')) return { status: 401, json: { error: { code: 401, status: 'UNAUTHENTICATED' } } };
    const m = u.pathname.match(/\/users\/u1\/data(?:\/([^/]+))?$/); if (!m) return { status: 403, json: { error: { code: 403, status: 'PERMISSION_DENIED' } } };
    const id = m[1] && decodeURIComponent(m[1]);
    if (r.method === 'GET' && !id) return { status: 200, json: { documents: [...st.docs].map(([k, d]) => ({ name: 'projects/p/databases/(default)/documents/users/u1/data/' + k, fields: clone(d.fields), updateTime: d.updateTime })) } };
    if (r.method === 'GET') { st.gets.push(id); const d = st.docs.get(id); if (!d) return { status: 404, json: { error: { code: 404, status: 'NOT_FOUND', message: 'no' } } }; return { status: 200, json: { name: 'x/' + id, fields: clone(d.fields), updateTime: d.updateTime } }; }
    if (r.method === 'PATCH') {
      if (st.netFail) return { throw: true };
      if (st.nein && st.nein(id, r.body)) return { status: 400, json: { error: { code: 400, status: 'INVALID_ARGUMENT', message: 'abgelehnt' } } };
      if (st.failNext && id !== 'notif') { st.failNext--; return { status: 400, json: { error: { code: 400, status: 'FAILED_PRECONDITION', message: 'changed' } } }; }
      const masks = u.searchParams.getAll('updateMask.fieldPaths'), pre = u.searchParams.get('currentDocument.updateTime'), ex = u.searchParams.get('currentDocument.exists');
      let segsList; try { segsList = masks.map(parsePath); } catch (e) { return { status: 400, json: { error: { code: 400, status: 'INVALID_ARGUMENT', message: e.message } } }; }
      if (!masks.length) return { status: 400, json: { error: { code: 400, status: 'INVALID_ARGUMENT', message: 'no mask (would replace whole doc)' } } };
      const d = st.docs.get(id);
      if (pre && (!d || d.updateTime !== pre)) return { status: 400, json: { error: { code: 400, status: 'FAILED_PRECONDITION', message: 'pre' } } };
      if (ex === 'false' && d) return { status: 409, json: { error: { code: 409, status: 'ALREADY_EXISTS' } } };
      const body = JSON.parse(r.body), doc = d || { fields: {} };
      for (const segs of segsList) { const v = getAt(body.fields || {}, segs); if (v === undefined) delAt(doc.fields, segs); else setAt(doc.fields, segs, clone(v)); }
      doc.updateTime = st.ts(); st.docs.set(id, doc); (id === 'notif' ? st.status : st.patches).push({ id, masks, pre, ex });
      return { status: 200, json: { name: 'x/' + id, fields: clone(doc.fields), updateTime: doc.updateTime } };
    }
    return { status: 405, json: { error: { code: 405, status: 'X' } } };
  };
  const val = (st, id, segs) => { const d = st.docs.get(id); return d ? fv(getAt(d.fields, segs)) : undefined; };
  const mk = 'm-' + T.slice(0, 7);
  const A = async (name, opts, check) => { const st = opts.store || makeStore(); const log = []; const full = [];
    await run(name, Object.assign({ keychain: loggedIn, route: storeRoute(st), alertLog: log, fullLog: full }, opts), ctx => check(ctx, st, log, full)); };
  const titles = log => log.map(a => a.title).join(' | ');
  const RUN = 'scriptable:///run/Sabrly';

  // ---------- actions ----------
  const quietOpen = (n, ctx, log, title) => ok(n + ': result window, nothing opened', log.length === 1 && ctx.opened.length === 0 && (!title || log[0].title === title), ctx.opened.join() + ' / ' + titles(log));
  const BET = st => JSON.stringify(val(st, mk, ['days', T, 'h', 'h-beten']));
  await A('tick multi-step', { query: { a: 'tick', h: 'h-beten' } }, (ctx, st, log) => {
    ok('beten → [0,1,2]', BET(st) === '[0,1,2]', BET(st));
    quietOpen('tick', ctx, log, '„Beten“: Asr ✓');
    ok('result msg', log[0].message === '3 von 5 geschafft.' && log[0].actions.includes('Rückgängig'), JSON.stringify(log[0]));
    ok('patch uses precondition', st.patches.length === 1 && !!st.patches[0].pre);
    ok('mask quoted', st.patches[0].masks[0] === 'days.`' + T + '`.h.`h-beten`', st.patches[0].masks[0]);
    ok('other fields untouched', JSON.stringify(val(st, mk, ['days', T, 'h', 'h-lesen'])) === '1' && val(st, mk, ['days', T, 'mood']) === 4);
  });
  { const cache = JSON.stringify({ state, logs: {}, at: Date.now() });
    await A('tick uses cached habits', { files: [['/docs/sabrly-widget-data.json', cache]], query: { a: 'tick', h: 'h-beten' } }, (ctx, st, log) => {
      ok('cache: no state read', !st.gets.includes('state') && BET(st) === '[0,1,2]', JSON.stringify(st.gets));
    });
    await A('tick new habit not in cache', { files: [['/docs/sabrly-widget-data.json', cache]], store: makeStore((s, l) => { s.habits.push({ id: 'h-neu', name: 'Neu', emoji: '⭐', freq: 'daily', target: 1, labels: [], days: [0, 1, 2, 3, 4, 5, 6], time: '', created: ad(-1), archived: false }); }), query: { a: 'tick', h: 'h-neu' } }, (ctx, st, log) => {
      ok('cache miss → fresh state', st.gets.includes('state') && val(st, mk, ['days', T, 'h', 'h-neu']) === 1, JSON.stringify(st.gets));
    }); }
  await A('tick done habit', { query: { a: 'tick', h: 'h-lesen' } }, (ctx, st, log) => { ok('done → no write', st.patches.length === 0); quietOpen('done', ctx, log, '„1 Seite lesen“ ✓'); });
  await A('tick single', { store: makeStore((s, l) => { delete l[mk].days[T].h['h-lesen']; }), query: { a: 'tick', h: 'h-lesen' } }, (ctx, st, log) => {
    ok('lesen → 1', val(st, mk, ['days', T, 'h', 'h-lesen']) === 1); quietOpen('single', ctx, log, '„1 Seite lesen“ abgehakt ✓');
    ok('open count', log[0].message === 'Heute noch 1 offen.', log[0].message);
  });
  await A('tick new month doc', { store: makeStore((s, l) => { delete l[mk]; }), query: { a: 'tick', h: 'h-beten' } }, (ctx, st, log) => {
    ok('doc created with exists=false', st.patches[0] && st.patches[0].ex === 'false', JSON.stringify(st.patches));
    ok('new doc value [0]', BET(st) === '[0]');
  });
  { const st = makeStore(); st.failNext = 1;
    await A('tick conflict retry', { store: st, query: { a: 'tick', h: 'h-beten' } }, (ctx, st2, log) => {
      ok('retry after conflict', BET(st) === '[0,1,2]' && st.patches.length === 1, titles(log));
      ok('re-read month doc on retry', st.gets.filter(g => g === mk).length === 2, JSON.stringify(st.gets));
      quietOpen('retry', ctx, log);
    }); }
  { const st = makeStore(); st.failNext = 9;
    await A('tick conflict gives up', { store: st, query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }] }, (ctx, s2, log) => {
      ok('gives up: message, stays in Scriptable', titles(log).includes('Hat nicht geklappt') && st.patches.length === 0 && ctx.opened.length === 0, titles(log));
    }); }
  { const st = makeStore(); st.netFail = true;
    await A('tick offline', { store: st, query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }] }, (ctx, s2, log) => {
      ok('offline error shown, no open', titles(log).includes('Hat nicht geklappt') && log.some(a => /Internetverbindung/.test(a.message)) && ctx.opened.length === 0, JSON.stringify(log));
    }); }
  await A('tick unknown', { query: { a: 'tick', h: 'nope' } }, (ctx, st, log) => { ok('unknown habit: no write', !st.patches.length); quietOpen('unknown', ctx, log, 'Nicht gefunden'); });
  await A('tick archived', { query: { a: 'tick', h: 'h-alt' } }, (ctx, st, log) => ok('archived habit: no write', !st.patches.length && titles(log) === 'Nicht gefunden'));
  await A('tick not planned', { store: makeStore(s => { const wdT = (new Date().getDay() + 6) % 7; s.habits[1].days = [0, 1, 2, 3, 4, 5, 6].filter(d => d !== wdT); }), query: { a: 'tick', h: 'h-lesen' } },
    (ctx, st, log) => ok('not planned today: no write', !st.patches.length && /nicht geplant/.test(log[0].message)));
  await A('tick needs login', { keychain: [], query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0, fields: ['z@x.de', 'geheim1'] }] }, (ctx, st, log) => {
    ok('login then tick', titles(log) === 'Bei Sabrly anmelden | „Beten“: Asr ✓' && BET(st) === '[0,1,2]', titles(log));
  });
  await A('tick login cancelled', { keychain: [], query: { a: 'tick', h: 'h-beten' }, alerts: [] }, (ctx, st) => ok('cancel login → nothing', !st.patches.length && !ctx.opened.length));
  await A('mood value', { query: { a: 'mood', v: '2' } }, (ctx, st, log) => {
    ok('mood → 2', val(st, mk, ['days', T, 'mood']) === 2 && BET(st) === '[0,1]'); quietOpen('mood', ctx, log, 'Stimmung gespeichert 😕');
  });
  await A('mood bad value', { query: { a: 'mood', v: '9' } }, (ctx, st, log) => ok('mood 9 ignored', !st.patches.length && val(st, mk, ['days', T, 'mood']) === 4));
  await A('todo', { query: { a: 'todo', t: 't1' } }, (ctx, st, log) => {
    const td = val(st, 'state', ['todos'])[0];
    ok('todo done', td.done === true && td.doneAt === T && td.prio === 'h' && td.title === 'Reifen' && td.due === T, JSON.stringify(td));
    ok('todo mask only todos', st.patches[0].masks.join() === 'todos' && !!st.patches[0].pre);
    ok('habits untouched', val(st, 'state', ['habits']).length === 4 && val(st, 'state', ['settings', 'userName']) === 'Zeynel');
    quietOpen('todo', ctx, log, '„Reifen“ erledigt ✓');
  });
  await A('todo already done', { store: makeStore(s => { s.todos[0].done = true; }), query: { a: 'todo', t: 't1' } }, (ctx, st, log) => ok('todo already done', !st.patches.length && /schon erledigt/.test(log[0].message)));
  await A('direct tick + undo', { query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 1 }, { index: 0 }] }, (ctx, st, log) => ok('direct undo restores', BET(st) === '[0,1]' && titles(log).includes('Rückgängig gemacht'), titles(log)));
  await A('direct todo + undo', { query: { a: 'todo', t: 't1' }, alerts: [{ index: 1 }, { index: 0 }] }, (ctx, st) => ok('direct todo undo', val(st, 'state', ['todos'])[0].done === false));
  await A('no Safari anywhere', { query: { a: 'heute' }, alerts: [] }, (ctx, st, log) => ok('picker has no open-app item', !log[0].actions.some(x => /öffnen/.test(x)), JSON.stringify(log[0].actions)));
  // pickers (when run in Scriptable itself) still show a result with undo
  await A('menu → Heute abhaken', { alerts: [{ index: 0 }, { index: 0 }, { index: 0 }] }, (ctx, st, log) => {
    ok('menu first item ticks', BET(st) === '[0,1,2]', titles(log));
    ok('picker result window', titles(log).includes('„Beten“: Asr ✓') && log.some(a => a.message === '3 von 5 geschafft.') && !ctx.opened.length, titles(log));
  });
  await A('picker tick + undo', { query: { a: 'heute' }, alerts: [{ index: 0 }, { index: 1 }, { index: 0 }] }, (ctx, st, log) => {
    ok('undo restores [0,1]', BET(st) === '[0,1]', BET(st)); ok('undo confirmed', titles(log).includes('Rückgängig gemacht'), titles(log));
  });
  await A('picker single + undo deletes', { store: makeStore((s, l) => { delete l[mk].days[T].h['h-lesen']; }), query: { a: 'heute' }, alerts: [{ index: 1 }, { index: 1 }, { index: 0 }] }, (ctx, st, log) => {
    ok('picked lesen then undo deletes field', val(st, mk, ['days', T, 'h', 'h-lesen']) === undefined && BET(st) === '[0,1]' && st.patches.length === 2, titles(log));
  });
  await A('today picker lists', { query: { a: 'heute' }, alerts: [] }, (ctx, st, log) => {
    ok('today lists only open', log[0].actions[0] === '🤲  Beten · Asr  (2/5)' && !log[0].actions.some(x => /lesen|Training/.test(x)), JSON.stringify(log[0].actions));
  });
  await A('today picker → mood', { query: { a: 'heute' }, alerts: [{ index: 1 }, { index: 0 }, { index: 0 }] }, (ctx, st) => ok('today → mood 1', val(st, mk, ['days', T, 'mood']) === 1));
  await A('today picker → todos', { query: { a: 'heute' }, alerts: [{ index: 2 }, { index: 0 }, { index: 0 }] }, (ctx, st) => ok('today → todo done', val(st, 'state', ['todos'])[0].done === true));
  await A('today all done', { store: makeStore((s, l) => { l[mk].days[T].h['h-beten'] = [0, 1, 2, 3, 4]; }), query: { a: 'heute' }, alerts: [] }, (ctx, st, log) => ok('all done message', /Alles für heute erledigt/.test(log[0].message), log[0].message));
  await A('mood picker', { query: { a: 'mood' }, alerts: [{ index: 4 }, { index: 0 }] }, (ctx, st, log) => {
    ok('picker marks current', log[0].actions.includes('🙂  ✓'), JSON.stringify(log[0])); ok('picker → 5', val(st, mk, ['days', T, 'mood']) === 5);
  });
  await A('mood picker undo', { query: { a: 'mood' }, alerts: [{ index: 0 }, { index: 1 }, { index: 0 }] }, (ctx, st) => ok('mood undo → 4', val(st, mk, ['days', T, 'mood']) === 4));
  await A('todo picker', { store: makeStore(s => { s.todos.push({ id: 't2', title: 'Später', prio: 'l', due: ad(3), time: '', done: false }); }), query: { a: 'aufgaben' }, alerts: [{ index: 1 }, { index: 0 }] }, (ctx, st, log) => {
    ok('todo picker lists', log[0].actions[0] === 'Reifen' && /^Später  · \w\w, \d+\.$/.test(log[0].actions[1]), JSON.stringify(log[0].actions));
    ok('todo picker → t2 done', val(st, 'state', ['todos'])[1].done === true && val(st, 'state', ['todos'])[0].done === false);
  });
  await A('todo picker undo', { query: { a: 'aufgaben' }, alerts: [{ index: 0 }, { index: 1 }, { index: 0 }] }, (ctx, st) => {
    const td = val(st, 'state', ['todos'])[0]; ok('todo undo', td.done === false && td.doneAt === undefined, JSON.stringify(td));
  });
  await A('todo picker no open item', { query: { a: 'aufgaben' }, alerts: [] }, (ctx, st, log) => ok('todo picker: only todos', JSON.stringify(log[0].actions) === '["Reifen"]', JSON.stringify(log[0].actions)));


  // ---------- Kurzbefehle (background, no UI) ----------
  const S2 = async (name, opts, check) => { const out = []; let err = null; const st = opts.store || makeStore(); const log = [];
    const ctx = makeEnv(Object.assign({ keychain: loggedIn, route: storeRoute(st), alertLog: log, out, siri: true }, opts));
    try { await runScript(code, ctx); } catch (e) { err = e; }
    try { check({ ctx, st, log, out, err }); } catch (e) { ok(name, false, 'EXCEPTION ' + e.message); } };
  await S2('sc tick by name', { sp: 'Beten' }, ({ st, log, out, err }) => ok('shortcut ticks Beten silently', !err && BET(st) === '[0,1,2]' && log.length === 0 && out[0] === '„Beten“: Asr ✓ – 3 von 5 geschafft.', (err && err.message) + ' ' + JSON.stringify(out) + titles(log)));
  await S2('sc tick prefix + case', { sp: 'habit: 1 seite' , store: makeStore((s, l) => { delete l[mk].days[T].h['h-lesen']; }) }, ({ st, err, out }) => ok('shortcut partial name', !err && val(st, mk, ['days', T, 'h', 'h-lesen']) === 1 && /abgehakt/.test(out[0]), err && err.message));
  await S2('sc plainTexts', { texts: ['Beten'] }, ({ st, err }) => ok('shortcut via plainTexts', !err && BET(st) === '[0,1,2]', err && err.message));
  await S2('sc done', { sp: 'Beten', store: makeStore((s, l) => { l[mk].days[T].h['h-beten'] = [0, 1, 2, 3, 4]; }) }, ({ st, err, out }) => ok('shortcut done → no write, no error', !err && !st.patches.length && /schon erledigt/.test(out[0]), err && err.message));
  await S2('sc unknown', { sp: 'Joggen' }, ({ st, err, log }) => ok('shortcut unknown → error, no write, no window', err && /Joggen/.test(err.message) && !st.patches.length && !log.length, err && err.message));
  await S2('sc mood', { sp: 'Stimmung: 5' }, ({ st, err, out }) => ok('shortcut mood', !err && val(st, mk, ['days', T, 'mood']) === 5 && out[0] === 'Stimmung gespeichert 😄', err && err.message));
  await S2('sc logged out', { sp: 'Beten', keychain: [] }, ({ st, err, log }) => ok('shortcut logged out → error, no login window', err && /Nicht angemeldet/.test(err.message) && !log.length && !st.patches.length, err && err.message));
  { const st = makeStore(); st.netFail = true;
    await S2('sc offline', { sp: 'Beten', store: st }, ({ err, log }) => ok('shortcut offline → error', err && /Internetverbindung/.test(err.message) && !log.length, err && err.message)); }
  await S2('sc new habit not in cache', { sp: 'Neu', files: [['/docs/sabrly-widget-data.json', JSON.stringify({ state, logs: {}, at: Date.now() })]], store: makeStore(s => { s.habits.push({ id: 'h-neu', name: 'Neu', emoji: '⭐', freq: 'daily', target: 1, labels: [], days: [0, 1, 2, 3, 4, 5, 6], time: '', created: ad(-1), archived: false }); }) },
    ({ st, err }) => ok('shortcut finds new habit after fresh load', !err && val(st, mk, ['days', T, 'h', 'h-neu']) === 1, err && err.message));
  await S2('sc empty param → normal app', { sp: '', alerts: [] }, ({ log }) => ok('empty parameter shows menu', titles(log) === 'Sabrly', titles(log)));


  // ---------- Gebet (Uhrzeit, Sperre, Isha nach Mitternacht, Mitteilungen) ----------
  {
    const T0 = '050007001200143017001830', T1 = '050107011200142917001829';
    const at = (h, m, off = 0) => { const d = new Date(T + 'T00:00:00'); d.setDate(d.getDate() + off); d.setHours(h, m); return d.getTime(); };
    const day = off => { const d = new Date(T + 'T00:00:00'); d.setDate(d.getDate() + off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const D0 = day(0), D1 = day(1), Dm1 = day(-1), mk0 = 'm-' + D0.slice(0, 7), mk1 = 'm-' + D1.slice(0, 7);
    const pStore = mut => makeStore((s, l) => {
      s.settings.prayer = { on: true, habit: '', city: { id: 99999, name: 'Teststadt' }, travel: null, buf: 30, notify: true, since: day(-3) };
      for (const d of [Dm1, D0, D1]) { const k = 'm-' + d.slice(0, 7); l[k] = l[k] || { days: {} }; l[k].days[d] = l[k].days[d] || {}; l[k].days[d].h = l[k].days[d].h || {}; delete l[k].days[d].h['h-beten']; }
      if (mut) mut(s, l);
    });
    const setDay = (l, d, v) => { const k = 'm-' + d.slice(0, 7); l[k] = l[k] || { days: {} }; l[k].days[d] = Object.assign(l[k].days[d] || {}, v); };
    const timesJson = { id: 99999, days: { [day(-2)]: T0, [Dm1]: T0, [D0]: T0, [D1]: T1, [day(2)]: T1 } };
    const pRoute = st => async r => r.url.includes('/gebetszeiten/z/99999.json') ? { status: 200, json: timesJson } : storeRoute(st)(r);
    const PA = async (name, opts, check) => { const st = opts.store; const log = [], out = [], notifs = opts.notifs || [], removed = [], delivRemoved = [];
      await run(name, Object.assign({ keychain: loggedIn, alertLog: log, out, notifs, removed, delivRemoved }, opts, { route: pRoute(st) }), ctx => check(ctx, st, log, out, notifs, removed, delivRemoved)); };
    const hb = (st, d) => JSON.stringify(val(st, 'm-' + d.slice(0, 7), ['days', d, 'h', 'h-beten']));
    const ptv = (st, d, i) => val(st, 'm-' + d.slice(0, 7), ['days', d, 'pt', String(i)]);

    await PA('prayer tick current', { now: at(13, 0), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }],
      store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0] }), pt: { 0: 340 }, pz: T0 + '|0501' })) }, (ctx, st, log) => {
      ok('prayer: Dhuhr ticked at 13:00', hb(st, D0) === '[0,1]' && ptv(st, D0, 1) === 780, hb(st, D0) + ' ' + ptv(st, D0, 1));
      ok('prayer: result 68 %', log[0] && log[0].title === '„Beten“: Dhuhr ✓' && log[0].message === 'Wertung 68 %', JSON.stringify(log[0]));
      const pa = st.patches[0]; ok('prayer: one patch, both fields', st.patches.length === 1 && pa.masks.includes('days.`' + D0 + '`.h.`h-beten`') && pa.masks.includes('days.`' + D0 + '`.pt.`1`') && pa.masks.length === 2 && !!pa.pre, JSON.stringify(pa));
      ok('prayer: earlier time kept', ptv(st, D0, 0) === 340);
    });
    const yDone = (s, l) => setDay(l, Dm1, { h: Object.assign(l['m-' + Dm1.slice(0, 7)].days[Dm1].h, { 'h-beten': [0, 1, 2, 3, 4] }) });
    await PA('prayer 4am yesterday Isha', { now: at(4, 0), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }], store: pStore() }, (ctx, st, log) =>
      ok('prayer: 04:00 offers yesterday Isha (last third = 10 %)', log[0] && log[0].title === '„Beten“: Isha (gestern) ✓' && log[0].message === 'Wertung 10 %', JSON.stringify(log[0])));
    await PA('prayer locked', { now: at(4, 0), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }], store: pStore(yDone) }, (ctx, st, log) =>
      ok('prayer: before Fajr locked', !st.patches.length && log[0] && log[0].message === 'Fajr beginnt um 05:00.', JSON.stringify(log[0])));
    // Tagesbeginn 6 Uhr, Fajr läuft seit 5 Uhr: der Kurzbefehl hakt das neue Fajr ab
    await PA('prayer Fajr before day start', { now: at(5, 40), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }], store: pStore((s, l) => { s.settings.dayStart = 6; yDone(s, l); }) }, (ctx, st, log) =>
      ok('prayer: 05:40 with day start 6 ticks the new Fajr', hb(st, D0) === '[0]' && ptv(st, D0, 0) === 340, JSON.stringify(log[0]) + ' ' + hb(st, D0)));
    await PA('prayer snapshot', { now: at(5, 40), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }], store: pStore() }, (ctx, st, log) => {
      ok('prayer: Fajr 75 % + snapshot', ptv(st, D0, 0) === 340 && val(st, mk0, ['days', D0, 'pz']) === T0 + '|0501' && val(st, mk0, ['days', D0, 'pc']) === 99999 && log[0].message === 'Wertung 75 %', JSON.stringify(log[0]) + ' ' + JSON.stringify(st.patches));
    });
    await PA('prayer Isha after midnight', { now: at(0, 30, 1), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }],
      store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0, 1, 2, 3] }), pz: T0 + '|0501' })) }, (ctx, st, log) => {
      ok('prayer: yesterday Isha at 00:30 = 20 %', hb(st, D0) === '[0,1,2,3,4]' && ptv(st, D0, 4) === 1470 && log[0].title === '„Beten“: Isha (gestern) ✓' && log[0].message === 'Wertung 20 %', JSON.stringify(log[0]) + hb(st, D0));
      ok('prayer: today untouched', !st.patches.some(p => p.masks.some(m => m.includes(D1))));
    });
    await PA('prayer undo', { now: at(13, 0), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 1 }, { index: 0 }],
      store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0] }), pt: { 0: 340 }, pz: T0 + '|0501' })) }, (ctx, st) =>
      ok('prayer: undo removes tick + time', hb(st, D0) === '[0]' && ptv(st, D0, 1) === undefined && ptv(st, D0, 0) === 340));
    await PA('prayer notif action', { now: at(15, 0), query: { a: 'ptick', d: D0, i: '2' }, alerts: [{ index: 0 }],
      store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0, 1] }) })) }, (ctx, st, log) =>
      ok('prayer: Asr from notification = 80 %', ptv(st, D0, 2) === 900 && hb(st, D0) === '[0,1,2]' && log[0].message === 'Wertung 80 %', JSON.stringify(log[0])));
    { const nf = [{ id: 'sabrly-p-' + D0 + '-2', at: at(14, 30), d: D0, i: 2, title: 'a', body: 'b' }, { id: 'sabrly-p-' + D0 + '-2-r3', at: at(15, 15), d: D0, i: 2, title: 'a', body: 'b' },
        { id: 'sabrly-p-' + D0 + '-3', at: at(17, 0), d: D0, i: 3, title: 'a', body: 'b' }];
      await PA('prayer tick drops reminders', { now: at(15, 0), query: { a: 'ptick', d: D0, i: '2' }, alerts: [{ index: 0 }], files: [['/docs/sabrly-notif.json', JSON.stringify(nf)]],
        store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0, 1] }) })) }, (ctx, st, log, out, ns, rm, dr) => {
        const f = JSON.parse(ctx.files.get('/docs/sabrly-notif.json'));
        ok('prayer tick: pending + shown Asr reminders removed at once', ptv(st, D0, 2) === 900 && rm.includes('sabrly-p-' + D0 + '-2-r3') && dr.includes('sabrly-p-' + D0 + '-2') && dr.includes('sabrly-p-' + D0 + '-2-r3')
          && !rm.includes('sabrly-p-' + D0 + '-3') && !f.some(o => o.d === D0 && o.i === 2) && f.some(o => o.d === D0 && o.i === 3) && !ns.some(n => n.id.startsWith('sabrly-p-' + D0 + '-2')), JSON.stringify({ rm, dr }));
      }); }
    { const nf = [{ id: 'sabrly-p-' + D0 + '-1-r2', at: at(12, 30), d: D0, i: 1, title: 'a', body: 'b' }, { id: 'sabrly-p-' + D0 + '-1-r6', at: at(13, 30), d: D0, i: 1, title: 'a', body: 'b' },
        { id: 'sabrly-p-' + D0 + '-2', at: at(14, 30), d: D0, i: 2, title: 'a', body: 'b' }];
      await PA('prayer ticked in app', { now: at(13, 0), inWidget: true, family: 'small', param: '', files: [['/docs/sabrly-notif.json', JSON.stringify(nf)]],
        store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0, 1] }), pz: T0 + '|0501' })) }, (ctx, st, log, out, ns, rm, dr) => {
        const f = JSON.parse(ctx.files.get('/docs/sabrly-notif.json'));
        ok('prayer ticked in app: widget update stops Dhuhr reminders and clears shown ones', rm.includes('sabrly-p-' + D0 + '-1-r6') && dr.includes('sabrly-p-' + D0 + '-1-r2') && !dr.includes('sabrly-p-' + D0 + '-2')
          && !f.some(o => o.i === 1 && o.d === D0) && !ns.some(n => n.id.startsWith('sabrly-p-' + D0 + '-1')), JSON.stringify({ rm, dr }));
      });
      await PA('prayer shown kept', { now: at(14, 50), inWidget: true, family: 'small', param: '', files: [['/docs/sabrly-notif.json', JSON.stringify(nf)]],
        store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0, 1] }), pz: T0 + '|0501' })) }, (ctx, st, log, out, ns, rm, dr) => {
        const f = JSON.parse(ctx.files.get('/docs/sabrly-notif.json'));
        ok('prayer: shown Asr reminder stays visible and is remembered', !dr.includes('sabrly-p-' + D0 + '-2') && f.some(o => o.id === 'sabrly-p-' + D0 + '-2') && ns.some(n => n.id === 'sabrly-p-' + D0 + '-2-r1' && n.at === at(14, 45)) === false && ns.some(n => n.id === 'sabrly-p-' + D0 + '-2-r2'), JSON.stringify(f.map(o => o.id).slice(0, 5)));
      }); }
    // Haken aus dem Claude-Widget liegen im Eingang des Hilfskontos u9: zählen mit, geschrieben wird nichts
    { const W = { signs: 0, reads: 0 }, einRoute = (st, ein, o = {}) => async r => {
        if (r.url.includes('accounts:signInWithPassword')) { W.signs++; const b = JSON.parse(r.body); return b.email === 'w-1@widget.sabrly.invalid' && b.password === 'pw9' && !o.weg ? { status: 200, json: { idToken: 'W9', refreshToken: 'x', localId: 'u9', expiresIn: '3600' } } : { status: 400, json: { error: { message: 'INVALID_LOGIN_CREDENTIALS' } } }; }
        if (r.url.endsWith('/users/u9/data/ein')) { W.reads++; if (r.headers.Authorization !== 'Bearer W9' || o.nein) return { status: 403, json: { error: { code: 403, status: 'PERMISSION_DENIED' } } }; return ein ? { status: 200, json: { name: 'x/ein', fields: tv({ o: ein }).mapValue.fields, updateTime: 'x' } } : { status: 404, json: { error: { code: 404, status: 'NOT_FOUND' } } }; }
        return pRoute(st)(r); };
      const WA = (name, ein, mut, check, o = {}) => { const st = pStore((s, l) => { setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0] }), pt: { 0: 340 }, pz: T0 + '|0501' }); if (mut) mut(s, l); }), ns = []; st.docs.set('wid', { fields: tv({ u: 'u9', e: 'w-1@widget.sabrly.invalid', p: 'pw9', t: 1 }).mapValue.fields, updateTime: 'w' }); W.signs = W.reads = 0;
        return run(name, { now: o.now || at(13, 0), inWidget: true, family: 'small', param: '', keychain: o.keychain || loggedIn, notifs: ns, route: einRoute(st, ein, o) }, ctx => check(ctx, st, ns)); };
      const dhuhr = ns => ns.some(n => n.id.startsWith('sabrly-p-' + D0 + '-1-r')), J = JSON.stringify;
      await WA('widget inbox: empty', null, null, (ctx, st, ns) => ok('inbox empty: Dhuhr reminders planned', dhuhr(ns) && W.reads === 1 && ctx.texts.join('|').includes('1 von 5 Gebeten'), ctx.texts.join('|')));
      await WA('widget inbox: tick', { ['p_' + D0 + '_1']: J({ v: 1, m: 775 }) }, null, (ctx, st, ns) => { ok('tick from the Claude widget stops the reminders', !dhuhr(ns) && ns.some(n => n.id.startsWith('sabrly-p-' + D0 + '-2')) && ctx.texts.join('|').includes('2 von 5 Gebeten'), ctx.texts.join('|')); ok('… and writes nothing', !st.patches.length && hb(st, D0) === '[0]'); ok('widget token kept in the keychain', JSON.parse(ctx.keychain.get('sabrly.wtok')).u === 'u9' && !J([...ctx.files]).includes('pw9')); });
      await WA('widget inbox: Fajr before day start', { ['p_' + D0 + '_0']: J({ v: 1, m: 340 }) }, (s, l) => { s.settings.dayStart = 6; const e = l[mk0].days[D0]; delete e.h['h-beten']; delete e.pt; }, (ctx, st, ns) => ok('Fajr ticked in the Claude widget before the day starts: no more reminders', !ns.some(n => n.id.startsWith('sabrly-p-' + D0 + '-0')) && ns.some(n => n.id.startsWith('sabrly-p-' + D0 + '-1')), JSON.stringify(ns.map(n => n.id).filter(i => i.includes(D0)))), { now: at(5, 50) });
      await WA('widget inbox: other city', { ['p_' + D0 + '_1']: J({ v: 1, m: 715 }) }, null, (ctx, st, ns) => ok('ticked just before the new start (city changed): counts from the start, like in the app', !dhuhr(ns) && ctx.texts.join('|').includes('2 von 5 Gebeten'), ctx.texts.join('|')));
      await WA('widget inbox: undo', { ['p_' + D0 + '_1']: J({ v: 0, m: 775 }), ['p_' + D0 + '_0']: J({ v: 0, m: 999 }) }, (s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0, 1] }), pt: { 0: 340, 1: 775 } }), (ctx, st, ns) => ok('undo brings the reminder back, foreign tick stays', dhuhr(ns) && ctx.texts.join('|').includes('1 von 5 Gebeten'), ctx.texts.join('|')));
      await WA('widget inbox: junk', { ['p_' + D0 + '_3']: J({ v: 1, m: 780 }), ['p_2020-01-01_1']: J({ v: 1, m: 780 }), ['p_' + D0 + '_1']: '{kaputt', ['p_' + D0 + '_2']: J({ v: 1, m: 'x' }), 'h_x': '1', ['h_' + D0 + '_gibtsnicht']: J({ v: 1 }), 't_gibtsnicht': J({ v: 1 }) }, null, (ctx, st, ns) => ok('junk and future prayers ignored', dhuhr(ns) && ctx.texts.join('|').includes('1 von 5 Gebeten'), ctx.texts.join('|')));
      await WA('widget inbox: habit and todo', { ['h_' + D0 + '_h-lesen']: J({ v: 1, b: 0 }), 't_wtodo': J({ v: 1 }) }, (s, l) => { delete l[mk0].days[D0].h['h-lesen']; s.todos.push({ id: 'wtodo', title: 'Wäsche', prio: 'h', due: D0, time: '18:00', done: false }); }, (ctx, st, ns) => ok('habit counts as done, todo reminder gone', ctx.texts.join('|').includes('Alles erledigt') && !ns.some(n => n.id === 'sabrly-t-wtodo'), ctx.texts.join('|')));
      await WA('widget inbox: open todo', null, (s, l) => { delete l[mk0].days[D0].h['h-lesen']; s.todos.push({ id: 'wtodo', title: 'Wäsche', prio: 'h', due: D0, time: '18:00', done: false }); }, (ctx, st, ns) => ok('without the inbox both are open', !ctx.texts.join('|').includes('Alles erledigt') && ns.some(n => n.id === 'sabrly-t-wtodo'), ctx.texts.join('|')));
      await WA('widget inbox: cached token', { ['p_' + D0 + '_1']: J({ v: 1, m: 775 }) }, null, (ctx, st, ns) => ok('no second sign-in within the hour', W.signs === 0 && W.reads === 1 && !dhuhr(ns)), { keychain: loggedIn.concat([['sabrly.wtok', J({ u: 'u9', t: 'W9', x: at(13, 30) })]]) });
      await WA('widget inbox: disconnected', { ['p_' + D0 + '_1']: J({ v: 1, m: 775 }) }, null, (ctx, st, ns) => ok('helper account gone: everything else works', dhuhr(ns) && W.reads === 0 && !ctx.keychain.has('sabrly.wtok')), { weg: 1 });
      await WA('widget inbox: refused', null, null, (ctx, st, ns) => ok('refused token is thrown away', dhuhr(ns) && !ctx.keychain.has('sabrly.wtok')), { nein: 1 }); }
    await PA('prayer notif action early', { now: at(15, 0), query: { a: 'ptick', d: D0, i: '3' }, alerts: [{ index: 0 }], store: pStore() }, (ctx, st, log) =>
      ok('prayer: Maghrib not yet', !st.patches.length && log[0].message === 'Maghrib beginnt um 17:00.', JSON.stringify(log[0])));
    await PA('prayer notif tap', { now: at(14, 40), notification: { title: 'Asr · 14:30', userInfo: { sabrly: 'p', d: D0, i: 2 } }, alerts: [{ index: 0 }, { index: 0 }], store: pStore() }, (ctx, st, log) =>
      ok('prayer: tap asks, then ticks', log[0].title === 'Asr' && log[0].message === 'Hast du gebetet?' && ptv(st, D0, 2) === 880, JSON.stringify(log.map(a => a.title))));
    await PA('prayer notif tap later', { now: at(14, 40), notification: { title: 'Asr · 14:30', userInfo: { sabrly: 'p', d: D0, i: 2 } }, alerts: [{ index: -1 }], store: pStore() }, (ctx, st) =>
      ok('prayer: Später = nothing', !st.patches.length));
    { await PA('prayer shortcut', { now: at(13, 0), siri: true, sp: 'Beten', store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0] }), pt: { 0: 340 }, pz: T0 + '|0501' })) }, (ctx, st, log, o) =>
        ok('prayer: shortcut ticks Dhuhr', o[0] === '„Beten“: Dhuhr ✓ – Wertung 68 %' && !log.length, JSON.stringify(o))); }
    // Widget: Pille, Restzeit, Mitteilungen, Aktualisierung
    const notifs = [];
    await PA('prayer widget', { now: at(13, 0), inWidget: true, family: 'small', notifs,
      store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0] }), pt: { 0: 340 }, pz: T0 + '|0501' })) }, (ctx, st, log, out, ns) => {
      ok('status widget: running prayer with end, count, open habits', ctx.texts.join('|') === 'Jetzt Dhuhr|bis 14:30|1 von 5 Gebeten|Alles erledigt' && ctx.setW.url === RUN + '?a=heute', ctx.texts.join('|'));
      const pn = ns.filter(n => /^sabrly-p-\d/.test(n.id)), ids = pn.filter(n => !n.id.includes('-r')).map(n => n.id).sort();
      const exp = [2, 3, 4].map(i => 'sabrly-p-' + D0 + '-' + i).concat([0, 1, 2, 3, 4].map(i => 'sabrly-p-' + D1 + '-' + i), [0, 1, 2, 3, 4].map(i => 'sabrly-p-' + day(2) + '-' + i)).sort();
      ok('prayer widget: every Adhan of the next 3 days', JSON.stringify(ids) === JSON.stringify(exp), JSON.stringify(ids));
      ok('all notifications stay below the iOS limit of 64', ns.length === 62, String(ns.length));
      const rp = (d, i) => pn.filter(n => n.id.startsWith('sabrly-p-' + d + '-' + i + '-r')).sort((a, b) => a.at - b.at);
      const dh = rp(D0, 1);
      ok('prayer reminders: running Dhuhr every 15 min from now until 14:15', dh.map(n => n.at).join() === [75, 90, 105, 120, 135].map(m => at(12, m)).join(), JSON.stringify(dh.map(n => n.id)));
      ok('prayer reminder content', dh[0].title === 'Dhuhr · noch 1:15 h' && dh[0].body === 'Noch nicht abgehakt · Zeit bis 14:30' && dh[0].actions[0][1] === RUN + '?a=ptick&d=' + D0 + '&i=1' && dh[0].userInfo.d === D0 && dh[0].userInfo.i === 1, JSON.stringify(dh[0]));
      const asrR = rp(D0, 2);
      ok('prayer reminders: Asr 14:45–16:15', asrR.length === 7 && asrR[0].at === at(14, 45) && asrR[6].at === at(16, 15) && asrR[6].title === 'Asr · noch 15 Min.', JSON.stringify(asrR.map(n => n.title)));
      const isha = rp(D0, 4);
      ok('prayer reminders: Isha until midnight (23:01), not all night', isha.length >= 14 && isha.every((n, i) => n.at === at(18, 45 + 15 * i) && n.at <= at(22, 45)) && isha[0].body === 'Noch nicht abgehakt · Mitternacht 23:01', JSON.stringify(isha.slice(-1)));
      const fr = rp(D1, 0);
      ok('prayer reminders: when it gets tight, the last Fajr reminder still comes', fr.some(n => n.at === at(6, 31, 1) && n.title === 'Fajr · noch 30 Min.'), JSON.stringify(fr.map(n => n.title)));
      ok('prayer reminders: none for the ticked Fajr', !pn.some(n => n.id.startsWith('sabrly-p-' + D0 + '-0')));
      const asr = ns.find(n => n.id === 'sabrly-p-' + D0 + '-2');
      ok('prayer notif content', asr && asr.title === 'Asr · 14:30' && asr.body === 'Zeit bis 16:30' && asr.at === at(14, 30) && asr.actions[0][0] === 'Gebetet' && asr.actions[0][1] === RUN + '?a=ptick&d=' + D0 + '&i=2' && asr.userInfo.sabrly === 'p', JSON.stringify(asr));
      const fajr = ns.find(n => n.id === 'sabrly-p-' + D1 + '-0');
      ok('prayer notif Fajr text', fajr && fajr.body === 'Am besten 06:21–06:51 · Sonnenaufgang 07:01' && fajr.title === 'Fajr · 05:01', JSON.stringify(fajr));
      ok('prayer widget refresh before next prayer', ctx.setW.refreshAfterDate.getTime() === at(13, 15), String(ctx.setW.refreshAfterDate.getTime() - at(13, 0)));
      ok('notif file saved', !!ctx.files.get('/docs/sabrly-notif.json'));
    });
    { const ns = [];
      await PA('prayer menu schedules', { now: at(13, 0), alerts: [], notifs: ns, store: pStore() }, (ctx, st, log, out, n) =>
        ok('prayer: opening the script plans notifications', n.filter(x => x.id.startsWith('sabrly-p-') && !/-r\d/.test(x.id)).length === 14 && log[0] && log[0].title === 'Sabrly' && /geplant\.$/.test(log[0].message), n.length + ' ' + (log[0] && log[0].title))); }
    // Sonntags-Erinnerung „Woche planen“
    { const dd = new Date(D0 + 'T12:00:00'), wdi = (dd.getDay() + 6) % 7, ws = new Date(dd.getTime() - wdi * 864e5), sun = new Date(ws.getTime() + 6 * 864e5);
      const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), WS = iso(ws), NWS = iso(new Date(ws.getTime() + 7 * 864e5));
      const sunAt = new Date(sun.getFullYear(), sun.getMonth(), sun.getDate(), 18, 0).getTime();
      await PA('week notif', { now: at(13, 0), inWidget: true, family: 'small', param: '', store: pStore((s, l) => { setDay(l, D0, { mood: 4 }); }) }, (ctx, st, log, out, ns) => {
        const w = ns.find(n => n.id === 'sabrly-week-' + WS);
        ok('week notif: Sunday 18:00 with review', w && w.at === sunAt && w.title === 'Deine Woche' && /Habits \d+ %/.test(w.body) && w.body.includes('Stimmung 🙂') && w.userInfo.sabrly === 'w', JSON.stringify(w));
        ok('week notif remembered', JSON.parse(ctx.files.get('/docs/sabrly-notif.json')).some(o => o.id === 'sabrly-week-' + WS));
      });
      await PA('week notif off', { now: at(13, 0), inWidget: true, family: 'small', param: '', files: [['/docs/sabrly-week.json', JSON.stringify({ id: 'sabrly-week-' + WS, at: sunAt, body: 'x' })]],
        store: pStore(s => { s.settings.weekNotify = false; }) }, (ctx, st, log, out, ns, rm) =>
        ok('week notif: switched off removes it', rm.includes('sabrly-week-' + WS) && !ctx.files.has('/docs/sabrly-week.json') && !ns.some(n => n.id.startsWith('sabrly-week')), JSON.stringify(rm)));
      await PA('week notif planned', { now: at(13, 0), inWidget: true, family: 'small', param: '', store: pStore(s => { s.training = { days: [], weeks: { [NWS]: { d: { 0: ['d-1'] } } } }; }) }, (ctx, st, log, out, ns) =>
        ok('week notif: none when next week is planned', !ns.some(n => n.id.startsWith('sabrly-week')), JSON.stringify(ns.map(n => n.id))));
      await PA('week notif tap', { now: at(18, 5), notification: { title: '📅 Woche planen', body: 'Habits 80 %', userInfo: { sabrly: 'w', ws: WS } }, alerts: [{ index: 0 }], store: pStore() }, (ctx, st, log) =>
        ok('week notif: tap shows review', log[0] && log[0].title === 'Deine Woche' && log[0].message.includes('Habits 80 %') && !st.patches.length, JSON.stringify(log[0])));
    }
    await PA('prayer widget refresh hint', { now: at(14, 20), inWidget: true, family: 'small', store: pStore() }, ctx =>
      ok('prayer widget: refresh at Asr start', ctx.setW.refreshAfterDate.getTime() === at(14, 31), String((ctx.setW.refreshAfterDate.getTime() - at(14, 20)) / 60000)));
    await PA('prayer widget locked', { now: at(4, 0), inWidget: true, family: 'small', store: pStore(yDone) }, ctx =>
      ok('status widget: next prayer', ctx.texts.slice(0, 2).join('|') === 'Fajr|05:00' && ctx.setW.url === RUN + '?a=heute', ctx.texts.join('|')));
    await PA('prayer notify off', { now: at(13, 0), inWidget: true, family: 'small', param: '', files: [['/docs/sabrly-notif.json', JSON.stringify([{ id: 'sabrly-p-x-1', at: at(15, 0), title: 'a', body: 'b' }])]],
      store: pStore(s => { s.settings.prayer.notify = false; }) }, (ctx, st, log, out, ns, rm) =>
      ok('prayer: notify off removes pending', rm.includes('sabrly-p-x-1') && !ns.some(n => n.id.startsWith('sabrly-p')), JSON.stringify(rm)));
    await PA('prayer picker label', { now: at(13, 0), query: { a: 'heute' }, alerts: [], store: pStore((s, l) => setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0] }), pt: { 0: 340 } })) }, (ctx, st, log) =>
      ok('prayer: picker shows current prayer', log[0] && log[0].actions[0] === '🤲  Beten · Dhuhr  (1/5)', JSON.stringify(log[0] && log[0].actions)));
    await PA('prayer off fallback', { now: at(13, 0), query: { a: 'tick', h: 'h-beten' }, alerts: [{ index: 0 }], store: pStore((s, l) => { s.settings.prayer.on = false; setDay(l, D0, { h: Object.assign(l[mk0].days[D0].h, { 'h-beten': [0] }) }); }) }, (ctx, st) =>
      ok('prayer off: plain next step, no time', hb(st, D0) === '[0,1]' && ptv(st, D0, 1) === undefined));
  }
  // ---------- offene Habits: Erinnerungen, die auch nach Tag 3 weiterkommen ----------
  {
    const at = (h, m, off = 0) => { const d = new Date(T + 'T00:00:00'); d.setDate(d.getDate() + off); d.setHours(h, m); return d.getTime(); };
    const N = (list, d) => list.find(n => n.id === 'sabrly-n-' + d);
    const clean = (s, l, n) => { s.habits = [{ id: 'h-lesen', name: 'Lesen', emoji: '📚', freq: 'daily', target: 1, labels: [], days: [0, 1, 2, 3, 4, 5, 6], time: '', created: ad(-20), archived: false }]; s.todos = [];
      for (const k of Object.keys(l)) delete l[k]; for (let i = n + 1; i <= 15; i++) { const d = ad(-i), k = 'm-' + d.slice(0, 7); l[k] = l[k] || { days: {} }; l[k].days[d] = { h: { 'h-lesen': 1 } }; } };
    const NN = async (name, opts, check) => { const notifs = opts.notifs || [], removed = [], delivRemoved = []; await A(name, Object.assign({ inWidget: true, family: 'small', now: at(10, 0), removed, delivRemoved }, opts, { notifs }), (ctx, st, log, full) => check(notifs, st, ctx, removed, delivRemoved, log)); };
    for (const miss of [0, 1, 2, 3, 5, 12]) await NN('nudge after ' + miss, { store: makeStore((s, l) => clean(s, l, miss)) }, ns => {
      const n = N(ns, T); ok('nudge comes on day ' + (miss + 1) + ' of missing', !!n && n.at === at(20, 0), JSON.stringify(n));
      ok('nudge text after ' + miss + ' missed days', n && n.title === (miss === 0 ? 'Heute noch offen' : miss === 1 ? 'Lesen nicht zweimal auslassen' : 'Lesen fehlt seit ' + miss + ' Tagen'), n && n.title);
    });
    await NN('nudge new goal', { store: makeStore((s, l) => { clean(s, l, 0); s.habits[0].target = 5; s.settings.hz = { 'h-lesen': { [T]: { f: 'daily', t: 1 } } }; }) }, ns => ok('ein höheres Ziel gilt ab heute, die Tage davor fehlen nicht', N(ns, T).title === 'Heute noch offen' && N(ns, ad(1)).title === 'Lesen nicht zweimal auslassen', N(ns, T).title));
    await NN('nudge horizon', { store: makeStore((s, l) => clean(s, l, 2)) }, (ns, st) => {
      ok('nudges go on for three weeks without a new run', [0, 1, 2, 3, 4, 5, 6, 9, 14, 21].every(n => N(ns, ad(n)) && N(ns, ad(n)).at === at(20, 0, n)), ns.map(n => n.id).join(' '));
      ok('nudge counts on by itself', N(ns, ad(3)).title === 'Lesen fehlt seit 5 Tagen' && N(ns, ad(21)).title === 'Lesen fehlt seit 23 Tagen', N(ns, ad(3)).title);
      ok('far nudges say how old the data is', !/Stand vom/.test(N(ns, ad(1)).body) && /Stand vom .*Scriptable/.test(N(ns, ad(3)).body), N(ns, ad(3)).body);
      ok('status for the app', val(st, 'notif', ['n']) === ns.length && !!Date.parse(val(st, 'notif', ['at'])) && !!Date.parse(val(st, 'notif', ['until'])), JSON.stringify(st.status)); });
    await NN('nudge done today', { store: makeStore((s, l) => { clean(s, l, 0); const k = 'm-' + T.slice(0, 7); l[k] = l[k] || { days: {} }; l[k].days[T] = { h: { 'h-lesen': 1 } }; }), files: [['/docs/sabrly-notif.json', JSON.stringify([{ id: 'sabrly-n-' + T, at: at(20, 0), d: T, title: 'x', body: 'y' }, { id: 'sabrly-n-' + ad(-1), at: at(20, 0, -1), d: ad(-1), title: 'x', body: 'y' }])]] }, (ns, st, ctx, rm) => {
      ok('done today → no nudge today, tomorrow planned', !N(ns, T) && rm.includes('sabrly-n-' + T) && N(ns, ad(1)).title === 'Heute noch offen' && N(ns, ad(1)).body === 'Lesen.', JSON.stringify(rm)); });
    await NN('nudge settings', { store: makeStore((s, l) => { clean(s, l, 3); s.settings.nudge = { on: true, at: 1290 }; }) }, ns => ok('nudge at the chosen time', N(ns, T).at === at(21, 30)));
    await NN('nudge off', { store: makeStore((s, l) => { clean(s, l, 3); s.settings.nudge = { on: false, at: 1200 }; s.habits[0].time = '19:00'; }) }, ns => ok('nudge switched off', !ns.some(n => /^sabrly-[nht]-/.test(n.id)), ns.map(n => n.id).join(' ')));
    await NN('nudge several', { store: makeStore((s, l) => { clean(s, l, 4); s.habits.push({ id: 'h2', name: 'Wasser', emoji: '💧', freq: 'daily', target: 8, labels: [], days: [0, 1, 2, 3, 4, 5, 6], time: '', created: ad(-3), archived: false }, { id: 'h3', name: 'Alt', emoji: 'x', freq: 'daily', target: 1, labels: [], days: [0, 1, 2, 3, 4, 5, 6], time: '', created: ad(-30), archived: true }); s.todos = [{ id: 't1', title: 'Reifen', prio: 'n', due: ad(-1), time: '', done: false }]; }) }, ns => {
      const n = N(ns, T); ok('worst first, others and due tasks behind it', n.title === 'Lesen fehlt seit 4 Tagen' && n.body.includes('Auch offen: Wasser (3 Tage).') && n.body.includes('Aufgabe: Reifen.') && !n.body.includes('Alt'), JSON.stringify(n)); });
    await NN('nudge weekly', { store: makeStore((s, l) => { clean(s, l, 0); s.habits = [{ id: 'hw', name: 'Laufen', emoji: '🏃', freq: 'weekly', target: 2, labels: [], days: [0, 1, 2, 3, 4, 5, 6], time: '', created: ad(-30), archived: false }]; }) }, ns => {
      const mon = ad(7 - (new Date(T + 'T12:00:00').getDay() + 6) % 7), dayOf = i => { const d = new Date(mon + 'T12:00:00'); d.setDate(d.getDate() + i - 7); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
      const left = [0, 1, 2, 3, 4, 5, 6].map(dayOf).filter(d => d >= T);
      ok('weekly goal: reminder only when it gets tight (Sat, Sun for 2×)', left.every(d => !!N(ns, d) === [dayOf(5), dayOf(6)].includes(d)), ns.map(n => n.id).join(' '));
      const x = N(ns, dayOf(6)); ok('weekly goal text', x && x.title === 'Laufen: 0 von 2 diese Woche' && x.body.startsWith('Noch 2× bis Sonntag.'), JSON.stringify(x)); });
    await NN('nudge partial days', { store: makeStore((s, l) => { clean(s, l, 20); const w = (new Date(T + 'T12:00:00').getDay() + 6) % 7; s.habits[0].days = [w, (w + 5) % 7]; }) }, ns => ok('habit on some weekdays: counts its days, not calendar days', N(ns, T).title === 'Lesen: 5× in Folge ausgelassen' && !N(ns, ad(1)), N(ns, T) && N(ns, T).title));
    await NN('habit time', { store: makeStore((s, l) => { clean(s, l, 0); s.habits[0].time = '18:15'; s.todos = [{ id: 't9', title: 'Zahnarzt', prio: 'n', due: ad(1), time: '09:30', done: false }, { id: 't8', title: 'Vorbei', prio: 'n', due: ad(-1), time: '09:30', done: false }]; }) }, ns => {
      const h = ns.filter(n => n.id.startsWith('sabrly-h-')), t = ns.filter(n => n.id.startsWith('sabrly-t-'));
      ok('habit with a time: reminder today, tomorrow, day after', h.map(n => n.at).join() === [0, 1, 2].map(i => at(18, 15, i)).join() && h[0].actions[0][1] === RUN + '?a=tick&h=h-lesen&d=' + T, JSON.stringify(h[0]));
      ok('task with date and time: one reminder', t.length === 1 && t[0].at === at(9, 30, 1) && t[0].title === 'Zahnarzt' && t[0].actions[0][1] === RUN + '?a=todo&t=t9', JSON.stringify(t)); });
    await NN('task before day start', { store: makeStore((s, l) => { clean(s, l, 0); s.settings.dayStart = 4; s.todos = [{ id: 'nacht', title: 'Wecker stellen', prio: 'n', due: T, created: T, time: '02:00', done: false }, { id: 'fest', title: 'Abfahrt', prio: 'n', due: ad(3), created: T, time: '02:00', done: false }]; }) }, ns => {
      const f = i => (ns.find(n => n.id === 'sabrly-t-' + i) || {}).at; ok('task for tonight at 2: the night after, a dated one exactly then', f('nacht') === at(2, 0, 1) && f('fest') === at(2, 0, 3), [f('nacht'), f('fest')].join()); });
    // Uhrzeiten, die mit der täglichen Erinnerung zusammenfallen (dieselben Regeln stehen in dev/src/js/mitteilungen.js)
    await NN('weekly habit at nudge time', { store: makeStore((s, l) => { clean(s, l, 0); s.habits = [{ id: 'hw', name: 'Laufen', emoji: '🏃', freq: 'weekly', target: 1, labels: [], days: [0, 1, 2, 3, 4, 5, 6], time: '20:00', created: ad(-30), archived: false }]; }) }, ns => {
      const so = d => new Date(d + 'T12:00:00').getDay() === 0; ok('weekly habit at the time of the daily reminder reminds itself until it gets tight', [0, 1, 2].map(i => ad(i)).every(d => ns.some(n => n.id === 'sabrly-h-hw-' + d) === !so(d) && !!N(ns, d) === so(d)), ns.map(n => n.id).join(' ')); });
    await NN('task at nudge time', { store: makeStore((s, l) => { clean(s, l, 0); s.habits = []; s.todos = [{ id: 't7', title: 'Müll raus', prio: 'n', due: T, time: '20:00', done: false }]; }) }, ns => ok('task at the time of the daily reminder: one notification', ns.some(n => n.id === 'sabrly-t-t7') && !N(ns, T) && !!N(ns, ad(1)), ns.map(n => n.id).join(' ')));
    await A('nudge tap', { now: at(20, 5), notification: { title: 'Lesen fehlt seit 3 Tagen', userInfo: { sabrly: 'n', d: T } }, alerts: [], store: makeStore((s, l) => clean(s, l, 3)) }, (ctx, st, log) => ok('nudge tap opens the list of open habits', log[0].title === 'Heute abhaken' && log[0].actions[0].includes('Lesen'), JSON.stringify(log[0])));
    await A('old habit action', { now: at(8, 0), query: { a: 'tick', h: 'h-lesen', d: ad(-1) }, alerts: [], store: makeStore((s, l) => clean(s, l, 3)) }, (ctx, st, log) => ok('action from yesterday does not tick today by mistake', !st.patches.length && log[0].title === 'Heute abhaken', JSON.stringify(log)));
    // Kurzbefehl „sync“: still, plant alles, höchstens alle 5 Minuten
    { const notifs = []; let fl = null;
      await S2('sync', { sp: 'sync', notifs, now: at(19, 45), store: makeStore((s, l) => clean(s, l, 3)) }, ({ ctx, log, out, err }) => { fl = [...ctx.files]; ok('sync runs silently and plans', !err && !log.length && out[0] === 'Mitteilungen aktualisiert.' && !!N(notifs, T) && !!N(notifs, ad(21)), (err && err.message) + JSON.stringify(out)); });
      await S2('sync again', { sp: 'Sync', now: at(19, 48), files: fl }, ({ ctx, out, st }) => ok('sync within 5 minutes only looks for a running training', out[0] === 'Schon aktuell.' && ctx.reqLog.every(u => /\/data\/lauf|securetoken/.test(JSON.stringify(u))), JSON.stringify(ctx.reqLog)));
      await S2('sync logged out', { sp: 'sync', keychain: [] }, ({ err, log }) => ok('sync logged out → clear error, no window', err && /Nicht angemeldet/.test(err.message) && !log.length)); }
    // Termine aus dem Kalender (Dokument „kal“)
    const TT = (name, e, check, o = {}) => { const st = makeStore((s, l) => { clean(s, l, 0); s.settings.nudge = { on: false, at: 1200 }; }); st.docs.set('kal', { fields: tv({ on: o.aus ? 0 : 1, l: '', a: {}, o: [], p: [], d: {}, e }).mapValue.fields, updateTime: 'k' }); return NN(name, { store: st, now: o.now || at(7, 0) }, (ns, s, ctx) => check(ns.filter(n => n.id.startsWith('sabrly-e-')).sort((a, b) => a.at - b.at), ctx)); };
    await TT('termine', { 'e-1': { n: 'Zahnarzt', d: T, v: '09:30', b: '10:15', c: 'p', w: 60 }, 'e-2': { n: 'Müll', d: ad(2), c: 'g', w: 840 }, 'e-3': { n: 'Ohne', d: ad(1), v: '10:00', c: 'g' }, 'e-4': { n: 'Vorbei', d: ad(-1), v: '10:00', w: 0 }, 'e-5': { n: 'Friseur', d: ad(3), v: '15:00', w: 1440 }, 'e-6': { n: 'Treffen', d: ad(4), v: '18:00', w: 0 }, 'e-7': { n: 'Reise', d: ad(5), z: ad(8), w: 0 } }, ns => {
      ok('termin: Zeitpunkte', ns.map(n => n.id.slice(9, 12) + '@' + n.at).join() === [['e-1', at(8, 30)], ['e-2', at(18, 0, 1)], ['e-5', at(15, 0, 2)], ['e-6', at(18, 0, 4)], ['e-7', at(8, 0, 5)]].map(x => x.join('@')).join(), JSON.stringify(ns));
      ok('termin: Texte', ns.map(n => n.title + ': ' + n.body).slice(0, 4).join('|') === 'Zahnarzt: Heute um 09:30 Uhr.|Müll: Morgen.|Friseur: Morgen um 15:00 Uhr.|Treffen: Jetzt, 18:00 Uhr.' && ns[4].body === 'Heute.', JSON.stringify(ns.map(n => n.title + ': ' + n.body))); });
    await TT('termin jede Woche', { 'e-1': { n: 'Training', d: ad(-14), v: '17:00', r: 'w', w: 60 } }, ns => ok('termin wiederholt sich', ns.map(n => n.at).join() === [0, 7, 14, 21, 28, 35].map(i => at(16, 0, i)).join() && new Set(ns.map(n => n.id)).size === 6, JSON.stringify(ns)));
    await TT('termin monatlich, jährlich', { 'e-1': { n: 'Miete', d: ad(-62).slice(0, 8) + '31', r: 'm', w: 0 }, 'e-2': { n: 'Geburtstag', d: '1990' + ad(3).slice(4), r: 'j', w: 0 } }, ns => { const m = ns.filter(n => n.title === 'Miete').map(n => new Date(n.at)), g = ns.filter(n => n.title === 'Geburtstag'); ok('termin am 31.: immer am letzten Tag des Monats', m.length >= 1 && m.every(d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getDate() === 1), m.join()); ok('termin jährlich', g.length === 1 && g[0].at === at(8, 0, 3), JSON.stringify(g)); });
    await TT('viele termine', Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['e-' + i, { n: 'T' + i, d: ad(1 + i), w: 0 }])), ns => ok('höchstens acht Termine, die nächsten zuerst', ns.length === 8 && ns.map(n => n.title).join() === 'T0,T1,T2,T3,T4,T5,T6,T7', ns.map(n => n.title).join()));
    await TT('kalender aus', { 'e-1': { n: 'Zahnarzt', d: ad(1), v: '09:30', w: 60 } }, ns => ok('Kalender aus: keine Termine', !ns.length), { aus: 1 });
    await TT('kaputte termine', { 'e-1': { n: 'x', d: 'morgen', w: 60 }, 'e-2': { n: 'y', d: ad(1), v: '9', w: 'bald' }, 'e-3': { n: '', d: ad(1), w: 0 }, 'e-4': { n: 'gut', d: ad(1), v: 'früh', w: 0 } }, ns => ok('Unsinn stört nicht', ns.length === 1 && ns[0].title === 'gut' && ns[0].at === at(8, 0, 1), JSON.stringify(ns)));
    await A('termin tap', { now: at(9, 0), notification: { title: 'Zahnarzt', body: 'Heute um 09:30 Uhr.', userInfo: { sabrly: 'e' } }, alerts: [{ index: 0 }], store: makeStore((s, l) => clean(s, l, 0)) }, (ctx, st, log) => ok('Tipp auf den Termin zeigt ihn', log[0].title === 'Zahnarzt' && log[0].message === 'Heute um 09:30 Uhr.', JSON.stringify(log[0])));
    // vergessenes Training (Dokument „lauf“): ab 60 Minuten alle 15, höchstens fünf voraus
    const LF = (lauf, o = {}) => { const st = makeStore((s, l) => { clean(s, l, 0); s.settings.nudge = { on: false, at: 1200 }; }); if (lauf) st.docs.set('lauf', { fields: tv(lauf).mapValue.fields, updateTime: 'l' }); return Object.assign({ store: st, now: at(18, 10) }, o); };
    const TL = ns => ns.filter(n => n.id.startsWith('sabrly-l-')).sort((a, b) => a.at - b.at);
    await NN('training läuft', LF({ st: at(18, 0), n: 'Push', g: 'x' }), ns => { const L = TL(ns);
      ok('Training: ab 60 Minuten alle 15, fünf voraus', L.map(n => n.at).join() === [[19, 0], [19, 15], [19, 30], [19, 45], [20, 0]].map(x => at(...x)).join(), JSON.stringify(L));
      ok('Training: Text und Knopf', L[1] && L[1].title === 'Push läuft seit 1:15 h' && L[1].body === 'Fertig? Dann beende das Training in Sabrly.' && L[1].actions[0].join('|') === 'Schon beendet|' + RUN + '?a=lauf', JSON.stringify(L[1])); });
    await NN('training läuft lange', LF({ st: at(15, 0), n: 'Push', g: 'x' }), ns => ok('Training: nach vier Stunden ist Schluss', TL(ns).map(n => n.at).join() === [[18, 15], [18, 30], [18, 45], [19, 0]].map(x => at(...x)).join(), JSON.stringify(TL(ns))));
    await NN('training alt', LF({ st: at(9, 0), n: 'Push', g: 'x' }), ns => ok('Training: ein altes erinnert nicht mehr', !TL(ns).length));
    await NN('training kaputt', LF({ st: 'bald', n: 5 }), ns => ok('Training: Unsinn stört nicht', !TL(ns).length));
    const gepl = [['/docs/sabrly-notif.json', JSON.stringify([{ id: 'sabrly-l-60', at: at(18, 0), d: T, title: 'a', body: 'b' }, { id: 'sabrly-l-75', at: at(18, 15), d: T, title: 'a', body: 'b' }])]];
    await NN('training beendet', LF({ st: 0, n: '', g: 'x' }, { files: gepl }), (ns, st, ctx, rm, dr) => ok('Training beendet: geplante und gezeigte Erinnerungen weg', !TL(ns).length && rm.includes('sabrly-l-75') && dr.includes('sabrly-l-60'), JSON.stringify([rm, dr])));
    // Sabrly schickt selbst (Dokument „push“)
    const PU = (push, o = {}) => { const st = makeStore((s, l) => clean(s, l, 0)); st.docs.set('push', { fields: tv(push).mapValue.fields, updateTime: 'p' }); return Object.assign({ store: st, now: at(18, 10), files: gepl }, o); };
    await NN('push stumm', PU({ x: 'k', sc: 0, d: { a: { e: 'x' }, b: 0 } }), (ns, st, ctx, rm) => ok('Sabrly schickt selbst: das Skript plant nichts mehr und räumt auf', !ns.length && rm.includes('sabrly-l-75'), JSON.stringify([ns.length, rm])));
    await NN('push noch doppelt', PU({ x: 'k', d: { a: { e: 'x' } } }), ns => ok('Schalter noch an: plant weiter', ns.length > 0));
    await NN('push kein gerät', PU({ x: 'k', sc: 0, d: { a: 0 } }), ns => ok('kein Gerät mehr angemeldet: plant wieder', ns.length > 0));
    await A('push menü', PU({ x: 'k', sc: 0, d: { a: { e: 'x' } } }, { alerts: [] }), (ctx, st, log) => ok('Menü sagt, dass Sabrly selbst schickt', /direkt von Sabrly/.test(log[0] && log[0].message), JSON.stringify(log[0])));
    await A('training tap läuft', LF({ st: at(17, 0), n: 'Push', g: 'x' }, { notification: { title: 'Push läuft seit 1:00 h', userInfo: { sabrly: 'l' } }, alerts: [{ index: 0 }] }), (ctx, st, log) => ok('Tipp auf die Erinnerung: läuft noch', log[0].title === 'Dein Training läuft noch' && log[0].message.includes('Training beenden') && !st.patches.length, JSON.stringify(log[0])));
    await A('training knopf beendet', LF({ st: 0, n: '', g: 'x' }, { query: { a: 'lauf' }, files: gepl, alerts: [{ index: 0 }] }), (ctx, st, log) => ok('Knopf „Schon beendet“ sieht neu nach', log[0].title === 'Training beendet', JSON.stringify(log[0])));
    // kurz nach dem letzten Lauf: nur „lauf“ lesen, neu planen, wenn sich dort etwas getan hat
    { const stand = l => [['/docs/sabrly-sync.json', JSON.stringify({ at: at(18, 8), lauf: l })]], ns = [];
      await S2('sync training neu', LF({ st: at(18, 9), n: 'Push', g: 'x' }, { sp: 'sync', files: stand(0), notifs: ns }), ({ out }) => ok('sync: neues Training wird gleich geplant', out[0] === 'Mitteilungen aktualisiert.' && TL(ns).length === 5, JSON.stringify(out)));
      await S2('sync training gleich', LF({ st: at(18, 0), n: 'Push', g: 'x' }, { sp: 'sync', files: stand(at(18, 0)) }), ({ ctx, out }) => ok('sync: nichts Neues, nur ein Dokument gelesen', out[0] === 'Schon aktuell.' && ctx.reqLog.filter(u => /documents/.test(JSON.stringify(u))).length <= 1, JSON.stringify(ctx.reqLog))); }
    { const rm = []; await A('logout clears notifications', { removed: rm, files: [['/docs/sabrly-notif.json', JSON.stringify([{ id: 'sabrly-n-x', at: at(23, 0), d: T, title: 'a', body: 'b' }])]], alerts: [{ index: 2 }, { index: 0 }] }, ctx => ok('logout removes planned notifications', rm.includes('sabrly-n-x') && !ctx.keychain.has('sabrly.refresh'), JSON.stringify(rm))); }
  }

  // ---------- Status-Widget ----------
  const W = async (name, fam, check, store) => A(name, { inWidget: true, family: fam, store }, ctx => { ok(name + ' set', !!ctx.setW); check(ctx, ctx.texts.join(' | ')); });
  await W('status small', 'small', (ctx, t) => ok('status widget without prayer times', t === 'Heute | 1 Habit offen' && !!ctx.setW.backgroundGradient, t));
  await W('status empty', 'medium', (ctx, t) => ok('status widget: nothing open', t === 'Heute | Alles erledigt', t), makeStore(s => { s.habits = []; }));
  await A('lock url', { inAccessory: true, family: 'accessoryCircular' }, ctx => ok('lock url runs script', ctx.setW.url === RUN + '?a=heute'));
  await A('login msg url', { inWidget: true, family: 'small', keychain: [] }, ctx => ok('login widget url', ctx.setW.url === RUN, ctx.setW.url));
  await require('./garmin_sync_tests.js')({ run, ok, makeEnv, runScript, code, makeStore, storeRoute, val, T, ad, loggedIn });
};
