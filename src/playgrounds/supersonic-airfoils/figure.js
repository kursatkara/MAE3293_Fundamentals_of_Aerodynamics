(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, stream, cut, num, T0, nice, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, tan, atan, sqrt, abs, min, max, hypot, atan2 } = Math;
  /* ---------- a flat plate or a diamond airfoil at an angle of attack ---------- */
  /* Shock-expansion theory (diamond() in shared/figures.js) against linear theory. The half-angle 0 is the flat plate. Each side is
     drawn in its own coordinates: x along the stream, h away from the airfoil, directions positive away from the airfoil. The waves
     of one side are followed up to the point where two of them meet. Every wave leans downstream, so the flow left of that point is
     known; right of it the drawing keeps only what lies between the airfoil and the streamline through the point. */
  const CX = 470, Y = 275, CHORD = 380, HALF = 218, LEFT = 60, FAR = 1040, LIMIT = 20;
  const few = (o, k, make) => { if (k in o) return o[k]; const old = Object.keys(o); if (old.length > 60) delete o[old[0]]; return (o[k] = make()); };
  function wave(M, th) {               // one turn: { kind, M, first, last, rays }; first and last = angles of its edges from the flow ahead
    if (abs(th) < 1e-9) return { kind: 'none', M, first: C.mu(M), last: C.mu(M) };
    if (th > 0) { const w = C.shock(M, th); return { kind: 'shock', ...w, first: w.b, last: w.b }; }
    const n0 = C.nu(M), m1 = th > -1e-6 ? M : C.fan(M, -th).M, rays = range(17, i => { const m = M + (m1 - M) * i / 16, dir = n0 - C.nu(m); return { M: m, dir, a: dir + C.mu(m) }; });
    return { kind: 'fan', M: m1, rays, first: rays[0].a, last: rays[16].a };
  }
  const exact = {}, curves = {};
  const linear = (M, a, e) => { const B = sqrt(M * M - 1), t = tan(e); return { cp: [2 * (t - a) / B, -2 * (t + a) / B, 2 * (t + a) / B, 2 * (a - t) / B], cl: 4 * a / B, cd: 4 * (a * a + t * t) / B }; };
  function solved(v) {
    return few(exact, [v.M, v.a, v.e].join('|'), () => {
      const a = rad(v.a), e = rad(v.e), r = C.diamond(v.M, a, e), z = tan(e) / 2, at = (x, h) => [x * cos(a) + h * sin(a), h * cos(a) - x * sin(a)];
      // moment about the leading edge from the pressure on each face, which acts at its middle; nose up is positive
      let N = 0, m = 0; [[0.25, z / 2, -1, tan(e)], [0.75, z / 2, -1, -tan(e)], [0.25, -z / 2, 1, tan(e)], [0.75, -z / 2, 1, -tan(e)]].forEach(([x, h, up, slope], i) => { const cn = up * r.cp[i] / 2, ca = slope * r.cp[i] / 2; N += cn; m += h * ca - x * cn; });
      const sides = [1, -1].map(k => {
        const [f, g] = k > 0 ? [r.f[0], r.f[1]] : [r.f[2], r.f[3]], turn = [e - k * a, -2 * e, k > 0 ? r.d - r.up : r.lo - r.d], P = [at(-0.5, 0), at(0, k * z), at(0.5, 0)].map(q => [q[0] * CHORD, k * q[1] * CHORD]);
        const dir = [0, turn[0], turn[0] + turn[1], k * r.d], w = [wave(v.M, turn[0]), wave(f.M, turn[1]), wave(g.M, turn[2])];
        // the state at a point of this side: { M, dir, zone }; zone 0 = free stream, 1 and 2 = the faces, 3 = behind the airfoil
        const state = (x, h) => {
          // the last wave that the point has reached decides, since beyond a meeting point the lines of the earlier ones no longer count
          let z = 0; for (let i = 2; i >= 0; i--) {
            if (w[i].kind === 'none' || x <= P[i][0]) continue; const q = atan2(h - P[i][1], x - P[i][0]) - dir[i]; if (q > w[i].first) continue;
            if (w[i].kind === 'fan' && q > w[i].last) { const R = w[i].rays, j = max(1, R.findIndex(r => r.a <= q)), t = (q - R[j - 1].a) / (R[j].a - R[j - 1].a); return { M: R[j - 1].M + (R[j].M - R[j - 1].M) * t, dir: dir[i] + R[j - 1].dir + (R[j].dir - R[j - 1].dir) * t, zone: i + 1, fan: i }; }
            z = i + 1; break;
          }
          while (z < 3 && w[z].kind === 'none' && x > P[z][0] && (z || w[0].kind === 'none')) z++;
          return { M: z ? w[z - 1].M : v.M, dir: dir[z], zone: z };
        };
        const vel = (x, h) => { const s = state(x, h); return [cos(s.dir), sin(s.dir)]; };
        // where two neighboring waves meet, and the streamline that leaves that point
        const lids = [], real = [0, 1, 2].filter(i => w[i].kind !== 'none');
        real.slice(1).forEach((j, i0) => { const i = real[i0], p = dir[i] + w[i].last, q = dir[j] + w[j].first, D = sin(q - p); if (D < 1e-6) return; const l = ((P[j][0] - P[i][0]) * sin(q) - (P[j][1] - P[i][1]) * cos(q)) / D * 0.995, m = [P[i][0] + l * cos(p), P[i][1] + l * sin(p)]; if (l > 0 && m[1] < HALF && m[0] < FAR - CX) lids.push(stream(vel, m, z => z[0] > FAR - CX, 6)); });
        return { k, P, dir, w, state, vel, lids, z };
      });
      return { ...r, a, e, sides, lin: linear(v.M, a, e), xcp: abs(N) > 1e-6 ? -m / N : null, cn: N, cm: m };
    });
  }
  const curve = (M, e) => few(curves, M + '|' + e, () => range(LIMIT + 1, i => { try { const r = C.diamond(M, rad(i), rad(e)); return { a: i, cl: r.cl, cd: r.cd }; } catch (x) { if (!x.theory) throw x; return null; } }).filter(Boolean));
  const highest = v => { let a = 0; for (let x = 0; x <= LIMIT; x += 0.5) try { C.diamond(v.M, rad(x), rad(v.e)); a = x; } catch (z) { break; } return a; };
  const FACE = ['Upper front face', 'Upper rear face', 'Lower front face', 'Lower rear face'], AXES = { 'Lift against angle of attack': ['Lift coefficient c_l', 'α, degrees', q => q.a, q => q.cl], 'Drag against angle of attack': ['Wave drag coefficient c_d', 'α, degrees', q => q.a, q => q.cd], 'Drag polar': ['Lift coefficient c_l', 'c_d', q => q.cd, q => q.cl] };
  Play.add({
    id: 'supersonic-airfoils', name: 'Supersonic airfoils', theory: { solved, linear },
    params: [num('M', 'Mach number M∞', 2, 1.4, 5, 0.05), num('a', 'Angle of attack α, degrees', 4, 0, LIMIT, 0.5), num('e', 'Half-angle ε, degrees (0 = flat plate)', 5, 0, 15, 0.5), { name: 'plot', label: 'Curve', v: 'Lift against angle of attack', of: Object.keys(AXES) }],
    play: {
      about: 'A diamond airfoil, or a flat plate, in a supersonic stream. Turn it by the round handle at its nose, and change its thickness by the handle on its upper side.',
      runs: [
        { name: 'Sweep the angle of attack', path: v => [{ set: { a: 0 }, s: 1 }, { set: { a: highest(v) }, s: 7 }, { set: { a: v.a }, s: 1.5 }] },
        { name: 'Raise the Mach number', path: v => [{ set: { M: 5 }, s: 6 }, { set: { M: v.M }, s: 2 }] }
      ],
      steps: [
        { name: 'A plate without friction', ask: 'A flat plate flies at Mach 2 and α = 5°. We leave friction out. Does it have drag?', pick: ['No', 'Yes'], right: 1, from: { M: 2, a: 0, e: 0, plot: 'Drag against angle of attack' }, set: { M: 2, a: 5, e: 0, plot: 'Drag against angle of attack' }, then: 'Yes: c_d = 0.0177. The pressure is 1.32 p∞ below and 0.75 p∞ above, and the resulting force is normal to the plate, so it leans backward by α. This is wave drag due to lift.' },
        { name: 'A faster flight', ask: 'The plate stays at 5° while the Mach number rises from 2 to 4. What happens to the lift coefficient?', pick: ['It falls', 'It stays', 'It rises'], right: 0, from: { M: 2, a: 5, e: 0, plot: 'Lift against angle of attack' }, set: { M: 4, a: 5, e: 0, plot: 'Lift against angle of attack' }, vs: true, then: 'It falls, from 0.202 to 0.092. Linear theory has c_l = 4α/√(M∞² − 1). The lift itself still grows, because the dynamic pressure rises with M∞².' },
        { name: 'Give it thickness', ask: 'At Mach 2 and α = 4° the plate becomes a diamond with ε = 5°. What changes most?', pick: ['The lift', 'The drag', 'Both alike'], right: 1, from: { M: 2, a: 4, e: 0, plot: 'Drag against angle of attack' }, set: { M: 2, a: 4, e: 5, plot: 'Drag against angle of attack' }, vs: true, then: 'The drag: it rises from 0.0113 to 0.0294, while the lift changes by only 1.4%. In linear theory thickness adds the drag 4(t/c)²/√(M∞² − 1) and no lift at all. So supersonic airfoils are thin.' },
        { name: 'Where linear theory fails', ask: 'A plate at Mach 3 and α = 12°. How does the lift of linear theory compare with that of shock-expansion theory?', pick: ['Too low', 'The same', 'Too high'], right: 0, from: { M: 3, a: 2, e: 0, plot: 'Lift against angle of attack' }, set: { M: 3, a: 12, e: 0, plot: 'Lift against angle of attack' }, then: 'A little too low: 0.296 against 0.308. The pressures are much further off. Below, linear theory gives C_p = 0.148 instead of 0.213, and above −0.148 instead of −0.102. The two errors nearly cancel in the lift.' },
        { name: 'Where the lift acts', ask: 'In subsonic flow the lift of a thin airfoil acts at the quarter chord. Where does it act on a supersonic plate?', pick: ['Quarter chord', 'Half chord', 'Three-quarter chord'], right: 1, from: { M: 2, a: 0, e: 0, plot: 'Lift against angle of attack' }, set: { M: 2, a: 5, e: 0, plot: 'Lift against angle of attack' }, then: 'At half chord, because the pressure is uniform along each side. The center of pressure moves back when an airplane passes Mach 1, and the airplane has to be trimmed for it.' }
      ],
      lesson: [
        { say: 'A diamond airfoil at α = 0. Shocks at the nose raise the pressure on the front faces, and fans at the shoulders lower it on the rear faces. Lift is zero, but the pressure pushes backward on both: wave drag.', set: { M: 2, a: 0, e: 5, plot: 'Drag against angle of attack' } },
        { say: 'Turn the airfoil to α = 4°. The lower shock grows stronger and the upper one weaker. The pressure difference between the lower and the upper side is the lift, the orange arrow.', set: { M: 2, a: 4, e: 5, plot: 'Lift against angle of attack' } },
        { say: 'At α = ε = 5° the upper front face is parallel to the stream. Nothing turns the flow there, so the upper shock is gone and that face has p∞.', set: { M: 2, a: 5, e: 5, plot: 'Lift against angle of attack' } },
        { say: 'Beyond that, at 8°, the upper side expands at the nose as well. Behind the trailing edge both streams must have one pressure and one direction; the dashed line between them is a slip line.', set: { M: 2, a: 8, e: 5, plot: 'Lift against angle of attack' } },
        { say: 'The dashed lines in the plots are linear theory: C_p = ±2θ/√(M∞² − 1) on each face, for the angle θ between the face and the stream. For thin airfoils at small angles it is close.', set: { M: 2, a: 2, e: 2, plot: 'Drag polar' } },
        { say: 'At Mach 3, ε = 10° and α = 15° it is not. Linear theory gives 0.141 for the drag coefficient, shock-expansion theory 0.171.', set: { M: 3, a: 15, e: 10, plot: 'Drag polar' } }
      ]
    },
    make(f, v) {
      const s = solved(v), old = v.ref && solved(v.ref), { a, e, lin } = s, put = (k, q) => [CX + q[0], Y - k * q[1]], [U, L] = s.sides, plate = v.e === 0;
      const nose = put(1, U.P[0]), top = put(1, U.P[1]), tail = put(1, U.P[2]), low = put(-1, L.P[1]);
      const roof = (S, x) => S.lids.reduce((h, l) => { if (x - CX < l[0][0]) return h; const i = l.findIndex(q => q[0] >= x - CX); return min(h, l[i < 0 ? l.length - 1 : i][1]); }, HALF);
      const upper = (x, y) => (x < nose[0] ? y <= nose[1] : x > tail[0] ? y <= tail[1] - tan(s.d) * (x - tail[0]) : y <= nose[1] + (tail[1] - nose[1]) * (x - nose[0]) / (tail[0] - nose[0]));
      const at = (x, y) => { const S = upper(x, y) ? U : L, h = S.k * (Y - y), i = x < CX + S.P[1][0] ? 0 : 1; if (x < LEFT || x > FAR || h > roof(S, x) + 1) return null; if (x > nose[0] && x < tail[0] && h < S.P[i][1] + (S.P[i + 1][1] - S.P[i][1]) * (x - CX - S.P[i][0]) / (S.P[i + 1][0] - S.P[i][0]) - 0.5) return null; return { ...S.state(x - CX, h), S }; };
      if (!plate) f.line([nose, top, tail, low, nose], { ...BODY, w: 0 });
      for (const S of s.sides) {
        const top = HALF, foot = S.P[0][1];
        range(5, i => foot + (top - foot) * (i + 0.5) / 5).forEach(h => { const l = stream(S.vel, [LEFT - CX, h], q => q[0] > FAR - CX, 6, (x, h) => h > HALF || h > roof(S, x + CX) + 1); f.line(cut(l, 2).map(q => put(S.k, q)), { w: 2, c: GREEN }); });
        S.lids.forEach(l => { const p = cut(l.filter(q => q[1] <= roof(S, q[0] + CX) + 0.5), 3); f.line([[l[0][0], HALF], ...p].map(q => put(S.k, q)), { c: GRAY, w: 2.5, dash: 'dash' }); });
        const ray = (o, q, i) => { let l = 0; while (l < 1200) { const x = o[0] + l * cos(q), h = o[1] + l * sin(q); if (x + CX > FAR || x + CX < LEFT || h > roof(S, x + CX) || (l > 9 && S.w.some((w, j) => j > i && w.kind !== 'none' && S.state(x, h).zone > j))) break; l += 3; } return [o, [o[0] + l * cos(q), o[1] + l * sin(q)]].map(q => put(S.k, q)); };
        S.w.forEach((w, i) => { if (w.kind === 'shock') f.line(ray(S.P[i], S.dir[i] + w.b, i), { c: RED, w: 5 }); else if (w.kind === 'fan') w.rays.filter((r, j) => j % 4 === 0).forEach(r => f.line(ray(S.P[i], S.dir[i] + r.a, i), { c: BLUE, w: 2.2 })); else if (i === 0) f.line(ray(S.P[0], w.first, 3), { c: GRAY, w: 2.5, dash: 'dash' }); });
      }
      f.line([tail, [FAR, tail[1] - tan(s.d) * (FAR - tail[0])]], { c: GRAY, w: 2.5, dash: 'dash' });
      if (old && (old.a !== a || old.e !== e)) { const [A, B] = old.sides; f.line([put(1, A.P[0]), put(1, A.P[1]), put(1, A.P[2]), put(-1, B.P[1]), put(1, A.P[0])], OLD); }
      f.line(plate ? [nose, tail] : [nose, top, tail, low, nose], { w: plate ? 7 : 5 });
      f.arrow([LEFT, 28], [LEFT + 70, 28], { c: GREEN }).text(LEFT + 84, 28, `M_∞ = ${fx(v.M, 2)}`, { at: 0, size: 26, c: GREEN });
      if (U.lids.length || L.lids.length) f.text(FAR, 28, 'Empty regions: two waves have met there, not computed', { at: 1, size: 20, c: GRAY });
      // the faces by number, and the force at the center of pressure
      const mid = (p, q, k) => { const l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(p[0] + q[0]) / 2 + k * 24 * (q[1] - p[1]) / l, (p[1] + q[1]) / 2 - k * 24 * (q[0] - p[0]) / l]; };
      const half = [nose, top, tail, low], spots = plate ? [mid(nose, tail, 1), mid(nose, tail, -1)] : [mid(half[0], half[1], 1), mid(half[1], half[2], 1), mid(half[0], half[3], -1), mid(half[3], half[2], -1)];
      spots.forEach((q, i) => f.text(q[0] + (plate ? -70 : 0), q[1], plate ? ['Upper', 'Lower'][i] : String(i + 1), { size: 24, halo: true, c: i < (plate ? 1 : 2) ? BLUE : RED }));
      const size = hypot(s.cl, s.cd), from = s.xcp == null || s.xcp < -0.2 || s.xcp > 1.2 ? 0.5 : s.xcp, O = [nose[0] + from * (tail[0] - nose[0]), nose[1] + from * (tail[1] - nose[1])], long = min(170, 600 * size); if (size > 0.004) f.arrow(O, [O[0] + long * s.cd / size, O[1] - long * s.cl / size], { c: ORANGE, w: 6 });
      // the pressure along the chord
      const box = { x: 110, y: 565, w: 890, h: 215 }, both = (r, i) => [r.cp[i], r.cp[i + 1]], every = [...s.cp, ...lin.cp, ...(old ? old.cp : [])], hi = f.reach(0, max(0.05, ...every.map(q => -q)) * 1.1), down = f.reach(1, max(0.05, ...every) * 1.1), st = nice((hi + down) / 5), Q = f.axes({ ...box, xr: [0, 1], yr: [-down, hi], xt: [0, 0.25, 0.5, 0.75, 1], dx: 2, xl: '', yl: '', zero: true });
      for (let y = Math.ceil(-down / st) * st; y <= hi + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], fx(-y, st < 0.1 ? 2 : 1), { size: 24, at: 1 }); }
      f.text(126, 528, 'C_p along the chord, up is negative', { at: 0, size: 26 }).text(1000, 528, 'dashed: linear theory', { at: 1, size: 24 }).text(700, 528, 'lower', { at: 1, size: 26, c: RED }).text(620, 528, 'upper', { at: 1, size: 26, c: BLUE }).text(1000, box.y + box.h + 58, 'x/c', { at: 1, size: 26 });
      const step = c => [Q(0, -c[0]), Q(0.5, -c[0]), Q(0.5, -c[1]), Q(1, -c[1])];
      if (old) [0, 2].forEach(i => f.line(step(both(old, i)), OLD)); [[0, BLUE], [2, RED]].forEach(([i, c]) => f.line(step(both(lin, i)), { c, w: 2.5, dash: 'dash' }).line(step(both(s, i)), { c }));
      // lift and drag
      const [name, under, xOf, yOf] = AXES[v.plot], all = curve(v.M, v.e), polar = v.plot === 'Drag polar', flat = range(LIMIT + 1, i => ({ a: i, ...linear(v.M, rad(i), e) })), lines = polar ? flat.filter(q => q.a <= all[all.length - 1].a) : flat, was = old ? curve(v.ref.M, v.ref.e) : [];
      const xm = polar ? f.reach(2, max(...all.map(xOf), ...was.map(xOf)) * 1.02) : LIMIT, ym = f.reach(3, max(...all.map(yOf), ...lines.map(yOf), ...was.map(yOf)) * 1.05), sx = polar ? nice(xm / 3.5) : 5, sy = nice(ym / 5), R = f.axes({ x: 1200, y: 90, w: 310, h: 215, xr: [0, xm], yr: [0, ym], xt: range(Math.floor(xm / sx + 1e-6) + 1, i => i * sx), yt: range(Math.floor(ym / sy + 1e-6) + 1, i => i * sy), dx: polar ? (sx < 0.1 ? 2 : 1) : 0, dy: sy < 0.1 ? 2 : 1, xl: '', yl: '' });
      f.text(1200, 34, name, { at: 0, size: 26 }).text(1510, 366, under, { at: 1, size: 26 });
      const draw = (l, o) => f.line(l.map(q => R(xOf(q), yOf(q))), o), here = { a: v.a, cl: s.cl, cd: s.cd }; if (was.length) draw(was, OLD); draw(all, { c: ORANGE }); draw(lines, { c: K, w: 2.5, dash: 'dash' }); f.dot(R(xOf(here), yOf(here)), { c: ORANGE, w: 12 });
      const facts = s => [['Lift c_l', fx(s.cl, 4), ORANGE], ['Linear theory', fx(s.lin.cl, 4), GRAY], ['Wave drag c_d', fx(s.cd, 4), ORANGE], ['Linear theory', fx(s.lin.cd, 4), GRAY], ['Lift to drag', s.cd > 1e-9 ? fx(s.cl / s.cd, 2) : '–'], ['Center of pressure x/c', s.xcp == null ? '–' : fx(s.xcp, 3)], ['Lowest C_p', fx(min(...s.cp), 3), BLUE], ['Highest C_p', fx(max(...s.cp), 3), RED]];
      rows(f, 1130, 440, facts(s), v, old && facts(old));
      const near = (x, d) => Math.round(x * d) / d; f.handles = [{ name: 'a', x: nose[0], y: nose[1], to: (x, y) => max(0, min(LIMIT, near(deg(atan2(Y - y, max(20, CX - x))), 2))) }, { name: 'e', x: top[0], y: top[1], to: (x, y) => max(0, min(15, near(deg(atan(((x - CX) * sin(a) + (Y - y) * cos(a)) / (CHORD / 2))), 2))) }];
      // what a tap explains
      const B = sqrt(v.M * v.M - 1), turnOf = i => [e - a, -2 * e, e + a, -2 * e][i], word = i => (plate ? (i < 2 ? 'Upper side' : 'Lower side') : FACE[i]);
      const face = i => {
        if (plate) i = i < 2 ? 0 : 2; const q = s.f[i], th = deg(turnOf(i)), ahead = i % 2 ? s.f[i - 1] : { M: v.M, p: 1 }, S = i < 2 ? U : L, w = S.w[i % 2], j = i + 1, m = i % 2 ? i : '\\infty', angle = [t => t - a, t => -t - a, t => t + a, t => a - t][i](tan(e));
        const how = w.kind === 'shock' ? tx`\theta=${n(th, 1)}^\circ\ \Rightarrow\ \beta=${n(deg(w.b), 1)}^\circ,\quad M_{${j}}=${n(q.M, 3)}` : w.kind === 'fan' ? tx`\nu(M_{${j}})=\nu(M_{${m}})+${n(-th, 1)}^\circ=${n(deg(C.nu(q.M)), 2)}^\circ\ \Rightarrow\ M_{${j}}=${n(q.M, 3)}` : tx`\theta=0\ \Rightarrow\ M_{${j}}=M_{${m}}=${n(q.M, 3)}`;
        return { title: word(i), tex: tx`${how}\\ \frac{p_{${j}}}{p_\infty}=${i % 2 ? tx`\frac{p_{${j}}}{p_{${i}}}\cdot\frac{p_{${i}}}{p_\infty}=${n(q.p / ahead.p, 3)}\times ${n(ahead.p, 3)}=` : ''}${n(q.p, 3)},\qquad C_p=\frac{p_{${j}}/p_\infty-1}{0.7M_\infty^2}=${n(s.cp[i], 3)}\\ \text{linear:}\quad C_p=\frac{2\theta}{\sqrt{M_\infty^2-1}}=\frac{2(${n(angle, 4)})}{${n(B, 3)}}=${n(lin.cp[i], 3)}`, say: w.kind === 'shock' ? 'The flow turns into itself through an oblique shock.' : w.kind === 'fan' ? 'The flow turns away from itself through an expansion fan.' : 'The face is parallel to the flow ahead of it, so there is no wave.' };
      };
      const lift = () => ({ title: 'Lift coefficient', tex: plate ? tx`c_l=(C_{p,l}-C_{p,u})\cos\alpha=(${n(s.cp[2], 3)}${s.cp[0] > 0 ? '-' : '+'}${n(abs(s.cp[0]), 3)})\cos ${n(v.a, 1)}^\circ=${n(s.cl, 4)}\\ \text{linear:}\quad c_l=\frac{4\alpha}{\sqrt{M_\infty^2-1}}=\frac{4(${n(a, 4)})}{${n(B, 3)}}=${n(lin.cl, 4)}` : tx`c_n=\tfrac12\left(C_{p,3}+C_{p,4}-C_{p,1}-C_{p,2}\right)=${n(s.cn, 4)}\\ c_l=c_n\cos\alpha-c_a\sin\alpha=${n(s.cl, 4)}\\ \text{linear:}\quad c_l=\frac{4\alpha}{\sqrt{M_\infty^2-1}}=\frac{4(${n(a, 4)})}{${n(B, 3)}}=${n(lin.cl, 4)}`, say: 'In linear theory the lift depends on neither thickness nor camber. The angle is in radians.' });
      const drag = () => ({ title: 'Wave drag coefficient', tex: plate ? tx`c_d=(C_{p,l}-C_{p,u})\sin\alpha=c_l\tan\alpha=${n(s.cd, 4)}\\ \text{linear:}\quad c_d=\frac{4\alpha^2}{\sqrt{M_\infty^2-1}}=${n(lin.cd, 4)}` : tx`c_d=c_n\sin\alpha+c_a\cos\alpha=${n(s.cd, 4)}\\ \text{linear:}\quad c_d=\frac{4}{\sqrt{M_\infty^2-1}}\left[\alpha^2+\left(\frac tc\right)^2\right]=\frac{4}{${n(B, 3)}}\left[${n(a, 4)}^2+${n(tan(e), 4)}^2\right]=${n(lin.cd, 4)}`, say: 'One part belongs to the lift, one to the thickness. Friction is not included.' });
      const ratio = () => ({ title: 'Lift to drag', tex: s.cd > 1e-9 ? tx`\frac LD=\frac{c_l}{c_d}=\frac{${n(s.cl, 4)}}{${n(s.cd, 4)}}=${n(s.cl / s.cd, 2)}` : tx`c_l=c_d=0`, say: plate ? 'For a plate without friction it is 1/tan α.' : 'In linear theory it is largest where α equals the thickness ratio t/c.' });
      const center = () => ({ title: 'Center of pressure', tex: s.xcp == null ? tx`c_n=0` : tx`\frac{x_{cp}}{c}=-\frac{c_{m,LE}}{c_n}=\frac{${n(-s.cm, 4)}}{${n(s.cn, 4)}}=${n(s.xcp, 3)}`, say: 'The pressure is uniform on each face, so its force acts at the middle of the face. Linear theory gives 0.5.' });
      const lowest = () => face(s.cp.indexOf(min(...s.cp))), most = () => face(s.cp.indexOf(max(...s.cp))), table = [lift, lift, drag, drag, ratio, center, lowest, most];
      const free = () => ({ title: 'Free stream', tex: tx`M_\infty=${n(v.M, 2)},\qquad \mu=\sin^{-1}\frac1{M_\infty}=${n(deg(C.mu(v.M)), 1)}^\circ`, say: 'No signal of the airfoil reaches this region.' }), wake = () => ({ title: 'Behind the trailing edge', tex: tx`p_u=p_l=${n((U.w[2].p ?? C.fan(s.f[1].M, -(s.d - s.up))?.p ?? 1) * s.f[1].p, 3)}\,p_\infty,\qquad \text{direction}=${n(deg(s.d), 2)}^\circ`, say: 'The two streams have one pressure and one direction, but different speeds and total pressures: a slip line lies between them.' });
      f.tip = (x, y) => {
        if (x > 1115 && y > 415 && y < 765) return table[max(0, min(7, Math.round((y - 440) / 40)))](); if (x > 1130 && y < 390) return v.plot.startsWith('Drag against') ? drag() : lift(); if (x > 1110) return null;
        if (y > 510 && y < 810) { if (x < box.x || x > box.x + box.w) return null; const i = x < box.x + box.w / 2 ? 0 : 1, d = k => abs(Q(0, -s.cp[k])[1] - y); return face(d(i) <= d(i + 2) ? i : i + 2); }
        if (abs(y - Y) > HALF + 6) return null; const q = at(x, y); if (!q) return x > nose[0] && x < tail[0] && abs(y - Y) < 120 ? lift() : null; const at0 = q.S.k > 0 ? 0 : 2; return q.zone === 0 ? free() : q.zone === 3 ? wake() : face(at0 + q.zone - 1);
      };
      const speed = M => 330 * M / sqrt(T0(M)); f.flow = { inlet: [LEFT, Y - HALF + 2, Y + HALF - 2], out: FAR, at: (x, y) => { const q = at(x, y); return q ? [speed(q.M) * cos(q.dir), -q.S.k * speed(q.M) * sin(q.dir)] : null; } };
      terms(f, 'steady, plane, inviscid, γ = 1.4. Shock-expansion theory, with linear theory dashed. Angles are drawn to scale. No boundary layer.');
      return `c_l = ${fx(s.cl, 3)} and c_d = ${fx(s.cd, 4)}${s.cl > 1e-6 ? `, so L/D = ${fx(s.cl / s.cd, 1)}` : ''}. Linear theory gives ${fx(lin.cl, 3)} and ${fx(lin.cd, 4)}.`.replace(/c_l/, 'The lift coefficient').replace(/c_d/, 'the wave drag coefficient').replace('coefficient =', 'coefficient is').replace('coefficient =', 'coefficient is');
    }
  });
})();
