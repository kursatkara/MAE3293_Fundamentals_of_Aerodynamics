(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, G, rad, deg, range, fx, stream, cut, num, T0, p0, nice, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, tan, sqrt, abs, min, max, hypot, atan2, PI } = Math;
  /* ---------- a cone and a wedge of the same half-angle in one supersonic stream ---------- */
  /* One axis: the upper half is a plane through the axis of the cone, solved by the Taylor-Maccoll equation (shared/conical.js),
     the lower half is the wedge, solved by the theta-beta-M relation. Angles are measured from the axis, away from it on either side. */
  const X = 300, Y = 275, HALF = 215, LEFT = 60, FAR = 1040;
  const cases = {};
  function solved(v) {                 // { t, most: { cone, wedge }, cone, wedge }, each { b, M2, p2, turn, Mc, pc, p0, at(q) } or null when the shock is detached
    const key = v.M + '|' + v.t; if (cases[key]) return cases[key]; const old = Object.keys(cases); if (old.length > 60) delete cases[old[0]];
    const t = rad(v.t), c = coneShock(v.M, t, G, false, true), w = C.shock(v.M, t), free = { M: v.M, p: 1, dir: 0 };
    const cone = c.type === 'cone' ? { b: c.beta, M2: c.shock.M2, p2: c.shock.p21, turn: c.shock.theta, Mc: c.Mc, pc: c.pc1, p0: c.p0r, all: c } : null, wedge = w ? { b: w.b, M2: w.M, p2: w.p, turn: t, Mc: w.M, pc: w.p, p0: w.p0 } : null;
    // the state on the ray q: { M, p, dir }, with the velocity in parts of the maximum speed for the cone
    if (cone) cone.at = q => { if (q > cone.b) return free; const [a, b] = coneAt(c, max(t, q)), M = MofV(hypot(a, b), G); return { M, p: cone.p2 * (p0(cone.M2) / p0(M)), dir: max(t, q) + atan2(b, a), a, b }; };
    if (wedge) wedge.at = q => (q > wedge.b ? free : { M: wedge.M2, p: wedge.p2, dir: t });
    return (cases[key] = { t, cone, wedge, most: { cone: c.max.cone, coneB: c.max.beta, wedge: C.turn(v.M, C.betaMax(v.M)) } });
  }
  const PLOT = { 'Pressure p/p₁': ['Pressure p/p_1 on each ray', q => q.p], 'Mach number': ['Mach number on each ray', q => q.M], 'Flow direction, degrees': ['Flow direction on each ray, degrees', q => deg(q.dir)] };
  Play.add({
    id: 'cones-and-wedges', name: 'Cones and wedges', theory: { solved },
    params: [num('M', 'Mach number M₁', 2, 1.2, 6, 0.05), num('t', 'Half-angle of cone and wedge, degrees', 20, 2, 55, 0.5), { name: 'plot', label: 'Plot against the ray angle', v: 'Pressure p/p₁', of: Object.keys(PLOT) }],
    play: {
      about: 'A cone in the upper half and a wedge in the lower half, with the same half-angle in the same stream. Change the angle by the control or by dragging the round handle.',
      runs: [
        { name: 'Sweep the angle', path: v => [{ set: { t: 2 }, s: 1 }, { set: { t: Math.floor(2 * deg(solved(v).most.cone)) / 2 }, s: 8 }, { set: { t: v.t }, s: 1.5 }] },
        { name: 'Raise the Mach number', path: v => [{ set: { M: 1.6 }, s: 1 }, { set: { M: 6 }, s: 7 }, { set: { M: v.M }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Which shock is stronger', ask: 'A cone and a wedge, both with a half-angle of 10°, fly at Mach 2. The wedge has its shock at 39.3°. Where is the shock of a cone?', pick: ['At a smaller angle', 'At the same angle', 'At a larger angle'], right: 0, from: { M: 2, t: 2, plot: 'Pressure p/p₁' }, set: { M: 2, t: 10, plot: 'Pressure p/p₁' }, then: 'At 31.2°, only a little above the Mach angle of 30°. The flow can spread around the cone in three dimensions, so it is disturbed less. The surface pressure is 1.29 p₁ on the cone and 1.71 p₁ on the wedge.' },
        { name: 'After the shock', ask: 'Behind the shock of the wedge the pressure is uniform. What does the pressure do between the shock of a 20° cone and its surface?', pick: ['It falls', 'It stays', 'It rises'], right: 2, from: { M: 2, t: 10, plot: 'Pressure p/p₁' }, set: { M: 2, t: 20, plot: 'Pressure p/p₁' }, then: 'It rises, from 1.59 p₁ just behind the shock to 1.91 p₁ on the surface. This second part of the compression is smooth and isentropic.' },
        { name: 'The turn at the shock', ask: 'The surface of the cone is at 20°. Through what angle does the shock itself turn the flow at Mach 2?', pick: ['Less than 20°', '20°', 'More than 20°'], right: 0, from: { M: 2, t: 20, plot: 'Pressure p/p₁' }, set: { M: 2, t: 20, plot: 'Flow direction, degrees' }, then: 'Only 8.6°. The streamlines go on bending behind the shock and approach the direction of the surface, 20°. The wedge does all of its turning at the shock.' },
        { name: 'A blunter body', ask: 'At Mach 2 the half-angle grows to 30°. Which shock is still attached?', pick: ['Both', 'Only that of the cone', 'Neither'], right: 1, from: { M: 2, t: 20, plot: 'Pressure p/p₁' }, set: { M: 2, t: 30, plot: 'Pressure p/p₁' }, then: 'Only that of the cone. At Mach 2 the shock of a wedge detaches beyond 23.0°, that of a cone beyond 40.7°.' },
        { name: 'A faster flow', ask: 'The Mach number rises from 2 to 4 for the 20° cone. What happens to the shock angle and to the surface pressure ratio?', pick: ['Both rise', 'The angle falls, the pressure rises', 'Both fall'], right: 1, from: { M: 2, t: 20, plot: 'Pressure p/p₁' }, set: { M: 4, t: 20, plot: 'Pressure p/p₁' }, vs: true, then: 'The angle falls from 37.8° to 26.5°, while the surface pressure rises from 1.91 to 4.01 p₁. The shock lies closer to the cone and is stronger, since M₁ sin β rises from 1.23 to 1.78.' }
      ],
      lesson: [
        { say: 'One axis, two bodies. Above it is a cone, cut through its axis; below it is a wedge, which extends unchanged out of the page. Both have a half-angle of 20°, and the stream has Mach 2.', set: { M: 2, t: 20, plot: 'Pressure p/p₁' } },
        { say: 'Begin with a slender body of 5°. The shock of the cone is at 30.1°, hardly different from a Mach wave at 30°. The wedge has its shock at 34.3°.', set: { M: 2, t: 5, plot: 'Pressure p/p₁' } },
        { say: 'At 20°, look at the streamlines. Behind the shock of the wedge they are straight. Over the cone they keep bending, because the flow has more and more room around the axis and the gap to the surface must close.', set: { M: 2, t: 20, plot: 'Flow direction, degrees' } },
        { say: 'The thin gray lines are rays from the vertex. In this conical flow the Mach number, the pressure and the flow direction are the same all along a ray, so one angle is enough to describe it. That turns the equations of motion into one ordinary differential equation, solved by Taylor and Maccoll in 1933.', set: { M: 2, t: 20, plot: 'Mach number' } },
        { say: 'At 30° the shock of the wedge is detached, and its half is left empty. The cone still has an attached shock, at 48.1°.', set: { M: 2, t: 30, plot: 'Pressure p/p₁' } },
        { say: 'Near its own limit of 40.7° the cone has subsonic flow at the surface: Mach 0.81 at 40°. Beyond the limit the shock of the cone detaches too.', set: { M: 2, t: 40, plot: 'Mach number' } }
      ]
    },
    make(f, v) {
      const s = solved(v), { t, cone, wedge, most } = s, old = v.ref && solved(v.ref), side = up => (up ? cone : wedge), P = (l, q) => [X + l * cos(q), Y - l * sin(q)];
      const far = q => min((FAR - X) / max(1e-9, cos(q)), HALF / max(1e-9, abs(sin(q)))), whole = q => { const l = far(q), e = P(l, q); return e[0] < FAR - 1 ? [P(0, 0), e, [FAR, e[1]]] : [P(0, 0), e]; };
      // the bodies, cut off at the edge of the drawing
      f.line([...whole(t), [FAR, Y]], { ...BODY, w: 0 }).line([...whole(-t), [FAR, Y]], { ...BODY, w: 0 });
      // velocity direction at a point; null inside a body and behind a detached shock
      const at = (x, y) => { const up = y <= Y, b = side(up), q = atan2(abs(Y - y), x - X); if (x < X && b) return { M: v.M, dir: 0, p: 1, free: true }; if (!b) return x < X - 60 ? { M: v.M, dir: 0, p: 1, free: true } : null; if (q < t - 1e-6) return null; return q > b.b ? { M: v.M, dir: 0, p: 1, free: true } : b.at(q); };
      const vel = (x, y) => { const z = at(x, y); return z ? [cos(z.dir), (y <= Y ? -1 : 1) * sin(z.dir)] : [1, 0]; };
      for (const up of [true, false]) {
        const b = side(up), k = up ? 1 : -1; if (!b) f.text(FAR - 20, Y - k * 66, `Shock detached: the largest half-angle is ${fx(deg(up ? most.cone : most.wedge), 1)}°`, { at: 1, size: 24, c: RED });
        range(5, i => (i + 0.6) * HALF / 5.1).forEach(h => { const l = stream(vel, [LEFT, Y - k * h], z => z[0] > (b ? FAR : X - 66), 6, (x, y) => abs(y - Y) > HALF); f.line(cut(l, 2), { w: 2, c: GREEN }); });
        if (up && b) range(3, i => t + (b.b - t) * (i + 1) / 4).forEach(q => f.line([P(0, q), P(far(q), q)], { w: 1.5, c: GRAY }));
        const o = old && (up ? old.cone : old.wedge); if (o && b && abs(o.b - b.b) > 1e-6) f.line([P(0, k * o.b), P(far(o.b), k * o.b)], OLD);
        if (b) { f.line([P(0, k * b.b), P(far(b.b), k * b.b)], { c: RED, w: 6 }); }
        f.line([P(0, 0), P(far(t), k * t)], { w: 6 });
        if (old && old.t !== t) f.line([P(0, 0), P(far(old.t), k * old.t)], OLD);
      }
      f.line([[LEFT, Y], [FAR + 20, Y]], { w: 2, c: GRAY, dash: 'dash' });
      f.arrow([LEFT, 30], [LEFT + 70, 30], { c: GREEN }).text(LEFT + 84, 30, `M_1 = ${fx(v.M, 2)}`, { at: 0, size: 26, c: GREEN });
      f.text(FAR - 20, Y - 26, 'Cone', { at: 1, size: 28, c: BLUE, halo: v.t < 4 }).text(FAR - 20, Y + 28, 'Wedge', { at: 1, size: 28, c: ORANGE, halo: v.t < 4 });
      for (const up of [true, false]) { const b = side(up), k = up ? 1 : -1; if (!b) continue; const a = k * b.b, h = min(130, far(b.b) * sin(b.b) - 14); f.arc([X, Y], 128, k > 0 ? 0 : a, k > 0 ? a : 0, { c: RED }).text(X + h / tan(b.b) - 22, Y - k * h, `β = ${fx(deg(b.b), 1)}°`, { size: 24, c: RED, at: 1, halo: true }); }
      // the state against the ray angle
      const [name, take] = PLOT[v.plot], box = { x: 100, y: 565, w: 900, h: 205 }, line = (b, t) => (b ? [...range(41, i => t + (b.b - t) * i / 40), b.b + 1e-7, PI / 2].map(q => [deg(q), take(b.at(q))]) : []);
      const one = line(cone, t), two = line(wedge, t), was = old ? [line(old.cone, old.t), line(old.wedge, old.t)] : [], all = [...one, ...two, ...was.flat()].map(q => q[1]), top = f.reach(0, max(1, ...all) * 1.1), st = nice(top / 4);
      const Q = f.axes({ ...box, xr: [0, 90], yr: [0, top], xt: range(7, i => 15 * i), yt: range(Math.floor(top / st + 1e-6) + 1, i => i * st), dx: 0, dy: st < 1 ? 1 : 0, xl: '', yl: '' });
      f.text(116, 530, name, { at: 0, size: 26 }).text(1000, 530, 'cone', { at: 1, size: 26, c: BLUE }).text(925, 530, 'wedge', { at: 1, size: 26, c: ORANGE }).text(550, box.y + box.h + 60, 'Ray angle from the axis, degrees: from the surface, over the shock, to the free stream', { size: 24 });
      was.forEach(l => f.line(l.map(q => Q(...q)), OLD)); f.line(two.map(q => Q(...q)), { c: ORANGE }).line(one.map(q => Q(...q)), { c: BLUE });
      if (two.length) f.dot(Q(...two[0]), { c: ORANGE, w: 10 }); if (one.length) f.dot(Q(...one[0]), { c: BLUE, w: 10 });
      // the shock angle against the half-angle
      const R = f.axes({ x: 1190, y: 90, w: 320, h: 215, xr: [0, 60], yr: [0, 90], xt: [0, 15, 30, 45, 60], yt: [0, 30, 60, 90], dx: 0, dy: 0, xl: '', yl: '' }), m = C.mu(v.M);
      f.text(1190, 34, `Shock angle β at M_1 = ${fx(v.M, 2)}, degrees`, { at: 0, size: 26 }).text(1510, 366, 'half-angle, degrees', { at: 1, size: 26 });
      f.line(range(41, i => { const z = m + (C.betaMax(v.M) - m) * (1 - (1 - i / 40) ** 2); return R(max(0, deg(C.turn(v.M, z))), deg(z)); }), { c: ORANGE }).line(range(31, i => { const z = m + (most.coneB - m) * (1 - (1 - i / 30) ** 2) ** 4; return R(i ? deg(coneFromBeta(v.M, z, G).cone) : 0, deg(z)); }), { c: BLUE });
      f.line([R(v.t, 0), R(v.t, 90)], { w: 2, dash: 'dash', c: GRAY }); if (wedge) f.dot(R(v.t, deg(wedge.b)), { c: ORANGE, w: 12 }); if (cone) f.dot(R(v.t, deg(cone.b)), { c: BLUE, w: 12 });
      const some = (b, take, d, u = '') => (b ? fx(take(b), d) + u : 'detached'), facts = s => [['Shock angle β, cone', some(s.cone, b => deg(b.b), 1, '°'), BLUE], ['Shock angle β, wedge', some(s.wedge, b => deg(b.b), 1, '°'), ORANGE], ['Surface p_c/p_1, cone', some(s.cone, b => b.pc, 3), BLUE], ['Surface p_2/p_1, wedge', some(s.wedge, b => b.pc, 3), ORANGE], ['Surface Mach, cone', some(s.cone, b => b.Mc, 3), BLUE], ['Surface Mach, wedge', some(s.wedge, b => b.Mc, 3), ORANGE], ['Total p_{0,2}/p_{0,1}, cone', some(s.cone, b => b.p0, 4), BLUE], ['Total p_{0,2}/p_{0,1}, wedge', some(s.wedge, b => b.p0, 4), ORANGE]];
      rows(f, 1130, 440, facts(s), v, old && facts(old));
      const h = P(min(420, far(t)), t); f.handles = [{ name: 't', x: h[0], y: h[1], to: (x, y) => max(2, min(55, Math.round(2 * deg(atan2(max(0, Y - y), max(20, x - X)))) / 2)) }];
      // what a tap explains
      const limit = up => ({ title: `The largest half-angle of a ${up ? 'cone' : 'wedge'}`, tex: up ? tx`\theta_{c,\max}(M_1=${n(v.M, 2)})=${n(deg(most.cone), 1)}^\circ` : tx`\theta_{\max}(M_1=${n(v.M, 2)})=${n(deg(most.wedge), 1)}^\circ`, say: 'The turning point of the curve. Beyond it no attached shock exists, and a curved bow shock stands ahead of the body.' });
      const front = up => { const b = side(up); if (!b) return limit(up); const mn = v.M * sin(b.b); return { title: up ? 'Shock of the cone' : 'Shock of the wedge', tex: tx`M_{n,1}=M_1\sin\beta=${n(v.M, 2)}\,\sin ${n(deg(b.b), 1)}^\circ=${n(mn, 3)}\\ \frac{p_2}{p_1}=1+\tfrac{2.8}{2.4}(M_{n,1}^2-1)=${n(b.p2, 3)},\qquad M_2=${n(b.M2, 3)}\\ \tan\delta=2\cot\beta\,\frac{M_1^2\sin^2\beta-1}{M_1^2(1.4+\cos2\beta)+2}\ \Rightarrow\ \delta=${n(deg(b.turn), 1)}^\circ`, say: up ? 'The oblique-shock relations hold here too. But the shock turns the flow through δ only; the rest of the turn to the surface follows smoothly behind it.' : 'The shock turns the flow through the whole half-angle, δ = θ.' }; };
      const wall = up => { const b = side(up); if (!b) return limit(up); return up ? { title: 'Surface of the cone', tex: tx`V_\theta=0\ \text{at}\ \theta=${n(v.t, 1)}^\circ\ \Rightarrow\ M_c=${n(b.Mc, 3)}\\ \frac{p_c}{p_1}=\frac{p_2}{p_1}\left(\frac{1+0.2M_2^2}{1+0.2M_c^2}\right)^{3.5}=${n(b.p2, 3)}\times ${n(b.pc / b.p2, 3)}=${n(b.pc, 3)}`, say: 'From the shock to the surface the compression is isentropic.' } : { title: 'Surface of the wedge', tex: tx`M=M_2=${n(b.M2, 3)},\qquad \frac{p}{p_1}=\frac{p_2}{p_1}=${n(b.p2, 3)}`, say: 'The flow behind the shock of a wedge is uniform, so the surface has the pressure just behind the shock.' }; };
      const loss = up => { const b = side(up); return b ? { title: `Total pressure, ${up ? 'cone' : 'wedge'}`, tex: tx`M_{n,1}=${n(v.M * sin(b.b), 3)}\ \Rightarrow\ \frac{p_{0,2}}{p_{0,1}}=${n(b.p0, 4)}`, say: 'The loss depends only on the normal Mach number. The flow behind the shock is isentropic.' } : limit(up); };
      const ray = q => { const z = cone.at(q); return { title: `Ray at θ = ${fx(deg(q), 1)}°`, tex: tx`\frac{\gamma-1}{2}\left(1-V_r^2-V_\theta^2\right)\left[2V_r+V_\theta\cot\theta+\frac{dV_\theta}{d\theta}\right]=V_\theta^2\left(V_r+\frac{dV_\theta}{d\theta}\right)\\ V_r=${n(z.a, 3)},\quad V_\theta=\frac{dV_r}{d\theta}=${n(z.b, 3)}\ \Rightarrow\ M=${n(z.M, 3)},\quad \frac{p}{p_1}=${n(z.p, 3)}`, say: `The Taylor–Maccoll equation, with velocities in parts of the maximum speed. The flow direction on this ray is ${fx(deg(z.dir), 1)}°.` }; };
      const free = () => ({ title: 'Free stream', tex: tx`M_1=${n(v.M, 2)},\qquad \mu=\sin^{-1}\frac1{M_1}=${n(deg(m), 1)}^\circ`, say: 'Ahead of the shock nothing is disturbed.' }), table = [front, front, wall, wall, wall, wall, loss, loss];
      f.tip = (x, y) => {
        if (x > 1115 && y > 415 && y < 765) { const i = max(0, min(7, Math.round((y - 440) / 40))); return table[i](i % 2 === 0); }
        if (x > 1150 && y < 390) return limit(y > R(0, (deg(most.coneB) + deg(m)) / 2)[1] || x > R(deg(most.wedge) + 2, 0)[0]);
        if (x > 1110) return null;
        if (y > 510 && y < 800) { const q = rad((x - box.x) / box.w * 90); if (q < 0 || q > PI / 2) return null; if (!cone) return limit(true); return q < t ? wall(true) : q < cone.b ? ray(q) : wedge && q < wedge.b ? wall(false) : free(); }
        if (abs(y - Y) > HALF + 10 || x < LEFT || x > FAR) return null; const up = y <= Y, b = side(up), q = atan2(abs(Y - y), x - X), near = 14 / max(30, hypot(x - X, y - Y)); if (!b) return limit(up); if (x < X - 10) return free();
        if (abs(q - b.b) < near) return front(up); if (q < t + near) return wall(up); if (q > b.b) return free(); return up ? ray(q) : wall(false);
      };
      const speed = M => 330 * M / sqrt(T0(M)); if (cone) f.flow = { inlet: [LEFT, Y - HALF + 2, wedge ? Y + HALF - 2 : Y - 3], out: FAR, at: (x, y) => { if (abs(y - Y) > HALF || (y > Y && !wedge)) return null; const z = at(x, y); return z ? [speed(z.M) * cos(z.dir), (y <= Y ? -1 : 1) * speed(z.M) * sin(z.dir)] : null; } };
      terms(f, 'steady, inviscid, γ = 1.4, sharp cone (Taylor–Maccoll) and wedge (θ–β–M) at zero angle of attack. Drawn to scale. No boundary layer or base.');
      return cone && wedge ? `The shock is at ${fx(deg(cone.b), 1)}° on the cone and at ${fx(deg(wedge.b), 1)}° on the wedge; the surface pressure is ${fx(cone.pc, 2)} p₁ on the cone and ${fx(wedge.pc, 2)} p₁ on the wedge.` : cone ? `The shock of the cone is attached, at ${fx(deg(cone.b), 1)}°; that of the wedge is detached, because its largest half-angle at this Mach number is ${fx(deg(most.wedge), 1)}°.` : `Both shocks are detached: the largest half-angles at this Mach number are ${fx(deg(most.cone), 1)}° for the cone and ${fx(deg(most.wedge), 1)}° for the wedge.`;
    }
  });
})();
