/* ===== Quizzes, tests, series, assignments, results ===== */
const QZ = { run: null };
const EX = { run: null };
const KEYS = 'ABCDEFGH';
/* Part Test syllabus (chapters covered by each part test) */
const PART_SYLLABUS = [
  ['Units & Dimensions · Maths in Physics · Motion 1D · Motion 2D', 'Some Basic Concepts · Structure of Atom', 'Basic of Maths · Quadratic Equations · Sequences & Series'],
  ['Laws of Motion · Work Power Energy', 'Solutions · Electrochemistry · Chemical Kinetics', 'Trigonometric Functions · Trigonometric Equations'],
  ['COM & Collision · Rotational Motion', 'Chemical Equilibrium · Ionic Equilibrium', 'Permutation & Combination · Binomial Theorem'],
  ['All chapters till Part Test 3 · Previous year questions — JEE Main prep check'],
  ['Atomic Physics · Dual Nature · Nuclear Physics', 'Redox Reactions · Thermodynamics (Chemistry)', 'Straight Lines · Circle'],
  ['Kinetic Theory of Gases · Thermal Properties · Thermodynamics', 'Periodicity · Chemical Bonding', 'Parabola · Ellipse · Hyperbola'],
  ['Mechanical Properties of Fluids · Mechanical Properties of Solids · Oscillations', 'IUPAC Nomenclature · GOC · Isomerism', 'Matrices · Determinants'],
  ['All chapters from Part Test 5 to 7 · Previous year questions — JEE Main prep check'],
  ['Electrostatics · Gravitation', 'Hydrocarbons · Haloalkanes & Haloarenes', 'Sets & Relations · Functions · Inverse Trigonometry'],
  ['Capacitance · Current Electricity', 'Alcohols, Phenols & Ethers · Aldehydes & Ketones', 'Limits · Continuity & Differentiability · Application of Derivatives'],
  ['All chapters of Part Test 9 & 10 · Previous year questions — JEE Main prep check'],
  ['Magnetic Effects of Current · Magnetic Properties of Matter', 'Carboxylic Acid Derivatives · Amines', 'Indefinite Integration · Definite Integration'],
  ['EM Induction · Alternating Current', 'Biomolecules · Coordination Compounds', 'Area Under Curves · Differential Equations'],
  ['All chapters of Part Test 12 & 13 · Previous year questions — JEE Main prep check'],
  ['Wave Optics · Ray Optics', 'd & f Block · p Block · Practical Chemistry', '3D Geometry · Vector Algebra'],
  ['Waves & Sound · EM Waves · Semiconductors', 'General Organic Chemistry · Hydrocarbons', 'Complex Numbers · Probability · Statistics']
];
const partSyllabus = () => `<section class="syl-sec"><div class="flex between wrap mb16"><h3 class="flex">${icon('book', 20)} Part Test syllabus <span class="badge">${PART_SYLLABUS.length} tests</span></h3><span class="muted small">JEE Main · chapters covered in each part test</span></div><div class="syl-list">${PART_SYLLABUS.map((r, i) => `<details class="syl-item" ${i === 0 ? 'open' : ''}><summary><b>Part Test ${i + 1}</b>${r.length === 1 ? '<span class="badge b-violet">Revision</span>' : ''}</summary>${r.length === 1 ? `<p class="syl-rev">${h(r[0])}</p>` : `<div class="syl-grid">${['Physics', 'Chemistry', 'Mathematics'].map((n, k) => `<div><small>${n}</small><span>${h(r[k])}</span></div>`).join('')}</div>`}</details>`).join('')}</div></section>`;

const TEST_CATS = [
  { k: 'JEE Main', slug: 'jee-main', ic: 'target', d: 'Full-length and subject mocks in the NTA JEE Main pattern.' },
  { k: 'JEE Advanced', slug: 'jee-advanced', ic: 'trophy', d: 'Advanced-level papers with multi-correct and tougher problems.' },
  { k: 'MHT CET', slug: 'mht-cet', ic: 'award', d: 'MHT CET pattern tests for Maharashtra engineering admissions.' },
  { k: 'Part Test', slug: 'part-test', ic: 'layers', d: 'Tests on a part of the syllabus — a unit or a group of chapters.' },
  { k: 'Chapter-wise Test', slug: 'chapter-wise', ic: 'book', d: 'One chapter at a time, to check it right after you finish it.' },
];
/* a test's section: its saved category, else a guess from its title, exam and series */
function testCat(t) {
  if (TEST_CATS.some(c => c.k === t.category)) return t.category;
  const sr = byId('series', t.seriesId); const s = [t.title, t.exam, sr && sr.title, sr && sr.exam].join(' ');
  return /advanced|\badv\b/i.test(s) ? 'JEE Advanced' : /mht|cet/i.test(s) ? 'MHT CET' : /chapter/i.test(s) ? 'Chapter-wise Test' : /jee|main/i.test(s) ? 'JEE Main' : 'Part Test';
}
const catBySlug = sl => TEST_CATS.find(c => c.slug === sl);
const catBadge = t => `<span class="badge b-gold">${h(testCat(t))}</span>`;
const isNum = q => q && q.type === 'num';
const qNo = (q, i) => q.no || i + 1;
function numOk(key, v) {
  v = String(v ?? '').trim(); if (!/^-?(\d+\.?\d*|\.\d+)$/.test(v)) return false; const x = +v;
  return String(key ?? '').split(/\s*(?:\||\bor\b)\s*/i).some(k => { k = k.trim(); const m = k.match(/^(-?\d*\.?\d+)\s*(?:to|\.\.|~)\s*(-?\d*\.?\d+)$/i); if (m) return x >= Math.min(+m[1], +m[2]) - 1e-9 && x <= Math.max(+m[1], +m[2]) + 1e-9; return k !== '' && !isNaN(+k) && Math.abs(x - +k) < 1e-6; });
}
const hasAns = s => !!(s && s.length && String(s[0]).trim() !== '');
const isCorrect = (q, sel) => { if (isNum(q)) return hasAns(sel) && numOk(q.num, sel[0]); const a = (q.answer || []).slice().sort().join(','), b = (sel || []).slice().sort().join(','); return !!b && a === b; };
/* outcome of one question: 'c' correct, 'w' wrong, 's' skipped, 'b' dropped (full marks to everyone) */
const qOutcome = (q, sel) => q.dropped ? 'b' : !hasAns(sel) ? 's' : isCorrect(q, sel) ? 'c' : 'w';
function evaluate(questions, answers, mc = 1, mw = 0, mwn) {
  if (mwn == null || mwn === '') mwn = mw;
  let correct = 0, wrong = 0, skipped = 0, bonus = 0, score = 0;
  for (const q of questions) { const o = qOutcome(q, answers[q.id]); if (o === 'b') { bonus++; score += mc; } else if (o === 's') skipped++; else if (o === 'c') { correct++; score += mc; } else { wrong++; score -= isNum(q) ? +mwn : +mw; } }
  return { correct, wrong, skipped, ...(bonus ? { bonus } : {}), score, max: questions.length * mc };
}
const fmtAns = q => isNum(q) ? String(q.num ?? '').replace(/\|/g, ' or ') : (q.answer || []).map(i => KEYS[i]).join(', ');
function bookmarkBtn(kind, refId, q) {
  const key = refId + ':' + q.id; const on = myState().bookmarks.some(b => b.key === key);
  return `<button class="btn btn-sm ${on ? 'btn-soft' : 'btn-ghost'}" data-act="bm-q" data-kind="${kind}" data-ref="${h(refId)}" data-q="${h(q.id)}">${icon(on ? 'bookmarkf' : 'bookmark', 14)} ${on ? 'Bookmarked' : 'Bookmark'}</button>`;
}
function reviewList(questions, answers, kind, refId, meta) {
  return questions.map((q, i) => {
    const sel = answers[q.id] || []; const o = qOutcome(q, sel);
    const badge = o === 'b' ? '<span class="badge b-gold">Dropped · full marks</span>' : o === 's' ? '<span class="badge">Not answered</span>' : o === 'c' ? `<span class="badge b-green">${icon('check', 12)} Correct</span>` : `<span class="badge b-red">${icon('x', 12)} Incorrect</span>`;
    const body = isNum(q) ? `<div class="num-review"><div class="${o === 'c' ? 'right' : hasAns(sel) ? 'wrong' : ''}"><span>Your answer</span><b>${hasAns(sel) ? h(sel[0]) : '—'}</b></div><div class="right"><span>Correct answer</span><b>${h(fmtAns(q))}</b></div></div>`
      : `<div class="opts">${q.options.map((op, j) => { const right = (q.answer || []).includes(j), picked = sel.includes(j); return `<div class="opt ${q.type === 'multi' ? 'multi' : ''} ${right ? 'right' : picked ? 'wrong' : ''}" disabled><span class="k">${right ? icon('check', 15) : picked ? icon('x', 15) : KEYS[j]}</span><span class="grow">${h(op)}</span>${picked ? '<span class="badge">Your answer</span>' : ''}</div>`; }).join('')}</div>`;
    return `<div class="card q-card mt16" id="rq-${i}"><div class="q-num flex between wrap"><span>Question ${qNo(q, i)} ${q.type === 'multi' ? '<span class="badge b-violet">Multiple correct</span>' : isNum(q) ? '<span class="badge b-royal">Numerical</span>' : ''}</span><span class="flex">${badge}${bookmarkBtn(kind, refId, q)}</span></div>
      ${meta ? meta(q, i) : ''}<div class="q-text">${h(q.text)}</div>${qImg(q)}${body}
      ${q.explanation ? `<div class="explain"><b>${icon('bulb', 15)} Explanation</b><div class="mt8">${h(q.explanation)}</div></div>` : ''}</div>`;
  }).join('');
}
function resultHero(r, label, extra = '') {
  const p = pct(Math.max(0, r.score), r.max);
  return `<div class="card result-hero">${ring(p, 150, label, p >= 75 ? '#14A06B' : p >= 40 ? '#2952E3' : '#E0475A')}<div><h2 style="font-size:26px">${p >= 75 ? 'Excellent work!' : p >= 40 ? 'Good effort — keep going!' : 'Keep practising — you\'ll get there!'}</h2><p class="muted mt8">You scored <b style="color:var(--text)">${r.score} / ${r.max}</b> in ${fmtSecs(r.time)}.</p>
    <div class="kpis mt24"><div class="kpi"><b style="color:var(--green)">${r.correct}</b><span>Correct</span></div><div class="kpi"><b style="color:var(--red)">${r.wrong}</b><span>Incorrect</span></div><div class="kpi"><b>${r.skipped}</b><span>Skipped</span></div><div class="kpi"><b>${pct(r.correct, r.correct + r.wrong)}%</b><span>Accuracy</span></div></div>${extra}</div></div>`;
}
function leaderTable(rows, unit = '%') {
  if (!rows.length) return `<p class="muted small card-pad">No attempts yet — be the first on the board.</p>`;
  return `<div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>#</th><th>Student</th><th>Score</th><th>Time</th></tr></thead><tbody>${rows.slice(0, 10).map((r, i) => `<tr ${r.uid === S.uid ? 'style="background:var(--royal-50)"' : ''}><td class="${i === 0 ? 'rank-1' : ''}">${i === 0 ? icon('trophy', 15) : i + 1}</td><td><div class="flex"><span class="avatar" style="width:28px;height:28px;font-size:11px">${h(initials(r.name))}</span>${h(r.name || 'Student')}${r.uid === S.uid ? ' <span class="badge b-royal">You</span>' : ''}</div></td><td><b>${unit === '%' ? Math.round(r.p * 100) + '%' : h(r.score)}</b></td><td class="muted">${fmtSecs(r.time)}</td></tr>`).join('')}</tbody></table></div>`;
}
function createBanner() { return `<a href="#create-test" class="create-mini mb24"><span class="ic">${icon('sparkle', 22)}</span><span class="grow"><b>Want a test on your own chapters?</b><small>Pick subject, exam, chapters, sub-topics and difficulty — get a fresh test instantly.</small></span><span class="btn btn-gold btn-sm">Create Test ${icon('arrow', 14)}</span></a>`; }
const regNotice = () => isRegistered() ? '' : `<div class="notice info mb24">${icon('info', 18)}<div>You're practising as a guest. <a class="link" href="#login">Create your student profile</a> to save scores, appear on leaderboards and track progress.</div></div>`;

