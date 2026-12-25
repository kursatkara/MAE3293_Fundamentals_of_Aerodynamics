(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, GRAY, BODY, rad, range, fx, solve, stream, cut, stalls, num, CODE, T0, p0, ease, slope, terms, rows, OLD, tx, n, sci, wrap } = Play.kit;
  const { sin, cos, sqrt, abs, min, max, hypot } = Math;
  /* ---------- a low-speed wind tunnel ---------- */
  // Air at 15 °C and 1 atm, incompressible: V2 = sqrt(2 dp / (rho (1 - (A2/A1)^2))) from Bernoulli and continuity.
  const RHO = 1.225, NU = 1.4607e-5, SOUND = 340.29, ATM = 101325, WATER = 998, GRAV = 9.80665, CHORD = 0.3;
  function lowSpeed(dp, cr) {
    const V = sqrt(2 * dp / (RHO * (1 - 1 / (cr * cr)))), q = RHO * V * V / 2; let exact = 0;
    if (dp > 0) {                      // the same reading with compressible isentropic flow from the room at 1 atm, to know the error of the formula
      const drop = M => { const a = C.areaRatio(M) * cr; return ATM * (1 / p0(C.machOf(a, false)) - 1 / p0(M)); }, M = solve(x => drop(x) - dp, 1e-5, 0.999);
      exact = M * SOUND / sqrt(T0(M));
    }
    return { V, V1: V / cr, q, M: V / SOUND, Re: V * CHORD / NU, mm: dp / (WATER * GRAV) * 1000, exact };
  }
  const LOW = { x: [60, 240, 420, 800, 1010], y: 200, h: 92, c: 170, at: 545 };
  Play.add({
    id: 'low-speed-wind-tunnel', name: 'Low-speed wind tunnel',
    params: [num('dp', 'Pressure drop p₁ − p₂, Pa', 550, 0, 8000, 10, [0, 8000, 10]), num('cr', 'Contraction ratio A₁/A₂', 9, 1.5, 16, 0.5), num('a', 'α, degrees', 4, -8, 14, 0.5), { ...CODE }],
    play: {
      about: 'Set the test-section speed with the contraction and the pressure drop, read the water manometer, and turn an airfoil in the flow.',
      runs: [
        { name: 'Start the fan', path: v => [{ set: { dp: 0 }, s: 0 }, { set: { dp: v.dp || 550 }, s: 4 }] },
        { name: 'Sweep α', path: v => [{ set: { a: -4 }, s: 1 }, { set: { a: 12 }, s: 6 }, { set: { a: v.a }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Twice the reading', ask: 'The manometer reads 56 mm of water at 30 m/s. The reading doubles. What is the speed now?', pick: ['30 m/s', '43 m/s', '60 m/s'], right: 1, from: { dp: 550, cr: 9, a: 4 }, set: { dp: 1100, cr: 9, a: 4 }, vs: true, then: 'About 43 m/s: V grows with the square root of the pressure drop.' },
        { name: 'A smaller contraction', ask: 'Same pressure drop, but the contraction ratio falls from 9 to 1.5. What does the test-section speed do?', pick: ['It rises', 'It stays', 'It falls'], right: 0, from: { dp: 550, cr: 9, a: 4 }, set: { dp: 550, cr: 1.5, a: 4 }, vs: true, then: 'It rises, from 30 to 40 m/s. V₂² = 2Δp/ρ + V₁², and with a small contraction the air already arrives fast.' },
        { name: 'Twice the speed', ask: 'We go from 30 to 60 m/s at the same α. What happens to the lift and to the Cp curve?', pick: ['Lift ×2, same Cp', 'Lift ×4, same Cp', 'Lift ×4, Cp ×4'], right: 1, from: { dp: 550, cr: 9, a: 4 }, set: { dp: 2200, cr: 9, a: 4 }, vs: true, then: 'The lift is four times as large, because q is. The two Cp curves fall on each other: here Cp does not depend on the speed.' },
        { name: 'Zero lift', ask: 'At which angle does a NACA 2412 make no lift?', pick: ['Below zero', 'At zero', 'Above zero'], right: 0, from: { code: '2412', a: 4, dp: 550, cr: 9 }, set: { code: '2412', a: -2, dp: 550, cr: 9 }, then: 'Below zero, near −2°: camber makes lift at α = 0. Now type 0012 as the airfoil and try again.' },
        { name: 'Too fast', ask: 'Up to what speed may we treat air as incompressible?', pick: ['About 30 m/s', 'About 100 m/s', 'About 340 m/s'], right: 1, from: { dp: 550, cr: 9, a: 0 }, set: { dp: 7000, cr: 9, a: 0 }, then: 'The usual limit is M = 0.3, about 100 m/s. Beyond it the density changes too much, and the formula reads low.' }
      ],
      lesson: [
        { say: 'A fan pulls air through the tunnel. With the fan off nothing moves, so both water columns stand level.', set: { dp: 0, cr: 9, a: 0, code: '0012' } },
        { say: 'Fan on. The same air must pass a section nine times smaller, so it moves nine times faster there, and its pressure falls. The water shows the drop.', set: { dp: 550, cr: 9, a: 0, code: '0012' } },
        { say: 'Bernoulli and continuity turn that drop into a speed: V₂ = √(2Δp / ρ(1 − (A₂/A₁)²)). Select the water column to see the numbers.', set: { dp: 1100, cr: 9, a: 0, code: '0012' } },
        { say: 'The airfoil is symmetric and level, so the Cp curves of its two sides coincide and it makes no lift. Now turn it to 6°.', set: { dp: 1100, cr: 9, a: 0, code: '0012' } },
        { say: 'At 6° the upper side has suction and the curves part. The area between them is the lift coefficient. Case A, in gray, is the level airfoil.', from: { dp: 1100, cr: 9, a: 0, code: '0012' }, set: { dp: 1100, cr: 9, a: 6, code: '0012' }, vs: true },
        { say: 'Lift per span is q·c·cl. Twice the pressure drop doubles q and the lift, while the Cp curve stays. That is why tunnel data are given as coefficients.', from: { dp: 1100, cr: 9, a: 6, code: '0012' }, set: { dp: 2200, cr: 9, a: 6, code: '0012' }, vs: true }
      ]
    },
    make(f, v) {
      const s = lowSpeed(v.dp, v.cr), a = rad(v.a), { y: Y, x: X, h, c, at: nose } = LOW, h1 = h + 70 * (sqrt(v.cr) - 1) / 3 + 8, h3 = h + 48, AD = 2.6;
      // k = 1 in the settling chamber and 0 in the test section; the area follows from it, and so does the drawn height
      const zone = x => (x < X[2] ? [1 - ease((x - X[1]) / (X[2] - X[1])), h1, v.cr, -slope((x - X[1]) / (X[2] - X[1]), X[2] - X[1])] : [ease((x - X[3]) / (X[4] - X[3])), h3, AD, slope((x - X[3]) / (X[4] - X[3]), X[4] - X[3])]);
      const H = x => { const [k, e] = zone(x); return h + (e - h) * k; }, area = x => { const [k, , e] = zone(x); return 1 + (e - 1) * k; }, dH = x => { const [, e, , d] = zone(x); return (e - h) * d; };
      const P = C.panels(v.code, a), foil = C.foil(v.code), turn = ([x, y]) => [nose + c * (0.25 + (x - 0.25) * cos(a) + y * sin(a)), Y - c * (y * cos(a) - (x - 0.25) * sin(a))], out = foil.outline(100).map(turn);
      const inside = (x, y) => { let r = false; for (let i = 0, j = out.length - 1; i < out.length; j = i++) if ((out[i][1] > y) !== (out[j][1] > y) && x < (out[j][0] - out[i][0]) * (y - out[i][1]) / (out[j][1] - out[i][1]) + out[i][0]) r = !r; return r; };
      const vel = (x, y) => {          // relative to V2, y down. The airfoil's field fades towards the walls and the ends of the test section.
        if (x < X[2] || x > X[3]) return [1 / area(x), (y - Y) / H(x) * dH(x) / area(x)];
        const p = (x - nose) / c - 0.25, q = -(y - Y) / c, [u, w] = P.at(0.25 + p * cos(a) - q * sin(a), p * sin(a) + q * cos(a)), e = ((y - Y) / h) ** 2, k = max(0, 1 - e * e) * ease((x - X[2]) / 90) * ease((X[3] - x) / 90);
        return [1 + (u * cos(a) + w * sin(a) - 1) * k, -(w * cos(a) - u * sin(a)) * k];
      };
      if (v.dp > 0) range(9, i => Y + h1 * (i - 4) / 4.6 + 2).forEach(y => { const l = stream(vel, [X[0], y], q => q[0] > X[4], 9, inside); if (l[l.length - 1][0] > X[4] && !l.some(q => out.some(b => hypot(q[0] - b[0], q[1] - b[1]) < 4))) f.line(cut(l, 2), { w: 2, c: GREEN }); });
      const side = k => range(76, i => { const x = X[0] + (X[4] - X[0]) * i / 75; return [x, Y + k * (H(x) + 4)]; });
      const old = v.ref && { ...v.ref, s: lowSpeed(v.ref.dp, v.ref.cr), P: C.panels(v.ref.code, rad(v.ref.a)) };
      if (old && (old.a !== v.a || old.code !== v.code)) { const b = rad(old.a); f.line(C.foil(old.code).outline(100).map(([x, y]) => [nose + c * (0.25 + (x - 0.25) * cos(b) + y * sin(b)), Y - c * (y * cos(b) - (x - 0.25) * sin(b))]), OLD); }
      f.line(side(-1), { w: 7 }).line(side(1), { w: 7 }).line(out, BODY);
      f.line([[X[4] + 26, Y - h3 + 8], [X[4] + 26, Y + h3 - 8]], { w: 9, c: GRAY }).line([[X[4] + 26, Y], [X[4] + 50, Y]], { w: 14, c: GRAY }).text(X[4] + 26, Y + h3 + 32, 'Fan', { size: 26 });
      f.text(X[1] / 2 + 30, Y - h1 - 30, 'Settling chamber', { size: 26 }).text((X[2] + X[3]) / 2, Y - h - 34, 'Test section', { size: 26 }).text((X[3] + X[4]) / 2 + 20, Y - h3 - 30, 'Diffuser', { size: 26 });
      f.text(64, Y + h1 + 32, 'A_1, V_1', { at: 0, size: 26 }).text(X[3] - 12, Y + h + 32, 'A_2, V_2', { at: 1, size: 26 });
      // the U-tube: water stands higher on the side of the lower pressure
      const l = 200, r = 330, top = 455, bot = 800, px = 0.34 * s.mm, mid = 630, col = [[l, mid + px / 2], [r, mid - px / 2]], w = 15;
      f.line([[l, Y + H(l) + 8], [l, top], [l, bot], [r, bot], [r, top], [r, top - 40], [450, top - 40], [450, Y + h + 8]], { w: 2.5, c: GRAY });
      f.line([[l - w, top], [l - w, bot + w], [r + w, bot + w], [r + w, top]], { w: 3 }).line([[l + w, top], [l + w, bot - w], [r - w, bot - w], [r - w, top]], { w: 3 });
      f.line([col[0], [l, bot], [r, bot], col[1]], { w: 24, c: 'water' });
      if (px > 2) col.forEach(q => f.line([[q[0] + 18, q[1]], [430, q[1]]], { w: 2, c: BLUE, dash: 'dash' })); if (px > 16) f.double([415, mid + px / 2], [415, mid - px / 2], { w: 3, c: BLUE });
      f.text(442, mid, `Δh = ${fx(s.mm, s.mm < 100 ? 1 : 0)} mm of water`, { at: 0, c: BLUE, size: 28 }).text(l - 26, top + 14, 'p_1', { at: 1 }).text(r + 26, top + 14, 'p_2', { at: 0 });
      f.text(442, mid + 44, 'Δp = ρ_w g Δh', { at: 0, c: BLUE, size: 26 });
      // pressures on the airfoil
      const up = P.pts.filter(q => q.up), lo = P.pts.filter(q => !q.up).reverse(), most = max(...P.pts.map(q => -q.cp), ...(old ? old.P.pts.map(q => -q.cp) : [])), hi = f.reach(0, max(1, Math.ceil(most * 2 + 0.2) / 2)), st = hi > 8 ? 4 : hi > 4 ? 2 : hi > 2 ? 1 : 0.5;
      const Q = f.axes({ x: 1150, y: 100, w: 350, h: 240, xr: [0, 1], yr: [-1, hi], xt: [0, 0.5, 1], yt: [], xl: 'x/c', yl: 'C_p', zero: true });
      for (let y = -1; y <= hi + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], fx(-y, 1), { size: 22, at: 1 }); }
      if (old) [true, false].forEach(u => f.line(old.P.pts.filter(q => q.up === u).map(q => Q(q.x, -q.cp)), OLD));
      f.line(up.map(q => Q(q.x, -q.cp)), { c: BLUE }).line(lo.map(q => Q(q.x, -q.cp)), { c: RED }).text(1500, 90, 'Upper surface', { c: BLUE, size: 24, at: 1 }).text(1500, 124, 'Lower surface', { c: RED, size: 24, at: 1 });
      const fast = s.M > 0.3, L = s.q * CHORD * P.cl, facts = (s, P) => { const L = s.q * CHORD * P.cl; return [['Test-section speed V_2', `${fx(s.V, 1)} m/s`, BLUE], ['Settling chamber V_1', `${fx(s.V1, 1)} m/s`], ['Dynamic pressure q', `${big(s.q)} Pa`], ['Mach number', fx(s.M, 3), s.M > 0.3 ? RED : K], ['Reynolds number', `${fx(s.Re / 1e6, 2)} million`], ['c_l, inviscid', fx(P.cl, 3)], ['Lift per meter of span', `${big(L).replace('-', '−')} N/m`, BLUE]]; }, big = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ',');
      rows(f, 1080, 440, facts(s, P), v, old && facts(old.s, old.P));
      if (fast) wrap(f, 1080, 736, ['Above M = 0.3: air is no longer', `incompressible. V_2 reads ${fx((1 - s.V / s.exact) * 100, 1)}% low.`], { c: RED });
      if (v.dp > 0) f.flow = { at: (x, y) => { if (abs(y - Y) > H(x) + 2 || inside(x, y)) return null; const q = vel(x, y), z = 60 + 6.5 * s.V; return [q[0] * z, q[1] * z]; }, inlet: [X[0], Y - h1 + 4, Y + h1 - 4], out: X[4] };
      // what a tap explains
      const V2 = n(s.V, 1), V1 = n(s.V1, 1), qq = n(s.q, 0), dp = n(v.dp, 0), speed = () => ({ title: 'Speed in the test section', tex: tx`V_2=\sqrt{\frac{2\,\Delta p}{\rho\,[1-(A_2/A_1)^2]}}=\sqrt{\frac{2(${dp})}{1.225\,[1-(1/${v.cr})^2]}}=${V2}\ \text{m/s}`, say: 'Bernoulli between the settling chamber and the test section, with continuity for V₁.' });
      const skin = q => { const r = sqrt(max(0, 1 - q.cp)); return { title: `${q.up ? 'Upper' : 'Lower'} surface, x/c = ${fx(q.x, 2)}`, tex: tx`C_p=1-\left(\frac{V}{V_2}\right)^2=1-${n(r, 2)}^2=${n(q.cp, 2)}\\ p-p_2=C_p\,q=${n(q.cp, 2)}\times ${qq}=${n(q.cp * s.q, 0)}\ \text{Pa}`, say: q.cp < 0 ? `The air passes here at ${fx(r * s.V, 1)} m/s, faster than V₂, so the pressure is below p₂.` : `The air passes here at ${fx(r * s.V, 1)} m/s, slower than V₂, so the pressure is above p₂.` }; };
      const table = [speed, () => ({ title: 'Speed in the settling chamber', tex: tx`V_1=V_2\,\frac{A_2}{A_1}=\frac{${V2}}{${v.cr}}=${V1}\ \text{m/s}`, say: 'Continuity: the same volume of air passes every section.' }),
        () => ({ title: 'Dynamic pressure', tex: tx`q=\tfrac12\rho V_2^2=\tfrac12(1.225)(${V2})^2=${qq}\ \text{Pa}`, say: 'With a large contraction ratio, q is almost the pressure drop itself.' }),
        () => ({ title: 'Mach number', tex: tx`M=\frac{V_2}{a}=\frac{${V2}}{340.3}=${n(s.M, 3)}`, say: fast ? `Above 0.3 the density changes too much: the exact speed is ${fx(s.exact, 1)} m/s.` : 'Below 0.3 the density changes by less than 5%, so the flow is treated as incompressible.' }),
        () => ({ title: 'Reynolds number', tex: tx`Re=\frac{V_2\,c}{\nu}=\frac{${V2}\times 0.30}{1.46\times10^{-5}}=${s.Re > 0 ? sci(s.Re) : 0}`, say: 'A small model must match the Reynolds number of the full size for its drag and stall to carry over.' }),
        () => ({ title: 'Lift coefficient', tex: tx`c_l\approx\int_0^1\left(C_{p,l}-C_{p,u}\right)\,\dd\!\left(\tfrac{x}{c}\right),\qquad c_l=${n(P.cl, 3)}`, say: 'The area between the two Cp curves, for a small α. The number is from the whole pressure distribution of an inviscid panel method.' }),
        () => ({ title: 'Lift per meter of span', tex: tx`L'=q\,c\,c_l=${qq}\times 0.30\times(${n(P.cl, 3)})=${n(L, 0)}\ \text{N/m}`, say: 'Lift grows with q, so with the square of the speed.' })];
      f.tip = (x, y) => {
        if (x >= 1070 && y > 415 && y < 720) return table[max(0, min(6, Math.round((y - 440) / 40)))]();
        if (x > 1110 && y < 385) { const [ax] = Q(0, 0), k = max(0, min(1, (x - ax) / 350)), near = l => l.reduce((a, b) => (abs(b.x - k) < abs(a.x - k) ? b : a)), a = near(up), b = near(lo); const q = abs(Q(0, -a.cp)[1] - y) < abs(Q(0, -b.cp)[1] - y) ? a : b; return { ...skin(q), at: Q(q.x, -q.cp) }; }
        if (y > 430 && x > 150 && x < 760) return { title: 'Water manometer', tex: tx`\Delta h=\frac{\Delta p}{\rho_w\,g}=\frac{${dp}}{998\times 9.81}=${n(s.mm / 1000, 4)}\ \text{m}=${n(s.mm, 1)}\ \text{mm}`, say: 'The water stands higher on the side of the lower pressure, p₂.' };
        if (x < X[0] || x > X[4] + 60 || abs(y - Y) > H(min(x, X[4])) + 45) return null;
        if (x > X[2] && x < X[3]) { const at = P.pts.map(q => [q, turn([q.x, q.y])]).reduce((a, b) => (hypot(b[1][0] - x, b[1][1] - y) < hypot(a[1][0] - x, a[1][1] - y) ? b : a)); return inside(x, y) || hypot(at[1][0] - x, at[1][1] - y) < 22 ? skin(at[0]) : speed(); }
        if (x < X[1]) return table[1]();
        const A = area(min(x, X[4])), V = s.V / A; return { title: x < X[2] ? 'In the contraction' : 'In the diffuser', tex: tx`V=V_2\,\frac{A_2}{A}=\frac{${V2}}{${n(A, 2)}}=${n(V, 1)}\ \text{m/s}\\ p-p_2=\tfrac12\rho\left(V_2^2-V^2\right)=${n(s.q - RHO * V * V / 2, 0)}\ \text{Pa}`, say: x < X[2] ? 'The area falls, so the speed rises and the pressure drops.' : 'The area grows, so the speed falls and the pressure recovers. A real diffuser must open slowly, or the flow separates.' };
      };
      terms(f, 'incompressible, no losses, inviscid airfoil (no stall), wall effect on the airfoil left out. Heights and airfoil not to scale.');
      return `V₂ = √(2Δp / ρ(1 − (A₂/A₁)²)) = ${fx(s.V, 1)} m/s, with ρ = 1.225 kg/m³. No losses, and no effect of the walls on the airfoil. Chord 0.30 m; heights and airfoil are not to scale. cl is from an inviscid panel method.${stalls(v)}`;
    }
  });
})();
