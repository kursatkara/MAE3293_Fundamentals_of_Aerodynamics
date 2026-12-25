#!/usr/bin/env node
/*
  Checks of the playgrounds (src/playgrounds/<slug>/figure.js) without a browser:
  1. every state that the tutorial and the questions show, and sweeps of every slider at three settings of the others, can be drawn,
     with finite coordinates and no NaN or undefined in a text;
  2. every explanation found on a grid of points over the figure has an equation that shared/texmath.js can set;
  3. numbers quoted in the texts of the nozzle, oblique-wave, shock-reflection, cone, airfoil and cylinder playgrounds, and closed forms of potential flow,
     against the values the figures use.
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
    for (const h of b.handles || []) { const q = h.to(h.x, h.y); if (![h.x, h.y, ...(typeof q === 'object' ? Object.values(q).filter(x => typeof x !== 'string') : [q])].every(Number.isFinite)) fail(`${name}: handle ${h.name}`); }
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
/* shock reflection: the limits of regular and Mach reflection, the triple point, two streams that meet, and the quoted numbers */
const S = load(course.playgrounds.find(P => P.slug === 'shock-reflection-interaction')), T = S.game.theory, core = require('../src/shared/core.js');
// the shock angles at M = 4.96 are the limits given in the literature for the experiments at that Mach number
chk('reflection: detachment at M = 4.96, beta', w(4.96, T.detach(4.96) / D).beta / D, 39.3, 0.05); chk('reflection: von Neumann at M = 4.96, beta', w(4.96, T.neumann(4.96) / D).beta / D, 30.9, 0.05);
chk('reflection: one limit only at M = 2.2', T.neumann(2.2) == null ? 0 : 1, 0, 0); chk('reflection: two limits at M = 2.3', T.neumann(2.3) == null ? 0 : 1, 1, 0);
chk('reflection: detachment at M = 2.5', T.detach(2.5) / D, 17.9, 0.06); chk('reflection: detachment at M = 4', T.detach(4) / D, 25.6, 0.05); chk('reflection: von Neumann at M = 4', T.neumann(4) / D, 20.9, 0.06); chk('reflection: M2 at M = 2.5, 19 deg', w(2.5, 19).M2, 1.69, 0.005);
for (const [M, th, Phi, m2] of [[3, 10, 21.8, 2.51], [2, 10, 39.4, 1.64]]) { const i = w(M, th); chk(`reflection: angle to the wall, M = ${M}`, w(i.M2, th).beta / D - th, Phi, 0.05); chk(`reflection: M2, M = ${M}`, i.M2, m2, 0.006); }
{ const i = w(4, 23), r = w(i.M2, 23), t = T.triple(4, 23 * D); chk('reflection: regular p3/p1 at M = 4, 23 deg', i.p21 * r.p21, 22.5, 0.05); chk('reflection: Mach p3/p1 at M = 4, 23 deg', t.w.p * t.r.p, 18.5, 0.05); }
for (const [M, th, h] of [[3, 23, 0.212], [2.5, 19, 0.112], [3.5, 23, 0.087], [4.5, 26, 0.159]]) chk(`stem height at M = ${M}, ${th} deg, separate solution`, T.stemHeight(M, th * D), h, 0.03);
let worst = 0; for (const [M, th] of [[2, 15], [2.5, 19], [3, 22], [4, 24], [4.5, 26]]) { const t = T.triple(M, th * D), i = w(M, th), r = core.shockFromBeta(i.M2, t.r.b, g), s = core.shockFromBeta(M, t.s.b, g); worst = Math.max(worst, Math.abs(i.p21 * r.p21 / s.p21 - 1), Math.abs(th * D - r.theta - s.theta)); } chk('triple point: pressures and directions agree', worst, 0, 1e-8);
worst = 0; for (const [M, u, l] of [[3, 10, 20], [3, 5, 15], [2, 6, 4], [4.5, 15, 10]]) { const A = w(M, u), B = w(M, l), x = core.slip(A.M2, A.p21, -u * D, B.M2, B.p21, l * D, g), y = T.meet(A.M2, A.p21, -u * D, B.M2, B.p21, l * D); worst = Math.max(worst, Math.abs(x.phi - y.d), Math.abs(x.p / (A.p21 * y.u.p) - 1)); } chk('crossing shocks: against slip() of core.js', worst, 0, 1e-8);
const speed = M => M / Math.sqrt(1 + 0.2 * M * M);
{ const A = w(3, 10), B = w(3, 20), y = T.meet(A.M2, A.p21, -10 * D, B.M2, B.p21, 20 * D); chk('crossing at M = 3, 20 and 10 deg: p/p1', A.p21 * y.u.p, 6.52, 0.005); chk('crossing: direction, deg', y.d / D, 9.7, 0.05); chk('crossing: speeds, %', 100 * (speed(y.u.M) / speed(y.l.M) - 1), 1.5, 0.05); }
{ const A = w(3, 10), B = w(A.M2, 10), y = T.meet(3, 1, 0, B.M2, A.p21 * B.p21, 20 * D); chk('merging at M = 3: total pressure above, %', 100 * y.u.p0, 79.3, 0.05); chk('merging: total pressure below, %', 100 * A.p0r * B.p0r * y.l.p0, 94.0, 0.05); chk('merging: speeds, %', 100 * (speed(y.l.M) / speed(y.u.M) - 1), 3.0, 0.05); }

