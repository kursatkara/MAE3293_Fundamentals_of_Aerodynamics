(function () {
  const C = Play.calc, { rad, range, n } = Play.kit;
  const { sin, sqrt, PI, min, max, hypot } = Math;
  /* ---------- a boundary layer ---------- */
  /* Along a surface with the outer speed ue(s) of inviscid flow; lengths over L, c or D and speeds over V. Laminar: Thwaites, with
     the fits of Cebeci and Bradshaw. Transition: Michel's criterion, a trip, or a laminar separation bubble. Turbulent: Head's
     entrainment method with the Ludwieg-Tillmann friction law; separation at H = 2.4. After laminar separation the layer is taken
     to reattach as a turbulent one when Re_delta* is above 500 there (Owen and Klanfer), else it stays off. On an airfoil the march ends
     at x/c = 0.975, before the inviscid stagnation point of the trailing edge, where the method means nothing. */
  const H1of = H => (H <= 1.6 ? 3.3 + 0.8234 * (H - 1.1) ** -1.287 : 3.3 + 1.5501 * (H - 0.6778) ** -3.064), Hof = h => (h <= 3.32 ? 3 : h >= H1of(1.6) ? 1.1 + (0.8234 / (h - 3.3)) ** (1 / 1.287) : 0.6778 + (1.5501 / (h - 3.3)) ** (1 / 3.064));
  const drag2 = (H, Rt) => 0.246 * 10 ** (-0.678 * H) * max(Rt, 20) ** -0.268;
  function march(line, Re, trip) {     // line = [{ s, x, y, u }] from the start, x = the coordinate that is shown (0 to 1)
    const N = line.length, du = line.map((q, i) => { const a = line[max(0, i - 1)], b = line[min(N - 1, i + 1)]; if (!i || i === N - 1) return (b.u - a.u) / (b.s - a.s); const h = q.s - a.s, k = b.s - q.s; return ((q.u - a.u) / h * k + (b.u - q.u) / k * h) / (h + k); });
    const out = [], nu = 1 / Re, SUB = 6; let I = 0, turn = null, how = '', off = null, bubble = null, t = 0, H = 0, h1 = 0, lam = true;
    const turbulent = (q, why) => { lam = false; turn = q.x; how = why; H = 1.4; h1 = H1of(H); };
    const note = (q, d) => { const Rt = q.u * t * Re; let cf, l = 0; if (lam) { l = max(-0.09, min(0.25, t * t * d * Re)); cf = 2 * (l >= 0 ? 0.22 + 1.57 * l - 1.8 * l * l : 0.22 + 1.402 * l + 0.018 * l / (0.107 + l)) / max(Rt, 1e-9); H = l >= 0 ? 2.61 - 3.75 * l + 5.24 * l * l : 2.088 + 0.0731 / (0.14 + l); } else cf = drag2(H, Rt);
      const L = l < 0 ? 12 * l / 0.09 : 12 * min(1, l / 0.095), d99 = lam ? t / (37 / 315 - L / 945 - L * L / 9072) : t * (h1 + H); out.push({ ...q, d, t, H, cf: max(0, cf), lam, l, L, Rt, Rx: q.u * q.s * Re, d99 }); };
    const flat = line[0].u > 0.5; t = flat ? 0 : sqrt(0.075 * nu / du[0]); note(line[0], du[0]);
    for (let i = 1; i < N && off == null; i++) {
      const a = line[i - 1], b = line[i], ds = (b.s - a.s) / SUB;
      for (let j = 1; j <= SUB; j++) {
        const f = j / SUB, q = { s: a.s + (b.s - a.s) * f, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, u: a.u + (b.u - a.u) * f }, d = du[i - 1] + (du[i] - du[i - 1]) * f, um = q.u - (b.u - a.u) / SUB / 2;
        if (lam) {
          I += um ** 5 * ds; t = sqrt(0.45 * nu * I / q.u ** 6); if (!flat && i < 2) t = max(t, sqrt(0.075 * nu / du[0])); const Rt = q.u * t * Re, Rx = q.u * q.s * Re;
          if (trip < 1 && q.x >= trip) turbulent(q, 'trip'); else if (t * t * d * Re < -0.09) { if (Rt * 3.55 > 500) { bubble = q.x; turbulent(q, 'bubble'); } else { off = q.x; note(q, d); break; } } else if (Rt > 1.174 * (1 + 22400 / Rx) * Rx ** 0.46 && Rx > 1e4) turbulent(q, 'natural');
        } else {                       // Head, by the midpoint rule
          const go = (t, e, u) => { const h = Hof(e / (u * t)); return [drag2(h, u * t * Re) / 2 - (h + 2) * t / u * d, u * 0.0306 * max(0.02, e / (u * t) - 3) ** -0.6169]; };
          const u0 = q.u - (b.u - a.u) / SUB, e = h1 * u0 * t, k = go(t, e, u0), m = go(t + k[0] * ds / 2, e + k[1] * ds / 2, um), T = t + m[0] * ds; h1 = (e + m[1] * ds) / (q.u * T); t = T; H = Hof(h1); if (H >= 2.4) { off = q.x; note(q, d); break; }
        }
      }
      if (off == null) note(b, du[i]);
    }
    return { out, turn, how, off, bubble, end: out[out.length - 1] };
  }
  const airs = {};
  function around(P, Re, trip) {      // the layers on the upper and the lower side of an airfoil
    const p = P.pts, n = p.length; let z = -1; p.forEach((q, i) => { if (q.x < 0.3 && (z < 0 || q.cp > p[z].cp)) z = i; });
    return [1, -1].map(k => { const l = []; let s = 0; for (let i = z + k; i >= 0 && i < n; i += k) { const q = p[i], b = p[i - k]; s += hypot(q.x - b.x, q.y - b.y); l.push({ s, x: q.x, y: q.y, u: sqrt(max(0, 1 - q.cp)) }); } const o = l[0].s - l[0].u * (l[1].s - l[0].s) / (l[1].u - l[0].u); l.forEach(q => { q.s -= o; }); return march([{ s: 0, x: p[z].x, y: p[z].y, u: 0 }, ...l.filter(q => q.x < 0.975 || q.s < 0.5)], Re, trip); });
  }
  function layer(v) {                  // { top, low, cd, place(x, up) } for a plate, an airfoil or a cylinder
    const key = [v.body, v.code, v.a, v.Re, v.trip].join('|'); if (airs[key]) return airs[key]; const Re = 10 ** v.Re; let top, low = null, cd = null, P = null;
    if (v.body === 'Flat plate') { top = march(range(121, i => { const x = (i / 120) ** 2; return { s: x, x, y: 0, u: 1 }; }), Re, v.trip); cd = 2 * top.end.t; }
    else if (v.body === 'Cylinder') top = march(range(181, i => ({ s: i * PI / 360, x: i / 180, y: 0, u: 2 * sin(i * PI / 180) || 0 })).slice(0, 180), Re, v.trip);
    else {
      P = C.panels(v.code, rad(v.a)); [top, low] = around(P, Re, v.trip); const wake = q => 2 * q.end.t * q.end.u ** ((q.end.H + 5) / 2); if (top.off == null && low.off == null) cd = wake(top) + wake(low);      // Squire and Young
    }
    const old = Object.keys(airs); if (old.length > 60) delete airs[old[0]]; return (airs[key] = { top, low, cd, P, Re });
  }
  const profile = (q, e) => (e >= 1 ? 1 : q.lam ? 2 * e - 2 * e ** 3 + e ** 4 + q.L / 6 * e * (1 - e) ** 3 : e ** ((q.H - 1) / 2));      // u/ue at y/delta: Pohlhausen's quartic, or a power law
  const ALONG = { 'Skin friction cf': ['c_f', q => q.cf * q.u * q.u], 'Shape factor H': ['H', q => q.H], 'Thickness δ': ['δ', q => q.d99], 'Edge speed': ['u_e/V_∞', q => q.u] }, HOWS = { trip: 'by the trip', natural: 'natural', bubble: 'in a bubble' };
  Play.layers = { march, around, layer, profile, ALONG, HOWS };
})();
