(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, rad, deg, range, fx, stream, cut, num, T0, p0, nice, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, tan, sqrt, abs, min, max, hypot, atan2 } = Math;
  /* ---------- supersonic flow over a wall with two corners ---------- */
  /* Exact oblique-shock and Prandtl-Meyer relations; angles from the oncoming flow, positive up, so a positive turn compresses.
     The flow is known up to the point where the waves of the two corners meet: the figure stops at the streamline through it. */
  const X1 = 300, SIDE = 330, FAR = 1040, LEFT = 60, TOP = 55;
  const cases = {};
  function bend(M, th) {               // one corner: { kind, M, p, p0, b } or, for a fan, { rays: [{ M, dir, a }] }; a = angle from the flow ahead
    if (abs(th) < 1e-9) return { kind: 'none', M, p: 1, p0: 1, first: C.mu(M), last: C.mu(M) };
    if (M <= 1) return { kind: 'subsonic' };
    if (th > 0) { const w = C.shock(M, th); return w ? { kind: 'shock', ...w, first: w.b, last: w.b } : { kind: 'detached' }; }
    const w = C.fan(M, -th); if (!w) return { kind: 'vacuum' }; const n0 = C.nu(M);
    const rays = range(17, i => { const m = M + (w.M - M) * i / 16, dir = n0 - C.nu(m); return { M: m, dir, a: dir + C.mu(m) }; });
    return { kind: 'fan', ...w, rays, first: rays[0].a, last: rays[16].a };
  }
  function solved(v) {
    const key = [v.M, v.t1, v.t2].join('|'); if (cases[key]) return cases[key];
    const a = rad(v.t1), b = rad(v.t2), w1 = bend(v.M, a), ok1 = w1.M != null, w2 = ok1 ? bend(w1.M, b) : null, ok2 = !!w2 && w2.M != null, old = Object.keys(cases); if (old.length > 60) delete cases[old[0]];
    return (cases[key] = { a, b, w1, w2, ok1, ok2, M2: ok1 ? w1.M : null, M3: ok2 ? w2.M : null, p2: ok1 ? w1.p : null, p3: ok2 ? w1.p * w2.p : null, left: ok2 ? w1.p0 * w2.p0 : null });
  }
  const PLOT = { 'Wall pressure p/p₁': ['Pressure along the wall, p/p_1', s => [1, s.p2, s.p3]], 'Mach number': ['Mach number along the wall', (s, v) => [v.M, s.M2, s.M3]], 'Total pressure p₀/p₀,₁': ['Total pressure along the wall, p_0/p_{0,1}', s => [1, s.ok1 ? s.w1.p0 : null, s.left]] };
  Play.add({
    id: 'oblique-shocks-expansion-fans', name: 'Oblique shocks and expansion fans',
    params: [num('M', 'Mach number M₁', 2.5, 1.1, 5, 0.05), num('t1', 'First turn θ₁, degrees (up is +)', 10, -30, 35, 0.5), num('t2', 'Second turn θ₂, degrees', 0, -25, 25, 0.5), { name: 'plot', label: 'Plot along the wall', v: 'Wall pressure p/p₁', of: Object.keys(PLOT) }],
    play: {
      about: 'Bend the wall at two corners, by the controls or by dragging the round handles. A turn into the flow makes an oblique shock, a turn away from it an expansion fan.',
      runs: [
        { name: 'Sweep the first turn', path: v => [{ set: { t1: -25, t2: 0 }, s: 1 }, { set: { t1: Math.floor(2 * deg(C.turn(v.M, C.betaMax(v.M)))) / 2 }, s: 7 }, { set: { t1: v.t1, t2: v.t2 }, s: 1.5 }] },
        { name: 'Raise the Mach number', path: v => [{ set: { M: 1.6 }, s: 1 }, { set: { M: 5 }, s: 6 }, { set: { M: v.M }, s: 1.5 }] }
      ],
      steps: [
        { name: 'A faster flow', ask: 'The wall turns up by 10°. The Mach number rises from 2 to 4. What does the shock angle β do?', pick: ['It grows', 'It stays', 'It falls'], right: 2, from: { M: 2, t1: 10, t2: 0 }, set: { M: 4, t1: 10, t2: 0 }, vs: true, then: 'It falls, from 39.3° to 22.2°: the shock lies closer to the wall. It is still the stronger shock, because the normal Mach number M₁ sin β rises from 1.27 to 1.51.' },
        { name: 'One corner or two', ask: 'At M₁ = 2.5 we turn the flow by 20°: once in a single corner, once in two corners of 10°. Which way loses less total pressure?', pick: ['One corner', 'Two corners', 'Both the same'], right: 1, from: { M: 2.5, t1: 20, t2: 0 }, set: { M: 2.5, t1: 10, t2: 10 }, vs: true, then: 'Two corners: 4.0% is lost instead of 14.5%, for nearly the same final pressure. The loss grows with the third power of a weak shock’s strength, so supersonic inlets use several weak shocks.' },
        { name: 'Too large a turn', ask: 'At M₁ = 2 the wall turns up by 25°. Does an attached oblique shock turn the flow?', pick: ['Yes', 'No'], right: 1, from: { M: 2, t1: 15, t2: 0 }, set: { M: 2, t1: 25, t2: 0 }, then: 'No. At M₁ = 2 the largest turn through an attached shock is 23.0°. Beyond it a curved shock stands ahead of the corner. The curve at the upper right does not reach 25°.' },
        { name: 'A turn away', ask: 'At M₁ = 2 the wall turns down by 15°. What happens to the total pressure?', pick: ['It falls', 'It stays', 'It rises'], right: 1, from: { M: 2, t1: 0, t2: 0, plot: 'Total pressure p₀/p₀,₁' }, set: { M: 2, t1: -15, t2: 0, plot: 'Total pressure p₀/p₀,₁' }, then: 'It stays. The fan is a continuous, isentropic expansion: M rises to 2.60 and the static pressure falls to 0.39 p₁, but nothing is lost.' },
        { name: 'Up and down again', ask: 'At M₁ = 2.5 the wall turns up by 10° and then down by 10°, so the flow is parallel to the oncoming flow again. Does it come back to M₁ = 2.5?', pick: ['Yes, exactly', 'No, a little slower', 'No, faster'], right: 1, from: { M: 2.5, t1: 10, t2: 0, plot: 'Mach number' }, set: { M: 2.5, t1: 10, t2: -10, plot: 'Mach number' }, then: 'A little slower, M₃ = 2.48. The shock has cost 2.4% of the total pressure, which the isentropic fan cannot give back. The static pressure is back at p₁ to within 0.3%.' }
      ],
      lesson: [
        { say: 'A flat wall. A supersonic flow cannot feel what lies ahead, and here nothing disturbs it. The dashed line is a Mach wave, at the angle μ = arcsin(1/M).', set: { M: 2.5, t1: 0, t2: 0, plot: 'Wall pressure p/p₁' } },
        { say: 'Turn the wall up by 10°, into the flow. An oblique shock forms at the corner: the pressure jumps to 1.86 p₁ and the Mach number drops to 2.09.', set: { M: 2.5, t1: 10, t2: 0, plot: 'Wall pressure p/p₁' } },
        { say: 'At the upper right is the θ–β curve for this Mach number. For each turn it has a weak solution, solid, and a strong one, dashed. The flow over a wall takes the weak one. Now the turn is 25°, not far from the largest.', set: { M: 2.5, t1: 25, t2: 0, plot: 'Wall pressure p/p₁' } },
        { say: 'Turn the wall down by 20° instead, away from the flow. A fan of Mach waves spreads from the corner. Through it the flow speeds up smoothly and its pressure falls.', set: { M: 2.5, t1: -20, t2: 0, plot: 'Wall pressure p/p₁' } },
        { say: 'Two corners up: the second shock is steeper than the first, so the two meet above the wall. The figure stops at the streamline through that point, because the flow above it needs more than these relations.', set: { M: 2.5, t1: 10, t2: 10, plot: 'Wall pressure p/p₁' } },
        { say: 'Up and then down: a shock, then a fan. This is the upper side of a diamond airfoil: high pressure on its front face, low pressure on its rear face, and so wave drag.', set: { M: 2.5, t1: 10, t2: -20, plot: 'Wall pressure p/p₁' } }
      ]
    },
    make(f, v) {
      const s = solved(v), { a, b, w1, w2 } = s, old = v.ref && solved(v.ref);
      // the wall, from the left end over the two corners to the right, moved up when it falls far
      const shape = s => { const x2 = X1 + SIDE * cos(s.a), h2 = SIDE * sin(s.a), t = tan(s.a + s.b); let x3 = FAR, h3 = h2 + t * (x3 - x2); if (h3 < -285) { h3 = min(h2, -285); x3 = x2 + (h3 - h2) / t; } if (h3 > 350) { h3 = max(h2, 350); x3 = x2 + (h3 - h2) / t; } return { x2, h2, x3, h3 }; }, g = shape(s), Y = 440 - max(0, -min(0, g.h2, g.h3)), P = (x, h) => [x, Y - h], roof = Y - TOP;
      const C2 = [g.x2, Y - g.h2], floor = x => (x < X1 ? 0 : x < g.x2 ? tan(a) * (x - X1) : g.h2 + tan(a + b) * (x - g.x2));
      // the state at a point: { M, dir }
      const inFan = (w, q) => { const i = w.rays.findIndex(r => r.a <= q); if (i < 1) return w.rays[i < 0 ? 16 : 0]; const [p, r] = [w.rays[i - 1], w.rays[i]], t = (q - p.a) / (r.a - p.a); return { M: p.M + (r.M - p.M) * t, dir: p.dir + (r.dir - p.dir) * t }; };
      const at = (x, y) => {
        const q1 = atan2(Y - y, x - X1); if (w1.kind === 'none' ? x < X1 : x < X1 || q1 > w1.first) return { M: v.M, dir: 0 }; if (!s.ok1) return null;
        if (w1.kind === 'fan' && q1 > w1.last) return inFan(w1, q1);
        const q2 = atan2(C2[1] - y, x - C2[0]) - a; if (x < C2[0] || !w2 || w2.kind === 'none' || q2 > w2.first) return x > C2[0] && !s.ok2 && w2.kind !== 'none' ? null : { M: s.M2, dir: a };
        if (!s.ok2) return null; if (w2.kind === 'fan' && q2 > w2.last) { const q = inFan(w2, q2); return { M: q.M, dir: a + q.dir }; } return { M: s.M3, dir: a + b };
      };
      const vel = (x, y) => { const q = at(x, y); return q ? [cos(q.dir), -sin(q.dir)] : [1, 0]; };
      // where the last wave of the first corner meets the first wave of the second, and the streamline through that point
      let lid = null; const live = s.ok1 && s.ok2 && w1.kind !== 'none' && w2.kind !== 'none';
      if (live) { const p = w1.last, q = a + w2.first, D = sin(q - p); if (D > 1e-6) { const l = ((g.x2 - X1) * sin(q) - g.h2 * cos(q)) / D * 0.985, m = [X1 + l * cos(p), Y - l * sin(p)]; if (l > 0 && m[1] > TOP - 200 && m[0] < FAR + 300) { const back = stream((x, y) => vel(x, y).map(z => -z), m, z => z[0] < LEFT, 6), h = Y - back[back.length - 1][1]; lid = stream(vel, P(LEFT, h), z => z[0] > FAR, 6); if (lid.every(z => z[1] < TOP)) lid = null; } } }
      const ceil = x => { let y = TOP; if (lid) { const i = lid.findIndex(z => z[0] >= x), z = i < 0 ? lid[lid.length - 1] : lid[i]; y = max(TOP, z[1]); } return y; }, inside = (x, y) => y >= ceil(x) - 1 && y < Y - floor(x) && x <= g.x3 + (floor(FAR) > 0 ? 0 : FAR);
      const ray = (o, q) => { let l = 0; while (l < 1400) { const x = o[0] + l * cos(q), y = o[1] - l * sin(q); if (x > FAR || x < LEFT || y < ceil(x)) break; l += 4; } return [o, [o[0] + l * cos(q), o[1] - l * sin(q)]]; };
      const stop = !s.ok1 ? X1 : !s.ok2 && w2.kind !== 'none' ? g.x2 : FAR, tall = Y - max(TOP, lid ? lid[0][1] : TOP);
      if (s.ok1) range(7, i => Y - tall * (i + 0.6) / 7.2).forEach(y => { const l = stream(vel, [LEFT, y], z => z[0] > stop, 8, (x, q) => q < TOP || q > Y - floor(x)); f.line(cut(l.filter(z => z[1] >= TOP), 2), { w: 2, c: GREEN }); });
      const draw = (w, o, turn) => { if (w.kind === 'shock') f.line(ray(o, turn + w.b), { c: RED, w: 6 }); else if (w.kind === 'fan') w.rays.filter((r, i) => i % 4 === 0).forEach(r => f.line(ray(o, turn + r.a), { c: BLUE, w: 2.5 })); };
      if (lid) { const l = lid.filter(z => z[1] >= TOP); f.line(cut(l, 3), { c: GRAY, w: 2.5, dash: 'dash' }).text(FAR, 26, 'Above the dashed line the two waves have met: not computed', { at: 1, size: 22, c: GRAY }); }
      if (w1.kind === 'none' && w2 && w2.kind === 'none') f.line(ray([X1, Y], C.mu(v.M)), { c: GRAY, w: 3, dash: 'dash' }).arc([X1, Y], 90, 0, C.mu(v.M)).text(X1 + 118, Y - 26, `μ = ${fx(deg(C.mu(v.M)), 1)}°`, { at: 0, size: 24 });
      draw(w1, [X1, Y], 0); if (w2) draw(w2, C2, a);
      if (old && (old.a !== a || old.b !== b)) { const o = shape(old); f.line([P(X1, 0), P(o.x2, o.h2), P(o.x3, o.h3)], OLD); }
      f.wall([LEFT, Y], [X1, Y]).wall([X1, Y], C2).wall(C2, P(g.x3, g.h3));
      if (!s.ok1) f.text(FAR, 24, w1.kind === 'detached' ? `The shock is detached: at M_1 = ${fx(v.M, 2)} the largest turn is ${fx(deg(C.turn(v.M, C.betaMax(v.M))), 1)}°.` : 'The flow cannot turn so far.', { size: 24, c: RED, at: 1 });
      else if (!s.ok2 && w2.kind !== 'none') f.text(FAR, 24, w2.kind === 'detached' ? `The second shock is detached: at M_2 = ${fx(s.M2, 2)} the largest turn is ${fx(deg(C.turn(s.M2, C.betaMax(s.M2))), 1)}°.` : w2.kind === 'subsonic' ? 'M_2 < 1: the second corner is not computed.' : 'The flow cannot turn so far.', { size: 24, c: RED, at: 1 });
      f.arrow([LEFT, 24], [LEFT + 70, 24], { c: GREEN }).text(LEFT + 84, 24, `M_1 = ${fx(v.M, 2)}`, { at: 0, size: 26, c: GREEN });
      const flat = (o, q, w) => { if (w.kind === 'shock') { f.arc(o, 78, q, q + w.b, { c: RED }); f.text(o[0] + 104 * cos(q + w.b / 2), o[1] - 104 * sin(q + w.b / 2), 'β', { c: RED, size: 26 }); } }; flat([X1, Y], 0, w1); if (w2 && s.ok2) flat(C2, a, w2);
      // along the wall
      const [name, take] = PLOT[v.plot], vals = take(s, v), was = old && take(old, v.ref), real = [...vals, ...(was || [])].filter(z => z != null), total = v.plot.startsWith('Total'), top = total ? 1 : f.reach(0, max(...real) * 1.1), st = total ? 0.25 : nice(top / 4), y0 = 545, h0 = 225;
      const Q = f.axes({ x: LEFT + 30, y: y0, w: FAR - LEFT - 30, h: h0, xr: [LEFT + 30, FAR], yr: [0, top], yt: range(Math.floor(top / st + 1e-6) + 1, i => i * st), dy: st < 0.1 || total ? 2 : st < 1 ? 1 : 0, xl: '', yl: '' }); f.text(LEFT + 46, y0 - 28, name, { at: 0, size: 26, c: BLUE });
      const wallLine = (z, x2, o) => { const l = [Q(LEFT + 30, z[0]), Q(X1, z[0])]; if (z[1] != null) { l.push(Q(X1, z[1]), Q(x2, z[1])); if (z[2] != null) l.push(Q(x2, z[2]), Q(FAR, z[2])); } f.line(l, o); };
      if (was) wallLine(was, shape(old).x2, OLD); wallLine(vals, g.x2, { c: BLUE });
      f.text((LEFT + X1) / 2 + 15, y0 + h0 + 28, 'Region 1', { size: 24 }).text((X1 + g.x2) / 2, y0 + h0 + 28, 'Region 2', { size: 24 }).text((g.x2 + FAR) / 2, y0 + h0 + 28, 'Region 3', { size: 24 });
      // the theta-beta curve, or the Prandtl-Meyer function
      const box = { x: 1190, y: 90, w: 320, h: 215 }, up = v.t1 >= 0; let R;
      if (up) {
        R = f.axes({ ...box, xr: [0, 45], yr: [0, 90], xt: [0, 15, 30, 45], yt: [0, 30, 60, 90], dx: 0, dy: 0, xl: '', yl: '' }); f.text(1190, 34, `Shock angle β at M_1 = ${fx(v.M, 2)}, degrees`, { at: 0, size: 26 }).text(1510, 366, 'θ, degrees', { at: 1, size: 26 });
        const arm = (M, o) => { const m = C.mu(M), bm = C.betaMax(M), go = (p, q) => range(41, i => { const z = p + (q - p) * i / 40; return R(max(0, deg(C.turn(M, z))), deg(z)); }); f.line(go(m, bm), o).line(go(bm, Math.PI / 2 - 1e-9), { ...o, w: 3, dash: 'dash' }); };
        if (old && v.ref.M !== v.M) arm(v.ref.M, { c: GRAY, w: 3 }); arm(v.M, { c: RED }); f.line([R(v.t1, 0), R(v.t1, 90)], { w: 2, dash: 'dash', c: ORANGE }); if (s.ok1) f.dot(R(v.t1, deg(w1.first)), { c: ORANGE, w: 12 });
      } else {
        const big = max(3, Math.ceil(s.M2 || 6) + 1); R = f.axes({ ...box, xr: [1, big], yr: [0, 130], xt: range(big, i => i + 1).filter((z, i) => big < 8 || i % 2 === 0), yt: [0, 30, 60, 90, 120], dx: 0, dy: 0, xl: '', yl: '' }); f.text(1190, 34, 'Prandtl–Meyer function ν, degrees', { at: 0, size: 26 }).text(1510, 366, 'M', { at: 1, size: 26 });
        f.line(range(61, i => { const m = 1 + (big - 1) * (i / 60) ** 1.5; return R(m, deg(C.nu(m))); }), { c: BLUE });
        if (s.ok1) { const p = R(v.M, deg(C.nu(v.M))), q = R(s.M2, deg(C.nu(s.M2))); f.line([p, [p[0], q[1]], q], { w: 2, dash: 'dash', c: ORANGE }).dot(p, { c: ORANGE, w: 12 }).dot(q, { c: ORANGE, w: 12 }); }
      }
      const told = w => (!w ? ['–'] : w.kind === 'none' ? ['none'] : w.kind === 'shock' ? [`shock, ${fx(deg(w.b), 1)}°`, RED] : w.kind === 'fan' ? ['fan', BLUE] : ['–', RED]), some = (x, d) => (x == null ? '–' : fx(x, d));
      const facts = (s, v) => [['Mach number M_2', some(s.M2, 3)], ['Mach number M_3', some(s.M3, 3)], ['First wave', ...told(s.w1)], ['Second wave', ...told(s.w2)], ['Pressure p_2/p_1', some(s.p2, 3)], ['Pressure p_3/p_1', some(s.p3, 3), BLUE], ['Total p_{0,3}/p_{0,1}', some(s.left, 4), ORANGE], ['Largest θ_1, attached', `${fx(deg(C.turn(v.M, C.betaMax(v.M))), 1)}°`]];
      rows(f, 1130, 440, facts(s, v), v, old && facts(old, v.ref));
      // points to drag
      const half = x => Math.round(2 * x) / 2, end = P(g.x3, g.h3);
      f.handles = [{ name: 't1', x: C2[0], y: C2[1], to: (x, y) => max(-30, min(35, half(deg(atan2(Y - y, max(20, x - X1)))))) }, { name: 't2', x: end[0], y: end[1], to: (x, y) => max(-25, min(25, half(deg(atan2(C2[1] - y, max(20, x - C2[0]))) - v.t1))) }];
      // what a tap explains
      const corner = (w, M, th, i) => {
        const j = i + 1, t = abs(th); if (!w || w.kind === 'none') return { title: 'No turn, no wave', tex: tx`\mu=\sin^{-1}\frac1M=${n(deg(C.mu(max(1, M))), 1)}^\circ`, say: 'The wall is straight here. A small disturbance would travel along a Mach wave at the angle μ.' };
        if (w.kind === 'shock') { const m = M * sin(w.b); return { title: `Oblique shock, θ = ${fx(t, 1)}°`, tex: tx`\tan\theta=2\cot\beta\,\frac{M_{${i}}^2\sin^2\beta-1}{M_{${i}}^2(1.4+\cos2\beta)+2}\ \Rightarrow\ \beta=${n(deg(w.b), 1)}^\circ\\ M_{n,${i}}=M_{${i}}\sin\beta=${n(m, 3)},\qquad \frac{p_{${j}}}{p_{${i}}}=1+\tfrac{2.8}{2.4}(M_{n,${i}}^2-1)=${n(w.p, 3)}\\ M_{${j}}=\frac{M_{n,${j}}}{\sin(\beta-\theta)}=\frac{${n(C.mShock(m), 3)}}{\sin ${n(deg(w.b) - t, 1)}^\circ}=${n(w.M, 3)}`, say: 'The weak solution. Only the velocity normal to the shock changes, so the normal-shock relations hold for Mₙ.' }; }
        if (w.kind === 'fan') return { title: `Expansion fan, turn of ${fx(t, 1)}°`, tex: tx`\nu(M_{${j}})=\nu(M_{${i}})+${n(t, 1)}^\circ=${n(deg(C.nu(M)), 2)}^\circ+${n(t, 1)}^\circ\ \Rightarrow\ M_{${j}}=${n(w.M, 3)}\\ \frac{p_{${j}}}{p_{${i}}}=\left(\frac{1+0.2M_{${i}}^2}{1+0.2M_{${j}}^2}\right)^{3.5}=${n(w.p, 3)}`, say: 'Each Mach wave of the fan turns the flow a little and speeds it up. The expansion is isentropic, so the total pressure stays.' };
        if (w.kind === 'detached') return { title: 'Detached shock', tex: tx`\theta=${n(t, 1)}^\circ>\theta_{\max}(M_{${i}}=${n(M, 2)})=${n(deg(C.turn(M, C.betaMax(M))), 1)}^\circ`, say: 'No attached oblique shock turns the flow this much. A curved shock stands ahead of the corner, with subsonic flow behind it.' };
        return { title: 'Not computed', tex: tx`M_{${i}}=${n(M, 2)}`, say: w.kind === 'subsonic' ? 'The flow is subsonic behind the first shock, so the corner acts upstream and no straight wave starts there.' : 'The turn is larger than an expansion to zero pressure allows.' };
      };
      const t1 = () => corner(w1, v.M, v.t1, 1), t2 = () => (s.ok1 ? corner(w2, s.M2, v.t2, 2) : t1());
      const loss = () => (s.left == null ? t2() : { title: 'Total pressure', tex: tx`\frac{p_{0,3}}{p_{0,1}}=\frac{p_{0,2}}{p_{0,1}}\cdot\frac{p_{0,3}}{p_{0,2}}=${n(w1.p0, 4)}\times ${n(w2.p0, 4)}=${n(s.left, 4)}`, say: 'Only shocks lower the total pressure. A fan has the ratio 1.' });
      const press = () => (s.p3 == null ? t2() : { title: 'Pressure in region 3', tex: tx`\frac{p_3}{p_1}=\frac{p_2}{p_1}\cdot\frac{p_3}{p_2}=${n(w1.p, 3)}\times ${n(w2.p, 3)}=${n(s.p3, 3)}`, say: 'The product of the ratios across the two waves.' });
      const most = () => ({ title: 'The largest turn', tex: tx`\sin^2\beta_{\max}=\frac{0.6M_1^2-1+\sqrt{2.4\left(1+0.2M_1^2+0.15M_1^4\right)}}{1.4M_1^2}\\ \beta_{\max}=${n(deg(C.betaMax(v.M)), 1)}^\circ\ \Rightarrow\ \theta_{\max}=${n(deg(C.turn(v.M, C.betaMax(v.M))), 1)}^\circ`, say: 'The turning point of the θ–β curve. A larger turn detaches the shock.' });
      const state = (M, i) => ({ title: `Region ${i}`, tex: tx`M_{${i}}=${n(M, 3)},\qquad \frac{p}{p_{0,${i}}}=\frac{1}{(1+0.2M_{${i}}^2)^{3.5}}=${n(1 / p0(M), 4)},\qquad \mu=${M > 1 ? n(deg(C.mu(M)), 1) + '^\\circ' : '-'}`, say: 'Uniform flow, parallel to the wall below it.' }), table = [t1, t2, t1, t2, t1, press, loss, most];
      f.tip = (x, y) => {
        if (x > 1115 && y > 415 && y < 765) return table[max(0, min(7, Math.round((y - 440) / 40)))](); if (x > 1150 && y < 390) return up && s.ok1 && w1.kind === 'none' ? most() : t1(); if (x > 1110) return null;
        if (y > 500 && y < 800) return v.plot.startsWith('Total') ? loss() : x < X1 + 12 ? state(v.M, 1) : x < g.x2 ? t1() : t2();
        if (y > 500 || !inside(x, y)) return null; const o = (c, q, w) => { if (!w || !w.first || w.kind === 'none') return false; const z = atan2(c[1] - y, x - c[0]) - q, r = hypot(x - c[0], y - c[1]); return x > c[0] - 10 && z < w.first + 14 / max(r, 30) && z > w.last - 14 / max(r, 30); };
        if (o([X1, Y], 0, w1)) return t1(); if (o(C2, a, w2)) return t2(); const q = at(x, y); if (!q) return s.ok1 ? t2() : t1(); return x < X1 || (w1.kind !== 'none' && atan2(Y - y, x - X1) > w1.first) ? state(v.M, 1) : q.M === s.M2 && q.dir === a ? state(s.M2, 2) : state(s.M3, 3);
      };
      const speed = M => 330 * M / sqrt(T0(M)); if (s.ok1) f.flow = { inlet: [LEFT, max(TOP, lid ? lid[0][1] : TOP) + 2, Y - 3], out: min(stop, FAR), at: (x, y) => { if (!inside(x, y)) return null; const q = at(x, y); return q ? [speed(q.M) * cos(q.dir), -speed(q.M) * sin(q.dir)] : null; } };
      terms(f, 'steady, plane, inviscid, γ = 1.4, exact shock and Prandtl–Meyer relations. Angles are drawn to scale. No boundary layer.');
      return s.ok1 && s.ok2 ? `M₁ = ${fx(v.M, 2)} becomes ${fx(s.M2, 2)}${v.t2 ? ` and then ${fx(s.M3, 2)}` : ''}; the final pressure is ${fx(s.p3, 2)} p₁, and ${s.left > 0.99995 ? 'no total pressure is lost' : `${fx(100 * (1 - s.left), 1)}% of the total pressure is lost`}.` : 'An attached solution does not exist for these values. Lower the turn or raise the Mach number.';
    }
  });
})();