/* cone against wedge: the quoted numbers */
{ const Q = load(course.playgrounds.find(P => P.slug === 'cones-and-wedges')).game.theory.solved, q = (M, t) => Q({ M, t }), d = x => x / D;
  for (const [t, bc, bw] of [[5, 30.1, 34.3], [10, 31.2, 39.3], [20, 37.8, 53.4]]) { chk(`cone of ${t} deg at M = 2: beta`, d(q(2, t).cone.b), bc, 0.05); chk(`wedge of ${t} deg at M = 2: beta`, d(q(2, t).wedge.b), bw, 0.05); }
  const a = q(2, 10), b = q(2, 20), c = q(4, 20), e = q(2, 30), h = q(2, 40);
  for (const [name, x, ref, tol] of [['10 deg, cone pc/p1', a.cone.pc, 1.29, 0.005], ['10 deg, wedge p2/p1', a.wedge.pc, 1.71, 0.005], ['20 deg, behind the shock', b.cone.p2, 1.59, 0.005], ['20 deg, on the surface', b.cone.pc, 1.91, 0.005], ['20 deg, turn at the shock', d(b.cone.turn), 8.6, 0.05],
    ['M = 4, beta', d(c.cone.b), 26.5, 0.05], ['M = 4, pc/p1', c.cone.pc, 4.01, 0.005], ['M = 2, normal Mach number', 2 * Math.sin(b.cone.b), 1.23, 0.005], ['M = 4, normal Mach number', 4 * Math.sin(c.cone.b), 1.78, 0.005], ['30 deg, beta', d(e.cone.b), 48.1, 0.05], ['30 deg, wedge detached', e.wedge ? 1 : 0, 0, 0],
    ['largest cone angle', d(e.most.cone), 40.7, 0.05], ['largest wedge angle', d(e.most.wedge), 23.0, 0.05], ['40 deg, surface Mach number', h.cone.Mc, 0.81, 0.005]]) chk('cone: ' + name, x, ref, tol); }

