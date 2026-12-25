(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, stream, num, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, tan, acos, sqrt, abs, min, max, hypot, atan, atan2, PI, log } = Math;
  /* ---------- thin airfoil theory against the vortex panel method ---------- */
  /* The camber line is that of the NACA 4-digit series, two parabolas that meet at the highest point (p, m), with a plain flap behind the
     hinge xh. The flap adds -tan(δ) (x - xh) to the camber line. Lengths are in chords, speeds in units of V∞, x = (1 - cos θ)/2. The
     slope dz/dx is a + b cos θ on each piece, so the integrals for the coefficients are exact. */
  const M = 160, solved = {};
  function theory(v) {
    const { m, p } = v, tp = acos(1 - 2 * p), th = acos(1 - 2 * v.xh), d = tan(rad(v.d)), al = rad(v.a);
    const piece = (k, t0, t1) => [k * (p - 0.5), k / 2, t0, t1], parts = [piece(2 * m / (p * p), 0, tp), piece(2 * m / ((1 - p) ** 2), tp, PI)];
    const S = (k, t) => (k ? sin(k * t) / k : t), F = (k, [a, b, t0, t1]) => a * (S(k, t1) - S(k, t0)) + b / 2 * (S(k - 1, t1) - S(k - 1, t0) + S(k + 1, t1) - S(k + 1, t0));      // the integral of (a + b cos θ) cos kθ
    const line = k => (parts.reduce((s, q) => s + F(k, q), 0)), flap = k => (k ? d * sin(k * th) / k : -d * (PI - th));      // of the slopes without and with the flap
    const A0 = al - (line(0) + flap(0)) / PI, L = range(M, i => 2 / PI * line(i + 1)), A = L.map((x, i) => x + 2 / PI * flap(i + 1)), a0 = al - A0 - A[0] / 2;
    // the strength of the sheet; the series of the flap has a closed form with a logarithm at the hinge
    const bend = t => d / PI * log(max(1e-9, abs(sin((t + th) / 2))) / max(1e-9, abs(sin((t - th) / 2)))), gamma = t => 2 * (A0 * (1 + cos(t)) / sin(t) + L.reduce((s, q, i) => s + q * sin((i + 1) * t), 0) + bend(t));
    const cl = PI * (2 * A0 + A[0]), cm = PI / 4 * (A[1] - A[0]);
    const zc = x => (x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x)) - (x > v.xh ? d * (x - v.xh) : 0), slope = x => (x < p ? 2 * m / (p * p) : 2 * m / ((1 - p) ** 2)) * (p - x) - (x > v.xh ? d : 0);
    return { A0, A, a0, gamma, cl, cm, xcp: abs(cl) < 0.02 ? null : 0.25 - cm / cl, tau: 1 - (th - sin(th)) / PI, th, zc, slope, al };
  }
  function panels(v) {                 // the airfoil with its thickness, solved once for each shape
    const key = [v.m, v.p, v.d, v.xh, v.t].join('|'); if (!solved[key]) {
      const old = Object.keys(solved); if (old.length > 12) delete solved[old[0]]; const T = theory({ ...v, a: 0 }), yt = x => 5 * v.t / 100 * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), k = 0.02;
      const angle = x => atan((T.zc(min(1, x + k)) - T.zc(max(0, x - k))) / (min(1, x + k) - max(0, x - k)) || 0), side = (x, s) => { const a = x < k ? atan(T.slope(x)) : angle(x); return [x - s * yt(x) * sin(a), T.zc(x) + s * yt(x) * cos(a)]; };
      const outline = n => { const X = range(n / 2 + 1, i => (1 + cos(2 * PI * i / n)) / 2); return [...X.map(x => side(x, -1)), ...X.slice(0, -1).reverse().map(x => side(x, 1))]; }; solved[key] = { foil: { panels: 140, outline }, side };
    }
    return { ...solved[key], P: a => C.panels('', a, solved[key].foil) };
  }
  const moment = P => P.pts.reduce((s, q) => s - ((q.x - 0.25) * -q.cp * q.s * cos(q.th) - q.y * q.cp * q.s * sin(q.th)), 0);      // about c/4, nose up positive
  function load(P) {                   // the pressure difference, lower less upper, at the panels of the lower side
    const up = P.pts.filter(q => q.up), lo = P.pts.filter(q => !q.up).reverse(); return up.map((q, i) => { let j = 0; while (j < lo.length - 2 && lo[j + 1].x < q.x) j++; const [a, b] = [lo[j], lo[j + 1]], s = max(0, min(1, (q.x - a.x) / (b.x - a.x))); return [q.x, a.cp + s * (b.cp - a.cp) - q.cp]; }).filter(q => q[0] < 0.995);
  }
  Play.add({
    id: 'thin-airfoil-theory', name: 'Thin airfoil theory', theory: { theory, panels, moment, load },
    params: [num('a', 'α, degrees', 4, -6, 12, 0.5), num('mm', 'Camber m, % of the chord', 2, 0, 6, 0.1), num('p', 'Position of the highest point, p', 0.4, 0.2, 0.7, 0.01), num('d', 'Flap angle δ, degrees (down)', 0, -15, 20, 0.5), num('xh', 'Hinge of the flap, x/c', 0.8, 0.6, 0.9, 0.01), num('t', 'Thickness in the panel method, %', 12, 4, 20, 1)],
    play: {
      about: 'Bend the camber line and turn the flap. Thin airfoil theory gives the lift and the moment in closed form; the panel method checks them.',
      runs: [
        { name: 'Sweep α', path: v => [{ set: { a: -4 }, s: 1 }, { set: { a: 10 }, s: 6 }, { set: { a: v.a }, s: 1.5 }] },
        { name: 'Lower the flap', path: v => [{ set: { d: 0 }, s: 1 }, { set: { d: 20 }, s: 6 }, { set: { d: v.d }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Camber and the slope', ask: 'We add 4% camber to a symmetric airfoil. What happens to the slope of the lift curve?', pick: ['It grows', 'It stays at 2π', 'It falls'], right: 1, from: { a: 4, mm: 0, p: 0.4, d: 0, xh: 0.8, t: 12 }, set: { a: 4, mm: 4, p: 0.4, d: 0, xh: 0.8, t: 12 }, vs: true, then: 'It stays at 2π per radian. The whole line moves to the left, to an angle of zero lift of −4.15°. At α = 4° the lift coefficient doubles, from 0.44 to 0.89.' },
        { name: 'The aerodynamic center', ask: 'A cambered airfoil goes from α = 0° to 8°. In the theory, what happens to its moment about the quarter chord?', pick: ['More nose-down', 'More nose-up', 'It stays'], right: 2, from: { a: 0, mm: 2, p: 0.4, d: 0, xh: 0.8, t: 12 }, set: { a: 8, mm: 2, p: 0.4, d: 0, xh: 0.8, t: 12 }, vs: true, then: 'It stays, at −0.053. The added lift acts at the quarter chord, so that point is the aerodynamic center. With 12% thickness the panel method goes from −0.055 to −0.068.' },
        { name: 'Where to bend', ask: 'The camber stays 4%, but its highest point moves back from 0.3 c to 0.7 c, at α = 4°. What happens to the lift?', pick: ['It rises', 'It stays', 'It falls'], right: 0, from: { a: 4, mm: 4, p: 0.3, d: 0, xh: 0.8, t: 12 }, set: { a: 4, mm: 4, p: 0.7, d: 0, xh: 0.8, t: 12 }, vs: true, then: 'It rises by 29%, from 0.86 to 1.11. The slope near the trailing edge has the most weight in the angle of zero lift. The nose-down moment doubles.' },
        { name: 'A small flap', ask: 'Turning the whole symmetric airfoil by 10° gives cl = 1.10. Now we turn only the last 20% of the chord by 10°. What is cl?', pick: ['About 0.2', 'About 0.6', 'About 1.1'], right: 1, from: { a: 0, mm: 0, p: 0.4, d: 0, xh: 0.8, t: 12 }, set: { a: 0, mm: 0, p: 0.4, d: 10, xh: 0.8, t: 12 }, then: 'About 0.6. A fifth of the chord does 55% of the work, because it changes the load on the whole airfoil through the Kutta condition. This is why ailerons and flaps can be small.' },
        { name: 'The missing thickness', ask: 'With 4% thickness the panel method gives 3% more lift than the theory. How much more with 12%?', pick: ['The same 3%', 'About 10%', 'About 50%'], right: 1, from: { a: 4, mm: 0, p: 0.4, d: 0, xh: 0.8, t: 4 }, set: { a: 4, mm: 0, p: 0.4, d: 0, xh: 0.8, t: 12 }, then: 'About 10%. The theory has no thickness, so it does not see this gain. A real boundary layer takes much of it back, and measured slopes are often close to 2π.' }
      ],
      lesson: [
        { say: 'Replace the airfoil by its camber line and put a vortex sheet on it. The line itself must be a streamline. The circles show the strength of the sheet.', set: { a: 4, mm: 2, p: 0.4, d: 0, xh: 0.8, t: 12 } },
        { say: 'No camber: only A₀ = α is left. The load is infinite at the nose and falls to zero at the trailing edge. That gives cl = 2πα, and it acts at the quarter chord.', set: { a: 4, mm: 0, p: 0.4, d: 0, xh: 0.8, t: 12 } },
        { say: 'Camber alone, at α = 0. Here A₀ = 0, so there is no peak at the nose. The load sits around midchord, and the center of pressure is at 0.50.', set: { a: 0, mm: 4, p: 0.5, d: 0, xh: 0.8, t: 12 } },
        { say: 'Any airfoil is the sum of these two. When α changes, only A₀ changes. Case A is α = 0°.', from: { a: 0, mm: 2, p: 0.4, d: 0, xh: 0.8, t: 12 }, set: { a: 8, mm: 2, p: 0.4, d: 0, xh: 0.8, t: 12 }, vs: true },
        { say: 'A flap is camber too. The load has a sharp peak at the hinge, where the camber line has a corner, and another one at the nose.', set: { a: 0, mm: 0, p: 0.4, d: 10, xh: 0.8, t: 12 } },
        { say: 'A flap turned up by 5° cancels the nose-down moment of the camber: +0.003 in place of −0.053. Tailless airplanes need this, and pay with lift.', set: { a: 4, mm: 2, p: 0.4, d: -5, xh: 0.8, t: 12 } },
        { say: 'When can we trust the theory? Make the airfoil thinner, and the dashed curves of the panel method move onto the solid ones.', set: { a: 4, mm: 2, p: 0.4, d: 0, xh: 0.8, t: 4 } }
      ]
    },
    make(f, v) {
      const full = v => ({ ...v, m: v.mm / 100 }), V = full(v), Vo = v.ref && full(v.ref), T = theory(V), W = panels(V), P = W.P(T.al), To = Vo && theory(Vo), Wo = Vo && panels(Vo), Po = Vo && Wo.P(To.al);
      const X0 = 150, c = 720, Y0 = 225, put = ([x, y], a = T.al) => [X0 + c * (0.25 + (x - 0.25) * cos(a) + y * sin(a)), Y0 - c * (y * cos(a) - (x - 0.25) * sin(a))], back = (x, y, a = T.al) => { const p = (x - X0) / c - 0.25, q = (Y0 - y) / c; return [0.25 + p * cos(a) - q * sin(a), p * sin(a) + q * cos(a)]; };
      const up = W.foil.outline(140).slice(70), lo = W.foil.outline(140).slice(0, 71).reverse(), at = (l, x) => { let i = 0; while (i < l.length - 2 && l[i + 1][0] < x) i++; const [a, b] = [l[i], l[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); }, inside = (x, y) => { const [p, q] = back(x, y); return p > 0 && p < 1 && q < at(up, p) && q > at(lo, p); };
      const vel = (x, y) => { const [u, w] = P.at(...back(x, y)), s = T.al; return [u * cos(s) + w * sin(s), -(w * cos(s) - u * sin(s))]; };
      range(17, i => -58 + i * 41).forEach(y => { const l = stream(vel, [40, y], q => q[0] > 1010, 12, inside); if (l[l.length - 1][0] < 1000) return; let part = []; const go = () => { f.line(part, { w: 2, c: GREEN }); part = []; }; l.forEach(q => (q[1] > 48 && q[1] < 440 ? part.push(q) : go())); go(); });
      const mean = (T, a) => range(81, i => i / 80).map(x => put([x, T.zc(x)], a)); if (To) f.line(mean(To, To.al), OLD);
      f.line(W.foil.outline(140).map(q => put(q)), { ...BODY, c: GRAY, w: 2.5 }).line([put([0, 0]), put([1, 0])], { w: 2, c: GRAY, dash: 'dash' }).line(mean(T, T.al), { c: ORANGE, w: 5 });
      // the vortex sheet: a circle for each twentieth of θ, its area as the circulation of that piece
      range(18, i => PI * (i + 0.5) / 18).forEach(t => { const x = (1 - cos(t)) / 2, g = T.gamma(t) * sin(t) / 2 * PI / 18, r = min(26, 52 * sqrt(abs(g))); if (r > 2.5) f.arc(put([x, T.zc(x)]), r, 0, 2 * PI, { c: g > 0 ? BLUE : RED, w: 2.5 }); });
      f.text(40, 28, 'Vortex sheet on the camber line', { at: 0, size: 26 });
      // the load along the chord
      const TH = range(150, i => PI * (i + 0.7) / 150.5), curve = T => TH.map(t => [(1 - cos(t)) / 2, 2 * T.gamma(t)]), now = curve(T), was = To && curve(To), LP = load(P), LPo = Po && load(Po), CAP = 6, all = [...now, ...LP, ...(was || []), ...(LPo || [])].map(q => q[1]);
      const hi = f.reach(0, max(1, min(CAP, max(...all)))), lw = -f.reach(1, max(0.5, min(CAP, -min(...all)))), st = hi - lw > 9 ? 3 : hi - lw > 5 ? 2 : hi - lw > 2.5 ? 1 : 0.5, box = { x: 150, y: 515, w: 860, h: 275 };
      const Q = f.axes({ ...box, xr: [0, 1], yr: [lw, hi], xt: [0, 0.25, 0.5, 0.75, 1], yt: range(Math.floor(hi / st + 1e-6) - Math.ceil(lw / st - 1e-6) + 1, i => (Math.ceil(lw / st - 1e-6) + i) * st), dx: 2, dy: st < 1 ? 1 : 0, xl: 'x/c', yl: '', zero: true });
      const plot = (l, o) => { let part = []; const go = () => { if (part.length > 1) f.line(part, o); part = []; }; l.forEach((q, i) => { const p = l[i - 1], out = z => z[1] > hi || z[1] < lw, edge = (a, b) => { const y = b[1] > hi ? hi : lw, s = (y - a[1]) / (b[1] - a[1]); return Q(a[0] + s * (b[0] - a[0]), y); }; if (!out(q)) { if (p && out(p)) part.push(edge(q, p)); part.push(Q(...q)); } else { if (p && !out(p)) part.push(edge(p, q)); go(); } }); go(); };
      f.text(166, 480, 'Load, C_{p,l} − C_{p,u}', { at: 0, size: 26 }).text(700, 480, 'Theory', { at: 1, size: 24, c: ORANGE }).text(1010, 480, 'Panel method, dashed', { at: 1, size: 24, c: BLUE });
      if (was) plot(was, { ...OLD, dash: undefined }); plot(now, { c: ORANGE }); plot(LP, { c: BLUE, dash: 'dash', w: 4 });
      // the table
      const sign = (x, d) => fx(x, d), facts = (T, P) => [['A_0', sign(T.A0, 4)], ['A_1', sign(T.A[0], 4)], ['A_2', sign(T.A[1], 4)], ['Angle of zero lift', `${fx(deg(T.a0), 2)}°`], ['Lift c_l, theory', fx(T.cl, 3), ORANGE], ['Lift c_l, panel method', fx(P.clGamma, 3), BLUE], ['Moment c_{m,c/4}, theory', fx(T.cm, 3), ORANGE], ['Moment c_{m,c/4}, panels', fx(moment(P), 3), BLUE], ['Center of pressure, x/c', T.xcp == null ? '–' : fx(T.xcp, 2)]];
      rows(f, 1130, 70, facts(T, P), v, To && facts(To, Po));
      const G0 = W.P(0).clGamma, G1 = W.P(PI / 2).clGamma, lineP = t => G0 * cos(rad(t)) + G1 * sin(rad(t)), lineT = (t, S = T) => 2 * PI * (rad(t) - S.a0), D = f.axes({ x: 1190, y: 505, w: 330, h: 265, xr: [-6, 12], yr: [-1, 3], xt: [-5, 0, 5, 10], yt: [-1, 0, 1, 2, 3], dx: 0, dy: 0, xl: '', yl: '', zero: true }), R = range(37, i => -6 + i / 2), fits = l => l.filter(q => q[1] >= -1 && q[1] <= 3).map(q => D(...q));
      f.text(1206, 462, 'c_l', { at: 0, size: 28 }).text(1520, 838, 'α, degrees', { at: 1, size: 24 }); if (To) f.line(fits(R.map(t => [t, lineT(t, To)])), { ...OLD, dash: undefined }); f.line(fits(R.map(t => [t, lineT(t)])), { c: ORANGE }).line(fits(R.map(t => [t, lineP(t)])), { c: BLUE, dash: 'dash', w: 4 }); if (T.cl > -1 && T.cl < 3) f.dot(D(v.a, T.cl), { c: ORANGE, w: 12 });
      // to drag: the highest point of the camber line, the flap and the angle of attack
      const half = x => Math.round(2 * x) / 2, top = put([v.p, V.m]), tail = put([1, T.zc(1)]), nose = put([-0.09, 0]);
      f.handles = [{ name: 'mm', x: top[0], y: top[1], to: (x, y) => { const q = back(x, y); return { mm: +max(0, min(6, 100 * q[1])).toFixed(1), p: +max(0.2, min(0.7, q[0])).toFixed(2) }; } }, { name: 'd', x: tail[0], y: tail[1], to: (x, y) => { const q = back(x, y); return max(-15, min(20, half(deg(atan2(-q[1], 1 - v.xh))))); } }, { name: 'a', x: nose[0], y: nose[1], to: (x, y) => max(-6, min(12, half(deg(atan2(Y0 - y, X0 + c / 4 - x))))) }];
      // what a tap explains
      const N = x => n(x, 2), N3 = x => n(x, 3), N4 = x => n(x, 4), minus = x => (x < 0 ? `+${N4(-x)}` : `-${N4(x)}`), plus = x => (x < 0 ? `-${N4(-x)}` : `+${N4(x)}`);
      const sheet = x => { const t = acos(1 - 2 * x), g = T.gamma(t); return { title: `Load at x/c = ${fx(x, 2)}`, tex: tx`\frac{\gamma(\theta)}{V_\infty}=2\left(A_0\frac{1+\cos\theta}{\sin\theta}+\sum_{n=1}^{\infty}A_n\sin n\theta\right)=${N3(g)}\\ C_{p,l}-C_{p,u}=\frac{2\gamma}{V_\infty}=${N3(2 * g)},\qquad \theta=${n(deg(t), 1)}^\circ`, say: 'The strength of the vortex sheet is the jump in speed across it, and so the jump in pressure.' }; };
      const zero = () => ({ title: 'A₀', tex: tx`A_0=\alpha-\frac1\pi\int_0^\pi\frac{\mathrm dz}{\mathrm dx}\,\mathrm d\theta=${N4(T.al)}${minus(T.al - T.A0)}=${N4(T.A0)}`, say: 'The only coefficient that contains α. Its term is infinite at the nose; at the angle with A₀ = 0, the ideal angle of attack, the load there is zero.' });
      const other = k => () => ({ title: k === 1 ? 'A₁' : 'A₂', tex: tx`A_${k}=\frac2\pi\int_0^\pi\frac{\mathrm dz}{\mathrm dx}\cos ${k === 1 ? '' : k}\theta\,\mathrm d\theta=${N4(T.A[k - 1])}`, say: 'It depends on the shape of the camber line alone, not on α.' });
      const free = () => ({ title: 'Angle of zero lift', tex: tx`\alpha_{L=0}=-\frac1\pi\int_0^\pi\frac{\mathrm dz}{\mathrm dx}(\cos\theta-1)\,\mathrm d\theta=${n(deg(T.a0), 2)}^\circ`, say: 'The slope of the camber line near the trailing edge counts most, because cos θ − 1 is largest there.' });
      const lifts = () => ({ title: 'Lift coefficient', tex: tx`c_l=\pi(2A_0+A_1)=\pi\left[2(${N4(T.A0)})${plus(T.A[0])}\right]=${N3(T.cl)}\\ c_l=2\pi(\alpha-\alpha_{L=0}),\qquad \frac{\mathrm dc_l}{\mathrm d\alpha}=2\pi`, say: 'The slope is 2π per radian for every thin airfoil. Camber and flap only move the line.' });
      const check = () => ({ title: 'Panel method', tex: tx`c_l=\frac{2}{V_\infty c}\oint\gamma\,\mathrm ds=${N3(P.clGamma)}`, say: `140 panels on the airfoil with its ${v.t}% thickness. Nothing is linearized, so the thickness adds some lift. Both leave out the boundary layer.` });
      const moments = () => ({ title: 'Moment about the quarter chord', tex: tx`c_{m,c/4}=\frac\pi4(A_2-A_1)=\frac\pi4\left[${N4(T.A[1])}${minus(T.A[0])}\right]=${N3(T.cm)}`, say: 'No α in it: the quarter chord is the aerodynamic center. Positive is nose-up.' });
      const mPanel = () => ({ title: 'Moment from the panel method', tex: tx`c_{m,c/4}=\frac{1}{c^2}\oint C_p\left[\left(x-\tfrac c4\right)\mathrm dx+y\,\mathrm dy\right]=${N3(moment(P))}`, say: 'From the pressures on the airfoil with its thickness. It changes a little with α.' });
      const center = () => ({ title: 'Center of pressure', tex: T.xcp == null ? tx`x_{cp}=\frac c4-c\,\frac{c_{m,c/4}}{c_l},\qquad c_l\rightarrow0` : tx`\frac{x_{cp}}{c}=\frac14-\frac{c_{m,c/4}}{c_l}=\frac14-\frac{${N3(T.cm)}}{${N3(T.cl)}}=${N(T.xcp)}`, say: 'It moves with α, and runs away from the airfoil when the lift goes to zero.' });
      const flap = () => ({ title: 'The flap', tex: tx`\Delta c_l=2\pi\tau\tan\delta=2\pi(${N3(T.tau)})(${N3(tan(rad(v.d)))})=${N3(2 * PI * T.tau * tan(rad(v.d)))}\\ \tau=1-\frac{\theta_h-\sin\theta_h}{\pi},\qquad \cos\theta_h=1-\frac{2x_h}{c}`, say: `τ compares the flap with turning the whole airfoil. This flap has ${fx(100 * (1 - v.xh), 0)}% of the chord and does ${fx(100 * T.tau, 0)}% of the work.` });
      const camber = () => ({ title: 'The camber line', tex: tx`\frac zc=\frac{m}{p^2}\left(2p\frac xc-\frac{x^2}{c^2}\right)\quad\frac xc\le p\\ \frac zc=\frac{m}{(1-p)^2}\left(1-2p+2p\frac xc-\frac{x^2}{c^2}\right)\quad\frac xc>p`, say: `NACA 4-digit series with m = ${fx(V.m, 3)} and p = ${fx(v.p, 2)}. In the theory the airfoil is this line, and the vortices lie on the chord.` });
      const table = [zero, other(1), other(2), free, lifts, check, moments, mPanel, center];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 415) return table[max(0, min(8, Math.round((y - 70) / 40)))](); if (x > 1130 && y > 440 && y < 850) return lifts(); if (x > 1090) return null;
        if (y > 495 && y < 825) { const k = (x - box.x) / box.w; if (k < 0 || k > 1) return null; const s = max(0.005, min(0.995, k)), o = sheet(s); return { ...o, at: Q(s, max(lw, min(hi, 2 * T.gamma(acos(1 - 2 * s))))) }; }
        if (y > 435) return null; const [p, q] = back(x, y); if (p > -0.02 && p < 1.02 && abs(q - T.zc(max(0, min(1, p)))) < 0.045) return p > v.xh ? flap() : abs(p - v.p) < 0.05 ? camber() : sheet(max(0.01, min(0.99, p)));
        if (inside(x, y)) return camber(); const u = vel(x, y), r = hypot(...u); return { title: 'In the flow', tex: tx`\frac{V}{V_\infty}=${N(r)},\qquad C_p=1-${N(r)}^2=${N(1 - r * r)}`, say: 'The streamlines come from the panel method, for the airfoil with its thickness.' };
      };
      f.flow = { inlet: [40, 45, 420], out: 1010, at: (x, y) => { if (y < 30 || y > 432 || inside(x, y)) return null; const q = vel(x, y); return [q[0] * 200, q[1] * 200]; } };
      terms(f, 'theory: inviscid, incompressible, small α and camber, no thickness. Panel method: inviscid, incompressible, full thickness. No stall.');
      return `Thin airfoil theory gives cl = ${fx(T.cl, 3)} and a moment coefficient of ${fx(T.cm, 3)}; the panel method gives ${fx(P.clGamma, 3)} and ${fx(moment(P), 3)} with ${fx(v.t, 0)}% thickness.`;
    }
  });
})();
