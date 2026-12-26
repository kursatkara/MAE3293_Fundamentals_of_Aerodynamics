/* ---------- incompressible boundary layers: similar solutions, flat-plate results, and integral methods along a body ---------- */
/* Used by the boundary-layer lesson and by layers.js (playgrounds). Needs no other script. Checked in tools/check-tables.js. */
const BL = (() => {
  const { sqrt, exp, log10, min, max, hypot, abs, floor } = Math;
  /* ---------- similar solutions ---------- */
  /* Falkner-Skan flows ue = C x^m: f''' + (m+1)/2 f f'' + m(1 - f'^2) = 0, with η = y sqrt(ue/(νx)) and u/ue = f'. m = 0 is the
     Blasius equation. integrate(m, s): Runge-Kutta from the wall with the guess f''(0) = s; it stops when the profile runs away. */
  const SEP = -0.0904;                 // m of the profile with zero wall friction
  const reach = m => (m < 0 ? 12 : 10 - 4 * min(1, m));
  function integrate(m, s, end = reach(m), n = 400) {
    const h = end / n, a = (m + 1) / 2, d = ([f, u, w]) => [u, w, -a * f * w - m * (1 - u * u)], go = (y, k, c) => [y[0] + c * k[0], y[1] + c * k[1], y[2] + c * k[2]];
    let y = [0, 0, s]; const out = [[0, ...y]];
    for (let i = 1; i <= n; i++) {
      const p = d(y), q = d(go(y, p, h / 2)), r = d(go(y, q, h / 2)), t = d(go(y, r, h)); y = y.map((v, j) => v + h / 6 * (p[j] + 2 * q[j] + 2 * r[j] + t[j])); out.push([i * h, ...y]);
      if (abs(y[1]) > 3) break;
    }
    return out;                        // [η, f, f', f'']
  }
  /* the solution with f' = 1 at the edge, found by bisection on f''(0), and its thicknesses in units of sqrt(νx/ue) */
  function similar(m) {
    /* a guess is too small if f' ends below 1. For m > 0 a wrong profile can turn back, so what counts is whether it first passes 1 or its maximum. */
    const small = s => { const y = integrate(m, s); if (m > 0) for (const q of y) { if (q[2] > 1) return false; if (q[3] < 0) return true; } return y[y.length - 1][2] < 1; };
    let lo = 0, hi = 2; for (let i = 0; i < 52; i++) { const s = (lo + hi) / 2; if (small(s)) lo = s; else hi = s; }
    const w = (lo + hi) / 2, y = integrate(m, w), h = y[1][0]; let ds = 0, th = 0, d99 = NaN;
    for (let i = 1; i < y.length; i++) { const a = min(1, y[i - 1][2]), b = min(1, y[i][2]); ds += h * (2 - a - b) / 2; th += h * (a * (1 - a) + b * (1 - b)) / 2; if (isNaN(d99) && b >= 0.99) d99 = y[i - 1][0] + h * (0.99 - a) / (b - a); }
    const u = e => { const q = e / h, i = floor(q); return i >= y.length - 1 ? 1 : min(1, y[i][2] + (q - i) * (y[i + 1][2] - y[i][2])); };
    return { m, beta: 2 * m / (m + 1), fw: w, y, ds, th, H: ds / th, d99, u };
  }
  /* ---------- flat plate, by the Reynolds number ---------- */
  const lam = { delta: 5.0, ds: 1.721, th: 0.664, cf: Re => 0.664 / sqrt(Re), CF: Re => 1.328 / sqrt(Re) };      // Blasius
  const tur = { delta: Re => 0.37 * Re ** -0.2, cf: Re => 0.0592 * Re ** -0.2, CF: Re => 0.074 * Re ** -0.2 };    // fifth-root formulas; delta over x
  const schlichting = Re => 0.455 / log10(Re) ** 2.58;                                                             // turbulent from the leading edge, to Re of 10^9
  const mixed = (Re, cr) => (Re <= cr ? lam.CF(Re) : tur.CF(Re) - cr / Re * (tur.CF(cr) - lam.CF(cr)));
  /* the same plate with θ continuous at transition; 0.037 is θ/x·Re^(1/5) of the fifth-root formula */
  const joined = (Re, cr) => (Re <= cr ? lam.CF(Re) : 2 * ((0.664 * sqrt(cr) / Re) ** 1.25 + 0.037 ** 1.25 * Re ** -0.25 * (1 - cr / Re)) ** 0.8);
  /* law of the wall in one formula (Spalding): y+ for a given u+ */
  const KAPPA = 0.41, B = 5.0, spalding = u => u + exp(-KAPPA * B) * (exp(KAPPA * u) - 1 - KAPPA * u - (KAPPA * u) ** 2 / 2 - (KAPPA * u) ** 3 / 6);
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
  function around(P, Re, trip) {      // the layers on the upper and the lower side of an airfoil
    const p = P.pts, n = p.length; let z = -1; p.forEach((q, i) => { if (q.x < 0.3 && (z < 0 || q.cp > p[z].cp)) z = i; });
    return [1, -1].map(k => { const l = []; let s = 0; for (let i = z + k; i >= 0 && i < n; i += k) { const q = p[i], b = p[i - k]; s += hypot(q.x - b.x, q.y - b.y); l.push({ s, x: q.x, y: q.y, u: sqrt(max(0, 1 - q.cp)) }); } const o = l[0].s - l[0].u * (l[1].s - l[0].s) / (l[1].u - l[0].u); l.forEach(q => { q.s -= o; }); return march([{ s: 0, x: p[z].x, y: p[z].y, u: 0 }, ...l.filter(q => q.x < 0.975 || q.s < 0.5)], Re, trip); });
  }
  /* drag coefficient of an airfoil from its two layers (Squire and Young); null after separation */
  const wake = q => 2 * q.end.t * q.end.u ** ((q.end.H + 5) / 2), drag = (top, low) => (top.off == null && low.off == null ? wake(top) + wake(low) : null);
  /* Thwaites' method for ue = U(1 - x/L), with x in units of L: θ²U/(νL), λ, and the place where λ = -0.09 */
  const howarth = { theta2: x => 0.075 * ((1 - x) ** -6 - 1), lambda: x => -0.075 * ((1 - x) ** -6 - 1), sep: 1 - (1 + 0.09 / 0.075) ** (-1 / 6) };
  return { SEP, reach, integrate, similar, lam, tur, schlichting, mixed, joined, KAPPA, B, spalding, march, around, drag, howarth };
})();
if (typeof module !== 'undefined') module.exports = BL;