/* supersonic airfoils: the quoted numbers, limits, and linear theory for thin airfoils at small angles */
{ const { solved } = load(course.playgrounds.find(P => P.slug === 'supersonic-airfoils')).game.theory, q = (M, a, e) => solved({ M, a, e });
  const p2 = q(2, 5, 0), p4 = q(4, 5, 0), t0 = q(2, 4, 0), t5 = q(2, 4, 5), p12 = q(3, 12, 0), big = q(3, 15, 10), par = q(2, 5, 5);
  for (const [name, x, ref, tol] of [['plate, M = 2, 5 deg: cd', p2.cd, 0.0177, 5e-5], ['p below', p2.f[2].p, 1.32, 0.005], ['p above', p2.f[0].p, 0.75, 0.005], ['cl at M = 2', p2.cl, 0.202, 5e-4], ['cl at M = 4', p4.cl, 0.092, 5e-4], ['plate at 4 deg: cd', t0.cd, 0.0113, 5e-5], ['diamond at 4 deg: cd', t5.cd, 0.0294, 5.1e-5], ['change of lift, %', 100 * (t5.cl / t0.cl - 1), 1.4, 0.05],
    ['M = 3, 12 deg: cl', p12.cl, 0.308, 5e-4], ['its linear cl', p12.lin.cl, 0.296, 5e-4], ['Cp below', p12.cp[2], 0.213, 5e-4], ['Cp above', p12.cp[0], -0.102, 5e-4], ['linear Cp', p12.lin.cp[2], 0.148, 5e-4], ['center of pressure of the plate', p2.xcp, 0.5, 1e-9], ['alpha = eps: p on face 1', par.f[0].p, 1, 1e-9], ['M = 3, 15 deg, eps = 10: cd', big.cd, 0.171, 5e-4], ['its linear cd', big.lin.cd, 0.141, 5e-4]]) chk('airfoils: ' + name, x, ref, tol);
  // streamlines next to the airfoil stay outside it and leave in the direction of the wake
  let inB = 0, way = 0; for (const [M, a, e] of [[2, 4, 5], [2, 8, 5], [5, 0, 15], [3, 15, 10], [4, 20, 0], [5, 12, 5]]) for (const S of q(M, a, e).sides) { let x = -250, h = S.P[0][1] + 6; const wall = x => { for (let i = 0; i < 2; i++) if (x >= S.P[i][0] && x <= S.P[i + 1][0]) return S.P[i][1] + (S.P[i + 1][1] - S.P[i][1]) * (x - S.P[i][0]) / (S.P[i + 1][0] - S.P[i][0]); return -1e9; };
    while (x < 560) { const u = S.vel(x, h); x += u[0] / 2; h += u[1] / 2; inB = Math.max(inB, wall(x) - h); } const u = S.vel(x, h); way = Math.max(way, Math.abs(Math.atan2(u[1], u[0]) - S.k * q(M, a, e).d)); }
  chk('airfoils: depth of a streamline inside the body', inB, 0, 0); chk('airfoils: direction behind the airfoil', way, 0, 1e-9);
  const small = q(2, 0.1, 0.1); chk('airfoils: thin limit, cl over linear', small.cl / small.lin.cl, 1, 1e-3); chk('airfoils: thin limit, cd over linear', small.cd / small.lin.cd, 1, 1e-2); }

/* lifting cylinder: the quoted numbers, and the pressure integral against the theorem of Kutta and Joukowski */
{ const { flow } = load(course.playgrounds.find(P => P.slug === 'lifting-cylinder')).game.theory, F = flow({ V: 1, R: 1, G: 6 }), q = (G, V = 1, R = 1) => flow({ G, V, R }), at = F => Math.asin(F.g) / D;
  for (const [name, x, ref, tol] of [['speed at the top', F.top, 2.95, 0.006], ['speed at the bottom', F.low, 1.05, 0.006], ['stagnation angle at 6', at(F), 28.5, 0.05], ['at 12', at(q(12)), 72.7, 0.05], ['they meet at', 4 * Math.PI, 12.57, 0.005], ['depth at 16', -q(16).stag[0][1], 2.06, 0.005], ['cl at V = 1', F.cl, 6, 1e-9], ['cl at V = 2', q(6, 2).cl, 3, 1e-9], ['lift in air', F.lift, 7.35, 1e-9], ['cl where they meet', q(12.566).cl, 12.6, 0.05]]) chk('cylinder: ' + name, x, ref, tol);
  let off = 0, dr = 0, sp = 0, ps = 0; for (const [G, V, R] of [[0, 1, 1], [6, 1, 1], [16, 1, 1], [9, 2.5, 0.6], [25, 1, 0.5]]) { const F = q(G, V, R), N = 720; let L = 0, d = 0; for (let i = 0; i < N; i++) { const t = 2 * Math.PI * (i + 0.5) / N; L -= F.cp(t) * Math.sin(t) * Math.PI / N; d -= F.cp(t) * Math.cos(t) * Math.PI / N; const u = F.vel(R * Math.cos(t), R * Math.sin(t)); ps = Math.max(ps, Math.abs(u[0] * Math.cos(t) + u[1] * Math.sin(t)), Math.abs(Math.hypot(...u) - Math.abs(F.slip(t)))); }
    off = Math.max(off, Math.abs(L - F.cl)); dr = Math.max(dr, Math.abs(d)); F.stag.forEach(z => { sp = Math.max(sp, Math.hypot(...F.vel(...z))); }); const h = 1e-5, x = 1.3, y = -0.9, u = F.vel(x, y); ps = Math.max(ps, 1e-3 * Math.abs((F.psi(x, y + h) - F.psi(x, y - h)) / (2 * h) - u[0]), 1e-3 * Math.abs((F.psi(x + h, y) - F.psi(x - h, y)) / (2 * h) + u[1])); }
  chk('cylinder: pressure integral against Γ/(RV)', off, 0, 1e-9); chk('cylinder: drag', dr, 0, 1e-9); chk('cylinder: speed at the stagnation points', sp, 0, 1e-9); chk('cylinder: surface and stream function', ps, 0, 1e-9); }

