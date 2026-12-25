(function () {
  const C = Play.calc, { nice, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, stalls, num, slope, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, abs, PI, min, max, hypot } = Math;
  /* ---------- a finite wing ---------- */
  /* Prandtl's lifting line with thin symmetric sections (slope 2 pi, angles from zero lift), solved for the Fourier series
     Gamma = 2 b V sum A_n sin(n t), y = (b/2) cos t, with odd n at as many points. b = V = 1. C_L is given and the angle follows. */
  const TERMS = 24, wings = {};
  function solveLine(chord) {          // the series for alpha = 1 at every section, and for alpha = |2y/b| (twist)
    const t = range(TERMS, i => (i + 1) * PI / (2 * TERMS)), m = t.map(q => { const k = PI * chord(q) / 2; return [...range(TERMS, j => { const o = 2 * j + 1; return sin(o * q) * (o * k / sin(q) + 1); }), k, k * cos(q)]; });      // the last two columns: the right-hand sides
    for (let i = 0; i < TERMS; i++) { let p = i; for (let r = i + 1; r < TERMS; r++) if (abs(m[r][i]) > abs(m[p][i])) p = r; [m[i], m[p]] = [m[p], m[i]]; for (let r = 0; r < TERMS; r++) if (r !== i) { const q = m[r][i] / m[i][i]; if (q) for (let c = i; c < TERMS + 2; c++) m[r][c] -= q * m[i][c]; } }
    return [0, 1].map(k => m.map((r, i) => r[TERMS + k] / r[i]));
  }
  function wing(v) {
    const key = [v.AR, v.taper, v.twist, v.CL, v.shape].join('|'); if (wings[key]) return wings[key];
    const oval = v.shape === 'Elliptic', chord = t => (oval ? 4 / (PI * v.AR) * sin(t) : 2 / (v.AR * (1 + v.taper)) * (1 - (1 - v.taper) * abs(cos(t)))), [a, b] = solveLine(chord), tw = rad(v.twist);
    const al = (v.CL / (PI * v.AR) - tw * b[0]) / a[0], A = a.map((q, i) => q * al + b[i] * tw), sum = (t, w) => A.reduce((s, q, i) => s + w(2 * i + 1) * q * sin((2 * i + 1) * t), 0);
    const cdi = PI * v.AR * A.reduce((s, q, i) => s + (2 * i + 1) * q * q, 0), gam = t => 2 * sum(t, () => 1), wash = t => (sin(t) < 1e-6 ? A.reduce((s, q, i) => s + (2 * i + 1) ** 2 * q, 0) : sum(t, n => n) / sin(t));
    // the wake far behind, seen along the flow: the plane outside a flat sheet, mapped to the outside of a circle; y right, z up, as fractions of b
    const cross = (y, z) => {
      const q = [4 * (y * y - z * z) - 1, 8 * y * z], r = Math.pow(q[0] * q[0] + q[1] * q[1], 0.25), g = Math.atan2(q[1], q[0]) / 2; let R = [r * cos(g), r * sin(g)]; if (R[0] * y + R[1] * z < 0) R = [-R[0], -R[1]];
      const Z = [2 * y + R[0], 2 * z + R[1]], d = Z[0] * Z[0] + Z[1] * Z[1], I = [Z[0] / d, -Z[1] / d], I2 = [I[0] * I[0] - I[1] * I[1], 2 * I[0] * I[1]]; let P = I2, F = [0, 0];      // P = 1/Z^(n+1)
      A.forEach((q, i) => { const k = (2 * i + 1) * q; F[0] += k * P[1]; F[1] -= k * P[0]; P = [P[0] * I2[0] - P[1] * I2[1], P[0] * I2[1] + P[1] * I2[0]]; });
      const D = [(1 - I2[0]) / 4, -I2[1] / 4], e = D[0] * D[0] + D[1] * D[1]; return [(F[0] * D[0] + F[1] * D[1]) / e, -(F[1] * D[0] - F[0] * D[1]) / e];
    };
    const old = Object.keys(wings); if (old.length > 60) delete wings[old[0]];
    return (wings[key] = { al, A, chord, gam, wash, cross, cdi, e: v.CL ? v.CL * v.CL / (PI * v.AR * cdi) : 1, slope: PI * v.AR * a[0], cl: t => 2 * gam(t) / chord(t), oval });
  }
  const SPAN = { 'Circulation': ['Γ/(bV_∞)', 3], 'Section lift cl': ['c_l', 2], 'Induced angle': ['α_i, degrees', 1] };
  Play.add({
    id: 'finite-wing', name: 'Finite wing',
    params: [num('AR', 'Aspect ratio b²/S', 8, 4, 20, 0.5), num('taper', 'Taper ratio ct/cr', 0.4, 0.05, 1, 0.05, [0.05, 1, 0.01]), num('CL', 'Lift coefficient CL', 0.5, 0, 1.2, 0.05, [0, 1.2, 0.01]), num('twist', 'Tip twist, degrees', 0, -6, 6, 0.5),
      { name: 'shape', label: 'Planform', v: 'Tapered', of: ['Tapered', 'Elliptic'] }, { name: 'plot', label: 'Plot along the span', v: 'Circulation', of: Object.keys(SPAN) }],
    play: {
      about: 'Change the aspect ratio, taper and twist, and watch the lift along the span, the wake behind the wing and the induced drag.',
      runs: [
        { name: 'Sweep aspect ratio', path: v => [{ set: { AR: 4 }, s: 1 }, { set: { AR: 20 }, s: 6 }, { set: { AR: v.AR }, s: 1.5 }] },
        { name: 'Sweep taper', path: v => [{ set: { shape: 'Tapered', taper: 1 }, s: 1 }, { set: { taper: 0.05 }, s: 6 }, { set: { taper: v.taper }, s: 1.5 }] }
      ],
      steps: [
        { name: 'Twice the aspect ratio', ask: 'The aspect ratio goes from 6 to 12 at the same CL. What happens to the induced drag coefficient?', pick: ['It stays', 'It halves', 'It falls to a quarter'], right: 1, from: { AR: 6, taper: 0.4, twist: 0, CL: 0.5, shape: 'Tapered', plot: 'Induced angle' }, set: { AR: 12, taper: 0.4, twist: 0, CL: 0.5, shape: 'Tapered', plot: 'Induced angle' }, vs: true, then: 'It halves: CDi = CL²/(π e AR). The tips are farther apart, so the downwash on the wing is smaller.' },
        { name: 'Twice the lift', ask: 'The same wing flies at CL = 1.0 instead of 0.5. What happens to the induced drag coefficient?', pick: ['×2', '×4', '×8'], right: 1, from: { AR: 8, taper: 0.4, twist: 0, CL: 0.5, shape: 'Tapered', plot: 'Induced angle' }, set: { AR: 8, taper: 0.4, twist: 0, CL: 1, shape: 'Tapered', plot: 'Induced angle' }, vs: true, then: 'Four times. The lift doubles, and the angle by which the downwash tilts it doubles too. That is why slow flight costs induced drag.' },
        { name: 'The best taper', ask: 'An untwisted wing with straight edges, AR = 8. Which taper ratio gives the least induced drag?', pick: ['1.0, rectangular', 'About 0.4', '0.05, pointed'], right: 1, from: { AR: 8, taper: 1, twist: 0, CL: 0.5, shape: 'Tapered', plot: 'Circulation' }, set: { AR: 8, taper: 0.4, twist: 0, CL: 0.5, shape: 'Tapered', plot: 'Circulation' }, vs: true, then: 'About 0.4: its lift distribution is closest to the elliptic one, the orange dotted line, and e is about 0.99.' },
        { name: 'Where it stalls', ask: 'A strongly tapered wing, taper 0.1. Where does a section reach its stall cl first as the angle grows?', pick: ['At the root', 'Toward the tips', 'Everywhere at once'], right: 1, from: { AR: 8, taper: 0.1, twist: 0, CL: 0.8, shape: 'Tapered', plot: 'Circulation' }, set: { AR: 8, taper: 0.1, twist: 0, CL: 0.8, shape: 'Tapered', plot: 'Section lift cl' }, then: 'Toward the tips, where the ailerons are. The small chord there must carry its share at a high cl. Washout, a negative tip twist, moves the peak inboard.' },
        { name: 'Angle of attack', ask: 'Two wings at the same CL, AR = 5 and AR = 20. Which one needs the larger angle of attack?', pick: ['AR = 5', 'AR = 20', 'The same'], right: 0, from: { AR: 5, taper: 0.4, twist: 0, CL: 0.6, shape: 'Tapered', plot: 'Induced angle' }, set: { AR: 20, taper: 0.4, twist: 0, CL: 0.6, shape: 'Tapered', plot: 'Induced angle' }, vs: true, then: 'AR = 5. The downwash takes away the induced angle αi, and the wing must make up for it. Its lift curve is less steep.' }
      ],
      lesson: [
        { say: 'Seen from behind: air at higher pressure below the wing escapes around the tips to the top. Two vortices trail behind, and between them the air moves down.', set: { AR: 8, taper: 0.4, twist: 0, CL: 0.5, shape: 'Tapered', plot: 'Circulation' } },
        { say: 'More lift needs stronger vortices. The circulation is largest at midspan and falls to zero at the tips; where it changes, vorticity leaves the wing.', set: { AR: 8, taper: 0.4, twist: 0, CL: 1, shape: 'Tapered', plot: 'Circulation' } },
        { say: 'The downwash tilts the wind at each section by αi, plotted below. The lift tilts back with it, and its rearward part is the induced drag.', set: { AR: 8, taper: 0.4, twist: 0, CL: 1, shape: 'Tapered', plot: 'Induced angle' } },
        { say: 'The elliptic wing has the same downwash everywhere. No other flat wing of this span makes this lift with less induced drag: e = 1.', set: { AR: 8, taper: 0.4, twist: 0, CL: 1, shape: 'Elliptic', plot: 'Induced angle' } },
        { say: 'A rectangular wing is loaded too much near the tips: the induced angle rises there, and e falls below 1. Case A is the elliptic wing.', from: { AR: 8, taper: 1, twist: 0, CL: 1, shape: 'Elliptic', plot: 'Induced angle' }, set: { AR: 8, taper: 1, twist: 0, CL: 1, shape: 'Tapered', plot: 'Induced angle' }, vs: true },
        { say: 'The strongest lever is the span. From AR = 8 to 16 the induced drag halves at the same lift. The price is a heavier structure, which is not in this model.', from: { AR: 8, taper: 0.4, twist: 0, CL: 1, shape: 'Tapered', plot: 'Induced angle' }, set: { AR: 16, taper: 0.4, twist: 0, CL: 1, shape: 'Tapered', plot: 'Induced angle' }, vs: true }
      ]
    },
    make(f, v) {
      const s = wing(v), old = v.ref && wing(v.ref), mid = 540, B = 640, px = y => mid + B * y, zv = 158, ts = range(61, i => PI * (1 - i / 60)), th = y => Math.acos(max(-1, min(1, 2 * y)));
      // the wake, from behind
      f.text(60, 26, 'Far behind the wing, looking forward', { at: 0, size: 26 });
      const steps = (y, z, l) => { let q = [y, z]; const out = [q], ds = 0.006; for (let i = 0; i < l; i++) { const a = s.cross(...q), m = hypot(...a) || 1, h = [q[0] + a[0] / m * ds / 2, q[1] + a[1] / m * ds / 2], b = s.cross(...h), k = hypot(...b) || 1; q = [q[0] + b[0] / k * ds, q[1] + b[1] / k * ds]; if (abs(q[1]) > 0.165 || abs(q[0]) > 0.76) return out; out.push(q); if (i > 20 && hypot(q[0] - y, q[1] - z) < ds * 0.8) { out.push([y, z]); return out; } } return out; };
      if (v.CL > 0.005) [0.53, 0.58, 0.64, 0.71].forEach(y => [1, -1].forEach(k => { const l = steps(y, 0, 420).map(q => [px(k * q[0]), zv - B * q[1]]); if (l.length > 8) f.line(l, { w: 2, c: GREEN }); }));
      f.line([[px(-0.5), zv], [px(0.5), zv]], { w: 7 });
      if (v.CL > 0.005) [-0.4, -0.2, 0, 0.2, 0.4].forEach(y => { const l = min(100, 900 * 2 * s.wash(th(y))); f.arrow([px(y), zv + 8], [px(y), zv + 8 + l], { c: BLUE, w: 3.5 }); });
      // the planform, true to scale, with a straight quarter-chord line
      const Yq = 372, form = (s, o) => { const e = ts.map(t => [cos(t) / 2, s.chord(t)]); f.line([...e.map(([y, c]) => [px(y), Yq - c * B / 4]), ...e.slice().reverse().map(([y, c]) => [px(y), Yq + c * B * 3 / 4]), [px(e[0][0]), Yq - e[0][1] * B / 4]], o); };
      form(s, BODY); if (old) form(old, OLD); f.line([[px(-0.5), Yq], [px(0.5), Yq]], { w: 2, dash: 'dash', c: GRAY }).text(px(0.5) + 24, Yq, 'c/4', { at: 0, size: 24, c: GRAY }).text(60, 330, 'Planform', { at: 0, size: 26 });
      // along the span
      const [name, digits] = SPAN[v.plot], pick = s => (v.plot === 'Circulation' ? s.gam : v.plot === 'Induced angle' ? t => deg(s.wash(t)) : s.cl), inner = ts.filter(t => sin(t) > 0.12), use = v.plot === 'Circulation' ? ts : inner, g = pick(s), vals = [...use.map(g), ...(old ? use.map(pick(old)) : [])];
      const hi = f.reach(0, max(v.plot === 'Circulation' ? 0.02 : 0.2, ...vals) * 1.06), lo = -f.reach(1, max(0.001, -min(...vals) * 1.05)), real = min(...vals) < -1e-6, st = nice((hi - (real ? lo : 0)) / 3), Q = f.axes({ x: px(-0.5), y: 652, w: B, h: 165, xr: [-0.5, 0.5], yr: [real ? lo : 0, hi], xt: [-0.5, -0.25, 0, 0.25, 0.5], yt: range(Math.floor(hi / st + 1e-9) + 1, i => i * st), dx: 2, dy: max(0, -Math.floor(Math.log10(st) + 1e-9)), xl: 'y/b', yl: '', zero: real });
      f.text(px(-0.5) + 16, 634, name, { at: 0, size: 26, c: BLUE });
      const flat = t => (v.plot === 'Circulation' ? 2 * v.CL / (PI * v.AR) * sin(t) : v.plot === 'Induced angle' ? deg(v.CL / (PI * v.AR)) : null); if (!s.oval && flat(1) != null) { f.line(use.map(t => Q(cos(t) / 2, flat(t))), { c: ORANGE, dash: 'dot', w: 4 }).text(px(0.5), 634, 'Elliptic loading, same C_L', { at: 1, size: 24, c: ORANGE }); }
      if (old) f.line(use.map(t => Q(cos(t) / 2, pick(old)(t))), OLD); f.line(use.map(t => Q(cos(t) / 2, g(t))), { c: BLUE });
      const facts = (s, v) => [['Lift coefficient C_L', fx(v.CL, 2)], ['Root angle needed α', `${fx(deg(s.al), 2)}°`], ['Induced angle, midspan', `${fx(deg(s.wash(PI / 2)), 2)}°`, BLUE], ['Induced drag C_{D,i}', fx(s.cdi, 5), RED], ['Span efficiency e', v.CL ? fx(s.e, 3) : '–', ORANGE], ['Lift slope, per degree', fx(s.slope * PI / 180, 4)], ['C_L / C_{D,i}', s.cdi > 1e-9 ? fx(v.CL / s.cdi, 0) : '–']];
      rows(f, 1120, 70, facts(s, v), v, old && facts(old, v.ref));
      // the section at midspan: how the downwash tilts the lift. The angles are three times as large as they are.
      const ai = s.wash(PI / 2) * 3, al = s.al * 3, o = [1330, 640], turn = (l, a) => [o[0] + l * cos(a), o[1] - l * sin(a)], c = 230, body = C.foil('0012').outline(60).map(([x, y]) => { const X = (x - 0.25) * c, Z = y * c; return [o[0] + X * cos(al) + Z * sin(al), o[1] + X * sin(al) - Z * cos(al)]; });
      f.line(body, BODY).arrow([o[0] - 250, o[1]], [o[0] - 90, o[1]], { c: GREEN }).text(o[0] - 250, o[1] + 28, 'V_∞', { at: 0, size: 26, c: GREEN });
      f.line([turn(200, 0), turn(-250, 0)], { w: 2, dash: 'dash', c: GRAY }); f.arrow([o[0] - 250 * cos(ai), o[1] - 250 * sin(ai)], [o[0] - 90 * cos(ai), o[1] - 90 * sin(ai)], { c: BLUE });
      if (v.CL > 0.02) { const l = 60 + 90 * v.CL, a = PI / 2 - ai, tip = turn(l, a); f.arrow(o, tip, { c: RED, w: 5 }).line([[o[0], o[1]], [o[0], tip[1]]], { w: 2, dash: 'dash', c: GRAY }).arrow([o[0], tip[1]], tip, { c: RED, w: 3.5 }).text(tip[0] + 14, tip[1], 'D_i', { at: 0, size: 26, c: RED }).text(o[0] - 14, (o[1] + tip[1]) / 2, 'L', { at: 1, size: 28, c: RED }); }
      f.text(o[0] - 250, o[1] - 250 * sin(ai) - 30, 'Local wind', { at: 0, size: 24, c: BLUE }).text(o[0] - 250, 400, 'Midspan section, angles × 3', { at: 0, size: 26 });
      if (v.CL > 0.005) f.flow = { box: [px(-0.74), zv - 118, px(0.74), zv + 118], at: (x, y) => { const Y = (x - mid) / B, z = (zv - y) / B; if (abs(Y) > 0.76 || abs(z) > 0.19) return null; const q = s.cross(Y, z), m = hypot(...q), k = 1300 * min(1, 0.33 / (m + 1e-9)); return [q[0] * k, -q[1] * k]; } };
      // what a tap explains
      const d2 = (x, d) => n(deg(x), d), root = () => ({ title: 'Angle of attack needed', tex: tx`\alpha(y)=\frac{\Gamma(y)}{\pi V_\infty c(y)}+\frac{1}{4\pi V_\infty}\int_{-b/2}^{b/2}\frac{(\mathrm d\Gamma/\mathrm dy')\,\mathrm dy'}{y-y'}\\ \alpha_{\text{root}}=${d2(s.al, 2)}^\circ`, say: 'Prandtl’s lifting-line equation: the effective angle plus the induced angle. Solved here at 24 points for 24 terms of the Fourier series; angles are from zero lift.' });
      const at = (y, what) => { const t = th(y), G2 = s.gam(t), c = s.chord(t), i = s.wash(t); return what === 'w' ? { title: `Induced angle at y/b = ${fx(y, 2)}`, tex: tx`\alpha_i=\frac{w}{V_\infty}=\sum n A_n\frac{\sin n\theta}{\sin\theta}=${d2(i, 2)}^\circ,\qquad y=\tfrac b2\cos\theta`, say: `Elliptic loading at this CL would give ${fx(deg(v.CL / (PI * v.AR)), 2)}° everywhere.` }
        : { title: `Section at y/b = ${fx(y, 2)}`, tex: tx`c_l=\frac{2\Gamma}{V_\infty c}=\frac{2(${n(G2, 4)})}{${n(c, 4)}}=${n(2 * G2 / c, 3)}\\ \alpha_{\text{eff}}=\frac{c_l}{2\pi}=${d2(G2 / c / PI, 2)}^\circ,\qquad \alpha_i=${d2(i, 2)}^\circ`, say: 'Γ is over bV∞ and c over b. The section works like an airfoil at its effective angle.' }; };
      const drag = () => ({ title: 'Induced drag', tex: tx`C_{D,i}=\frac{C_L^2}{\pi e A\!R}=\frac{${n(v.CL, 2)}^2}{\pi(${n(s.e, 3)})(${v.AR})}=${n(s.cdi, 5)}`, say: 'The price of lift on a wing with ends. It has nothing to do with friction, and it comes on top of profile drag.' });
      const table = [() => ({ title: 'Lift coefficient', tex: tx`C_L=\frac{L}{q_\infty S}=\pi A\!R\,A_1=\pi(${v.AR})(${n(s.A[0], 5)})=${n(v.CL, 2)}`, say: 'Only the first term of the series carries lift. All the terms carry induced drag.' }), root, () => at(0, 'w'), drag, () => ({ title: 'Span efficiency', tex: tx`e=\frac{A_1^2}{\sum n A_n^2}=${n(s.e, 3)}`, say: 'One for elliptic loading, less for any other. An airplane’s Oswald efficiency also holds viscous effects and is lower.' }), () => ({ title: 'Lift curve slope', tex: tx`\frac{\mathrm dC_L}{\mathrm d\alpha}=${n(s.slope * PI / 180, 4)}\ \text{per degree},\qquad \left.\frac{2\pi}{1+2/A\!R}\right|_{\text{elliptic}}=${n(2 * PI / (1 + 2 / v.AR) * PI / 180, 4)}`, say: 'An airfoil alone would have 0.1097 per degree. The downwash makes the wing’s curve less steep.' }), () => ({ title: 'Lift over induced drag', tex: tx`\frac{C_L}{C_{D,i}}=\frac{\pi e A\!R}{C_L}=${s.cdi > 1e-9 ? n(v.CL / s.cdi, 0) : tx`\infty`}`, say: 'Profile drag is not in this number, so a real wing stays far below it.' })];
      f.tip = (x, y) => {
        if (x > 1105 && y > 48 && y < 335) return table[max(0, min(6, Math.round((y - 70) / 40)))](); if (x > 1060 && y > 380 && y < 780) return drag(); const Y = (x - mid) / B;
        if (y > 615 && y < 860 && abs(Y) <= 0.5) return v.plot === 'Induced angle' ? at(Y, 'w') : at(max(-0.49, min(0.49, Y)));
        if (y > 300 && y < 620 && abs(Y) < 0.495) { const c = s.chord(th(Y)) * B; if (y > Yq - c / 4 - 14 && y < Yq + c * 3 / 4 + 14) return at(Y); }
        if (y > 40 && y < 285 && abs(Y) < 0.76) return abs(Y) < 0.44 ? { title: 'Downwash behind the wing', tex: tx`w_\infty=2w=2\times${n(s.wash(th(Y)), 4)}\,V_\infty=${n(2 * s.wash(th(Y)), 4)}\,V_\infty`, say: 'Far behind the wing the trailing vortices reach to infinity both ways, so the downwash is twice that at the wing.' } : { title: 'Tip vortex', tex: tx`\Gamma_0=\Gamma(0)=${n(s.gam(PI / 2), 4)}\,bV_\infty,\qquad \mathrm d\Gamma_{\text{wake}}=-\frac{\mathrm d\Gamma}{\mathrm dy}\,\mathrm dy`, say: 'The vorticity leaves along the whole trailing edge, most of it near the tips. In reality this flat sheet rolls up into two vortices.' };
        return null;
      };
      terms(f, 'Prandtl’s lifting line, inviscid, no sweep, no stall, thin symmetric sections. The wake is a flat sheet and does not roll up.');
      return `α = ${fx(deg(s.al), 1)}° at the root gives CL = ${fx(v.CL, 2)}${v.twist ? `; the tips are at ${fx(deg(s.al) + v.twist, 1)}°` : ''}. Angles are from zero lift. The lifting line is good for AR above about 4 and little sweep. Profile drag is not included.`;
    }
  });
})();
