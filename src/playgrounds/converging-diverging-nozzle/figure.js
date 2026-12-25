(function () {
  const C = Play.calc, { G, K, BLUE, RED, GREEN, ORANGE, GRAY, deg, range, fx, num, T0, p0, ease, terms, rows, OLD, tx, n, tint } = Play.kit;
  const { sin, cos, tan, abs, min, max, atan2 } = Math;
  /* ---------- a converging-diverging nozzle and its back pressure ---------- */
  /* Quasi-one-dimensional and inviscid, areas over the throat; the regimes come from nozzle() in quasi1d.js. The jet is plane:
     straight waves from the two lips, followed only until waves of different families have crossed once. */
  const AI = 2.2, XT = 0.36, SHAPE = (x, Ae) => (x < XT ? 1 + (AI - 1) * (1 - ease(x / XT)) : 1 + (Ae - 1) * ease((x - XT) / (1 - XT)));
  const where = (A, Ae) => XT + (1 - XT) * Math.acos(max(-1, min(1, 1 - 2 * (A - 1) / (Ae - 1)))) / Math.PI;      // the place of an area in the diverging part
  const made = {};
  function flow(v) {                   // the state, and the Mach number and total pressure along the nozzle, x from 0 to 1
    const key = v.Ae + '|' + v.pb; if (made[key]) return made[key];
    const s = nozzle(v.Ae, v.pb, G), area = x => SHAPE(x, v.Ae), inside = s.regime === 'shock-inside', xs = inside ? where(s.As, v.Ae) : null, sup = !['none', 'subsonic', 'choked-subsonic', 'shock-inside'].includes(s.regime);
    const mach = x => { const a = max(1, area(x)); if (s.regime === 'none') return 0; if (s.regime === 'subsonic') return C.machOf(a / s.Astar, false); if (x <= XT || s.regime === 'choked-subsonic') return C.machOf(a, false); return inside && x >= xs ? C.machOf(a / s.A2s, false) : C.machOf(a, true); };
    const total = x => (inside && x >= xs ? s.p02 : 1), Me = s.regime === 'none' ? 0 : s.Me || C.machOf(v.Ae, false), pe = s.regime === 'none' ? 1 : s.pe || v.pb, old = Object.keys(made); if (old.length > 60) delete made[old[0]];
    return (made[key] = { s, area, mach, total, xs, sup, Me, pe, mdot: s.regime === 'none' ? 0 : s.mdot, thrust: v.Ae * (G * pe * Me * Me + pe - v.pb), jet: jet(s, Me) });
  }
  // The waves at the lips, angles from the axis, positive away from it. kind: 'shock', 'mach' (no regular reflection on the axis), 'fan' or null.
  function jet(s, Me) {
    if (s.ob) {
      const { beta, theta } = s.ob, w = shockFromBeta(Me, beta, G), r = w.M2 > 1 && beta < betaSonic(Me, G) ? oblique(w.M2, theta, G, false) : null;
      return r && r.type === 'shock' ? { kind: 'shock', beta, theta, M2: w.M2, back: r.beta - theta, M3: r.M2, p3: s.pb * r.p21 } : { kind: 'mach', beta, theta, M2: w.M2 };
    }
    if (s.ex) { const { Mj, dnu, mu1, mu2 } = s.ex, n0 = C.nu(Me); return { kind: 'fan', Mj, dnu, mu1, mu2, rays: range(13, i => { const M = Me + (Mj - Me) * i / 12; return { M, dir: C.nu(M) - n0, a: C.nu(M) - n0 - C.mu(M) }; }) }; }
    return { kind: null };
  }
  const SAY = {
    none: ['No flow', 'The back pressure equals the reservoir pressure, so nothing moves. Lower it.'],
    subsonic: ['Subsonic throughout: not choked', 'The nozzle works like a venturi: the flow is fastest at the throat, and the exit pressure equals the back pressure.'],
    'choked-subsonic': ['Choked: M = 1 at the throat only', 'The throat is just sonic and the flow behind it is subsonic again. From here on the mass flow no longer rises.'],
    'shock-inside': ['Choked, with a normal shock in the diverging section', 'The flow is supersonic from the throat to the shock and subsonic behind it, where it slows further to meet the back pressure at the exit.'],
    'shock-exit': ['A normal shock at the exit', 'The nozzle is supersonic everywhere inside.'],
    overexpanded: ['Overexpanded: shocks at the lips', 'The exit pressure is below the back pressure. Oblique shocks outside the nozzle raise it.'],
    design: ['Design condition: p_e = p_B', 'The jet leaves parallel, with no waves.'],
    underexpanded: ['Underexpanded: expansion fans at the lips', 'The exit pressure is above the back pressure. The jet expands further outside the nozzle.']
  };
  Play.add({
    id: 'converging-diverging-nozzle', name: 'Converging-diverging nozzle',
    params: [num('pb', 'Back pressure pB/p₀', 0.7, 0.01, 1, 0.005), num('Ae', 'Exit area ratio Ae/At', 2, 1.1, 6, 0.1, [1.1, 6, 0.05]), { name: 'plot', label: 'Plot along the nozzle', v: 'Pressure', of: ['Pressure', 'Mach number'] }],
    play: {
      about: 'Lower the back pressure and follow the nozzle from subsonic flow through choking and a normal shock to an underexpanded jet.',
      runs: [
        { name: 'Lower the back pressure', path: v => { const k = critical(v.Ae, G); return [{ set: { pb: 1 }, s: 0.3 }, { set: { pb: k.p1 }, s: 3 }, { set: { pb: k.p5 }, s: 5 }, { set: { pb: k.p6 }, s: 4 }, { set: { pb: max(0.01, k.p6 / 4) }, s: 3 }]; } },
        { name: 'Open the exit', path: v => [{ set: { Ae: 1.1 }, s: 0.5 }, { set: { Ae: 6 }, s: 7 }, { set: { Ae: v.Ae }, s: 1.5 }] }
      ],
      steps: [
        { name: 'When it chokes', ask: 'The exit area is twice the throat area. We lower pB/p₀ slowly from 1. Near which value does the throat choke?', pick: ['0.94', '0.53', '0.09'], right: 0, from: { Ae: 2, pb: 0.98 }, set: { Ae: 2, pb: 0.937 }, then: 'Near 0.94. The ratio 0.528 is the pressure at the sonic throat itself. The diverging section then slows the subsonic flow, and its pressure rises again before the exit.' },
        { name: 'The mass flow', ask: 'pB/p₀ falls from 0.9 to 0.6. What does the mass flow do?', pick: ['It rises', 'It stays', 'It falls'], right: 1, from: { Ae: 2, pb: 0.9 }, set: { Ae: 2, pb: 0.6 }, vs: true, then: 'It stays. The throat has been sonic since 0.937, so no pressure signal from downstream reaches the reservoir. Only p₀, T₀ or the throat area can change the mass flow now.' },
        { name: 'Where the shock goes', ask: 'A normal shock stands in the diverging section at pB/p₀ = 0.8. We lower pB/p₀ to 0.6. What does the shock do?', pick: ['Moves upstream, weaker', 'Stays', 'Moves downstream, stronger'], right: 2, from: { Ae: 2, pb: 0.8 }, set: { Ae: 2, pb: 0.6 }, vs: true, then: 'It moves downstream, from A/At = 1.30 to 1.76. The Mach number ahead of it rises from 1.66 to 2.05, and the loss of total pressure from 13% to 30%. A lower exit pressure needs a larger loss.' },
        { name: 'Below the design pressure', ask: 'The nozzle runs at its design condition, pB/p₀ = 0.094. We lower pB/p₀ to 0.03. What does the pressure in the exit plane do?', pick: ['Falls to 0.03 p₀', 'Stays at 0.094 p₀', 'Rises'], right: 1, from: { Ae: 2, pb: 0.094 }, set: { Ae: 2, pb: 0.03 }, vs: true, then: 'It stays. The flow leaves supersonic, so the outside pressure cannot act upstream. The jet adjusts outside, through expansion fans at the lips.' },
        { name: 'The most thrust', ask: 'A rocket nozzle discharges to pB/p₀ = 0.05. Which exit area ratio gives the most thrust?', pick: ['1.2', '2.9, where pe = pB', '6'], right: 1, from: { Ae: 6, pb: 0.05 }, set: { Ae: 2.9, pb: 0.05 }, vs: true, then: '2.9: the thrust is largest when the exit pressure matches the surroundings. At 6 the exit pressure is below pB, and the pressure term of the thrust turns negative. The curve is flat near the best area, so the difference is only 5%.' }
      ],
      lesson: [
        { say: 'A reservoir at p₀ on the left, the back pressure pB on the right. With pB just below p₀ the flow is subsonic everywhere: it speeds up to the throat and slows down behind it.', set: { Ae: 2, pb: 0.97, plot: 'Pressure' } },
        { say: 'At pB/p₀ = 0.937 the throat becomes sonic. The nozzle is choked, and the mass flow, at the upper right, has reached its largest value.', set: { Ae: 2, pb: 0.937, plot: 'Pressure' } },
        { say: 'Lower still, and the flow turns supersonic behind the throat, up to a normal shock. The shock settles where the subsonic flow behind it arrives at the exit with exactly pB.', set: { Ae: 2, pb: 0.7, plot: 'Pressure' } },
        { say: 'At pB/p₀ = 0.513 the shock has reached the exit. Below that the nozzle flow is fixed. Here, at 0.15, oblique shocks at the lips raise the pressure of the overexpanded jet to pB.', set: { Ae: 2, pb: 0.15, plot: 'Pressure' } },
        { say: 'At 0.0939 the exit pressure equals the back pressure. This is the design condition: a parallel jet without waves.', set: { Ae: 2, pb: 0.0939, plot: 'Pressure' } },
        { say: 'Lower pB further and the jet is underexpanded: fans at the lips turn it outward and speed it up. The flow inside does not change.', set: { Ae: 2, pb: 0.03, plot: 'Pressure' } }
      ]
    },
    make(f, v) {
      const D = flow(v), { s, jet: J, Me } = D, k = s.c || critical(v.Ae, G), L = 90, W = 610, xe = L + W, far = 1040, Y = 215, TOP = 180, unit = 145 / max(v.Ae, AI), px = x => L + W * x, hh = A => unit * A, he = hh(v.Ae), old = v.ref && flow(v.ref), [title, say] = SAY[s.regime];
      f.text(L, 22, title, { at: 0, c: s.regime === 'shock-inside' || s.regime === 'overexpanded' ? RED : s.regime === 'underexpanded' ? BLUE : s.regime === 'design' ? GREEN : K });
      const cutsOf = D => [...new Set([...range(81, i => i / 80), XT, ...(D.xs != null ? [D.xs] : [])])].sort((a, b) => a - b), cuts = cutsOf(D), wall = x => hh(D.area(x));
      cuts.slice(1).forEach((b, i) => { const a = cuts[i], z = b < 1 ? 0.8 : 0; f.line([[px(a), Y - wall(a)], [px(b) + z, Y - wall(b)], [px(b) + z, Y + wall(b)], [px(a), Y + wall(a)]], { c: tint(D.mach((a + b) / 2)), w: 0.1, area: true }); });
      // the jet. up = +1 for the upper lip; heights h above the axis, cut at TOP
      let end = far; if (J.kind === 'fan') end = min(far, xe + he / tan(J.mu1)); const cross = J.kind === 'shock' ? xe + he / tan(J.beta) : null;
      const hit = J.kind === 'shock' ? (he + tan(J.theta) * xe + tan(J.back) * cross) / (tan(J.back) + tan(J.theta)) : null; if (hit) end = min(far, hit);
      const both = draw => [1, -1].forEach(u => draw((x, h) => [x, Y - u * h])), patch = (q, M) => both(P => f.line(clipTop(q, TOP).map(z => P(...z)), { c: tint(M), w: 0.1, area: true }));
      const ray = (a, x1 = end) => { const t = tan(a), x = t > 0 ? min(x1, xe + (TOP - he) / t) : x1; return [x, he + t * (x - xe)]; };
      if (s.regime !== 'none') {
        if (J.kind === 'fan') {
          const at = a => [end, he + tan(a) * (end - xe)]; patch([[xe, 0], [xe, he], at(-J.mu1), [end, 0]], Me);
          J.rays.slice(1).forEach((q, i) => patch([[xe, he], at(J.rays[i].a), at(q.a)], (q.M + J.rays[i].M) / 2)); patch([[xe, he], at(J.dnu - J.mu2), at(J.dnu)], J.Mj);
          both(P => { J.rays.filter((q, i) => i % 3 === 0).forEach(q => f.line([P(xe, he), P(...ray(q.a))], { c: BLUE, w: 2 })); f.line([P(xe, he), P(...ray(J.dnu))], { c: GRAY, w: 3, dash: 'dash' }); });
        } else if (J.kind === 'shock') {
          const rim = x => he - tan(J.theta) * (x - xe), in1 = min(cross, end), in3 = x => tan(J.back) * (x - cross);
          patch([[xe, 0], [xe, he], [in1, he - tan(J.beta) * (in1 - xe)], [in1, 0]], Me); patch(end > cross ? [[xe, he], [cross, 0], [end, in3(end)], [end, rim(end)]] : [[xe, he], [end, he - tan(J.beta) * (end - xe)], [end, rim(end)]], J.M2); if (end > cross) patch([[cross, 0], [end, in3(end)], [end, 0]], J.M3);
          both(P => { f.line([P(xe, he), P(in1, he - tan(J.beta) * (in1 - xe))], { c: RED, w: 5 }); if (end > cross) f.line([P(cross, 0), P(end, in3(end))], { c: RED, w: 5 }); f.line([P(xe, he), P(end, rim(end))], { c: GRAY, w: 3, dash: 'dash' }); });
        } else if (J.kind === 'mach') {
          const x = xe + 0.55 * he / tan(J.beta); patch([[xe, 0], [xe, he], [x, 0.45 * he], [x, 0]], Me); both(P => f.line([P(xe, he), P(x, 0.45 * he)], { c: RED, w: 5 })); f.text(xe + 22, Y + max(he, 60) + 34, 'Mach reflection: the jet is not computed', { at: 0, size: 22, c: RED });
        } else { patch([[xe, 0], [xe, he], [far, he], [far, 0]], Me); both(P => f.line([P(xe, he), P(far, he)], { c: GRAY, w: 3, dash: 'dash' })); }
      }
      if (D.xs != null) f.line([[px(D.xs), Y - wall(D.xs)], [px(D.xs), Y + wall(D.xs)]], { c: RED, w: 7 }).text(px(D.xs), Y - hh(max(D.area(max(0, D.xs - 0.07)), D.area(min(1, D.xs + 0.07)))) - 22, `M = ${fx(s.Ms, 2)}`, { c: RED, size: 24 });
      both(P => f.line(cuts.map(x => P(px(x), wall(x) + 3)), { w: 7 }));
      f.text(L + 10, Y, 'p_0, T_0', { at: 0, size: 26 }).text(far + 12, Y, 'p_B', { at: 0 }).text(px(XT), Y + hh(1) + 32, 'A_t', { size: 24 }).text(xe - 6, Y + min(TOP, he) + 30, 'A_e', { size: 24, at: 1 });
      // along the nozzle, below it
      const press = v.plot === 'Pressure', most = max(C.machOf(v.Ae, true), old ? C.machOf(v.ref.Ae, true) : 0), big = press ? 1 : most > 3 ? 4 : most > 2 ? 3 : 2, y0 = 465, h0 = 310;
      const Q = f.axes({ x: L, y: y0, w: W, h: h0, xr: [0, 1], yr: [0, big], yt: press ? [0, 0.25, 0.5, 0.75, 1] : range(big + 1, i => i), dy: press ? 2 : 0, xl: '', yl: '' });
      f.text(L + 16, y0 - 30, press ? 'Pressure p/p_0' : 'Mach number', { at: 0, size: 26, c: BLUE }); f.line([Q(XT, 0), Q(XT, big)], { w: 2, dash: 'dash', c: GRAY }).text(Q(XT, 0)[0], y0 + h0 + 28, 'Throat', { size: 24 }).text(Q(1, 0)[0], y0 + h0 + 28, 'Exit', { size: 24 });
      const val = (D, x) => (press ? D.total(x) / p0(D.mach(x)) : D.mach(x)), curve = (D, o) => { const l = []; cutsOf(D).forEach(x => { if (x === D.xs) l.push(Q(x, val(D, x - 1e-9))); l.push(Q(x, val(D, x))); }); f.line(l, o); };
      const lim = (sup, o) => f.line(cuts.map(x => { const M = C.machOf(max(1, D.area(x)), sup && x > XT); return Q(x, press ? 1 / p0(M) : M); }), o), thin = { w: 2, dash: 'dot', c: GRAY }; lim(false, thin); lim(true, thin);      // the two isentropic choked solutions
      if (press) f.line([Q(0, 0.5283), Q(XT, 0.5283)], { w: 2, dash: 'dash', c: GRAY }).text(L + 12, Q(0, 0.5283)[1] + 20, 'p*/p_0 = 0.528', { at: 0, size: 22, c: GRAY }); else f.line([Q(0, 1), Q(1, 1)], { w: 2, dash: 'dash', c: GRAY });
      if (old) curve(old, OLD); curve(D, { c: BLUE });
      if (press) {
        const yb = Q(1, v.pb)[1]; f.line([[xe + 24, yb], [xe + 210, yb]], { c: ORANGE, w: 4 }).text(xe + 220, yb, 'p_B/p_0', { at: 0, c: ORANGE, size: 26 }).dot(Q(1, D.pe), { c: BLUE, w: 10 }); if (D.sup && abs(D.pe - v.pb) > 0.012) f.arrow([xe + 60, Q(1, D.pe)[1]], [xe + 60, yb], { c: J.kind === 'fan' ? BLUE : RED, w: 3 }).line([Q(1, D.pe), [xe + 74, Q(1, D.pe)[1]]], { w: 2, c: GRAY });
      }
      // the mass flow against the back pressure
      const R = f.axes({ x: 1190, y: 90, w: 320, h: 215, xr: [0, 1], yr: [0, 1.2], xt: [0, 0.5, 1], yt: [0, 0.5, 1], dx: 1, dy: 1, xl: '', yl: '' }), mass = Ae => { const c = critical(Ae, G); return [[0, 1], [c.p1, 1], ...range(24, i => { const p = c.p1 + (1 - c.p1) * ((i + 1) / 24); return [p, p >= 1 ? 0 : Ae / C.areaRatio(Mfromp(p, G))]; })]; };
      f.text(1190, 34, 'Mass flow over its largest value', { at: 0, size: 26 }).text(1510, 366, 'p_B/p_0', { at: 1, size: 26 });
      const marks = [[k.p6, GREEN, 'design'], [k.p5, RED, 'shock at exit'], [k.p1, BLUE, 'chokes']]; marks.forEach(([p, c], i) => f.line([R(p, 0), R(p, 1.12)], { w: 2, dash: 'dash', c }));
      if (old && v.ref.Ae !== v.Ae) f.line(mass(v.ref.Ae).map(q => R(...q)), OLD); f.line(mass(v.Ae).map(q => R(...q)), { c: BLUE }); if (old) f.dot(R(v.ref.pb, old.mdot), { c: GRAY, w: 12 }); f.dot(R(v.pb, D.mdot), { c: ORANGE, w: 12 });
      const facts = (D, v) => {
        const { s, jet: J } = D, lip = s.regime === 'shock-inside' ? ['Shock at A/A_t', fx(s.As, 3), RED] : J.kind === 'fan' ? ['Jet turns outward by', `${fx(deg(J.dnu), 1)}°`, BLUE] : J.kind ? ['Lip shock angle β', `${fx(deg(J.beta), 1)}°`, RED] : ['Shock at A/A_t', 'none'];
        return [['p_B/p_0', fx(v.pb, 3), ORANGE], ['Exit Mach number M_e', fx(D.Me, 3), BLUE], ['Exit pressure p_e/p_0', fx(D.pe, 3)], ['Mass flow, of largest', fx(D.mdot, 3)], lip, ['Total pressure lost', s.regime === 'shock-inside' ? `${fx(100 * (1 - s.p02), 1)}%` : 'none inside'], ['Thrust F/(p_0A_t)', fx(D.thrust, 3), GREEN]];
      };
      const list = facts(D, v), other = old && facts(old, v.ref); if (other) { const i = 4; if (other[i][0] !== list[i][0]) other[i] = [list[i][0], '–']; }
      rows(f, 1130, 440, list, v, other);
      marks.forEach(([p, c, t], i) => f.text(1130, 750 + i * 32, `p_B/p_0 = ${fx(p, 3)}: ${['design condition', 'normal shock at the exit', 'the throat chokes'][i]}`, { at: 0, size: 22, c }));
      // what a tap explains
      const sonic = tx`\frac{A}{A^*}=\frac1M\left(\frac{1+0.2M^2}{1.2}\right)^{3}`, choked = s.regime !== 'subsonic' && s.regime !== 'none';
      const still = () => ({ title: 'No flow', tex: tx`p_B=p_0\ \Rightarrow\ M=0`, say: 'Lower the back pressure to start the flow.' });
      const area = x => { const a = max(1, D.area(x)), M = D.mach(x), t = D.total(x), q = s.regime === 'subsonic' ? a / s.Astar : a * t, p = t / p0(M); return s.regime === 'none' ? still() : { title: `At A = ${fx(a, 2)} times the throat`, tex: tx`${sonic}=${n(q, 3)}\ \Rightarrow\ M=${n(M, 3)}\\ \frac{p}{p_0}=\frac{p_{0,x}/p_0}{(1+0.2M^2)^{3.5}}=\frac{${n(t, 3)}}{${n(p0(M), 3)}}=${n(p, 3)}`, say: `${abs(M - 1) < 0.002 ? 'The sonic throat.' : M > 1 ? 'The supersonic solution.' : 'The subsonic solution.'} p₀,ₓ is the total pressure here${t < 0.9999 ? '; the shock has lowered it, and A* has grown by the same factor' : ''}.` }; };
      const jump = () => ({ title: `Normal shock at M₁ = ${fx(s.Ms, 2)}`, tex: tx`M_2^2=\frac{1+0.2M_1^2}{1.4M_1^2-0.2}\ \Rightarrow\ M_2=${n(s.ns.M2, 3)},\qquad \frac{p_2}{p_1}=1+\tfrac{2.8}{2.4}(M_1^2-1)=${n(s.ns.p21, 2)}\\ \frac{p_{0,2}}{p_{0,1}}=${n(s.p02, 4)},\qquad \frac{A_e}{A_2^*}=\frac{p_{0,2}}{p_{0,1}}\,\frac{A_e}{A_t}=${n(v.Ae * s.p02, 3)}\ \Rightarrow\ M_e=${n(Me, 3)}`, say: 'The shock stands where the pressure behind it, recovered in the rest of the nozzle, gives the back pressure at the exit.' });
      const lips = () => (J.kind === 'fan' ? { title: 'Expansion fan at the lip', tex: tx`\frac{p_0}{p_B}=(1+0.2M_j^2)^{3.5}\ \Rightarrow\ M_j=${n(J.Mj, 3)}\\ \Delta\theta=\nu(M_j)-\nu(M_e)=${n(deg(C.nu(J.Mj)), 1)}^\circ-${n(deg(C.nu(Me)), 1)}^\circ=${n(deg(J.dnu), 1)}^\circ`, say: 'The fan lowers the pressure to that of the surroundings and turns the edge of the jet outward. The figure ends where the fans of the two lips meet.' }
        : J.kind ? { title: 'Oblique shock at the lip', tex: tx`\frac{p_B}{p_e}=${n(v.pb / D.pe, 3)}=1+\tfrac{2.8}{2.4}\left(M_e^2\sin^2\beta-1\right)\ \Rightarrow\ \beta=${n(deg(J.beta), 1)}^\circ,\quad\theta=${n(deg(J.theta), 1)}^\circ`, say: J.kind === 'shock' ? 'The shock raises the pressure to that of the surroundings and turns the jet inward. On the axis the two shocks cross and turn it back.' : 'So strong a shock cannot reflect regularly on the axis: a nearly normal shock, the Mach disk, forms there. This model does not cover it.' }
          : { title: 'The jet', tex: tx`p_e=p_B=${n(v.pb, 3)}\,p_0`, say: Me > 1 ? 'The pressures match, so the supersonic jet leaves without waves.' : 'A subsonic jet leaves at the pressure of the surroundings.' });
      const massTip = () => (choked ? { title: 'Choked mass flow', tex: tx`\frac{\dot m\sqrt{RT_0}}{p_0A_t}=\sqrt{\gamma}\left(\frac{2}{\gamma+1}\right)^{\frac{\gamma+1}{2(\gamma-1)}}=\frac{\sqrt{1.4}}{1.2^3}=0.685`, say: 'The largest mass flow through this throat. It depends on the reservoir and the throat area, not on the back pressure.' } : s.regime === 'none' ? still() : { title: 'Mass flow before choking', tex: tx`\frac{\dot m}{\dot m_{\max}}=\frac{A^*}{A_t}=\frac{A_e/A_t}{(A/A^*)_{M_e}}=\frac{${n(v.Ae, 2)}}{${n(C.areaRatio(Me), 3)}}=${n(D.mdot, 3)}`, say: 'The exit pressure equals the back pressure, which gives the exit Mach number and with it A*.' });
      const exitTip = () => (s.regime === 'none' ? still() : s.regime === 'shock-inside' ? jump() : D.sup ? area(1) : s.regime === 'subsonic' ? { title: 'Exit Mach number', tex: tx`\frac{p_0}{p_B}=(1+0.2M_e^2)^{3.5}=${n(1 / v.pb, 4)}\ \Rightarrow\ M_e=${n(Me, 3)}`, say: 'The flow is isentropic, and a subsonic jet leaves at the back pressure.' } : area(1));
      const backTip = () => ({ title: 'Three back pressures divide the regimes', tex: tx`\frac{p_B}{p_0}=${n(k.p1, 3)}:\ \text{the throat chokes}\\ \frac{p_B}{p_0}=${n(k.p5, 3)}:\ \text{normal shock at the exit}\\ \frac{p_B}{p_0}=${n(k.p6, 3)}:\ \text{design condition}`, say: `For Ae/At = ${fx(v.Ae, 2)}. The first and third come from the two solutions of the area–Mach relation at the exit; the second adds a normal shock at M = ${fx(k.Msup, 2)}.` });
      const table = [backTip, exitTip, () => (D.sup || s.regime === 'none' ? area(1) : { title: 'Exit pressure', tex: tx`p_e=p_B=${n(v.pb, 3)}\,p_0`, say: 'A subsonic jet leaves at the back pressure.' }), massTip, () => (D.xs != null ? jump() : lips()), () => (D.xs != null ? jump() : { title: 'Total pressure', tex: tx`p_{0,e}=p_0`, say: 'The flow inside the nozzle is isentropic.' }),
        () => ({ title: 'Thrust', tex: tx`\frac{F}{p_0A_t}=\frac{\dot m u_e+(p_e-p_B)A_e}{p_0A_t}=\frac{A_e}{A_t}\left[\gamma M_e^2\frac{p_e}{p_0}+\frac{p_e-p_B}{p_0}\right]\\ =${n(v.Ae, 2)}\left[1.4(${n(Me, 3)})^2(${n(D.pe, 4)})+(${n(D.pe - v.pb, 4)})\right]=${n(D.thrust, 3)}`, say: 'For a rocket fed from the reservoir, with pB as the pressure around it.' })];
      f.tip = (x, y) => {
        if (x > 1115 && y > 415 && y < 725) return table[max(0, min(6, Math.round((y - 440) / 40)))](); if (x > 1115 && y >= 725) return backTip();
        if (x > 1150 && y < 390) return massTip(); if (x > 1110) return null;
        const u = (x - L) / W; if (u > 1.03) return y < 420 ? (s.regime === 'none' ? still() : lips()) : backTip(); if (u < -0.05 || (y > 405 && y < 430)) return null;
        if (D.xs != null && abs(u - D.xs) < 0.022) return jump(); const at = max(0, min(1, abs(u - XT) < 0.02 ? XT : u)); return area(at);
      };
      // the flow for the tracers
      const speed = M => 330 * M / Math.sqrt(T0(M)), go = (M, a, side) => [speed(M) * cos(a), -side * speed(M) * sin(a)];
      f.flow = s.regime === 'none' ? null : { inlet: [L, Y - wall(0) + 4, Y + wall(0) - 4], out: J.kind === 'mach' ? xe + 6 : end, at: (x, y) => {
        const u = (x - L) / W, z = abs(y - Y), side = y < Y ? 1 : -1; if (u < 0) return null;
        if (u <= 1) { const h = wall(u); if (z > h) return null; const q = speed(D.mach(u)), g = (wall(min(1, u + 1e-3)) - wall(max(0, u - 1e-3))) / (2e-3 * W); return [q, q * (y - Y) / h * g]; }
        if (z > TOP) return null;
        if (J.kind === 'fan') { const a = atan2(z - he, x - xe); if (a <= -J.mu1) return go(Me, 0, side); if (a > J.dnu) return null; const i = J.rays.findIndex(q => q.a >= a); if (i < 1) return go(J.Mj, J.dnu, side); const [p, q] = [J.rays[i - 1], J.rays[i]], t = (a - p.a) / (q.a - p.a); return go(p.M + (q.M - p.M) * t, p.dir + (q.dir - p.dir) * t, side); }
        if (J.kind === 'shock') { if (z < he - tan(J.beta) * (x - xe)) return go(Me, 0, side); if (z > he - tan(J.theta) * (x - xe)) return null; return x > cross && z < tan(J.back) * (x - cross) ? go(J.M3, 0, side) : go(J.M2, -J.theta, side); }
        return z > he ? null : go(Me, 0, side);
      } };
      terms(f, 'quasi-one-dimensional, inviscid, γ = 1.4; no separation in the nozzle. Heights are in proportion to the areas of a plane nozzle.');
      return `${say} Inviscid and quasi-one-dimensional inside; plane waves in the jet, up to their first crossing. In a real nozzle a strongly overexpanded flow separates from the wall.`;
    }
  });
  // A convex or star-shaped outline of [x, height] cut at the height top
  function clipTop(q, top) {
    const out = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], t = (top - a[1]) / (b[1] - a[1]); if (a[1] <= top) out.push(a); if ((a[1] <= top) !== (b[1] <= top)) out.push([a[0] + (b[0] - a[0]) * t, top]); }); return out;
  }
})();