/* Joukowski airfoil: the quoted numbers, and the pressure integrals against the closed forms of lift and moment */
{ const { flow } = load(course.playgrounds.find(P => P.slug === 'joukowski-airfoil')).game.theory, q = (e, h, a, k = 100, l = 1) => flow({ e, h, a, k, l }), sym = q(0.1, 0, 8), cam = q(0.1, 0.1, 4), at5 = q(0.1, 0.1, 5), free = q(0.1, 0, 8, 0), place = F => { const s = F.stag[1], z = F.map(F.zeta([F.a * Math.cos(s), F.a * Math.sin(s)])); return [(z[0] - F.x0) / F.c, z[1]]; };
  for (const [name, x, ref, tol] of [['cl at 8 deg', sym.cl, 0.954, 5e-4], ['speed at the edge, 8 deg', sym.atEdge, 0.90, 0.005], ['speed at the edge, 0 deg', q(0.1, 0, 0).atEdge, 1 / 1.1, 1e-9], ['symmetric at 4 deg: cl', q(0.1, 0, 4).cl, 0.48, 0.005], ['cambered at 4 deg: cl', cam.cl, 1.10, 0.005], ['its camber, %', 100 * cam.m, 4.5, 0.06], ['its zero lift, deg', -cam.beta / D, -5.2, 0.05], ['its thickness, %', 100 * cam.t, 12, 0.5], ['more lift than thin airfoil theory, %', 100 * (at5.cl / (2 * Math.PI * (5 * D + at5.beta)) - 1), 9, 0.5],
    ['thickness at 0.05', 100 * q(0.05, 0, 4).t, 6, 0.5], ['thickness at 0.2', 100 * q(0.2, 0, 4).t, 21.5, 0.05], ['cl at 0.05', q(0.05, 0, 4).cl, 0.459, 5e-4], ['cl at 0.2', q(0.2, 0, 4).cl, 0.511, 5e-4], ['gain, %', 100 * (q(0.2, 0, 4).cl / q(0.05, 0, 4).cl - 1), 11, 0.5], ['flat plate: cl', q(0, 0, 5).cl, 2 * Math.PI * Math.sin(5 * D), 1e-9], ['flat plate: chord', q(0, 0, 5).c, 4, 1e-9], ['flat plate: moment about c/4', q(0, 0, 5).cm, 0, 1e-9], ['thickness over shift, small', q(0.002, 0, 0).t / 0.002, 3 * Math.sqrt(3) / 4, 0.01],
    ['no circulation: rear point on the upper side', place(free)[1] > 0 ? 1 : 0, 1, 0], ['no circulation: where, x/c', place(free)[0], 0.994, 5e-4], ['Kutta value: where, x/c', place(at5)[0], 1, 1e-9]]) chk('Joukowski: ' + name, x, ref, tol);
  let dl = 0, dd = 0, dm = 0, vv = 0; for (const [e, h, a, k, l] of [[0.1, 0.1, 5, 100, 1], [0.2, 0, 10, 100, 1], [0.05, 0.2, -4, 100, 1], [0.1, 0.1, 5, 60, 0.5], [0.1, 0.05, 8, 130, 0]]) { const F = q(e, h, a, k, l), N = 4000, al = a * D; let X = 0, Y = 0, m = 0; const z = t => F.map([-e + F.a * Math.cos(t), h + F.a * Math.sin(t)]);
    for (let i = 0; i < N; i++) { const t = i => -F.beta + 2 * Math.PI * i / N, p = z(t(i)), r = z(t(i + 1)), c = z(t(i + 0.5)), cp = 1 - F.speed(t(i + 0.5)) ** 2, u = -cp * (r[1] - p[1]), w = cp * (r[0] - p[0]); X += u; Y += w; m -= (c[0] - F.x0 - F.c / 4) * w - c[1] * u; }
    dl = Math.max(dl, Math.abs((Y * Math.cos(al) - X * Math.sin(al)) / F.c - F.cl)); dd = Math.max(dd, Math.abs(X * Math.cos(al) + Y * Math.sin(al)) / F.c); dm = Math.max(dm, Math.abs(m / F.c ** 2 - F.cm));
    for (const p of [[2.6, 1], [-1, 1.3], [0.3, -1.4]]) { const s = 1e-5, ps = z => F.psi(...F.toX(F.back(z))), u = F.vel(p), o = ps(p); vv = Math.max(vv, Math.abs((ps([p[0] - s * Math.sin(al), p[1] + s * Math.cos(al)]) - o) / s - u[0]), Math.abs((ps([p[0] + s * Math.cos(al), p[1] + s * Math.sin(al)]) - o) / s + u[1])); } }
  chk('Joukowski: pressure integral against 2Γ/(Vc)', dl, 0, 1e-4); chk('Joukowski: drag', dd, 0, 1e-4); chk('Joukowski: moment against Blasius', dm, 0, 1e-4); chk('Joukowski: velocity against the stream function', vv, 0, 1e-4); }