Object.assign(Pages, {
  quizzes() {
    const f = F.quizzes; const all = S.data.quizzes;
    const subjects = ['All', ...uniq(all.map(q => q.subject))];
    const list = all.filter(q => (f.kind === 'All' || q.kind === f.kind) && (f.subject === 'All' || q.subject === f.subject) && (f.diff === 'All' || q.difficulty === f.diff) && (!f.q || [q.title, q.chapter, q.topic].join(' ').toLowerCase().includes(f.q.toLowerCase()))).sort(byDate);
    const lb = leaderboard('quiz');
    return pageHead('Quizzes', 'Daily, chapter-wise and topic-wise MCQ practice with instant scoring and detailed explanations.', [['Quizzes']]) + `<div class="container page-body">${createBanner()}
      <div class="toolbar"><div class="input-ic">${icon('search', 17)}<input class="input" id="f-qz-q" data-filter="quizzes.q" placeholder="Search quizzes…" value="${h(f.q)}"></div>
      ${subjects.length > 2 ? `<select class="select" data-filter="quizzes.subject">${subjects.map(s => `<option ${f.subject === s ? 'selected' : ''}>${h(s)}</option>`).join('')}</select>` : ''}
      <select class="select" data-filter="quizzes.diff">${['All', 'Easy', 'Moderate', 'Difficult'].map(s => `<option value="${s}" ${f.diff === s ? 'selected' : ''}>${s === 'All' ? 'All levels' : s}</option>`).join('')}</select></div>
      <div class="chips mb24">${['All', 'Daily', 'Chapter-wise', 'Topic-wise'].map(k => `<button class="chip ${f.kind === k ? 'active' : ''}" data-act="filter" data-k="quizzes.kind" data-v="${k}">${k}</button>`).join('')}</div>
      <div class="lec-layout"><div>${!ready('quizzes') ? skeletonGrid(4, 'g2') : list.length ? `<div class="grid g2">${list.map(quizCard).join('')}</div>` : emptyState('quiz', 'No quizzes found', 'Try another filter.', `<button class="btn btn-ghost" data-act="clear-filters" data-k="quizzes">Clear filters</button>`)}</div>
      <aside><div class="card"><div class="card-hd"><h3>${icon('trophy', 17)} Overall leaderboard</h3></div>${overallBoard()}</div>
      <div class="card mt16"><div class="card-hd"><h3>Your quiz history</h3></div>${myAttempts('quiz').slice(-6).reverse().map(a => `<a class="list-row" href="#review-${h(a.id)}"><div class="grow"><b>${h(a.title)}</b><span>${ago(a.at)}</span></div><b>${pct(a.score, a.max)}%</b></a>`).join('') || '<p class="muted small card-pad">Your attempts will appear here.</p>'}</div></aside></div></div>`;
  },

  quiz(id) {
    const run = QZ.run && QZ.run.quizId === id ? QZ.run : null;
    const qz = byId('quizzes', id) || (run && run.quiz); if (!qz) return id === 'practice' ? Pages.practice() : notFound('Quiz');
    const isPr = qz.kind === 'Practice';
    const head = pageHead(qz.title, '', isPr ? [['Create Test', 'create-test'], ['Practice']] : [['Quizzes', 'quizzes'], [qz.title]]);
    if (!run) {
      const hist = myAttempts('quiz', id).slice().reverse();
      return head + `<div class="container page-body">${regNotice()}<div class="lec-layout"><div class="card card-pad" style="padding:32px">
        <div class="flex wrap">${subjBadge(qz.subject)}<span class="badge b-royal">${h(qz.kind)}</span>${diffBadge(qz.difficulty)}</div>
        <h2 class="mt16" style="font-size:26px">${h(qz.title)}</h2><p class="muted mt8">${h([qz.chapter, qz.topic].filter(Boolean).join(' · '))}</p>
        <div class="kpis mt24"><div class="kpi"><b>${(qz.questions || []).length}</b><span>Questions</span></div><div class="kpi"><b>${h(qz.duration)} min</b><span>Time limit</span></div><div class="kpi"><b>${(qz.questions || []).filter(q => q.type === 'multi').length}</b><span>Multi-correct</span></div><div class="kpi"><b>${hist.length}</b><span>Your attempts</span></div></div>
        <div class="notice info mt24">${icon('info', 18)}<div>Each correct answer earns 1 mark — no negative marking. ${qz.randomize !== false ? 'Questions and options are shuffled on every attempt. ' : ''}Multiple-correct questions need every right option selected. The quiz submits automatically when time runs out.</div></div>
        <button class="btn btn-primary btn-lg mt24" data-act="quiz-start" data-id="${h(id)}" ${(qz.questions || []).length ? '' : 'disabled'}>${icon('play', 16)} Start quiz</button></div>
        <aside><div class="card"><div class="card-hd"><h3>${icon('trophy', 17)} Leaderboard</h3></div>${leaderTable(leaderboard('quiz', id))}</div>
        <div class="card mt16"><div class="card-hd"><h3>Your attempts</h3></div>${hist.map(a => `<a class="list-row" href="#review-${h(a.id)}"><div class="grow"><b>${a.score}/${a.max} · ${pct(a.score, a.max)}%</b><span>${fmtDT(a.at)} · ${fmtSecs(a.time)}</span></div><span class="link small">Review</span></a>`).join('') || '<p class="muted small card-pad">No attempts yet.</p>'}</div></aside></div></div>`;
    }
    if (run.result) {
      const r = run.result;
      return head + `<div class="container page-body"><div class="quiz-shell">${regNotice()}${resultHero(r, 'Score', `<div class="flex wrap mt24">${isPr ? `<a class="btn btn-primary" href="#create-test">${icon('sparkle', 15)} New practice test</a>` : `<button class="btn btn-primary" data-act="quiz-start" data-id="${h(id)}">${icon('refresh', 15)} Retry quiz</button>`}<a class="btn btn-ghost" href="#quizzes">More quizzes</a><a class="btn btn-ghost" href="#results">My performance</a></div>`)}
        <h3 class="mt32">Answer analysis</h3>${reviewList(run.qs, run.answers, isPr ? 'practice' : 'quiz', id)}</div></div>`;
    }
    const q = run.qs[run.cur]; const sel = run.answers[q.id] || []; const answered = Object.values(run.answers).filter(hasAns).length;
    return head + `<div class="container page-body"><div class="quiz-shell">
      <div class="q-top"><div><b>Question ${run.cur + 1}</b> <span class="muted">of ${run.qs.length}</span></div><div class="flex"><span class="muted small">${answered} answered</span><span class="timer" id="qz-timer">${icon('clock', 17)} <span>${fmtSecs((run.end - Date.now()) / 1000)}</span></span></div></div>
      <div class="progress mb24"><i style="width:${(run.cur + 1) / run.qs.length * 100}%"></i></div>
      <div class="card q-card"><div class="q-num">${h(q.subject || qz.subject)} · ${isNum(q) ? '<span class="badge b-royal">Numerical value</span>' : q.type === 'multi' ? '<span class="badge b-violet">Select all that apply</span>' : '<span class="badge">Single correct</span>'}</div>
        <div class="q-text">${h(q.text)}</div>${qImg(q)}
        ${isNum(q) ? `<div class="num-box"><label for="qz-num">Your answer</label><input id="qz-num" class="input num-in" inputmode="decimal" autocomplete="off" maxlength="14" value="${h(sel[0] || '')}" placeholder="Type a number"></div>` : ''}<div class="opts">${run.optOrder[q.id].map(j => `<button class="opt ${q.type === 'multi' ? 'multi' : ''} ${sel.includes(j) ? 'sel' : ''}" data-act="quiz-pick" data-j="${j}"><span class="k">${q.type === 'multi' && sel.includes(j) ? icon('check', 15) : KEYS[run.optOrder[q.id].indexOf(j)]}</span><span>${h(q.options[j])}</span></button>`).join('')}</div>
        <div class="q-nav"><button class="btn btn-ghost" data-act="quiz-nav" data-d="-1" ${run.cur === 0 ? 'disabled' : ''}>${icon('left', 16)} Previous</button>
        ${run.cur < run.qs.length - 1 ? `<button class="btn btn-primary" data-act="quiz-nav" data-d="1">Next ${icon('right', 16)}</button>` : `<button class="btn btn-gold" data-act="quiz-submit">${icon('check', 16)} Submit quiz</button>`}</div></div>
      <div class="flex wrap mt24" style="gap:8px">${run.qs.map((x, i) => `<button class="pal ${i === run.cur ? 'cur' : ''} ${hasAns(run.answers[x.id]) ? 'ans' : ''}" style="width:40px" data-act="quiz-go" data-i="${i}">${i + 1}</button>`).join('')}<button class="btn btn-sm btn-ghost" style="margin-left:auto" data-act="quiz-submit">Submit now</button></div>
    </div></div>`;
  },

  review(attemptId) {
    const r = myResult(); const a = (r?.attempts || []).find(x => x.id === attemptId);
    if (!a) return notFound('Attempt');
    if (a.kind === 'practice') {
      ensureBank(); const ids = a.qids || Object.keys(a.answers || {});
      const st = a.srcTest && byId('tests', a.srcTest); const pq = ids.map(id => S.bank.find(b => b.id === id) || (st && (st.questions || []).find(q => q.id === id))).filter(Boolean);
      const hd = pageHead('Review: ' + a.title, fmtDT(a.at), [['Create Test', 'create-test'], ['Review']]);
      if (!S.loaded.bank) return hd + `<div class="container page-body">${skeletonGrid(1, 'g2')}</div>`;
      return hd + `<div class="container page-body"><div class="quiz-shell">${resultHero(a, 'Score', `<div class="mt16"><a class="btn btn-primary" href="#create-test">${icon('sparkle', 15)} New practice test</a></div>`)}<h3 class="mt32">Detailed solutions</h3>${pq.length ? reviewList(pq, a.answers || {}, 'practice', 'practice') : '<p class="muted mt16">These questions have since been removed from the question bank.</p>'}</div></div>`;
    }
    const src = byId(a.kind === 'test' ? 'tests' : 'quizzes', a.refId);
    if (src && a.kind === 'test') return anPage(src, a);
    if (!src) return pageHead('Attempt review', '', [['Results', 'results'], ['Review']]) + `<div class="container page-body">${emptyState('alert', 'The original ' + a.kind + ' was removed', 'Your score is still saved in your history, but the questions are no longer available.')}</div>`;
    const qs = (src.questions || []).filter(q => a.answers && Object.prototype.hasOwnProperty.call(a.answers, q.id) || true);
    let extra = '';
    if (a.kind === 'test') { const rk = rankFor(a.refId, S.uid); if (rk && !a.practice) extra = `<div class="flex wrap mt16"><span class="badge b-gold">${icon('trophy', 12)} Rank ${rk.rank} of ${rk.of}</span><span class="badge b-royal">Percentile ${rk.percentile}</span></div>`; if (a.practice) extra = '<div class="mt16"><span class="badge">Practice attempt — not ranked</span></div>'; }
    return pageHead('Review: ' + a.title, fmtDT(a.at), [['Results', 'results'], ['Review']]) + `<div class="container page-body"><div class="quiz-shell">${resultHero(a, 'Score', extra)}<h3 class="mt32">Detailed solutions</h3>${reviewList(qs, a.answers || {}, a.kind, a.refId)}</div></div>`;
  },

  tests(arg) {
    const cat = catBySlug(arg);
    const head = pageHead(cat ? cat.k : 'Online Tests', cat ? cat.d : 'Exam-grade timed tests with a question palette, mark-for-review, negative marking and instant results.', cat ? [['Online Tests', 'tests'], [cat.k]] : [['Online Tests']]);
    if (!ready('tests')) return head + `<div class="container page-body">${skeletonGrid(3)}</div>`;
    const rank = { active: 0, upcoming: 1, completed: 2 };
    const inCat = k => S.data.tests.filter(t => testCat(t) === k).sort((a, b) => rank[testStatus(a)] - rank[testStatus(b)] || (testStatus(a) === 'completed' ? (b.end || '').localeCompare(a.end || '') : (a.start || '').localeCompare(b.start || '')));
    const strip = `<div class="cat-strip">${TEST_CATS.map(c => { const ts = inCat(c.k); const live = ts.filter(t => testStatus(t) === 'active').length; return `<a href="#tests-${c.slug}" class="cat-card ${cat && cat.k === c.k ? 'on' : ''}" ${cat && cat.k === c.k ? 'aria-current="page"' : ''}><span class="ic">${icon(c.ic, 20)}</span><b>${h(c.k)}</b><span class="muted small">${ts.length} test${ts.length === 1 ? '' : 's'}${live ? ` · <em>${live} live</em>` : ''}</span></a>`; }).join('')}</div>`;
    let body;
    if (cat) {
      const ts = inCat(cat.k); const groups = { active: [], upcoming: [], completed: [] }; ts.forEach(t => groups[testStatus(t)].push(t));
      const sec = (k, title, ic) => groups[k].length ? `<h3 class="mt32 mb16 flex">${icon(ic, 20)} ${title} <span class="badge">${groups[k].length}</span></h3><div class="grid g3">${groups[k].map(testCard).join('')}</div>` : '';
      body = (cat.slug === 'part-test' ? partSyllabus() : '') + (ts.length ? sec('active', 'Live tests', 'zap') + sec('upcoming', 'Upcoming tests', 'clock') + sec('completed', 'Completed tests', 'checkc') : emptyState(cat.ic, `No ${cat.k.replace(/ Test$/, '')} tests yet`, 'Tests your teacher adds to this section will appear here.', '<a class="btn btn-ghost" href="#tests">See all sections</a>'));
    } else {
      body = TEST_CATS.map(c => { const ts = inCat(c.k); return `<section class="cat-sec"><div class="flex between wrap mb16"><h3 class="flex">${icon(c.ic, 20)} ${h(c.k)} <span class="badge">${ts.length}</span></h3>${ts.length > 3 ? `<a class="link small" href="#tests-${c.slug}">View all ${ts.length} ${icon('arrow', 13)}</a>` : ''}</div>${ts.length ? `<div class="grid g3">${ts.slice(0, 3).map(testCard).join('')}</div>` : `<p class="muted cat-empty">No ${h(c.k.replace(/ Test$/, ''))} tests yet.</p>`}</section>`; }).join('');
    }
    return head + `<div class="container page-body">${regNotice()}${createBanner()}${strip}${body}</div>`;
  },

  test(id) {
    const t = byId('tests', id); if (!t) return notFound('Test');
    const st = testStatus(t); const sr = byId('series', t.seriesId); const mine = myAttempts('test', id);
    const ranked = mine.find(a => !a.practice); const rk = rankFor(id, S.uid);
    const mc = +t.markCorrect || 4, mw = +t.markWrong || 0, n = (t.questions || []).length;
    const canStart = n && (st === 'active' ? !ranked : st === 'completed');
    const tc = TEST_CATS.find(c => c.k === testCat(t));
    return pageHead(t.title, sr ? sr.title : '', [['Online Tests', 'tests'], [tc.k, 'tests-' + tc.slug], ...(sr ? [[sr.title, 'series-' + sr.id]] : []), [t.title]]) + `<div class="container page-body">${regNotice()}<div class="lec-layout"><div>
      <div class="card card-pad" style="padding:30px"><div class="flex wrap">${statusBadge(st)}${catBadge(t)}${subjBadge(t.subject)}</div><h2 class="mt16" style="font-size:26px">${h(t.title)}</h2>
        <div class="kpis mt24"><div class="kpi"><b>${n}</b><span>Questions</span></div><div class="kpi"><b>${h(t.duration)} min</b><span>Duration</span></div><div class="kpi"><b>${n * mc}</b><span>Total marks</span></div><div class="kpi"><b>+${mc} / −${mw}</b><span>Marking</span></div></div>
        <div class="grid g2 mt24" style="gap:12px"><div class="kpi"><span>Opens</span><b style="font-size:15px">${fmtDT(t.start)}</b></div><div class="kpi"><span>Closes</span><b style="font-size:15px">${fmtDT(t.end)}</b></div></div>
        <h3 class="mt32 mb16" style="font-size:17px">Instructions</h3><div class="prose" style="font-size:14.5px">${String(t.instructions || '').split('\n').filter(Boolean).map(l => `<p class="flex" style="align-items:flex-start;gap:10px">${icon('checkc', 16, 'style="margin-top:4px;color:var(--royal)"')}<span>${h(l)}</span></p>`).join('')}</div>
        <div class="mt24">${st === 'upcoming' ? `<button class="btn btn-lg btn-ghost" disabled>${icon('clock', 16)} Opens ${fmtDT(t.start)}</button>` : ranked && st === 'active' ? `<a class="btn btn-lg btn-primary" href="#review-${h(ranked.id)}">${icon('eye', 16)} View result & solutions</a> <span class="muted small">One ranked attempt per student. Practice re-attempts open after the test closes.</span>` : canStart ? `<button class="btn btn-lg ${st === 'active' ? 'btn-gold' : 'btn-primary'}" data-act="exam-start" data-id="${h(id)}">${icon('maximize', 16)} ${st === 'active' ? 'Start test (full screen)' : 'Attempt for practice'}</button>${st === 'completed' ? ' <span class="muted small">This test has closed — practice attempts are not ranked.</span>' : ''}` : `<button class="btn btn-lg" disabled>No questions yet</button>`}</div>
      </div></div>
      <aside>${rk ? `<div class="card card-pad"><h3 style="font-size:16.5px">Your rank</h3><div class="flex mt16" style="gap:18px">${ring(Math.round(rk.percentile), 110, 'Percentile', '#C9A24A')}<div><b style="font-size:28px;font-family:var(--font-display)">#${rk.rank}</b><div class="muted small">of ${rk.of} students</div><div class="small mt8">Topper: <b>${rk.topper.score}</b> · Avg: <b>${rk.avg.toFixed(1)}</b></div></div></div></div>` : ''}
        <div class="card ${rk ? 'mt16' : ''}"><div class="card-hd"><h3>${icon('trophy', 17)} Top scores</h3></div>${leaderTable((rk ? rk.list : (rankFor(id, '__') || { list: [] }).list).map(a => ({ ...a, p: a.max ? a.score / a.max : 0 })), 'marks')}</div>
        ${mine.length ? `<div class="card mt16"><div class="card-hd"><h3>Your attempts</h3></div>${mine.slice().reverse().map(a => `<a class="list-row" href="#review-${h(a.id)}"><div class="grow"><b>${a.score} / ${a.max}${a.practice ? ' · practice' : ''}</b><span>${fmtDT(a.at)}</span></div><span class="link small">Solutions</span></a>`).join('')}</div>` : ''}</aside></div></div>`;
  },

  series() {
    return pageHead('Test Series', 'Complete mock test series with schedules, marking schemes and performance reports.', [['Test Series']]) + `<div class="container page-body">
      ${!ready('series') ? skeletonGrid(2, 'g2') : S.data.series.length ? `<div class="grid g2">${S.data.series.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map(seriesCard).join('')}</div>` : emptyState('layers', 'No test series yet', 'Test series will appear here once the teacher publishes them.')}</div>`;
  },

  seriesDetail(id) {
    const sr = byId('series', id); if (!sr) return notFound('Test series');
    const ts = S.data.tests.filter(t => t.seriesId === id).sort((a, b) => (a.order || 0) - (b.order || 0));
    const rows = ts.map(t => { const a = myAttempts('test', t.id).find(x => !x.practice) || myAttempts('test', t.id)[0]; const rk = rankFor(t.id, S.uid); return { t, a, rk }; });
    const attempted = rows.filter(r => r.a);
    const avgP = attempted.length ? Math.round(attempted.reduce((s, r) => s + pct(Math.max(0, r.a.score), r.a.max), 0) / attempted.length) : 0;
    return pageHead(sr.title, sr.desc, [['Test Series', 'series'], [sr.title]]) + `<div class="container page-body">${regNotice()}
      <div class="grid g4 mb24">${[['test', ts.length, 'Tests in series'], ['checkc', attempted.length, 'Attempted'], ['target', avgP + '%', 'Average score'], ['trophy', attempted.filter(r => r.rk).length ? '#' + Math.min(...attempted.filter(r => r.rk).map(r => r.rk.rank)) : '—', 'Best rank']].map(([ic, n, l]) => `<div class="card mini-stat"><div class="ic" style="background:var(--royal-50);color:var(--royal)">${icon(ic, 22)}</div><div><b>${n}</b><span>${l}</span></div></div>`).join('')}</div>
      <div class="progress mb24"><i style="width:${pct(attempted.length, ts.length)}%"></i></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Test</th><th>Status</th><th>Window</th><th>Marks</th><th>Your score</th><th>Rank</th><th></th></tr></thead><tbody>
      ${rows.map(({ t, a, rk }) => `<tr><td><b>${h(t.title)}</b><div class="muted small">${(t.questions || []).length} Q · ${h(t.duration)} min · +${h(t.markCorrect)}/−${h(t.markWrong)}</div></td><td>${statusBadge(testStatus(t))}</td><td class="small">${fmtDT(t.start)}<br><span class="muted">to ${fmtDT(t.end)}</span></td><td>${(t.questions || []).length * (+t.markCorrect || 4)}</td><td>${a ? `<b>${a.score}</b>` : '—'}</td><td>${rk ? `#${rk.rank}/${rk.of}` : '—'}</td><td><a class="btn btn-sm btn-soft" href="#test-${h(t.id)}">${a ? 'Details' : testStatus(t) === 'active' ? 'Start' : 'Open'}</a></td></tr>`).join('') || `<tr><td colspan="7" class="muted">No tests added yet.</td></tr>`}</tbody></table></div>
      ${attempted.length ? `<div class="grid g2 mt24"><div class="card card-pad"><h3 class="mb16" style="font-size:17px">Score trend (%)</h3>${lineChart(attempted.map((r, i) => ({ v: pct(Math.max(0, r.a.score), r.a.max), label: r.t.title, short: 'T' + (i + 1) })))}</div>
        <div class="card card-pad"><h3 class="mb16" style="font-size:17px">You vs topper vs average</h3>${barChart(attempted.filter(r => r.rk).flatMap(r => [{ label: r.t.title + ' — you', v: pct(Math.max(0, r.a.score), r.a.max) }, { label: 'Topper', v: pct(Math.max(0, r.rk.topper.score), r.a.max) }, { label: 'Average', v: pct(Math.max(0, Math.round(r.rk.avg)), r.a.max) }]).slice(0, 9)) || '<p class="muted">Ranks appear after ranked attempts.</p>'}</div></div>` : ''}
    </div>`;
  },

  assignments() {
    const list = S.data.assignments.slice().sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    const subs = (S.mySub && S.mySub.items) || {};
    const status = a => { const s = subs[a.id]; if (s && s.grade != null && s.grade !== '') return ['graded', `<span class="badge b-green">Graded: ${h(s.grade)}/${h(a.maxMarks)}</span>`]; if (s) return ['submitted', `<span class="badge b-royal">${icon('check', 12)} Submitted</span>`]; if (a.due && new Date(a.due) < new Date()) return ['overdue', '<span class="badge b-red">Overdue</span>']; return ['pending', '<span class="badge b-amber">Pending</span>']; };
    return pageHead('Assignments', 'Submit written work and get graded feedback from the teacher.', [['Assignments']]) + `<div class="container page-body">${regNotice()}
      ${!ready('assignments') ? skeletonGrid(3) : list.length ? `<div class="grid g3">${list.map(a => { const [k, b] = status(a); const c = byId('courses', a.courseId); const s = subs[a.id]; return `<article class="card hover quiz-card"><div class="flex between">${subjBadge(a.subject)}${b}</div><h4>${h(a.title)}</h4><p class="muted small">${h(c ? c.title : '')}</p>
        <div class="qstats"><div><b>${h(a.maxMarks)}</b><span>Marks</span></div><div><b style="font-size:13px">${fmtDate(a.due)}</b><span>Due</span></div><div><b>${s ? fmtDate(s.at).split(' ').slice(0, 2).join(' ') : '—'}</b><span>Submitted</span></div></div>
        ${s && s.feedback ? `<div class="explain" style="margin:0"><b>Teacher feedback</b><div class="mt8">${h(s.feedback)}</div></div>` : ''}
        <button class="btn ${k === 'pending' || k === 'overdue' ? 'btn-primary' : 'btn-ghost'} btn-block" data-act="assign-open" data-id="${h(a.id)}">${k === 'pending' || k === 'overdue' ? 'View & submit' : 'View submission'}</button></article>`; }).join('')}</div>` : emptyState('task', 'No assignments yet', 'Assignments from your courses will appear here.')}</div>`;
  },

  results() {
    const r = myResult(); const at = (r?.attempts || []).slice().sort((a, b) => (a.at || '').localeCompare(b.at || ''));
    const tests = S.data.tests.filter(t => allAttempts('test', t.id).length);
    const sel = F.lbTest && byId('tests', F.lbTest) ? F.lbTest : (tests[0] || {}).id;
    let mineHTML;
    if (!r) mineHTML = emptyState('chart', 'Track your performance', 'Create your student profile to save attempts and see score trends, accuracy and ranks.', `<a href="#login" class="btn btn-primary">Create profile</a>`);
    else if (!at.length) mineHTML = emptyState('chart', 'No attempts yet', 'Attempt a quiz or test and your performance analytics will appear here.', `<a href="#quizzes" class="btn btn-primary">Try a quiz</a>`);
    else {
      const totC = at.reduce((s, a) => s + a.correct, 0), totW = at.reduce((s, a) => s + a.wrong, 0);
      const bySub = {}; at.forEach(a => { const parts = a.subj ? Object.entries(a.subj).map(([k, v]) => [k, v.c, v.w]) : [[a.subject || 'General', a.correct, a.wrong]]; for (const [k, c, w] of parts) { bySub[k] = bySub[k] || { c: 0, w: 0, n: 0 }; bySub[k].c += c; bySub[k].w += w; bySub[k].n++; } });
      const avg = Math.round(at.reduce((s, a) => s + pct(Math.max(0, a.score), a.max), 0) / at.length);
      mineHTML = `<div class="grid g4 mb24">${[['test', at.length, 'Total attempts'], ['target', avg + '%', 'Average score'], ['checkc', pct(totC, totC + totW) + '%', 'Accuracy'], ['trophy', at.filter(a => a.kind === 'test').length, 'Tests taken']].map(([ic, n, l]) => `<div class="card mini-stat"><div class="ic" style="background:var(--royal-50);color:var(--royal)">${icon(ic, 22)}</div><div><b>${n}</b><span>${l}</span></div></div>`).join('')}</div>
      <div class="grid g2"><div class="card card-pad"><h3 class="mb16" style="font-size:17px">Score trend</h3>${lineChart(at.slice(-12).map((a, i) => ({ v: pct(Math.max(0, a.score), a.max), label: a.title, short: String(i + 1) })))}</div>
      <div class="card card-pad"><h3 class="mb16" style="font-size:17px">Subject-wise accuracy</h3>${barChart(Object.entries(bySub).map(([k, v]) => ({ label: k, v: pct(v.c, v.c + v.w), note: v.n + ' attempts' })))}</div></div>
      <div class="table-wrap mt24"><table class="t"><thead><tr><th>Attempt</th><th>Type</th><th>Score</th><th>Accuracy</th><th>Time</th><th>Date</th><th></th></tr></thead><tbody>${at.slice().reverse().map(a => `<tr><td><b>${h(a.title)}</b></td><td><span class="badge ${a.kind === 'test' ? 'b-gold' : a.kind === 'practice' ? 'b-violet' : 'b-royal'}">${a.kind === 'test' ? 'Test' : a.kind === 'practice' ? 'Practice' : 'Quiz'}${a.practice ? ' · practice' : ''}</span></td><td><b>${a.score}</b>/${a.max}</td><td>${pct(a.correct, a.correct + a.wrong)}%</td><td>${fmtSecs(a.time)}</td><td class="muted">${fmtDT(a.at)}</td><td><a class="btn btn-sm btn-soft" href="#review-${h(a.id)}">${a.kind === 'test' ? 'Analysis' : 'Review'}</a></td></tr>`).join('')}</tbody></table></div>`;
    }
    return pageHead('Results & Performance', 'Your scores, accuracy, ranks and leaderboards in one place.', [['Results & Performance']]) + `<div class="container page-body"><a href="#report" class="create-mini mb24"><span class="ic">${icon('award', 22)}</span><span class="grow"><b>XI JEE Aryabhata — your class test report</b><small>CT-20 to CT-24, GCT-06, GCT-07 · open it with your roll number and access code.</small></span><span class="btn btn-gold btn-sm">Open my report ${icon('arrow', 14)}</span></a>${mineHTML}
      <div class="grid g2 mt32"><div class="card"><div class="card-hd"><h3>${icon('trophy', 17)} Test leaderboard</h3>${tests.length ? `<select class="select" style="width:auto;height:36px" data-act-change="lb-test">${tests.map(t => `<option value="${h(t.id)}" ${t.id === sel ? 'selected' : ''}>${h(t.title)}</option>`).join('')}</select>` : ''}</div>${sel ? leaderTable(((rankFor(sel, '__') || { list: [] }).list.length ? (rankFor(sel, '__')).list : leaderboardFirst(sel)).map(a => ({ ...a, p: a.max ? a.score / a.max : 0 })), 'marks') : '<p class="muted small card-pad">Leaderboards appear after the first test attempts.</p>'}</div>
      <div class="card"><div class="card-hd"><h3>${icon('award', 17)} Quiz champions</h3></div>${overallBoard()}</div></div></div>`;
  },
});
function leaderboardFirst(testId) { const firsts = {}; for (const a of allAttempts('test', testId)) { if (a.practice) continue; if (!firsts[a.uid] || a.at < firsts[a.uid].at) firsts[a.uid] = a; } return Object.values(firsts).sort((a, b) => b.score - a.score || a.time - b.time); }
function overallBoard() {
  const agg = {}; for (const r of S.results) { const qa = (r.attempts || []).filter(a => a.kind === 'quiz'); if (!qa.length) continue; const best = {}; qa.forEach(a => { best[a.refId] = Math.max(best[a.refId] || 0, a.max ? a.score / a.max : 0); }); agg[r.id] = { uid: r.id, name: r.name, p: Object.values(best).reduce((s, v) => s + v, 0) / Object.keys(best).length, n: Object.keys(best).length, time: 0 }; }
  const rows = Object.values(agg).sort((a, b) => b.p - a.p || b.n - a.n);
  if (!rows.length) return `<p class="muted small card-pad">No quiz attempts yet.</p>`;
  return `<div class="table-wrap" style="border:0;border-radius:0"><table class="t"><thead><tr><th>#</th><th>Student</th><th>Avg best</th><th>Quizzes</th></tr></thead><tbody>${rows.slice(0, 8).map((r, i) => `<tr ${r.uid === S.uid ? 'style="background:var(--royal-50)"' : ''}><td class="${i === 0 ? 'rank-1' : ''}">${i === 0 ? icon('trophy', 15) : i + 1}</td><td>${h(r.name || 'Student')}</td><td><b>${Math.round(r.p * 100)}%</b></td><td>${r.n}</td></tr>`).join('')}</tbody></table></div>`;
}
function testCard(t) {
  const st = testStatus(t); const mine = myAttempts('test', t.id); const sr = byId('series', t.seriesId);
  return `<article class="card hover quiz-card"><div class="flex between">${statusBadge(st)}${subjBadge(t.subject)}</div><h4>${h(t.title)}</h4><p class="muted small">${h(testCat(t))}${sr ? ' · ' + h(sr.title) : ''}</p>
    <div class="qstats"><div><b>${(t.questions || []).length}</b><span>Questions</span></div><div><b>${h(t.duration)}m</b><span>Duration</span></div><div><b>${mine.length ? mine[0].score : '—'}</b><span>Your score</span></div></div>
    <p class="small muted">${st === 'upcoming' ? 'Opens ' + fmtDT(t.start) : st === 'active' ? 'Closes ' + fmtDT(t.end) : 'Closed on ' + fmtDate(t.end)}</p>
    <a href="#test-${h(t.id)}" class="btn ${st === 'active' && !mine.length ? 'btn-gold' : 'btn-soft'} btn-block">${st === 'active' && !mine.length ? 'Start test' : mine.length ? 'View result' : 'View details'} ${icon('arrow', 15)}</a></article>`;
}

/* ===== Quiz engine ===== */
const QuizEngine = {
  start(id, obj) {
    const qz = obj || byId('quizzes', id); if (!qz) return;
    clearInterval(QZ.timer);
    const qs = qz.randomize !== false ? shuffle(qz.questions || []) : (qz.questions || []).slice();
    const optOrder = {}; qs.forEach(q => optOrder[q.id] = qz.randomize !== false ? shuffle(q.options.map((_, i) => i)) : q.options.map((_, i) => i));
    QZ.run = { quizId: id, quiz: qz, qs, optOrder, cur: 0, answers: {}, startAt: Date.now(), end: Date.now() + (+qz.duration || 10) * 60000 };
    QZ.timer = setInterval(() => QuizEngine.tick(), 1000);
    if (location.hash !== '#quiz-' + id) location.hash = 'quiz-' + id; else App.render();
    window.scrollTo({ top: 0 });
  },
  tick() {
    const run = QZ.run; if (!run || run.result) return clearInterval(QZ.timer);
    if (!location.hash.startsWith('#quiz-' + run.quizId)) return;
    const left = (run.end - Date.now()) / 1000; const el = $('#qz-timer');
    if (el) { el.querySelector('span').textContent = fmtSecs(left); el.classList.toggle('low', left < 60); }
    if (left <= 0) { toast('Time is up — your quiz was submitted.', 'info'); QuizEngine.submit(true); }
  },
  numInput(el) { const run = QZ.run; if (!run) return; const q = run.qs[run.cur]; if (!isNum(q)) return; let v = el.value.replace(/[^\d.\-]/g, '').replace(/(?!^)-/g, ''); const d = v.indexOf('.'); if (d >= 0) v = v.slice(0, d + 1) + v.slice(d + 1).replace(/\./g, ''); if (v !== el.value) el.value = v; if (/\d/.test(v)) run.answers[q.id] = [v.replace(/\.$/, '')]; else delete run.answers[q.id]; },
  pick(j) { const run = QZ.run; const q = run.qs[run.cur]; let s = run.answers[q.id] || []; if (q.type === 'multi') s = s.includes(j) ? s.filter(x => x !== j) : [...s, j]; else s = [j]; run.answers[q.id] = s; App.render(); },
  nav(d) { const run = QZ.run; run.cur = Math.max(0, Math.min(run.qs.length - 1, run.cur + d)); App.render(); },
  go(i) { QZ.run.cur = i; App.render(); },
  async submit(force) {
    const run = QZ.run; if (!run || run.result) return;
    if (!force) { const un = run.qs.filter(q => !hasAns(run.answers[q.id])).length; if (!(await confirmBox('Submit quiz?', un ? `You have ${un} unanswered question${un > 1 ? 's' : ''}. Submit anyway?` : 'You have answered every question. Ready to see your score?', 'Submit'))) return; }
    clearInterval(QZ.timer);
    const qz = run.quiz; const ev = evaluate(run.qs, run.answers, 1, 0); const isPr = qz.kind === 'Practice';
    const attempt = { id: genId(), kind: isPr ? 'practice' : 'quiz', ...(isPr ? { qids: run.qs.map(q => q.id), ...(qz.srcTest ? { srcTest: qz.srcTest } : {}) } : {}), refId: run.quizId, title: qz.title, subject: qz.subject, ...ev, time: Math.min((Date.now() - run.startAt) / 1000, (+qz.duration || 10) * 60) | 0, at: nowISO(), answers: run.answers };
    run.result = attempt; App.render(); window.scrollTo({ top: 0, behavior: 'smooth' });
    if (isRegistered()) updateMyResult(r => { r.attempts = (r.attempts || []).concat([attempt]); return r; });
  },
};

/* ===== Exam engine (full-screen test, NTA-style) ===== */
/* Groups questions by subject in the order they first appear (e.g. Mathematics, Physics, Chemistry). */
function subjectGroups(qs) { const order = [], m = {}; qs.forEach(q => { const k = q.subject || ''; if (!m[k]) { m[k] = []; order.push(k); } m[k].push(q); }); return order.map(k => ({ name: k, qs: m[k] })); }
const markWrongNum = t => (t.markWrongNum === '' || t.markWrongNum == null) ? (+t.markWrong || 0) : +t.markWrongNum;
const Exam = {
  async start(id) {
    const t = byId('tests', id); if (!t) return;
    const st = testStatus(t);
    if (st === 'upcoming') return toast('This test has not opened yet.', 'info');
    if (!(t.questions || []).length) return toast('This test has no questions yet.', 'info');
    try { await document.documentElement.requestFullscreen?.(); } catch { }
    const groups = subjectGroups(t.questions || []).map(g => ({ name: g.name, qs: t.randomize ? shuffle(g.qs) : g.qs.slice() }));
    const qs = groups.flatMap(g => g.qs); let at = 0;
    const secs = groups.map(g => { const s = { name: g.name, from: at, to: at + g.qs.length - 1 }; at += g.qs.length; return s; });
    EX.run = { testId: id, qs, secs, cur: 0, ans: {}, status: {}, tq: {}, vis: {}, ta: {}, qAt: Date.now(), startAt: Date.now(), end: Date.now() + (+t.duration || 30) * 60000, practice: st === 'completed' };
    EX.run.status[qs[0].id] = 'na'; EX.run.vis[qs[0].id] = 1;
    clearInterval(EX.timer); EX.timer = setInterval(() => Exam.tick(), 1000);
    Exam.render();
  },
  tick() {
    const r = EX.run; if (!r) return clearInterval(EX.timer);
    const left = (r.end - Date.now()) / 1000; const el = $('#ex-timer');
    if (el) { el.querySelector('span').textContent = fmtSecs(left); el.classList.toggle('low', left < 300); }
    if (left <= 0) { Exam.submit(true); }
  },
  secOf(i) { const r = EX.run; return Math.max(0, r.secs.findIndex(s => i >= s.from && i <= s.to)); },
  render() {
    const r = EX.run; const root = $('#overlay-root'); if (!r) { root.innerHTML = ''; return; }
    const t = byId('tests', r.testId) || {}; const q = r.qs[r.cur]; const sel = r.ans[q.id] || [];
    const si = Exam.secOf(r.cur); const sec = r.secs[si]; const multi = r.secs.length > 1;
    const inSec = r.qs.slice(sec.from, sec.to + 1);
    const cnt = k => inSec.filter(x => (r.status[x.id] || 'nv') === k).length;
    const mc = +t.markCorrect || 4, neg = isNum(q) ? markWrongNum(t) : (+t.markWrong || 0);
    const kind = isNum(q) ? 'Numerical value' : q.type === 'multi' ? 'Multiple correct' : 'Single correct';
    const hasNum = inSec.some(isNum), hasMcq = inSec.some(x => !isNum(x));
    const palBtn = (x, i) => `<button class="pal ${r.status[x.id] || ''} ${i === r.cur ? 'cur' : ''}" data-act="ex-go" data-i="${i}" aria-label="Question ${qNo(x, i)}">${qNo(x, i)}</button>`;
    const palette = (hasNum && hasMcq) ? [['Section A · MCQ', x => !isNum(x)], ['Section B · Numerical', isNum]].map(([lab, f]) => `<div class="pal-grp">${lab}</div><div class="palette">${inSec.map((x, k) => f(x) ? palBtn(x, sec.from + k) : '').join('')}</div>`).join('') : `<div class="palette">${inSec.map((x, k) => palBtn(x, sec.from + k)).join('')}</div>`;
    const answer = isNum(q) ? `<div class="num-box"><label for="ex-num">Your answer</label><input id="ex-num" class="input num-in" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="14" value="${h(sel[0] || '')}" placeholder="Type a number, e.g. 12 or -3.5">
        <div class="keypad" aria-label="Number keypad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', '.'].map(k => `<button type="button" data-act="ex-key" data-k="${k}">${k === '-' ? '−' : k}</button>`).join('')}<button type="button" class="wide" data-act="ex-key" data-k="bk">${icon('left', 15)} Backspace</button><button type="button" class="wide" data-act="ex-key" data-k="clr">Clear</button></div>
        <p class="muted small mt12">Enter a whole number or a decimal. ${markWrongNum(t) ? `A wrong numerical answer costs ${markWrongNum(t)} mark${markWrongNum(t) === 1 ? '' : 's'}.` : 'There is no negative marking for numerical questions.'}</p></div>`
      : `<div class="opts" style="max-width:820px">${q.options.map((o, j) => `<button class="opt ${q.type === 'multi' ? 'multi' : ''} ${sel.includes(j) ? 'sel' : ''}" data-act="ex-pick" data-j="${j}"><span class="k">${KEYS[j]}</span><span>${h(o)}</span></button>`).join('')}</div>`;
    root.innerHTML = `<div class="exam" id="exam"><div class="exam-top"><span class="brand-mark" style="width:32px;height:32px">${icon('grad', 17)}</span><h3>${h(t.title)}${r.practice ? ' · Practice' : ''}</h3><span class="timer" id="ex-timer">${icon('clock', 17)} <span>${fmtSecs((r.end - Date.now()) / 1000)}</span></span><button class="icon-btn" style="color:#fff" data-act="ex-pal" aria-label="Question palette">${icon('grid', 20)}</button><button class="btn btn-sm btn-outline-white ex-exit" data-act="ex-exit" aria-label="Exit test"><span class="x-ic">${icon('x', 16)}</span><span class="x-tx">Exit</span></button><button class="btn btn-sm btn-outline-white ex-sub-top" data-act="ex-submit">Submit</button></div>
      ${multi ? `<div class="sec-tabs" role="tablist">${r.secs.map((s, k) => { const sq = r.qs.slice(s.from, s.to + 1); const done = sq.filter(x => hasAns(r.ans[x.id])).length; return `<button role="tab" aria-selected="${k === si}" class="${k === si ? 'on' : ''}" data-act="ex-sec" data-s="${k}">${h(s.name || 'Section ' + (k + 1))}<small>${done}/${sq.length} answered</small></button>`; }).join('')}</div>` : ''}
      <div class="exam-body"><div class="exam-main"><div class="q-strip" id="q-strip">${inSec.map((x, k) => palBtn(x, sec.from + k)).join('')}</div><div class="flex between wrap mb16"><b>Question ${qNo(q, r.cur)}${multi ? ` <span class="muted" style="font-weight:600">· ${h(sec.name)}${hasNum && hasMcq ? (isNum(q) ? ' · Section B' : ' · Section A') : ''}</span>` : ` <span class="muted">of ${r.qs.length}</span>`}</b><div class="flex"><span class="badge b-green">+${mc}</span>${neg ? `<span class="badge b-red">−${neg}</span>` : '<span class="badge">No negative</span>'}<span class="badge ${isNum(q) ? 'b-royal' : q.type === 'multi' ? 'b-violet' : ''}">${kind}</span><button class="view-all" data-act="ex-pal">View All Qs ${icon('right', 14)}</button></div></div>
        <div class="q-text" style="margin-top:0">${h(q.text)}</div>${qImg(q)}${answer}</div>
      <aside class="exam-side"><div class="ov-head"><button class="icon-btn" data-act="ex-pal" aria-label="Back to test">${icon('left', 20)}</button><b>Overview</b></div><div class="flex"><span class="avatar">${h(initials(myResult()?.name || 'Guest'))}</span><div><b>${h(myResult()?.name || 'Guest')}</b><div class="muted small">${r.practice ? 'Practice attempt' : 'Ranked attempt'}</div></div></div>
        <div class="legend"><span><i style="background:var(--green)">${cnt('ans')}</i>Answered</span><span><i style="background:var(--red)">${cnt('na')}</i>Not answered</span><span><i style="background:var(--surface-2);color:var(--text);border:1px solid var(--border-2)">${inSec.filter(x => !r.status[x.id]).length}</i>Not visited</span><span><i style="background:var(--violet);border-radius:50%">${cnt('mr')}</i>Marked</span><span style="grid-column:1/-1"><i style="background:var(--violet);border-radius:50%">${cnt('amr')}</i>Answered & marked (evaluated)</span></div>
        <div><b class="small muted">${multi ? h(sec.name) + ' — question palette' : 'Question palette'}</b><div class="mt12">${palette}</div></div>
        <div class="ov-actions"><button class="btn btn-ghost" data-act="ex-pal">Go Back to Test</button><button class="btn btn-gold" data-act="ex-submit">Submit Test</button></div></aside></div>
      <div class="exam-foot"><div class="grp"><button class="btn btn-ghost" data-act="ex-clear">Clear Response</button><button class="btn btn-ghost" data-act="ex-mark">Mark for Review & Next</button></div>
        <div class="grp"><button class="btn btn-ghost" data-act="ex-nav" data-d="-1" ${r.cur === 0 ? 'disabled' : ''}>${icon('left', 16)}Previous</button><button class="btn btn-primary" data-act="ex-save">Save & Next</button></div></div></div>`;
    typesetMath(root);
  },
  /* adds the seconds since the last switch to the question on screen */
  track() { const r = EX.run; if (!r) return; const q = r.qs[r.cur]; const now = Date.now(); r.tq[q.id] = (r.tq[q.id] || 0) + Math.max(0, now - r.qAt) / 1000; r.qAt = now; if (hasAns(r.ans[q.id])) r.ta[q.id] = Math.round((now - r.startAt) / 1000); },
  visit(i) { const r = EX.run; Exam.track(); r.cur = Math.max(0, Math.min(r.qs.length - 1, i)); const q = r.qs[r.cur]; if (!r.status[q.id]) r.status[q.id] = 'na'; r.vis[q.id] = (r.vis[q.id] || 0) + 1; $('#exam')?.classList.remove('pal-open'); Exam.render(); },
  section(k) { const r = EX.run; const s = r.secs[k]; if (!s) return; const sq = r.qs.slice(s.from, s.to + 1); const first = sq.findIndex(x => !hasAns(r.ans[x.id])); Exam.visit(s.from + Math.max(0, first)); },
  pick(j) { const r = EX.run; const q = r.qs[r.cur]; if (isNum(q)) return; let s = r.ans[q.id] || []; s = q.type === 'multi' ? (s.includes(j) ? s.filter(x => x !== j) : [...s, j]) : [j]; r.ans[q.id] = s; Exam.render(); },
  numInput(el) {
    const r = EX.run; if (!r) return; const q = r.qs[r.cur]; if (!isNum(q)) return;
    let v = el.value.replace(/[^\d.\-]/g, ''); v = v.replace(/(?!^)-/g, ''); const d = v.indexOf('.'); if (d >= 0) v = v.slice(0, d + 1) + v.slice(d + 1).replace(/\./g, '');
    if (v !== el.value) el.value = v;
    if (/\d/.test(v)) r.ans[q.id] = [v.replace(/\.$/, '')]; else delete r.ans[q.id];
  },
  key(k) {
    const el = $('#ex-num'); if (!el) return; let v = el.value;
    if (k === 'bk') v = v.slice(0, -1); else if (k === 'clr') v = ''; else if (k === '-') v = v.startsWith('-') ? v.slice(1) : '-' + v; else if (v.length < 14) v += k;
    el.value = v; Exam.numInput(el);
  },
  syncNum() { const el = $('#ex-num'); if (el) Exam.numInput(el); },
  save() { const r = EX.run; const q = r.qs[r.cur]; Exam.syncNum(); r.status[q.id] = hasAns(r.ans[q.id]) ? 'ans' : 'na'; Exam.visit(r.cur + 1 < r.qs.length ? r.cur + 1 : r.cur); },
  mark() { const r = EX.run; const q = r.qs[r.cur]; Exam.syncNum(); r.status[q.id] = hasAns(r.ans[q.id]) ? 'amr' : 'mr'; Exam.visit(r.cur + 1 < r.qs.length ? r.cur + 1 : r.cur); },
  clear() { const r = EX.run; const q = r.qs[r.cur]; delete r.ans[q.id]; r.status[q.id] = 'na'; Exam.render(); },
  async exit() { if (await confirmBox('Leave the test?', 'Your answers will be lost and this attempt will not be saved.', 'Leave test', true)) { Exam.close(); } },
  close() { clearInterval(EX.timer); EX.run = null; Exam.render(); try { document.fullscreenElement && document.exitFullscreen(); } catch { } },
  async submit(force) {
    const r = EX.run; if (!r || r.done) return;
    Exam.syncNum();
    if (!force) {
      const ans = r.qs.filter(q => hasAns(r.ans[q.id])).length;
      const per = r.secs.length > 1 ? ' (' + r.secs.map(s => `${s.name}: ${r.qs.slice(s.from, s.to + 1).filter(q => hasAns(r.ans[q.id])).length}/${s.to - s.from + 1}`).join(', ') + ')' : '';
      if (!(await confirmBox('Submit Test', `Are you sure you want to submit the test? Answered: ${ans}${per}. Not answered: ${r.qs.length - ans}. Marked for review: ${r.qs.filter(q => ['mr', 'amr'].includes(r.status[q.id])).length}. You cannot change answers after submitting.`, 'Submit Test'))) return;
    }
    Exam.track(); r.done = true; clearInterval(EX.timer);
    const t = byId('tests', r.testId); const mc = +t.markCorrect || 4, mw = +t.markWrong || 0, mwn = markWrongNum(t);
    const ev = evaluate(r.qs, r.ans, mc, mw, mwn);
    const tq = {}; for (const q of r.qs) { const s = Math.round(r.tq[q.id] || 0); if (s) tq[q.id] = s; }
    const subj = {}; if (r.secs.length > 1) for (const s of r.secs) { const sq = r.qs.slice(s.from, s.to + 1); const e = evaluate(sq, r.ans, mc, mw, mwn); subj[s.name || 'Other'] = { c: e.correct, w: e.wrong, s: e.skipped, score: e.score, max: e.max, t: sq.reduce((n, q) => n + (tq[q.id] || 0), 0) }; }
    const attempt = { id: genId(), kind: 'test', refId: r.testId, title: t.title, subject: t.subject, seriesId: t.seriesId || '', ...ev, time: Math.min((Date.now() - r.startAt) / 1000, (+t.duration || 30) * 60) | 0, at: nowISO(), answers: r.ans, tq, vis: r.vis, ta: r.ta, mk: r.qs.filter(q => ['mr', 'amr'].includes(r.status[q.id])).map(q => q.id), ...(Object.keys(subj).length ? { subj } : {}), practice: !!r.practice };
    Exam.close();
    if (force) toast('Time is up — your test was submitted automatically.', 'info');
    if (isRegistered()) {
      await updateMyResult(res => { res.attempts = (res.attempts || []).concat([attempt]); return res; });
      location.hash = 'review-' + attempt.id;
    } else {
      GuestAttempt = attempt; location.hash = 'guest-result';
    }
  },
};
let GuestAttempt = null;
const regNoticeWrap = html => html.replace('<div class="an-page">', '<div class="an-page">' + regNotice());
Pages.guestResult = () => {
  const a = GuestAttempt; if (!a) return notFound('Result');
  const src = byId(a.kind === 'test' ? 'tests' : 'quizzes', a.refId);
  if (src && a.kind === 'test') return regNoticeWrap(anPage(src, a));
  return pageHead('Your result', a.title, [['Online Tests', 'tests'], ['Result']]) + `<div class="container page-body"><div class="quiz-shell">${regNotice()}${resultHero(a, 'Score')}<h3 class="mt32">Detailed solutions</h3>${reviewList(src ? src.questions : [], a.answers, a.kind, a.refId)}</div></div>`;
};

/* ===== Assignment modal ===== */
function openAssignment(id) {
  const a = byId('assignments', id); if (!a) return;
  const s = ((S.mySub && S.mySub.items) || {})[id];
  const can = isRegistered() && canSaveOwn() && !(s && s.grade != null && s.grade !== '');
  const m = openModal({
    title: h(a.title), size: 'wide',
    body: `<div class="flex wrap mb16">${subjBadge(a.subject)}<span class="badge">${h(a.maxMarks)} marks</span><span class="badge ${a.due && new Date(a.due) < new Date() ? 'b-red' : 'b-amber'}">Due ${fmtDT(a.due)}</span></div>
      <div class="prose" style="white-space:pre-wrap;font-size:14.5px;background:var(--surface-2);padding:16px;border-radius:12px">${h(a.desc)}</div>
      ${s && s.feedback ? `<div class="explain"><b>Teacher feedback ${s.grade != null && s.grade !== '' ? `· ${h(s.grade)}/${h(a.maxMarks)}` : ''}</b><div class="mt8">${h(s.feedback)}</div></div>` : ''}
      ${!isRegistered() ? `<div class="notice info mt16">${icon('info', 18)}<div><a class="link" href="#login" data-close-modal>Create your student profile</a> to submit assignments.</div></div>` : `
      <form data-form="assignment" data-id="${h(id)}" class="mt24"><div class="field"><label>Your answer</label><textarea class="textarea" name="text" style="min-height:180px" ${can ? '' : 'disabled'} placeholder="Type your solutions here…">${h(s?.text || '')}</textarea></div>
      <div class="field"><label>Link to your work (optional)</label><input class="input" name="link" ${can ? '' : 'disabled'} placeholder="https://drive.google.com/… (scanned pages, doc, etc.)" value="${h(s?.link || '')}"><span class="hint">Share a link to photos or a document of your handwritten work.</span></div>
      ${s ? `<p class="small muted">Last submitted ${fmtDT(s.at)}</p>` : ''}</form>`}`,
    foot: isRegistered() && can ? `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-submit-assign>${s ? 'Update submission' : 'Submit assignment'}</button>` : `<button class="btn btn-ghost" data-close>Close</button>`,
  });
  m.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeModal());
  m.querySelector('[data-close-modal]')?.addEventListener('click', () => closeModal());
  const btn = m.querySelector('[data-submit-assign]');
  if (btn) btn.onclick = async () => {
    const f = m.querySelector('form'); const text = f.text.value.trim(), link = f.link.value.trim();
    if (!text && !link) return toast('Write your answer or add a link first.', 'err');
    if (link && !safeUrl(link)) return toast('Links must start with https://', 'err');
    btn.disabled = true;
    try { await updateMyDoc('submissions', d => { d.name = myResult()?.name || d.name; d.items = d.items || {}; d.items[id] = { ...(d.items[id] || {}), text, link, at: nowISO(), title: a.title }; return d; }); closeModal(); toast('Assignment submitted.'); } catch { btn.disabled = false; }
  };
}
