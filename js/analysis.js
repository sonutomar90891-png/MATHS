/* ===== Test analysis: subject-wise, time per question, weak chapters & sub-topics ===== */
const AN = { weak: [], weakAll: [], srcTest: '', adminTest: '', qSort: 'no' };
const OUT_LABEL = { c: 'Correct', w: 'Wrong', s: 'Not answered', b: 'Dropped' };
const OUT_COLOR = { c: '#14A06B', w: '#E0475A', s: '#B7C0D6', b: '#C9A24A' };
function fmtDur(s) { s = Math.round(s || 0); if (s < 60) return s + 's'; const m = Math.floor(s / 60), r = s % 60; if (m < 60) return m + 'm ' + String(r).padStart(2, '0') + 's'; return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; }
const tKey = (subj, ch, tp) => [subj || '', ch || 'Untagged', tp || 'General'].join('||');
const tStatus = (p, att) => att === 0 ? ['Not attempted', ''] : p >= 75 ? ['Strong', 'b-green'] : p >= 50 ? ['Average', 'b-amber'] : ['Weak', 'b-red'];

/* first ranked attempt of every student in a test */
function rankedAttempts(testId) { const f = {}; for (const a of allAttempts('test', testId)) { if (a.practice) continue; if (!f[a.uid] || a.at < f[a.uid].at) f[a.uid] = a; } return Object.values(f); }

/* everything the analysis page needs, computed from the test and one attempt */
function anData(t, a) {
  const mc = +t.markCorrect || 4, mw = +t.markWrong || 0, mwn = markWrongNum(t);
  const groups = subjectGroups(t.questions || []);
  const qs = groups.flatMap(g => g.qs);
  const ideal = (+t.duration || 30) * 60 / Math.max(1, qs.length);
  const tq = a.tq || {}, ans = a.answers || {}, hasTime = !!a.tq;
  const peers = rankedAttempts(t.id);
  const rows = qs.map((q, i) => {
    const o = qOutcome(q, ans[q.id]);
    const pc = peers.map(p => qOutcome(q, (p.answers || {})[q.id]));
    const pt = peers.filter(p => p.tq && p.tq[q.id]).map(p => p.tq[q.id]);
    return { q, i, no: qNo(q, i), o, t: tq[q.id] || 0, subj: q.subject || t.subject || '', ch: q.chapter || '', tp: q.topic || '',
      marks: o === 'c' || o === 'b' ? mc : o === 'w' ? -(isNum(q) ? mwn : mw) : 0,
      clsRight: peers.length ? pct(pc.filter(x => x === 'c').length, peers.length) : null, clsTime: pt.length ? pt.reduce((s, x) => s + x, 0) / pt.length : null };
  });
  const sum = list => { const n = list.length, c = list.filter(r => r.o === 'c').length, w = list.filter(r => r.o === 'w').length, s = list.filter(r => r.o === 's').length, b = list.filter(r => r.o === 'b').length; return { n, c, w, s, b, att: c + w, score: list.reduce((x, r) => x + r.marks, 0), max: n * mc, time: list.reduce((x, r) => x + r.t, 0), acc: pct(c, c + w), neg: list.filter(r => r.o === 'w').reduce((x, r) => x - r.marks, 0) }; };
  const subjects = groups.map(g => { const list = rows.filter(r => r.subj === (g.name || t.subject || '')); const st = sum(list);
    const ps = peers.map(p => evaluate(g.qs, p.answers || {}, mc, mw, mwn).score);
    return { name: g.name || t.subject || 'All questions', ...st, clsAvg: ps.length ? ps.reduce((x, y) => x + y, 0) / ps.length : null, top: ps.length ? Math.max(...ps) : null }; });
  const topics = {}; for (const r of rows) { if (r.o === 'b') continue; const k = tKey(r.subj, r.ch, r.tp); (topics[k] = topics[k] || { subj: r.subj, ch: r.ch || 'Untagged', tp: r.tp || 'General', rows: [] }).rows.push(r); }
  const tlist = Object.values(topics).map(x => ({ ...x, ...sum(x.rows), p: pct(x.rows.filter(r => r.o === 'c').length, x.rows.length) }));
  const chapters = {}; for (const x of tlist) { const k = x.subj + '||' + x.ch; (chapters[k] = chapters[k] || { subj: x.subj, ch: x.ch, topics: [], rows: [] }); chapters[k].topics.push(x); chapters[k].rows.push(...x.rows); }
  const clist = Object.values(chapters).map(x => ({ ...x, ...sum(x.rows), p: pct(x.rows.filter(r => r.o === 'c').length, x.rows.length) }));
  /* time behaviour, compared with the time the paper allows per question */
  const B = { fast: [], slowRight: [], rushed: [], stuck: [], sink: [] };
  if (hasTime) for (const r of rows) { if (r.o === 'c') (r.t > ideal * 1.5 ? B.slowRight : B.fast).push(r); else if (r.o === 'w') (r.t < Math.min(40, ideal * 0.35) ? B.rushed : B.stuck).push(r); else if (r.o === 's' && r.t >= Math.min(60, ideal * 0.5)) B.sink.push(r); }
  const total = sum(rows);
  return { t, a, mc, mw, mwn, ideal, rows, subjects, topics: tlist, chapters: clist, B, total, peers, hasTime, tagged: rows.some(r => r.ch) };
}

/* topic record across every test, quiz and practice attempt of one student */
function topicMastery(attempts) {
  const m = {};
  for (const a of attempts || []) {
    let qs = [];
    if (a.kind === 'test') { const t = byId('tests', a.refId); if (!t) continue; qs = (t.questions || []).map(q => ({ ...q, subject: q.subject || t.subject })); }
    else if (a.kind === 'practice') { const st = a.srcTest && byId('tests', a.srcTest); qs = (a.qids || []).map(id => bankById(id) || (st && (st.questions || []).find(q => q.id === id))).filter(Boolean).map(q => ({ ...q, subject: q.subject || 'Mathematics' })); }
    else if (a.kind === 'quiz') { const z = byId('quizzes', a.refId); if (!z) continue; qs = (z.questions || []).map(q => ({ ...q, subject: q.subject || z.subject, chapter: q.chapter || z.chapter, topic: q.topic || z.topic })); }
    for (const q of qs) { if (!q.chapter) continue; const o = qOutcome(q, (a.answers || {})[q.id]); if (o === 'b') continue; const k = tKey(q.subject, q.chapter, q.topic); const x = m[k] = m[k] || { subj: q.subject || '', ch: q.chapter, tp: q.topic || 'General', n: 0, c: 0, w: 0, s: 0 }; x.n++; x[o]++; }
  }
  return Object.values(m).map(x => ({ ...x, p: pct(x.c, x.n) }));
}
const weakOf = list => list.filter(x => x.p < 50).sort((a, b) => a.p - b.p || b.n - a.n);

