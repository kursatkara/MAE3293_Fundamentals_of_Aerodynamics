(function () {
  const C = Play.calc, { rad, range, n } = Play.kit;
  const { sin, PI } = Math;
  const { march, around, drag } = BL;      // the methods are in boundary.js
  const airs = {};
  function layer(v) {                  // { top, low, cd, place(x, up) } for a plate, an airfoil or a cylinder
    const key = [v.body, v.code, v.a, v.Re, v.trip].join('|'); if (airs[key]) return airs[key]; const Re = 10 ** v.Re; let top, low = null, cd = null, P = null;
    if (v.body === 'Flat plate') { top = march(range(121, i => { const x = (i / 120) ** 2; return { s: x, x, y: 0, u: 1 }; }), Re, v.trip); cd = 2 * top.end.t; }
    else if (v.body === 'Cylinder') top = march(range(181, i => ({ s: i * PI / 360, x: i / 180, y: 0, u: 2 * sin(i * PI / 180) || 0 })).slice(0, 180), Re, v.trip);
    else {
      P = C.panels(v.code, rad(v.a)); [top, low] = around(P, Re, v.trip); cd = drag(top, low);      // Squire and Young
    }
    const old = Object.keys(airs); if (old.length > 60) delete airs[old[0]]; return (airs[key] = { top, low, cd, P, Re });
  }
  const profile = (q, e) => (e >= 1 ? 1 : q.lam ? 2 * e - 2 * e ** 3 + e ** 4 + q.L / 6 * e * (1 - e) ** 3 : e ** ((q.H - 1) / 2));      // u/ue at y/delta: Pohlhausen's quartic, or a power law
  const ALONG = { 'Skin friction cf': ['c_f', q => q.cf * q.u * q.u], 'Shape factor H': ['H', q => q.H], 'Thickness δ': ['δ', q => q.d99], 'Edge speed': ['u_e/V_∞', q => q.u] }, HOWS = { trip: 'by the trip', natural: 'natural', bubble: 'in a bubble' };
  Play.layers = { march, around, layer, profile, ALONG, HOWS };
})();
