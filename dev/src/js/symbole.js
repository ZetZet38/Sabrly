/* ---------- Symbole: eine Strichstärke, eine Handschrift ---------- */
const ic=(p,o='')=>`<svg class="ic" ${o} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICO={
  plus:ic('<path d="M12 5v14M5 12h14"/>','stroke-width="2.4"'),minus:ic('<path d="M5 12h14"/>','stroke-width="2.4"'),x:ic('<path d="M6 6l12 12M18 6L6 18"/>','stroke-width="2.4"'),
  right:ic('<path d="M9 5l7 7-7 7"/>','stroke-width="2.4"'),left:ic('<path d="M15 5l-7 7 7 7"/>','stroke-width="2.4"'),
  up:ic('<path d="M6 14l6-6 6 6"/>','stroke-width="2.4"'),down:ic('<path d="M6 10l6 6 6-6"/>','stroke-width="2.4"'),
  flame:ic('<path d="M12.4 2.2c.5 3-1 4.6-2.7 6.4C8 10.5 6 12.4 6 15.5 6 19.2 8.8 22 12.2 22S18 19.3 18 15.8c0-2.6-1.3-4.7-2.8-6.3-.2 1.3-.8 2.2-1.7 2.800.5-3.700.4-7.5-1.1-10.1z" fill="currentColor" stroke="none"/>'),
  flag:ic('<path d="M6 21V4M6 5c4-2.5 7 2 12 0v9c-5 2-8-2.5-12 0"/>'),
  gear:ic('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.5l1.6 1.3-1.9 3.3-2-.8a7.6 7.6 0 0 1-2.4 1.4l-.4 2.1h-3.8l-.4-2.1a7.6 7.6 0 0 1-2.4-1.4l-2 .8-1.9-3.3 1.6-1.3a7.6 7.6 0 0 1 0-3l-1.6-1.3 1.9-3.3 2 .8a7.6 7.6 0 0 1 2.4-1.4l.4-2.1h3.8l.4 2.1a7.6 7.6 0 0 1 2.4 1.4l2-.8 1.9 3.3-1.6 1.3a7.6 7.6 0 0 1 0 3z"/>','stroke-width="1.8"'),
  run:ic('<circle cx="15" cy="4.3" r="1.9" fill="currentColor" stroke="none"/><path d="M8 9l3.5-2 3 2.5L12 14l3 2.5-1 4.5M14.5 9.5L17 12h2.5M11 15.5L9 18.5H5"/>'),
  gym:ic('<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>','stroke-width="2.2"'),
  timer:ic('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/>'),
  clock:ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'),
  cal:ic('<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  list:ic('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="2.8"/>'),
  book:ic('<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/>'),
  copy:ic('<rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 8.5v-2a3 3 0 0 0-3-3h-6a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h2"/>'),
  bell:ic('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/>'),
  moon:ic('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  sun:ic('<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/>'),
  user:ic('<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>'),
  box:ic('<path d="M4 8.5h16V18a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18zM3 4.5h18v4H3zM9.5 12.5h5"/>'),
  pen:ic('<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0 0-3l-1-1a2.1 2.1 0 0 0-3 0L4 16z"/>'),
  trash:ic('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
  pin:ic('<path d="M12 21.5s7-6.3 7-11.5a7 7 0 0 0-14 0c0 5.2 7 11.5 7 11.5z"/><circle cx="12" cy="10" r="2.5"/>'),
  plane:ic('<path d="M3 13l18-8-6 16-3.5-6.5z"/><path d="M11.5 14.5L21 5"/>'),
  watch:ic('<circle cx="12" cy="12" r="5.5"/><path d="M9 7l.7-4.5h4.6L15 7M9 17l.7 4.5h4.6L15 17M12 9.8V12l1.5 1"/>'),
  trophy:ic('<path d="M8 4h8v5.5a4 4 0 0 1-8 0zM8 5.5H4.5c0 3 1.2 4.7 3.8 5M16 5.5h3.5c0 3-1.2 4.7-3.8 5M12 13.5V17M8.5 20.5h7M9.5 20.5c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5"/>'),
  swap:ic('<path d="M7 4L3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7"/>'),
  info:ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8h.01" stroke-width="2.2"/>'),
  more:ic('<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.4"/>'),
  note:ic('<path d="M5 4h14v11l-5 5H5zM19 15h-5v5M9 9h6M9 12.5h3"/>'),
  check:ic('<path d="M5.2 12.4l4.4 4.4 9.2-9.6"/>','stroke-width="3"'),
  star:ic('<path d="M12 3.5l2.5 5.3 5.800.8-4.2 4 1 5.8L12 16.6l-5.1 2.8 1-5.8-4.2-4 5.8-.8z"/>'),
  play:ic('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  link:ic('<path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/>','stroke-width="2.2"'),
  chart:ic('<path d="M4.5 20V12M12 20V4M19.5 20V9"/>','stroke-width="2.6"'),
  sync:ic('<path d="M20 11.5A8 8 0 0 0 6 6.5L4 8.5M4 4v4.5h4.5M4 12.5a8 8 0 0 0 14 5l2-2M20 20v-4.5h-4.5"/>'),
  heart:ic('<path d="M12 20S4 15.2 4 9.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.4C20 15.2 12 20 12 20z"/>'),
  mosque:ic('<path d="M4 20.5v-7h16v7zM5.5 13.5c0-4 5-5 6.5-8.5 1.5 3.5 6.5 4.5 6.5 8.5M10 20.5V18a2 2 0 0 1 4 0v2.5M12 5V2.5"/>')};
// Stimmung 1–5: gezeichnete Gesichter in einer Farbreihe von Rot bis Grün
const MOODC=['var(--m1)','var(--m2)','var(--m3)','var(--m4)','var(--m5)'];
const moodIc=v=>{const m=['M15.5 32c2-4.5 5-6.5 8.5-6.5s6.5 2 8.5 6.5','M16 30.5c2-2.5 5-3.5 8-3.5s6 1 8 3.5','M16.5 29h15','M16 27.5c2 2.7 5 3.9 8 3.9s6-1.2 8-3.9','M14.5 26c1.5 5 5.5 7.6 9.5 7.6s8-2.6 9.5-7.6z'][v-1];
  return `<svg viewBox="0 0 48 48" aria-hidden="true" style="--mc:${MOODC[v-1]}"><circle class="f" cx="24" cy="24" r="20"/><circle class="e" cx="17.5" cy="19.5" r="2.3" style="fill:var(--mc)"/><circle class="e" cx="30.5" cy="19.5" r="2.3" style="fill:var(--mc)"/><path class="l" d="${m}" fill="none" style="stroke:var(--mc)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
