(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, rad, deg, range, fx, cut, num, T0, OLD, nice, terms, rows, tx, n } = Play.kit;
  const { sin, cos, tan, sqrt, abs, min, max, hypot, atan2, PI, log10 } = Math;
  /* ---------- shocks that meet a wall or each other ---------- */
  /* Exact oblique-shock and Prandtl-Meyer relations, and von Neumann's three-shock theory at a triple point. These relations have no
     length scale, so the height of a Mach stem comes from solutions of the Euler equations (tools/mach-stem.c) for one channel, whose
     ramp is as long as the inlet is high. STEM: [M1, first angle of Mach reflection, largest angle with a steady pattern,
     heights in parts of the inlet height at the fractions AT of the way between them]. */
  const AT = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1];
  const STEM = [
    [1.6, 7.61, 9.75, [0, 0.004, 0.022, 0.072, 0.124, 0.283, 0.363]],
    [1.8, 10.38, 13.07, [0, 0.004, 0.037, 0.077, 0.147, 0.206, 0.236]],
    [2, 12.90, 15.98, [0, 0.004, 0.047, 0.106, 0.169, 0.235, 0.269]],
    [2.2, 15.13, 18.50, [0, 0.004, 0.073, 0.128, 0.198, 0.273, 0.311]],
    [2.5, 17.57, 20.95, [0, 0.01, 0.079, 0.129, 0.195, 0.265, 0.3]],
    [3, 19.66, 24.12, [0, 0.013, 0.075, 0.133, 0.207, 0.288, 0.328]],
    [3.5, 20.53, 26.22, [0, 0.01, 0.064, 0.126, 0.217, 0.308, 0.353]],
    [4, 20.85, 27.35, [0, 0.01, 0.051, 0.108, 0.196, 0.307, 0.363]],
    [4.5, 20.92, 28.23, [0, 0.011, 0.039, 0.102, 0.188, 0.299, 0.355]]
  ];
  const lerp = (a, b, t) => a + (b - a) * t, at1 = (xs, ys, x) => { let i = 1; while (i < xs.length - 1 && xs[i] < x) i++; return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1])); };
  const bisect = (ok, a, b) => { for (let i = 0; i < 45; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } return a; };
  const most = M => C.turn(M, C.betaMax(M)), known = {}, once = (key, f) => (key in known ? known[key] : (known[key] = f()));
  const twice = (M, th) => { const w = C.shock(M, th), r = w && w.M > 1 ? C.shock(w.M, th) : null; return r ? { w, r } : null; };      // regular reflection
  const detach = M => once('D' + M, () => bisect(t => !!twice(M, t), 1e-3, most(M)));                                                 // its largest angle
  const neumann = M => once('N' + M, () => { const p = C.pShock(M), ok = t => { const q = twice(M, t); return !!q && q.w.p * q.r.p < p; }, d = detach(M); return ok(d - 1e-6) ? null : bisect(ok, 1e-3, d); });   // where its pressure is that of a normal shock
  const choke = M => rad(at1(STEM.map(s => s[0]), STEM.map(s => s[2]), M));
  function stemHeight(M, th) {
    const on = neumann(M) || detach(M), z = max(0, (th - on) / (choke(M) - on)); if (z > 1) return null;
    return max(0.004, at1(STEM.map(s => s[0]), STEM.map(s => at1(AT, s[3], z)), M));
  }
  const strong = (M, th) => bisect(b => C.turn(M, b) > th, C.betaMax(M), PI / 2);
  const past = (M, b) => { const m = M * sin(b), th = C.turn(M, b); return { b, th, M: C.mShock(m) / sin(b - th), p: C.pShock(m), p0: C.p0Shock(m) }; };
  // The triple point: the reflected shock, angle b in region 2, and the stem have to give one pressure and one direction phi
  const triple = (M, th) => once('T' + M + '|' + th, () => {
    const w = C.shock(M, th); if (!w || w.M <= 1) return null; const tm = most(M);
    const gap = b => { const phi = abs(th - C.turn(w.M, b)); return phi > tm ? NaN : w.p * C.pShock(w.M * sin(b)) - C.pShock(M * sin(strong(M, phi))); };
    const m = C.mu(w.M); let a = m + 1e-7, ga = gap(a); for (let i = 1; i <= 60; i++) { const b = lerp(m, PI / 2, i / 60), gb = gap(b); if (ga < 0 && gb >= 0) { const z = bisect(q => gap(q) < 0, a, b), r = past(w.M, z), phi = th - r.th; return { w, r, s: past(M, strong(M, abs(phi))), phi }; } a = b; ga = gb; }
    return null;
  });
  // Two streams that meet, the upper one with direction dU, the lower one with dL: one pressure and one direction behind both waves
  function meet(MU, pU, dU, ML, pL, dL) {
    if (MU <= 1 || ML <= 1) return null; const one = (M, t) => (abs(t) < 1e-9 ? { M, p: 1, p0: 1, b: C.mu(M) } : t > 0 ? C.shock(M, t) : C.fan(M, -t));
    let lo = max(dL - most(ML) + 1e-7, dU - 0.9), hi = min(dU + most(MU) - 1e-7, dL + 0.9); if (lo >= hi) return null;
    const F = d => { const u = one(MU, d - dU), l = one(ML, dL - d); return u && l ? pU * u.p - pL * l.p : u ? -1 : 1; }; if (F(lo) > 0 || F(hi) < 0) return null;
    const d = bisect(x => F(x) < 0, lo, hi); return { d, u: one(MU, d - dU), l: one(ML, dL - d), tu: d - dU, tl: dL - d };
  }
  const WALL = 'Reflection from a wall', CROSS = 'Two shocks that cross', MERGE = 'Two shocks that merge', X0 = 60, END = 1040, BASE = 460;
  const speed = M => M / sqrt(T0(M));
  function solved(v) {                 // the states and the drawing, in units of the figure
    const key = [v.kind, v.M, v.t1, v.t2, v.dual].join('|'); return once(key, () => {
      const keys = Object.keys(known); if (keys.length > 900) keys.filter(k => k.includes(' ')).slice(0, 40).forEach(k => delete known[k]);
      const M = v.M, a = rad(v.t1), b = rad(v.t2), w1 = C.shock(M, a), s = { kind: v.kind, a, b, w1, M }, one = { M, dir: 0, p: 1, p0: 1, i: '1' }, R = (w, base, dir, i) => ({ M: w.M, dir, p: base.p * w.p, p0: base.p0 * w.p0, i });
      if (!w1) return { ...s, state: 'detached', lim: most(M) }; s.r1 = one; s.r2 = R(w1, one, a, '2');
      if (v.kind === WALL) {
        const D = detach(M), N = neumann(M), both = N != null && a > N && a <= D, H = min(372, 620 * tan(w1.b)), X1 = 130, L = 1 + 0.8 * min(1, max(0, (N || D) - a) / (N || D) / 0.35), xs = X1 + H * L, hs = H * L * tan(a), T = tan(w1.b); Object.assign(s, { H, X1, xs, hs, both, D, N });
        s.mach = a > D || (both && v.dual === 'Mach reflection'); s.state = s.mach ? 'mach' : 'regular'; const q = a + C.mu(w1.M);
        if (!s.mach) { const { r } = twice(M, a); s.w2 = r; s.r3 = R(r, s.r2, 0, '3'); s.J = [X1 + H / T, H]; s.leave = r.b - a; }
        else {
          s.h = stemHeight(M, a); s.t = triple(M, a); if (s.h == null) { s.state = 'choked'; s.J = [X1 + H / T, H]; } else s.J = [X1 + H * (1 - s.h) / T, H * (1 - s.h)];
          if (s.t) { s.w2 = s.t.r; s.r3 = R(s.t.r, s.r2, s.t.phi, '3'); s.r4 = R(s.t.s, one, s.t.phi, '4'); s.leave = s.t.r.b - a; }
        }
        // the first Mach wave of the expansion from the end of the ramp, through the reflected shock: what lies behind it is not computed
        if (s.state !== 'choked' && s.w2) { const [x, y] = s.J, l = tan(s.leave), X = (y + x * l - hs + xs * tan(q)) / (tan(q) + l), up = s.r3.M > 1 ? s.r3.dir + C.mu(s.r3.M) : PI / 2, roof = z => (s.mach ? y + (z - x) * tan(s.r3.dir) : H); s.A = [X, hs + (X - xs) * tan(q)]; let z = s.A.slice(); if (up > 1.57) z = [X, roof(X)]; else { const k = s.mach ? tan(s.r3.dir) : 0, top = (roof(X) - s.A[1]) / (tan(up) - k); z = [X + top, roof(X + top)]; } s.B = z; }
      } else if (v.kind === CROSS) {
        const w2 = C.shock(M, b); if (!w2) return { ...s, state: 'detached', lim: most(M) }; const X1 = 130, tt = tan(w1.b) + tan(w2.b), H = min(372, 470 * tt); Object.assign(s, { X1, H, w2, J: [X1 + H / tt, H / tt * tan(w1.b)] }); s.r3 = R(w2, one, -b, '3');
        const m = meet(s.r3.M, s.r3.p, -b, s.r2.M, s.r2.p, a); s.m = m; s.state = m ? 'regular' : 'mach'; if (m) { s.up = R(m.u, s.r3, m.d, '4'); s.lo = R(m.l, s.r2, m.d, '5'); s.wu = m.u.b - b; s.wl = a - m.l.b; } else { s.tl = triple(M, a); s.tu = triple(M, b); }
        const hit = (x, y, k, y0, k2) => { const z = x + (y0 + (x - X1) * k2 - y) / (k - k2); return z > x ? z : END; }; s.out = m ? min(END, hit(...s.J, tan(s.wu), H, -tan(b)), hit(...s.J, tan(s.wl), 0, tan(a))) : s.J[0] - 0.09 * H;
      } else {
        const w2 = w1.M > 1 ? C.shock(w1.M, b) : null; if (!w2) return { ...s, state: 'detached2', lim: w1.M > 1 ? most(w1.M) : 0 };
        const q = a + w2.b, h = min(250, 440 * tan(w1.b)), xJ = 570, X1 = xJ - h / tan(w1.b), g = xJ - X1, l = (h - g * tan(q)) / (tan(a) - tan(q)), X2 = X1 + l; Object.assign(s, { X1, X2, h2: l * tan(a), w2, J: [xJ, h], H: 400 }); s.r3 = R(w2, s.r2, a + b, '3');
        const m = meet(M, 1, 0, s.r3.M, s.r3.p, a + b); s.m = m; s.state = m ? 'regular' : 'mach'; if (m) { s.up = R(m.u, one, m.d, '4'); s.lo = R(m.l, s.r3, m.d, '5'); s.wu = m.u.b; s.wl = m.tl > 0 ? a + b - m.l.b : a + b - C.mu(s.r3.M); }
        const k = tan(a + b), z = m ? xJ + (h - s.h2 - (xJ - X2) * k) / (k - tan(s.wl)) : xJ; s.out = min(END, z);
      }
      return s;
    });
  }
  const above = (s, x, p, ang) => (x - p[0]) * tan(ang) + p[1];       // height at x of the line from p at the angle ang
  function stateAt(s, x, h) {          // the uniform state at a point, h upward from the lower wall; null where nothing is computed
    if (s.state.startsWith('detached')) return null; const [xJ, hJ] = s.J;
    if (s.kind === WALL) {
      const ahead = h > above(s, x, [s.X1, 0], s.w1.b); if (x < s.X1) return s.r1; if (ahead && (x < xJ || (h <= hJ && !s.mach))) return s.r1; if (s.state === 'choked') return null;
      if (x > s.xs && h < above(s, x, [s.xs, s.hs], s.a + C.mu(s.w1.M))) return null; if (h > hJ && x < xJ) return s.r1; if (!s.r3) return h > hJ ? null : ahead ? null : s.r2;
      if (x < xJ || h < above(s, x, s.J, -s.leave)) return s.r2; const [p, q] = [s.A, s.B]; if (x > p[0] && (q[0] - p[0] < 1 || h < p[1] + (x - p[0]) * (q[1] - p[1]) / (q[0] - p[0]))) return null;
      if (s.mach && h > above(s, x, s.J, s.r4.dir)) return x > q[0] ? null : s.r4; return s.r3;
    }
    if (x > s.out) return null; if (s.kind === CROSS) {
      if (x < xJ || s.state === 'mach') { if (x < s.X1) return s.r1; if (h < above(s, x, [s.X1, 0], s.w1.b) && h < hJ + 1e-6) return s.r2; return h > above(s, x, [s.X1, s.H], -s.w2.b) ? s.r3 : s.r1; }
      return h > above(s, x, s.J, s.wu) ? s.r3 : h < above(s, x, s.J, s.wl) ? s.r2 : h > above(s, x, s.J, s.m.d) ? s.up : s.lo;
    }
    if (x < s.X1) return s.r1; if (x < xJ) return h > above(s, x, [s.X1, 0], s.w1.b) ? s.r1 : x > s.X2 && h < above(s, x, [s.X2, s.h2], s.a + s.w2.b) ? s.r3 : s.r2;
    if (!s.m) return null; return h > above(s, x, s.J, s.wu) ? s.r1 : h < above(s, x, s.J, s.wl) ? s.r3 : h > above(s, x, s.J, s.m.d) ? s.up : s.lo;
  }
  const PATTERN = { regular: 'regular', mach: 'Mach', choked: 'none, choked', detached: 'detached', detached2: 'detached' };
  const REG = 'Regular reflection';
  Play.add({
    theory: { detach, neumann, triple, meet, stemHeight, choke },       // for tools/check-playgrounds.js
    id: 'shock-reflection-interaction', name: 'Shock reflection and interaction',
    params: [{ name: 'kind', label: 'What the shock meets', v: WALL, of: [WALL, CROSS, MERGE] }, num('M', 'Mach number M₁', 3, 1.6, 4.5, 0.05), num('t1', 'Turn θ₁, degrees', 15, 2, 35, 0.5), num('t2', 'Turn θ₂, degrees (two shocks)', 10, 2, 35, 0.5), { name: 'dual', label: 'Where a wall allows both', v: 'Regular reflection', of: ['Regular reflection', 'Mach reflection'] }],
    play: {
      about: 'Send an oblique shock against a wall, across another shock, or into one from the same side. Drag the round handles to turn the walls.',
      glide: ['M', 't1', 't2'],
      runs: [
        { name: 'Sweep θ₁', path: v => [{ set: { t1: 4 }, s: 1 }, { set: { t1: Math.floor(2 * deg(most(v.M))) / 2 }, s: 8 }, { set: { t1: v.t1 }, s: 1.5 }] },
        { name: 'Raise the Mach number', path: v => [{ set: { M: 1.8 }, s: 1 }, { set: { M: 4.5 }, s: 7 }, { set: { M: v.M }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Not a mirror', ask: 'At M₁ = 3 a shock from a 10° ramp comes to the wall at 27.4°. At what angle does the reflected shock leave the wall?', pick: ['A smaller one', 'The same, 27.4°', 'A larger one'], right: 0, from: { kind: WALL, M: 3, t1: 5, t2: 10, dual: REG }, set: { kind: WALL, M: 3, t1: 10, t2: 10, dual: REG }, then: 'A smaller one, 21.8°. The flow behind the first shock is slower, M₂ = 2.51, and already turned by 10°. A shock does not reflect like light: the angle depends on M₁ and θ₁, and at M₁ = 2 the two happen to be nearly equal.' },
        { name: 'A steeper ramp', ask: 'At M₁ = 2.5 the ramp angle grows from 15° to 19°. Does the shock still reflect from a single point on the wall?', pick: ['Yes', 'No'], right: 1, from: { kind: WALL, M: 2.5, t1: 15, t2: 10, dual: REG }, set: { kind: WALL, M: 2.5, t1: 19, t2: 10, dual: REG }, vs: true, then: 'No. Behind the first shock M₂ is only 1.69, and there an attached shock cannot turn the flow back by 19°. A nearly normal shock, the Mach stem, stands at the wall instead. The change comes at 17.9°.' },
        { name: 'Two answers', ask: 'At M₁ = 4 and θ₁ = 23° both reflections satisfy the equations. Which one has the higher pressure p₃ behind the reflected shock?', pick: ['Regular', 'Mach', 'Both the same'], right: 0, from: { kind: WALL, M: 4, t1: 23, t2: 10, dual: REG }, set: { kind: WALL, M: 4, t1: 23, t2: 10, dual: 'Mach reflection' }, vs: true, then: 'The regular one: 22.5 p₁ against 18.5 p₁. Which one appears depends on the history of the flow: raise the angle and the regular reflection stays up to 25.6°, lower it and the Mach reflection stays down to 20.9°.' },
        { name: 'Across the slip line', ask: 'At M₁ = 3 two shocks cross, from turns of 20° below and 10° above. What differs between the two streams behind the crossing?', pick: ['Their pressure', 'Their direction', 'Their speed'], right: 2, from: { kind: CROSS, M: 3, t1: 10, t2: 10 }, set: { kind: CROSS, M: 3, t1: 20, t2: 10 }, vs: true, then: 'Their speed. Pressure and direction must match, 6.52 p₁ and 9.7° upward. But the streams crossed the shocks in a different order, so they lost different amounts of total pressure, and one flows 1.5% faster.' },
        { name: 'One shock or two', ask: 'At M₁ = 3 two corners of 10° send up two shocks, which merge. Which stream keeps more of its total pressure?', pick: ['The upper, one shock', 'The lower, two shocks', 'Both the same'], right: 1, from: { kind: MERGE, M: 3, t1: 5, t2: 5 }, set: { kind: MERGE, M: 3, t1: 10, t2: 10 }, then: 'The lower one: 94.0% against 79.3%. Two weak shocks cost less than a strong one with the same turn. That is why the streams separate at a slip line, the lower one 3.0% faster.' }
      ],
      lesson: [
        { say: 'A ramp sends a shock across to the opposite wall. Behind it the flow runs into that wall at θ₁, so a second shock must turn it back. This is a regular reflection.', set: { kind: WALL, M: 3, t1: 10, t2: 10, dual: REG } },
        { say: 'At the upper right are the shock polars: all states a shock can reach. Red starts from region 1. Blue starts from state 2, and where it meets the dashed line the flow is parallel to the wall again: state 3.', set: { kind: WALL, M: 3, t1: 17, t2: 10, dual: REG } },
        { say: 'Turn the ramp to 23°. The blue polar no longer reaches the dashed line, so no regular reflection exists. A Mach stem forms, and the three shocks meet at the triple point, where the two polars cross.', set: { kind: WALL, M: 3, t1: 23, t2: 10, dual: REG } },
        { say: 'From the triple point a slip line, dashed orange, runs downstream. Above it the flow has crossed the stem and is subsonic; below it the flow has crossed two oblique shocks and is still supersonic.', set: { kind: WALL, M: 4, t1: 25, t2: 10, dual: 'Mach reflection' } },
        { say: 'Two shocks from opposite walls cross. With equal turns the pattern is symmetric, and the center line acts just like a wall. With 15° against 5° the streams behind differ in speed: a slip line again.', set: { kind: CROSS, M: 3, t1: 15, t2: 5 } },
        { say: 'Two shocks from the same wall merge, because the second is always steeper. Above, one strong shock; below, two weak ones. A very weak wave runs back to the wall to make the pressures equal.', set: { kind: MERGE, M: 3, t1: 10, t2: 10 } }
      ]
    },
    make(f, v) {
      const s = solved(v), old = v.ref && v.ref.kind === v.kind ? solved(v.ref) : null, was = old && !old.state.startsWith('detached') ? old : null, wall = s.kind === WALL, ok = !s.state.startsWith('detached');
      const Y = h => BASE - h, P = (x, h) => [x, Y(h)], pt = q => P(q[0], q[1]), J = ok && s.J;
      // walls and waves of one case
      const lower = s => (s.kind === WALL ? [[X0, 0], [s.X1, 0], [s.xs, s.hs], [END, s.hs]] : s.kind === CROSS ? [[X0, 0], [s.X1, 0], [END, (END - s.X1) * tan(s.a)]] : [[X0, 0], [s.X1, 0], [s.X2, s.h2], [END, s.h2 + (END - s.X2) * tan(s.a + s.b)]]);
      const upper = s => (s.kind === WALL ? [[X0, s.H], [END, s.H]] : s.kind === CROSS ? [[X0, s.H], [s.X1, s.H], [END, s.H - (END - s.X1) * tan(s.b)]] : null);
      const clip = (l, lo, hi) => { const out = [l[0]]; for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]]; if (q[1] > hi) { out.push([lerp(p[0], q[0], (hi - p[1]) / (q[1] - p[1])), hi]); break; } if (q[1] < lo) { out.push([lerp(p[0], q[0], (lo - p[1]) / (q[1] - p[1])), lo]); break; } out.push(q); } return out; };
      const ends = (s, l, up) => (s.kind === CROSS ? clip(l, up ? s.J[1] + 25 : 0, up ? 999 : s.J[1] - 25) : s.kind === MERGE ? clip(l, 0, 330) : l);
      const to = (p, ang, x) => [p, [x, p[1] + (x - p[0]) * tan(ang)]], inTop = (l, H) => clip(l, -5, H);
      const waves = s => {                                              // [points, kind]
        const l = []; if (s.kind === WALL) {
          l.push([[[s.X1, 0], s.J], 'shock']); if (s.state === 'choked') return l; if (s.mach) l.push([[s.J, [s.J[0] - (s.r4 ? 0.35 * s.h * s.H * tan(PI / 2 - s.t.s.b) : 0), s.H]], 'shock']);
          if (s.w2) l.push([[s.J, s.A], 'shock'], [[[s.xs, s.hs], s.A, s.B], 'mach']); if (s.r4) l.push([[s.J, s.B], 'slip']);
        } else if (s.kind === CROSS) {
          if (s.m) l.push([[[s.X1, 0], s.J], 'shock'], [[[s.X1, s.H], s.J], 'shock'], [to(s.J, s.wu, s.out), 'shock'], [to(s.J, s.wl, s.out), 'shock'], [to(s.J, s.m.d, s.out), 'slip']);
          else { const x = s.out, lo = [x, above(s, x, [s.X1, 0], s.w1.b)], hi = [x, above(s, x, [s.X1, s.H], -s.w2.b)]; l.push([[[s.X1, 0], lo], 'shock'], [[[s.X1, s.H], hi], 'shock'], [[lo, hi], 'shock']); [[lo, s.tl, s.a, 1], [hi, s.tu, s.b, -1]].forEach(([p, t, a, k]) => { if (t) { const r = -k * (t.r.b - a), edge = k > 0 ? [tan(a), 0] : [-tan(a), s.H], z = x + (edge[1] + (x - s.X1) * edge[0] - p[1]) / (tan(r) - edge[0]); l.push([to(p, r, min(z > x ? z : 1e4, x + 0.35 * s.H)), 'shock'], [to(p, k * t.phi, x + 0.35 * s.H), 'slip']); } }); }
        } else { l.push([[[s.X1, 0], s.J], 'shock'], [[[s.X2, s.h2], s.J], 'shock']); if (s.m) l.push([inTop(to(s.J, s.wu, END), 400), 'shock'], [to(s.J, s.wl, s.out), s.m.tl > 0 ? 'shock' : 'fan'], [inTop(to(s.J, s.m.d, s.out), 400), 'slip']); }
        return l;
      };
      const PEN = { shock: { c: RED, w: 6 }, slip: { c: ORANGE, w: 4, dash: 'dash' }, mach: { c: BLUE, w: 2.5, dash: 'dash' }, fan: { c: BLUE, w: 3 } };
      const roofAt = x => { if (!ok) return 400; const l = upper(s); if (!l) return 400; if (x <= l[1][0] || l.length < 3) return s.H; return s.H - (x - s.X1) * tan(s.b); }, floorAt = x => { if (!ok) return 0; const l = lower(s); let h = 0; for (let i = 1; i < l.length; i++) if (x >= l[i - 1][0]) h = lerp(l[i - 1][1], l[i][1], min(1, (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return h; };
      const at = (x, h) => (h < floorAt(x) - 0.5 || h > roofAt(x) + 0.5 || x < X0 - 1 || x > END ? null : stateAt(s, x, h));
      const pocket = (x, h) => { if (!s.r4 || !s.mach) return null; const top = s.H - s.J[1], left = s.H - above(s, x, s.J, s.r4.dir), A = C.areaRatio(s.r4.M) * left / top; return C.machOf(max(1.0001, A), false); };
      const trace = h0 => { const l = [[X0, h0]]; let [x, h] = l[0]; for (let i = 0; i < 700; i++) { const q = at(x, h); if (!q) break; let d = q.dir; if (q === s.r4) d = s.r4.dir * (s.H - h) / max(1, s.H - above(s, x, s.J, s.r4.dir)); x += 4 * cos(d); h += 4 * sin(d); l.push([x, h]); } return l; };
      if (!ok) {
        const y = 270; f.wall([X0, BASE], [330, BASE]).wall([330, BASE], P(330 + 330 * cos(s.a), 330 * sin(s.a))); f.text(END, 26, s.state === 'detached' ? `No attached shock: at M_1 = ${fx(v.M, 2)} the largest turn is ${fx(deg(s.lim), 1)}°.` : `No attached second shock: at M_2 = ${fx(s.w1.M, 2)} the largest turn is ${fx(deg(s.lim), 1)}°.`, { size: 24, c: RED, at: 1 });
        f.text(620, y - 90, 'A curved shock stands ahead of the corner.', { size: 26, c: RED });
      } else {
        range(8, i => s.H * (i + 0.55) / 8).forEach(h => { const l = trace(h); if (l.length > 3) f.line(cut(l, 3).map(pt), { w: 2, c: GREEN }); });
        if (was) { waves(was).forEach(([l, k]) => { if (k !== 'mach') f.line(l.map(pt), OLD); }); f.line(ends(was, lower(was)).map(pt), OLD); if (upper(was)) f.line(ends(was, upper(was), true).map(pt), OLD); }
        waves(s).forEach(([l, k]) => f.line(l.map(pt), PEN[k]));
        const L = ends(s, lower(s)), U = upper(s) && ends(s, upper(s), true); range(L.length - 1, i => f.wall(pt(L[i]), pt(L[i + 1]))); if (U) range(U.length - 1, i => f.wall(pt(U[i]), pt(U[i + 1]), { flip: true }));
        // names of the regions
        const name = (x, h, t, c) => f.text(x, Y(h), t, { size: 28, c: c || K, halo: true }), [xJ, hJ] = J, mid = (...p) => [p.reduce((q, z) => q + z[0], 0) / p.length, p.reduce((q, z) => q + z[1], 0) / p.length];
        name(X0 + 34, s.H * 0.62, '1'); if (wall) { if (s.state !== 'choked' && s.w2) { const q = mid([s.X1, 0], J, s.A, [s.xs, s.hs]); name(...q, '2'); if (s.r3) { const z = mid(J, s.A, s.B); if (hypot(s.A[0] - xJ, s.A[1] - hJ) > 70) name(...z, '3'); } if (s.r4 && s.h > 0.09) name(xJ + 26, s.H - s.h * s.H / 2, '4'); } }
        else if (s.m) { const x = lerp(xJ, s.out, 0.72), k = s.kind === CROSS; const gapU = above(s, x, J, s.wu), md = above(s, x, J, s.m.d), gapL = above(s, x, J, s.wl); if (min(gapU, 400) - md > 34) name(x, (min(gapU, 400) + md) / 2, '4'); if (md - gapL > 34) name(x, (md + gapL) / 2, '5'); if (k) { name(lerp(s.X1, xJ, 0.8), floorAt(lerp(s.X1, xJ, 0.8)) + 28, '2'); name(lerp(s.X1, xJ, 0.8), roofAt(lerp(s.X1, xJ, 0.8)) - 28, '3'); } else { const z = mid([s.X1, 0], [s.X2, s.h2], J); name(...z, '2'); const y = mid([s.X2, s.h2], [s.out, floorAt(s.out)], J); name(...y, '3'); } }
        if (s.state === 'choked') f.text(END, 26, 'Choked: no steady pattern found, the shocks move out', { size: 24, c: RED, at: 1 });
        else if (wall) f.text(END, 26, 'Behind the blue line the end of the ramp is felt: not computed', { size: 22, c: GRAY, at: 1 });
        else if (!s.m) f.text(END, 26, s.kind === CROSS ? 'Mach stem between two triple points: its height is not computed' : 'No single attached shock can turn the upper stream this far', { size: 24, c: RED, at: 1 });
      }
      f.arrow([X0, 26], [X0 + 70, 26], { c: GREEN }).text(X0 + 84, 26, `M_1 = ${fx(v.M, 2)}`, { at: 0, size: 26, c: GREEN });
      // below: the map of the two reflections, or the pressures along two streamlines
      const y0 = 548, h0 = 225; let Q = null, path = null;
      const curves = once('map', () => { const Ms = range(59, i => 1.6 + 0.05 * i); return { m: Ms.map(M => [M, deg(most(M))]), d: Ms.map(M => [M, deg(detach(M))]), n: Ms.filter(M => neumann(M)).map(M => [M, deg(neumann(M))]), c: Ms.map(M => [M, deg(choke(M))]) }; });
      if (wall) {
        Q = f.axes({ x: X0 + 40, y: y0, w: 600, h: h0, xr: [1.6, 4.5], yr: [0, 42], xt: [2, 2.5, 3, 3.5, 4, 4.5], yt: [0, 10, 20, 30, 40], dx: 1, dy: 0, xl: 'M_1', yl: '' }); f.text(X0 + 56, y0 - 30, 'Turn θ_1, degrees', { at: 0, size: 26 });
        const L = l => l.map(q => Q(...q)); f.line(L(curves.m), { c: RED, w: 4 }).line(L(curves.d), { c: BLUE, w: 4 }).line(L(curves.n), { c: ORANGE, w: 4 }).line(L(curves.c), { c: GRAY, w: 3, dash: 'dash' });
        if (old) f.dot(Q(v.ref.M, v.ref.t1), { c: GRAY, w: 12 }); f.dot(Q(v.M, v.t1), { c: K, w: 13 });
        f.key(800, y0 + 6, [['Attached shock, limit', { c: RED, w: 4 }], ['Detachment', { c: BLUE, w: 4 }], ['Von Neumann', { c: ORANGE, w: 4 }], ['Channel chokes', { c: GRAY, w: 3, dash: 'dash' }]]);
        f.text(800, y0 + 176, 'Regular below blue,', { at: 0, size: 22 }).text(800, y0 + 204, 'Mach above orange', { at: 0, size: 22 });
      } else if (ok) {
        const line = (s, tr) => { const l = []; tr.forEach(([x, h]) => { const q = stateAt(s, x, h); if (q) l.push([x, q]); }); return l; }, two = [40, -40].map(d => { let h = J[1] + d; if (s.kind === CROSS) return trace(h); return trace(max(8, J[1] - (d > 0 ? -30 : 70))); }).map(l => line(s, l));
        path = two; const best = max(...two.flat().map(q => q[1].p)), top = f.reach(0, best * 1.1), st = nice(top / 4), least = min(...two.flat().map(q => q[1].p0)), lo = Math.floor(least * 10 - 0.2) / 10, W = 400;
        Q = f.axes({ x: X0 + 40, y: y0, w: W, h: h0, xr: [X0, END], yr: [0, top], yt: range(Math.floor(top / st + 1e-6) + 1, i => i * st), dy: st < 1 ? 1 : 0, xl: '', yl: '' }); f.text(X0 + 56, y0 - 30, 'Pressure p/p_1', { at: 0, size: 26 });
        const Z = f.axes({ x: X0 + 570, y: y0, w: W, h: h0, xr: [X0, END], yr: [max(0, lo), 1], yt: [max(0, lo), (max(0, lo) + 1) / 2, 1], dy: 2, xl: '', yl: '' }); f.text(X0 + 586, y0 - 30, 'Total pressure p_0/p_{0,1}', { at: 0, size: 26 });
        two.forEach((l, i) => { const o = i ? { c: ORANGE } : { c: BLUE, dash: 'dash' }; const st = g => { const r = []; l.forEach(([x, q], j) => { if (j && l[j - 1][1] !== q) r.push([x, g(l[j - 1][1])]); if (!j || l[j - 1][1] !== q || j === l.length - 1) r.push([x, g(q)]); }); return r; }; f.line(st(q => q.p).map(q => Q(...q)), o).line(st(q => q.p0).map(q => Z(...q)), o); });
        f.text(X0 + 240, y0 + h0 + 30, 'Dashed: just above the slip line', { size: 24, c: BLUE }).text(X0 + 770, y0 + h0 + 30, 'Solid: below the slip line', { size: 24, c: ORANGE });
      }
      // the shock polars: pressure against direction of the flow
      const lg = log10, reachT = Math.ceil((deg(most(v.M)) + 1) / 10) * 10, big = f.reach(1, max(...(ok ? [s.r2.p, s.r3 ? s.r3.p : 1, s.up ? s.up.p : 1] : [1]), C.pShock(v.M)) * 1.6), box = { x: 1190, y: 90, w: 330, h: 222 };
      const S = f.axes({ ...box, xr: [-reachT, reachT], yr: [0, lg(big)], xt: [-reachT, -reachT / 2, 0, reachT / 2, reachT], yt: [], dx: 0, xl: '', yl: '', grid: false }), sp = (t, p) => S(t, lg(p)); f.text(1190, 34, 'Shock polars, p/p_1', { at: 0, size: 26 }).text(1530, 374, 'Flow direction, degrees', { at: 1, size: 24 });
      [1, 2, 5, 10, 20, 50, 100].filter(p => p <= big).forEach(p => { const q = sp(-reachT, p); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], String(p), { size: 24, at: 1 }); }); f.line([S(0, 0), S(0, lg(big))], { w: 2, c: GRAY, dash: 'dash' });
      const polar = (M, p, dir, side, o) => { if (M <= 1.0005) return; const m = C.mu(M), half = range(81, i => { const b = m + (PI / 2 - m) * (i / 80) ** 1.3; return [max(0, deg(C.turn(M, b))), p * C.pShock(M * sin(b))]; }); (side ? [side] : [-1, 1]).forEach(k => { const l = half.map(([t, q]) => [dir + k * t, q]); let run = []; [...l, null].forEach(q => { if (q && abs(q[0]) <= reachT && q[1] <= big) run.push(sp(...q)); else { f.line(run, { w: 4, ...o }); run = []; } }); }); };
      const expand = (M, p, dir, k, t) => { const l = range(13, i => { const z = t * i / 12, w = z ? C.fan(M, z) : { p: 1 }; return w ? [dir + k * deg(z), p * w.p] : null; }).filter(Boolean); f.line(l.map(q => sp(...q)), { w: 4, c: BLUE }); };
      if (old && old.w1 && v.ref.M !== v.M) polar(v.ref.M, 1, 0, 0, { c: GRAY, w: 3 }); polar(v.M, 1, 0, 0, { c: RED });
      if (ok) {
        if (s.kind === CROSS) { polar(s.r3.M, s.r3.p, -v.t2, 0, { c: ORANGE }); polar(s.r2.M, s.r2.p, v.t1, 0, { c: BLUE }); } else if (wall) polar(s.r2.M, s.r2.p, v.t1, 0, { c: BLUE }); else { polar(s.r2.M, s.r2.p, v.t1, 1, { c: BLUE }); polar(s.r3.M, s.r3.p, v.t1 + v.t2, -1, { c: ORANGE }); if (s.m && s.m.tl < 0) expand(s.r3.M, s.r3.p, v.t1 + v.t2, 1, max(-s.m.tl, 0.05)); }
        const dot = (q, name, k = 1) => { if (!q || abs(deg(q.dir)) > reachT || q.p > big) return; const p = sp(deg(q.dir), q.p); f.dot(p, { w: 11 }).text(p[0] + k * 22, p[1] - (name === '3, 4' ? 24 : -2), name, { size: 24, halo: true }); };
        dot(s.r2, '2'); if (wall) dot(s.r3, s.r4 ? '3, 4' : '3', s.r4 ? 1.7 : -1); else { dot(s.r3, '3', s.kind === CROSS ? -1 : 1); if (s.up) dot(s.up, '4, 5', -1.8); }
      }
      // the table
      const some = (x, d, u = '') => (x == null ? '–' : fx(x, d) + u), ang = x => some(x == null ? null : deg(x), 1, '°');
      const facts = s => {
        const good = !s.state.startsWith('detached'), r2 = good ? s.r2 : {}, r3 = (good && s.r3) || {};
        if (s.kind === WALL) return [['Pattern', PATTERN[s.state], RED], ['Shock angle β', ang(s.w1 && s.w1.b)], ['Reflected, to the wall', ang(good ? s.leave : null)], ['M_2, M_3', good ? `${fx(r2.M, 2)}, ${some(r3.M, 2)}` : '–'], ['Pressure p_2/p_1', some(r2.p, 3)], ['Pressure p_3/p_1', some(r3.p, 3), BLUE], ['Total p_{0,3}/p_{0,1}', some(r3.p0, 4), ORANGE], ['Stem / inlet height', good && s.mach ? some(s.h, 2) : good ? '0' : '–'], ['M_4 behind the stem', good && s.r4 ? fx(s.r4.M, 2) : '–']];
        const u = s.up || {}, l = s.lo || {}; return [['Pattern', s.state === 'mach' ? (s.kind === CROSS ? 'Mach' : 'none') : PATTERN[s.state], RED], ['M_2, M_3', good ? `${fx(r2.M, 2)}, ${some(r3.M, 2)}` : '–'], ['Direction behind', ang(s.m ? s.m.d : null)], ['Pressure p_4 = p_5', some(u.p, 3), BLUE], ['Mach number M_4', some(u.M, 3)], ['Mach number M_5', some(l.M, 3)], ['Total p_{0,4}/p_{0,1}', some(u.p0, 4), ORANGE], ['Total p_{0,5}/p_{0,1}', some(l.p0, 4), ORANGE], ['Speed ratio V_5/V_4', u.M ? fx(speed(l.M) / speed(u.M), 3) : '–']];
      };
      rows(f, 1130, 452, facts(s), v, old && facts(old));
      // points to drag
      const half = x => Math.round(2 * x) / 2, lim = x => max(2, min(35, half(x)));
      if (ok) {
        const h1 = wall ? [s.xs, s.hs] : s.kind === CROSS ? ends(s, lower(s)).slice(-1)[0] : [s.X2, s.h2]; f.handles = [{ name: 't1', x: h1[0], y: Y(h1[1]), to: (x, y) => lim(deg(atan2(BASE - y, max(20, x - s.X1)))) }];
        if (s.kind === CROSS) { const q = ends(s, upper(s), true).slice(-1)[0]; f.handles.push({ name: 't2', x: q[0], y: Y(q[1]), to: (x, y) => lim(deg(atan2(y - Y(s.H), max(20, x - s.X1)))) }); }
        if (s.kind === MERGE) { const q = ends(s, lower(s)).slice(-1)[0]; f.handles.push({ name: 't2', x: q[0], y: Y(q[1]), to: (x, y) => lim(deg(atan2(Y(s.h2) - y, max(20, x - s.X2))) - v.t1) }); }
      } else f.handles = [{ name: 't1', x: 330 + 330 * cos(s.a), y: BASE - 330 * sin(s.a), to: (x, y) => lim(deg(atan2(BASE - y, max(20, x - 330)))) }];
      // what a tap explains
      const shockTip = (title, M, w, th, i, j, say) => { const m = M * sin(w.b); return { title, tex: tx`\beta=${n(deg(w.b), 1)}^\circ,\qquad M_{n}=M_{${i}}\sin\beta=${n(M, 3)}\sin ${n(deg(w.b), 1)}^\circ=${n(m, 3)}\\ \frac{p_{${j}}}{p_{${i}}}=1+\tfrac{2.8}{2.4}(M_n^2-1)=${n(w.p, 3)},\qquad M_{${j}}=${n(w.M, 3)}`, say }; };
      const first = () => (!s.w1 ? { title: 'Detached shock', tex: tx`\theta_1=${n(v.t1, 1)}^\circ>\theta_{\max}(M_1)=${n(deg(most(v.M)), 1)}^\circ`, say: 'No attached oblique shock turns the flow this much.' } : shockTip(`Incident shock, θ = ${fx(v.t1, 1)}°`, v.M, s.w1, s.a, 1, 2, 'The weak solution of the θ–β–M relation, as at any compression corner.'));
      const limits = () => { const D = detach(v.M), N = neumann(v.M); return { title: 'Which reflection?', tex: tx`\theta_D:\ \theta_1=\theta_{\max}(M_2)\ \Rightarrow\ \theta_D=${n(deg(D), 1)}^\circ${N ? tx`\\ \theta_N:\ p_3=p_1\left[1+\tfrac{2.8}{2.4}(M_1^2-1)\right]\ \Rightarrow\ \theta_N=${n(deg(N), 1)}^\circ` : ''}`, say: N ? 'Above θ_D, detachment, no regular reflection exists. Below θ_N, von Neumann’s condition, no Mach reflection does. In between both are solutions, and the history of the flow decides.'.replace(/θ_D/g, 'the first angle').replace(/θ_N/g, 'the second angle') : 'Above this angle, detachment, no attached shock can turn the flow in region 2 back by θ₁. At this Mach number there is no range with two solutions.' }; };
      const second = () => { if (!s.w2) return first(); if (wall && !s.mach) return shockTip('Reflected shock', s.r2.M, s.w2, s.a, 2, 3, `It turns the flow back by θ₁, parallel to the wall. It makes the angle Φ = β₂ − θ₁ = ${fx(deg(s.leave), 1)}° with the wall, not the angle of the incident shock.`); if (wall) return triplePoint(); return s.kind === CROSS ? shockTip(`Shock from the upper wall, θ = ${fx(v.t2, 1)}°`, v.M, s.w2, s.b, 1, 3, 'The weak solution for the turn of the upper wall.') : shockTip(`Second shock, θ = ${fx(v.t2, 1)}°`, s.r2.M, s.w2, s.b, 2, 3, 'It stands in the slower flow of region 2, already turned by θ₁, so it is steeper than the first shock and catches up with it.'); };
      const triplePoint = () => (s.t ? { title: 'Three shocks at the triple point', tex: tx`\frac{p_2}{p_1}\cdot\frac{p_3}{p_2}=${n(s.w1.p, 3)}\times ${n(s.t.r.p, 3)}=${n(s.r3.p, 3)}=\frac{p_4}{p_1}\\ \theta_1-\theta_{23}=${n(v.t1, 1)}^\circ-${n(deg(s.t.r.th), 1)}^\circ=${n(deg(s.t.phi), 1)}^\circ=\theta_{14}`, say: `Von Neumann’s three-shock theory: the flow through the two oblique shocks and the flow through the stem leave with one pressure and one direction.${s.r3.M < 1 ? ' Here the reflected shock is a strong one, with subsonic flow behind it.' : ''}` } : limits());
      const height = () => (s.h == null ? { title: 'Mach stem', tex: tx`\frac hH=0`, say: 'A regular reflection has no Mach stem.' } : { title: 'Mach stem', tex: tx`\frac hH\approx ${n(s.h, 2)}`, say: 'Read from a table of solutions of the Euler equations, good to about 0.03, for this channel, whose ramp is as long as the inlet is high. Shock relations have no length in them, so they cannot give this height: the end of the ramp sets it.' });
      const choked = () => ({ title: 'A choked channel', tex: tx`\frac{A_{\min}}{A_1}=1-\tan\theta_1=1-\tan ${n(v.t1, 1)}^\circ=${n(1 - tan(s.a), 2)}`, say: 'The stem loses so much total pressure that the narrow part cannot pass the flow. In the Euler solutions the shocks then move upstream and leave the channel, as in a supersonic inlet that unstarts.' });
      const junction = () => (s.m ? { title: 'Behind the crossing', tex: s.kind === CROSS ? tx`\frac{p_4}{p_1}=${n(s.w2.p, 3)}\times ${n(s.m.u.p, 3)}=${n(s.up.p, 3)},\qquad \frac{p_5}{p_1}=${n(s.w1.p, 3)}\times ${n(s.m.l.p, 3)}=${n(s.lo.p, 3)}\\ \text{direction:}\ -${n(v.t2, 1)}^\circ+${n(deg(s.m.tu), 1)}^\circ=${n(v.t1, 1)}^\circ-${n(deg(s.m.tl), 1)}^\circ=${n(deg(s.m.d), 1)}^\circ` : tx`\frac{p_4}{p_1}=${n(s.m.u.p, 3)},\qquad \frac{p_5}{p_1}=${n(s.w1.p, 3)}\times ${n(s.w2.p, 3)}\times ${n(s.m.l.p, 3)}=${n(s.lo.p, 3)}\\ \text{direction:}\ ${n(deg(s.m.d), 2)}^\circ`, say: s.kind === CROSS ? 'Two unknown turns, two conditions: equal pressure and equal direction on both sides of the slip line. On the polars this is the point where the two curves cross.' : `One shock above against two below. A weak ${s.m.tl > 0 ? 'shock' : 'expansion'} runs down from the junction to make the pressures equal.` } : { title: 'No regular solution', tex: tx`p_4=p_5\ \text{and one direction: no solution}`, say: s.kind === CROSS ? 'The two polars of regions 2 and 3 do not meet. A Mach stem joins the two shocks, with a triple point at each end.' : 'The merged shock would have to turn the flow by more than an attached shock can.' });
      const slip = () => { const [u, l] = wall ? [s.r3, s.r4] : [s.up, s.lo], [i, j] = wall ? [3, 4] : [4, 5]; if (!u || !l) return wall ? triplePoint() : junction(); const T = (T0(v.M) / T0(u.M)), t = T0(v.M) / T0(l.M); return { title: 'Slip line', tex: tx`p_${i}=p_${j}=${n(u.p, 3)}\,p_1,\qquad \frac{\rho_${j}}{\rho_${i}}=\frac{T_${i}}{T_${j}}=\frac{${n(T, 3)}\,T_1}{${n(t, 3)}\,T_1}=${n(T / t, 3)}\\ \frac{V_${j}}{V_${i}}=\frac{M_${j}}{M_${i}}\sqrt{\frac{T_${j}}{T_${i}}}=${n(speed(l.M) / speed(u.M), 3)}`, say: 'The two sides have crossed different shocks, so they differ in entropy, density and speed. Pressure and direction are the same.' }; };
      const total = q => ({ title: `Region ${q.i}`, tex: tx`M_${q.i}=${n(q.M, 3)},\qquad \frac{p_${q.i}}{p_1}=${n(q.p, 3)},\qquad \frac{p_{0,${q.i}}}{p_{0,1}}=${n(q.p0, 4)}`, say: `Uniform flow in the direction ${fx(deg(q.dir), 1)}°.${q === s.r4 && wall ? ' These are the values at the triple point; along the stem they change toward those of a normal shock.' : ''}` });
      const wayOut = () => (ok ? { title: 'The end of the ramp', tex: tx`\theta_1+\mu_2=${n(v.t1, 1)}^\circ+\sin^{-1}\frac1{${n(s.w1.M, 3)}}=${n(deg(s.a + C.mu(s.w1.M)), 1)}^\circ`, say: 'The first Mach wave of the expansion where the ramp ends. Behind it the flow is no longer uniform, so the figure stops there.' } : first());
      const table = wall ? [limits, first, second, second, first, second, () => (s.r3 ? { title: 'Total pressure', tex: tx`\frac{p_{0,3}}{p_{0,1}}=${n(s.w1.p0, 4)}\times ${n(s.w2.p0, 4)}=${n(s.r3.p0, 4)}${s.r4 ? tx`,\qquad \frac{p_{0,4}}{p_{0,1}}=${n(s.r4.p0, 4)}` : ''}`, say: 'The product over the shocks that the flow crosses. The flow through a Mach stem loses far more.' } : first()), () => (ok && s.state === 'choked' ? choked() : height()), triplePoint] : [junction, first, junction, junction, junction, junction, slip, slip, slip];
      if (wall && !s.mach) table[8] = height;
      const near = (l, x, y) => { let d = 1e9; for (let i = 1; i < l.length; i++) { const p = pt(l[i - 1]), q = pt(l[i]), L = hypot(q[0] - p[0], q[1] - p[1]) || 1, t = max(0, min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / L / L)); d = min(d, hypot(x - lerp(p[0], q[0], t), y - lerp(p[1], q[1], t))); } return d; };
      f.tip = (x, y) => {
        if (x > 1115 && y > 430 && y < 795) return ok || !wall ? (ok ? table[max(0, min(8, Math.round((y - 452) / 40)))]() : first()) : first(); if (x > 1130 && y < 400) return !ok ? first() : wall ? (s.mach ? triplePoint() : second()) : junction(); if (x > 1060) return null;
        if (y > 510 && y < 815) return !ok ? first() : wall ? (s.state === 'choked' ? choked() : limits()) : x > 600 ? slip() : junction(); if (y > 490 || !ok) return y > 490 ? null : first();
        const l = waves(s), i = l.map(q => near(q[0], x, y)), k = i.indexOf(min(...i)); if (hypot(x - J[0], y - Y(J[1])) < 20) return s.state === 'choked' ? choked() : wall ? (s.mach ? triplePoint() : limits()) : junction();
        if (i[k] < 14) { const t = l[k][1]; if (t === 'slip') return slip(); if (t === 'mach') return wayOut(); if (k === 0) return first(); if (wall) return s.mach && k === 1 ? height() : second(); if (k === 1) return second(); return junction(); }
        const q = at(x, BASE - y); return q ? total(q) : s.state === 'choked' ? choked() : wall && x > s.xs && BASE - y > s.hs && BASE - y < s.H ? wayOut() : null;
      };
      if (ok) f.flow = { inlet: [X0, Y(s.H) + 3, BASE - 3], out: END, at: (x, y) => { const h = BASE - y, q = at(x, h); if (!q) return null; let M = q.M, d = q.dir; if (q === s.r4 && wall) { M = pocket(x, h); d = s.r4.dir * (s.H - h) / max(1, s.H - above(s, x, s.J, s.r4.dir)); } const V = 330 * speed(M); return [V * cos(d), -V * sin(d)]; } };
      terms(f, wall ? 'steady, plane, inviscid, γ = 1.4. Exact shock relations and three-shock theory; stem height from Euler solutions, ramp length = inlet height (longer where the reflection is regular).' : 'steady, plane, inviscid, γ = 1.4, exact shock and Prandtl–Meyer relations. Angles are to scale. A slip line would roll up into vortices.');
      if (!ok) return 'An attached shock does not exist for these values. Lower the turn or raise the Mach number.';
      if (wall) return s.state === 'choked' ? 'The ramp blocks the channel too much: the shocks leave it upstream. Lower the turn.' : s.mach ? `Mach reflection: a stem of about ${fx(100 * s.h, 0)}% of the inlet height stands at the wall.${s.both ? ' A regular reflection is possible here too.' : ''}` : `Regular reflection: the pressure rises to ${fx(s.r3.p, 2)} p₁.${s.both ? ' A Mach reflection is possible here too.' : ''}`;
      return s.m ? `Behind the junction both streams flow at ${fx(deg(s.m.d), 1)}° with ${fx(s.up.p, 2)} p₁, but the lower one is ${abs(speed(s.lo.M) / speed(s.up.M) - 1) < 5e-5 ? 'just as fast' : `${fx(100 * abs(speed(s.lo.M) / speed(s.up.M) - 1), 1)}% ${s.lo.M > s.up.M ? 'faster' : 'slower'}`}.` : s.kind === CROSS ? 'The shocks cannot cross regularly: a Mach stem joins them.' : 'The two shocks cannot merge into one attached shock.';
    }
  });
})();
