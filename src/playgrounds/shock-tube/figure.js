(function () {
  const C = Play.calc, { G, nice, K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, solve, cut, num, terms, rows, OLD, tx, n, wrap, mix: blend } = Play.kit;
  const { sqrt, abs, min, max } = Math;
  /* ---------- a shock tube ---------- */
  /* One-dimensional and inviscid, calorically perfect gases: air (gamma = 1.4) at 15 °C in the driven part, air or helium in the
     driver. A 10 m tube, closed at both ends. The run ends when the head of the expansion reaches the left end or the reflected
     shock meets the contact surface: from then on the waves act on each other, which is not computed. */
  const TUBE = 10, A1 = 340.29, GAS = { Air: { g: 1.4, r: 1 }, Helium: { g: 5 / 3, r: 2077.1 / 287.05 } }, STATES = {};
  function burst(P, tr, gas, at) {     // p4/p1, T4/T1, the driver gas, the place of the diaphragm over the length
    const key = [P, tr, gas, at].join('|'); if (STATES[key]) return STATES[key];
    const { g, r } = GAS[gas], h = (g - 1) / 2, a4 = A1 * sqrt(tr * r * g / G), x0 = at * TUBE, u = m => 2 * A1 / (G + 1) * (m - 1 / m), p21 = m => 1 + 2 * G / (G + 1) * (m * m - 1);
    const most = solve(m => u(m) * h / a4 - 1, 1, 60), Ms = solve(m => p21(m) * (1 - h * u(m) / a4) ** (-g / h) - P, 1, most * (1 - 1e-9));      // the shock tube equation
    const p2 = p21(Ms), t2 = p2 * (2 + (G - 1) * Ms * Ms) / ((G + 1) * Ms * Ms), u2 = u(Ms), W = Ms * A1, a2 = A1 * sqrt(t2), a3 = a4 - h * u2, t3 = tr * (a3 / a4) ** 2;
    const k = Ms / (Ms * Ms - 1) * sqrt(1 + 2 * (G - 1) / (G + 1) ** 2 * (Ms * Ms - 1) * (G + 1 / (Ms * Ms))), Mr = (1 + sqrt(1 + 4 * k * k)) / (2 * k), Wr = Mr * a2 - u2, p5 = p2 * p21(Mr), t5 = t2 * p21(Mr) * (2 + (G - 1) * Mr * Mr) / ((G + 1) * Mr * Mr);
    const hit = (TUBE - x0) / W, head = x0 / a4, meet = (TUBE - x0 + Wr * hit) / (u2 + Wr), end = min(head, meet), old = Object.keys(STATES); if (old.length > 60) delete STATES[old[0]];
    return (STATES[key] = { P, tr, g, h, r, a4, x0, Ms, p2, t2, u2, W, a2, a3, t3, Mr, Wr, p5, t5, hit, head, meet, end, tail: u2 - a3 });
  }
  function gasAt(s, x, t) {            // region, p/p1, T/T1, rho/rho1 and the speed of the gas, at x (m) and t (s)
    const make = (n, p, T, u, r = 1) => ({ n, p, T, u, d: p / T / r }), d = x - s.x0;
    if (t <= 0 ? d < 0 : d < -s.a4 * t) return make(4, s.P, s.tr, 0, s.r); if (t <= 0) return make(1, 1, 1, 0);
    if (d < s.tail * t) { const u = 2 / (s.g + 1) * (s.a4 + d / t), q = 1 - s.h * u / s.a4; return make('fan', s.P * q ** (s.g / s.h), s.tr * q * q, u, s.r); }
    if (d < s.u2 * t) return make(3, s.p2, s.t3, s.u2, s.r);
    if (t < s.hit) return d < s.W * t ? make(2, s.p2, s.t2, s.u2) : make(1, 1, 1, 0);
    return x < TUBE - s.Wr * (t - s.hit) ? make(2, s.p2, s.t2, s.u2) : make(5, s.p5, s.t5, 0);
  }
  function carried(s, x, t) {          // where the gas that was at x is at the time t
    const d = x - s.x0; if (d >= 0) { const a = d / s.W; if (t <= a) return x; const y = x + s.u2 * (t - a); if (t <= s.hit) return y; const b = (TUBE + s.Wr * s.hit - x + s.u2 * a) / (s.u2 + s.Wr); return t < b ? y : x + s.u2 * (b - a); }
    const a = -d / s.a4; if (t <= a) return x; const k = (s.g - 1) / (s.g + 1), c = s.a4 / k, q = s.a4 / s.h, b = a * (c / (q - s.tail)) ** (1 / k);      // x/t = q - c (a/t)^k inside the fan
    return t < b ? s.x0 + t * (q - c * (a / t) ** k) : s.x0 + s.tail * b + s.u2 * (t - b);
  }
  const SHOW = { Pressure: ['p', 'p/p_1', 1], Temperature: ['T', 'T/T_1', 1], Density: ['d', 'ρ/ρ_1', 1], 'Gas speed': ['u', 'u, m/s', 0] };
  Play.add({
    id: 'shock-tube', name: 'Shock tube',
    params: [num('t', 'Time, % of the run', 45, 0, 100, 1, [0, 100, 0.5]), num('P', 'Pressure ratio p₄/p₁', 10, 1.5, 200, 1, [1.5, 100, 0.5]), num('T', 'Temperature ratio T₄/T₁', 1, 0.5, 4, 0.1), num('at', 'Diaphragm at x/L', 0.6, 0.3, 0.8, 0.05),
      { name: 'gas', label: 'Driver gas', v: 'Air', of: ['Air', 'Helium'] }, { name: 'plot', label: 'Plot', v: 'Pressure', of: Object.keys(SHOW) }],
    play: {
      about: 'Burst a diaphragm between high and low pressure: a shock runs one way and an expansion the other, side by side with the x–t diagram.', still: true,
      runs: [
        { name: 'Burst the diaphragm', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: 100 }, s: 9 }] },
        { name: 'Raise p₄', path: v => [{ set: { P: 2 }, s: 1 }, { set: { P: 100 }, s: 7 }, { set: { P: v.P }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Behind the shock', ask: 'Air at 10 p₁ on the left, p₁ on the right. The diaphragm bursts. What is the pressure behind the shock?', pick: ['About 3 p₁', 'About 5.5 p₁', '10 p₁'], right: 0, from: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 0, plot: 'Pressure' }, set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 50, plot: 'Pressure' }, then: 'About 2.8 p₁. The shock raises p₁ and the expansion lowers p₄ until both sides have the same pressure and speed. It lies near √10, not at the mean.' },
        { name: 'Ten times the pressure', ask: 'At p₄/p₁ = 10 the shock Mach number is 1.6. What is it at p₄/p₁ = 100?', pick: ['About 2.4', 'About 5', 'About 16'], right: 0, from: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 45 }, set: { P: 100, T: 1, gas: 'Air', at: 0.6, t: 45 }, vs: true, then: 'Only about 2.4. Much of the pressure is spent on moving the driver gas itself. Even an infinite ratio of cold air gives a limit of 6.2.' },
        { name: 'The contact surface', ask: 'The two gases touch at the contact surface. What is the same on its two sides?', pick: ['p and T', 'p and u', 'T and ρ'], right: 1, from: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 60, plot: 'Pressure' }, set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 60, plot: 'Temperature' }, then: 'Pressure and speed. The temperature jumps: the shock heated the gas on the right, and the expansion cooled the gas on the left.' },
        { name: 'Helium', ask: 'Same pressure ratio, but the driver gas is helium instead of air. What happens to the shock?', pick: ['Stronger', 'The same', 'Weaker'], right: 0, from: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 80, plot: 'Pressure' }, set: { P: 10, T: 1, gas: 'Helium', at: 0.6, t: 80, plot: 'Pressure' }, vs: true, then: 'Stronger. Sound is three times faster in helium, so it loses less pressure in getting up to speed. Heating the driver gas works in the same way.' },
        { name: 'At the closed end', ask: 'The shock reaches the closed end and reflects. What is the pressure rise there, compared with the first one, p₂ − p₁?', pick: ['The same', 'Twice', 'More than twice'], right: 2, from: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 55, plot: 'Pressure' }, set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 95, plot: 'Pressure' }, then: 'More than twice. Sound waves double at a wall; a shock does more, because it reflects into gas that is already compressed and hot.' }
      ],
      lesson: [
        { say: 'High pressure on the left, region 4, and low pressure on the right, region 1. A diaphragm holds them apart. Nothing moves yet.', set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 0, plot: 'Pressure' } },
        { say: 'It bursts. A shock runs right into region 1 and an expansion runs left into region 4. The gray lines move with the gas: they crowd behind the shock.', set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 40, plot: 'Pressure' } },
        { say: 'In the x–t diagram each wave is a line. A flatter line is a faster wave. The orange line is now; the plot below is the cut along it.', set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 60, plot: 'Pressure' } },
        { say: 'Pressure is the same in regions 2 and 3, but not the temperature: 2 was heated by the shock and 3 cooled by the expansion. The contact surface lies between.', set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 60, plot: 'Temperature' } },
        { say: 'At the closed end the gas must stop, so a second shock runs back. Region 5 behind it is at rest, hot and dense. That is where chemistry is measured.', set: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 95, plot: 'Temperature' } },
        { say: 'For a stronger shock use a light or hot driver gas. Case A is air and case B helium, at the same p₄/p₁ and the same time.', from: { P: 10, T: 1, gas: 'Air', at: 0.6, t: 60, plot: 'Pressure' }, set: { P: 10, T: 1, gas: 'Helium', at: 0.6, t: 80, plot: 'Pressure' }, vs: true }
      ]
    },
    make(f, v) {
      const s = burst(v.P, v.T, v.gas, v.at), t = s.end * v.t / 100, old = v.ref && burst(v.ref.P, v.ref.T, v.ref.gas, v.ref.at), to = old && min(t, old.end), L = 90, W = 940, px = x => L + W * x / TUBE, [key, label, rest] = SHOW[v.plot];
      // the tube, shaded by what is plotted
      const wave = s => t => { const l = [s.x0 - s.a4 * t, ...range(9, i => s.x0 + (-s.a4 + (s.tail + s.a4) * (i + 1) / 9) * t), s.x0 + s.u2 * t]; l.push(t < s.hit ? s.x0 + s.W * t : TUBE - s.Wr * (t - s.hit)); return l; };
      const states = s => [gasAt(s, 0, 0), gasAt(s, TUBE, 0), ...(s.end > 0 ? [{ p: s.p2, T: s.t2, d: s.p2 / s.t2, u: s.u2 }, { p: s.p2, T: s.t3, d: s.p2 / s.t3 / s.r, u: s.u2 }, ...(s.hit < s.end ? [{ p: s.p5, T: s.t5, d: s.p5 / s.t5, u: 0 }] : [])] : [])];
      const all = states(s).map(q => q[key]), lo = min(...all), hi = max(...all), hue = q => { const k = v.plot === 'Pressure' || v.plot === 'Density' ? Math.log(q / lo) / Math.log(hi / lo) : (q - lo) / (hi - lo); return blend(k, 'flow-sub', 'flow-fast'); };
      const ends = t > 0 ? [0, ...wave(s)(t), TUBE] : [0, s.x0, TUBE], y0 = 62, y1 = 158;
      ends.slice(1).forEach((b, i) => { const a = ends[i]; if (b - a < 1e-6) return; f.line([[px(a), y0], [px(b) + 0.6, y0], [px(b) + 0.6, y1], [px(a), y1]], { c: hue(gasAt(s, (a + b) / 2, t)[key]), w: 0.1, area: true }); });
      range(39, i => (i + 1) * TUBE / 40).forEach(x => { const q = px(carried(s, x, t)); f.line([[q, y0 + 14], [q, y1 - 14]], { w: 1.5, c: GRAY }); });
      const front = t < s.hit ? s.x0 + s.W * t : TUBE - s.Wr * (t - s.hit), touch = s.x0 + s.u2 * t;
      if (t > 0) f.line([[px(touch), y0], [px(touch), y1]], { c: GREEN, w: 4, dash: 'dash' }).line([[px(front), y0], [px(front), y1]], { c: RED, w: 6 }); else f.line([[px(s.x0), y0], [px(s.x0), y1]], { w: 6 });
      f.line([[px(0), y0], [px(TUBE), y0], [px(TUBE), y1], [px(0), y1], [px(0), y0], [px(TUBE), y0]], { w: 6 });
      f.text(L, 30, `${v.gas} at ${+v.P.toFixed(1)} p_1`, { at: 0, size: 26 }).text(px(TUBE), 30, 'Air at p_1, 15 °C', { at: 1, size: 26 }).text(px(s.x0), 30, t > 0 ? '' : 'Diaphragm', { size: 26 });
      // x-t diagram
      const top = f.reach(1, max(s.end, old ? old.end : 0) * 1e3 * 1.04), st = nice(top / 3.5), Q = f.axes({ x: L, y: 205, w: W, h: 235, xr: [0, TUBE], yr: [0, top], xt: [], yt: range(Math.floor(top / st + 1e-9) + 1, i => i * st), dy: st < 1 ? 1 : 0, xl: '', yl: '' }), T = s.end * 1e3;
      f.text(L + 16, 196, 't, ms', { at: 0, size: 24 });
      const lines = (s, look) => { const e = s.end, q = (x, t) => Q(x, t * 1e3); range(look ? 2 : 6, i => (look ? i : i / 5)).forEach(i => f.line([q(s.x0, 0), q(s.x0 + (-s.a4 + (s.tail + s.a4) * i) * e, e)], look || { c: BLUE, w: i === 0 || i === 1 ? 4 : 2 })); f.line([q(s.x0, 0), q(s.x0 + s.u2 * e, e)], look || { c: GREEN, w: 4, dash: 'dash' }); f.line(s.hit < e ? [q(s.x0, 0), q(TUBE, s.hit), q(TUBE - s.Wr * (e - s.hit), e)] : [q(s.x0, 0), q(s.x0 + s.W * e, e)], look || { c: RED, w: 5 }); };
      if (old) lines(old, OLD); lines(s); f.line([Q(TUBE, 0), Q(TUBE, top)], { w: 3 }); f.line([Q(0, t * 1e3), Q(TUBE, t * 1e3)], { c: ORANGE, w: 4 });
      const spot = (n, x, tt, c) => { const q = Q(x, tt * 1e3); f.text(q[0], q[1], String(n), { size: 28, c }); }, e = s.end, u = min(e, s.hit);
      spot(4, (s.x0 - s.a4 * e * 0.45) * 0.4, e * 0.4, K); spot(1, s.x0 + (TUBE - s.x0) * 0.8, s.hit < e * 1.6 ? min(e, s.hit) * 0.3 : e * 0.4, K); spot(3, s.x0 + (max(s.tail, -s.a4) + s.u2) / 2 * e * 0.85, e * 0.85, K); spot(2, s.x0 + (s.u2 + s.W) / 2 * u * 0.86, u * 0.86, K); if (s.hit < e * 0.9) spot(5, TUBE - s.Wr * (e - s.hit) * 0.22, s.hit + (e - s.hit) * 0.75, K);
      // the cut at this time
      const roof = f.reach(0, max(hi, ...(old ? states(old).map(q => q[key]) : [])) * 1.05), sy = nice(roof / 3.5), low = 0, R = f.axes({ x: L, y: 510, w: W, h: 215, xr: [0, TUBE], yr: [low, roof], xt: range(6, i => i * 2), yt: range(Math.floor(roof / sy + 1e-9) + 1, i => i * sy), dx: 0, dy: sy < 1 ? 1 : 0, xl: 'x, m', yl: '' });
      f.text(L + 16, 490, label + (v.plot === 'Gas speed' ? '' : `, ${v.plot.toLowerCase()}`), { at: 0, size: 26, c: BLUE });
      const cut = (s, t, look) => { const x = t > 0 ? wave(s)(t) : [s.x0], l = [R(0, gasAt(s, 0, t)[key])]; x.forEach((q, i) => { const jump = t <= 0 || i >= x.length - 2; if (jump) l.push(R(q, gasAt(s, q - 1e-7, t)[key]), R(q, gasAt(s, q + 1e-7, t)[key])); else l.push(R(q, gasAt(s, q, t)[key])); }); l.push(R(TUBE, gasAt(s, TUBE - 1e-9, t)[key])); f.line(l, look); };
      if (old) cut(old, to, OLD); cut(s, t, { c: BLUE });
      const facts = (s, t) => [['Time', `${fx(t * 1e3, 2)} ms`, ORANGE], ['Shock Mach number M_s', fx(s.Ms, 3), RED], ['Shock speed', `${fx(s.W, 0)} m/s`, RED], ['p_2/p_1 = p_3/p_1', fx(s.p2, 2)], ['Gas speed u_2 = u_3', `${fx(s.u2, 0)} m/s`, GREEN], ['T_2/T_1', fx(s.t2, 2)], ['T_3/T_1', fx(s.t3, 2)], ['Reflected: p_5/p_1', fx(s.p5, 2)], ['Reflected: T_5/T_1', fx(s.t5, 2)]];
      rows(f, 1120, 245, facts(s, t), v, old && facts(old, to));
      f.text(1120, 640, 'Shock', { at: 0, size: 24, c: RED }).text(1210, 640, 'Contact surface', { at: 0, size: 24, c: GREEN }).text(1410, 640, 'Expansion', { at: 0, size: 24, c: BLUE });
      const hot = s.hit < s.end ? s.t5 : s.t2; if (hot * 288.15 > 1000) wrap(f, 1120, 692, [`Region ${s.hit < s.end ? 5 : 2} is at ${fx(hot * 288.15, 0)} K here. Above`, 'about 800 K, γ falls and air gets less hot.'], { c: RED, size: 24 });
      // what a tap explains
      const mix = `${v.gas === 'Air' ? '1.4' : '5/3'}`, tubeEq = () => ({ title: `The shock, M_s = ${fx(s.Ms, 2)}`.replace('M_s', 'Mₛ'), tex: tx`\frac{p_4}{p_1}=\frac{p_2}{p_1}\left[1-\frac{\gamma_4-1}{2}\,\frac{u_2}{a_4}\right]^{-\frac{2\gamma_4}{\gamma_4-1}}\\ ${n(s.P, 1)}=${n(s.p2, 3)}\left[1-${n(s.h, 3)}\times\frac{${n(s.u2, 0)}}{${n(s.a4, 0)}}\right]^{-${n(s.g / s.h, 1)}}\ \Rightarrow\ M_s=${n(s.Ms, 3)}`, say: `Solved for the shock whose p₂ and u₂ match the expanded driver gas. It runs at ${fx(s.W, 0)} m/s.` });
      const two = () => ({ title: 'Region 2: behind the shock', tex: tx`\frac{p_2}{p_1}=1+\tfrac{2.8}{2.4}(M_s^2-1)=${n(s.p2, 2)},\qquad u_2=\frac{2a_1}{2.4}\left(M_s-\frac1{M_s}\right)=${n(s.u2, 0)}\ \text{m/s}\\ \frac{T_2}{T_1}=\frac{p_2}{p_1}\,\frac{2+0.4M_s^2}{2.4M_s^2}=${n(s.t2, 3)}`, say: `The shock sets the still gas moving at ${fx(s.u2, 0)} m/s, here M = ${fx(s.u2 / s.a2, 2)}.` });
      const three = () => ({ title: 'Region 3: expanded driver gas', tex: tx`a_3=a_4-\tfrac{\gamma_4-1}{2}\,u_3=${n(s.a4, 0)}-${n(s.h, 3)}\times${n(s.u2, 0)}=${n(s.a3, 0)}\ \text{m/s}\\ \frac{T_3}{T_4}=\left(\frac{a_3}{a_4}\right)^2=${n(s.t3 / s.tr, 3)},\qquad \frac{p_3}{p_4}=\left(\frac{T_3}{T_4}\right)^{\frac{\gamma_4}{\gamma_4-1}}=${n(s.p2 / s.P, 3)}`, say: `Isentropic, γ₄ = ${mix}. The driver gas cools as it expands to the pressure of region 2.` });
      const five = () => ({ title: 'Region 5: behind the reflected shock', tex: tx`\frac{M_r}{M_r^2-1}=\frac{M_s}{M_s^2-1}\sqrt{1+\frac{2(0.4)}{2.4^2}(M_s^2-1)\left(1.4+\frac1{M_s^2}\right)}\ \Rightarrow\ M_r=${n(s.Mr, 3)}\\ \frac{p_5}{p_1}=\frac{p_2}{p_1}\left[1+\tfrac{2.8}{2.4}(M_r^2-1)\right]=${n(s.p5, 2)},\qquad \frac{T_5}{T_1}=${n(s.t5, 2)}`, say: 'The reflected shock has just the strength that brings the gas to rest at the closed end.' });
      const contact = () => ({ title: 'Contact surface', tex: tx`p_3=p_2=${n(s.p2, 2)}\,p_1,\qquad u_3=u_2=${n(s.u2, 0)}\ \text{m/s}\\ T_3=${n(s.t3, 2)}\,T_1\ \ne\ T_2=${n(s.t2, 2)}\,T_1`, say: 'The gases do not mix here. Pressure and speed must match; temperature, density and entropy need not.' });
      const still = q => ({ title: `Region ${q}: not reached yet`, tex: q === 1 ? tx`a_1=\sqrt{\gamma_1R_1T_1}=340\ \text{m/s},\qquad u_1=0` : tx`a_4=a_1\sqrt{\frac{\gamma_4R_4T_4}{\gamma_1R_1T_1}}=${n(s.a4, 0)}\ \text{m/s},\qquad u_4=0`, say: q === 1 ? 'No signal can run ahead of the shock, so this gas is still at rest.' : 'The head of the expansion runs into this gas at the speed of sound a₄. Until then it is at rest.' });
      const fan = (x, t) => { const q = gasAt(s, x, t); return { title: 'Inside the expansion', tex: tx`u=\frac{2}{\gamma_4+1}\left(a_4+\frac{x-x_0}{t}\right)=\frac{2}{${n(s.g + 1, 2)}}\left(${n(s.a4, 0)}${x < s.x0 ? '-' : '+'}${n(abs(x - s.x0) / t, 0)}\right)=${n(q.u, 0)}\ \text{m/s}\\ \frac{p}{p_4}=\left[1-\tfrac{\gamma_4-1}{2}\frac{u}{a_4}\right]^{\frac{2\gamma_4}{\gamma_4-1}}=${n(q.p / s.P, 3)}`, say: 'Everything depends on (x − x₀)/t alone, so the fan only stretches as time goes on.' }; };
      const tell = (x, t) => { if (t < 1e-9) return x < s.x0 ? still(4) : still(1); const near = 0.11; if (abs(x - s.x0 - s.u2 * t) < near) return contact(); const w = t < s.hit ? s.x0 + s.W * t : TUBE - s.Wr * (t - s.hit); if (abs(x - w) < near) return t < s.hit ? tubeEq() : five(); const q = gasAt(s, x, t).n; return q === 2 ? two() : q === 3 ? three() : q === 5 ? five() : q === 'fan' ? fan(x, t) : still(q); };
      const table = [() => ({ title: 'Where the waves are now', tex: tx`x_{\text{shock}}=x_0+M_sa_1t,\qquad x_{\text{contact}}=x_0+u_2t,\qquad x_{\text{head}}=x_0-a_4t\\ t=${n(t * 1e3, 2)}\ \text{ms},\qquad x_0=${n(s.x0, 1)}\ \text{m}`, say: `The run ends at ${fx(s.end * 1e3, 2)} ms, when ${s.head < s.meet ? 'the expansion reaches the left end' : 'the reflected shock meets the contact surface'}.` }), tubeEq, tubeEq, two, two, two, three, five, five];
      f.tip = (x, y) => {
        if (x > 1105 && y > 222 && y < 590) return table[max(0, min(8, Math.round((y - 245) / 40)))](); if (x < L - 8 || x > L + W + 8) return null; const X = max(0, min(TUBE, (x - L) / W * TUBE));
        if (y > y0 - 10 && y < y1 + 10) return tell(X, t); if (y > 200 && y < 445) return tell(X, min(s.end, max(0, (Q(0, 0)[1] - y) / 235 * top / 1e3))); return y > 500 && y < 760 ? tell(X, t) : null;
      };
      terms(f, 'one-dimensional, inviscid, perfect gases with constant γ, instant burst. A 10 m tube; the run stops before waves meet each other.');
      return `Mₛ = ${fx(s.Ms, 2)} from the shock tube equation. The run ends at ${fx(s.end * 1e3, 1)} ms, when ${s.head < s.meet ? 'the expansion reaches the left end' : 'the reflected shock meets the contact surface'}. Real tubes give a weaker shock, because of the walls and the time the diaphragm takes to open.`;
    }
  });
})();
