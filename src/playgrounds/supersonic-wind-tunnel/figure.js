(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, solve, num, T0, p0, ease, terms, rows, OLD, tx, n, tint } = Play.kit;
  const { sin, cos, tan, sqrt, abs, PI, min, max } = Math;
  /* ---------- a supersonic wind tunnel ---------- */
  /* Quasi-one-dimensional and inviscid, gamma = 1.4, areas over the first throat. The same model as the lesson "Starting a
     wind tunnel" of this site: the diffuser ends at 1.5 times the test-section area, where the pressure is p_B. */
  const AD = 1.5, sub = a => C.machOf(max(1, a), false), sup = a => C.machOf(max(1, a), true), X = [0, 0.1, 0.32, 0.55, 0.68, 1];
  // a normal shock at Mach number Ms and subsonic flow from there to the exit: exit pressure over p0, and the new sonic area
  const after = (Ms, Ad, star = 1) => { const l = C.p0Shock(Ms), s2 = star / l; return { q: l / p0(sub(Ad / s2)), s2 }; };
  const tunnels = {};
  function limits(M, r2) {             // the pressure ratios p0/pB at which this tunnel changes
    const key = M + '|' + r2; if (tunnels[key]) return tunnels[key];
    const Ae = C.areaRatio(M), Ad = AD * Ae, need = 1 / C.p0Shock(M), can = r2 >= need - 1e-9;
    const most = can ? M : solve(m => 1 / C.p0Shock(m) - r2, 1, M);                                  // where the second throat chokes
    const k = Object.keys(tunnels); if (k.length > 60) delete tunnels[k[0]];
    return (tunnels[key] = { Ae, Ad, need, can, most, choke: p0(sub(Ad)), start: 1 / after(most, Ad).q, run: 1 / after(sup(r2), Ad).q, blow: 1 / after(sup(Ad), Ad).q });
  }
  function state(v) {                  // where the shocks are
    const k = limits(v.M, v.r2), q = 1 / v.P, s = { ...k };
    if (v.mid) { const x = X[2] + (X[4] - X[2]) * v.mid; return { ...s, is: 'moving', x }; }
    if (v.on) { if (v.P <= k.blow) { const a = solve(a => after(sup(a), k.Ad).q - q, v.r2, k.Ad), m = sup(a); return { ...s, is: 'started', a2: a, m2: m, s3: 1 / C.p0Shock(m) }; } return { ...s, is: 'blown' }; }
    if (v.P <= k.choke) { const m = sqrt(5 * (v.P ** (2 / 7) - 1)); return { ...s, is: 'subsonic', star: m > 0 ? k.Ad / C.areaRatio(m) : 0 }; }
    if (v.P <= k.start) { const m = solve(m => after(m, k.Ad).q - q, 1, k.most); return { ...s, is: 'starting', m1: m, s2: 1 / C.p0Shock(m) }; }
    // the second throat is choked: the first shock stays, and a second one stands in the diffuser
    const l = C.p0Shock(k.most), q2 = q / l, end = m => { const n = C.p0Shock(m); return n / p0(sub(k.Ad / (v.r2 / n))); }, far = end(sup(k.Ad / v.r2)); s.m1 = k.most; s.s2 = v.r2;
    if (q2 > far) { const a = solve(a => end(sup(a / v.r2)) - q2, v.r2, k.Ad), m = sup(a / v.r2); return { ...s, is: 'unstarted', a2: a, m2: m, s3: v.r2 / C.p0Shock(m) }; }
    return { ...s, is: 'unstarted' };
  }
  const cosine = (t, a, b) => a + (b - a) * ease(t), back = (A, a, b) => Math.acos(max(-1, min(1, 1 - 2 * (A - a) / (b - a)))) / PI;
  function duct(v) {                   // the area, Mach number and total pressure along the tunnel, x from 0 to 1
    const s = state(v), { Ae, Ad } = s, r2 = v.r2, seg = (x, i) => (x - X[i]) / (X[i + 1] - X[i]);
    const area = x => (x < X[1] ? cosine(seg(x, 0), max(2, 0.9 * Ae), 1) : x < X[2] ? cosine(seg(x, 1), 1, Ae) : x < X[3] ? Ae : x < X[4] ? cosine(seg(x, 3), Ae, r2) : cosine(seg(x, 4), r2, Ad));
    const x1 = s.is === 'moving' ? s.x : s.m1 ? (s.m1 >= v.M - 1e-9 ? X[2] : X[1] + (X[2] - X[1]) * back(C.areaRatio(s.m1), 1, Ae)) : null, x2 = s.a2 ? X[4] + (X[5] - X[4]) * back(s.a2, r2, Ad) : null;
    if (s.is === 'moving') { s.m1 = sup(area(s.x)); s.s2 = 1 / C.p0Shock(s.m1); }
    const mach = x => {
      const a = area(x); if (s.is === 'subsonic') return s.star ? sub(a / s.star) : 0; if (x <= X[1]) return sub(a);
      if (s.is === 'started' || s.is === 'blown') return x2 != null && x >= x2 ? sub(a / s.s3) : sup(a);
      if (x < x1) return sup(a); if (s.is !== 'unstarted' || x <= X[4]) return sub(a / s.s2); return x2 != null && x >= x2 ? sub(a / s.s3) : sup(a / s.s2);
    };
    const total = x => { let t = 1; if (x1 != null && x >= x1) t /= s.s2; if (x2 != null && x >= x2) t = 1 / s.s3; return t; };
    return { s, area, mach, total, x1, x2, test: mach((X[2] + X[3]) / 2) };
  }
  const SAY = {
    still: ['No flow', 'There is no pressure difference to drive the tunnel. Raise p₀/pB.'],
    subsonic: ['Subsonic: the first throat is not choked', 'The tunnel works like a venturi: fastest at the throats, slow in the test section.'],
    starting: ['Starting: a normal shock stands in the nozzle', 'The first throat is choked. The shock moves downstream and grows stronger as p₀/pB rises; the test section behind it is subsonic.'],
    unstarted: ['Not started: the second throat is too small', 'The second throat has choked, so the shock is stuck in the nozzle however high p₀/pB goes. Open the second throat.'],
    moving: ['The shock runs through the test section', 'A snapshot: no steady position exists here, and the pace shown is not computed.'],
    started: ['Started: the shock has been swallowed', 'The test section is supersonic and the shock stands in the diffuser. The tunnel keeps running down to the minimum running p₀/pB, below the value that started it.'],
    blown: ['Started: supersonic to the exit', 'The shock has left the diffuser. The tunnel runs, but p₀ is higher than it needs to be.']
  };
  // Waves of a diamond at zero angle of attack: { rays: [[from, angle, kind]], top } for the upper half, y up from the axis; null where the shock is detached.
  function model(M, e, c, wall) {
    const t = tan(e) * c / 2; let d; try { d = C.diamond(M, 0, e); } catch (x) { if (!x.theory) throw x; return null; }
    const [f1, f2] = d.f, b1 = C.shock(M, e).b, last = C.shock(f2.M, e - d.d).b - e, mu = m => Math.asin(1 / m), a = mu(f1.M) + e, b = mu(f2.M) - e;
    const cross = (x0, y0, p, x1, y1, q) => {   // the height where two rays meet
      const D = cos(p) * sin(q) - sin(p) * cos(q); if (abs(D) < 1e-9) return Infinity; const k = ((x1 - x0) * sin(q) - (y1 - y0) * cos(q)) / D; return k > 0 ? y0 + k * sin(p) : Infinity; };
    const top = min(wall, 0.96 * cross(0, 0, b1, c / 2, t, a), 0.96 * cross(c / 2, t, b, c, 0, last));
    return { d, b1, last, a, b, t, top, rays: [[[0, 0], b1, 's'], ...range(5, i => [[c / 2, t], a + (b - a) * i / 4, 'f']), [[c, 0], last, 's']] };
  }
  Play.add({
    id: 'supersonic-wind-tunnel', name: 'Supersonic wind tunnel',
    params: [num('P', 'Pressure ratio p₀/pB', 1.6, 1, 60, 0.05, [1, 12, 0.02]), num('M', 'Design Mach number', 2.5, 1.5, 4, 0.05), num('r2', 'Second throat At₂/At₁', 2.1, 1, 8, 0.05, [1, 8, 0.01]), num('e', 'Model half angle, degrees', 8, 0, 25, 1),
      { name: 'plot', label: 'Plot', v: 'Pressure', of: ['Pressure', 'Mach number'] }, { name: 'on', label: 'Started', v: false, hidden: true }, { ...num('mid', 'Shock on its way', 0, 0, 1, 0.01), hidden: true }],
    play: {
      about: 'Start a tunnel with two throats: raise the pressure, watch the shock pass the test section, then see how far the pressure can drop before it comes back.',
      carry(v, was) {                  // whether the tunnel has started depends on what was done before
        const o = { ...v }; o.r2 = min(o.r2, Math.floor(98 * C.areaRatio(o.M)) / 100); if (was && was.M !== o.M) o.on = false; if (o.mid) return o;
        const k = limits(o.M, o.r2); if (o.on && o.P < k.run - 1e-9) o.on = false; else if (!o.on && k.can && o.P >= k.start) o.on = true; return o;
      },
      runs: [
        { name: 'Start up', path: v => { const k = limits(v.M, v.r2); return [{ set: { P: 1, on: false }, s: 0.3 }, { set: { P: +(k.start * 0.999).toFixed(3) }, s: 6 }, ...(k.can ? [{ set: { mid: 1 }, s: 1.6 }, { set: { mid: 0, P: Math.ceil(k.start * 20) / 20, on: true }, s: 0 }, { set: { P: Math.ceil(k.start * 21.6) / 20 }, s: 1.2 }] : [{ set: { P: +(k.start * 1.35).toFixed(2) }, s: 3 }])]; } },
        { name: 'Shut down', path: v => { const k = limits(v.M, v.r2); return [...(v.on ? [{ set: { P: Math.ceil(k.run * 1000) / 1000 }, s: 4 }, ...(k.can ? [{ set: { mid: 1 }, s: 0 }, { set: { mid: 0.01 }, s: 1.6 }] : []), { set: { mid: 0, on: false }, s: 0 }] : []), { set: { P: 1 }, s: 3 }]; } }
      ],
      steps: [
        { name: 'Raise the pressure', ask: 'A plain M = 2.5 nozzle needs p₀/pB = 17 to run at its design pressure. What does this tunnel, with a diffuser, need to start?', pick: ['About 2', 'About 17', 'More than 17'], right: 0, from: { M: 2.5, r2: 2.1, P: 1.6, on: false, e: 8 }, set: { M: 2.5, r2: 2.1, P: 2.15, on: true, e: 8 }, then: 'About 2: exactly 2.14, because the diffuser slows the flow and recovers pressure. Press Start up to watch the shock pass.' },
        { name: 'After it has started', ask: 'The tunnel has started. How far can we lower p₀/pB before the shock comes back?', pick: ['Not at all', 'Only to 2.14', 'Below 2.14'], right: 2, from: { M: 2.5, r2: 2.1, P: 2.25, on: true, e: 8 }, set: { M: 2.5, r2: 2.1, P: 1.75, on: true, e: 8 }, then: 'Below 2.14, here to 1.73. The shock now stands near the second throat, where M is lower and the loss smaller. The loop at the right shows it.' },
        { name: 'A second throat too small', ask: 'We close the second throat from 2.1 to 1.8 and start again. Can a very high pressure start the tunnel?', pick: ['Yes, with enough pressure', 'No, never'], right: 1, from: { M: 2.5, r2: 2.1, P: 1.6, on: false, e: 8 }, set: { M: 2.5, r2: 1.8, P: 5, on: false, e: 8 }, then: 'No. The second throat chokes first, and the shock stays in the nozzle. It must be at least 2.00 times the first throat to pass the flow behind the shock.' },
        { name: 'Close it while running', ask: 'The tunnel runs. Now we close the second throat from 2.1 to 1.3. What happens to the pressure ratio it needs to keep running?', pick: ['It rises', 'It stays', 'It falls'], right: 2, from: { M: 2.5, r2: 2.1, P: 1.9, on: true, e: 8 }, set: { M: 2.5, r2: 1.3, P: 1.9, on: true, e: 8 }, vs: true, then: 'It falls from 1.73 to 1.17, because the shock at the throat is weaker. A tunnel with a variable second throat starts open and runs nearly closed.' },
        { name: 'A blunt model', ask: 'We raise the model’s half angle to 25° at M = 2. Do its shocks stay attached?', pick: ['Yes', 'No'], right: 1, from: { M: 2, r2: 1.55, P: 2, e: 8, on: true }, set: { M: 2, r2: 1.55, P: 2, e: 25, on: true }, then: 'No: at M = 2 the largest turn is 23.0°. The shock detaches and stands ahead of the nose.' }
      ],
      lesson: [
        { say: 'Two throats, with the test section between them. At a small p₀/pB the flow is subsonic everywhere, fastest at the throats.', set: { M: 2.5, r2: 2.1, P: 1.03, on: false, e: 8, plot: 'Pressure' } },
        { say: 'More pressure: the first throat chokes and the nozzle turns supersonic, but only up to a normal shock. Behind it the test section is still subsonic.', set: { M: 2.5, r2: 2.1, P: 1.7, on: false, e: 8, plot: 'Pressure' } },
        { say: 'The shock costs total pressure, the dashed orange line. It grows stronger downstream, and is worst just before it enters the test section, at p₀/pB = 2.14.', set: { M: 2.5, r2: 2.1, P: 2.14, on: false, e: 8, plot: 'Pressure' } },
        { say: 'A touch more and the shock runs through the test section into the diffuser. It has been swallowed: the tunnel has started.', set: { M: 2.5, r2: 2.1, P: 2.15, on: true, e: 8, plot: 'Pressure' } },
        { say: 'Now lower the pressure to 1.75. The tunnel still runs, below its starting value, because the shock moves up to the second throat, where M is lower.', set: { M: 2.5, r2: 2.1, P: 1.75, on: true, e: 8, plot: 'Pressure' } },
        { say: 'A smaller second throat would run on even less, but the tunnel could not start: this one is stuck at any pressure. The throat must pass the flow behind the strongest shock.', set: { M: 2.5, r2: 1.8, P: 4, on: false, e: 8, plot: 'Pressure' } }
      ]
    },
    make(f, v) {
      const D = duct(v), { s } = D, L = 84, W = 970, Y = 215, H = 150, px = x => L + W * x, hh = A => H * sqrt(A / s.Ad), N = 100, is = s.is === 'subsonic' && !s.star ? 'still' : s.is, [title, say] = SAY[is], good = is === 'started' || is === 'blown';
      const old = v.ref && duct(v.ref), at = [...new Set([...range(N + 1, i => i / N), ...X, ...[D.x1, D.x2].filter(x => x != null)])].sort((a, b) => a - b), wall = x => hh(D.area(x));
      f.text(L, 24, title, { at: 0, c: is === 'unstarted' ? RED : good ? GREEN : K });
      at.slice(1).forEach((b, i) => { const a = at[i], m = tint(D.mach((a + b) / 2)), z = b < 1 ? 0.8 : 0; f.line([[px(a), Y - wall(a)], [px(b) + z, Y - wall(b)], [px(b) + z, Y + wall(b)], [px(a), Y + wall(a)]], { c: m, w: 0.1, area: true }); });
      [-1, 1].forEach(k => f.line(at.map(x => [px(x), Y + k * (wall(x) + 3)]), { w: 7 }));
      const stand = (x, m) => { const h = wall(x); f.line([[px(x), Y - h], [px(x), Y + h]], { c: RED, w: 7 }).text(px(x), Y - max(...[-0.06, 0, 0.06].map(d => wall(min(1, x + d)))) - 24, `M = ${fx(m, 2)}`, { c: RED, size: 24 }); };
      if (D.x1 != null) stand(D.x1, s.m1); if (D.x2 != null) stand(D.x2, s.m2);
      f.text(px(0.02), Y, 'p_0', { at: 0 }).text(px(1) + 12, Y, 'p_B', { at: 0 });
      [[0.21, 'Nozzle'], [(X[2] + X[3]) / 2, 'Test section'], [0.83, 'Diffuser']].forEach(([x, t]) => f.text(px(x), 392, t, { size: 26 }));
      f.text(px(X[1]), Y + hh(1) + 30, 'A_{t1}', { size: 24 }); f.text(px(X[4]), Y + hh(v.r2) + 30, 'A_{t2}', { size: 24 });
      // the model, and its waves when the flow over it is supersonic
      const xm = (X[2] + X[3]) / 2, c = 110, nx = px(xm) - c / 2, e = rad(v.e), high = D.mach(xm - c / 2 / W - 0.01) > 1.02 && !(is === 'moving' && s.x < xm + c / 2 / W + 0.03), top = hh(s.Ae) - 3, m = high && v.e ? model(v.M, e, c, top) : null, t = v.e ? tan(e) * c / 2 : 0;
      if (m) [1, -1].forEach(k => m.rays.forEach(([o, a, kind]) => { const l = (m.top - o[1]) / sin(a); f.line([[nx + o[0], Y - k * o[1]], [nx + o[0] + l * cos(a), Y - k * (o[1] + l * sin(a))]], kind === 's' ? { c: RED, w: 4 } : { c: BLUE, w: 2 }); }));
      if (v.e) f.line([[nx, Y], [nx + c / 2, Y - t], [nx + c, Y], [nx + c / 2, Y + t], [nx, Y]], { ...BODY, w: 4 });
      if (high && v.e && !m) f.text(px(xm), Y - top + 26, 'Shock detached: not computed', { c: RED, size: 22 });
      // along the tunnel, below it
      const line = (P, fn, o) => { const l = []; at.forEach(x => { if (x === D.x1 || x === D.x2) l.push(P(x, fn(x - 1e-7))); l.push(P(x, fn(x))); }); f.line(l, o); }, press = v.plot === 'Pressure', tall = max(v.M, old ? v.ref.M : 0), big = press ? 1 : tall > 3 ? 4 : tall > 2 ? 3 : 2, y0 = 460;
      const Q = f.axes({ x: L, y: y0, w: W, h: 200, xr: [0, 1], yr: [0, big], yt: press ? [0, 0.25, 0.5, 0.75, 1] : range(big + 1, i => i), dy: press ? 2 : 0, xl: 'x', yl: '' });
      f.text(L + 16, y0 - 28, press ? 'Pressure p/p_0' : 'Mach number', { at: 0, size: 26, c: BLUE }); [X[1], X[4]].forEach(x => f.line([Q(x, 0), Q(x, big)], { w: 2, dash: 'dash', c: GRAY }));
      if (old) { const m = old.mach, pr = x => old.total(x) / p0(m(x)), g = press ? pr : m, l = []; [...new Set([...range(N + 1, i => i / N), ...X, ...[old.x1, old.x2].filter(x => x != null)])].sort((a, b) => a - b).forEach(x => { if (x === old.x1 || x === old.x2) l.push(Q(x, g(x - 1e-7))); l.push(Q(x, g(x))); }); f.line(l, OLD); }
      if (press) { line(Q, D.total, { c: ORANGE, dash: 'dash', w: 3 }); line(Q, x => D.total(x) / p0(D.mach(x)), { c: BLUE }); f.text(L + 220, y0 - 28, 'Total pressure over its value at the inlet', { at: 0, size: 26, c: ORANGE }); if (is !== 'moving' && is !== 'blown' && !(is === 'unstarted' && D.x2 == null)) f.dot(Q(1, 1 / v.P), { c: BLUE }); }
      else { f.line([Q(0, 1), Q(1, 1)], { w: 2, dash: 'dash', c: K }); line(Q, D.mach, { c: BLUE }); }
      // the loop: Mach number in the test section against the pressure ratio
      const end = f.reach(0, max(s.start * 1.3, v.P, ...(old ? [old.s.start * 1.3, v.ref.P] : []))), my = Math.ceil(tall), xt = end > 24 ? 10 : end > 12 ? 5 : end > 5 ? 2 : 1, R = f.axes({ x: 1190, y: 80, w: 320, h: 230, xr: [1, end], yr: [0, my], xt: range(Math.floor((end - 1) / xt + 1e-9) + 1, i => 1 + i * xt), yt: range(my + 1, i => i), dx: 0, dy: 0, xl: '', yl: '' });
      f.text(1190, 34, 'Test-section Mach number', { at: 0, size: 26 }).text(1510, 366, 'p_0/p_B', { at: 1, size: 26 });
      const loop = (v, s, gray) => {
        const low = [...range(12, i => { const P = 1 + (s.choke - 1) * (i / 11) ** 2, m = sqrt(5 * (P ** (2 / 7) - 1)); return R(P, m ? sub(s.Ae / (s.Ad / C.areaRatio(m))) : 0); }), ...range(20, i => { const m = 1 + (s.most - 1) * (i + 1) / 20, a = after(m, s.Ad); return R(1 / a.q, sub(s.Ae / a.s2)); })];
        const jump = R(s.start, v.M), blue = gray ? OLD : { c: BLUE }; f.line(low, blue);
        if (s.can) f.line([low[low.length - 1], jump, R(end, v.M)], blue).arrow([jump[0], (low[low.length - 1][1] + jump[1]) / 2 + 12], [jump[0], (low[low.length - 1][1] + jump[1]) / 2 - 22], blue); else f.line([low[low.length - 1], R(end, sub(s.Ae / v.r2))], blue);
        if (s.can || v.on) {             // the way back
          const a = R(s.run, v.M), under = 1 / s.run < after(s.most, s.Ad).q ? low[low.length - 1][1] : s.run <= s.choke ? R(1, sub(s.Ae / (s.Ad / C.areaRatio(sqrt(5 * (s.run ** (2 / 7) - 1))))))[1] : R(1, sub(s.Ae * C.p0Shock(solve(m => after(m, s.Ad).q - 1 / s.run, 1, s.most))))[1];
          f.line([s.can ? jump : R(end, v.M), a, [a[0], under]], gray ? OLD : { c: RED, dash: 'dash' }).arrow([a[0], (under + a[1]) / 2 - 12], [a[0], (under + a[1]) / 2 + 22], gray ? { c: GRAY, w: 3 } : { c: RED });
        }
      };
      if (old && (old.s.start !== s.start || old.s.run !== s.run)) loop(v.ref, old.s, true); loop(v, s, false);
      if (old && old.s.is !== 'moving') f.dot(R(min(v.ref.P, end), old.test), { c: GRAY, w: 12 });
      if (is !== 'moving') f.dot(R(min(v.P, end), D.test), { c: ORANGE, w: 12 });
      const cd = (D, v) => { const go = v.e && D.mach((X[2] + X[3]) / 2 - c / 2 / W - 0.01) > 1.02 && D.s.is !== 'moving' && model(v.M, rad(v.e), c, 1e3); return go ? fx(go.d.cd, 4) : '–'; };
      const facts = (D, v) => { const { s } = D, run = s.is === 'moving', good = s.is === 'started' || s.is === 'blown'; return [['Test section, M', run ? '' : fx(D.test, 3), good ? GREEN : K], ['p_0/p_B now', run ? '' : fx(v.P, 2), ORANGE], old ? ['p_0/p_B to start', s.can ? fx(s.start, 3) : 'never', BLUE] : [s.can ? 'p_0/p_B to start' : 'p_0/p_B to choke A_{t2}', fx(s.start, 3), BLUE], ['p_0/p_B to keep running', s.can || v.on ? fx(s.run, 3) : 'not started', RED], ['Second throat needed', `${fx(s.need, 3)} A_{t1}`, s.can ? K : RED], ['Test section area', `${fx(s.Ae, 3)} A_{t1}`], ['Model c_d, wave drag', cd(D, v)]]; };
      rows(f, 1130, 440, facts(D, v), v, old && facts(old, v.ref));
      // what a tap explains
      const lost = (m, d = 4) => n(C.p0Shock(m), d), sonic = tx`\frac{A}{A^*}=\frac1M\left(\frac{1+0.2M^2}{1.2}\right)^{3}`;
      const area = u => { const a = D.area(u), M = D.mach(u), t = D.total(u), k = s.is === 'subsonic' ? a / (s.star || 1) : a * t, p = t / p0(M); return { title: `At A = ${fx(a, 2)} times the first throat`, tex: tx`${sonic}=${n(k, 3)}\ \Rightarrow\ M=${n(M, 3)}\\ \frac{p}{p_0}=\frac{p_{0,x}/p_0}{(1+0.2M^2)^{3.5}}=\frac{${n(t, 3)}}{${n(p0(M), 3)}}=${n(p, 3)}`, say: `${M > 1 ? 'The supersonic' : 'The subsonic'} solution. p₀,ₓ is the total pressure here${t < 0.9999 ? '; the shock upstream has lowered it, and A* has grown by the same factor.' : ', still that of the inlet.'}` }; };
      const jumpAt = M => ({ title: `Normal shock at M₁ = ${fx(M, 2)}`, tex: tx`M_2^2=\frac{1+0.2M_1^2}{1.4M_1^2-0.2}\ \Rightarrow\ M_2=${n(C.mShock(M), 3)},\qquad \frac{p_2}{p_1}=1+\tfrac{2.8}{2.4}(M_1^2-1)=${n(1 + 2.8 / 2.4 * (M * M - 1), 2)}\\ \frac{p_{0,2}}{p_{0,1}}=\left[\frac{1.2M_1^2}{1+0.2M_1^2}\right]^{3.5}\left[\frac{2.4}{2.8M_1^2-0.4}\right]^{2.5}=${lost(M)}`, say: `${fx((1 - C.p0Shock(M)) * 100, 1)}% of the total pressure is lost here. That loss sets the pressure ratio the tunnel needs.` });
      const before = 1 / s.start / C.p0Shock(s.most), low2 = C.p0Shock(sup(min(v.r2, s.Ad))), starts = () => (s.can ? { title: 'Pressure ratio to start', tex: tx`\left(\frac{p_0}{p_B}\right)_{\text{start}}=\frac{p_{0,1}}{p_{0,2}}\bigg|_{M=${n(v.M, 2)}}\frac{p_{0,2}}{p_B}=\frac{1}{${lost(v.M)}}\times\frac{1}{${n(before, 4)}}=${n(s.start, 3)}`, say: 'The worst moment: the shock at the entrance of the test section, at the full design Mach number. Behind it the subsonic flow recovers most of what is left.' } : { title: 'Pressure ratio that chokes the second throat', tex: tx`\frac{p_{0,1}}{p_{0,2}}=\frac{A_{t2}}{A_{t1}}=${n(v.r2, 2)}\ \Rightarrow\ M_s=${n(s.most, 3)},\qquad \frac{p_0}{p_B}=${n(s.start, 3)}`, say: 'From here on the shock in the nozzle no longer moves, whatever the pressure. The tunnel cannot start.' });
      const keeps = () => ({ title: 'Pressure ratio to keep running', tex: tx`\frac{A_{t2}}{A_{t1}}=${n(v.r2, 2)}\ \Rightarrow\ M_{t2}=${n(sup(v.r2), 3)},\qquad \left(\frac{p_0}{p_B}\right)_{\text{run}}=\frac{1}{${n(low2, 4)}}\times\frac{1}{${n(1 / s.run / low2, 4)}}=${n(s.run, 3)}`, say: 'After the start the shock may move up to the second throat, where M is lowest. Any lower and it jumps back into the nozzle.' });
      const throat = () => ({ title: 'The second throat', tex: tx`\dot m\propto p_0A^*\ \Rightarrow\ \frac{A_{t2}}{A_{t1}}\ge\frac{p_{0,1}}{p_{0,2}}\bigg|_{M=${n(v.M, 2)}}=\frac{1}{${lost(v.M)}}=${n(s.need, 3)}`, say: `To start, it must pass the flow behind a shock at the design Mach number. Now it is ${fx(v.r2, 2)}: ${s.can ? 'large enough.' : 'too small.'}` });
      const wedge = x => {
        if (!m) return high && v.e ? { title: 'Detached shock', tex: tx`\theta=${v.e}^\circ>\theta_{\max}(M=${n(v.M, 2)})=${n(deg(C.turn(v.M, C.betaMax(v.M))), 1)}^\circ`, say: 'No attached oblique shock turns the flow this much. A curved shock stands ahead of the nose.' } : null;
        const [f1, f2] = m.d.f; return x < nx + c / 2 ? { title: 'Oblique shock from the nose', tex: tx`\tan\theta=2\cot\beta\,\frac{M^2\sin^2\beta-1}{M^2(1.4+\cos2\beta)+2}\\ \theta=${v.e}^\circ\ \Rightarrow\ \beta=${n(deg(m.b1), 1)}^\circ,\quad M_2=${n(f1.M, 2)}`, say: 'The weak solution. The pressure on the front faces is higher than in the test section.' }
          : { title: 'Expansion fan and wave drag', tex: tx`\nu(M_3)=\nu(M_2)+2\varepsilon=${n(deg(C.nu(f1.M)), 1)}^\circ+${n(2 * v.e, 0)}^\circ\ \Rightarrow\ M_3=${n(f2.M, 2)}\\ c_d=${n(m.d.cd, 4)}`, say: 'High pressure on the front faces and low pressure on the back ones: that difference is the wave drag.' };
      };
      const inTest = () => (is === 'moving' ? jumpAt(s.m1) : area((X[2] + X[3]) / 2));
      const table = [inTest, () => ({ title: 'Pressure ratio now', tex: tx`\frac{p_0}{p_B}=${n(v.P, 2)},\qquad p_B=${n(1 / v.P, 3)}\,p_0`, say: 'p₀ is the total pressure at the inlet and p_B the pressure where the diffuser ends.' }), starts, keeps, throat, () => ({ title: 'Test-section area', tex: tx`${sonic},\qquad M=${n(v.M, 2)}\ \Rightarrow\ \frac{A}{A_{t1}}=${n(s.Ae, 3)}`, say: 'The area ratio of the nozzle alone sets the design Mach number.' }), () => wedge(nx + c)];
      f.tip = (x, y) => {
        if (x >= 1120 && y > 415 && y < 725) return table[max(0, min(6, Math.round((y - 440) / 40)))]();
        if (x > 1150 && y < 390) return abs(x - R(s.start, 0)[0]) <= abs(x - R(s.run, 0)[0]) || !(s.can || v.on) ? starts() : keeps();
        const u = (x - L) / W, duct = abs(y - Y) < H + 45; if (is === 'still' || u < -0.03 || u > 1.03 || !(duct || (y > 420 && y < 690))) return null; const at = max(0, min(1, u));
        if (D.x1 != null && abs(u - D.x1) < 0.018) return jumpAt(s.m1); if (D.x2 != null && abs(u - D.x2) < 0.018) return jumpAt(s.m2);
        if (duct && x > nx - 12 && x < nx + c + 40 && abs(y - Y) < 75) { const q = wedge(x); if (q) return q; }
        if (duct && abs(u - X[4]) < 0.03) return throat();
        return area(at);
      };
      // the flow for the specks
      const speed = M => 330 * M / sqrt(T0(M));
      f.flow = is === 'still' ? null : { at: (x, y) => {
        const u = (x - L) / W; if (u < 0 || u > 1) return null; const h = wall(u), M = D.mach(u), q = speed(M), z = (y - Y) / h; if (abs(z) > 1) return null;
        const a = x - nx, b = abs(y - Y), k = y < Y ? -1 : 1; if (v.e && a > 0 && a < c && b < t * (1 - abs(2 * a / c - 1))) return null;
        if (m && a > 0 && b < m.top && a > b / tan(m.b1)) {     // between the waves the flow follows the faces of the model
          const mid = (m.a + m.b) / 2, w = a < c / 2 + (b - t) / tan(mid) ? [m.d.f[0].M, e] : a < c + b / tan(m.last) ? [m.d.f[1].M, -e] : null; if (w) return [speed(w[0]) * cos(w[1]), k * speed(w[0]) * sin(w[1])];
        }
        const g = (wall(min(1, u + 1e-3)) - wall(max(0, u - 1e-3))) / (2e-3 * W); return [q, q * z * g];
      }, inlet: [L, Y - wall(0) + 4, Y + wall(0) - 4], out: L + W };
      terms(f, 'quasi-one-dimensional, inviscid, γ = 1.4, steady at each pressure ratio. A real tunnel needs more pressure. Model blockage left out.');
      return `${say} Quasi-one-dimensional and inviscid; the diffuser ends at 1.5 times the test-section area. Real tunnels need more pressure. The model’s blockage and wave reflections are left out.`;
    }
  });
})();
