/* ===== Batch performance reports: roll number + access code lookup =====
   Each student's report is encrypted (AES-GCM, key from PBKDF2 of their access code),
   so it can only be opened with the matching code. Nothing decrypted is stored. */
const REP = { roll: '', code: '', busy: false, error: '', data: null, index: null };
const REP_BASE = 'data/aryabhata/';
const SUBJ_FULL = { Phy: 'Physics', Physics: 'Physics', Chem: 'Chemistry', Chemistry: 'Chemistry', Maths: 'Maths' };
const SUBJ_COL = { Physics: '#2952E3', Chemistry: '#E8872E', Maths: '#14A06B' };
const REMARK = {
  'Consistently good': ['b-green', 'Good: steady and above the class average.'],
  'Good but fluctuating': ['b-royal', 'Fair: above the class average but up and down — work on stability.'],
  'Consistently low': ['b-red', 'Stuck at a low level — steady, but below the class average.'],
  'Low and fluctuating': ['b-amber', 'Needs basics — below the class average and up and down.'],
};
const b64ToBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function repIndex() {
  if (REP.index) return REP.index;
  const r = await fetch(REP_BASE + 'index.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('index');
  return (REP.index = await r.json());
}
async function repDecrypt(entry, code) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64ToBytes(entry.salt), iterations: entry.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(entry.iv) }, key, b64ToBytes(entry.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function repLookup(form) {
  const roll = form.roll.value.replace(/\D/g, ''); const code = form.code.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  REP.roll = roll; REP.code = ''; REP.error = ''; REP.data = null;
  if (roll.length < 3) { REP.error = 'Enter your roll number.'; return App.render(); }
  if (code.length < 6) { REP.error = 'Enter the 6-character access code your teacher gave you.'; return App.render(); }
  if (!(window.crypto && crypto.subtle)) { REP.error = 'This browser cannot open protected reports. Please update your browser or try Chrome.'; return App.render(); }
  REP.busy = true; App.render();
  try {
    const idx = await repIndex();
    if ((idx.absent || []).includes(roll)) { REP.error = `Roll ${roll} did not attempt any of the ${idx.tests.length} tests, so there is no analysis yet. Please contact your teacher.`; return; }
    if (!idx.rolls.includes(roll)) { REP.error = `No report found for roll number ${roll}. Check the number and try again.`; return; }
    const res = await fetch(REP_BASE + roll + '.json', { cache: 'no-cache' }); if (!res.ok) throw new Error('file');
    try { REP.data = await repDecrypt(await res.json(), code); }
    catch { REP.error = 'Roll number and access code do not match. Check the code (letters and numbers, no spaces) and try again.'; }
  } catch (e) { REP.error = 'The report could not be loaded right now. Check your internet connection and try again.'; }
  finally { REP.busy = false; App.render(); if (REP.data) window.scrollTo({ top: 0, behavior: 'smooth' }); }
}
const SUBJ_COL2 = { Physics: '#2D6BE0', Chemistry: '#E8872E', Maths: '#2E9E5B' };
const SUBJ_SHORT = { Physics: 'Phy', Chemistry: 'Chem', Maths: 'Maths' };
const STEADY = 11.7;
function repBadges(s) {
  const subs = Object.entries(s.subjects); const above = subs.filter(([, v]) => v.diff >= 0);
  const b = [];
  if (s.rank <= 3) b.push(['trophy', `Top 3 of ${s.of}`, 'gold']); else if (s.rank <= 10) b.push(['award', 'Top 10 in class', 'gold']); else if (s.rank <= Math.ceil(s.of / 4)) b.push(['award', 'Top quarter of the class', 'gold']);
  if (s.attempted === s.total) b.push(['checkc', `Attended all ${s.total} tests`, 'green']);
  if (above.length === 3) b.push(['zap', 'Above class in every subject', 'royal']);
  for (const [n, v] of subs) if (v.diff >= 15) b.push(['fire', `${n} star: +${v.diff} over class`, 'orange']);
  for (const [n, v] of subs) if (v.remark === 'Consistently good') b.push(['shield', `Steady in ${n}`, 'green']);
  return b.slice(0, 5);
}
function repMessage(s) {
  const subs = Object.entries(s.subjects); const above = subs.filter(([, v]) => v.diff >= 0).length;
  const weak = SUBJ_FULL[s.weak] || s.weak, strong = SUBJ_FULL[s.strong] || s.strong;
  if (s.rank <= 3) return `You are one of the three best in the class. Keep ${weak} rising and the top spot is within reach.`;
  if (s.rank <= 10) return `A top-10 performance. Closing the gap in ${weak} is your fastest way into the top 3.`;
  if (above === 3) return `You are above the class average in all three subjects. Now turn that into a higher rank with full-length mocks.`;
  if (above === 2) return `Two subjects are working for you. Lifting ${weak} is where your next marks will come from.`;
  if (above === 1) return `${strong} is your strength. Bring ${weak} up step by step and your rank will follow.`;
  return `Every topper started somewhere. Short daily practice in ${weak}, starting from NCERT, will move your score fastest.`;
}
function repLadder(s) {
  const n = s.of; const pos = n > 1 ? (n - s.rank) / (n - 1) : 1; const better = Math.round(pos * 100);
  const ticks = Array.from({ length: n }, (_, i) => { const r = n - i; return `<i class="${r === s.rank ? 'me' : r <= 10 ? 'top' : ''}"></i>`; }).join('');
  return `<div class="ladder" style="--p:${(pos * 100).toFixed(2)}%"><div class="ladder-head"><div><b>Your place in the class</b><span>Rank ${s.rank} of ${n} · better than ${better}% of your classmates</span></div></div>
    <div class="ladder-track"><div class="ladder-ticks">${ticks}</div><div class="ladder-pin"><span>You</span><em>#${s.rank}</em></div></div>
    <div class="ladder-ends"><span>Rank ${n}</span><span class="top">Top 10</span><span>Rank 1</span></div></div>`;
}
function repDial(p) {
  const r = 70, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, Math.max(0, p)) / 100);
  return `<div class="dial"><svg viewBox="0 0 180 180" aria-hidden="true"><circle cx="90" cy="90" r="${r}" class="dial-bg"/><circle cx="90" cy="90" r="${r}" class="dial-fg" style="--c:${c.toFixed(1)};stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg><div class="dial-v"><b>${p}<small>%</small></b><span>overall</span></div></div>`;
}
function repSubjectCard(n, v, s) {
  const col = SUBJ_COL2[n]; const tags = [];
  if ((SUBJ_FULL[s.favourite] || s.favourite) === n) tags.push(['heartf', 'Favourite']);
  if ((SUBJ_FULL[s.strong] || s.strong) === n) tags.push(['zap', 'Strongest vs class']);
  if ((SUBJ_FULL[s.weak] || s.weak) === n) tags.push(['target', 'Focus subject']);
  if ((SUBJ_FULL[s.consistent] || s.consistent) === n) tags.push(['shield', 'Steadiest']);
  const steady = Math.max(4, Math.min(100, 100 - v.sd * 4));
  const max = Math.max(v.mean, v.cls, 1);
  return `<article class="subj" style="--sc:${col}"><header><h3>${n}</h3><div class="subj-tags">${tags.map(([ic, t]) => `<span>${icon(ic, 13)} ${t}</span>`).join('')}</div></header>
    <div class="subj-score"><b>${v.mean}<small>%</small></b><span class="gap ${v.diff >= 0 ? 'up' : 'down'}">${v.diff >= 0 ? '+' : ''}${v.diff} ${v.diff >= 0 ? 'above' : 'below'} class</span></div>
    <div class="vs"><div><span>You</span><i style="width:${(v.mean / max * 100).toFixed(1)}%;background:${col}"></i><em>${v.mean}</em></div><div><span>Class</span><i style="width:${(v.cls / max * 100).toFixed(1)}%"></i><em>${v.cls}</em></div></div>
    <div class="meter"><div class="flex between small"><span>Steadiness</span><b>${v.sd <= STEADY ? 'Steady' : 'Up and down'} (SD ${v.sd})</b></div><div class="meter-bar"><i style="width:${steady.toFixed(0)}%"></i><u style="left:${(100 - STEADY * 4).toFixed(0)}%"></u></div></div>
    <p class="subj-remark"><span class="badge ${REMARK[v.remark]?.[0] || ''}">${h(v.remark)}</span></p>
    <dl class="subj-stats"><div><dt>MD</dt><dd>${v.md}</dd></div><div><dt>Variance</dt><dd>${v.var}</dd></div><div><dt>SD</dt><dd>${v.sd}</dd></div></dl></article>`;
}
function repMap(s) {
  const W = 440, H = 300, L = 44, R = 16, T = 16, B = 40, iw = W - L - R, ih = H - T - B;
  const vals = Object.values(s.subjects); const xr = Math.max(20, Math.ceil(Math.max(...vals.map(v => Math.abs(v.diff))) * 1.25 / 5) * 5); const yr = Math.max(24, Math.ceil(Math.max(...vals.map(v => v.sd)) + 4));
  const X = d => L + (Math.max(-xr, Math.min(xr, d)) + xr) / (2 * xr) * iw, Y = sd => T + Math.min(yr, sd) / yr * ih;
  const x0 = X(0), y0 = Y(STEADY);
  const quad = (x, y, w, hh, fill, label, lx, ly, anchor) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${fill}"/><text x="${lx}" y="${ly}" text-anchor="${anchor}" class="q-l">${label}</text>`;
  const pts = Object.entries(s.subjects).map(([n, v]) => ({ n, x: X(v.diff), y: Y(v.sd) }));
  pts.forEach((p, i) => pts.slice(0, i).forEach(q => { if (Math.abs(q.x - p.x) < 40 && Math.abs(q.y - p.y) < 40) p.y = Math.min(T + ih - 20, q.y + 42); }));
  return `<svg viewBox="0 0 ${W} ${H}" class="map" role="img" aria-label="Where each subject stands: level against the class and steadiness">
    ${quad(L, T, x0 - L, y0 - T, 'rgba(224,71,90,.07)', 'Steady but low', L + 8, T + 16, 'start')}
    ${quad(x0, T, L + iw - x0, y0 - T, 'rgba(20,160,107,.09)', 'Steady and above class', L + iw - 8, T + 16, 'end')}
    ${quad(L, y0, x0 - L, T + ih - y0, 'rgba(227,155,27,.08)', 'Low and up-down', L + 8, T + ih - 8, 'start')}
    ${quad(x0, y0, L + iw - x0, T + ih - y0, 'rgba(41,82,227,.07)', 'Above class, up-down', L + iw - 8, T + ih - 8, 'end')}
    <line x1="${x0}" x2="${x0}" y1="${T}" y2="${T + ih}" class="m-axis"/><line x1="${L}" x2="${L + iw}" y1="${y0}" y2="${y0}" class="m-axis"/>
    <text x="${L + iw / 2}" y="${H - 8}" text-anchor="middle" class="m-t">Below class ← your gap from the class average → Above class</text>
    <text transform="translate(14 ${T + ih / 2}) rotate(-90)" text-anchor="middle" class="m-t">Steadier ↑</text>
    ${pts.map(p => `<g class="m-pt"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="19" fill="${SUBJ_COL2[p.n]}"/><text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" class="m-n">${SUBJ_SHORT[p.n]}</text></g>`).join('')}</svg>`;
}
function repRadar(s) {
  const C = 120, R = 92; const names = Object.keys(s.subjects); const ang = i => (-90 + i * 120) * Math.PI / 180;
  const top = Math.min(100, Math.max(40, Math.ceil(Math.max(...names.flatMap(n => [s.subjects[n].mean, s.subjects[n].cls])) / 20) * 20));
  const pt = (i, v) => [C + Math.cos(ang(i)) * R * Math.min(v, top * 1.18) / top, C + Math.sin(ang(i)) * R * Math.min(v, top * 1.18) / top];
  const poly = key => names.map((n, i) => pt(i, s.subjects[n][key]).map(x => x.toFixed(1)).join(',')).join(' ');
  return `<svg viewBox="-30 0 300 232" class="radar" role="img" aria-label="Your average compared with the class in each subject">
    ${[.25, .5, .75, 1].map(f => f * top).map(g => `<polygon points="${names.map((_, i) => pt(i, g).map(x => x.toFixed(1)).join(',')).join(' ')}" class="r-grid"/>`).join('')}
    ${names.map((_, i) => { const [x, y] = pt(i, top); return `<line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="r-grid"/>`; }).join('')}
    <text x="${C + 4}" y="${(C - R - 2).toFixed(1)}" class="r-s">${top}%</text><polygon points="${poly('cls')}" class="r-cls"/><polygon points="${poly('mean')}" class="r-you"/>
    ${names.map((n, i) => { const [x, y] = pt(i, top * 1.17); return `<text x="${x.toFixed(1)}" y="${(y + (i === 0 ? -2 : 12)).toFixed(1)}" text-anchor="middle" class="r-l" fill="${SUBJ_COL2[n]}">${n}</text>`; }).join('')}
  </svg><div class="flex small muted" style="gap:16px;justify-content:center"><span class="flex" style="gap:6px"><i class="rb-key" style="background:var(--royal)"></i>You</span><span class="flex" style="gap:6px"><i class="rb-key" style="background:transparent;border:1.5px dashed var(--muted)"></i>Class average</span></div>`;
}
function repCard(s, idx) {
  const steps = s.action.split(/;\s*/).map(x => x.trim()).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1).replace(/\.$/, ''));
  const weakFull = SUBJ_FULL[s.weak] || s.weak; const weakBank = weakFull === 'Maths' ? 'Mathematics' : weakFull;
  const pr = typeof S !== 'undefined' && S.bank && S.bank.length ? S.bank.filter(q => qSubj(q) === weakBank).length : 0;
  const badges = repBadges(s);
  return `<section class="rc">
    <div class="rc-hero"><div class="rc-id"><span class="rc-avatar">${h(initials(s.name))}</span><div><h2>${h(s.name)}</h2><p>Roll ${h(s.roll)} · ${s.attempted} of ${s.total} tests attempted</p></div></div>${repDial(s.overall)}
      <p class="rc-msg">${h(repMessage(s))}</p>${repLadder(s)}</div>
    ${badges.length ? `<div class="rc-badges">${badges.map(([ic, t, c]) => `<span class="bdg ${c}">${icon(ic, 15)} ${h(t)}</span>`).join('')}</div>` : ''}
    <div class="subj-grid">${Object.entries(s.subjects).map(([n, v]) => repSubjectCard(n, v, s)).join('')}</div>
    <div class="rc-two"><div class="card card-pad"><h3 class="rc-h">Where each subject stands</h3><p class="small muted">Right means above the class average, higher up means steadier scores. Aim to get every subject into the green corner.</p>${repMap(s)}</div>
      <div class="card card-pad"><h3 class="rc-h">You and the class</h3><p class="small muted">The bigger your shape compared with the dashed one, the further ahead you are.</p>${repRadar(s)}</div></div>
    <div class="card card-pad mt16"><h3 class="rc-h">Your score in each test</h3><p class="small muted">Shaded bars mark tests you missed. The dashed line is your overall %.</p>${s.chartJpg ? `<img class="rep-chart" src="data:image/jpeg;base64,${s.chartJpg}" alt="Your score in each subject across the seven tests">` : ''}</div>
    <div class="mission mt16"><div class="mission-hd">${icon('target', 22)}<div><h3>Your mission for the next tests</h3><p>Start with ${h(weakFull)}, your focus subject.</p></div></div>
      <ol>${steps.map(x => `<li>${h(x)}</li>`).join('')}</ol>
      ${pr ? `<a class="btn btn-gold" href="#create-test" data-act="rep-practice" data-subj="${h(weakBank)}">${icon('sparkle', 16)} Create a ${h(weakFull)} practice test</a>` : ''}</div>
    <details class="card card-pad mt16"><summary style="cursor:pointer;font-weight:700">How to read this report</summary><div class="prose small mt12">
      <p><b>Your average</b> is your % in a subject over the tests you attempted. The <b>gap</b> compares it with the class average for those same tests.</p>
      <p><b>Steadiness</b> comes from SD, how much your scores move from test to test. An SD of ${STEADY} or less (the class median) counts as steady. <b>MD</b> is your average distance from the class average in each test.</p>
      <ul>${Object.entries(REMARK).map(([k, [c, d]]) => `<li><span class="badge ${c}">${k}</span> ${h(d)}</li>`).join('')}</ul>
      <p><b>Favourite</b> is your highest average. <b>Strongest vs class</b> is the subject furthest above the class average. <b>Focus subject</b> is the one furthest below it, where you have the most marks to gain.</p></div></details>
    ${idx ? `<details class="card mt16"><summary class="card-pad" style="cursor:pointer;font-weight:700">Class averages in each test</summary><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Test</th><th>Date</th><th>Present</th><th>Physics</th><th>Chemistry</th><th>Maths</th><th>Total</th></tr></thead><tbody>${idx.testStats.map((r, i) => `<tr><td><b>${h(r[0])}</b></td><td class="muted">${h(idx.testDates[i] || '')}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[4]}</td><td>${r[6]}</td><td><b>${r[8]}</b></td></tr>`).join('')}</tbody></table></div><p class="small muted card-pad">${h(idx.note)}</p></details>` : ''}</section>`;
}
Pages.report = () => {
  const s = REP.data; const idx = REP.index;
  const head = pageHead('My Performance Report', 'XI JEE 2026-27 Aryabhata: Physics, Chemistry and Maths, tests CT-20 to CT-24, GCT-06 and GCT-07', [['Results', 'results'], ['My Report']]);
  if (!s) return head + `<div class="container page-body"><form class="unlock" data-form="report" autocomplete="off">
    <div class="unlock-art" aria-hidden="true"><svg viewBox="0 0 200 220"><rect x="30" y="20" width="140" height="180" rx="14" fill="#fff"/><rect x="30" y="20" width="140" height="44" rx="14" fill="#13285A"/><rect x="30" y="50" width="140" height="14" fill="#13285A"/><circle cx="62" cy="42" r="12" fill="#E2C47A"/><rect x="82" y="34" width="70" height="7" rx="3.5" fill="#fff" opacity=".85"/><rect x="82" y="46" width="46" height="5" rx="2.5" fill="#fff" opacity=".5"/>
      <rect x="48" y="128" width="20" height="52" rx="4" fill="#2D6BE0"/><rect x="74" y="98" width="20" height="82" rx="4" fill="#E8872E"/><rect x="100" y="112" width="20" height="68" rx="4" fill="#2E9E5B"/><path d="M128 150l8 8 16-18" stroke="#2E9E5B" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="48" y="76" width="104" height="6" rx="3" fill="#E2E7F1"/><rect x="48" y="88" width="70" height="6" rx="3" fill="#E2E7F1"/>
      <g transform="translate(132 150)"><rect x="0" y="22" width="52" height="44" rx="10" fill="#C9A24A"/><path d="M12 22v-8a14 14 0 0 1 28 0v8" stroke="#C9A24A" stroke-width="7" fill="none"/><circle cx="26" cy="42" r="6" fill="#1B1405"/><rect x="23.5" y="44" width="5" height="11" rx="2.5" fill="#1B1405"/></g></svg>
      <p>Your report is locked to your own code, so only you can open it.</p></div>
    <div class="unlock-form"><h3>Open your report</h3><p class="muted mt8">Type your roll number and the 6-character code from the slip your teacher gave you.</p>
      <div class="field mt24"><label for="rep-roll">Roll number</label><input class="input input-lg" id="rep-roll" name="roll" inputmode="numeric" maxlength="6" placeholder="4510" value="${h(REP.roll)}" required></div>
      <div class="field"><label for="rep-code">Access code</label><input class="input input-lg code-in" id="rep-code" name="code" maxlength="8" placeholder="K7P3QX" autocapitalize="characters" spellcheck="false" required></div>
      ${REP.error ? `<div class="notice err mb16" role="alert">${icon('alert', 18)}<div>${h(REP.error)}</div></div>` : ''}
      <button class="btn btn-gold btn-lg btn-block" ${REP.busy ? 'disabled' : ''}>${REP.busy ? 'Opening your report…' : `${icon('lock', 17)} Show my report`}</button>
      <p class="small muted mt16">Lost your slip? Ask your teacher for your code again.</p></div></form></div>`;
  return head + `<div class="container page-body rep"><div class="flex between wrap mb16" style="gap:10px"><span class="small muted">${h(idx?.school || '')}</span><button class="btn btn-sm btn-ghost" data-act="rep-close">${icon('x', 14)} Close report</button></div>${repCard(s, idx)}</div>`;
};
const REP_FORMS = { report: f => repLookup(f) };
const REP_ACT = {
  'rep-close': () => { REP.data = null; REP.error = ''; REP.code = ''; App.render(); },
  'rep-practice': el => { if (typeof PR !== 'undefined') { PR.subject = el.dataset.subj; PR.chapters.clear(); PR.topics.clear(); } },
};
