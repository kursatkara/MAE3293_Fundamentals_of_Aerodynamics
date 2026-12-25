(function () {
  const C = Play.calc, { G, K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, solve, num, nice, T0, p0, terms, rows, OLD, tx, n, tint, beyond } = Play.kit;
  const { sqrt, abs, min, max, log } = Math;
  /* ---------- friction (Fanno) or heat (Rayleigh) in a duct of constant area ---------- */
  /* Ratios to the sonic state of the same flow (marked * in the books). most(M) is what brings the flow from M to M = 1: 4 f L/D for friction,
     q/(cp T01) for heat. The entropy is over cp, from the sonic state. */
  const LAW = {
    'Friction (Fanno)': { T: M => 1.2 / T0(M), p: M => sqrt(1.2 / T0(M)) / M, p0: M => (T0(M) / 1.2) ** 3 / M, T0: () => 1, room: M => (1 - M * M) / (G * M * M) + 1.2 / G * log(1.2 * M * M / T0(M)), most: M => LAW['Friction (Fanno)'].room(M) },
    'Heat (Rayleigh)': { T: M => (2.4 * M / (1 + G * M * M)) ** 2, p: M => 2.4 / (1 + G * M * M), p0: M => 2.4 / (1 + G * M * M) * (T0(M) / 1.2) ** 3.5, T0: M => 2.4 * M * M * 2 * T0(M) / (1 + G * M * M) ** 2, most: M => 1 / LAW['Heat (Rayleigh)'].T0(M) - 1 }
  }, KINDS = Object.keys(LAW), entropy = (L, M) => log(L.T(M)) - (G - 1) / G * log(L.p(M));
  const flux = M => M / T0(M) ** 3;    // mass flow per area at given total conditions, over a constant
  const downTo = (L, w, sup) => solve(M => L.most(M) - w, sup ? 1 : 1e-4, sup ? 60 : 1);            // the Mach number with exactly w left to choking
  function duct(v) {
    const fric = v.kind === KINDS[0], L = LAW[v.kind], sup = v.M1 > 1, room = L.most(v.M1), choked = v.w >= room - 1e-9; let M1 = v.M1, xs = null, Mx = null, My = null;
    if (choked && v.w > room + 1e-9) {
      if (!sup) M1 = downTo(L, v.w, false);                                                        // less air: the inlet slows until the exit is just sonic
      else if (!fric) beyond('Too much heat for this supersonic flow: a shock moves upstream out of the duct and changes the inlet. Add less heat.');
      else {                           // a normal shock at xs, with M = 1 at the exit
        const after = x => { const Ma = downTo(L, room - x, true), Mb = C.mShock(Ma); return x + L.room(Mb) - v.w; }; if (after(0) < 0) beyond('The duct is too long for this supersonic flow: the shock moves upstream out of the duct. Shorten it.');
        xs = solve(after, 0, room - 1e-7); Mx = downTo(L, room - xs, true); My = C.mShock(Mx);
      }
    }
    // the state at the fraction s of the length or the heat; ratios to the inlet
    const mach = s => { const x = s * v.w; if (xs != null && x > xs) return min(1, downTo(L, v.w - x, false)); const left = fric ? L.room(M1) - x : (1 + L.most(M1)) / (1 + x) - 1; return left <= 1e-9 ? 1 : downTo(L, left, M1 > 1); };
    const loss = xs == null ? 1 : C.p0Shock(Mx), at = s => { const M = mach(s), k = xs != null && s * v.w > xs ? loss : 1, p = L.p(M) / L.p(M1) * (k < 1 ? (L.p0(My) / L.p0(Mx)) ** -1 * k : 1); return { s, M, T: L.T(M) / L.T(M1), p, p0: p * p0(M) / p0(M1), T0: L.T0(M) / L.T0(M1) }; };
    const cuts = range(61, i => 1 - (1 - i / 60) ** 2), pts = xs == null ? cuts.map(at) : [...cuts.filter(s => s * v.w < xs - 1e-9), xs / v.w - 1e-9, xs / v.w + 1e-9, ...cuts.filter(s => s * v.w > xs + 1e-9)].map(at);
    return { ...v, L, fric, sup, room, choked, M1, xs, Mx, My, pts, out: pts[pts.length - 1], mdot: flux(M1) / flux(v.M1), ds: M => entropy(L, M) - entropy(L, M1), at };
  }
  Play.add({
    id: 'fanno-rayleigh-flow', name: 'Fanno and Rayleigh flow', theory: { duct, LAW, entropy },
    params: [{ name: 'kind', label: 'What acts on the flow', v: KINDS[0], of: KINDS }, num('M1', 'Inlet Mach number M₁', 0.4, 0.1, 3, 0.02), num('w', 'Friction 4fL/D, or heat q/(cp T₀₁)', 1.5, 0, 5, 0.02)],
    play: {
      about: 'Air flows through a duct of constant area with friction, or with heat added. Raise the amount until the flow chokes at the exit.',
      runs: [
        { name: 'Raise until it chokes', path: v => [{ set: { w: 0 }, s: 1 }, { set: { w: +min(5, LAW[v.kind].most(v.M1)).toFixed(2) }, s: 7 }] }
      ],
      steps: [
        { name: 'Friction', ask: 'Subsonic air enters at M = 0.4 and rubs along the wall. What happens to its speed?', pick: ['It slows down', 'It stays the same', 'It speeds up'], right: 2, from: { kind: KINDS[0], M1: 0.4, w: 0 }, set: { kind: KINDS[0], M1: 0.4, w: 1.5 }, then: 'It speeds up, to M = 0.54. Friction lowers the pressure and with it the density. The same mass flow through the same area then needs more speed.' },
        { name: 'Too long', ask: 'At M₁ = 0.4 the longest duct has 4fL/D = 2.31. We build one with 4. What happens?', pick: ['The exit becomes supersonic', 'Less air enters', 'The flow stops'], right: 1, from: { kind: KINDS[0], M1: 0.4, w: 2.3 }, set: { kind: KINDS[0], M1: 0.4, w: 4 }, then: 'Less air enters. The inlet Mach number falls to 0.33 and the exit stays sonic. The mass flow is 86% of what we asked for.' },
        { name: 'Supersonic', ask: 'Now the air enters at M = 2. What does friction do?', pick: ['It speeds up the flow', 'It slows down the flow', 'Nothing'], right: 1, from: { kind: KINDS[0], M1: 2, w: 0 }, set: { kind: KINDS[0], M1: 2, w: 0.2 }, then: 'It slows down the flow, to M = 1.41, and the pressure rises. Friction always drives the flow toward M = 1. A supersonic flow gets there in a much shorter duct.' },
        { name: 'Hotter, or not?', ask: 'Air enters at M = 0.3. We raise the heat from 1.82 to 1.88. What happens to the temperature at the exit?', pick: ['It rises', 'It falls', 'It stays the same'], right: 1, from: { kind: KINDS[1], M1: 0.3, w: 1.82 }, set: { kind: KINDS[1], M1: 0.3, w: 1.88 }, then: 'It falls a little, from 2.52 to 2.47 times T₁, although we add heat. Between M = 0.85 and 1 the flow speeds up so fast that the motion takes more energy than the heat brings. The total temperature still rises.' },
        { name: 'Combustor', ask: 'The same heat, 0.8, goes into air at M = 0.2 and at M = 0.4. Where is more total pressure lost?', pick: ['At M = 0.2', 'At M = 0.4', 'The same'], right: 1, from: { kind: KINDS[1], M1: 0.2, w: 0.8 }, set: { kind: KINDS[1], M1: 0.4, w: 0.8 }, vs: true, then: 'At M = 0.4: 11% against 2%. This is why the air is slowed down before it enters the combustor of a jet engine.' }
      ],
      lesson: [
        { say: 'Air enters a duct of constant area from the left. Without friction or heat, nothing changes along it.', set: { kind: KINDS[0], M1: 0.4, w: 0 } },
        { say: 'Now the wall has friction. The pressure falls along the duct and the flow speeds up. The orange path in the T-s diagram moves toward M = 1.', set: { kind: KINDS[0], M1: 0.4, w: 1.5 } },
        { say: 'At 4fL/D = 2.31 the exit is sonic. The entropy has its largest value there, so friction cannot take the flow any further. The duct is choked.', set: { kind: KINDS[0], M1: 0.4, w: 2.3 } },
        { say: 'A supersonic flow comes to M = 1 from the other side. If the duct is too long, a normal shock forms inside, and the subsonic flow behind it reaches M = 1 at the exit.', set: { kind: KINDS[0], M1: 3, w: 0.6 } },
        { say: 'Switch to heat. The flow also moves toward M = 1, and now the total temperature rises. Here it doubles.', set: { kind: KINDS[1], M1: 0.3, w: 1 } },
        { say: 'Too much heat also chokes the duct. The inlet Mach number falls until all the heat fits: thermal choking.', set: { kind: KINDS[1], M1: 0.3, w: 3 } }
      ]
    },
    make(f, v) {
      const D = duct(v), old = v.ref && duct(v.ref), X0 = 110, W = 900, Y = 160, H = 62, px = s => X0 + W * s;
      // the duct, colored by the Mach number
      D.pts.slice(1).forEach((q, i) => { const a = D.pts[i]; if (q.s - a.s < 1e-6) return; f.line([[px(a.s), Y - H], [px(q.s) + 0.8, Y - H], [px(q.s) + 0.8, Y + H], [px(a.s), Y + H]], { c: tint((a.M + q.M) / 2), w: 0.1, area: true }); });
      [1, -1].forEach(u => { f.line([[px(0), Y - u * (H + 4)], [px(1), Y - u * (H + 4)]], { w: 7 }); range(12, i => px((i + 0.5) / 12)).forEach(x => { if (v.w < 0.01) return; if (D.fric) f.arrow([x + 14, Y - u * (H - 9)], [x - 14, Y - u * (H - 9)], { c: ORANGE, w: 3 }); else f.arrow([x, Y - u * (H + 44)], [x, Y - u * (H + 12)], { c: RED, w: 4 }); }); });
      if (D.xs != null) f.line([[px(D.xs / v.w), Y - H], [px(D.xs / v.w), Y + H]], { c: RED, w: 7 });
      f.text(px(0) + 14, Y, `M_1 = ${fx(D.M1, 2)}`, { at: 0, size: 26, halo: true }).text(px(1) - 14, Y, `M_2 = ${fx(D.out.M, 2)}`, { at: 1, size: 26, halo: true }); f.text(px(0), 24, D.fric ? 'Friction at the wall' : 'Heat through the wall', { at: 0, size: 26, c: D.fric ? ORANGE : RED });
      const news = D.xs != null ? 'Choked: a shock stands in the duct' : D.choked ? D.M1 < v.M1 - 1e-6 ? 'Choked: less air enters' : 'Just choked: M_2 = 1' : 'Not choked'; f.text(px(1), 24, news, { at: 1, size: 26, c: D.choked ? RED : K });
      // the properties along the duct, over their values at the inlet
      const list = [D, old].filter(Boolean), LINES = [['M', d => q => q.M, K, 'M'], ['p', d => q => q.p, BLUE, 'p/p_1'], ['T', d => q => q.T, RED, 'T/T_1'], ['p0', d => q => q.p0, ORANGE, 'p_0/p_{0,1}']], hi = f.reach(0, 1.05 * max(1.2, ...list.flatMap(d => d.pts.flatMap(q => [q.M, q.p, q.T])))), st = nice(hi / 5);
      const Q = f.axes({ x: X0, y: 360, w: W, h: 390, xr: [0, 1], yr: [0, hi], xt: [], yt: range(Math.floor(hi / st + 1e-6) + 1, i => i * st), dy: st < 1 ? 1 : 0, xl: '', yl: '' }), unit = D.fric ? '4fx/D' : 'q/(c_pT_{0,1})'; range(6, i => i / 5).forEach(s => { const q = Q(s, 0); f.line([q, [q[0], q[1] + 9]], { w: 3 }).text(q[0], q[1] + 30, fx(s * v.w, 2), { size: 24 }); }); f.text(px(1), 824, unit, { at: 1, size: 26 }).line([Q(0, 1), Q(1, 1)], { w: 2, c: GRAY, dash: 'dash' });
      LINES.forEach(([k, get, c, t], i) => { if (old) f.line(old.pts.map(q => Q(q.s, min(hi, q[k]))), OLD); f.text(X0 + 200 + i * 150, 318, t, { size: 26, c }); }); LINES.forEach(([k, get, c]) => f.line(D.pts.map(q => Q(q.s, min(hi, q[k]))), { c }));
      // the table
      const amount = d => (d.fric ? '4fL/D' : 'q/(c_pT_{0,1})'), facts = d => [['Inlet Mach number', fx(d.M1, 3), d.M1 < d.v0 - 1e-6 ? RED : K], ['Exit Mach number', fx(d.out.M, 3)], [`${d.fric ? 'Longest duct' : 'Most heat'}, ${amount(d)}`, fx(d.room, 3)], ['Pressure p_2/p_1', fx(d.out.p, 3), BLUE], ['Temperature T_2/T_1', fx(d.out.T, 3), RED], ['Total temperature', fx(d.out.T0, 3)], ['Total pressure', fx(d.out.p0, 3), ORANGE], ['Mass flow, share of unchoked', fx(d.mdot, 3)]];
      list.forEach(d => (d.v0 = d === D ? v.M1 : v.ref.M1)); rows(f, 1130, 70, facts(D), v, old && facts(old));
      // the T-s diagram
      const Lc = D.L, Tm = 1 / Lc.T(D.M1), all = [...range(60, i => 0.12 + 0.88 * i / 59), ...range(50, i => 1 + 2.5 * ((i + 1) / 50))].map(M => [D.ds(M), Lc.T(M) * Tm]), smax = D.ds(1), path = D.pts.map(q => [D.ds(q.M) , q.T]);
      const reachT = f.reach(1, 1.15 * max(1.1, ...all.map(q => q[1]))), left = min(smax - 0.9, -0.12), right = max(smax + 0.12, 0.2), sT = nice(reachT / 4), R = f.axes({ x: 1190, y: 480, w: 330, h: 300, xr: [left, right], yr: [0, reachT], xt: [0], yt: range(Math.floor(reachT / sT + 1e-6) + 1, i => i * sT), dx: 0, dy: sT < 1 ? 1 : 0, xl: '', yl: '' }), fit = l => l.filter(q => q[0] >= left).map(q => R(...q));
      f.text(1206, 438, 'T/T_1', { at: 0, size: 26 }).text(1520, 838, '(s − s_1)/c_p', { at: 1, size: 26 }).line(fit(all), { c: GRAY, w: 3 });
      if (D.xs == null) f.line(fit(path), { c: ORANGE, w: 6 }); else { const k = D.pts.findIndex(q => q.s * v.w > D.xs); f.line(fit(path.slice(0, k)), { c: ORANGE, w: 6 }).line(fit([path[k - 1], path[k]]), { c: RED, w: 4, dash: 'dash' }).line(fit(path.slice(k)), { c: ORANGE, w: 6 }); }
      const one = R(smax, Lc.T(1) * Tm); f.dot(one, { c: K, w: 7 }).text(one[0] - 14, one[1] + (D.fric ? 0 : -26), 'M = 1', { at: 1, size: 22, halo: true }); f.dot(R(0, 1), { c: GREEN, w: 12 }).dot(R(...path[path.length - 1]), { c: ORANGE, w: 12 });
      f.handles = [{ name: 'w', x: px(1), y: Y, to: x => +(Math.round(50 * max(0, min(5, v.w * (x - X0) / W))) / 50).toFixed(2) }]; if (v.w < 0.05) f.handles[0].to = x => +(max(0, x - px(1) + 60) / 300).toFixed(2);
      // what a tap explains
      const N = (x, d = 3) => n(x, d), M1 = D.M1, M2 = D.out.M;
      const state = (q, name) => ({ title: name, tex: D.fric ? tx`M=${N(q.M)},\qquad\frac{T}{T_1}=\frac{1+0.2M_1^2}{1+0.2M^2}=${N(q.T)}\\ \frac{p}{p_1}=\frac{M_1}{M}\sqrt{\frac{T}{T_1}}=${N(q.p)}` : tx`M=${N(q.M)},\qquad\frac{p}{p_1}=\frac{1+1.4M_1^2}{1+1.4M^2}=${N(q.p)}\\ \frac{T}{T_1}=\left(\frac{p}{p_1}\cdot\frac{M}{M_1}\right)^2=${N(q.T)}`, say: D.fric ? 'No heat passes the wall, so the total temperature stays. Mass flow and energy give the two ratios.' : 'No friction, so p + ρV² stays the same. With the mass flow this gives the two ratios.' });
      const most = () => (D.fric ? { title: 'The longest duct', tex: tx`\frac{4fL^*}{D}=\frac{1-M_1^2}{\gamma M_1^2}+\frac{\gamma+1}{2\gamma}\ln\frac{(\gamma+1)M_1^2}{2+(\gamma-1)M_1^2}=${N(D.room)}\quad(M_1=${n(v.M1, 2)})`, say: 'At this length the exit is just sonic. f is the Fanning friction factor, often near 0.005; then a value of 1 means 50 diameters.' } : { title: 'The most heat', tex: tx`\frac{T_0^*}{T_{0,1}}=\frac{(1+\gamma M_1^2)^2}{(\gamma+1)M_1^2\left[2+(\gamma-1)M_1^2\right]}=${N(1 + D.room)}\\ \frac{q^*}{c_pT_{0,1}}=\frac{T_0^*}{T_{0,1}}-1=${N(D.room)}\quad(M_1=${n(v.M1, 2)})`, say: 'With this heat the exit is just sonic.' });
      const inlet = () => (M1 < v.M1 - 1e-6 ? { title: 'The inlet slows down', tex: D.fric ? tx`\frac{4fL^*}{D}(M_1)=${N(v.w, 2)}\ \Rightarrow\ M_1=${N(M1)}` : tx`\frac{T_0^*}{T_{0,1}}(M_1)=1+${N(v.w, 2)}\ \Rightarrow\ M_1=${N(M1)}`, say: `We asked for M₁ = ${fx(v.M1, 2)}, but the duct cannot pass that much air. The pressure waves run upstream and lower the inlet Mach number until the exit is just sonic.` } : { title: 'The inlet', tex: tx`M_1=${N(M1)}`, say: 'The duct can pass this flow.' });
      const totalT = () => (D.fric ? { title: 'Total temperature', tex: tx`T_{0,2}=T_{0,1}`, say: 'Friction turns motion into heat inside the flow, but no energy leaves or enters.' } : { title: 'Total temperature', tex: tx`q=c_p\left(T_{0,2}-T_{0,1}\right)\ \Rightarrow\ \frac{T_{0,2}}{T_{0,1}}=1+${N(v.w, 2)}=${N(1 + v.w)}`, say: 'All the heat goes into the total temperature. With fuel, q is the heating value times the fuel-air ratio.' });
      const totalP = () => ({ title: 'Total pressure', tex: tx`\frac{p_{0,2}}{p_{0,1}}=\frac{p_2}{p_1}\left(\frac{1+0.2M_2^2}{1+0.2M_1^2}\right)^{3.5}=${N(D.out.p0)}`, say: D.fric ? 'It always falls with friction, also in subsonic flow.' : 'Heat added to moving gas always costs total pressure, and more at a higher Mach number. So combustors work at low Mach numbers.' });
      const mass = () => ({ title: 'Mass flow', tex: tx`\frac{\dot m}{\dot m(M_1=${n(v.M1, 2)})}=\frac{M_1(1+0.2M_1^2)^{-3}}{${n(v.M1, 2)}(1+0.2\cdot${n(v.M1, 2)}^2)^{-3}}=${N(D.mdot)}`, say: 'At the same total pressure and temperature at the inlet.' });
      const shock = () => ({ title: 'The shock', tex: tx`M_x=${N(D.Mx)}\ \Rightarrow\ M_y=${N(D.My)}`, say: 'The duct is longer than the supersonic flow can stand. A shock forms where the subsonic flow behind it becomes sonic just at the exit. Here the pressure at the exit is taken to be low enough.' });
      const table = [inlet, () => state(D.out, 'The exit'), most, () => state(D.out, 'The exit'), () => state(D.out, 'The exit'), totalT, totalP, mass];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 375) return table[max(0, min(7, Math.round((y - 70) / 40)))](); if (x > 1130 && y > 420 && y < 850) return { title: D.fric ? 'The Fanno line' : 'The Rayleigh line', tex: tx`\frac{s-s_1}{c_p}=\ln\frac{T}{T_1}-\frac{\gamma-1}{\gamma}\ln\frac{p}{p_1},\qquad\frac{s_2-s_1}{c_p}=${N(D.ds(M2) )}`, say: D.fric ? 'All states with the same mass flow and total temperature. Friction can only raise the entropy, so the flow moves to the point of most entropy, M = 1, from both sides.' : 'All states with the same mass flow and p + ρV². Heating raises the entropy and moves the flow to M = 1. Cooling moves it the other way.' }; if (x > 1040) return null;
        const s = (x - X0) / W; if (s < 0 || s > 1) return null; if (D.xs != null && y < 260 && abs(px(D.xs / v.w) - x) < 14) return shock(); const q = D.at(s), name = `At ${D.fric ? '4fx/D' : 'q/(cpT₀₁)'} = ${fx(s * v.w, 2)}`; if (y > 340 && y < 770) { const near = LINES.map(([k]) => q[k]).reduce((a, b) => (abs(Q(s, b)[1] - y) < abs(Q(s, a)[1] - y) ? b : a)); return { ...(D.xs != null && s * v.w > D.xs ? shock() : state(q, name)), at: Q(s, min(hi, near)) }; }
        if (y > 80 && y < 250) return D.xs != null && s * v.w > D.xs ? shock() : state(q, name); return null;
      };
      f.flow = { inlet: [px(0), Y - H + 14, Y + H - 14], out: px(1), at: (x, y) => { const s = (x - X0) / W; if (s < 0 || s > 1 || abs(y - Y) > H - 8) return null; const i = max(0, D.pts.findIndex(q => q.s >= s)), q = D.pts[i]; return [230 * q.M * sqrt(q.T), 0]; } };
      terms(f, `steady one-dimensional flow, γ = 1.4, constant area; ${D.fric ? 'friction without heat transfer (f = Fanning friction factor)' : 'heat without friction, constant cp'}; the exit pressure is low enough.`);
      return `${news.replace('M_2', 'M2')}. The flow goes from M = ${fx(M1, 2)} to ${fx(M2, 2)}, and keeps ${fx(100 * D.out.p0, 0)}% of its total pressure.`;
    }
  });
})();