/* thin airfoil theory: the quoted numbers, the integrals, and the limit of the panel method for a thin airfoil */
{ const { theory, panels, moment } = load(course.playgrounds.find(P => P.slug === 'thin-airfoil-theory')).game.theory, v = o => ({ a: 4, m: 0, p: 0.4, d: 0, xh: 0.8, t: 12, ...o }), q = o => theory(v(o)), pan = o => panels(v(o)).P(v(o).a * D), c4 = q({ m: 0.04 }), n = q({ m: 0.02 }), gain = t => 100 * (pan({ t }).clGamma / q({}).cl - 1), f = q({ a: 0, d: 10 }), up = q({ m: 0.02, d: -5 }), mid = q({ a: 0, m: 0.04, p: 0.5 }), P3 = q({ m: 0.04, p: 0.3 }), P7 = q({ m: 0.04, p: 0.7 });
  for (const [name, x, ref, tol] of [['NACA 2412 zero lift, deg', n.a0 / D, -2.077, 5e-4], ['4% camber zero lift, deg', c4.a0 / D, -4.15, 0.005], ['cl without camber', q({}).cl, 0.44, 0.005], ['cl with 4% camber', c4.cl, 0.89, 0.005], ['moment of 2% camber', n.cm, -0.053, 5e-4], ['panels at 0 deg', moment(pan({ a: 0, m: 0.02 })), -0.055, 5e-4], ['panels at 8 deg', moment(pan({ a: 8, m: 0.02 })), -0.068, 5e-4],
    ['p = 0.3: cl', P3.cl, 0.86, 0.005], ['p = 0.7: cl', P7.cl, 1.11, 0.005], ['gain, %', 100 * (P7.cl / P3.cl - 1), 29, 0.5], ['moments, ratio', P7.cm / P3.cm, 2, 0.05], ['whole airfoil at 10 deg', q({ a: 10 }).cl, 1.10, 0.005], ['flap at 10 deg', f.cl, 0.61, 0.005], ['flap effectiveness', f.tau, 0.55, 0.001], ['Δcl against 2πτ tan δ', f.cl, 2 * Math.PI * f.tau * Math.tan(10 * D), 1e-9], ['panels, 4% thick, more lift, %', gain(4), 3, 0.5], ['12% thick', gain(12), 10, 0.5],
    ['p = 0.5 at 0 deg: A0', mid.A0, 0, 1e-9], ['its center of pressure', mid.xcp, 0.5, 1e-9], ['flap up by 5 deg: moment', up.cm, 0.003, 5e-4]]) chk('thin airfoil: ' + name, x, ref, tol);
  let coef = 0, load1 = 0; for (const o of [{ m: 0.02 }, { m: 0.06, p: 0.2, d: 20, xh: 0.6 }, { m: 0.04, p: 0.7, d: -10, xh: 0.9 }]) { const T = q(o), N = 40000, I = [0, 0, 0]; let L = 0, M = 0; for (let i = 0; i < N; i++) { const t = Math.PI * (i + 0.5) / N, x = (1 - Math.cos(t)) / 2, s = T.slope(x); for (let k = 0; k < 3; k++) I[k] += s * Math.cos(k * t) / N; if (i % 10 === 5) { const g = T.gamma(t) * Math.sin(t) / 2 * Math.PI / (N / 10); L += 2 * g; M -= 2 * g * (x - 0.25); } }
    coef = Math.max(coef, Math.abs(T.al - I[0] - T.A0), Math.abs(2 * I[1] - T.A[0]), Math.abs(2 * I[2] - T.A[1])); load1 = Math.max(load1, Math.abs(L - T.cl), Math.abs(M - T.cm)); }
  chk('thin airfoil: coefficients against quadrature', coef, 0, 1e-4); chk('thin airfoil: load against cl and cm', load1, 0, 2e-3); const g = t => pan({ m: 0.02, t }).clGamma; chk('thin airfoil: panels, thickness to zero', 2 * g(4) - g(8), n.cl, 0.003); }

