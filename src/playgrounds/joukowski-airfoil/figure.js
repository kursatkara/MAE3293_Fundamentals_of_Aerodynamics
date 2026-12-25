(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, solve, stream, cut, num, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, asin, atan2, sqrt, abs, min, max, hypot, PI, log } = Math;
  /* ---------- the Joukowski transformation z = ζ + λ²/ζ of a lifting cylinder ---------- */
  /* The circle passes through ζ = 1, the image of the trailing edge, and has its center at (-e, h). Lengths are in units of b, the
     distance of that point from the origin, and speeds in units of V∞. X = (ζ - ζ0) exp(-iα) are coordinates at the center of the circle
     with the free stream along the real axis, so the flow in them is that of the lifting cylinder. The circulation is positive clockwise.
     λ = 1 gives the airfoil; smaller values show the circle on its way to it. */
  const turn = ([x, y], t) => [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)], mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]], inv = ([x, y]) => { const q = x * x + y * y; return [x / q, -y / q]; };
  const shapes = {};
  function shape(e, h, l) {            // what does not depend on the flow: the outline, from the trailing edge along the upper side and back
    const key = [e, h, l].join('|'); if (shapes[key]) return shapes[key]; const old = Object.keys(shapes); if (old.length > 12) delete shapes[old[0]];
    const a = hypot(1 + e, h), beta = asin(h / a), map = z => { const w = inv(z); return [z[0] + l * l * w[0], z[1] + l * l * w[1]]; }, N = 720;
    const T = range(N + 1, i => -beta + 2 * PI * i / N), pts = T.map(t => map([-e + a * cos(t), h + a * sin(t)])), te = map([1, 0]);
    let nose = 0; pts.forEach((q, i) => { if (q[0] < pts[nose][0]) nose = i; }); const x0 = pts[nose][0], c = max(...pts.map(q => q[0])) - x0;
    const side = l => { let i = 0; return x => { while (i < l.length - 2 && l[i + 1][0] < x) i++; const [a, b] = [l[i], l[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); }; }, up = side(pts.slice(0, nose + 1).reverse()), lo = side(pts.slice(nose));
    let t = 0, m = 0; for (let i = 1; i < 300; i++) { const x = x0 + c * i / 300, u = up(x), w = lo(x); t = max(t, u - w); m = max(m, (u + w) / 2); }
    return (shapes[key] = { a, beta, map, T, pts, te, nose, x0, c, t: t / c, m: m / c });
  }
  function flow(v) {
    const { e, h, l } = v, al = rad(v.a), S = shape(e, h, l), { a, beta, map, c, x0 } = S, G = v.k / 100 * 4 * PI * a * sin(al + beta), k = G / (2 * PI), c0 = [-e, h];
    const velX = (x, y) => { const q = x * x + y * y, s = a * a / (q * q); return [1 - s * (x * x - y * y) + k * y / q, -2 * s * x * y - k * x / q]; };      // in the plane of the circle, stream along x
    const psi = (x, y) => { const q = x * x + y * y; return y * (1 - a * a / q) + k * log(sqrt(q) / a); };
    const zeta = X => { const q = turn(X, al); return [q[0] + c0[0], q[1] + c0[1]]; }, toX = z => turn([z[0] - c0[0], z[1] - c0[1]], -al);
    const stretch = z => { const w = inv(mul(z, z)); return [1 - l * l * w[0], -l * l * w[1]]; };                                        // dz/dζ
    const back = z => { const s = mul(z, z), d = [s[0] - 4 * l * l, s[1]], r = sqrt(hypot(...d)), t = atan2(d[1], d[0]) / 2, w = [r * cos(t), r * sin(t)], A = [(z[0] + w[0]) / 2, (z[1] + w[1]) / 2], B = [(z[0] - w[0]) / 2, (z[1] - w[1]) / 2]; return hypot(A[0] - c0[0], A[1] - c0[1]) > hypot(B[0] - c0[0], B[1] - c0[1]) ? A : B; };
    const slip = t => abs(2 * sin(t - al) + k / a), rate = t => hypot(...stretch([c0[0] + a * cos(t), c0[1] + a * sin(t)]));      // t = angle on the circle, in the ζ plane
    // where the transformation is singular the quotient is a limit: finite with the Kutta condition, infinite without
    const atEdge = l > 1 - 1e-9 ? (abs(v.k - 100) < 1e-9 || abs(sin(al + beta)) < 1e-12 ? cos(al + beta) / a : Infinity) : slip(-beta) / rate(-beta);
    const speed = t => { const r = rate(t); return r < 1e-7 ? (abs(t + beta) < 1e-6 || abs(t + beta - 2 * PI) < 1e-6 ? atEdge : slip(t) < 1e-7 ? NaN : Infinity) : slip(t) / r; };
    const vel = z => { const w = back(z), X = toX(w), u = velX(...X), s = turn(stretch(w), al), q = s[0] * s[0] + s[1] * s[1], r = mul(turn([u[0], -u[1]], 0), inv(s)), d = turn([r[0], r[1]], al); return q < 1e-12 ? [0, 0] : [d[0], -d[1]]; };
    const g = G / (4 * PI * a), stag = [[PI + asin(g), -1], [-asin(g), 1]].map(([t]) => t), cl = 2 * G / c;
    // moment about the origin from the theorem of Blasius, moved to the quarter chord; nose up is positive
    const M0 = 2 * PI * (-l * l * sin(2 * al) + k * turn(c0, -al)[0]), cm = -(M0 - G * turn([x0 + c / 4, 0], -al)[0]) * 2 / (c * c);
    return { ...S, l, al, G, k, g, velX, psi, zeta, toX, back, vel, slip, rate, speed, atEdge, stag, cl, cm, kutta: 8 * PI * a * sin(al + beta) / c };
  }
  Play.add({
    id: 'joukowski-airfoil', name: 'Joukowski airfoil', theory: { flow, shape },
    params: [num('e', 'Center of the circle, to the left: ε/b', 0.1, 0, 0.25, 0.01), num('h', 'Center of the circle, up: h/b', 0.1, 0, 0.2, 0.01), num('a', 'α, degrees', 5, -6, 14, 0.5), num('k', 'Circulation, % of the Kutta value', 100, 0, 150, 5), num('l', 'Transformation λ, 0 = circle, 1 = airfoil', 1, 0, 1, 0.02)],
    play: {
      about: 'Move the circle on the left and watch the airfoil on the right follow. Turn the circulation up until the flow leaves the trailing edge smoothly.',
      runs: [
        { name: 'Map the circle', path: v => [{ set: { l: 0 }, s: 1 }, { set: { l: 1 }, s: 7 }] },
        { name: 'Start the circulation', path: v => [{ set: { k: 0 }, s: 1 }, { set: { k: 100 }, s: 6 }] },
        { name: 'Sweep α', path: v => [{ set: { a: -4 }, s: 1 }, { set: { a: 12 }, s: 6 }, { set: { a: v.a }, s: 1.5 }] }
      ],
      steps: [
        { name: 'The Kutta condition', ask: 'At α = 8° without circulation the rear stagnation point lies on the upper side, and the air races around the sharp edge. We raise Γ. Where does that point go?', pick: ['Forward', 'Back to the trailing edge', 'It stays'], right: 1, from: { e: 0.1, h: 0, a: 8, k: 0, l: 1 }, set: { e: 0.1, h: 0, a: 8, k: 100, l: 1 }, then: 'Back to the trailing edge. It arrives there at one value only, Γ = 4πaV∞ sin(α + β). The Kutta condition picks this value, and with it the lift: cl = 0.954.' },
        { name: 'The speed at the edge', ask: 'With the Kutta condition the flow leaves the edge smoothly. We raise α from 0° to 8°. How fast is the air at the trailing edge?', pick: ['It stops there', 'A little slower than V∞', 'Infinitely fast'], right: 1, from: { e: 0.1, h: 0, a: 0, k: 100, l: 1 }, set: { e: 0.1, h: 0, a: 8, k: 100, l: 1 }, then: 'A little slower, 0.90 V∞. The edge of a Joukowski airfoil is a cusp: both sides meet at zero angle, so they leave with one finite speed. At an edge with an angle the speed would be zero.' },
        { name: 'Move the center up', ask: 'We move the center of the circle up to 0.1 b, at α = 4°. What happens to the lift coefficient?', pick: ['It more than doubles', 'It rises by 10%', 'It stays'], right: 0, from: { e: 0.1, h: 0, a: 4, k: 100, l: 1 }, set: { e: 0.1, h: 0.1, a: 4, k: 100, l: 1 }, vs: true, then: 'It more than doubles, from 0.48 to 1.10. The airfoil now has 4.5% camber, and its angle of zero lift is −5.2°. The price is a nose-down moment.' },
        { name: 'A thicker airfoil', ask: 'We go from 6% to 21.5% thickness, both symmetric at α = 4°. What happens to the lift coefficient in this inviscid flow?', pick: ['It falls', 'It stays', 'It rises by 11%'], right: 2, from: { e: 0.05, h: 0, a: 4, k: 100, l: 1 }, set: { e: 0.2, h: 0, a: 4, k: 100, l: 1 }, vs: true, then: 'It rises by 11%, from 0.459 to 0.511. The circle is larger while the chord hardly changes. In a real flow the boundary layer usually takes this gain away.' },
        { name: 'Back to the origin', ask: 'We put the center of the circle at the origin. What does the airfoil become?', pick: ['An ellipse', 'A flat plate', 'A circle'], right: 1, from: { e: 0.1, h: 0.1, a: 5, k: 100, l: 1 }, set: { e: 0, h: 0, a: 5, k: 100, l: 1 }, then: 'A flat plate of length 4b. Its lift coefficient is 2π sin α = 0.548. Without a round nose the speed at the front edge is infinite.' }
      ],
      lesson: [
        { say: 'We know the flow around a circle. With λ = 0 the transformation does nothing, so both windows show the same cylinder.', set: { e: 0.1, h: 0, a: 0, k: 100, l: 0 } },
        { say: 'Now add b²/ζ to every point ζ. The circle folds into an airfoil, and the streamlines go with it. The red point b becomes the sharp trailing edge.', set: { e: 0.1, h: 0, a: 0, k: 100, l: 1 } },
        { say: 'The center of the circle sets the shape. Further left: a thicker airfoil. Drag the center to try it.', set: { e: 0.2, h: 0, a: 0, k: 100, l: 1 } },
        { say: 'Up: camber. The circle still passes through b, now at the angle β below its center. The airfoil lifts at α = 0.', set: { e: 0.1, h: 0.1, a: 0, k: 100, l: 1 } },
        { say: 'Take the circulation away. This is also a solution, but the air must turn around the sharp edge at infinite speed. Viscosity does not allow that.', set: { e: 0.1, h: 0.1, a: 5, k: 0, l: 1 } },
        { say: 'With the Kutta value the rear stagnation point of the circle sits on b, and the flow leaves smoothly. Only this Γ does it.', set: { e: 0.1, h: 0.1, a: 5, k: 100, l: 1 } },
        { say: 'The lift curve is exact. Thin airfoil theory, the dashed line, has the same angle of zero lift, but this 12% airfoil gives 9% more lift.', set: { e: 0.1, h: 0.1, a: 5, k: 100, l: 1 } }
      ]
    },
    make(f, v) {
      const F = flow(v), old = v.ref && flow(v.ref), { al, a, beta } = F;
      // two windows: the plane of the circle and the plane of the airfoil, both turned so that the free stream is level
      const A = { o: [255, 235], u: 72, x: [55, 455] }, B = { o: [800, 235], u: 106, x: [520, 1080] }, top = 75, low = 405;
      const put = (W, p, t = al) => { const q = turn(p, -t); return [W.o[0] + W.u * q[0], W.o[1] - W.u * q[1]]; }, un = (W, x, y) => turn([(x - W.o[0]) / W.u, (W.o[1] - y) / W.u], al), seen = (W, q) => q[0] >= W.x[0] && q[0] <= W.x[1] && q[1] >= top && q[1] <= low;
      const line = (W, l, o) => { let part = []; const go = () => { if (part.length > 1) f.line(part, o); part = []; }; l.forEach(q => (seen(W, q) ? part.push(q) : go())); go(); };
      [A, B].forEach(W => f.line([[W.x[0], top], [W.x[1], top], [W.x[1], low], [W.x[0], low], [W.x[0], top]], { w: 1.5, c: 'line' }));
      f.text(55, 40, 'Circle, ζ plane', { at: 0, size: 26 }).text(520, 40, F.l > 0.999 ? 'Airfoil, z = ζ + b²/ζ' : `z = ζ + λ²b²/ζ, λ = ${fx(F.l, 2)}`, { at: 0, size: 26 });
      // the same streamlines in both planes, at equal steps of the stream function
      const on = (x, y) => hypot(x, y) < a * 0.999, both = (l, o, G = F, t = al) => { const Z = l.map(G.zeta); line(A, Z.map(z => put(A, z, t)), o); line(B, Z.map(z => put(B, G.map(z), t)), o); }, XL = 3.7, H = 0.045;
      for (let m = -9; m < 9; m++) { const p = (m + 0.5) * 0.4, y = solve(y => F.psi(-XL, y) - p, -9, 9); both(cut(stream(F.velX, [-XL, y], q => q[0] > XL, H, on), 2), { w: 2, c: GREEN }); }
      const divide = (G, o, t) => G.stag.forEach((s, i) => { const k = i ? 1 : -1, d = 0.012, p = [(G.a + d) * cos(s), (G.a + d) * sin(s)]; both([[G.a * cos(s), G.a * sin(s)], ...stream((x, y) => G.velX(x, y).map(z => k * z), p, q => abs(q[0]) > XL, 0.03, (x, y) => hypot(x, y) < G.a * 0.998)], o, G, t); });
      const ring = (G, W, o, t) => f.line(range(73, i => put(W, [-(W === A ? 1 : 0) * G.e0 + G.a * cos(2 * PI * i / 72), G.h0 + G.a * sin(2 * PI * i / 72)], t)), o); F.e0 = v.e; F.h0 = v.h; if (old) { old.e0 = v.ref.e; old.h0 = v.ref.h; }
      if (old) { divide(old, OLD, old.al); ring(old, A, OLD, old.al); f.line(cut(old.pts, 4).map(z => put(B, z, old.al)), OLD); } divide(F, { c: ORANGE, w: 3.5 }, al);
      ring(F, A, BODY, al); f.line(cut(F.pts, 3).map(z => put(B, z)), BODY);
      f.line([put(A, [-1.75, 0]), put(A, [1.75, 0])], { w: 1.5, c: GRAY, dash: 'dash' }).line([put(A, [0, -1.5]), put(A, [0, 1.5])], { w: 1.5, c: GRAY, dash: 'dash' });
      f.dot(put(A, [1, 0]), { c: RED, w: 8 }).dot(put(B, F.te), { c: RED, w: 8 }); const one = put(A, [1, 0]); f.text(one[0] + 14, one[1] + 26, 'b', { at: 0, size: 24, c: RED, halo: true });
      F.stag.forEach(s => { const z = F.zeta([a * cos(s), a * sin(s)]); f.dot(put(A, z), { c: ORANGE, w: 10 }).dot(put(B, F.map(z)), { c: ORANGE, w: 10 }); });
      // pressures along the chord
      const X = z => (z[0] - F.x0) / F.c, cpOf = G => { const s = G.T.map((t, i) => [(G.pts[i][0] - G.x0) / G.c, G.speed(t)]).filter(q => !Number.isNaN(q[1])).map(([x, u]) => [x, u * u - 1]); return s; }, P = cpOf(F), Po = old && cpOf(old), CAP = 8;
      const cutUp = (G, l) => { const k = l.length - (G.T.length - G.nose); return [l.slice(0, k + 1), l.slice(k)]; }, most = max(1, ...[...P, ...(Po || [])].map(q => min(CAP, q[1]))), hi = f.reach(0, Math.ceil(most * 2 + 0.2) / 2), st = hi > 4 ? 2 : hi > 2 ? 1 : 0.5, box = { x: 110, y: 505, w: 910, h: 280 };
      const Q = f.axes({ ...box, xr: [0, 1], yr: [-1, hi], xt: [0, 0.25, 0.5, 0.75, 1], yt: [], dx: 2, xl: 'x/c', yl: '', zero: true }); f.text(126, 470, 'C_p', { at: 0, size: 28 }).text(1020, 470, 'Lower side', { at: 1, size: 24, c: RED }).text(860, 470, 'Upper side', { at: 1, size: 24, c: BLUE });
      for (let y = -1; y <= hi + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], fx(-y, 1), { size: 24, at: 1 }); }
      const plot = (l, o) => { let part = []; const go = () => { if (part.length > 1) f.line(part, o); part = []; }; l.forEach((q, i) => { const p = l[i - 1], edge = (a, b) => { const s = (hi - a[1]) / (b[1] - a[1]); return Q(a[0] + s * (b[0] - a[0]), hi); }; if (q[1] <= hi) { if (p && p[1] > hi) part.push(Number.isFinite(p[1]) ? edge(q, p) : Q(q[0], hi)); part.push(Q(...q)); } else { if (p && p[1] <= hi) part.push(Number.isFinite(q[1]) ? edge(p, q) : Q(p[0], hi)); go(); } }); go(); };
      if (old) cutUp(old, Po).forEach(l => plot(l, OLD)); cutUp(F, P).reverse().forEach((l, i) => plot(l, { c: i ? BLUE : RED }));
      if (P.some(q => q[1] > hi)) f.text(565, 470, 'The curve runs off the plot', { size: 22, c: GRAY });
      const facts = F => [['Thickness', F.l > 0.999 ? `${fx(100 * F.t, 1)}%` : '–'], ['Largest camber', F.l > 0.999 ? `${fx(100 * F.m, 1)}%` : '–'], ['Chord, c/b', fx(F.c, 3)], ['Angle of zero lift, −β', `${fx(-deg(F.beta), 2)}°`], ['Circulation, Γ/(V_∞c)', fx(F.G / F.c, 3)], ['Lift coefficient c_l', fx(F.cl, 3), ORANGE], ['Moment about c/4, c_m', fx(F.cm, 3)], ['V/V_∞ at the trailing edge', F.atEdge > 1e3 ? '∞' : fx(F.atEdge, 2), RED]];
      rows(f, 1130, 70, facts(F), v, old && facts(old));
      // lift against the angle of attack
      const lift = (t, G = F) => 8 * PI * G.a * sin(rad(t) + G.beta) / G.c, thin = t => 2 * PI * (rad(t) + beta), W = f.axes({ x: 1190, y: 480, w: 330, h: 290, xr: [-6, 14], yr: [-1, 3], xt: [-5, 0, 5, 10], yt: [-1, 0, 1, 2, 3], dx: 0, dy: 0, xl: '', yl: '', zero: true }), R = range(41, i => -6 + i / 2), fits = l => l.filter(q => q[1] >= -1 && q[1] <= 3).map(q => W(...q));
      f.text(1206, 430, 'c_l', { at: 0, size: 28 }).text(1520, 838, 'α, degrees', { at: 1, size: 24 }); if (old) f.line(fits(R.map(t => [t, lift(t, old)])), OLD); if (F.l > 0.999) f.line(fits(R.map(t => [t, thin(t)])), { c: BLUE, w: 3, dash: 'dash' }); f.line(fits(R.map(t => [t, lift(t)])), { c: ORANGE });
      f.text(1520, 720, 'With the Kutta condition', { at: 1, size: 20, c: ORANGE }); if (F.l > 0.999) f.text(1520, 748, 'Thin airfoil, 2π(α + β)', { at: 1, size: 20, c: BLUE }); if (F.cl <= 3 && F.cl >= -1) f.dot(W(v.a, F.cl), { c: ORANGE, w: 12 });
      // to drag: the center of the circle, the rear stagnation point and the airfoil
      const r2 = (x, lo, hi) => +max(lo, min(hi, Math.round(100 * x) / 100)).toFixed(2), C = put(A, [-v.e, v.h]), rear = put(A, F.zeta([a * cos(F.stag[1]), a * sin(F.stag[1])])), tail = put(B, [F.te[0] + 0.28, 0]);
      f.handles = [{ name: 'e', x: C[0], y: C[1], to: (x, y) => { const q = un(A, x, y); return { e: r2(-q[0], 0, 0.25), h: r2(q[1], 0, 0.2) }; } },
        ...(abs(sin(al + beta)) > 0.02 ? [{ name: 'k', x: rear[0], y: rear[1], to: (x, y) => { const X = F.toX(un(A, x, y)), r = hypot(...X) || 1; return max(0, min(150, 5 * Math.round(20 * -X[1] / r / sin(al + beta)))); } }] : []),
        { name: 'a', x: tail[0], y: tail[1], to: (x, y) => max(-6, min(14, Math.round(2 * deg(atan2(y - B.o[1], x - B.o[0]))) / 2)) }];
      // what a tap explains
      const N = x => n(x, 2), N3 = x => n(x, 3), signed = x => (x < 0 ? '-' : '+') + N(abs(x));
      const surface = t => { const s = F.slip(t), r = F.rate(t), u = F.speed(t), z = F.map([-v.e + a * cos(t), v.h + a * sin(t)]), at = Number.isFinite(u) ? tx`\frac{V}{V_\infty}=\frac{V_\zeta/V_\infty}{\left|\mathrm dz/\mathrm d\zeta\right|}=\frac{${N(s)}}{${N(r)}}=${N(u)}\\ C_p=1-${N(u)}^2=${N(1 - u * u)}` : tx`\left|\frac{\mathrm dz}{\mathrm d\zeta}\right|=0\ \Rightarrow\ V\rightarrow\infty`; return { title: `Surface at x/c = ${fx(X(z), 2)}`, tex: at, say: 'The speed on the circle, divided by how much the transformation stretches lengths there.', z }; };
      const edge = () => ({ title: 'The trailing edge', tex: F.l < 0.999 ? tx`\frac{\mathrm dz}{\mathrm d\zeta}=1-\frac{\lambda^2b^2}{\zeta^2}=${N(1 - F.l * F.l)}\quad\text{at }\zeta=b` : F.atEdge > 1e3 ? tx`\frac{\mathrm dz}{\mathrm d\zeta}=1-\frac{b^2}{\zeta^2}=0\ \text{at}\ \zeta=b,\quad V_\zeta\ne0\ \Rightarrow\ V\rightarrow\infty` : tx`\frac{V_{te}}{V_\infty}=\frac ba\cos(\alpha+\beta)=\frac{\cos ${n(deg(al + beta), 2)}^\circ}{${N3(a)}}=${N3(F.atEdge)}`, say: F.l < 0.999 ? 'Only λ = 1 folds the circle into a sharp edge at this point.' : F.atEdge > 1e3 ? 'The stagnation point on the circle is not at b, so the air would have to turn around the sharp edge at infinite speed.' : 'With the Kutta condition the speed is finite, and the same on both sides. The edge is a cusp, so it is not a stagnation point.' });
      const lifts = () => ({ title: 'Lift coefficient', tex: tx`c_l=\frac{2\Gamma}{V_\infty c}=2(${N3(F.G / F.c)})=${N3(F.cl)}\\ \text{Kutta:}\ \ \Gamma=4\pi aV_\infty\sin(\alpha+\beta)\ \Rightarrow\ c_l=8\pi\frac ac\sin(\alpha+\beta)=${N3(F.kutta)}`, say: 'The transformation does not change the circulation, so the theorem of Kutta and Joukowski gives the lift of the airfoil.' });
      const zero = () => ({ title: 'Angle of zero lift', tex: tx`\sin\beta=\frac ha=\frac{${N(v.h)}}{${N3(a)}},\qquad \alpha_{L=0}=-\beta=${n(-deg(beta), 2)}^\circ`, say: 'Raising the center gives the airfoil camber, and lift at zero angle of attack.' });
      const circle = () => ({ title: 'The circle', tex: tx`a=\sqrt{(b+\varepsilon)^2+h^2}=\sqrt{${N(1 + v.e)}^2+${N(v.h)}^2}\,b=${N3(a)}\,b`, say: 'It always passes through ζ = b. Its center sets the airfoil: left for thickness, up for camber.' });
      const chord = () => ({ title: 'The airfoil', tex: tx`\frac{\mathrm dz}{\mathrm d\zeta}=1-\frac{\lambda^2b^2}{\zeta^2},\qquad \frac cb=${N3(F.c)},\qquad \frac tc=${N3(F.t)}`, say: 'For a small shift ε the thickness is close to 1.3 ε/b, near the quarter chord. Measured here on the outline.' });
      const moments = () => ({ title: 'Moment about the quarter chord', tex: tx`c_{m,c/4}=\frac{M'_{c/4}}{\frac12\rho_\infty V_\infty^2c^2}=${N3(F.cm)}`, say: 'From the theorem of Blasius; positive is nose-up. With the Kutta condition, camber makes it negative.' });
      const stagnant = i => { const s = F.stag[i]; return { title: i ? 'Rear stagnation point' : 'Front stagnation point', tex: tx`\sin\theta=-\frac{\Gamma}{4\pi aV_\infty}=${n(-F.g, 3)}\ \Rightarrow\ \theta=${n(deg(s), 1)}^\circ`, say: `The angle is measured at the center of the circle, from the direction of the stream.${i ? ' The point b lies at ' + fx(-deg(al + beta), 1) + '°, and the Kutta condition brings the two together.' : ''}` }; };
      const point = (W, x, y) => { const p = un(W, x, y), z = W === A ? p : F.back(p), X = F.toX(z), u = W === A ? F.velX(...X) : F.vel(p), s = hypot(...u); return { title: W === A ? 'In the flow around the circle' : 'In the flow around the airfoil', tex: tx`\zeta=${N(z[0])}${signed(z[1])}\,i\ \rightarrow\ z=${N(F.map(z)[0])}${signed(F.map(z)[1])}\,i\\ \frac{\psi}{V_\infty b}=${N(F.psi(...X))},\qquad \frac{V}{V_\infty}=${N(s)}`, say: 'Both planes have the same stream function at matching points, but not the same speed.' }; };
      const table = [chord, chord, chord, zero, lifts, lifts, moments, edge];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 375) return table[max(0, min(7, Math.round((y - 70) / 40)))](); if (x > 1130 && y > 410 && y < 850) return lifts(); if (x > 1090) return null;
        if (y > 485 && y < 815) { const k = (x - box.x) / box.w; if (k < 0 || k > 1) return null; let b = null; F.T.forEach((t, i) => { if (Number.isNaN(F.speed(t))) return; const c = min(hi, F.speed(t) ** 2 - 1), q = Q(X(F.pts[i]), c), d = hypot(q[0] - x, q[1] - y); if (!b || d < b.d) b = { d, t, q }; }); const { z, ...o } = surface(b.t); return { ...o, at: b.q }; }
        const W = seen(A, [x, y]) ? A : seen(B, [x, y]) ? B : null; if (!W) return null; const p = un(W, x, y), z = W === A ? p : F.back(p), near = q => { const s = put(W, W === A ? q : F.map(q)); return hypot(s[0] - x, s[1] - y) < 16; };
        const at = i => F.zeta([a * cos(F.stag[i]), a * sin(F.stag[i])]); if (near([1, 0])) return edge(); if (near(at(1))) return stagnant(1); if (near(at(0))) return stagnant(0);
        const r = hypot(...F.toX(z)); if (W === A && r < a * 0.88) return circle(); if (r < a * 1.05) { const { z: q, ...o } = surface(atan2(z[1] - v.h, z[0] + v.e)); return o; } return point(W, x, y);
      };
      f.flow = { box: [A.x[0], top, B.x[1], low], at: (x, y) => { const W = seen(A, [x, y]) ? A : seen(B, [x, y]) ? B : null; if (!W) return null; const p = un(W, x, y), z = W === A ? p : F.back(p), X = F.toX(z); if (hypot(...X) < a * 1.01) return null; const u = W === A ? F.velX(...X) : F.vel(p), s = hypot(...u), k = 110 * min(1, 3 / (s || 1)) * W.u / 100; return [k * u[0], -k * u[1]]; } };
      terms(f, 'steady, plane, inviscid, incompressible flow. No boundary layer, stall or drag; the Kutta condition stands in for viscosity.');
      return F.l < 0.999 ? `With λ = ${fx(F.l, 2)} the circle is on its way to the airfoil. The circulation is the same at every λ.` : `cl = ${fx(F.cl, 3)} at ${fx(v.k, 0)}% of the Kutta circulation. ${F.atEdge > 1e3 ? 'The rear stagnation point is not at the trailing edge, so the speed there is infinite.' : 'The flow leaves the trailing edge smoothly.'}`;
    }
  });
})();
