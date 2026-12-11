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
function repBars(s) {
  const max = Math.max(60, ...Object.values(s.subjects).flatMap(v => [v.mean, v.cls]));
  return `<div class="rep-bars">${Object.entries(s.subjects).map(([n, v]) => `<div class="rb"><div class="rb-cols"><div class="rb-col" style="height:${(v.mean / max * 100).toFixed(1)}%;background:${SUBJ_COL[n]}"><span>${v.mean}</span></div><div class="rb-col cls" style="height:${(v.cls / max * 100).toFixed(1)}%"><span>${v.cls}</span></div></div><b>${n === 'Chemistry' ? 'Chem' : n === 'Physics' ? 'Phy' : n}</b></div>`).join('')}</div><div class="flex small muted" style="gap:16px;justify-content:center"><span class="flex" style="gap:6px"><i class="rb-key" style="background:var(--royal)"></i>You</span><span class="flex" style="gap:6px"><i class="rb-key" style="background:var(--border-2)"></i>Class average</span></div>`;
}
function repCard(s, idx) {
  const tile = (label, val, bg) => `<div class="rep-tile" style="background:${bg}"><span>${label}</span><b>${h(val)}</b></div>`;
  const good = /Good/.test(s.consistentLabel);
  const pr = typeof S !== 'undefined' && S.bank && S.bank.length ? S.bank.filter(q => qSubj(q) === (SUBJ_FULL[s.weak] === 'Maths' ? 'Mathematics' : SUBJ_FULL[s.weak])).length : 0;
  return `<div class="rep-head"><div class="grow"><div class="small" style="opacity:.8">Roll ${h(s.roll)}</div><h2>${h(s.name)}</h2><div class="flex wrap mt12" style="gap:8px"><span class="badge b-gold">${icon('trophy', 12)} Class rank ${s.rank} / ${s.of}</span><span class="badge" style="background:rgba(255,255,255,.14);color:#fff">Tests attempted ${s.attempted} / ${s.total}</span></div></div>${ring(Math.round(s.overall), 120, 'Overall', '#E2C47A').replace(`<b>${Math.round(s.overall)}%</b>`, `<b>${s.overall}%</b>`)}</div>
    <div class="rep-tiles">${tile('Favourite', SUBJ_FULL[s.favourite] || s.favourite, '#E8872E')}${tile('Strong', SUBJ_FULL[s.strong] || s.strong, '#22A55A')}${tile('Weak', SUBJ_FULL[s.weak] || s.weak, '#C8402F')}${tile('Most consistent', (SUBJ_FULL[s.consistent] || s.consistent) + ' – ' + s.consistentLabel, good ? '#1E8A3C' : '#C8402F')}</div>
    <div class="card mt16"><div class="card-hd"><h3>Subject-wise analysis</h3><span class="small muted">All scores in %</span></div><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Subject</th><th>Your mean</th><th>Class mean</th><th>Diff</th><th>MD</th><th>Variance</th><th>SD</th><th>Remark</th></tr></thead><tbody>
    ${Object.entries(s.subjects).map(([n, v]) => `<tr><td><b style="color:${SUBJ_COL[n]}">${n}</b></td><td><b>${v.mean}</b></td><td>${v.cls}</td><td style="color:${v.diff >= 0 ? 'var(--green)' : 'var(--red)'};font-weight:700">${v.diff >= 0 ? '+' : ''}${v.diff}</td><td>${v.md}</td><td>${v.var}</td><td${n === (SUBJ_FULL[s.consistent] || s.consistent) ? ' style="font-weight:800;color:var(--royal)"' : ''}>${v.sd}</td><td><span class="badge ${REMARK[v.remark]?.[0] || ''}">${h(v.remark)}</span></td></tr>`).join('')}</tbody></table></div></div>
    <div class="grid mt16" style="grid-template-columns:minmax(0,.8fr) minmax(0,1.6fr)"><div class="card card-pad"><h3 style="font-size:16px" class="mb16">Your average vs class</h3>${repBars(s)}</div>
    <div class="card card-pad"><h3 style="font-size:16px">Your score in each test</h3><p class="small muted mt8">Shaded bars mark tests you missed. The dashed line is your overall %.</p>${s.chartJpg ? `<img class="rep-chart" src="data:image/jpeg;base64,${s.chartJpg}" alt="Your average versus class, and your test-wise score trend in each subject">` : ''}</div></div>
    <div class="rep-action mt16">${icon('target', 20)}<div><b>Your JEE Main action plan</b><p class="mt8">${h(s.action)}</p></div></div>
    ${pr ? `<a class="create-mini mt16" href="#create-test" data-act="rep-practice" data-subj="${h(SUBJ_FULL[s.weak] === 'Maths' ? 'Mathematics' : SUBJ_FULL[s.weak])}"><span class="ic">${icon('sparkle', 22)}</span><span class="grow"><b>Practise ${h(SUBJ_FULL[s.weak] || s.weak)} now</b><small>Create a test on your weak subject from ${pr} questions.</small></span><span class="btn btn-gold btn-sm">Create Test ${icon('arrow', 14)}</span></a>` : ''}
    <details class="card card-pad mt16"><summary style="cursor:pointer;font-weight:700">How to read this report</summary><div class="prose small mt12">
      <p><b>Mean</b> is your average % in a subject over the tests you attempted. <b>Class mean</b> is the class average for those same tests, and <b>Diff</b> is the gap (+ above the class, − below).</p>
      <p><b>MD</b> is your average distance from the class mean in each test. <b>Variance</b> and <b>SD</b> show how much your own scores move up and down — a lower SD means steadier scores.</p>
      <p>Each subject is judged on steadiness (SD at or below the class median of ${h(idx?.medianSD ?? 11.7)}) and level (at or above the class mean):</p>
      <ul>${Object.entries(REMARK).map(([k, [c, d]]) => `<li><span class="badge ${c}">${k}</span> ${h(d)}</li>`).join('')}</ul>
      <p><b>Favourite</b> = your highest average. <b>Strong</b> = the subject furthest above the class mean. <b>Weak</b> = the subject furthest below it (most marks to gain).</p></div></details>
    ${idx ? `<details class="card mt16"><summary class="card-pad" style="cursor:pointer;font-weight:700">Class averages in each test</summary><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Test</th><th>Date</th><th>Present</th><th>Physics</th><th>Chemistry</th><th>Maths</th><th>Total</th></tr></thead><tbody>${idx.testStats.map((r, i) => `<tr><td><b>${h(r[0])}</b></td><td class="muted">${h(idx.testDates[i] || '')}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[4]}</td><td>${r[6]}</td><td><b>${r[8]}</b></td></tr>`).join('')}</tbody></table></div><p class="small muted card-pad">${h(idx.note)}</p></details>` : ''}`;
}
Pages.report = () => {
  const s = REP.data; const idx = REP.index;
  const head = pageHead('My Performance Report', 'XI JEE 2026-27 (Aryabhata) · Physics, Chemistry & Maths · CT-20 to CT-24, GCT-06, GCT-07', [['Results', 'results'], ['My Report']]);
  const form = `<form class="card card-pad rep-form" data-form="report" autocomplete="off"><div class="flex" style="gap:14px;align-items:flex-start"><span class="ic">${icon('lock', 22)}</span><div><h3 style="font-size:19px">Open your report</h3><p class="muted small mt8">Enter your roll number and the 6-character access code your teacher gave you. Each report opens only with its own code.</p></div></div>
    <div class="form-row mt24"><div class="field"><label>Roll number</label><input class="input" name="roll" inputmode="numeric" maxlength="6" placeholder="e.g. 4510" value="${h(REP.roll)}" required></div><div class="field"><label>Access code</label><input class="input" name="code" maxlength="8" placeholder="e.g. K7P3QX" style="text-transform:uppercase;letter-spacing:.15em;font-weight:700" required></div></div>
    ${REP.error ? `<div class="notice err mb16">${icon('alert', 18)}<div>${h(REP.error)}</div></div>` : ''}
    <button class="btn btn-gold btn-lg btn-block" ${REP.busy ? 'disabled' : ''}>${REP.busy ? 'Opening your report…' : `${icon('search', 17)} Show my report`}</button>
    <p class="small muted mt16 center">Lost your code? Ask your teacher for it again.</p></form>`;
  if (!s) return head + `<div class="container page-body"><div style="max-width:560px;margin:0 auto">${form}</div></div>`;
  return head + `<div class="container page-body rep"><div class="flex between wrap mb16" style="gap:10px"><span class="small muted">${h(idx?.school || '')}</span><button class="btn btn-sm btn-ghost" data-act="rep-close">${icon('x', 14)} Close report</button></div>${repCard(s, idx)}</div>`;
};
const REP_FORMS = { report: f => repLookup(f) };
const REP_ACT = {
  'rep-close': () => { REP.data = null; REP.error = ''; REP.code = ''; App.render(); },
  'rep-practice': el => { if (typeof PR !== 'undefined') { PR.subject = el.dataset.subj; PR.chapters.clear(); PR.topics.clear(); } },
};
