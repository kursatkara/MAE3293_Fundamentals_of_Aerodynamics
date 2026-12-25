(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, solve, stream, num, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, sqrt, abs, min, max, hypot, atan2 } = Math;
  /* ---------- an incompressible pressure distribution, corrected for the Mach number ---------- */
  /* The incompressible Cp comes from the vortex panel method. Each rule turns it, point by point, into the Cp at the Mach number M.
     A rule gives null where it has no answer: a denominator that is not positive, or a pressure below vacuum. */
  const root = M => sqrt(1 - M * M), vacuum = M => -1 / (0.7 * M * M);
  const under = {                      // the denominators
    'Prandtl-Glauert': (c, M) => root(M),
    'Kármán-Tsien': (c, M) => root(M) + M * M / (1 + root(M)) * c / 2,
    'Laitone': (c, M) => root(M) + M * M * (1 + 0.2 * M * M) / (2 * root(M)) * c
  }, RULES = Object.keys(under), INK = { 'Prandtl-Glauert': BLUE, 'Kármán-Tsien': ORANGE, 'Laitone': GREEN };
  const correct = (rule, c, M) => { const d = under[rule](c, M), v = c / d; return d > 0 && v > vacuum(M) ? v : null; };
  const critical = M => (((1 + 0.2 * M * M) / 1.2) ** 3.5 - 1) / (0.7 * M * M), full = M => ((1 + 0.2 * M * M) ** 3.5 - 1) / (0.7 * M * M);      // Cp at the speed of sound, and at a stagnation point
  const local = (cp, M) => (cp >= full(M) ? 0 : sqrt(5 * ((1 + 0.2 * M * M) / (1 + 0.7 * M * M * cp) ** (2 / 7) - 1)));                     // isentropic flow from the free stream
  const limit = (rule, c) => solve(M => { const v = correct(rule, c, M); return v == null ? -1 : v - critical(M); }, 0.02, 0.9999);        // the critical Mach number for the lowest incompressible Cp
  function solved(v) {
    const P = C.panels(v.foil.slice(5), rad(v.a)), least = P.pts.reduce((a, b) => (b.cp < a.cp ? b : a)), a = rad(v.a);
    const pts = P.pts.map(q => { const cp = correct(v.rule, q.cp, v.M); return { ...q, c0: q.cp, cp, Ml: cp == null ? Infinity : local(cp, v.M) }; }), bad = pts.some(q => q.cp == null);
    const lift = l => { let x = 0, y = 0; l.forEach(q => { x += q.cp * q.s * sin(q.th); y -= q.cp * q.s * cos(q.th); }); return y * cos(a) - x * sin(a); };
    const crit = Object.fromEntries(RULES.map(r => [r, limit(r, least.cp)])), low = Object.fromEntries(RULES.map(r => [r, correct(r, least.cp, v.M)]));
    return { P, pts, least, crit, low, cl0: P.cl, cl: bad ? null : lift(pts), Mcr: crit[v.rule], over: v.M > crit[v.rule], fast: max(...pts.map(q => q.Ml)), cpcr: critical(v.M) };
  }
  Play.add({
    id: 'compressibility-corrections', name: 'Compressibility corrections', theory: { solved, correct, critical, limit, local, full },
    params: [num('M', 'Mach number M∞', 0.6, 0.1, 0.9, 0.01), num('a', 'α, degrees', 2, -4, 8, 0.5), { name: 'foil', label: 'Airfoil', v: 'NACA 2412', of: ['NACA 0006', 'NACA 0012', 'NACA 0018', 'NACA 2412', 'NACA 4412'] }, { name: 'rule', label: 'Correction', v: 'Prandtl-Glauert', of: RULES }],
    play: {
      about: 'Raise the Mach number and watch the pressures grow. Where the corrected curve meets the critical pressure coefficient, the flow first reaches the speed of sound.',
      runs: [
        { name: 'Raise the Mach number', path: v => [{ set: { M: 0.1 }, s: 1 }, { set: { M: 0.85 }, s: 8 }, { set: { M: v.M }, s: 1.5 }] },
        { name: 'Sweep α', path: v => [{ set: { a: -2 }, s: 1 }, { set: { a: 6 }, s: 6 }, { set: { a: v.a }, s: 1.5 }] }
      ],
      steps: [
        { name: 'The factor', ask: 'The Mach number goes from 0.1 to 0.6. How much do the pressure coefficients and the lift grow with Prandtl-Glauert?', pick: ['About 5%', 'About 25%', 'About 60%'], right: 1, from: { M: 0.1, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' }, set: { M: 0.6, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' }, vs: true, then: 'About 25%, since 1/√(1 − 0.6²) = 1.25. The lift coefficient goes from 0.50 to 0.62. At M∞ = 0.3 the factor is only 1.05, so below that we usually call the flow incompressible.' },
        { name: 'Three rules', ask: 'Same airfoil, same Mach number, 0.55. Which rule gives the strongest suction?', pick: ['Prandtl-Glauert', 'Kármán-Tsien', 'Laitone'], right: 2, from: { M: 0.55, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' }, set: { M: 0.55, a: 2, foil: 'NACA 2412', rule: 'Laitone' }, vs: true, then: 'Laitone, with a lowest Cp of −1.22. Kármán-Tsien gives −1.07 and Prandtl-Glauert −0.99. The rules agree where Cp is small and part where it is large.' },
        { name: 'A thicker airfoil', ask: 'We go from 6% to 18% thickness at α = 0. What happens to the critical Mach number?', pick: ['It rises', 'It stays', 'It falls'], right: 2, from: { M: 0.6, a: 0, foil: 'NACA 0006', rule: 'Prandtl-Glauert' }, set: { M: 0.6, a: 0, foil: 'NACA 0018', rule: 'Prandtl-Glauert' }, vs: true, then: 'It falls, from 0.83 to 0.68. The air must speed up more to pass the thicker body, so it needs less flight speed to reach the speed of sound.' },
        { name: 'A little angle', ask: 'A NACA 0012 has a critical Mach number of 0.74 at α = 0. What is it at α = 4°?', pick: ['Still 0.74', 'About 0.70', 'About 0.54'], right: 2, from: { M: 0.5, a: 0, foil: 'NACA 0012', rule: 'Prandtl-Glauert' }, set: { M: 0.5, a: 4, foil: 'NACA 0012', rule: 'Prandtl-Glauert' }, vs: true, then: 'About 0.54. The suction peak at the nose is more than three times as deep, −1.47 against −0.41, and only the lowest pressure counts.' },
        { name: 'Past the critical Mach number', ask: 'The same airfoil at α = 0 goes from M∞ = 0.7 to 0.8, past its critical value of 0.74. What happens?', pick: ['All of the flow is supersonic', 'A pocket of supersonic flow forms', 'Nothing changes'], right: 1, from: { M: 0.7, a: 0, foil: 'NACA 0012', rule: 'Prandtl-Glauert' }, set: { M: 0.8, a: 0, foil: 'NACA 0012', rule: 'Prandtl-Glauert' }, then: 'A pocket forms on each side, marked in red. It usually ends in a shock wave, and at a slightly higher Mach number the drag rises steeply. The rules do not contain shocks, so read the red part as a warning.' }
      ],
      lesson: [
        { say: 'At M∞ = 0.1 the air hardly changes its density. The corrected curves lie on the gray ones, which come from the incompressible panel method.', set: { M: 0.1, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' } },
        { say: 'At M∞ = 0.5 every Cp is 1/√(1 − 0.5²) = 1.155 times as large. This is the Prandtl-Glauert rule. Lift and moment grow by the same factor.', set: { M: 0.5, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' } },
        { say: 'Prandtl-Glauert comes from a linear equation. Kármán-Tsien keeps some of the nonlinearity: at M∞ = 0.6 the lowest Cp is −1.15 in place of −1.03. Case A is Prandtl-Glauert.', from: { M: 0.6, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' }, set: { M: 0.6, a: 2, foil: 'NACA 2412', rule: 'Kármán-Tsien' }, vs: true },
        { say: 'The black dashed line is the critical pressure coefficient, −1.29 here. A point that reaches it has the speed of sound. It does not depend on the airfoil.', set: { M: 0.6, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' } },
        { say: 'As M∞ rises, the suction grows and the dashed line comes down. They meet at the critical Mach number, 0.638 here. The plot on the right shows the crossing.', set: { M: 0.64, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' } },
        { say: 'Past it, the red part of the surface is faster than sound. Shocks form there and the drag rises. None of the three rules knows about that, and they now disagree widely.', set: { M: 0.75, a: 2, foil: 'NACA 2412', rule: 'Prandtl-Glauert' } },
        { say: 'To fly faster without shocks, keep the suction small. A 6% airfoil at α = 0 reaches 0.83. Fast airplanes have thin wings for this reason, and sweep them back.', set: { M: 0.8, a: 0, foil: 'NACA 0006', rule: 'Prandtl-Glauert' } }
      ]
    },
    make(f, v) {
      const S = solved(v), old = v.ref && solved(v.ref), { P, M } = { P: S.P, M: v.M }, a = rad(v.a), X0 = 150, c = 720, Y0 = 215;
      const put = ([x, y], t = a) => [X0 + c * (0.25 + (x - 0.25) * cos(t) + y * sin(t)), Y0 - c * (y * cos(t) - (x - 0.25) * sin(t))], back = (x, y) => { const p = (x - X0) / c - 0.25, q = (Y0 - y) / c; return [0.25 + p * cos(a) - q * sin(a), p * sin(a) + q * cos(a)]; };
      const edge = P.outline.map(q => put(q)), inside = (x, y) => { let on = false; for (let i = 1; i < edge.length; i++) { const [p, q] = [edge[i - 1], edge[i]]; if ((p[1] > y) !== (q[1] > y) && x < p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])) on = !on; } return on; };
      const vel = (x, y) => { const [u, w] = P.at(...back(x, y)); return [u * cos(a) + w * sin(a), -(w * cos(a) - u * sin(a))]; };
      range(10, i => 25 + i * 41).forEach(y => { const l = stream(vel, [40, y], q => q[0] > 1010, 12, inside); if (l[l.length - 1][0] < 1000) return; let part = []; const go = () => { f.line(part, { w: 2, c: GREEN }); part = []; }; l.forEach(q => (q[1] > 55 && q[1] < 420 ? part.push(q) : go())); go(); });
      if (old) f.line(old.P.outline.map(q => put(q, rad(v.ref.a))), OLD); f.line(edge, BODY);
      // the parts of the surface that are faster than sound
      const parts = [true, false].map(up => { const l = S.pts.filter(q => q.up === up && q.Ml > 1), x = l.map(q => q.x); return l.length ? { up, l, from: min(...x), to: max(...x) } : null; }).filter(Boolean);
      parts.forEach(q => f.line(q.l.map(z => put([z.x, z.y])), { c: RED, w: 13 }));
      f.text(40, 28, v.foil, { at: 0, size: 26 }); if (parts.length) f.text(1010, 28, 'Red: faster than sound', { at: 1, size: 24, c: RED });
      // pressures along the chord
      const CAP = 6, floor = q => (q == null ? -99 : q), all = [...S.pts, ...(old ? old.pts : [])].map(q => min(CAP, -floor(q.cp))), up = S.pts.filter(q => q.up), lo = S.pts.filter(q => !q.up).reverse(), base = max(1, Math.ceil(5 * max(...S.pts.map(q => floor(q.cp)), ...(old ? old.pts.map(q => floor(q.cp)) : []))) / 5);
      const hi = f.reach(0, max(1, 1.1 * max(...all, ...S.pts.map(q => min(CAP, -q.c0))))), st = hi > 4 ? 2 : hi > 1.6 ? 1 : 0.5, box = { x: 150, y: 500, w: 860, h: 290 }, Q = f.axes({ ...box, xr: [0, 1], yr: [-base, hi], xt: [0, 0.25, 0.5, 0.75, 1], yt: [], dx: 2, xl: 'x/c', yl: '', zero: true });
      for (let y = -1; y <= hi + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], fx(-y, 1), { size: 24, at: 1 }); }
      const plot = (l, o) => { let part = []; const go = () => { if (part.length > 1) f.line(part, o); part = []; }; l.forEach((q, i) => { const p = l[i - 1], cross = (a, b) => Q(a[0] + (hi - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), hi); if (q[1] == null) return go(); if (q[1] <= hi) { if (p && p[1] > hi) part.push(cross(q, p)); part.push(Q(...q)); } else { if (p && p[1] != null && p[1] <= hi) part.push(cross(p, q)); go(); } }); go(); };
      const curve = (l, k = 'cp') => l.map(q => [q.x, q[k] == null ? null : -q[k]]); if (old) [true, false].forEach(u => plot(curve(old.pts.filter(q => q.up === u)), OLD));
      else [up, lo].forEach(l => plot(curve(l, 'c0'), { c: GRAY, w: 3 })); plot(curve(lo), { c: RED }); plot(curve(up), { c: BLUE });
      f.text(166, 458, 'C_p', { at: 0, size: 28 }); const names = [['Lower side', RED], ['Upper side', BLUE], ...(old ? [] : [['Incompressible', GRAY]])]; names.forEach(([t, c], i) => f.text(1010 - i * 160, 458, t, { at: 1, size: 24, c }));
      if (-S.cpcr <= hi) { const q = Q(1, -S.cpcr); f.line([Q(0, -S.cpcr), q], { c: K, w: 3, dash: 'dash' }).text(q[0], q[1] - 20, 'C_{p,cr}, speed of sound', { at: 1, size: 24, halo: true }); } else f.text(420, 458, 'C_{p,cr} is above the plot', { size: 22, c: GRAY });
      if (S.cl == null) f.text(366, 458, 'No answer where the curve stops', { size: 22, c: GRAY });
      // the table
      const cell = x => (x == null ? '–' : fx(x, 3)), facts = S => [['Lowest C_p, incompressible', fx(S.least.cp, 3)], ...RULES.map(r => [`Lowest C_p, ${r}`, cell(S.low[r]), INK[r]]), ['Critical C_p at this M_∞', fx(S.cpcr, 3)], ['Highest local Mach number', S.fast > 99 ? '–' : fx(S.fast, 2), RED], ['Critical Mach number', fx(S.Mcr, 3)], ['Lift c_l, incompressible', fx(S.cl0, 3)], ['Lift c_l, corrected', cell(S.cl)]];
      rows(f, 1130, 70, facts(S), v, old && facts(old));
      // the lowest pressure against the Mach number, with the three rules
      const least = S.least.cp, tall = f.reach(1, max(1, min(8, 1.8 * max(-least, old ? -old.least.cp : 0, -(S.low[v.rule] == null ? 0 : S.low[v.rule]) / 1.6)))), W = f.axes({ x: 1190, y: 510, w: 330, h: 260, xr: [0, 1], yr: [0, tall], xt: [0, 0.5, 1], yt: [], dx: 1, xl: '', yl: '' }), step = tall > 4 ? 2 : tall > 1.6 ? 1 : 0.5;
      for (let y = 0; y <= tall + 1e-9; y += step) { const q = W(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], fx(-y, 1), { size: 22, at: 1 }); }
      const over = (g, o, from = 0) => { const l = []; for (let i = 0; i <= 240; i++) { const m = from + (0.995 - from) * i / 240, y = g(m); if (y == null || -y > tall) { if (l.length) break; continue; } l.push(W(m, -y)); } f.line(l, o); };
      f.text(1206, 466, 'Lowest C_p', { at: 0, size: 26 }).text(1520, 838, 'M_∞', { at: 1, size: 26 }); over(critical, { c: K, w: 3, dash: 'dash' }, 0.05); if (old) over(m => correct(v.ref.rule, old.least.cp, m), OLD);
      RULES.filter(r => r !== v.rule).concat(v.rule).forEach(r => over(m => correct(r, least, m), { c: INK[r], w: r === v.rule ? 5 : 2.5 }));
      const cr = [S.Mcr, -critical(S.Mcr)]; if (cr[1] <= tall) f.line([W(cr[0], 0), W(...cr)], { w: 2, c: GRAY, dash: 'dash' }).dot(W(...cr), { c: K, w: 9 });
      const now = S.low[v.rule], here = now == null || -now > tall ? null : W(M, -now); if (here) f.dot(here, { c: INK[v.rule], w: 12 });
      // to drag: the Mach number and the angle of attack
      const grip = W(M, 0), tail = put([1.06, 0]); f.handles = [{ name: 'M', x: grip[0], y: grip[1], to: x => +max(0.1, min(0.9, (x - 1190) / 330)).toFixed(2) }, { name: 'a', x: tail[0], y: tail[1], to: (x, y) => max(-4, min(8, Math.round(2 * deg(atan2(y - Y0, x - X0 - c / 4))) / 2)) }];
      // what a tap explains
      const N = x => n(x, 2), N3 = x => n(x, 3), par = x => (x < 0 ? `(${N3(x)})` : N3(x)), B = root(M);
      const FORM = {
        'Prandtl-Glauert': (c, r) => tx`C_p=\frac{C_{p,0}}{\sqrt{1-M_\infty^2}}=\frac{${N3(c)}}{${N3(B)}}${r}`,
        'Kármán-Tsien': (c, r) => tx`C_p=\frac{C_{p,0}}{\sqrt{1-M_\infty^2}+\frac{M_\infty^2}{1+\sqrt{1-M_\infty^2}}\frac{C_{p,0}}{2}}=\frac{${N3(c)}}{${N3(B)}+${N3(M * M / (1 + B) / 2)}\,${par(c)}}${r}`,
        'Laitone': (c, r) => tx`C_p=\frac{C_{p,0}}{\sqrt{1-M_\infty^2}+\frac{M_\infty^2\left(1+0.2M_\infty^2\right)}{2\sqrt{1-M_\infty^2}}C_{p,0}}=\frac{${N3(c)}}{${N3(B)}+${N3(M * M * (1 + 0.2 * M * M) / (2 * B))}\,${par(c)}}${r}`
      }, WHY = { 'Prandtl-Glauert': 'From the linearized potential equation, for thin airfoils at small angles. Every pressure grows by the same factor.', 'Kármán-Tsien': 'It keeps part of the nonlinearity. Suction grows faster than with Prandtl-Glauert, and pressure above p∞ grows more slowly.', 'Laitone': 'It puts the local Mach number into the Prandtl-Glauert factor. It gives the strongest suction of the three.' };
      const ruled = (r, c, where) => { const w = correct(r, c, M); return { title: `${r}, ${where}`, tex: FORM[r](c, w == null ? '' : `=${N3(w)}`), say: w == null ? 'The rule has no answer here: the result would lie below vacuum.' : WHY[r] }; };
      const skin = q => { const o = ruled(v.rule, q.c0, `x/c = ${fx(q.x, 2)}`); if (q.cp == null) return o; return { ...o, tex: o.tex + tx`\\ \frac{p}{p_\infty}=1+0.7M_\infty^2C_p=${N3(1 + 0.7 * M * M * q.cp)}\ \Rightarrow\ M=${N(q.Ml)}`, say: q.cp >= S.stop ? 'The rule gives more than the stagnation pressure here. Near the nose the disturbance is not small.' : o.say }; }; S.stop = full(M);
      const cpcr = () => ({ title: 'Critical pressure coefficient', tex: tx`C_{p,cr}=\frac{2}{\gamma M_\infty^2}\left[\left(\frac{1+\frac{\gamma-1}{2}M_\infty^2}{1+\frac{\gamma-1}{2}}\right)^{\gamma/(\gamma-1)}-1\right]=${N3(S.cpcr)}`, say: 'The pressure coefficient at a point where the flow just reaches the speed of sound. It follows from isentropic flow alone, so it is the same for every airfoil.' });
      const mcr = () => ({ title: 'Critical Mach number', tex: tx`\text{${v.rule}: }C_p(M_{cr})=C_{p,cr}(M_{cr})=${N3(critical(S.Mcr))}\ \Rightarrow\ M_{cr}=${N3(S.Mcr)}`, say: 'At this flight Mach number the fastest point on the surface just reaches the speed of sound. Beyond it none of the three rules can be trusted.' });
      const fastest = () => ({ title: 'Highest local Mach number', tex: tx`\frac{p}{p_\infty}=1+\frac\gamma2M_\infty^2C_p,\qquad M^2=5\left[\left(1+0.2M_\infty^2\right)\left(\frac{p}{p_\infty}\right)^{-2/7}-1\right]${S.fast > 99 ? '' : tx`\\ M=${N(S.fast)}`}`, say: 'From the lowest corrected pressure, with isentropic flow from the free stream.' });
      const lift0 = () => ({ title: 'Incompressible lift', tex: tx`c_{l,0}=${N3(S.cl0)}`, say: 'From the pressures of the vortex panel method.' }), lift = () => ({ title: 'Lift with compressibility', tex: S.cl != null && v.rule === RULES[0] ? tx`c_l=\frac{c_{l,0}}{\sqrt{1-M_\infty^2}}=\frac{${N3(S.cl0)}}{${N3(B)}}=${N3(S.cl0 / B)}` : S.cl == null ? tx`c_{l,0}=${N3(S.cl0)}` : tx`c_l=\oint C_p\,\mathrm d\left(\frac xc\right)=${N3(S.cl)},\qquad \frac{c_l}{c_{l,0}}=${abs(S.cl0) > 0.01 ? N3(S.cl / S.cl0) : '-'}`, say: S.cl != null && v.rule === RULES[0] ? 'Every pressure has the same factor, so the lift and the moment have it too. The slope of a thin airfoil becomes 2π/√(1 − M²).' : S.cl == null ? 'The rule has no answer at the lowest pressure, so there is no lift to give.' : 'Integrated from the corrected pressures. This rule does not change every pressure by the same factor. The formula leaves out the small part of the axial force.' });
      const table = [() => ({ title: 'Lowest incompressible pressure', tex: tx`C_{p,0}=${N3(least)}\quad\text{at}\quad\frac xc=${N(S.least.x)}`, say: 'From the vortex panel method with 140 panels, at M∞ = 0.' }), ...RULES.map(r => () => ruled(r, least, 'lowest pressure')), cpcr, fastest, mcr, lift0, lift];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 415) return table[max(0, min(8, Math.round((y - 70) / 40)))]();
        if (x > 1130 && y > 440 && y < 850) { const m = (x - 1190) / 330, p = W(...cr); if (hypot(p[0] - x, p[1] - y) < 26) return mcr(); if (m < 0.03 || m > 0.99) return null; const near = RULES.map(r => [r, correct(r, least, m)]).filter(q => q[1] != null).map(([r, w]) => [abs(W(m, -w)[1] - y), r]).sort((a, b) => a[0] - b[0])[0]; return abs(W(m, -critical(m))[1] - y) < (near ? near[0] : 1e9) ? cpcr() : ruled(near[1], least, 'lowest pressure'); } if (x > 1090) return null;
        if (y > 480 && y < 815) { const k = (x - box.x) / box.w; if (k < 0 || k > 1) return null; if (abs(Q(0, -S.cpcr)[1] - y) < 9) return cpcr(); const near = l => l.reduce((a, b) => (abs(b.x - k) < abs(a.x - k) ? b : a)), at = q => Q(q.x, min(hi, -floor(q.cp))), A = near(up), Z = near(lo), q = abs(at(A)[1] - y) < abs(at(Z)[1] - y) ? A : Z; return { ...skin(q), at: at(q) }; }
        if (y > 430) return null; const near = S.pts.map(q => [q, put([q.x, q.y])]).reduce((a, b) => (hypot(b[1][0] - x, b[1][1] - y) < hypot(a[1][0] - x, a[1][1] - y) ? b : a)); if (hypot(near[1][0] - x, near[1][1] - y) < 26) return { ...skin(near[0]), at: near[1] }; if (inside(x, y)) return null;
        const u = hypot(...vel(x, y)); return { title: 'In the flow', tex: tx`C_{p,0}=1-\left(\frac{V}{V_\infty}\right)^2=1-${N(u)}^2=${N(1 - u * u)}`, say: 'The streamlines are those of the incompressible flow. The rules correct pressures, not the picture of the flow.' };
      };
      f.flow = { inlet: [40, 60, 410], out: 1010, at: (x, y) => { if (y < 50 || y > 425 || inside(x, y)) return null; const q = vel(x, y); return [q[0] * 200, q[1] * 200]; } };
      terms(f, 'inviscid flow; incompressible C_p from vortex panels, corrected point by point; γ = 1.4. Valid below the critical Mach number: no shocks or drag rise.');
      return S.over ? `M∞ = ${fx(M, 2)} is above the critical Mach number ${fx(S.Mcr, 3)}. Part of the surface is faster than sound, and the corrected pressures there are no longer reliable.` : `The flow is subsonic everywhere. With ${v.rule} the critical Mach number is ${fx(S.Mcr, 3)}, and cl grows from ${fx(S.cl0, 3)} to ${fx(S.cl, 3)}.`;
    }
  });
})();