/* ----- pieces of the page ----- */
function stackBar(c, w, s, b = 0) { const n = c + w + s + b || 1; return `<div class="stack" role="img" aria-label="${c} correct, ${w} wrong, ${s} not answered">${[[c, 'c'], [w, 'w'], [b, 'b'], [s, 's']].map(([v, k]) => v ? `<i style="width:${v / n * 100}%;background:${OUT_COLOR[k]}"></i>` : '').join('')}</div>`; }
function anSubjectCard(s, D) {
  return `<div class="card card-pad an-subj"><div class="flex between"><h4>${h(s.name)}</h4>${D.peers.length > 1 && s.clsAvg != null ? `<span class="small muted">Class avg ${Math.round(s.clsAvg)} · Top ${s.top}</span>` : ''}</div>
    <div class="an-big"><b>${s.score}</b><span>/ ${s.max}</span></div>${stackBar(s.c, s.w, s.s, s.b)}
    <dl class="an-dl"><div><dt>Attempted</dt><dd>${s.att} / ${s.n}</dd></div><div><dt>Correct</dt><dd class="ok">${s.c}</dd></div><div><dt>Wrong</dt><dd class="bad">${s.w}</dd></div><div><dt>Not answered</dt><dd>${s.s}</dd></div><div><dt>Accuracy</dt><dd>${s.att ? s.acc + '%' : '—'}</dd></div><div><dt>Time spent</dt><dd>${D.hasTime ? fmtDur(s.time) : '—'}</dd></div></dl>
    ${s.neg ? `<p class="small muted mt12">Lost ${s.neg} mark${s.neg === 1 ? '' : 's'} to negative marking.</p>` : ''}</div>`;
}
function anTimeChart(D) {
  const rows = D.rows, n = rows.length; if (!n) return '';
  const bw = 15, gap = 4, pl = 46, pr = 12, pt = 16, pb = 40, W = pl + pr + n * (bw + gap), H = 250, ih = H - pt - pb;
  const max = Math.max(D.ideal * 2, ...rows.map(r => r.t), 60); const y = v => pt + ih - Math.min(v, max) / max * ih;
  const ticks = [0, max / 2, max].map(v => `<line class="grid-l" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${fmtDur(v)}</text>`).join('');
  const x = i => pl + i * (bw + gap);
  const bars = rows.map((r, i) => { const hh = Math.max(2, ih * Math.min(r.t, max) / max); return `<g class="an-bar" data-act="an-q" data-i="${r.i}" tabindex="0"><rect x="${x(i)}" y="${pt + ih - hh}" width="${bw}" height="${hh}" rx="3" fill="${OUT_COLOR[r.o]}"/>${r.t > max ? `<text x="${x(i) + bw / 2}" y="${pt - 3}" text-anchor="middle" class="an-over">↑</text>` : ''}<title>Q${r.no} · ${h(r.subj)}${r.ch ? ' · ' + h(r.ch) : ''} — ${fmtDur(r.t)} · ${OUT_LABEL[r.o]}</title></g>`; }).join('');
  let segs = '', start = 0; rows.forEach((r, i) => { if (i === n - 1 || rows[i + 1].subj !== r.subj) { const x0 = x(start), x1 = x(i) + bw; segs += `<line x1="${x0}" x2="${x1}" y1="${H - 24}" y2="${H - 24}" stroke="var(--border-2)" stroke-width="2"/><text x="${(x0 + x1) / 2}" y="${H - 8}" text-anchor="middle" class="an-seg">${h(r.subj || 'Questions')}</text>`; start = i + 1; } });
  const nums = rows.map((r, i) => (i % 5 === 0 ? `<text x="${x(i) + bw / 2}" y="${pt + ih + 13}" text-anchor="middle" class="an-num">${r.no}</text>` : '')).join('');
  return `<div class="an-chart-wrap"><svg class="chart an-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Time spent on each question">${ticks}<line x1="${pl}" x2="${W - pr}" y1="${y(D.ideal)}" y2="${y(D.ideal)}" stroke="#C9A24A" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W - pr}" y="${y(D.ideal) - 5}" text-anchor="end" class="an-ideal">Paper pace ${fmtDur(D.ideal)} per question</text>${bars}${nums}${segs}</svg></div>
    <div class="an-legend">${['c', 'w', 's'].map(k => `<span><i style="background:${OUT_COLOR[k]}"></i>${OUT_LABEL[k]}</span>`).join('')}<span><i class="dash"></i>Paper pace</span><span class="muted">Click a bar to see that question.</span></div>`;
}
const qChips = list => list.length ? `<div class="flex wrap" style="gap:6px">${list.map(r => `<button class="qchip ${r.o}" data-act="an-q" data-i="${r.i}" title="${h(r.subj)} · ${fmtDur(r.t)}">Q${r.no} <small>${fmtDur(r.t)}</small></button>`).join('')}</div>` : '<p class="small muted">None</p>';
function anBuckets(D) {
  const B = D.B; const lost = [...B.stuck, ...B.rushed, ...B.sink].reduce((s, r) => s + r.t, 0);
  const box = (cls, title, sub, list) => `<div class="an-bucket ${cls}"><div class="flex between"><b>${title}</b><span class="badge">${list.length}</span></div><p class="small muted mt8">${sub}</p><div class="mt12">${qChips(list)}</div></div>`;
  return `<div class="grid g2 mt16 an-buckets">${box('bad', 'Spent time and still got it wrong', 'Usually a concept gap — revise the topic, then redo the question.', B.stuck)}${box('warn', 'Answered fast and got it wrong', `Under ${fmtDur(Math.min(40, D.ideal * 0.35))} each — likely careless or a guess. Read slowly, check units and signs.`, B.rushed)}${box('warn', 'Spent time, then left it', 'Time that earned nothing. Decide sooner to skip and come back later.', B.sink)}${box('ok', 'Correct but slow', `Over ${fmtDur(D.ideal * 1.5)} each. You know these — practise them for speed.`, B.slowRight)}</div>
    ${lost ? `<p class="mt16"><b>${fmtDur(lost)}</b> <span class="muted">went into questions that earned no marks — ${pct(lost, D.total.time)}% of your time.</span></p>` : ''}`;
}
function anTopicTable(D) {
  if (!D.tagged) return `<div class="notice info">${icon('info', 18)}<div>Chapter-wise analysis appears once the questions of this test are tagged with chapters and sub-topics.</div></div>`;
  const subs = uniq(D.chapters.map(c => c.subj));
  return subs.map(sj => `<h4 class="mt24 mb12">${h(sj || 'Questions')}</h4><div class="table-wrap"><table class="t an-topics"><thead><tr><th>Chapter / sub-topic</th><th>Qs</th><th>✓</th><th>✗</th><th>—</th><th style="min-width:130px">Score</th>${D.hasTime ? '<th>Avg time</th>' : ''}<th>Status</th></tr></thead><tbody>
    ${D.chapters.filter(c => c.subj === sj).sort((a, b) => a.p - b.p).map(c => { const [lab, cls] = tStatus(c.p, c.att); return `<tr class="an-ch"><td><b>${h(c.ch)}</b></td><td>${c.n}</td><td>${c.c}</td><td>${c.w}</td><td>${c.s}</td><td><div class="acc"><i style="width:${c.p}%" class="${cls}"></i></div><span class="small">${c.p}%</span></td>${D.hasTime ? `<td>${fmtDur(c.time / c.n)}</td>` : ''}<td><span class="badge ${cls}">${lab}</span></td></tr>` +
      c.topics.sort((a, b) => a.p - b.p).map(x => { const [l2, c2] = tStatus(x.p, x.att); return `<tr class="an-tp"><td>${h(x.tp)} <span class="muted small">· Q${x.rows.map(r => r.no).join(', Q')}</span></td><td>${x.n}</td><td>${x.c}</td><td>${x.w}</td><td>${x.s}</td><td><span class="small">${x.p}%</span></td>${D.hasTime ? `<td>${fmtDur(x.time / x.n)}</td>` : ''}<td><span class="badge ${c2}">${l2}</span></td></tr>`; }).join(''); }).join('')}</tbody></table></div>`).join('');
}
function anInsights(D) {
  const out = []; const S2 = D.subjects.filter(s => s.att);
  if (D.subjects.length > 1 && S2.length) { const best = S2.slice().sort((a, b) => b.score / b.max - a.score / a.max)[0], worst = D.subjects.slice().sort((a, b) => a.score / a.max - b.score / b.max)[0]; if (best.name !== worst.name) out.push(`Your strongest subject in this test was <b>${h(best.name)}</b> (${best.score}/${best.max}); <b>${h(worst.name)}</b> needs the most work (${worst.score}/${worst.max}).`); }
  if (D.total.neg) out.push(`Negative marking cost you <b>${D.total.neg} marks</b> (${D.total.w} wrong answer${D.total.w === 1 ? '' : 's'}). Without them your score would be ${D.total.score + D.total.neg}.`);
  if (D.hasTime && D.B.rushed.length >= 2) out.push(`<b>${D.B.rushed.length} questions</b> were answered very quickly and were wrong. Slowing down on these is the quickest way to gain marks.`);
  if (D.total.s) out.push(`You left <b>${D.total.s} question${D.total.s === 1 ? '' : 's'}</b> unanswered${D.peers.length > 2 ? `; on average the class got ${Math.round(D.rows.filter(r => r.o === 's' && r.clsRight != null).reduce((x, r) => x + r.clsRight, 0) / Math.max(1, D.rows.filter(r => r.o === 's').length))}% of these right` : ''}.`);
  const weak = D.topics.filter(x => x.p < 50 && x.ch !== 'Untagged'); if (weak.length) out.push(`Weak sub-topics in this test: ${weak.slice(0, 5).map(x => `<b>${h(x.tp)}</b>`).join(', ')}${weak.length > 5 ? ` and ${weak.length - 5} more` : ''}.`);
  return out.length ? `<ul class="insights">${out.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
}
function weakCard(list, scope, title, sub) {
  if (!list.length) return '';
  return `<div class="card card-pad an-weak"><div class="flex between wrap"><div><h3 style="font-size:18px">${title}</h3><p class="muted small mt8">${sub}</p></div><button class="btn btn-gold" data-act="an-practice" data-scope="${scope}">${icon('sparkle', 16)} Practise my weak topics</button></div>
    <div class="weak-list mt16">${list.slice(0, 10).map(x => `<div class="weak-item"><div class="grow"><b>${h(x.tp)}</b><span class="muted small">${h(x.subj)} · ${h(x.ch)}</span></div><span class="small">${x.c}/${x.n} right</span><span class="badge b-red">${x.p}%</span></div>`).join('')}</div></div>`;
}

/* full analysis page for a test attempt; who = { uid, name } when the teacher views a student */
/* ===== full test report: overview, score potential, attempt types, time quality, difficulty, journey, question table ===== */
const DIFF_NAME = d => { d = String(d || '').toLowerCase(); return /^(e|easy)/.test(d) ? 'Easy' : /^(m|med)/.test(d) ? 'Moderate' : /^(t|h|d)/.test(d) ? 'Tough' : ''; };
function rptRows(D) {
  const a = D.a, allot = D.ideal, mk = new Set(a.mk || []);
  return D.rows.filter(r => r.o !== 'b').map(r => {
    const visited = a.vis ? !!a.vis[r.q.id] : (D.hasTime ? r.t > 0 : true);
    const marked = mk.has(r.q.id), att = r.o === 'c' || r.o === 'w';
    const status = att ? (marked ? 'Answered & Marked' : 'Answered') : !visited ? 'Not Visited' : marked ? 'Marked for Review' : 'Not Answered';
    let ev = '';
    if (D.hasTime) { if (r.o === 'c' && r.t <= allot) ev = 'Perfect'; else if (r.o === 'w' && r.t < Math.min(40, allot * 0.35)) ev = 'Wasted'; else if (att && r.t > allot) ev = 'Overtime'; else if (r.o === 's' && r.t > allot) ev = 'Confused'; }
    const pen = isNum(r.q) ? D.mwn : D.mw;
    return { ...r, visited, marked, status, ev, visits: a.vis ? (a.vis[r.q.id] || 0) : null, difficulty: DIFF_NAME(r.q.difficulty), painful: r.o !== 'c' && D.hasTime && r.t > allot * 2, sec: isNum(r.q) ? 'Numerical' : 'Single correct', lossIfWrong: D.mc + pen };
  });
}
const rptBySubj = (D, R) => D.subjects.map(s => ({ s, list: R.filter(r => r.subj === s.name || (D.subjects.length === 1)) }));
function rptOverview(D, R) {
  const t = D.total, a = D.a; const lost = R.filter(r => r.o === 'w').reduce((x, r) => x + r.lossIfWrong - D.mc, 0);
  const positive = R.filter(r => r.o === 'c').length * D.mc, nv = R.filter(r => !r.visited).length;
  const kp = (v, l) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
  const rows = [{ name: 'Overall', s: t, nv }, ...D.subjects.map(s => ({ name: s.name, s, nv: R.filter(r => r.subj === s.name && !r.visited).length }))];
  return `<section id="an-over" class="mt32"><h3 class="mb16">Overview</h3>
    <div class="kpis kpis-5">${kp(`${t.att} / ${t.n}`, 'Questions attempted')}${kp(t.att ? t.acc + '%' : '—', 'Accuracy')}${kp(`${positive} / ${t.max}`, 'Positive score')}${kp(`${lost}`, 'Marks lost')}${kp(fmtDur(a.time), 'Time taken')}</div>
    <div class="card mt16"><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Subject</th><th>Score</th><th>Correct</th><th>Wrong</th><th>Not answered</th><th>Not visited</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${h(x.name)}</b></td><td><b>${x.s.score}</b> / ${x.s.max}</td><td class="ok">${x.s.c}</td><td class="bad">${x.s.w}</td><td>${Math.max(0, x.s.s - x.nv)}</td><td>${D.hasTime || a.vis ? x.nv : '—'}</td></tr>`).join('')}</tbody></table></div></div></section>`;
}
function rptPotential(D, R) {
  const wrongBy = list => list.filter(r => r.o === 'w').reduce((x, r) => x + r.lossIfWrong, 0);
  if (!R.some(r => r.o === 'w')) return `<section id="an-pot" class="mt32"><h3 class="mb16">Score potential</h3><div class="notice ok">${icon('check', 18)}<div>No wrong answers in this attempt, so there is no score lost to errors. Your remaining gains come from the questions you left unanswered.</div></div></section>`;
  const subs = D.subjects.map(s => ({ n: s.name, sc: s.score, mx: s.max, gain: wrongBy(R.filter(r => r.subj === s.name || D.subjects.length === 1)) }));
  const tot = { n: 'Overall', sc: D.total.score, mx: D.total.max, gain: wrongBy(R) };
  const steps = [0, 25, 50, 75, 100];
  const bars = steps.map(p => { const v = Math.round(tot.sc + tot.gain * p / 100); return `<div class="pot-bar"><div class="pot-col"><i style="height:${Math.max(4, v / Math.max(1, tot.sc + tot.gain) * 100)}%"></i></div><b>${v}</b><small>${p ? p + '% fewer errors' : 'Actual'}</small></div>`; }).join('');
  return `<section id="an-pot" class="mt32"><h3 class="mb16">Score potential</h3><div class="card card-pad"><p class="muted small mb16">What your score would be if some of your wrong answers had been right — this includes the negative marks you lost.</p><div class="pot-bars">${bars}</div>
    <div class="table-wrap mt16" style="border:0"><table class="t"><thead><tr><th>Fewer errors</th>${subs.map(s => `<th>${h(s.n)}</th>`).join('')}${subs.length > 1 ? '<th>Overall</th>' : ''}</tr></thead><tbody>${steps.map(p => `<tr><td>${p ? p + '%' : 'Actual score'}</td>${subs.map(s => `<td>${Math.round(s.sc + s.gain * p / 100)} / ${s.mx}</td>`).join('')}${subs.length > 1 ? `<td><b>${Math.round(tot.sc + tot.gain * p / 100)} / ${tot.mx}</b></td>` : ''}</tr>`).join('')}</tbody></table></div></div></section>`;
}
function rptAttempt(D, R) {
  if (!D.hasTime) return '';
  const cnt = (list, k) => list.filter(r => r.ev === k).length; const defs = [['Perfect', 'ok', 'Correct, and solved within the time the paper allows per question.'], ['Wasted', 'bad', 'Wrong, and answered very quickly — a rushed guess.'], ['Overtime', 'warn', 'Answered, but took more than the allotted time.'], ['Confused', 'bad', 'Left unanswered after spending more than the allotted time.']];
  const rows = [{ name: 'Overall', list: R }, ...D.subjects.map(s => ({ name: s.name, list: R.filter(r => r.subj === s.name) }))];
  return `<section id="an-att" class="mt32"><h3 class="mb16">Attempt analysis</h3><div class="grid g4">${defs.map(([k, c, d]) => `<div class="card card-pad"><div class="flex between"><b>${k}</b><span class="badge ${c === 'ok' ? 'b-green' : c === 'bad' ? 'b-red' : 'b-amber'}">${cnt(R, k)}</span></div><p class="small muted mt8">${d}</p></div>`).join('')}</div>
    <p class="small muted mt12">Allotted time per question for this paper: <b>${fmtDur(D.ideal)}</b> (paper length ÷ number of questions).</p>
    <div class="card mt16"><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Subject</th>${defs.map(d => `<th>${d[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr><td><b>${h(x.name)}</b></td>${defs.map(d => `<td>${cnt(x.list, d[0])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div></section>`;
}
function rptTime(D, R) {
  if (!D.hasTime) return '';
  const a = D.a, dur = (+D.t.duration || 180), step = 30; const wins = []; for (let m = 0; m < dur; m += step) wins.push([m, Math.min(dur, m + step)]);
  const hasTa = !!a.ta;
  const jr = hasTa ? wins.map(([x, y]) => { const l = R.filter(r => (r.o === 'c' || r.o === 'w') && a.ta[r.q.id] != null && a.ta[r.q.id] >= x * 60 && (a.ta[r.q.id] < y * 60 || y === dur)); const c = l.filter(r => r.o === 'c').length; return { x, y, c, w: l.length - c, n: l.length }; }) : [];
  const rowsT = [{ name: 'Overall', list: R }, ...D.subjects.map(s => ({ name: s.name, list: R.filter(r => r.subj === s.name) }))];
  const tm = (list, o) => list.filter(r => r.o === o).reduce((x, r) => x + r.t, 0);
  const o = rowsT[0]; const tc = tm(o.list, 'c'), tw = tm(o.list, 'w'), ts = tm(o.list, 's'), tt = tc + tw + ts || 1;
  return `<section id="an-qtime" class="mt32"><h3 class="mb16">Time breakdown</h3>
    <div class="card"><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Subject</th><th>Time spent</th><th>Attempted</th><th>Accuracy</th></tr></thead><tbody>${rowsT.map(x => { const at = x.list.filter(r => r.o === 'c' || r.o === 'w'); return `<tr><td><b>${h(x.name)}</b></td><td>${fmtDur(x.list.reduce((s, r) => s + r.t, 0))}</td><td>${at.length} / ${x.list.length}</td><td>${at.length ? pct(at.filter(r => r.o === 'c').length, at.length) + '%' : '—'}</td></tr>`; }).join('')}</tbody></table></div></div>
    ${hasTa ? `<div class="card mt16"><div class="card-hd"><h3>Time journey</h3></div><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Window</th><th>Correct</th><th>Incorrect</th><th>Total</th><th>Accuracy</th></tr></thead><tbody>${jr.map(w => `<tr><td>${w.x}–${w.y} min</td><td class="ok">${w.c}</td><td class="bad">${w.w}</td><td>${w.n}</td><td>${w.n ? pct(w.c, w.n) + '%' : '—'}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
    <div class="card card-pad mt16"><h4 class="mb12">Quality of time spent</h4>${stackBar(Math.round(tc), Math.round(tw), Math.round(ts))}<div class="flex wrap mt12" style="gap:18px"><span class="small"><i class="ldot" style="background:${OUT_COLOR.c}"></i> On correct answers <b>${fmtDur(tc)}</b> (${pct(tc, tt)}%)</span><span class="small"><i class="ldot" style="background:${OUT_COLOR.w}"></i> On wrong answers <b>${fmtDur(tw)}</b> (${pct(tw, tt)}%)</span><span class="small"><i class="ldot" style="background:${OUT_COLOR.s}"></i> On unanswered <b>${fmtDur(ts)}</b> (${pct(ts, tt)}%)</span></div>
      <div class="table-wrap mt16" style="border:0"><table class="t"><thead><tr><th>Subject</th><th>Correct</th><th>Incorrect</th><th>Unanswered</th></tr></thead><tbody>${rowsT.slice(1).map(x => `<tr><td><b>${h(x.name)}</b></td><td>${fmtDur(tm(x.list, 'c'))}</td><td>${fmtDur(tm(x.list, 'w'))}</td><td>${fmtDur(tm(x.list, 's'))}</td></tr>`).join('')}</tbody></table></div></div></section>`;
}
function rptDifficulty(D, R) {
  if (!R.some(r => r.difficulty)) return '';
  const lv = ['Easy', 'Moderate', 'Tough']; const blk = (name, list) => `<tr class="grp"><td colspan="5"><b>${h(name)}</b></td></tr>${lv.map(d => { const l = list.filter(r => r.difficulty === d); if (!l.length) return ''; const c = l.filter(r => r.o === 'c').length, w = l.filter(r => r.o === 'w').length; return `<tr><td>${d}</td><td class="ok">${c} / ${l.length}</td><td class="bad">${w} / ${l.length}</td><td>${l.length - c - w} / ${l.length}</td><td>${pct(c, l.length)}%</td></tr>`; }).join('')}`;
  return `<section id="an-diff" class="mt32"><h3 class="mb16">Difficulty analysis</h3><p class="muted small mb12">Get the easy and moderate questions right first — they decide most of your score.</p><div class="card"><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Difficulty</th><th>Correct</th><th>Wrong</th><th>Not attempted</th><th>Accuracy</th></tr></thead><tbody>${blk('Overall', R)}${D.subjects.length > 1 ? D.subjects.map(s => blk(s.name, R.filter(r => r.subj === s.name))).join('') : ''}</tbody></table></div></div></section>`;
}
function rptGrid(D, R) {
  const cls = r => r.o === 'c' ? 'c' : r.o === 'w' ? 'w' : !r.visited ? 'nv' : 'na';
  const grp = (title, list) => list.length ? `<div class="mt12"><small class="muted">${title}</small><div class="flex wrap mt8" style="gap:6px">${list.map(r => `<button class="qchip ${cls(r)} ${r.marked ? 'mk' : ''} ${r.painful ? 'pn' : ''}" data-act="an-q" data-i="${r.i}" title="${h(r.status)}${D.hasTime ? ' · ' + fmtDur(r.t) : ''}${r.visits ? ' · opened ' + r.visits + '×' : ''}">${r.no}${r.visits > 1 ? `<small>×${r.visits}</small>` : ''}</button>`).join('')}</div></div>` : '';
  return `<section id="an-grid" class="mt32"><h3 class="mb16">Question by question</h3><div class="flex wrap mb12" style="gap:14px"><span class="small"><i class="ldot" style="background:${OUT_COLOR.c}"></i> Correct</span><span class="small"><i class="ldot" style="background:${OUT_COLOR.w}"></i> Wrong</span><span class="small"><i class="ldot" style="background:var(--border-2)"></i> Not answered</span><span class="small"><i class="ldot" style="background:var(--surface);border:1.5px dashed var(--muted)"></i> Not visited</span><span class="small"><i class="ldot" style="background:#7c4dff"></i> Marked for review</span><span class="small"><i class="ldot" style="background:#ff8a00"></i> Painful (over twice the allotted time, not correct)</span></div>
    <div class="card card-pad">${D.subjects.map(s => { const l = R.filter(r => r.subj === s.name || D.subjects.length === 1); return `<h4 class="${s === D.subjects[0] ? '' : 'mt24'}">${h(s.name)}</h4>${grp('Single correct', l.filter(r => !isNum(r.q)))}${grp('Numerical', l.filter(r => isNum(r.q)))}`; }).join('')}<p class="small muted mt16">The small ×N on a question is how many times you opened it.</p></div></section>`;
}
function rptTable(D, R) {
  const evc = { Perfect: 'b-green', Wasted: 'b-red', Overtime: 'b-amber', Confused: 'b-red' };
  return `<section id="an-all" class="mt32"><h3 class="mb16">Complete overview</h3><div class="card"><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Q</th><th>Subject</th><th>Chapter › topic</th>${R.some(r => r.difficulty) ? '<th>Difficulty</th>' : ''}<th>Time</th><th>Status</th><th>Result</th>${D.hasTime ? '<th>Evaluation</th>' : ''}</tr></thead><tbody>${R.map(r => `<tr><td><button class="link" data-act="an-q" data-i="${r.i}">${r.no}</button></td><td class="small">${h(r.subj)}</td><td class="small">${h(r.ch || '—')}${r.tp ? ' › ' + h(r.tp) : ''}</td>${R.some(x => x.difficulty) ? `<td class="small">${r.difficulty || '—'}</td>` : ''}<td style="white-space:nowrap">${D.hasTime ? fmtDur(r.t) : '—'}</td><td class="small">${r.status}</td><td>${r.o === 'c' ? '<span class="badge b-green">Correct</span>' : r.o === 'w' ? '<span class="badge b-red">Wrong</span>' : '<span class="muted">—</span>'}</td>${D.hasTime ? `<td>${r.ev ? `<span class="badge ${evc[r.ev]}">${r.ev}</span>` : '<span class="muted">—</span>'}</td>` : ''}</tr>`).join('')}</tbody></table></div></div></section>`;
}
function anReport(D) { const R = rptRows(D); return rptOverview(D, R) + rptPotential(D, R) + rptAttempt(D, R) + rptTime(D, R) + rptDifficulty(D, R) + rptGrid(D, R) + rptTable(D, R); }

function anPage(t, a, who) {
  const D = anData(t, a); const me = !who; const uid = who ? who.uid : S.uid;
  const rk = !a.practice ? rankFor(t.id, uid) : null;
  AN.weak = D.topics.filter(x => x.p < 50 && x.ch !== 'Untagged').sort((x, y) => x.p - y.p); AN.srcTest = t.id;
  const all = me ? topicMastery(myAttempts()) : []; AN.weakAll = weakOf(all.filter(x => x.n >= 2));
  const testsDone = me ? myAttempts('test').filter(x => byId('tests', x.refId)).length : 0;
  const extra = `<div class="flex wrap mt16">${rk ? `<span class="badge b-gold">${icon('trophy', 12)} Rank ${rk.rank} of ${rk.of}</span><span class="badge b-royal">Percentile ${rk.percentile}</span>${rk.of > 1 ? `<span class="badge">Class average ${rk.avg.toFixed(1)} · Topper ${rk.topper.score}</span>` : ''}` : a.practice ? '<span class="badge">Practice attempt — not ranked</span>' : ''}</div>`;
  const nav = [['an-over', 'Overview'], ['an-pot', 'Score potential'], ['an-att', 'Attempts'], ['an-qtime', 'Time'], ['an-grid', 'Questions'], ['an-sub', 'Subjects'], ['an-top', 'Chapters'], ['an-sol', 'Solutions']];
  const tlist = D.rows.slice().sort((x, y) => y.t - x.t).slice(0, 8);
  const sol = reviewList(D.rows.map(r => r.q), a.answers || {}, 'test', t.id, (q, i) => { const r = D.rows[i]; return `<div class="an-meta">${r.subj ? `<span>${h(r.subj)}</span>` : ''}${r.ch ? `<span>${h(r.ch)}${r.tp ? ' › ' + h(r.tp) : ''}</span>` : ''}${D.hasTime ? `<span>${icon('clock', 12)} ${who ? 'Time' : 'Your time'}: <b>${fmtDur(r.t)}</b></span>` : ''}${r.clsRight != null && D.peers.length > 1 ? `<span>Class: <b>${r.clsRight}%</b> right${r.clsTime ? ` · avg ${fmtDur(r.clsTime)}` : ''}</span>` : ''}<span>Marks: <b class="${r.marks > 0 ? 'ok' : r.marks < 0 ? 'bad' : ''}">${r.marks > 0 ? '+' : ''}${r.marks}</b></span></div>`; });
  return pageHead((who ? h(who.name) + ' — ' : '') + 'Analysis: ' + t.title, fmtDT(a.at), who ? [['Admin', 'admin'], ['Test analysis', 'admin-analysis'], [who.name]] : [['Results', 'results'], ['Analysis']]) + `<div class="container page-body"><div class="an-page">
    ${resultHero(a, 'Score', extra)}
    <nav class="an-nav" aria-label="Analysis sections">${nav.map(([id, l]) => `<button data-act="an-go" data-id="${id}">${l}</button>`).join('')}</nav>
    ${anInsights(D) ? `<div class="card card-pad mt24"><h3 style="font-size:18px">Key takeaways</h3>${anInsights(D)}</div>` : ''}
    ${anReport(D)}
    <section id="an-sub" class="mt32"><h3 class="mb16">Subject-wise performance</h3><div class="grid ${D.subjects.length >= 3 ? 'g3' : D.subjects.length === 2 ? 'g2' : ''}">${D.subjects.map(s => anSubjectCard(s, D)).join('')}</div></section>
    <section id="an-time" class="mt32"><h3 class="mb16">Time analysis</h3>${D.hasTime ? `
      <div class="grid g4">${[['clock', fmtDur(a.time), 'Total time used', `of ${t.duration} min`], ['target', fmtDur(D.total.att ? D.rows.filter(r => r.o === 'c' || r.o === 'w').reduce((s, r) => s + r.t, 0) / D.total.att : 0), 'Avg per attempted question', 'Paper pace ' + fmtDur(D.ideal)], ['x', fmtDur(D.rows.filter(r => r.o === 'w').reduce((s, r) => s + r.t, 0)), 'Time on wrong answers', D.total.w + ' questions'], ['alert', fmtDur(D.rows.filter(r => r.o === 's').reduce((s, r) => s + r.t, 0)), 'Time on unanswered', D.total.s + ' questions']].map(([ic, v, l, s2]) => `<div class="card mini-stat"><div class="ic" style="background:var(--royal-50);color:var(--royal)">${icon(ic, 20)}</div><div><b>${v}</b><span>${l}</span><div class="small muted">${s2}</div></div></div>`).join('')}</div>
      <div class="card card-pad mt16"><h4 class="mb12">Time on each question</h4>${anTimeChart(D)}</div>
      ${anBuckets(D)}
      <div class="card mt16"><div class="card-hd"><h3>Where your time went</h3></div><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Question</th><th>Chapter</th><th>Your time</th>${D.peers.length > 1 ? '<th>Class avg</th>' : ''}<th>Result</th></tr></thead><tbody>${tlist.map(r => `<tr><td><button class="link" data-act="an-q" data-i="${r.i}">Q${r.no}</button> <span class="muted small">${h(r.subj)}</span></td><td class="small">${h(r.ch || '—')}${r.tp ? ' › ' + h(r.tp) : ''}</td><td><b>${fmtDur(r.t)}</b></td>${D.peers.length > 1 ? `<td>${r.clsTime ? fmtDur(r.clsTime) : '—'}</td>` : ''}<td><span class="badge ${r.o === 'c' ? 'b-green' : r.o === 'w' ? 'b-red' : ''}">${OUT_LABEL[r.o]}</span></td></tr>`).join('')}</tbody></table></div></div>`
      : `<div class="notice info">${icon('info', 18)}<div>Time per question was not recorded for this attempt. It is recorded for every test you take from now on.</div></div>`}</section>
    <section id="an-top" class="mt32"><h3 class="mb16">Chapters & sub-topics</h3>
      ${me ? weakCard(AN.weak, 'test', 'Weak topics in this test', 'Sub-topics where you scored under 50%. Practise them now with fresh questions and the ones you missed.') : ''}
      ${anTopicTable(D)}
      ${me && testsDone > 1 && AN.weakAll.length ? `<div class="mt24">${weakCard(AN.weakAll, 'all', 'Your weak topics across all tests', `Based on every test, quiz and practice set you have taken (${testsDone} tests). Only sub-topics you have seen at least twice are counted.`)}</div>` : ''}</section>
    <section id="an-sol" class="mt32"><h3>Detailed solutions</h3>${sol}</section>
  </div></div>`;
}

/* ----- weak-topic practice: fresh bank questions plus the ones missed in the test ----- */
function weakPractice(scope) {
  const list = scope === 'all' ? AN.weakAll : AN.weak; if (!list.length) return toast('No weak topics to practise — well done!', 'info');
  ensureBank(); if (!S.loaded.bank) return toast('Loading the question bank — try again in a moment.', 'info');
  const t = byId('tests', AN.srcTest); const mine = t && myAttempts('test', t.id).slice(-1)[0];
  const used = new Set(); const pools = list.slice(0, 8).map(w => {
    const bank = S.bank.filter(q => !isNum(q) && (q.options || []).length >= 2 && qSubj(q) === (w.subj || 'Mathematics') && qCh(q) === w.ch);
    const exact = shuffle(bank.filter(q => qTp(q) === w.tp)), rest = shuffle(bank.filter(q => qTp(q) !== w.tp));
    const missed = t && mine ? (t.questions || []).filter(q => (q.chapter || 'Untagged') === w.ch && (q.topic || 'General') === w.tp && (q.subject || '') === w.subj && qOutcome(q, (mine.answers || {})[q.id]) !== 'c' && !q.dropped) : [];
    return [...exact, ...missed, ...rest];
  });
  const picked = []; let added = true;
  while (picked.length < 15 && added) { added = false; for (const p of pools) { const q = p.find(x => !used.has(x.id)); if (q && picked.length < 15) { used.add(q.id); picked.push(q); added = true; } } }
  if (!picked.length) return toast('There are no practice questions for these topics yet. Ask your teacher to add some to the question bank.', 'err');
  const subs = uniq(picked.map(q => q.subject || qSubj(q)));
  QuizEngine.start('practice', { id: 'practice', title: `Weak-topic practice · ${list.length <= 2 ? list.map(x => x.tp).join(' & ') : list.length + ' sub-topics'}`, kind: 'Practice', subject: subs.length === 1 ? subs[0] : 'Mixed', chapter: 'Weak topics', difficulty: 'Moderate', duration: Math.max(5, Math.round(picked.length * 2.4)), randomize: true, ...(t ? { srcTest: t.id } : {}), questions: picked.map(q => ({ id: q.id, ...qCopy(q), ...(isNum(q) ? { type: 'num', num: q.num, options: [], answer: [] } : {}), subject: q.subject || qSubj(q), chapter: q.chapter, topic: q.topic })) });
}

/* ----- teacher view ----- */
AdminSec.analysis = () => {
  const tests = S.data.tests.filter(t => rankedAttempts(t.id).length).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  if (!tests.length) return adminHead('Test analysis', 'How the class did, question by question') + emptyState('chart', 'No test attempts yet', 'Once students take a test, its class-wide analysis appears here.');
  const t = tests.find(x => x.id === AN.adminTest) || tests[0];
  const groups = subjectGroups(t.questions || []); const qs = groups.flatMap(g => g.qs);
  const mc = +t.markCorrect || 4, mw = +t.markWrong || 0, mwn = markWrongNum(t);
  const att = rankedAttempts(t.id).sort((a, b) => b.score - a.score || a.time - b.time);
  const avg = att.reduce((s, a) => s + a.score, 0) / att.length;
  const qrows = qs.map((q, i) => { const os = att.map(a => qOutcome(q, (a.answers || {})[q.id])); const ts = att.filter(a => a.tq && a.tq[q.id]).map(a => a.tq[q.id]); return { q, i, no: qNo(q, i), c: pct(os.filter(o => o === 'c').length, att.length), w: pct(os.filter(o => o === 'w').length, att.length), s: pct(os.filter(o => o === 's').length, att.length), t: ts.length ? ts.reduce((x, y) => x + y, 0) / ts.length : 0 }; });
  const sorted = AN.qSort === 'hard' ? qrows.slice().sort((a, b) => a.c - b.c) : AN.qSort === 'time' ? qrows.slice().sort((a, b) => b.t - a.t) : qrows;
  const tp = {}; for (const a of att) for (const q of qs) { if (!q.chapter || q.dropped) continue; const k = tKey(q.subject, q.chapter, q.topic); const x = tp[k] = tp[k] || { subj: q.subject || '', ch: q.chapter, tp: q.topic || 'General', n: 0, c: 0 }; x.n++; if (qOutcome(q, (a.answers || {})[q.id]) === 'c') x.c++; }
  const tl = Object.values(tp).map(x => ({ ...x, p: pct(x.c, x.n) })).sort((a, b) => a.p - b.p);
  return adminHead('Test analysis', 'How the class did, question by question', `<select class="select" style="width:auto" data-act-change="an-test">${tests.map(x => `<option value="${h(x.id)}" ${x.id === t.id ? 'selected' : ''}>${h(x.title)}</option>`).join('')}</select>`) +
    `<div class="grid g4">${[['users', att.length, 'Students attempted'], ['target', avg.toFixed(1) + ' / ' + qs.length * mc, 'Class average'], ['trophy', att[0].score, 'Highest score · ' + (att[0].name || 'Student')], ['clock', fmtDur(att.reduce((s, a) => s + (a.time || 0), 0) / att.length), 'Average time used']].map(([ic, n, l]) => `<div class="card mini-stat"><div class="ic" style="background:var(--royal-50);color:var(--royal)">${icon(ic, 22)}</div><div><b>${n}</b><span>${h(l)}</span></div></div>`).join('')}</div>
    ${groups.length > 1 ? `<div class="grid g3 mt24">${groups.map(g => { const sc = att.map(a => evaluate(g.qs, a.answers || {}, mc, mw, mwn)); return `<div class="card card-pad"><h4>${h(g.name)}</h4><div class="an-big"><b>${(sc.reduce((s, e) => s + e.score, 0) / sc.length).toFixed(1)}</b><span>/ ${g.qs.length * mc} class average</span></div><p class="small muted">Accuracy ${pct(sc.reduce((s, e) => s + e.correct, 0), sc.reduce((s, e) => s + e.correct + e.wrong, 0))}% · Top ${Math.max(...sc.map(e => e.score))}</p></div>`; }).join('')}</div>` : ''}
    <div class="grid mt24"><div class="card"><div class="card-hd"><h3>${icon('alert', 17)} Class weak topics</h3></div>${tl.length ? `<div class="weak-list card-pad" style="padding-top:0">${tl.slice(0, 10).map(x => `<div class="weak-item"><div class="grow"><b>${h(x.tp)}</b><span class="muted small">${h(x.subj)} · ${h(x.ch)}</span></div><span class="badge ${tStatus(x.p)[1]}">${x.p}%</span></div>`).join('')}</div>` : '<p class="muted small card-pad">Tag questions with chapters to see topic analysis.</p>'}</div>
      <div class="card"><div class="card-hd"><h3>${icon('users', 17)} Students</h3></div><div class="table-wrap" style="border:0;border-radius:0;max-height:440px;overflow:auto"><table class="t"><thead><tr><th>#</th><th>Student</th><th>Score</th>${groups.length > 1 ? groups.map(g => `<th>${h(g.name.slice(0, 4))}</th>`).join('') : ''}<th>Time</th><th></th></tr></thead><tbody>${att.map((a, i) => `<tr><td>${i + 1}</td><td>${h(a.name || 'Student')}</td><td><b>${a.score}</b></td>${groups.length > 1 ? groups.map(g => `<td>${evaluate(g.qs, a.answers || {}, mc, mw, mwn).score}</td>`).join('') : ''}<td class="muted" style="white-space:nowrap">${fmtDur(a.time)}</td><td><a class="btn btn-sm btn-soft" href="#analysis-${h(a.uid)}~${h(a.id)}">Analysis</a></td></tr>`).join('')}</tbody></table></div></div></div>
    <div class="card mt24"><div class="card-hd"><h3>Question-wise analysis</h3><div class="flex">${[['no', 'Paper order'], ['hard', 'Hardest first'], ['time', 'Slowest first']].map(([k, l]) => `<button class="chip ${AN.qSort === k ? 'active' : ''}" data-act="an-sort" data-k="${k}">${l}</button>`).join('')}</div></div><div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Q</th><th>Subject</th><th>Chapter › sub-topic</th><th>Answer</th><th style="min-width:160px">Correct / wrong / left</th><th>Avg time</th></tr></thead><tbody>
      ${sorted.map(r => `<tr><td><b>Q${r.no}</b></td><td class="small">${h(r.q.subject || '')}</td><td class="small">${h(r.q.chapter || '—')}${r.q.topic ? ' › ' + h(r.q.topic) : ''}</td><td>${r.q.dropped ? 'Dropped' : h(fmtAns(r.q))}</td><td><div class="flex" style="gap:8px">${stackBar(r.c, r.w, r.s)}<span class="small" style="white-space:nowrap">${r.c}% · ${r.w}% · ${r.s}%</span></div></td><td>${r.t ? fmtDur(r.t) : '—'}</td></tr>`).join('')}</tbody></table></div></div>`;
};
Pages.analysis = arg => {
  const [uid, aid] = String(arg || '').split('~');
  if (!S.isAdmin && uid !== S.uid) return pageHead('Analysis', '', [['Analysis']]) + `<div class="container page-body">${emptyState('lock', 'Not available', 'You can only open your own test analysis.', '<a href="#results" class="btn btn-primary">My results</a>')}</div>`;
  const r = S.results.find(x => x.id === uid); const a = r && (r.attempts || []).find(x => x.id === aid); const t = a && byId('tests', a.refId);
  if (!a || !t) return notFound('Analysis');
  return anPage(t, a, uid === S.uid ? null : { uid, name: r.name || 'Student' });
};
const AN_ACT = {
  'an-q': el => { const c = document.getElementById('rq-' + el.dataset.i); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1600); } },
  'an-go': el => document.getElementById(el.dataset.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  'an-practice': el => weakPractice(el.dataset.scope),
  'an-sort': el => { AN.qSort = el.dataset.k; App.render(); },
};