/* compressibility corrections: the quoted numbers, textbook values, and what the three rules share */
{ const { solved, correct, critical, limit, local, full } = load(course.playgrounds.find(P => P.slug === 'compressibility-corrections')).game.theory, PG = 'Prandtl-Glauert', KT = 'Kármán-Tsien', q = (foil, a, M, rule = PG) => solved({ foil: 'NACA ' + foil, a, M, rule }), s = q('2412', 2, 0.55), six = q('2412', 2, 0.6), o0 = q('0012', 0, 0.8), o4 = q('0012', 4, 0.5);
  for (const [name, x, ref, tol] of [['Cp0 = -0.3 at M = 0.6', correct(PG, -0.3, 0.6), -0.375, 1e-9], ['Mcr for Cp0 = -0.43', limit(PG, -0.43), 0.737, 5e-4], ['factor at 0.3', correct(PG, 1, 0.3), 1.05, 0.005], ['factor at 0.5', correct(PG, 1, 0.5), 1.155, 5e-4], ['cl at M = 0.1', q('2412', 2, 0.1).cl, 0.50, 0.005], ['cl at M = 0.6', six.cl, 0.62, 0.005], ['growth, %', 100 * (six.cl / q('2412', 2, 0.1).cl - 1), 25, 0.7],
    ['0.55, Prandtl-Glauert', s.low[PG], -0.99, 0.005], ['0.55, Karman-Tsien', s.low[KT], -1.07, 0.005], ['0.55, Laitone', s.low.Laitone, -1.22, 0.005], ['0.6, Prandtl-Glauert', six.low[PG], -1.03, 0.005], ['0.6, Karman-Tsien', six.low[KT], -1.15, 0.005], ['critical Cp at 0.6', critical(0.6), -1.29, 0.005], ['2412 at 2 deg: Mcr', six.Mcr, 0.638, 5e-4],
    ['0006: Mcr', q('0006', 0, 0.6).Mcr, 0.83, 0.005], ['0018: Mcr', q('0018', 0, 0.6).Mcr, 0.68, 0.005], ['0012: Mcr', o0.Mcr, 0.74, 0.005], ['0012 at 4 deg: Mcr', o4.Mcr, 0.54, 0.005], ['0012: lowest Cp0', o0.least.cp, -0.41, 0.005], ['0012 at 4 deg: lowest Cp0', o4.least.cp, -1.47, 0.005], ['0012 at 0.8: supersonic', o0.fast > 1 && q('0012', 0, 0.7).fast < 1 ? 1 : 0, 1, 0]]) chk('corrections: ' + name, x, ref, tol);
  let son = 0, stop = 0, agree = 0, order = 0; for (let M = 0.1; M < 0.95; M += 0.05) { const p = core.p0p(M, g) / core.p0p(1, g); son = Math.max(son, Math.abs((p - 1) / (0.7 * M * M) - critical(M)), Math.abs(local(critical(M), M) - 1)); stop = Math.max(stop, local(full(M) * (1 - 1e-12), M), Math.abs(local(0, M) - M)); const c = -1e-6, v = [PG, KT, 'Laitone'].map(r => correct(r, c, M) / c); agree = Math.max(agree, Math.abs(v[1] / v[0] - 1), Math.abs(v[2] / v[0] - 1)); const w = [PG, KT, 'Laitone'].map(r => correct(r, -0.2, M)); if (w.every(x => x != null) && !(w[0] > w[1] && w[1] > w[2])) order++; }
  chk('corrections: critical Cp against core.js', son, 0, 1e-9); chk('corrections: local M at stagnation and in the stream', stop, 0, 1e-4); chk('corrections: the rules agree for small Cp', agree, 0, 1e-4); chk('corrections: Laitone strongest, Prandtl-Glauert weakest', order, 0, 0); }

