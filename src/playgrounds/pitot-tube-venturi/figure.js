(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, nice, ease, slope, terms, rows, OLD, tx, n } = Play.kit;
  const { sqrt, abs, min, max } = Math;
  /* ---------- a Venturi with a Pitot-static tube that can be moved along it ---------- */
  /* Incompressible, frictionless and one-dimensional: V A is constant, and p + rho V^2/2 is the same everywhere. The duct is plane, so
     its height is the area. x runs from 0 to 1; pressures are in Pa, relative to the static pressure p1 at the inlet. */
  const WATER = 998, GRAV = 9.80665, SOUND = 340.29, X = [0.2, 0.42, 0.52, 0.92];
  const pinch = x => (x < X[1] ? ease((x - X[0]) / (X[1] - X[0])) : x > X[2] ? 1 - ease((x - X[2]) / (X[3] - X[2])) : 1), mm = p => p / (WATER * GRAV) * 1000;
  const pinching = x => (x < X[1] ? slope((x - X[0]) / (X[1] - X[0]), X[1] - X[0]) : x > X[2] ? -slope((x - X[2]) / (X[3] - X[2]), X[3] - X[2]) : 0);
  function duct(v) {
    const { V, r, rho } = v, area = x => 1 - (1 - r) * pinch(x), speed = x => V / area(x), q = x => rho * speed(x) ** 2 / 2, q1 = rho * V * V / 2, p = x => q1 - q(x);
    return { area, speed, q, q1, p, p0: q1, V2: V / r, drop: q1 * (1 / (r * r) - 1), Vp: speed(v.x), qp: q(v.x), M2: V / r / SOUND };
  }
  Play.add({
    id: 'pitot-tube-venturi', name: 'Pitot tube and Venturi', theory: { duct, mm },
    params: [num('V', 'Inlet speed V₁, m/s', 30, 5, 40, 1), num('r', 'Throat area A₂/A₁', 0.5, 0.35, 1, 0.01), num('x', 'Place of the Pitot tube, 0 to 1', 0.1, 0.05, 0.95, 0.01), num('rho', 'Air density ρ, kg/m³', 1.225, 0.4, 1.3, 0.005)],
    play: {
      about: 'Two ways to measure the speed of air from a pressure difference. Drag the Pitot tube along the duct, and the wall at the throat.',
      runs: [
        { name: 'Move the Pitot tube', path: v => [{ set: { x: 0.05 }, s: 1 }, { set: { x: 0.95 }, s: 8 }, { set: { x: v.x }, s: 2 }] },
        { name: 'Narrow the throat', path: v => [{ set: { r: 1 }, s: 1 }, { set: { r: 0.35 }, s: 6 }, { set: { r: v.r }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Twice the speed', ask: 'The inlet speed goes from 15 m/s to 30 m/s. What happens to the two readings?', pick: ['They double', 'They grow four times', 'They stay'], right: 1, from: { V: 15, r: 0.5, x: 0.1, rho: 1.225 }, set: { V: 30, r: 0.5, x: 0.1, rho: 1.225 }, vs: true, then: 'They grow four times: both pressure differences go with V². At low speed the readings are tiny, so slow flows are hard to measure this way.' },
        { name: 'Into the throat', ask: 'We move the Pitot tube from the inlet into the throat, where the area is half. What happens to the total pressure p₀ at its nose?', pick: ['It rises', 'It stays', 'It falls'], right: 1, from: { V: 30, r: 0.5, x: 0.1, rho: 1.225 }, set: { V: 30, r: 0.5, x: 0.47, rho: 1.225 }, vs: true, then: 'It stays, because nothing takes energy from the flow. The static pressure falls, so the reading p₀ − p grows four times, from 56 to 225 mm.' },
        { name: 'The Venturi reading', ask: 'The throat has half the inlet area. How large is p₁ − p₂, compared with the dynamic pressure q₁ at the inlet?', pick: ['The same', 'Two times', 'Three times'], right: 2, from: { V: 30, r: 1, x: 0.1, rho: 1.225 }, set: { V: 30, r: 0.5, x: 0.1, rho: 1.225 }, then: 'Three times. The dynamic pressure in the throat is 4q₁, and the static pressure must pay for the added 3q₁.' },
        { name: 'High in the sky', ask: 'An airplane flies at the same true speed where the air has half the density. What does its Pitot tube read?', pick: ['The same', 'Half', 'A quarter'], right: 1, from: { V: 30, r: 0.5, x: 0.1, rho: 1.225 }, set: { V: 30, r: 0.5, x: 0.1, rho: 0.6125 }, vs: true, then: 'Half. The airspeed indicator is marked for sea-level density, so it then shows too low a speed: 71% of the true one.' },
        { name: 'A narrower throat', ask: 'At 30 m/s the throat area goes from 0.70 to 0.35 of the inlet. What happens to the Venturi reading?', pick: ['It doubles', 'It grows about 4 times', 'It grows about 7 times'], right: 2, from: { V: 30, r: 0.7, x: 0.1, rho: 1.225 }, set: { V: 30, r: 0.35, x: 0.1, rho: 1.225 }, vs: true, then: 'About 7 times, from 59 to 403 mm. The factor is (A₁/A₂)² − 1, which goes from 1.04 to 7.16. A narrow throat is sensitive, but in a real duct it costs more pressure.' }
      ],
      lesson: [
        { say: 'Air flows through a duct with a narrow throat. The same volume passes every section, so the air is fast in the throat.', set: { V: 30, r: 0.5, x: 0.1, rho: 1.225 } },
        { say: 'Where the air is fast its static pressure is low. The blue curve shows it. The orange line is the total pressure p + ½ρV², the same everywhere without friction.', set: { V: 30, r: 0.4, x: 0.1, rho: 1.225 } },
        { say: 'The Venturi uses this: two holes in the wall, one before the throat and one in it. From p₁ − p₂ and the areas we get V₁.', set: { V: 30, r: 0.5, x: 0.1, rho: 1.225 } },
        { say: 'The Pitot-static tube brings the air to rest at its nose, which gives p₀, and feels p at the holes in its side. The difference is ½ρV² at that place.', set: { V: 30, r: 0.5, x: 0.25, rho: 1.225 } },
        { say: 'Move it into the throat. Now it reads the speed there, 60 m/s. Drag it along the duct and compare the gap between the two curves with the reading.', set: { V: 30, r: 0.5, x: 0.47, rho: 1.225 } },
        { say: 'Both formulas assume constant density. At 40 m/s and a throat of 0.35 the Mach number in the throat is 0.34, and the error starts to show: about 3% in pressure.', set: { V: 40, r: 0.35, x: 0.47, rho: 1.225 } }
      ]
    },
    make(f, v) {
      const D = duct(v), old = v.ref && duct(v.ref), X0 = 110, W = 900, Y = 205, H = 120, px = x => X0 + W * x, top = (x, d = D) => H * d.area(x), S = range(91, i => i / 90);
      // the duct and its streamlines, which share the flow equally
      range(8, i => (i - 3.5) / 4).forEach(k => f.line(S.map(x => [px(x), Y - k * top(x)]), { w: 2, c: GREEN }));
      [1, -1].forEach(k => { if (old && v.ref.r !== v.r) f.line(S.map(x => [px(x), Y - k * (top(x, old) + 4)]), OLD); f.line(S.map(x => [px(x), Y - k * (top(x) + 4)]), { w: 7 }); });
      const xt = (X[1] + X[2]) / 2, taps = [[0.03, 'p_1', 'A_1, V_1', RED], [xt, 'p_2', 'A_2, V_2', BLUE]]; taps.forEach(([x, t, s, c]) => { const y = Y + top(x) + 4; f.line([[px(x), y], [px(x), y + 34]], { w: 5, c }).text(px(x) + 14, y + 26, t, { at: 0, size: 26, c }).text(px(x) + 52, y + 26, s, { at: 0, size: 26 }); });
      // the tube: total pressure at the nose, static pressure at the holes in its side
      const nose = px(v.x), stem = min(px(1) - 8, nose + 74), wall = Y - top((stem - X0) / W) - 4; if (old && v.ref.x !== v.x) f.line([[px(v.ref.x), Y], [min(px(1) - 8, px(v.ref.x) + 74), Y]], OLD);
      f.line([[nose, Y], [stem, Y], [stem, wall - 34]], { w: 13, c: 'body' }).dot([nose + 1, Y], { c: ORANGE, w: 9 }); [34, 46].forEach(d => { if (nose + d < stem) f.dot([nose + d, Y], { c: BLUE, w: 4 }); }); f.text(stem - 14, wall - 26, 'Pitot-static tube', { at: 1, size: 24, halo: true });
      // pressures along the duct
      const list = [D, old].filter(Boolean), low = f.reach(0, max(...list.map(d => d.drop), D.q1)), hi = f.reach(1, 1.25 * max(...list.map(d => d.q1))), Q = f.axes({ x: X0, y: 440, w: W, h: 340, xr: [0, 1], yr: [-low, hi], xt: [], yt: [], xl: 'x', yl: '', zero: true }), st = nice((low + hi) / 5), big = x => Math.round(x).toString().replace(/\B(?=(\d{3})+$)/g, ',').replace('-', '−');
      for (let y = Math.ceil(-low / st) * st; y <= hi + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], big(y), { size: 22, at: 1 }); }
      f.text(X0 + 16, 402, 'Pressure above p_1, Pa', { at: 0, size: 26 }).text(1010, 402, 'Total p_0', { at: 1, size: 24, c: ORANGE }).text(860, 402, 'Static p', { at: 1, size: 24, c: BLUE });
      if (old) f.line([Q(0, old.p0), Q(1, old.p0)], OLD).line(S.map(x => Q(x, old.p(x))), OLD); f.line([Q(0, D.p0), Q(1, D.p0)], { c: ORANGE }).line(S.map(x => Q(x, D.p(x))), { c: BLUE });
      const a = Q(v.x, D.p0), b = Q(v.x, D.p(v.x)); if (b[1] - a[1] > 16) f.double([a[0], a[1] + 3], [b[0], b[1] - 3], { w: 3, c: K }); f.dot(a, { c: ORANGE, w: 9 }).dot(b, { c: BLUE, w: 9 }).text(a[0] + (v.x > 0.8 ? -14 : 14), (a[1] + b[1]) / 2, `½ρV² = ${big(D.qp)} Pa`, { at: v.x > 0.8 ? 1 : 0, size: 24, halo: true });
      // two U-tubes on one scale; the water stands higher on the side of the lower pressure
      const tall = f.reach(2, max(...list.flatMap(d => [mm(d.drop), mm(d.qp)]))), k = 255 / tall, t0 = 500, t1 = 830, half = (t0 + t1) / 2 - 8;
      const tube = (x, h, [l, lc], [r, rc], name) => { const q = x + 100, w = 14, y1 = half + k * h / 2, y2 = half - k * h / 2; f.line([[x, y1], [x, t1], [q, t1], [q, y2]], { w: 22, c: 'water' }).line([[x - w, t0], [x - w, t1 + w], [q + w, t1 + w], [q + w, t0]], { w: 3 }).line([[x + w, t0], [x + w, t1 - w], [q - w, t1 - w], [q - w, t0]], { w: 3 });
        f.text(x, t0 - 22, l, { size: 26, c: lc }).text(q, t0 - 22, r, { size: 26, c: rc }).text(x + 50, t0 - 64, name, { size: 26 }).text(x + 50, 640, `${fx(h, h < 9.95 ? 1 : 0)}`, { size: 24, c: K, halo: true }).text(x + 50, 668, 'mm', { size: 22, c: K, halo: true }); };
      tube(1200, mm(D.drop), ['p_1', RED], ['p_2', BLUE], 'Venturi'); tube(1420, mm(D.qp), ['p_0', ORANGE], ['p', BLUE], 'Pitot tube');
      const facts = d => [['Throat speed V_2', `${fx(d.V2, 1)} m/s`], ['Pressure drop p_1 − p_2', `${big(d.drop)} Pa`], ['Venturi manometer', `${fx(mm(d.drop), 1)} mm`, RED], ['Speed at the Pitot tube', `${fx(d.Vp, 1)} m/s`], ['Pitot tube, p_0 − p', `${big(d.qp)} Pa`], ['Pitot manometer', `${fx(mm(d.qp), 1)} mm`, ORANGE], ['Mach number in the throat', fx(d.M2, 2), d.M2 > 0.3 ? RED : K]];
      rows(f, 1130, 70, facts(D), v, old && facts(old));
      f.handles = [{ name: 'x', x: nose, y: Y, to: x => +max(0.05, min(0.95, (x - X0) / W)).toFixed(2) }, { name: 'r', x: px(xt), y: Y - top(xt) - 4, to: (x, y) => +max(0.35, min(1, (Y - 4 - y) / H)).toFixed(2) }];
      // what a tap explains
      const N = x => n(x, 1), Z = x => n(x, 0), R3 = n(v.rho, 3);
      const flow = () => ({ title: 'Continuity', tex: tx`V_1A_1=V_2A_2\ \Rightarrow\ V_2=\frac{V_1}{A_2/A_1}=\frac{${N(v.V)}}{${n(v.r, 2)}}=${N(D.V2)}\ \text{m/s}`, say: 'The same volume of air passes every section each second, so it moves faster where the duct is narrow.' });
      const venturi = () => ({ title: 'The Venturi', tex: tx`p_1-p_2=\tfrac12\rho V_1^2\left[\left(\frac{A_1}{A_2}\right)^2-1\right]=${Z(D.drop)}\ \text{Pa}${v.r < 0.999 ? tx`\\ V_1=\sqrt{\frac{2(p_1-p_2)}{\rho\left[(A_1/A_2)^2-1\right]}}=\sqrt{\frac{2(${Z(D.drop)})}{${R3}\left[${n(1 / v.r, 3)}^2-1\right]}}=${N(v.V)}\ \text{m/s}` : ''}`, say: v.r < 0.999 ? 'It needs two holes in the wall and the area ratio, and nothing stands in the flow. A real one reads a few percent off because of friction, and is calibrated.' : 'Without a throat there is no pressure difference, and the Venturi measures nothing.' });
      const pitot = () => ({ title: 'The Pitot-static tube', tex: tx`V=\sqrt{\frac{2(p_0-p)}{\rho}}=\sqrt{\frac{2(${Z(D.qp)})}{${R3}}}=${N(D.Vp)}\ \text{m/s}`, say: 'The air comes to rest at the nose, which gives p₀. The holes in the side feel the static pressure p. It measures the speed at one point, and needs no area.' });
      const column = (p, name) => ({ title: `Water column, ${name}`, tex: tx`\Delta h=\frac{\Delta p}{\rho_wg}=\frac{${Z(p)}}{998(9.81)}=${n(mm(p), 1)}\ \text{mm}`, say: 'The water stands higher on the side of the lower pressure.' });
      const mach = () => ({ title: 'Is it incompressible?', tex: tx`M_2=\frac{V_2}{a}=\frac{${N(D.V2)}}{340}=${n(D.M2, 2)},\qquad p_0-p=\tfrac12\rho V^2\left(1+\frac{M^2}{4}+\dots\right)`, say: `Bernoulli’s equation leaves out the terms with M². At this Mach number the first one is ${fx(25 * D.M2 * D.M2, 1)}%. The usual limit is M = 0.3.` });
      const place = x => ({ title: `At x = ${fx(x, 2)}`, tex: tx`\frac{A}{A_1}=${n(D.area(x), 2)},\quad V=${N(D.speed(x))}\ \text{m/s}\\ p-p_1=\tfrac12\rho\left(V_1^2-V^2\right)=${Z(D.p(x))}\ \text{Pa}\\ p_0-p_1=\tfrac12\rho V_1^2=${Z(D.p0)}\ \text{Pa}`, say: 'The static pressure falls where the speed rises. Their sum p + ½ρV², the total pressure, is the same everywhere.' });
      const table = [flow, venturi, () => column(D.drop, 'Venturi'), pitot, pitot, () => column(D.qp, 'Pitot tube'), mach];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 335) return table[max(0, min(6, Math.round((y - 70) / 40)))](); if (x > 1160 && x < 1580 && y > 420) return x < 1360 ? column(D.drop, 'Venturi') : column(D.qp, 'Pitot tube'); if (x > 1040) return null;
        const k = (x - X0) / W; if (k < 0 || k > 1) return null; if (y > 420 && y < 800) return { ...place(k), at: Q(k, D.p(k)) }; if (y > 400) return null;
        if (x > nose - 14 && x < stem + 12 && y > wall - 40 && y < Y + 18 && (y > Y - 18 || x > stem - 14)) return pitot(); if (abs(y - Y) < top(k)) return k > X[1] && k < X[2] ? flow() : { ...place(k) }; if (y > Y && taps.some(([t]) => abs(px(t) - x) < 45)) return venturi(); return null;
      };
      f.flow = { inlet: [px(0), Y - H + 8, Y + H - 8], out: px(1), at: (x, y) => { const k = (x - X0) / W; if (k < 0 || k > 1 || abs(y - Y) > top(k) - 3) return null; const u = 5 * D.speed(k), da = -(1 - v.r) * pinching(k) / W; return [u, u * (y - Y) / D.area(k) * da]; } };
      terms(f, 'steady, one-dimensional, incompressible flow without friction. The tube does not disturb the flow. Water at 998 kg/m³.');
      return `The Pitot tube reads ${fx(mm(D.qp), 1)} mm of water, which means ${fx(D.Vp, 1)} m/s where it stands. The Venturi reads ${fx(mm(D.drop), 1)} mm${v.r < 0.999 ? `, which gives V₁ = ${fx(v.V, 1)} m/s` : ''}.`;
    }
  });
})();
