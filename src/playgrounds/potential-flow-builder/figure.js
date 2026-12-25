(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, cut, num, OLD, nice, terms, rows, tx, n } = Play.kit;
  const { sin, cos, abs, min, max, hypot, atan2, PI, log, round } = Math, TAU = 2 * PI;
  /* ---------- superposition of elementary flows ---------- */
  /* Uniform flow along x plus up to six sources (or sinks), vortices and doublets. The complex velocity is w = u - iv. Signs follow
     Anderson: a positive vortex turns clockwise, and a doublet in a stream along x makes a circular cylinder of radius
     sqrt(kappa / (2 pi V)). A wall is made by image elements below it. */
  const NONE = 'None', SOURCE = 'Source or sink', VORTEX = 'Vortex', DOUBLET = 'Doublet', SIX = [1, 2, 3, 4, 5, 6], WALL = -2.5, OWN = 'Your own', XM = 5, YM = 3.6, STEP = 0.5;
  const START = {                      // V, wall, then [kind, x, y, strength] for each element
    'Source in a stream': [1, false, [SOURCE, -1.5, 0, 4]], 'Rankine oval': [1, false, [SOURCE, -1.5, 0, 4], [SOURCE, 1.5, 0, -4]], 'Cylinder': [1, false, [DOUBLET, 0, 0, 6.283]],
    'Lifting cylinder': [1, false, [DOUBLET, 0, 0, 6.283], [VORTEX, 0, 0, 6]], 'Vortex pair': [0, false, [VORTEX, -1.5, 0, 6], [VORTEX, 1.5, 0, -6]], 'Source near a wall': [0, true, [SOURCE, 0, -1, 6]], 'Vortex near a wall': [1, true, [VORTEX, 0, -1, 4]], 'Stream only': [1, false]
  };
  const setup = name => { const [V, wall, ...l] = START[name], o = { start: name, V, wall, pick: 'Element 1' }; SIX.forEach(i => { const [k, x, y, s] = l[i - 1] || [NONE, -3 + i, 2, 0]; Object.assign(o, { ['k' + i]: k, ['x' + i]: x, ['y' + i]: y, ['s' + i]: s }); }); return { ...o, kind: o.k1, s: o.s1 }; };
  const edit = (o, more) => { const v = { ...o, ...more, start: OWN }, i = v.pick.slice(-1); return { ...v, kind: v['k' + i], s: v['s' + i] }; };
  const list = v => SIX.filter(i => v['k' + i] !== NONE).map(i => ({ i, k: v['k' + i], x: v['x' + i], y: v['wall'] ? max(WALL + 0.3, v['y' + i]) : v['y' + i], s: v['s' + i] }));
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const made = {};
  function field(v) {
    const E = list(v), key = JSON.stringify([v.V, v.wall, E]); if (made[key]) return made[key]; const old = Object.keys(made); if (old.length > 8) delete made[old[0]];
    const V = v.V, all = E.flatMap(e => (v.wall ? [e, { ...e, y: 2 * WALL - e.y, s: e.k === VORTEX ? -e.s : e.s, image: true }] : [e]));
    // one element at a point: [u, v]
    const one = (e, x, y) => { const X = x - e.x, Y = y - e.y, q = X * X + Y * Y || 1e-12, a = e.s / TAU; return e.k === SOURCE ? [a * X / q, a * Y / q] : e.k === VORTEX ? [a * Y / q, -a * X / q] : [-a * (X * X - Y * Y) / (q * q), -2 * a * X * Y / (q * q)]; };
    const vel = (x, y) => { let u = V, w = 0; for (const e of all) { const q = one(e, x, y); u += q[0]; w += q[1]; } return [u, w]; };
    const F = { V, E, all, one, vel, sum: k => E.filter(e => e.k === k).reduce((s, e) => s + e.s, 0) };
    F.near = (x, y) => all.reduce((d, e) => min(d, hypot(x - e.x, y - e.y)), 1e9); F.floor = v.wall ? WALL : -1e9;
    stagnation(F); branches(F); return (made[key] = F);
  }
  // Stagnation points: w times all denominators is a polynomial; its roots by Durand and Kerner's method, then Newton's on w itself
  function stagnation(F) {
    const spots = []; F.all.forEach(e => { if (!e.s) return; const o = e.k === DOUBLET ? 2 : 1, q = spots.find(z => hypot(z.z[0] - e.x, z.z[1] - e.y) < 1e-9), c = e.k === SOURCE ? [e.s / TAU, 0] : e.k === VORTEX ? [0, e.s / TAU] : [-e.s / TAU, 0]; const p = q || { z: [e.x, e.y], c: [[0, 0], [0, 0]], m: 0 }; p.c[o - 1] = add(p.c[o - 1], c); p.m = max(p.m, o); if (!q) spots.push(p); });
    F.stag = []; const times = (p, z) => { const r = range(p.length + 1, () => [0, 0]); p.forEach((c, i) => { r[i + 1] = add(r[i + 1], c); r[i] = sub(r[i], mul(c, z)); }); return r; };     // coefficients from the lowest
    const without = (j, k) => spots.reduce((p, s, i) => { for (let a = 0; a < s.m - (i === j ? k : 0); a++) p = times(p, s.z); return p; }, [[1, 0]]);
    let P = without(-1, 0).map(c => mul(c, [F.V, 0])); spots.forEach((s, j) => s.c.forEach((c, k) => { if (k < s.m && hypot(...c) > 0) without(j, k + 1).forEach((q, i) => { P[i] = add(P[i], mul(q, c)); }); }));
    const big = max(...P.map(c => hypot(...c))); while (P.length > 1 && hypot(...P[P.length - 1]) < 1e-9 * (1 + big)) P.pop(); const N = P.length - 1; if (N < 1 || !spots.length) return;
    const lead = P[N]; P = P.map(c => div(c, lead)); const R = 1 + max(...P.slice(0, N).map((c, i) => hypot(...c) ** (1 / (N - i)))); let z = range(N, i => [R * 0.7 * cos(TAU * i / N + 0.4), R * 0.7 * sin(TAU * i / N + 0.4)]);
    for (let it = 0; it < 400; it++) { let move = 0; z.forEach((q, i) => { let f = [1, 0], d = [1, 0]; for (let k = N - 1; k >= 0; k--) f = add(mul(f, q), P[k]); z.forEach((r, j) => { if (j !== i) d = mul(d, sub(q, r)); }); if (hypot(...d) < 1e-300) d = [1e-9, 1e-9]; const s = div(f, d); z[i] = sub(q, s); move = max(move, hypot(...s)); }); if (move < 1e-13 * R) break; }
    const w = q => { const [a, b] = F.vel(...q); return [a, -b]; };
    z.forEach(q => { for (let i = 0; i < 8; i++) { const h = 1e-5, d = div(sub(w([q[0] + h, q[1]]), w([q[0] - h, q[1]])), [2 * h, 0]); if (hypot(...d) < 1e-4) break; const s = div(w(q), d); if (hypot(...s) > 0.05) break; q = sub(q, s); } if (hypot(...w(q)) > 2e-3 || F.near(...q) < 0.02 || abs(q[0]) > 9 || abs(q[1]) > 7 || q[1] < F.floor - 1e-6) return; if (abs(q[1]) < 1e-7) q = [q[0], 0]; if (!F.stag.some(p => hypot(p[0] - q[0], p[1] - q[1]) < 0.012)) F.stag.push(q); });
    F.stag.sort((a, b) => a[0] - b[0]);
  }
  // The streamlines that start or end at the stagnation points
  function branches(F) {
    F.lines = []; const G = 0.028, floor = F.floor;
    F.stag.forEach((s, at) => {
      const turn = a => { const d = [cos(a), sin(a)], q = F.vel(s[0] + G * d[0], s[1] + G * d[1]); return [d[0] * q[1] - d[1] * q[0], d[0] * q[0] + d[1] * q[1]]; }, M = 180; let p = turn(0.013);
      for (let i = 1; i <= M; i++) {
        const b = 0.013 + TAU * i / M, q = turn(b); if ((p[0] > 0) !== (q[0] > 0)) {
          let lo = b - TAU / M, hi = b; const sg = p[0] > 0; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if ((turn(m)[0] > 0) === sg) lo = m; else hi = m; }
          const out = turn(lo)[1] > 0, k = out ? 1 : -1, dir = z => { const u = F.vel(...z), l = hypot(...u) || 1e-12; return [k * u[0] / l, k * u[1] / l]; }; let z = [s[0] + G * cos(lo), s[1] + G * sin(lo)]; if (z[1] < floor - 1e-3) { p = q; continue; }
          const pts = [s, z], h = 0.025; let end = null, way = 0;
          for (let i = 0; i < 1800; i++) {
            const a = dir(z), b = dir([z[0] + h / 2 * a[0], z[1] + h / 2 * a[1]]), c = dir([z[0] + h / 2 * b[0], z[1] + h / 2 * b[1]]), d = dir([z[0] + h * c[0], z[1] + h * c[1]]);
            z = [z[0] + h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), z[1] + h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])]; way += h; if (abs(z[1] - floor) < 0.01) z[1] = floor; pts.push(z);
            const t = F.stag.findIndex((q, j) => hypot(q[0] - z[0], q[1] - z[1]) < 0.045 && (j !== at || way > 0.4)); if (t >= 0) { pts.push(F.stag[t]); end = t; break; } if (F.near(...z) < 0.06) { end = 'element'; break; } if (abs(z[0]) > XM + 1.5 || abs(z[1]) > YM + 1.5) { end = 'far'; break; }
          }
          F.lines.push({ from: at, out, end, pts });
        } p = q;
      }
    });
    // a closed body: two lines from one stagnation point to one other, or one line back to its own; half a body: two lines to far away
    F.body = null; const level = l => l.pts.reduce((s, q) => s + q[1], 0) / l.pts.length;
    for (let i = 0; i < F.stag.length && !F.body; i++) for (const out of [true, false]) {
      const l = F.lines.filter(q => q.from === i && q.out === out), loop = l.find(q => q.end === i); if (loop) { F.body = { closed: true, loop: true, sides: [loop], pts: loop.pts }; break; }
      const pairs = l.flatMap((a, j) => l.slice(j + 1).filter(b => b.end === a.end && (typeof a.end === 'number' || (a.end === 'far' && F.V > 0 && a.pts[a.pts.length - 1][0] * (out ? 1 : -1) > 0 && b.pts[b.pts.length - 1][0] * (out ? 1 : -1) > 0))).map(b => [a, b]));
      if (pairs.length) { const [a, b] = pairs[0].sort((a, b) => level(b) - level(a)); F.body = { closed: typeof a.end === 'number', sides: [a, b], pts: [...a.pts, ...b.pts.slice().reverse()] }; break; }
    }
    const B = F.body; if (B) { const ys = B.pts.map(q => q[1]), xs = B.pts.map(q => q[0]); B.high = max(...ys) - min(...ys); B.long = max(...xs) - min(...xs); if (F.V) B.sides.forEach(l => { l.cp = l.pts.map((q, i) => [q[0], i && !(i === l.pts.length - 1 && l.end !== 'far') ? 1 - (F.vel(...q)[0] ** 2 + F.vel(...q)[1] ** 2) / F.V ** 2 : 1]); }); B.least = F.V ? min(...B.sides.flatMap(l => l.cp.map(q => q[1]))) : null; }
  }
  /* Streamlines as lines of constant stream function, at equal steps, so that the flow between two neighbors is the same everywhere.
     The angle of a source jumps by its strength across a cut; strengths that are multiples of the step keep the lines whole. */
  function contours(F, S, put, x0, x1, y0, y1) {
    const h = 0.12, nx = round((x1 - x0) / h), ny = round((y1 - y0) / h), hx = (x1 - x0) / nx, hy = (y1 - y0) / ny, src = F.all.filter(e => e.k === SOURCE && e.s), rest = F.all.filter(e => e.k !== SOURCE && e.s), W = nx + 1, base = new Float64Array(W * (ny + 1)), ang = src.map(() => new Float64Array(W * (ny + 1))), skip = new Uint8Array(W * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * hx, y = y0 + j * hy, k = j * W + i; let p = F.V * y; for (const e of rest) { const X = x - e.x, Y = y - e.y, q = X * X + Y * Y || 1e-9; p += e.k === VORTEX ? e.s / TAU * log(q) / 2 : -e.s / TAU * Y / q; } base[k] = p; src.forEach((e, m) => { ang[m][k] = atan2(y - e.y, x - e.x); }); const u = F.vel(x, y); skip[k] = hypot(...u) > S * 100 / 7 || F.near(x, y) < 0.13 ? 1 : 0; }
    const ends = new Map(), segs = []; const link = (p, q) => { const a = p[0].toFixed(3) + ',' + p[1].toFixed(3), b = q[0].toFixed(3) + ',' + q[1].toFixed(3); if (a === b) return; const s = { a, b, p, q, used: false }; segs.push(s); [a, b].forEach(k => { const l = ends.get(k); if (l) l.push(s); else ends.set(k, [s]); }); };
    const unwrap = (t, r) => { const d = t - r; return d > PI ? t - TAU : d < -PI ? t + TAU : t; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const ks = [j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i]; if (ks.some(k => skip[k])) continue; const x = x0 + i * hx, y = y0 + j * hy, P = [[x, y], [x + hx, y], [x + hx, y + hy], [x, y + hy]];
      const f = ks.map(k => src.reduce((s, e, m) => s + e.s / TAU * unwrap(ang[m][k], ang[m][ks[0]]), base[k]));
      for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) { const lo = min(f[a], f[b], f[c]), hi = max(f[a], f[b], f[c]); for (let m = Math.ceil(lo / S - 0.5); (m + 0.5) * S < hi; m++) { const L = (m + 0.5) * S, r = []; for (const [p, q] of [[a, b], [b, c], [a, c]]) if ((f[p] < L) !== (f[q] < L)) { const [s, t] = p < q ? [p, q] : [q, p], z = (L - f[s]) / (f[t] - f[s]); r.push([P[s][0] + z * (P[t][0] - P[s][0]), P[s][1] + z * (P[t][1] - P[s][1])]); } if (r.length === 2) link(r[0], r[1]); } }
    }
    const out = []; const grow = (s, k, l) => { for (;;) { const n = ends.get(k).find(q => !q.used); if (!n) return; n.used = true; const on = n.a === k; l.push(on ? n.q : n.p); k = on ? n.b : n.a; } };
    segs.forEach(s => { if (s.used) return; s.used = true; const a = [s.q], b = [s.p]; grow(s, s.b, a); grow(s, s.a, b); out.push([...b.reverse(), ...a]); }); return out;
  }
  const first = setup('Source in a stream'), words = { [SOURCE]: ['Source', 'Λ', 'm²/s'], [VORTEX]: ['Vortex', 'Γ', 'm²/s'], [DOUBLET]: ['Doublet', 'κ', 'm³/s'] }, called = e => (e.k === SOURCE && e.s < 0 ? 'Sink' : words[e.k][0]);
  const hide = (name, v, lo, hi) => ({ ...num(name, name, v, lo, hi, 0.001), hidden: true });
  const ofSix = f => SIX.flatMap(f);
  Play.add({
    theory: { field, setup, edit },       // for tools/check-playgrounds.js
    id: 'potential-flow-builder', name: 'Potential flow builder',
    params: [{ name: 'start', label: 'Start from', v: first.start, of: [...Object.keys(START), OWN] }, num('V', 'Free stream V∞, m/s', 1, 0, 2, 0.05), { name: 'pick', label: 'Element to change', v: 'Element 1', of: SIX.map(i => 'Element ' + i) }, { name: 'kind', label: 'Its kind', v: first.kind, of: [NONE, SOURCE, VORTEX, DOUBLET] }, num('s', 'Its strength, m²/s (doublet m³/s)', first.s, -15, 15, 0.5), { name: 'wall', label: 'Wall below, by images', v: false }, { name: 'divide', label: 'Dividing streamlines', v: true },
      ...ofSix(i => [{ name: 'k' + i, label: 'k', v: first['k' + i], hidden: true }, hide('x' + i, first['x' + i], -4.8, 4.8), hide('y' + i, first['y' + i], -3.4, 3.4), hide('s' + i, first['s' + i], -15, 15)])],
    play: {
      about: 'Drag the round handles to move the elements. To add one, choose a free element and give it a kind and a strength.',
      glide: ['V', ...ofSix(i => ['x' + i, 'y' + i, 's' + i])],
      carry(v, was) {
        const i = v.pick.slice(-1); if (!was) return v; if (v.start !== was.start && START[v.start]) return { ...v, ...setup(v.start) };
        if (v.pick !== was.pick) { const o = { ...v, kind: v['k' + i], s: v['s' + i] }; return SIX.some(j => ['x', 'y'].some(c => v[c + j] !== was[c + j])) ? { ...o, start: OWN } : o; }
        if (v.kind !== was.kind) return { ...v, start: OWN, ['k' + i]: v.kind, ...(v.kind !== NONE && !v['s' + i] ? { ['s' + i]: 4, s: 4 } : {}) };
        if (v.s !== was.s) return { ...v, start: OWN, ['s' + i]: v.s };
        const o = { ...v, kind: v['k' + i], s: v['s' + i] }; if (v.V !== was.V || v.wall !== was.wall || SIX.some(j => ['k', 'x', 'y', 's'].some(c => v[c + j] !== was[c + j]))) o.start = OWN; return o;
      },
      runs: [
        { name: 'Bring the free stream up', path: v => [{ set: { V: 0 }, s: 1 }, { set: { V: v.V || 1 }, s: 5 }] },
        { name: 'Raise the strength', path: v => [{ set: { s: 0 }, s: 1 }, { set: { s: v.s || 6 }, s: 5 }] }
      ],
      steps: [
        { name: 'A stronger source', ask: 'A source in a stream makes a half-body, open downstream. We double the strength of the source. What happens to the width of the body far downstream?', pick: ['It doubles', 'It grows by 41%', 'It stays'], right: 0, from: { ...setup('Source in a stream'), s1: 2, s: 2, start: OWN }, set: setup('Source in a stream'), vs: true, then: 'It doubles. All the fluid from the source must pass inside the body, where the speed far downstream is V∞ again: width = Λ/V∞. The nose moves too, to Λ/(2πV∞) ahead of the source.' },
        { name: 'Close the body', ask: 'We add a sink of the same strength downstream of the source. What does the body do?', pick: ['It closes', 'It grows wider', 'It disappears'], right: 0, from: setup('Source in a stream'), set: setup('Rankine oval'), vs: true, then: 'It closes, into a Rankine oval. The sink takes in exactly what the source gives, so the net source strength is zero, the condition for any closed body.' },
        { name: 'Speed on a cylinder', ask: 'A doublet in a stream makes a circular cylinder. How fast is the flow at its top?', pick: ['V∞', '1.5 V∞', '2 V∞'], right: 2, from: setup('Rankine oval'), set: setup('Cylinder'), then: 'Twice the free stream, whatever the size of the cylinder. The pressure coefficient there is 1 − 2² = −3, the lowest point of the curve at the upper right.' },
        { name: 'Double the stream', ask: 'The strength of the doublet stays, and the free stream doubles. What happens to the radius of the cylinder?', pick: ['It stays', 'It falls to 71%', 'It falls to 50%'], right: 1, from: { ...setup('Cylinder'), V: 1, start: OWN }, set: { ...setup('Cylinder'), V: 2, start: OWN }, vs: true, then: 'It falls to 1/√2, 71%: R² = κ/(2πV∞). To keep the same cylinder in a faster stream, the doublet has to be made stronger in proportion.' },
        { name: 'Add circulation', ask: 'We put a clockwise vortex at the center of the cylinder. Where do the two stagnation points go?', pick: ['Up', 'Down', 'They stay'], right: 1, from: { ...setup('Lifting cylinder'), s2: 0, start: OWN }, set: setup('Lifting cylinder'), vs: true, then: 'Down, on both sides, and the cylinder stays round. The vortex speeds up the flow over the top and slows it below, so the pressure is lower above: lift, ρV∞Γ per meter of span.' }
      ],
      lesson: [
        { say: 'A uniform stream. The lines are streamlines at equal steps of the stream function, so the same flow passes between any two neighbors: where they come closer, it is faster.', set: setup('Stream only') },
        { say: 'Add a source. Its flow is radial and falls as 1/r. Velocities add as vectors, and at one point the source just cancels the stream: a stagnation point, in orange.', set: setup('Source in a stream') },
        { say: 'The streamline through the stagnation point divides the fluid of the stream from that of the source. No flow crosses it, so we can take it as the surface of a solid body.', set: { ...setup('Source in a stream'), V: 1.5, start: OWN } },
        { say: 'With a sink of equal strength behind it the body closes. Drag the source and the sink together and the oval gets rounder. In the limit, with Λ times the distance kept, they become a doublet.', set: { ...setup('Rankine oval'), x1: -0.8, x2: 0.8, s1: 5, s2: -5, s: 5, start: OWN } },
        { say: 'The doublet in the stream: a circular cylinder. The pressure is the same in front and behind, so the drag is zero. That is d’Alembert’s paradox; friction and separation are missing here.', set: setup('Cylinder') },
        { say: 'A wall: every element gets an image below it, and the two together have no flow through the wall. The images are not drawn. Raise the vortex by its handle and watch its effect on the wall fade.', set: setup('Vortex near a wall') }
      ]
    },
    make(f, v) {
      const F = field(v), was = v.ref ? field(v.ref) : null, put = ([x, y]) => [550 + 100 * x, 420 - 100 * y], back = (x, y) => [(x - 550) / 100, (420 - y) / 100], base = v.wall ? WALL : -YM, on = v.pick.slice(-1), box = [50, 60, 1050, v.wall ? 670 : 780], B = v.divide ? F.body : null;
      const clip = l => { const out = [[]]; l.forEach(q => { if (abs(q[0]) <= XM && q[1] <= YM && q[1] >= base - 1e-6) out[out.length - 1].push(put(q)); else if (out[out.length - 1].length) out.push([]); }); return out.filter(q => q.length > 1); };
      if (B) { const q = B.pts.map(([x, y]) => put([max(-XM, min(XM, x)), max(base, min(YM, y))])); f.line(cut(q, 3), { fill: true, w: 0.01, c: GRAY }); }
      contours(F, STEP, put, -XM, XM, base, YM).forEach(l => { if (l.length < 4) return; const p = l.map(put); f.line(cut(p, 2), { w: 2, c: GREEN }); if (l.length > 24) { const m = round(l.length * 0.35), u = F.vel(...l[m]), s = hypot(...u); if (s > 1e-6 && abs(l[m][0]) < XM - 0.3) f.arrow(p[m], [p[m][0] + 20 * u[0] / s, p[m][1] - 20 * u[1] / s], { w: 2.4, c: GREEN }); } });
      if (was && v.divide) was.lines.forEach(l => clip(cut(l.pts, 3)).forEach(q => f.line(q, OLD)));
      if (v.divide) F.lines.forEach(l => clip(cut(l.pts, 2)).forEach(q => f.line(q, { c: ORANGE, w: 4.5 })));
      if (v.divide) F.stag.forEach(q => { if (abs(q[0]) < XM && q[1] < YM && q[1] >= base - 1e-6) f.dot(put(q), { c: ORANGE, w: 13 }); });
      if (v.wall) f.wall(put([-XM, WALL]), put([XM, WALL]));
      const shown = {}; F.E.forEach(e => { const p = put([e.x, e.y]), k = `${e.x.toFixed(1)}|${e.y.toFixed(1)}`, i = (shown[k] = (shown[k] || 0) + 1); f.text(p[0] + 20, p[1] - 24 * i - 2, `${called(e)} ${fx(e.s, abs(e.s * 2 % 1) > 1e-6 ? 2 : 1)}`, { at: 0, size: 24, c: String(e.i) === on ? ORANGE : K, halo: true }); });
      if (F.V) f.arrow([50, 28], [50 + 70 * min(1.6, F.V), 28], { c: GREEN }).text(60 + 70 * min(1.6, F.V), 28, ` V_∞ = ${fx(F.V, 2)} m/s`, { at: 0, size: 26, c: GREEN }); else f.text(50, 28, 'No free stream', { at: 0, size: 26, c: GREEN });
      if (!F.E.length) f.text(550, 740, 'Choose a kind for element 1 to add a source, a vortex or a doublet.', { size: 24 });
      // the pressure along the dividing streamline, or the speed along the wall
      const cpWall = G => range(81, i => { const x = -XM + i / 8, q = G.vel(x, WALL); return [x, G.V ? 1 - q[0] ** 2 / G.V ** 2 : abs(q[0])]; }), X = 1190, wallToo = v.wall; let Q = null, plot = null;
      const sidesOf = (G, wall) => (wall ? [{ cp: cpWall(G) }] : G.body && G.V ? G.body.sides : []), mine = sidesOf(F, wallToo), theirs = was && !!v.ref.wall === !!v.wall && !!was.V === !!F.V ? sidesOf(was, wallToo) : [], speedToo = wallToo && !F.V, clipX = l => l.filter(q => abs(q[0]) <= XM);
      if (mine.length) {
        const sg = speedToo ? 1 : -1, vals = [...mine, ...theirs].flatMap(l => clipX(l.cp).map(q => sg * q[1])), hi = f.reach(0, max(0.5, ...vals) * 1.08), lo = speedToo ? 0 : -1, st = nice((hi - lo) / 4.5);
        Q = f.axes({ x: X, y: 100, w: 320, h: 235, xr: [-XM, XM], yr: [lo, hi], xt: [-4, -2, 0, 2, 4], yt: [], dx: 0, xl: 'x', yl: '', zero: !speedToo }); for (let y = Math.ceil(lo / st) * st; y <= hi + 1e-9; y += st) { const q = Q(-XM, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], fx(sg * y, st < 1 ? 1 : 0), { size: 24, at: 1 }); }
        f.text(X, 34, wallToo ? (speedToo ? 'Speed along the wall, m/s' : 'C_p along the wall') : 'C_p along the body, up is negative', { at: 0, size: 26 }); const line = (l, o) => { const p = clipX(l.cp).map(q => Q(q[0], sg * q[1])); f.line(cut(p, wallToo ? 1 : 3), o); };
        theirs.forEach(l => line(l, OLD)); mine.forEach((l, i) => line(l, { c: wallToo || (F.body && F.body.loop) ? K : i ? RED : BLUE, ...(i ? { dash: 'dash' } : {}) })); if (!wallToo && mine.length > 1) f.text(X + 330, 72, 'Upper side', { at: 1, size: 24, c: BLUE }).text(X + 200, 72, 'Lower side, dashed', { at: 1, size: 24, c: RED });
        plot = { mine, sg };
      } else f.text(X - 60, 200, F.V ? 'No dividing streamline encloses a body.' : 'C_p needs a free stream.', { at: 0, size: 26, c: GRAY });
      // the table
      const lift = G => (G === F ? v.wall : v.ref.wall) || !G.V ? null : 1.225 * G.V * G.sum(VORTEX);
      const facts = G => { const b = G.body, g = G.stag.filter(q => abs(q[0]) <= XM && abs(q[1]) <= YM).length, L = lift(G), wide = b && (b.closed ? b.high : abs(G.sum(SOURCE)) / G.V); return [['Free stream V_∞, m/s', fx(G.V, 2)], ['Sum of sources Λ, m²/s', fx(G.sum(SOURCE), 2)], ['Circulation Γ, m²/s', fx(G.sum(VORTEX), 2)], ['Stagnation points in view', String(g), ORANGE], ['Body', b ? (b.closed ? 'closed' : 'open') : 'none'], ['Body height, m', b ? fx(wide, 2) : '–'], ['Lowest C_p on the body', b && b.least != null ? fx(b.least, 2) : '–', BLUE], ['Lift in air, N/m', L == null ? '–' : fx(L, 2)]]; };
      rows(f, 1130, 452, facts(F), v, was && facts(was)); f.text(1130, 782, 'Length unit: 1 m, one tenth of the width of the view', { at: 0, size: 20, c: GRAY });
      const near5 = x => round(x * 20) / 20;
      f.handles = F.E.slice().sort((a, b) => (String(a.i) === on) - (String(b.i) === on)).map(e => { const p = put([e.x, e.y]); return { name: 'x' + e.i, x: p[0], y: p[1], to: (x, y) => { const q = back(x, y); return { ['x' + e.i]: max(-4.8, min(4.8, near5(q[0]))), ['y' + e.i]: max(v.wall ? WALL + 0.3 : -3.4, min(3.4, near5(q[1]))), pick: 'Element ' + e.i }; } }; });
      // what a tap explains
      const N = x => n(x, 2), sign = x => (x < 0 ? '-' : '+') + N(abs(x));
      const PSI = { [SOURCE]: e => tx`\psi=\frac{\Lambda}{2\pi}\,\theta,\qquad V_r=\frac{\Lambda}{2\pi r}=\frac{${N(e.s)}}{2\pi r}`, [VORTEX]: e => tx`\psi=\frac{\Gamma}{2\pi}\ln r,\qquad V_\theta=-\frac{\Gamma}{2\pi r}=-\frac{${N(e.s)}}{2\pi r}`, [DOUBLET]: e => tx`\psi=-\frac{\kappa}{2\pi}\,\frac{\sin\theta}{r}${F.V && e.s > 0 ? tx`,\qquad R=\sqrt{\frac{\kappa}{2\pi V_\infty}}=${N(Math.sqrt(e.s / TAU / F.V))}` : ''}` };
      const SAY = { [SOURCE]: 'Radial flow. The strength is the volume flow per meter of depth; negative for a sink.', [VORTEX]: 'Circular flow, clockwise for a positive strength. It is irrotational everywhere but at its center.', [DOUBLET]: 'A source and a sink brought together with strength times distance kept. Alone in a stream along x it makes a cylinder of radius R.' };
      const point = (x, y) => { const q = F.vel(x, y), parts = F.all.map(e => F.one(e, x, y)), few = parts.length <= 4, s = hypot(...q); return { title: `At x = ${fx(x, 2)}, y = ${fx(y, 2)}`, tex: tx`u=${few ? N(F.V) + parts.map(p => sign(p[0])).join('') + '=' : ''}${N(q[0])},\qquad v=${few && parts.length ? parts.map(p => sign(p[1])).join('').replace(/^\+/, '') + '=' : ''}${N(q[1])}\\ V=${N(s)}\ \text{m/s}${F.V ? tx`,\qquad C_p=1-\frac{V^2}{V_\infty^2}=${N(1 - s * s / F.V ** 2)}` : ''}`, say: `The velocities of the ${F.V ? 'free stream and of all' : ''} elements${v.wall ? ', images included,' : ''} add as vectors. Laplace’s equation is linear, so the sum is a solution too.`.replace('  ', ' ') }; };
      const stagTip = q => ({ title: 'Stagnation point', tex: tx`u=v=0\ \text{at}\ x=${N(q[0])},\ y=${N(q[1])}${F.V ? tx`\ \Rightarrow\ C_p=1` : ''}`, say: 'The elements cancel the free stream here. The orange streamlines through this point divide the flow.', at: put(q) });
      const bodyTip = () => (F.body ? { title: F.body.closed ? 'A closed body' : 'A half-body', tex: F.body.closed ? tx`\sum\Lambda_i=${N(F.sum(SOURCE))}\ \text{inside it},\qquad \text{height}=${N(F.body.high)}\ \text{m}` : tx`\text{width far downstream}=\frac{\Lambda}{V_\infty}=\frac{${N(abs(F.sum(SOURCE)))}}{${N(F.V)}}=${N(abs(F.sum(SOURCE)) / F.V)}\ \text{m}`, say: 'No flow crosses a streamline, so this one can be replaced by a solid surface. What happens inside does not matter to the flow outside.' } : { title: 'No body', tex: tx`\sum\Lambda_i=${N(F.sum(SOURCE))}`, say: 'No dividing streamline encloses a region in this flow.' });
      const table = [() => ({ title: 'Free stream', tex: tx`\psi=V_\infty\,y=${N(F.V)}\,y`, say: 'Uniform flow along x.' }), () => ({ title: 'Net source strength', tex: tx`\sum\Lambda_i=${N(F.sum(SOURCE))}\ \text{m}^2/\text{s}`, say: 'Zero for a closed body: what the sources give, the sinks must take in.' }), () => ({ title: 'Circulation', tex: tx`\Gamma=-\oint\mathbf V\cdot\mathrm d\mathbf s=${N(F.sum(VORTEX))}\ \text{m}^2/\text{s}`, say: 'Around any curve that encloses all elements, counterclockwise. Only the vortices contribute.' }),
        () => (F.stag.length ? stagTip(F.stag[0]) : { title: 'No stagnation point', tex: tx`\mathbf V\ne0`, say: 'The velocity is nowhere zero in view.' }), bodyTip, bodyTip, () => (F.body && F.body.least != null ? { title: 'Lowest pressure on the body', tex: tx`C_p=1-\frac{V_{\max}^2}{V_\infty^2}=1-\frac{${N(Math.sqrt(1 - F.body.least) * F.V)}^2}{${N(F.V)}^2}=${N(F.body.least)}`, say: 'Bernoulli’s equation holds between any two points, because the flow is irrotational.' } : bodyTip()),
        () => (lift(F) == null ? { title: 'Lift', tex: tx`L'=\rho V_\infty\Gamma`, say: v.wall ? 'The theorem of Kutta and Joukowski is for a body alone in a stream. Near a wall the images act on it too.' : 'Without a free stream there is no lift.' } : { title: 'Lift per meter of span', tex: tx`L'=\rho V_\infty\Gamma=1.225\times ${N(F.V)}\times ${N(F.sum(VORTEX))}=${N(lift(F))}\ \text{N/m}`, say: 'The theorem of Kutta and Joukowski, for all elements together. The drag of a closed body is zero.' })];
      f.tip = (x, y) => {
        if (x > 1115 && y > 430 && y < 755) return table[max(0, min(7, round((y - 452) / 40)))]();
        if (x > 1130 && y < 400) { if (!plot) return bodyTip(); const at = (x - X) / 32 - XM; let b = null; plot.mine.forEach(l => clipX(l.cp).forEach(q => { const p = Q(q[0], plot.sg * q[1]), d = hypot(p[0] - x, (p[1] - y) / 2); if (!b || d < b.d) b = { d, q, p }; })); if (!b) return null; return speedToo ? { title: `On the wall, x = ${fx(b.q[0], 2)}`, tex: tx`V=|u|=${N(b.q[1])}\ \text{m/s}`, say: 'Element and image give the same velocity along the wall, and opposite velocities through it.', at: b.p } : { title: `${wallToo ? 'On the wall' : 'On the body'}, x = ${fx(b.q[0], 2)}`, tex: tx`C_p=1-\left(\frac{V}{V_\infty}\right)^2=1-${N(Math.sqrt(max(0, 1 - b.q[1])))}^2=${N(b.q[1])}`, say: 'Bernoulli’s equation with the speed along this streamline.', at: b.p }; }
        if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return null; const q = back(x, y); if (v.divide) for (const s of F.stag) if (hypot(s[0] - q[0], s[1] - q[1]) < 0.16) return stagTip(s);
        const e = F.E.find(e => hypot(e.x - q[0], e.y - q[1]) < 0.22 || (q[0] > e.x + 0.15 && q[0] < e.x + 1.3 && q[1] > e.y + 0.1 && q[1] < e.y + 0.4)); if (e) return { title: `${called(e)}, ${words[e.k][1]} = ${fx(e.s, 2)} ${words[e.k][2]}`, tex: PSI[e.k](e), say: SAY[e.k] };
        return F.near(...q) < 0.05 ? null : point(...q);
      };
      f.flow = { box, at: (x, y) => { if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return null; const q = back(x, y); if (F.near(...q) < 0.1) return null; const u = F.vel(...q), s = min(1, 8 / (hypot(...u) || 1)); return [130 * u[0] * s, -130 * u[1] * s]; } };
      terms(f, 'steady, plane, inviscid, incompressible and irrotational flow. Lines at steps of 0.5 m²/s in ψ. No boundary layer, wake or separation.');
      const b = F.body; return b ? `${b.closed ? 'The dividing streamline closes: a body' : 'The dividing streamline stays open: a half-body'} ${fx(b.closed ? b.high : abs(F.sum(SOURCE)) / F.V, 2)} m ${b.closed ? 'high' : 'wide far downstream'}${b.least != null ? `, with a lowest Cp of ${fx(b.least, 2)}` : ''}.` : F.stag.length ? `${F.stag.length === 1 ? 'One stagnation point' : F.stag.length + ' stagnation points'}, and no streamline that encloses a body.` : 'No stagnation point: drag an element, or add one.';
    }
  });
})();