/* Pitot tube and Venturi: the quoted numbers */
{ const { duct, mm } = load(course.playgrounds.find(P => P.slug === 'pitot-tube-venturi')).game.theory, q = o => duct({ V: 30, r: 0.5, x: 0.1, rho: 1.225, ...o }), a = q({}), b = q({ x: 0.47 }), c = q({ V: 40, r: 0.35 });
  for (const [name, x, ref, tol] of [['twice the speed, Venturi', a.drop / q({ V: 15 }).drop, 4, 1e-9], ['twice the speed, Pitot', a.qp / q({ V: 15 }).qp, 4, 1e-9], ['reading at the inlet, mm', mm(a.qp), 56, 0.5], ['reading in the throat, mm', mm(b.qp), 225, 0.5], ['speed in the throat', b.Vp, 60, 1e-9], ['drop over q1', a.drop / a.q1, 3, 1e-9], ['half the density', q({ rho: 0.6125 }).qp / a.qp, 0.5, 1e-9], ['indicated speed, %', 100 * Math.sqrt(0.5), 71, 0.5],
    ['throat 0.70, mm', mm(q({ r: 0.7 }).drop), 59, 0.5], ['throat 0.35, mm', mm(q({ r: 0.35 }).drop), 403, 0.5], ['their ratio', q({ r: 0.35 }).drop / q({ r: 0.7 }).drop, 7, 0.15], ['throat Mach number at 40 m/s', c.M2, 0.34, 0.005], ['its error in pressure, %', 100 * ((1 + 0.2 * c.M2 ** 2) ** 3.5 - 1) / (0.7 * c.M2 ** 2) - 100, 3, 0.2]]) chk('Pitot and Venturi: ' + name, x, ref, tol);
  let off = 0; for (let x = 0; x <= 1; x += 0.01) off = Math.max(off, Math.abs(a.p(x) + a.q(x) - a.p0), Math.abs(a.speed(x) * a.area(x) - 30)); chk('Pitot and Venturi: Bernoulli and continuity along the duct', off, 0, 1e-9); }

/* Mach waves: the quoted numbers, and the arrival times against a search */
{ const { heard } = load(course.playgrounds.find(P => P.slug === 'mach-waves-sonic-boom')).game.theory, q = (M, x = 0, h = 10) => heard({ M, x, h }), a = q(2), b = q(1.6);
  for (const [name, x, ref, tol] of [['mu at M = 2', a.mu / D, 30, 1e-4], ['ahead at M = 2, km', a.ahead, 17, 0.5], ['delay at M = 2, s', a.delay, 25, 0.5], ['delay at M = 1.2, s', q(1.2).delay, 16, 0.5], ['delay at M = 3, s', q(3).delay, 28, 0.5], ['h/a, s', 10 / 0.34, 29, 0.5], ['sent from at M = 1.6, km', b.sent, -8, 0.05], ['ahead at M = 1.6, km', b.ahead, 12.5, 0.02], ['two sounds after the boom', q(1.6, 25).X.length, 2, 0], ['none before it', q(1.6, 12).X.length, 0, 0], ['one below M = 1', q(0.5, -5).X.length, 1, 0]]) chk('sonic boom: ' + name, x, ref, tol);
  let least = 0, back = 0, tone = 0; for (const M of [1.1, 1.6, 2, 3]) for (const h of [2, 10, 15]) { const s = q(M, 0, h); let t = 1e9; for (let X = -60; X < 5; X += 0.001) t = Math.min(t, s.arrive(X)); least = Math.max(least, Math.abs(t - s.delay)); } for (const M of [0.3, 0.8, 1.2, 1.6, 3]) for (const x of [-10, 5, 20, 34]) { const s = q(M, x); s.X.forEach((X, i) => { back = Math.max(back, Math.abs(s.arrive(X) - s.now)); const d = 1e-5; tone = Math.max(tone, Math.abs(d / s.V / (s.arrive(X + d / 2) - s.arrive(X - d / 2)) / s.tones[i] - 1)); }); }
  chk('sonic boom: delay is the least arrival time', least, 0, 1e-5); chk('sonic boom: sound arrives when it should', back, 0, 1e-9); chk('sonic boom: pitch against the slope of the arrival time', tone, 0, 1e-4); }

