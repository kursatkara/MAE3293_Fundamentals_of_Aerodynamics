(function () {
  const C = Play.calc, { G, K, BLUE, RED, GREEN, ORANGE, GRAY, deg, range, fx, solve, num, nice, p0, terms, rows, OLD, tx, n, mix, beyond } = Play.kit;
  const { tan, asin, atan2, sqrt, abs, min, max, log, round } = Math;
  /* ---------- the plane jet from a supersonic nozzle ---------- */
  /* The steady Euler equations, marched downstream from the exit, which works while the flow stays supersonic. Upper half of the jet; the
     axis is a wall by symmetry. Lengths are in half exit heights, pressures in units of the surroundings pB, densities so that a^2 = 1.4 in the
     exit. CELLS strips of equal width between the axis and the edge of the jet; fluxes of Harten, Lax and van Leer with van Leer slopes, second
     order in x. At the edge a wave of the outer strip, a shock or an expansion, sets the pressure pB and with it the slope of the edge. */
  const CELLS = 36, LONG = 24, H0 = G / (G - 1), made = {};
  const pushed = (M, p) => { const s = ((1 / p - 1) * 6 / 7 + 1) / (M * M); if (s >= 1) return null; const b = asin(sqrt(s)), w = shockFromBeta(M, b, G); return { b, t: C.turn(M, b), M: w.M2 }; };      // the oblique shock from p to pB = 1
  const lip = (M, p) => {              // the turn that brings the pressure p at the Mach number M to 1, positive away from the axis; null when no shock can
    if (p >= 1) return C.nu(sqrt(5 * ((p0(M) * p) ** (1 / 3.5) - 1))) - C.nu(M);
    const w = pushed(M, p); return w && -w.t;
  };
  const fast = (M, p) => sqrt(5 * ((p0(M) * p) ** (1 / 3.5) - 1));                                 // the Mach number after isentropic expansion to pB
  const regular = (M, p) => { const w = pushed(M, p); return !!w && w.M > 1.0001 && C.shock(w.M, w.t) != null; };
  function march(Me, pe) {             // { X, E, P, W: Mach numbers, stop }: stations, edge, and the values in the strips at each station
    const N = CELLS, a = 4 * N, w = new Float64Array(a), w1 = new Float64Array(a), F = new Float64Array(a), F1 = new Float64Array(a), R = new Float64Array(a), R1 = new Float64Array(a), S = new Float64Array(a), gl = new Float64Array(4), gr = new Float64Array(4), L = new Float64Array(4), Z = new Float64Array(4), side = new Float64Array(12);
    for (let i = 0; i < N; i++) { w[4 * i] = pe; w[4 * i + 1] = Me * sqrt(G); w[4 * i + 2] = 0; w[4 * i + 3] = pe; }
    const flux = (q, o, to, at) => { const m = q[o] * q[o + 1]; to[at] = m; to[at + 1] = m * q[o + 1] + q[o + 3]; to[at + 2] = m * q[o + 2]; to[at + 3] = m * (H0 * q[o + 3] / q[o] + (q[o + 1] ** 2 + q[o + 2] ** 2) / 2); };
    let steep = 0; const lam = [0, 0];
    const slopes = q => { const [r, u, v, p] = q, a2 = G * p / r; if (!(u * u > a2 * 1.0005)) return false; const s = sqrt(a2 * (u * u + v * v - a2)), d = u * u - a2; lam[0] = (u * v - s) / d; lam[1] = (u * v + s) / d; return true; };
    const change = (w, y, R) => {      // the change of the fluxes per unit of x, and the slope of the edge
      const o = a - 4, M = sqrt((w[o + 1] ** 2 + w[o + 2] ** 2) * w[o] / (G * w[o + 3])), t = M > 1.001 ? lip(M, w[o + 3]) : null; if (t == null) return null; const edge = tan(atan2(w[o + 2], w[o + 1]) + t); steep = 0;
      for (let i = 0; i < N - 1; i++) for (let k = 0; k < 4; k++) { const j = 4 * i + k, b = i ? w[j] - w[j - 4] : k === 2 ? 2 * w[j] : 0, c = w[j + 4] - w[j]; S[j] = b * c > 0 ? 2 * b * c / (b + c) : 0; } for (let k = 0; k < 4; k++) S[o + k] = 0;
      R.fill(0);
      for (let j = 0; j < N; j++) { const s = edge * j / N; for (let k = 0; k < 4; k++) { Z[k] = w[4 * j + k] - S[4 * j + k] / 2; L[k] = j ? w[4 * j - 4 + k] + S[4 * j - 4 + k] / 2 : k === 2 ? -Z[k] : Z[k]; }
        if (!slopes(L)) return null; let lo = lam[0], hi = lam[1]; if (!slopes(Z)) return null; lo = min(lo, lam[0], s) - s; hi = max(hi, lam[1], s) - s; steep = max(steep, -lo, hi); flux(L, 0, gl, 0); flux(Z, 0, gr, 0);
        const across = (q, f, k) => (k === 0 ? q[0] * q[2] : k === 1 ? q[0] * q[1] * q[2] : k === 2 ? q[0] * q[2] * q[2] + q[3] : f[3] * q[2] / q[1]) - s * f[k];
        for (let k = 0; k < 4; k++) { const g = (hi * across(L, gl, k) - lo * across(Z, gr, k) + hi * lo * (gr[k] - gl[k])) / (hi - lo); R[4 * j + k] += g; if (j) R[4 * j - 4 + k] -= g; } }
      R[o + 1] += edge; R[o + 2] -= 1; return edge;      // the edge is a streamline: only the pressure pB acts on it
    };
    const back = (F, y, w) => { for (let i = 0; i < N; i++) { const o = 4 * i, k = N / y, m = F[o] * k, b = F[o + 1] * k, v = F[o + 2] / F[o], c = F[o + 3] / F[o] - v * v / 2, A = 0.5 - H0, B = H0 * b / m, d = B * B + 4 * A * c; if (!(d >= 0)) return false; const u = (-B - sqrt(d)) / (2 * A), p = b - m * u; if (!(p > 0 && u > 0)) return false; w[o] = m / u; w[o + 1] = u; w[o + 2] = v; w[o + 3] = p; } return true; };
    const out = { X: [], E: [], P: [], M: [], T: [], stop: null }, keep = (x, y) => { out.X.push(x); out.E.push(y); const p = [], M = [], t = []; for (let i = 0; i < N; i++) { const o = 4 * i; p.push(w[o + 3]); M.push(sqrt((w[o + 1] ** 2 + w[o + 2] ** 2) * w[o] / (G * w[o + 3]))); t.push(w[o + 2] / w[o + 1]); } out.P.push(p); out.M.push(M); out.T.push(t); };
    let x = 0, y = 1, next = 0.1; keep(0, 1);
    while (x < LONG) {
      const e = change(w, y, R); if (e == null) { out.stop = x; break; } const dx = min(0.45 * y / N / steep, 0.1); for (let i = 0; i < N; i++) flux(w, 4 * i, F, 4 * i); for (let j = 0; j < a; j++) { F[j] *= y / N; F1[j] = F[j] + dx * R[j]; }
      const y1 = y + dx * e; if (!back(F1, y1, w1)) { out.stop = x; break; } const e1 = change(w1, y1, R1); if (e1 == null) { out.stop = x; break; } for (let j = 0; j < a; j++) F1[j] = F[j] + dx * (R[j] + R1[j]) / 2; y += dx * (e + e1) / 2; if (!back(F1, y, w)) { out.stop = x; break; } x += dx; if (x >= next) { keep(x, y); next = x + 0.1; }
    }
    return out;
  }
  function jet(v) {
    const key = v.Me + '|' + v.r; if (made[key]) return made[key]; const { Me, r } = v, turn = lip(Me, r);
    if (turn == null) beyond('The surroundings push so hard that the shock moves into the nozzle. Raise pe/pB. See the nozzle playground for this case.');
    const F = march(Me, r), mid = F.P.map(p => p[0]), Mj = fast(Me, r), cross = []; mid.forEach((p, i) => { if (i && (mid[i - 1] - 1) * (p - 1) < 0 && max(abs(r - 1), 0) > 0.015) cross.push(F.X[i - 1] + (F.X[i] - F.X[i - 1]) * (1 - mid[i - 1]) / (p - mid[i - 1])); });
    const w = r < 1 ? pushed(Me, r) : null, far = r > 1 ? 2 * C.nu(Mj) - C.nu(Me) : null, wave = w && w.M > 1.0001 ? C.shock(w.M, w.t) : null;
    const old = Object.keys(made); if (old.length > 20) delete made[old[0]];
    // after both waves of a kind have crossed on the axis: a reflected shock, or the second half of the expansion
    const first = abs(r - 1) < 1e-9 ? 1 : r > 1 ? (far < 2.2 ? r * p0(Me) / p0(solve(M => C.nu(M) - far, 1, 40)) : null) : wave ? wave.p : null;
    return (made[key] = { ...F, Me, r, mid, Mj, turn, w, first, cell: cross.length > 2 ? (cross[2] - cross[0]) / 2 : null, linear: 2 * sqrt(Mj * Mj - 1), regular: r >= 1 || regular(Me, r) });      // cells in exit heights
  }
  const bound = M => 1 / ((2.8 * M * M - 0.4) / 2.4), reflect = M => { const lo = bound(M) * 1.0001; return solve(p => (regular(M, p) ? 1 : -1), lo, 0.9999); };
  const Ms = range(18, i => 1.3 + 0.1 * i), limits = Ms.map(reflect);
  const state = J => (abs(J.r - 1) < 0.004 ? 'Matched: no waves' : J.r > 1 ? 'Underexpanded: fans at the lips' : J.stop == null ? 'Overexpanded: shocks at the lips' : 'Overexpanded: Mach disk');
  Play.add({
    id: 'shock-diamonds', name: 'Shock diamonds', theory: { jet, lip, regular, reflect, bound },
    params: [num('r', 'Exit pressure pe/pB', 1.5, 0.3, 3, 0.02), num('Me', 'Exit Mach number Me', 2, 1.3, 3, 0.05)],
    play: {
      about: 'A supersonic jet leaves a nozzle at a pressure that differs from the surroundings. Change the exit pressure and watch the diamonds form.',
      glide: ['r', 'Me'],
      runs: [{ name: 'Raise the exit pressure', path: v => [{ set: { r: 0.6 }, s: 1 }, { set: { r: 2.4 }, s: 9 }, { set: { r: v.r }, s: 1.5 }] }],
      steps: [
        { name: 'Too far', ask: 'The exit pressure is twice the pressure of the surroundings. What is the lowest pressure on the axis?', pick: ['pB', 'About 0.7 pB', 'About 0.44 pB'], right: 2, from: { r: 2, Me: 2 }, set: { r: 2, Me: 2 }, then: 'About 0.44 pB. Each fan alone brings the pressure down to pB, but on the axis both fans act. The flow expands too far and must be pressed together again.' },
        { name: 'No diamonds', ask: 'When does a supersonic jet leave the nozzle without any waves?', pick: ['When pe = pB', 'When Me = 1', 'Never'], right: 0, from: { r: 1.5, Me: 2 }, set: { r: 1, Me: 2 }, then: 'When the exit pressure equals the pressure of the surroundings. A rocket climbs through falling pressure, so its nozzle is matched at one altitude only.' },
        { name: 'A faster jet', ask: 'At pe/pB = 1.2 the exit Mach number goes from 1.5 to 2.5. What happens to the length of the cells?', pick: ['Shorter', 'The same', 'About twice as long'], right: 2, from: { r: 1.2, Me: 1.5 }, set: { r: 1.2, Me: 2.5 }, vs: true, then: 'About twice as long, from 2.8 to 5.4 exit heights. The waves lie flatter in a faster jet, so they need more length to cross it.' },
        { name: 'The other way', ask: 'Now the exit pressure is 0.7 of the surroundings. What happens first to the pressure on the axis?', pick: ['It falls further', 'It jumps above pB', 'It goes to pB and stays'], right: 1, from: { r: 1.5, Me: 2 }, set: { r: 0.7, Me: 2 }, then: 'It jumps above pB, to 1.40. A shock leaves each lip and raises the pressure to pB. They cross on the axis, and the second jump goes past it.' },
        { name: 'Lower still', ask: 'At Me = 2 the exit pressure goes from 0.6 to 0.5 of the surroundings. What changes on the axis?', pick: ['The shocks no longer cross regularly', 'The diamonds get longer', 'Nothing'], right: 0, from: { r: 0.6, Me: 2 }, set: { r: 0.5, Me: 2 }, then: 'The shocks no longer cross regularly. Behind the lip shock the flow is too slow to be turned back, so a strong shock stands across the axis: a Mach disk, with subsonic flow behind it.' }
      ],
      lesson: [
        { say: 'At the design condition the exit pressure equals that of the surroundings. The jet leaves straight, with one color and no waves.', set: { r: 1, Me: 2 } },
        { say: 'Raise the exit pressure a little. The jet is underexpanded: it grows outside the nozzle until its edge has the pressure pB.', set: { r: 1.2, Me: 2 } },
        { say: 'The fans from the two lips cross, and on the axis the pressure falls below pB: the dark blue part. At the edge of the jet the fans come back as compression waves.', set: { r: 1.5, Me: 2 } },
        { say: 'The compression brings the pressure on the axis back up, and everything starts again. These repeated cells are the shock diamonds. In a hot exhaust the red parts glow.', set: { r: 1.8, Me: 2 } },
        { say: 'Below 1 the jet is overexpanded. Shocks leave the lips, the jet gets narrower, and the first diamond has high pressure.', set: { r: 0.7, Me: 2 } },
        { say: 'The map on the right shows which case we have. Drag the point: up for fans, down for shocks, and below the orange line for a Mach disk.', set: { r: 0.5, Me: 2 } }
      ]
    },
    make(f, v) {
      const J = jet(v), old = v.ref && jet(v.ref), k = 47, X0 = 200, Y = 225, HIGH = 168, WIDE = 17.5, px = x => X0 + k * x, count = J.X.length, last = J.X.filter(x => x <= WIDE).length;
      // the pressure in flat colors, blue below the surroundings and red above; strips along the jet, joined while the color stays
      const STR = 18, per = CELLS / STR, level = p => max(-8, min(8, round(log(p) / 0.13))), color = l => (l < 0 ? mix((-l / 9) ** 0.7, 'flow-sub', 'exp') : mix((l / 9) ** 0.7, 'flow-sub', 'comp')), y = (i, s) => min(HIGH, k * J.E[i] * s / STR);
      for (let s = 0; s < STR; s++) { let from = 0, now = null; const put = to => { if (now == null || to <= from) return; const a = [], b = []; for (let i = from; i <= to; i += 1) { a.push([px(J.X[i]) + (i === to ? 0.8 : 0), y(i, s)]); b.push([px(J.X[i]) + (i === to ? 0.8 : 0), y(i, s + 1) + 0.6]); } if (b.every(q => q[1] <= a[0][1] + 0.7)) return; const c = color(now); if (s === 0) f.line([...b.map(q => [q[0], Y - q[1]]), ...b.slice().reverse().map(q => [q[0], Y + q[1]])], { c, w: 0.1, area: true }); else [1, -1].forEach(u => f.line([...a.map(q => [q[0], Y - u * q[1]]), ...b.slice().reverse().map(q => [q[0], Y - u * q[1]])], { c, w: 0.1, area: true })); };
        for (let i = 0; i < last - 1; i++) { let q = 0; for (let c = 0; c < per; c++) q += J.P[i][per * s + c] / per; const l = level(q); if (l !== now) { put(i); from = i; now = l; } } put(last - 1); }
      // streamlines share the mass flow equally, which the strips do not; so follow the direction of the flow
      [0.25, 0.5, 0.75].forEach(h => { const l = [[0, h]]; for (let i = 1; i < last; i++) { const [x, y0] = l[l.length - 1], c = min(CELLS - 1, Math.floor(y0 / J.E[i - 1] * CELLS)); l.push([J.X[i], y0 + J.T[i - 1][c] * (J.X[i] - x)]); } [1, -1].forEach(u => f.line(l.filter(q => k * q[1] < HIGH).map(q => [px(q[0]), Y - u * k * q[1]]), { w: 1.8, c: GREEN })); });
      const edge = (J, o) => [1, -1].forEach(u => { const l = J.X.map((x, i) => [x, J.E[i]]).filter(q => q[0] <= WIDE); const at = l.findIndex(q => k * q[1] > HIGH); f.line((at < 0 ? l : l.slice(0, at)).map(q => [px(q[0]), Y - u * k * q[1]]), o); }); if (old) edge(old, OLD); edge(J, { c: K, w: 3 });
      [1, -1].forEach(u => f.line([[70, Y - u * k * 0.62], [px(0) - 40, Y - u * k * 0.97], [px(0), Y - u * k]], { w: 9, c: 'body' })); f.line([[60, Y], [px(WIDE), Y]], { w: 1.5, c: GRAY, dash: 'dash' }).text(70, Y - 78, 'Nozzle', { at: 0, size: 24 });
      if (J.stop != null) { const x = px(J.X[count - 1]); f.line([[x + 6, Y - 20], [x + 6, Y + 20]], { c: RED, w: 7 }).text(x + 30, Y - 20, 'Mach disk: subsonic flow behind it.', { at: 0, size: 24, c: RED, halo: true }).text(x + 30, Y + 16, 'The calculation ends here.', { at: 0, size: 24, c: RED, halo: true }); }
      f.text(60, 26, state(J), { at: 0, size: 26 }).text(px(WIDE), 26, 'Blue: below p_B. Red: above.', { at: 1, size: 24, c: GRAY });
      // the pressure on the axis, on the same scale along x
      const list = [J, old].filter(Boolean), hi = f.reach(0, 1.1 * max(1.2, ...list.flatMap(j => j.mid))), step = nice(hi / 4), Q = f.axes({ x: X0, y: 520, w: k * WIDE, h: 260, xr: [0, WIDE], yr: [0, hi], xt: range(9, i => 2 * i), yt: range(Math.floor(hi / step + 1e-6) + 1, i => i * step), dx: 0, dy: step < 1 ? 1 : 0, xl: '', yl: '' });
      f.text(X0 + 16, 482, 'Pressure on the axis, p/p_B', { at: 0, size: 26 }).text(px(WIDE), 836, 'x in half exit heights', { at: 1, size: 24 }); f.line([Q(0, 1), Q(WIDE, 1)], { w: 2, c: GRAY, dash: 'dash' });
      const axis = (j, o) => f.line(j.X.map((x, i) => [x, j.mid[i]]).filter(q => q[0] <= WIDE).map(q => Q(q[0], min(hi, q[1]))), o); if (old) axis(old, OLD); axis(J, { c: BLUE });
      // the table
      const D = x => (x == null ? '–' : `${fx(x, 2)} heights`), facts = J => [['Exit pressure p_e/p_B', fx(J.r, 2)], ['Reservoir p_0/p_B', fx(J.r * p0(J.Me), 1)], ['Fully expanded Mach number', fx(J.Mj, 2)], ['Turn at the lips', `${fx(deg(J.turn), 1)}°`, J.turn < 0 ? RED : BLUE], ['First p/p_B behind the crossing', J.first == null ? '–' : fx(J.first, 2), BLUE], ['First cell, computed', D(J.cell), ORANGE], ['Cell, linear theory', D(J.linear)]];
      rows(f, 1130, 70, facts(J), v, old && facts(old));
      // which jet belongs to which pressure
      const lg = Math.log2, W = f.axes({ x: 1190, y: 420, w: 330, h: 370, xr: [1.3, 3], yr: [lg(0.09), lg(3)], xt: [1.5, 2, 2.5, 3], yt: [], dx: 1, xl: '', yl: '' }); [0.1, 0.2, 0.5, 1, 2, 3].forEach(p => { const q = W(1.3, lg(p)); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], fx(p, 1), { size: 22, at: 1 }); });
      f.text(1206, 384, 'p_e/p_B', { at: 0, size: 26 }).text(1520, 850, 'M_e', { at: 1, size: 26 }).line([W(1.3, 0), W(3, 0)], { c: K, w: 3 }).line(Ms.map((M, i) => W(M, lg(limits[i]))), { c: ORANGE, w: 3 }).line(Ms.map(M => W(M, lg(bound(M)))), { c: RED, w: 3 });
      f.text(1505, W(3, 0.8)[1], 'expansion fans', { at: 1, size: 22, c: BLUE }).text(1505, W(3, -0.5)[1], 'shocks', { at: 1, size: 22, c: RED }).text(W(2.42, 0)[0], W(3, -1.8)[1], 'Mach disk', { at: 1, size: 22, c: ORANGE }).text(1200, W(1.3, -3.05)[1], 'shock in the nozzle', { at: 0, size: 22, c: GRAY });
      if (old) f.dot(W(old.Me, lg(old.r)), { c: GRAY, w: 10 }); const dot = W(J.Me, lg(J.r));
      f.handles = [{ name: 'r', x: dot[0], y: dot[1], to: (x, y) => { const Me = +(Math.round(20 * max(1.3, min(3, 1.3 + 1.7 * (x - 1190) / 330))) / 20).toFixed(2), r = 2 ** (lg(0.09) + (790 - y) / 370 * (lg(3) - lg(0.09))); return { Me, r: +(Math.ceil(50 * max(0.3, bound(Me) * 1.02, min(3, r))) / 50).toFixed(2) }; } }];
      // what a tap explains
      const N = (x, d = 2) => n(x, d), S2 = J.w, expand = () => ({ title: 'Fully expanded Mach number', tex: tx`\frac{p_0}{p_B}=\frac{p_e}{p_B}\left(1+0.2M_e^2\right)^{3.5}=${N(J.r * p0(J.Me))}\\ M_j=\sqrt{5\left[\left(\frac{p_0}{p_B}\right)^{2/7}-1\right]}=${N(J.Mj, 3)}`, say: 'The Mach number that the flow has when it reaches the pressure of the surroundings without losses, as at the edge of an underexpanded jet.' });
      const turning = () => (abs(J.turn) < 1e-6 ? { title: 'At the lip', tex: tx`p_e=p_B\ \Rightarrow\ \theta=0`, say: 'Nothing to adjust, so the jet leaves straight and without waves.' } : J.turn > 0 ? { title: 'Expansion at the lip', tex: tx`\theta=\nu(M_j)-\nu(M_e)=${N(deg(C.nu(J.Mj)), 2)}^\circ-${N(deg(C.nu(J.Me)), 2)}^\circ=${N(deg(J.turn), 2)}^\circ`, say: 'The pressure at the exit is too high. A Prandtl-Meyer fan at each lip lowers it to pB and turns the edge of the jet outward.' } : { title: 'Shock at the lip', tex: tx`\frac{p_B}{p_e}=${N(1 / J.r, 3)}\ \Rightarrow\ \beta=${N(deg(S2.b), 1)}^\circ,\quad\theta=${N(-deg(J.turn), 2)}^\circ,\quad M_2=${N(S2.M)}`, say: 'The pressure at the exit is too low. An oblique shock from each lip raises it to pB and turns the edge of the jet inward.' });
      const second = () => ({ title: 'Behind the crossing on the axis', tex: J.r > 1 ? (J.first == null ? tx`\nu_3=\nu(M_e)+2\theta` : tx`\nu_3=\nu(M_e)+2\theta=${N(deg(C.nu(J.Me) + 2 * J.turn), 2)}^\circ\ \Rightarrow\ \frac{p_3}{p_B}=${N(J.first, 3)}`) : J.first == null ? tx`\theta>\theta_{\max}(M_2)` : abs(J.r - 1) < 1e-6 ? tx`\frac{p}{p_B}=1` : tx`\frac{p_3}{p_B}=\frac{p_e}{p_B}\cdot\frac{p_2}{p_e}\cdot\frac{p_3}{p_2}=${N(J.first, 3)}`, say: J.r > 1 ? 'Both fans act on the axis, so the flow there expands twice, far past pB. The surroundings then press it back, and the pattern repeats.' : J.first == null ? 'The flow behind the lip shock is too slow to turn back by θ with a regular shock. A Mach disk stands on the axis instead (in a plane jet also called a Mach stem).' : 'Two shocks cross on the axis and the pressure overshoots pB. Reflected at the edge of the jet they become expansions.' });
      const cells = () => ({ title: 'Length of a cell', tex: tx`\frac{L}{h_e}=2\sqrt{M_j^2-1}=2\sqrt{${N(J.Mj)}^2-1}=${N(J.linear)}${J.cell == null ? '' : tx`,\qquad\text{computed: }${N(J.cell)}`}`, say: 'Linear theory: weak waves at the Mach angle cross the jet twice in each cell; he is the exit height. Strong expansions make the jet wider and the cells longer. In a round jet the factor is 1.31 in place of 2, with the diameter.' });
      const table = [turning, expand, expand, turning, second, cells, cells];
      f.tip = (x, yy) => {
        if (x > 1115 && yy > 48 && yy < 335) return table[max(0, min(6, round((yy - 70) / 40)))](); if (x > 1130 && yy > 370 && yy < 850) return { title: 'Limits for this exit Mach number', tex: tx`\frac{p_e}{p_B}=1,\qquad\text{Mach disk below }${N(reflect(J.Me))},\qquad\text{normal shock at the exit: }${N(bound(J.Me), 3)}`, say: 'Above 1 fans, below 1 shocks. Under the orange line the shocks from the lips cannot cross regularly on the axis. Under the red one a normal shock enters the nozzle. In a round jet a Mach disk also appears when pe/pB is high.' }; if (x > 1060) return null;
        const X = (x - X0) / k; if (X < 0) return yy < 420 && x > 60 ? turning() : null; if (X > J.X[last - 1]) return J.stop != null && yy < 420 ? second() : null; const i = J.X.reduce((b, q, i) => (abs(q - X) < abs(J.X[b] - X) ? i : b), 0);
        const at = c => { const p = J.P[i][c], M = J.M[i][c]; return { title: c ? 'In the jet' : 'On the axis', tex: tx`x=${N(X, 1)},\qquad\frac{p}{p_B}=${N(p, 3)},\qquad M=${N(M)}`, say: p < 0.97 ? 'Below the pressure of the surroundings: the flow has expanded too far.' : p > 1.03 ? 'Above the pressure of the surroundings.' : 'At the pressure of the surroundings.' }; };
        if (yy > 500 && yy < 810) return { ...at(0), at: Q(X, min(hi, J.mid[i])) }; if (yy > 420) return null; const d = abs(yy - Y) / k; if (d > J.E[i] + 0.15) return { title: 'Surroundings', tex: tx`p=p_B`, say: 'Still air. In reality it mixes with the jet, and the diamonds fade after a few cells.' }; if (X < 0.6 && d > 0.75) return turning(); return at(min(CELLS - 1, Math.floor(d / J.E[i] * CELLS)));
      };
      f.flow = { inlet: [px(0), Y - k + 4, Y + k - 4], out: px(J.X[last - 1]) - 4, at: (x, yy) => { const X = (x - X0) / k; if (X < 0 || X > J.X[last - 1]) return null; const i = min(last - 1, J.X.findIndex(q => q >= X)), d = (Y - yy) / k; if (abs(d) > J.E[i] || k * abs(d) > HIGH) return null; const c = min(CELLS - 1, Math.floor(abs(d) / J.E[i] * CELLS)), u = 260; return [u, -u * J.T[i][c] * Math.sign(d)]; } };
      terms(f, 'steady, plane, inviscid jet at γ = 1.4, with uniform flow at the exit. The Euler equations are marched downstream. No mixing with the air around it.');
      return `${state(J)}. ${J.stop != null ? 'The shocks from the lips cannot cross regularly on the axis.' : abs(J.r - 1) < 0.004 ? 'The jet leaves straight.' : `The pressure on the axis ${J.r > 1 ? 'falls to' : 'rises to'} ${J.first == null ? 'almost nothing' : fx(J.first, 2) + ' pB'} and then comes back, again and again.`}`;
    }
  });
})();
