#!/usr/bin/env node
/*
  Checks of the playgrounds (src/playgrounds/<slug>/figure.js) without a browser:
  1. every state that the tutorial and the questions show, and sweeps of every slider at three settings of the others, can be drawn,
     with finite coordinates and no NaN or undefined in a text;
  2. every explanation found on a grid of points over the figure has an equation that shared/texmath.js can set;
  3. numbers quoted in the texts of the nozzle and oblique-wave playgrounds, and reference values from Anderson's tables and
     examples, against the values the figures use.
  Run: npm run check  (exit code 1 on any failure)
*/
const fs = require('fs'), path = require('path');
const SRC = path.resolve(__dirname, '../src'), course = JSON.parse(fs.readFileSync(path.join(SRC, 'course.json'), 'utf8'));
const rd = f => fs.readFileSync(path.join(SRC, f), 'utf8').split('\n').filter(l => !/module\.exports/.test(l)).join('\n');
const tex = require('../src/shared/texmath.js');
const known = new Set();                // equations already set
let bad = 0; const fail = m => { bad++; if (bad < 40) console.log('BAD ' + m); };
const load = P => new Function(['core.js', 'quasi1d.js', 'figures.js', ...(P.scripts || [])].map(f => rd('shared/' + f)).join('\n') + rd(`playgrounds/${P.slug}/figure.js`)
  + '\nreturn { Play, game: Play.list[0], nozzle, critical, NS, oblique, pm, D };')();

for (const P of course.playgrounds) {
  const { Play, game } = load(P), first = Object.fromEntries(game.params.map(p => [p.name, p.v])), widthOf = (t, s) => t.length * s * 0.5; let states = 0, tips = 0, outside = 0;
  if (game.id !== P.slug) fail(`${P.slug}: the figure is named ${game.id}`);
  const see = (v, deep, where) => {
    let b; const name = `${P.slug}, ${where}, ${JSON.stringify(v)}`; states++;
    if (game.play.carry) v = game.play.carry(v, v);
    try { b = Play.build(game.id, v, widthOf, []); } catch (e) { if (!e.theory) fail(`${name}: ${e.message}`); outside++; return; }
    for (const m of b.marks) {
      const q = m.pts ? m.pts.flat() : m.arrow ? m.arrow.flat() : [m.x, m.y, m.size]; if (!q.every(Number.isFinite)) { fail(`${name}: a coordinate is not finite`); break; }
      if (m.text != null && /NaN|undefined|Infinity|null/.test(m.text)) { fail(`${name}: text "${m.text}"`); break; }
    }
    if (/NaN|undefined|Infinity/.test(b.note)) fail(`${name}: note "${b.note}"`);
    for (const h of b.handles || []) if (![h.x, h.y, h.to(h.x, h.y)].every(Number.isFinite)) fail(`${name}: handle ${h.name}`);
    if (deep) for (let x = 15; x < 1600; x += 30) for (let y = 15; y < 900; y += 20) {
      const at = `${name}, at ${x}, ${y}`;
      try { const q = b.tip(x, y); if (q) { tips++; if (!known.has(q.tex)) { tex(q.tex); known.add(q.tex); } if (/NaN|undefined|Infinity/.test(q.tex + q.title + q.say)) fail(`${at}: ${q.title}: ${q.tex} ${q.say}`); }
        const u = b.flow && b.flow.at(x, y); if (u && !u.every(Number.isFinite)) fail(`${at}: velocity`); } catch (e) { fail(`${at}: ${e.message}`); return; }
    }
  };
  see(first, true, 'first values');
  const { steps = [], lesson = [], runs = [] } = game.play;
  steps.forEach((q, i) => { if (!(q.right >= 0 && q.right < q.pick.length)) fail(`${P.slug}: question ${i + 1} has no right answer`); const a = { ...first, ...q.from }, b = { ...a, ...q.set }; see(a, true, `question ${i + 1}`); see(q.vs ? { ...b, ref: a, tag: 'B' } : b, true, `answer ${i + 1}`); });
  let v = first; lesson.forEach((q, i) => { const a = { ...v, ...q.from }; v = { ...a, ...q.set }; see(q.vs ? { ...v, ref: a, tag: 'B' } : v, true, `tutorial ${i + 1}`); });
  runs.forEach(r => { let u = { ...first }; r.path(u).forEach(s => { u = { ...u, ...s.set }; see(u, true, r.name); }); });
  const sliders = game.params.filter(p => p.lo != null && !p.hidden), low = {}, high = {}; sliders.forEach(p => { const [a, b] = p.slide || [p.lo, p.hi]; low[p.name] = a + 0.15 * (b - a); high[p.name] = a + 0.85 * (b - a); });
  const choices = [{}, ...game.params.filter(p => p.of && !p.hidden).flatMap(p => p.of.map(o => ({ [p.name]: o })))];
  for (const p of sliders) { const [a, b] = p.slide || [p.lo, p.hi]; for (const base of [{}, low, high]) for (let i = 0; i <= 12; i++) see({ ...first, ...base, [p.name]: +(a + (b - a) * i / 12).toFixed(4) }, i % 6 === 0, 'sweep of ' + p.name); }
  for (const c of choices) for (const base of [{}, low, high]) see({ ...first, ...base, ...c }, true, 'choice');
  console.log('ok  ' + P.slug.padEnd(34), `${states} states, ${outside} of them outside the theory, ${tips} explanations`);
}