/* potential flow: against closed forms */
const F0 = load(course.playgrounds.find(P => P.slug === 'potential-flow-builder')).game, { field, setup } = F0.theory, base = name => ({ ...setup(name) }), TAU = 2 * Math.PI;
{ const f = field(base('Source in a stream')); chk('half-body: nose ahead of the source', -1.5 - f.stag[0][0], 4 / TAU, 1e-6); worst = 0; for (const l of f.body.sides) for (const q of l.pts) { const th = Math.atan2(Math.abs(q[1]), q[0] + 1.5); if (th > 0.3 && th < 3) worst = Math.max(worst, Math.abs(Math.abs(q[1]) - 4 * (1 - th / Math.PI) / 2)); } chk('half-body: the shape y = Λ(π − θ)/(2πV)', worst, 0, 2e-3); chk('half-body: lowest Cp', f.body.least, -0.587, 1e-3); }
{ const f = field(base('Rankine oval')), a = 1.5, m = 4 / TAU; let h = 1; for (let i = 0; i < 200; i++) h = 2 * m * Math.atan2(a, h) ; chk('Rankine oval: half length', f.body.long / 2, Math.sqrt(a * a + 2 * a * m), 1e-3); chk('Rankine oval: half height', f.body.high / 2, h, 2e-3); }
{ const f = field(base('Cylinder')); chk('cylinder: radius', f.body.high / 2, 1, 1e-3); chk('cylinder: lowest Cp', f.body.least, -3, 2e-3); const d = field({ ...base('Cylinder'), V: 2 }); chk('cylinder: radius at twice the stream', d.body.high / 2, Math.SQRT1_2, 1e-3); }
{ const f = field(base('Lifting cylinder')); chk('lifting cylinder: stagnation points, y', f.stag[0][1], -6 / (2 * TAU), 1e-4); chk('lifting cylinder: their radius', Math.hypot(...f.stag[0]), 1, 1e-4); chk('lifting cylinder: lowest Cp', f.body.least, 1 - (2 + 6 / TAU) ** 2, 5e-3);
  const p = f.body.pts; let L = 0, Dr = 0; for (let i = 1; i < p.length; i++) { const x = (p[i][0] + p[i - 1][0]) / 2, y = (p[i][1] + p[i - 1][1]) / 2, u = f.vel(x, y), P = -(u[0] ** 2 + u[1] ** 2) / 2; L -= P * (p[i][0] - p[i - 1][0]); Dr += P * (p[i][1] - p[i - 1][1]); } chk('lifting cylinder: ∮p dx against V Γ', Math.abs(L), 6, 0.02); chk('lifting cylinder: drag', Dr, 0, 0.02);
  const big = field({ ...base('Lifting cylinder'), s2: 15 }); chk('lifting cylinder, Γ > 4πVR: points outside', big.stag.filter(q => Math.hypot(...q) > 1).length, 1, 0); }
for (const name of ['Source near a wall', 'Vortex near a wall']) { const f = field(base(name)); worst = 0; for (let x = -5; x <= 5; x += 0.25) worst = Math.max(worst, Math.abs(f.vel(x, -2.5)[1])); chk(`${name}: flow through the wall`, worst, 0, 1e-12); }
{ let n = 0, off = 0; const kinds = ['Source or sink', 'Vortex', 'Doublet']; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let c = 0; c < 60; c++) { const v = { ...base('Stream only'), V: 0.5 + 1.5 * rnd() }; let deg = 0; for (let i = 1; i <= 6; i++) { v['k' + i] = kinds[Math.floor(3 * rnd())]; deg += v['k' + i] === 'Doublet' ? 2 : 1; v['x' + i] = -3 + 6 * rnd(); v['y' + i] = -2.5 + 5 * rnd(); v['s' + i] = -8 + 16 * rnd(); } const f = field(v); n += f.stag.length < deg - 1 ? 1 : 0; for (const q of f.stag) off = Math.max(off, Math.hypot(...f.vel(...q))); } chk('six random elements: speed at the points found', off, 0, 2e-3); chk('six random elements: cases with points missing', n, 0, 6); }
{ const c = F0.play.carry, a = setup('Cylinder'), b = c({ ...a, pick: 'Element 2' }, a), d = c({ ...b, kind: 'Vortex' }, b), e = c({ ...d, s: 6 }, d); chk('builder: a new vortex goes to element 2', e.k2 === 'Vortex' && e.s2 === 6 && e.s1 === 6.283 && e.start === 'Your own' ? 1 : 0, 1, 0); const f = c({ ...e, x1: 1, y1: 0.5, pick: 'Element 1' }, e); chk('builder: a dragged element is the one to change', f.kind === 'Doublet' && f.s === 6.283 && f.x1 === 1 ? 1 : 0, 1, 0); }
console.log(bad ? bad + ' playground checks FAILED' : 'all playground checks pass'); process.exit(bad ? 1 : 0);
