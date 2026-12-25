(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, solve, stream, cut, num, nice, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, asin, sqrt, abs, min, max, hypot, atan2, PI, log } = Math;
  /* ---------- flow over a circular cylinder with circulation ---------- */
  /* A uniform stream, a doublet and a vortex at the center of the cylinder. Signs follow Anderson: the circulation is positive clockwise
     and the angle θ is measured counterclockwise from the rear, so the front of the cylinder is at 180 degrees. */
  const O = [550, 275], UNIT = 88, XM = 5.5, YM = 2.5, AIR = 1.225;
  function flow(v) {
    const { V, R, G } = v, k = G / (2 * PI), ratio = G / (4 * PI * V * R), g = abs(ratio - 1) < 1e-4 ? 1 : ratio;      // g = 1 when the two stagnation points meet
    const vel = (x, y) => { const q = x * x + y * y, a = R * R / (q * q); return [V * (1 - a * (x * x - y * y)) + k * y / q, -2 * V * a * x * y - k * x / q]; };
    const psi = (x, y) => { const q = x * x + y * y; return V * y * (1 - R * R / q) + k * log(sqrt(q) / R); };
    const slip = t => -2 * V * sin(t) - k / R, cp = t => 1 - (slip(t) / V) ** 2;   // speed along the surface, positive counterclockwise
    const stag = g <= 1 ? (g > 1 - 1e-9 ? [[0, -R]] : [[-R * sqrt(1 - g * g), -R * g], [R * sqrt(1 - g * g), -R * g]]) : [[0, -R * (g + sqrt(g * g - 1))]];
    return { V, R, G, g, vel, psi, slip, cp, stag, off: g > 1 + 1e-9, top: abs(slip(PI / 2)) / V, low: (2 * V - k / R) / V, cl: G / (V * R), lift: AIR * V * G };
  }
  const PLOT = { 'Pressure coefficient': ['C_p on the surface, up is negative', (F, t) => -F.cp(t)], 'Speed': ['Speed on the surface, V/V_∞', (F, t) => abs(F.slip(t)) / F.V] };
  Play.add({
    id: 'lifting-cylinder', name: 'Lifting cylinder', theory: { flow },
    params: [num('G', 'Circulation Γ, m²/s (clockwise)', 6, 0, 25, 0.5), num('V', 'Free stream V∞, m/s', 1, 1, 3, 0.05), num('R', 'Radius R, m', 1, 0.5, 1.2, 0.05), { name: 'plot', label: 'Plot around the surface', v: 'Pressure coefficient', of: Object.keys(PLOT) }, { name: 'press', label: 'Pressure arrows', v: true }],
    play: {
      about: 'A circular cylinder with circulation. Drag the round handle, a stagnation point, around the surface, and watch the circulation and the lift follow.',
      runs: [
        { name: 'Raise the circulation', path: v => [{ set: { G: 0 }, s: 1 }, { set: { G: min(25, 1.25 * 4 * PI * v.V * v.R) }, s: 8 }, { set: { G: v.G }, s: 1.5 }] },
        { name: 'Speed the stream up', path: v => [{ set: { V: 1 }, s: 1 }, { set: { V: 3 }, s: 6 }, { set: { V: v.V }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Which way is the lift', ask: 'The stream comes from the left, and we add a clockwise circulation. Which way does the force on the cylinder point?', pick: ['Up', 'Down', 'Downstream'], right: 0, from: { G: 0, V: 1, R: 1, plot: 'Pressure coefficient', press: true }, set: { G: 6, V: 1, R: 1, plot: 'Pressure coefficient', press: true }, then: 'Up. The circulation adds to the speed over the top and takes from it below: 2.95 V∞ against 1.05 V∞. By Bernoulli’s equation the pressure is lower on the top.' },
        { name: 'Double the stream', ask: 'The circulation stays at 6 m²/s, and the free stream doubles. What happens to the lift per meter of span?', pick: ['It stays', 'It doubles', 'It grows four times'], right: 1, from: { G: 6, V: 1, R: 1 }, set: { G: 6, V: 2, R: 1 }, vs: true, then: 'It doubles: L′ = ρ∞V∞Γ is linear in V∞. The dynamic pressure grows four times, but the lift coefficient falls by half, from 6 to 3. On an airfoil Γ itself grows with V∞, and that gives the usual V∞².' },
        { name: 'A larger cylinder', ask: 'V∞ and Γ stay, and the radius grows from 0.6 m to 1.2 m. What happens to the lift per meter of span?', pick: ['It stays', 'It doubles', 'It falls by half'], right: 0, from: { G: 6, V: 1, R: 0.6 }, set: { G: 6, V: 1, R: 1.2 }, vs: true, then: 'It stays, at 7.35 N/m in air. The size does not enter L′ = ρ∞V∞Γ, and neither does the shape. The pressure differences are smaller on the large cylinder, but they act on more surface.' },
        { name: 'The stagnation points', ask: 'With Γ = 6 m²/s they lie 28.5° below the horizontal. We double Γ. Where are they now?', pick: ['At 57.0°', 'At 72.7°', 'Off the surface'], right: 1, from: { G: 6, V: 1, R: 1 }, set: { G: 12, V: 1, R: 1 }, vs: true, then: 'At 72.7°. The sine of the angle doubles, not the angle: sin φ = Γ/(4πV∞R). The two points meet at the bottom when Γ = 4πV∞R = 12.57 m²/s.' },
        { name: 'Still more circulation', ask: 'Now Γ passes 4πV∞R. What happens to the stagnation points?', pick: ['They stay at the bottom', 'They climb again', 'One leaves the surface'], right: 2, from: { G: 12, V: 1, R: 1 }, set: { G: 16, V: 1, R: 1 }, then: 'One moves down into the flow, here to 2.06 R below the center; the other is inside the cylinder and means nothing there. The fluid within the orange loop goes around the cylinder and never leaves.' }
      ],
      lesson: [
        { say: 'No circulation. The flow is the same above and below, and also in front and behind. There is no lift and no drag. The stagnation points are at the front and the rear.', set: { G: 0, V: 1, R: 1, plot: 'Pressure coefficient', press: true } },
        { say: 'Put a clockwise vortex at the center. Its streamlines are circles, so the cylinder is still a streamline. Both stagnation points move down, and the flow leaves the cylinder with a downward slope.', set: { G: 4, V: 1, R: 1, plot: 'Pressure coefficient', press: true } },
        { say: 'The blue arrows are suction, C_p < 0, and the red ones pressure above p∞. The suction on the top is now much larger than on the bottom. The orange arrow is the resulting force: all lift.', set: { G: 8, V: 1, R: 1, plot: 'Pressure coefficient', press: true } },
        { say: 'Look at the arrows in front and behind: they are still mirror images. So the drag is zero with any circulation. A real cylinder has drag, because its boundary layer separates.', set: { G: 8, V: 1, R: 1, plot: 'Speed', press: true } },
        { say: 'At Γ = 4πV∞R the stagnation points meet at the bottom. The lift coefficient is 4π there, about 12.6. A cylinder made to spin in a real flow gives much less.', set: { G: 12.566, V: 1, R: 1, plot: 'Pressure coefficient', press: true } },
        { say: 'Any Γ is a valid flow over the cylinder; the theory does not choose one. An airfoil has a sharp trailing edge, and the Kutta condition there fixes Γ. The lift is again ρ∞V∞Γ.', set: { G: 6, V: 1, R: 1, plot: 'Pressure coefficient', press: true } }
      ]
    },
    make(f, v) {
      const F = flow(v), old = v.ref && flow(v.ref), { V, R, G, g } = F, put = (x, y) => [O[0] + UNIT * x, O[1] - UNIT * y], back = (x, y) => [(x - O[0]) / UNIT, (O[1] - y) / UNIT], inside = (x, y) => abs(x) <= XM + 0.01 && abs(y) <= YM + 0.01;
      const line = (l, o) => { let part = []; const go = () => { if (part.length > 1) f.line(cut(part, 2), o); part = []; }; l.forEach(q => (inside(...q) ? part.push(put(...q)) : go())); go(); };
      const circle = (r, m = 72) => range(m + 1, i => [r * cos(2 * PI * i / m), r * sin(2 * PI * i / m)]);
      // streamlines at equal steps of the stream function, from the left edge; psi grows with y there
      const STEP = 0.5 * V, h = 0.04, on = (x, y) => hypot(x, y) < R * 0.999, far = 7, lo = F.psi(-XM, -far), hi = F.psi(-XM, far);
      for (let m = Math.ceil(lo / STEP - 0.5); (m + 0.5) * STEP < hi; m++) { const p = (m + 0.5) * STEP, y = solve(y => F.psi(-XM, y) - p, -far, far); line(stream(F.vel, [-XM, y], q => q[0] > XM, h, (x, y) => on(x, y)), { w: 2, c: GREEN }); }
      if (F.off) { const s = -F.stag[0][1]; range(2, i => R + (s - R) * (i + 1) / 3).forEach(r => { let turned = 0, last = [0, -r]; const l = stream(F.vel, last, q => { const d = atan2(last[0] * q[1] - last[1] * q[0], last[0] * q[0] + last[1] * q[1]); turned += abs(d); last = q; return turned > 2 * PI; }, h); line(l, { w: 2, c: GREEN }); }); }
      // the streamlines through the stagnation points
      const divide = (F, o) => { const go = (q, k) => { const l = stream((x, y) => F.vel(x, y).map(z => k * z), q, z => abs(z[0]) > XM || abs(z[1]) > far, h, (x, y) => hypot(x, y) < F.R * 0.998); line(l, o); }, d = 0.03;
        if (F.off) { const [x, y] = F.stag[0]; go([x - d, y - d], -1); go([x + d, y - d], 1); let out = false; line([[x, y], ...stream(F.vel, [x - d, y + d], q => { const far = hypot(q[0] - x, q[1] - y); if (far > 0.4) out = true; return out && far < 0.06; }, h), [x, y]], o); }
        else { const [a, b] = [F.stag[0], F.stag[F.stag.length - 1]], u = q => { const l = hypot(...q); return q.map(z => z / l); }, m = F.stag.length === 1; const p = u(a), q = u(b); go(m ? [a[0] - d, a[1] - d] : [a[0] + d * p[0], a[1] + d * p[1]], -1); go(m ? [b[0] + d, b[1] - d] : [b[0] + d * q[0], b[1] + d * q[1]], 1); } };
      if (old) { divide(old, OLD); if (old.R !== R) line(circle(old.R), OLD); } divide(F, { c: ORANGE, w: 4 });
      f.line(circle(R).map(q => put(...q)), { ...BODY });
      // pressure arrows on the surface
      if (v.press) { const peak = max(4, abs(F.cp(PI / 2)), abs(F.cp(-PI / 2))), long = 105 / peak; range(24, i => 2 * PI * (i + 0.5) / 24).forEach(t => { const c = F.cp(t), l = abs(c) * long, p = r => put(R * cos(t) + r / UNIT * cos(t), R * sin(t) + r / UNIT * sin(t)); if (l < 5) return; if (c < 0) f.arrow(p(3), p(3 + l), { c: BLUE, w: 2.6 }); else f.arrow(p(3 + max(l, 14)), p(3), { c: RED, w: 2.6 }); }); }
      F.stag.forEach(q => { if (inside(...q)) f.dot(put(...q), { c: ORANGE, w: 13 }); });
      if (F.cl > 0.05) f.arrow(O, [O[0], O[1] - min(200, 14 * F.cl)], { c: ORANGE, w: 7 }).text(O[0] + 16, O[1] - 4, "L'", { at: 0, size: 26, c: ORANGE });
      if (G > 0.2) { const r = R * UNIT * 0.72, a = rad(215), b = rad(145), e = [O[0] + r * cos(b), O[1] - r * sin(b)]; f.arc(O, r, b, a, { c: K, w: 3 }).arrow([e[0] - 8 * sin(b), e[1] - 8 * cos(b)], [e[0] + 9 * sin(b), e[1] + 9 * cos(b)], { c: K, w: 3 }).text(O[0] - r + 14, O[1], 'Γ', { at: 0, size: 26 }); }
      f.arrow([60, 28], [60 + 45 * V, 28], { c: GREEN }).text(74 + 45 * V, 28, `V_∞ = ${fx(V, 2)} m/s`, { at: 0, size: 26, c: GREEN, halo: true });
      // around the surface
      const [name, take] = PLOT[v.plot], isCp = v.plot[0] === 'P', box = { x: 110, y: 575, w: 890, h: 200 }, T = range(121, i => 2 * PI * i / 120), vals = [F, old].filter(Boolean).flatMap(F => T.map(t => take(F, t))), top = f.reach(0, max(...vals) * 1.08), base = isCp ? -1 : 0, st = nice((top - base) / 4.5);
      const Q = f.axes({ ...box, xr: [0, 360], yr: [base, top], xt: [0, 90, 180, 270, 360], dx: 0, xl: '', yl: '', zero: isCp }); for (let y = Math.ceil(base / st) * st; y <= top + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], fx(isCp ? -y : y, st < 1 ? 1 : 0), { size: 24, at: 1 }); }
      f.text(126, 540, name, { at: 0, size: 26 }); if (old) f.line(T.map(t => Q(deg(t), take(old, t))), OLD); f.line(T.filter(t => t <= PI + 1e-9).map(t => Q(deg(t), take(F, t))), { c: BLUE }).line(T.filter(t => t >= PI - 1e-9).map(t => Q(deg(t), take(F, t))), { c: RED });
      [['rear', 0, 0], ['top', 90, 0.5], ['front', 180, 0.5], ['bottom', 270, 0.5], ['rear', 360, 1]].forEach(([t, x, at]) => f.text(Q(x, base)[0], box.y + box.h + 58, t, { at, size: 24, c: x === 90 ? BLUE : x === 270 ? RED : K })); f.text(1000, 540, 'against the angle θ, degrees', { at: 1, size: 24 });
      // where the lowest stagnation point is
      const gm = max(1.6, Math.ceil(g * 5) / 5), below = x => (x <= 1 ? -x : -(x + sqrt(x * x - 1))), ym = -Math.ceil(-below(gm)), W = f.axes({ x: 1200, y: 90, w: 310, h: 215, xr: [0, gm], yr: [ym, 1], xt: range(Math.floor(gm / 0.5) + 1, i => i / 2), yt: range(1 - ym + 1, i => ym + i).filter((y, i) => 1 - ym < 6 || i % 2 === 0), dx: 1, dy: 0, xl: '', yl: '', zero: true });
      f.text(1180, 34, 'Height y/R of the stagnation point', { at: 0, size: 26 }).text(1510, 366, 'Γ/(4πV_∞R)', { at: 1, size: 26 }); f.line([W(1, ym), W(1, 1)], { w: 2, c: GRAY, dash: 'dash' }).line([...range(21, i => i / 20), ...range(31, i => 1 + (gm - 1) * (i / 30) ** 2)].map(x => W(x, below(x))), { c: ORANGE }); if (old && old.g <= gm) f.dot(W(old.g, below(old.g)), { c: GRAY, w: 10 }); f.dot(W(g, below(g)), { c: ORANGE, w: 12 });
      const angle = F => (F.off ? 'in the flow' : `${fx(deg(asin(min(1, F.g))), 1)}°`), facts = F => [['Γ/(4πV_∞R)', fx(F.g, 3)], ['Stagnation point, below', angle(F), ORANGE], ['Speed at the top, V/V_∞', fx(F.top, 2), BLUE], ['Speed at the bottom, V/V_∞', fx(abs(F.low), 2), RED], ['C_p at the top', fx(F.cp(PI / 2), 2), BLUE], ['C_p at the bottom', fx(F.cp(-PI / 2), 2), RED], ['Lift coefficient c_l', fx(F.cl, 2), ORANGE], ["Lift L' in air, N/m", fx(F.lift, 2), ORANGE]];
      rows(f, 1130, 440, facts(F), v, old && facts(old));
      const tidy = G => max(0, min(25, Math.round(4 * G) / 4)), H = F.stag[F.stag.length - 1], hp = put(...H);
      f.handles = [{ name: 'G', x: hp[0], y: min(O[1] + UNIT * YM, hp[1]), to: (x, y) => { const q = back(x, y), r = hypot(...q); return tidy(r > 1.04 * R && abs(q[0]) < 0.35 * R && q[1] < 0 ? 2 * PI * V * (r + R * R / r) : 4 * PI * V * R * max(0, -q[1] / (r || 1))); } }];
      // what a tap explains
      const N = x => n(x, 2), surface = t => { const s = sin(t), w = F.slip(t); return { title: `Surface at θ = ${fx(deg(t), 0)}°`, tex: tx`V_\theta=-2V_\infty\sin\theta-\frac{\Gamma}{2\pi R}=-2(${N(V)})(${N(s)})-\frac{${N(G)}}{2\pi(${N(R)})}=${N(w)}\ \text{m/s}\\ C_p=1-\left(\frac{V_\theta}{V_\infty}\right)^2=1-${N(abs(w) / V)}^2=${N(F.cp(t))}`, say: 'V_θ is positive counterclockwise, and θ is measured from the rear. On the surface there is no radial velocity.'.replace('V_θ', 'Vθ'), at: put(R * cos(t), R * sin(t)) }; };
      const stagTip = () => (F.off ? { title: 'Stagnation point in the flow', tex: tx`\frac{\Gamma}{4\pi V_\infty R}=${n(g, 3)}>1\\ \frac rR=${n(g, 3)}+\sqrt{${n(g, 3)}^2-1}=${N(-F.stag[0][1] / R)}`, say: 'It lies straight below the center. The orange loop through it separates the fluid that goes around the cylinder from the stream.' } : { title: 'Stagnation points', tex: tx`V_\theta=0\ \Rightarrow\ \sin\theta=-\frac{\Gamma}{4\pi V_\infty R}=-\frac{${N(G)}}{4\pi(${N(V)})(${N(R)})}=-${n(g, 3)}\\ ${g > 1 - 1e-9 ? tx`\theta=270^\circ` : tx`\theta=180^\circ+${n(deg(asin(g)), 1)}^\circ\quad\text{and}\quad 360^\circ-${n(deg(asin(g)), 1)}^\circ`}`, say: 'Here the vortex and the flow over the cylinder cancel on the surface.' });
      const liftTip = () => ({ title: 'Lift per meter of span', tex: tx`L'=\rho_\infty V_\infty\Gamma=1.225\times ${N(V)}\times ${N(G)}=${N(F.lift)}\ \text{N/m}\\ c_l=\frac{L'}{\frac12\rho_\infty V_\infty^2(2R)}=\frac{\Gamma}{RV_\infty}=${N(F.cl)}`, say: 'The theorem of Kutta and Joukowski. The integral of the pressure over the surface gives the same lift, and zero drag.' });
      const point = (x, y) => { const q = F.vel(x, y), s = hypot(...q); return { title: `At x = ${fx(x, 2)} m, y = ${fx(y, 2)} m`, tex: tx`\psi=V_\infty r\sin\theta\left(1-\frac{R^2}{r^2}\right)+\frac{\Gamma}{2\pi}\ln\frac rR=${N(F.psi(x, y))}\ \text{m}^2/\text{s}\\ V=${N(s)}\ \text{m/s},\qquad C_p=1-\frac{V^2}{V_\infty^2}=${N(1 - s * s / V / V)}`, say: 'The sum of a uniform stream, a doublet and a vortex.' }; };
      const table = [stagTip, stagTip, () => surface(PI / 2), () => surface(1.5 * PI), () => surface(PI / 2), () => surface(1.5 * PI), liftTip, liftTip];
      f.tip = (x, y) => {
        if (x > 1115 && y > 415 && y < 765) return table[max(0, min(7, Math.round((y - 440) / 40)))](); if (x > 1130 && y < 390) return stagTip(); if (x > 1110) return null;
        if (y > 520 && y < 800) { const t = (x - box.x) / box.w; return t < 0 || t > 1 ? null : { ...surface(2 * PI * t), at: Q(360 * t, take(F, 2 * PI * t)) }; }
        const q = back(x, y); if (!inside(...q)) return null; if (F.stag.some(s => hypot(s[0] - q[0], s[1] - q[1]) < 0.16)) return stagTip(); const r = hypot(...q); if (r < R * 0.8) return liftTip(); if (r < R * 1.1) return surface((atan2(q[1], q[0]) + 2 * PI) % (2 * PI)); return point(...q);
      };
      const box2 = [...put(-XM, YM), ...put(XM, -YM)]; f.flow = { box: box2, at: (x, y) => { const q = back(x, y); if (!inside(...q) || hypot(...q) < R * 1.005) return null; const u = F.vel(...q), k = 125 / V; return [k * u[0], -k * u[1]]; } };
      terms(f, 'steady, plane, inviscid, incompressible flow; air at 1.225 kg/m³ for the lift. No boundary layer, separation or drag.');
      return F.off ? `One stagnation point is in the flow, ${fx(-F.stag[0][1] / R, 2)} R below the center. The lift is ${fx(F.lift, 2)} N per meter of span in air.` : `The stagnation points lie ${fx(deg(asin(min(1, g))), 1)}° below the horizontal. The lift is ${fx(F.lift, 2)} N per meter of span in air, and the drag is zero.`;
    }
  });
})();