/* numbers quoted in the texts */
const chk = (name, v, ref, tol) => { const ok = Math.abs(v - ref) <= tol; if (!ok) bad++; console.log((ok ? 'ok  ' : 'BAD ') + name.padEnd(48), v.toFixed(5), 'ref', ref); };
const L = load(course.playgrounds.find(P => P.slug === 'converging-diverging-nozzle')), { nozzle, critical, NS, oblique, pm, D } = L, g = 1.4;
const k = critical(2, g); chk('nozzle Ae/At = 2: chokes at pB/p0', k.p1, 0.937, 5e-4); chk('nozzle Ae/At = 2: shock at the exit', k.p5, 0.513, 5e-4); chk('nozzle Ae/At = 2: design', k.p6, 0.0939, 5e-5);
for (const [pb, As, Ms, loss] of [[0.8, 1.30, 1.66, 13], [0.6, 1.76, 2.05, 30]]) { const n = nozzle(2, pb, g); chk(`nozzle pB/p0 = ${pb}: shock at A/At`, n.As, As, 0.005); chk(`nozzle pB/p0 = ${pb}: M ahead of it`, n.Ms, Ms, 0.005); chk(`nozzle pB/p0 = ${pb}: loss, %`, 100 * (1 - n.p02), loss, 0.5); }
const thrust = Ae => { const n = nozzle(Ae, 0.05, g); return Ae * (g * n.pe * n.Me ** 2 + n.pe - 0.05); };
let best = 1.1; for (let A = 1.1; A <= 6; A += 0.01) if (thrust(A) > thrust(best)) best = A; chk('nozzle pB/p0 = 0.05: area ratio of most thrust', best, 2.9, 0.05); chk('nozzle: loss of thrust at Ae/At = 6, %', 100 * (1 - thrust(6) / thrust(2.9)), 5, 0.5);
const w = (M, t) => oblique(M, t * D, g, false), a = w(2.5, 10), b = w(a.M2, 10), c = pm(a.M2, 10 * D, g);
chk('waves: beta at M = 2, 10 deg', w(2, 10).beta / D, 39.3, 0.05); chk('waves: beta at M = 4, 10 deg', w(4, 10).beta / D, 22.2, 0.05); chk('waves: normal Mach number at M = 2', w(2, 10).Mn1, 1.27, 0.005); chk('waves: normal Mach number at M = 4', w(4, 10).Mn1, 1.51, 0.005);
chk('waves: M2 at M = 2.5, 10 deg', a.M2, 2.09, 0.005); chk('waves: p2/p1 at M = 2.5, 10 deg', a.p21, 1.86, 0.005); chk('waves: loss of two corners, %', 100 * (1 - a.p0r * b.p0r), 4.0, 0.05); chk('waves: loss of one corner, %', 100 * (1 - w(2.5, 20).p0r), 14.5, 0.05);
chk('waves: up and down, M3', c.M2, 2.48, 0.005); chk('waves: up and down, p3/p1', a.p21 * c.p21, 1, 0.003); chk('waves: up and down, loss, %', 100 * (1 - a.p0r), 2.4, 0.05); const e = pm(2, 15 * D, g); chk('waves: 15 deg down at M = 2, M2', e.M2, 2.60, 0.005); chk('waves: 15 deg down at M = 2, p2/p1', e.p21, 0.39, 0.005);
console.log(bad ? bad + ' playground checks FAILED' : 'all playground checks pass'); process.exit(bad ? 1 : 0);
