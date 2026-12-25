(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, deg, num, terms, rows, OLD, tx, n } = Play.kit;
  const { sqrt, abs, min, max, hypot, asin, sin, cos, tan, PI } = Math;
  /* ---------- an airplane in level flight, and the sound that reaches an observer on the ground ---------- */
  /* Lengths in km, times in s. The observer is at x = 0 on the ground and the airplane passes overhead at t = 0. The air is at rest and
     the speed of sound is the same at every height, so sound sent out at (X, h) reaches the observer at the time X/V + r/a. */
  const A = 0.34, FROM = -20, TO = 40;
  function heard(v) {
    const { M, h } = v, V = M * A, B = M > 1 ? sqrt(M * M - 1) : null, arrive = X => X / V + hypot(X, h) / A, now = v.x / V;
    // the places from which sound arrives at this moment: X/V + sqrt(X^2 + h^2)/a = t
    const at = t => { const k = 1 - 1 / (M * M), b = -2 * A * t / M, c = A * A * t * t - h * h, q = k * -1, out = []; if (abs(q) < 1e-9) { const X = -c / (b || 1e-12); if (A * t - X / M >= 0) out.push(X); return out; }
      // (a t - X/M)^2 = X^2 + h^2  ->  (1/M^2 - 1) X^2 - (2 a t/M) X + a^2 t^2 - h^2 = 0
      const d = b * b - 4 * q * c; if (d < 0) return out; for (const s of [1, -1]) { const X = (-b + s * sqrt(d)) / (2 * q); if (A * t - X / M >= -1e-9) out.push(X); } return out.sort((p, q) => q - p); };
    const X = at(now), tone = X => 1 / (1 - M * (-X / hypot(X, h)));     // the pitch heard over the pitch sent; negative: heard in reverse order
    return { M, h, V, B, arrive, now, at, X, tones: X.map(tone), tone, mu: M > 1 ? asin(1 / M) : null, delay: B && h * B / (M * A), ahead: B && h * B, sent: B && -h / B, path: B && h * M / B, boom: B != null && v.x >= h * B };
  }
  Play.add({
    id: 'mach-waves-sonic-boom', name: 'Mach waves and the sonic boom', theory: { heard, A },
    params: [num('M', 'Mach number M', 1.6, 0.2, 3, 0.02), num('x', 'Airplane past the observer, km', 12.5, -15, 35, 0.25), num('h', 'Altitude h, km', 10, 2, 15, 0.5)],
    play: {
      still: true,
      about: 'An airplane sends out sound as it flies. Drag it along its path and see which sound has reached the observer on the ground.',
      runs: [
        { name: 'Fly past', path: () => [{ set: { x: -15 }, s: 0.5 }, { set: { x: 35 }, s: 9 }] },
        { name: 'Speed up', path: v => [{ set: { M: 0.4 }, s: 1 }, { set: { M: 2.6 }, s: 8 }, { set: { M: v.M }, s: 1.5 }] }
      ],
      steps: [
        { name: 'The cone', ask: 'The airplane flies at Mach 2. What is the Mach angle μ, between its path and the edge of the cone?', pick: ['30°', '45°', '60°'], right: 0, from: { M: 0.8, x: 10, h: 10 }, set: { M: 2, x: 10, h: 10 }, then: '30°, since sin μ = 1/M = 0.5. The faster it flies, the narrower the cone.' },
        { name: 'When do we hear it', ask: 'It passes 10 km above us at Mach 2. How far past us is it when we hear the boom?', pick: ['Right overhead', 'About 5 km', 'About 17 km'], right: 2, from: { M: 2, x: 0, h: 10 }, set: { M: 2, x: 17.5, h: 10 }, then: 'About 17 km, 25 seconds after it was overhead. Until then we hear nothing: the airplane has outrun its own sound.' },
        { name: 'Who hears a boom', ask: 'An airplane has been at Mach 1.6 for an hour. Who on the ground hears a boom?', pick: ['Those where it passed Mach 1', 'All along its path', 'Nobody any more'], right: 1, from: { M: 1.6, x: 0, h: 10 }, set: { M: 1.6, x: 12.5, h: 10 }, then: 'All along its path. The cone moves with the airplane and sweeps over the ground. Each observer hears it once, when it arrives. It has nothing to do with the moment of passing Mach 1.' },
        { name: 'Slower and faster', ask: 'At Mach 1.2 the boom comes 16 s after the airplane is overhead, at 10 km. What is it at Mach 3?', pick: ['Shorter, about 7 s', 'The same', 'Longer, about 28 s'], right: 2, from: { M: 1.2, x: 6.75, h: 10 }, set: { M: 3, x: 28.5, h: 10 }, vs: true, then: 'Longer, about 28 s. The cone lies flatter. For very large M the delay goes to h/a, the time for sound to come straight down, here 29 s.' },
        { name: 'Why a boom', ask: 'The curve below gives the arrival time of the sound sent from each point X of the path. At Mach 1.6 it has a lowest point. What happens there?', pick: ['The sound is lost', 'Sound from many points arrives together', 'The airplane is overhead'], right: 1, from: { M: 0.8, x: 5, h: 10 }, set: { M: 1.6, x: 12.5, h: 10 }, vs: true, then: 'Sound from many points arrives together. Around the lowest point, at X = −8 km, the arrival time hardly changes, so a long piece of the path is heard at one instant. Below Mach 1 the curve has no such point.' }
      ],
      lesson: [
        { say: 'Every 6 seconds a green circle leaves the airplane and grows at the speed of sound. At Mach 0.5 the circles are closer together ahead, and the pitch there is higher.', set: { M: 0.5, x: -5, h: 10 } },
        { say: 'At Mach 1 the airplane keeps up with its own sound. All circles touch at the nose, and nothing ahead can hear it.', set: { M: 1, x: 5, h: 10 } },
        { say: 'Faster than sound, the airplane leaves its circles behind. They all touch the red lines: the Mach cone. Outside it there is silence.', set: { M: 1.6, x: 5, h: 10 } },
        { say: 'The cone moves along with the airplane. When its edge reaches the observer, there is the boom. The dashed blue line is the way of that sound, at a right angle to the cone.', set: { M: 1.6, x: 12.5, h: 10 } },
        { say: 'After the boom two sounds arrive at once: one sent before the boom’s sound, one sent after it. The orange line crosses the curve below in two points.', set: { M: 1.6, x: 25, h: 10 } },
        { say: 'Lower flight brings the boom sooner, and in reality louder, because it spreads less. This is why supersonic flight over land is restricted in many countries.', set: { M: 1.6, x: 5, h: 4 } }
      ]
    },
    make(f, v) {
      const S = heard(v), old = v.ref && heard(v.ref), X0 = 70, k = 950 / (TO - FROM), GY = 400, px = x => X0 + k * (x - FROM), py = y => GY - k * y, lo = FROM, hi = TO, roof = 48;
      const clip = (l, o) => { let part = []; const go = () => { if (part.length > 1) f.line(part, o); part = []; }; l.forEach(([x, y]) => (x >= lo && x <= hi && y >= 0 && py(y) >= roof ? part.push([px(x), py(y)]) : go())); go(); };
      // the wave fronts sent out every few seconds, now
      const gap = 6, sent = range(26, i => v.x - (i + (v.x / S.V / gap - Math.floor(v.x / S.V / gap))) * gap * S.V).filter(X => X <= v.x);
      sent.forEach(X => { const r = (v.x - X) / S.M; if (r > 0.2 && r < 75) clip(range(181, i => [X + r * cos(2 * PI * i / 180), v.h + r * sin(2 * PI * i / 180)]), { w: 1.8, c: GREEN }); if (X > lo) f.dot([px(X), py(v.h)], { c: GREEN, w: 4 }); });
      if (S.mu) { const t = tan(S.mu); [-1, 1].forEach(s => { const l = s < 0 ? v.h / t : ((GY - roof) / k - v.h) / t, e = max(lo, v.x - l), g = [e, v.h + s * (v.x - e) * t]; if (v.x > lo) f.line([[px(v.x), py(v.h)], [px(g[0]), py(g[1])]], { c: RED, w: 5 }); }); }
      f.line([[X0, py(v.h)], [px(hi), py(v.h)]], { w: 1.5, c: GRAY, dash: 'dash' });
      f.wall([px(hi), GY], [X0, GY], { flip: true });
      // the paths of the sound that arrives now
      const hit = F => F.boom && F.now - F.delay < 0.6; (hit(S) ? [S.sent] : S.X).forEach(X => { if (X >= lo && X <= v.x + 1e-6) f.line([[px(X), py(v.h)], [px(0), GY]], { c: BLUE, w: 3, dash: 'dash' }); });
      const p = [px(v.x), py(v.h)], plane = [[26, 0], [12, -5], [2, -5], [-10, -22], [-17, -22], [-10, -5], [-20, -4], [-27, -13], [-32, -13], [-28, 0], [-32, 2], [-24, 4], [12, 4], [26, 0]]; f.line(plane.map(([a, b]) => [p[0] + a - 26, p[1] + b]), { ...BODY, w: 3 });
      f.dot([px(0), GY - 8], { c: ORANGE, w: 14 }).text(px(0), GY + 38, 'Observer', { size: 24, c: ORANGE });
      if (S.ahead && S.ahead < hi) f.line([[px(S.ahead), py(v.h) - 9], [px(S.ahead), py(v.h) + 9]], { c: RED, w: 4 });
      const word = !S.X.some(X => X <= v.x + 1e-6) ? 'Silence' : hit(S) ? 'Boom!' : S.X.length > 1 && S.M > 1 ? 'Two sounds at once' : 'One sound'; f.text(X0, 24, `The observer hears: ${word}`, { at: 0, size: 26, c: word === 'Boom!' ? RED : K });
      if (S.mu) f.text(px(hi), 24, `Mach angle μ = ${fx(deg(S.mu), 1)}°`, { at: 1, size: 26, c: RED });
      // when the sound from each point of the path arrives; the same scale along x as above
      const all = range(241, i => lo + (hi - lo) * i / 240), T = [lo, hi, 0].map(S.arrive), least = min(...all.map(S.arrive)), bot = -60, tall = 140, W = f.axes({ x: X0, y: 520, w: 950, h: 270, xr: [lo, hi], yr: [bot, tall], xt: range(7, i => -20 + 10 * i), yt: [-60, 0, 60, 120], dx: 0, dy: 0, xl: 'X, km', yl: '', zero: true });
      f.text(X0 + 14, 484, 'Arrival time at the observer, s', { at: 0, size: 26 }).text(px(hi), 484, 'for sound sent from X', { at: 1, size: 24, c: BLUE });
      const show = (F, o) => { let part = []; const go = () => { if (part.length > 1) f.line(part, o); part = []; }; all.forEach(X => { const t = F.arrive(X); if (t >= bot && t <= tall) part.push(W(X, t)); else go(); }); go(); }; if (old) show(old, OLD); show(S, { c: BLUE });
      if (S.now >= bot && S.now <= tall) { f.line([W(lo, S.now), W(hi, S.now)], { c: ORANGE, w: 3 }).text(px(hi) - 6, W(0, S.now)[1] - 18, 'now', { at: 1, size: 24, c: ORANGE, halo: true }); S.X.forEach(X => { if (X >= lo && X <= hi) f.dot(W(X, S.now), { c: ORANGE, w: 10 }); }); }
      if (S.sent != null && S.sent > lo) f.dot(W(S.sent, S.delay), { c: RED, w: 11 });
      // the table
      const km = x => (x == null ? '–' : `${fx(x, 1)} km`), pitch = S => (hit(S) ? 'boom' : S.X.length ? S.tones.map(t => fx(abs(t), 2)).join(', ') : '–'), facts = S => [['Speed of the airplane', `${fx(1000 * S.V, 0)} m/s`], ['Mach angle μ', S.mu ? `${fx(deg(S.mu), 1)}°` : '–', RED], ['Boom heard after passing', S.B ? `${fx(S.delay, 1)} s` : 'no boom', RED], ['Airplane is then ahead by', km(S.ahead)], ['Boom was sent from X', km(S.sent)], ['Its way to the ground', km(S.path)], ['Time now', `${fx(S.now, 1)} s`, ORANGE], ['Pitch heard / sent', pitch(S), BLUE]];
      rows(f, 1130, 70, facts(S), v, old && facts(old));
      const R = f.axes({ x: 1190, y: 500, w: 330, h: 270, xr: [0, 3], yr: [0, 90], xt: [0, 1, 2, 3], yt: [0, 30, 60, 90], dx: 0, dy: 0, xl: '', yl: '' }); f.text(1206, 458, 'Mach angle, degrees', { at: 0, size: 26 }).text(1520, 838, 'M', { at: 1, size: 26 });
      f.line([R(1, 90), ...range(60, i => 1 + 2 * ((i + 1) / 60) ** 2).map(M => R(M, deg(asin(1 / M))))], { c: RED }); if (old && old.mu) f.dot(R(old.M, deg(old.mu)), { c: GRAY, w: 10 }); if (S.mu) f.dot(R(S.M, deg(S.mu)), { c: RED, w: 12 }); else f.text(R(0.5, 0)[0], R(0, 45)[1], 'no cone', { size: 24, c: GRAY });
      const g = R(S.M, 0); f.handles = [{ name: 'x', x: p[0], y: p[1], to: (x, y) => ({ x: Math.round(4 * max(-15, min(35, (x - X0) / k + FROM))) / 4, h: Math.round(2 * max(2, min(15, (GY - y) / k))) / 2 }) }, { name: 'M', x: g[0], y: g[1], to: x => +(Math.round(50 * max(0.2, min(3, (x - 1190) / 110))) / 50).toFixed(2) }];
      // what a tap explains
      const N = (x, d = 1) => n(x, d), M2 = n(S.M, 2);
      const angle = () => (S.mu ? { title: 'The Mach angle', tex: tx`\sin\mu=\frac{a\,t}{V\,t}=\frac1M=\frac1{${M2}}\ \Rightarrow\ \mu=${N(deg(S.mu))}^\circ`, say: 'In the time t the sound spreads by at while the airplane moves by Vt. All the circles touch one cone, the Mach cone.' } : { title: 'No Mach cone', tex: tx`M=${M2}${S.M < 1 ? '<1' : ''}\ \Rightarrow\ a\,t${S.M < 1 ? '>' : '='}V\,t`, say: S.M < 1 ? 'The sound runs ahead of the airplane, so the circles never touch one another. They only crowd together in front.' : 'The airplane moves as fast as its sound. All circles touch at its nose.' });
      const boom = () => (S.B ? { title: 'When the boom is heard', tex: tx`\Delta t=\frac{h}{a}\frac{\sqrt{M^2-1}}{M}=\frac{${N(S.h)}}{0.34}\cdot\frac{${n(S.B, 3)}}{${M2}}=${N(S.delay)}\ \text{s}\\ x=h\sqrt{M^2-1}=${N(S.ahead)}\ \text{km}`, say: 'The time from the moment the airplane is overhead until the Mach cone reaches the observer.' } : { title: 'No boom', tex: tx`M=${M2}\le1`, say: 'A sonic boom needs a Mach cone, and there is none at this speed.' });
      const source = () => (S.B ? { title: 'Where the boom comes from', tex: tx`X=-\frac{h}{\sqrt{M^2-1}}=${N(S.sent)}\ \text{km},\qquad r=\frac{hM}{\sqrt{M^2-1}}=${N(S.path)}\ \text{km}`, say: 'The sound of the boom left the airplane before it was overhead, and travels at a right angle to the Mach cone.' } : boom());
      const tones = () => ({ title: 'The pitch', tex: S.X.length ? S.X.map((X, i) => tx`\frac{f}{f_0}=\frac{1}{1-M\cos\theta}=\frac{1}{1-${M2}(${n(-X / hypot(X, S.h), 3)})}=${n(S.tones[i], 2)}`).join(tx`\\ `) : tx`t<${S.B ? N(S.delay) : '0'}\ \text{s}`, say: !S.X.length ? 'No sound has arrived yet. The airplane comes faster than its own sound.' : S.tones.some(t => t < 0) ? 'θ is the angle between the flight path and the direction to the observer when the sound was sent. A negative value means that the sound arrives in reverse order: the last sent is heard first.' : 'The Doppler effect. θ is the angle between the flight path and the direction to the observer when the sound was sent.' });
      const speed = () => ({ title: 'Speed', tex: tx`V=Ma=${M2}(340)=${n(1000 * S.V, 0)}\ \text{m/s}`, say: 'With one speed of sound at every height. In the real atmosphere it falls from 340 m/s on the ground to 295 m/s at 11 km.' }), time = () => ({ title: 'Time', tex: tx`t=\frac xV=\frac{${N(v.x)}}{${n(S.V, 3)}}=${N(S.now)}\ \text{s}`, say: 'Counted from the moment when the airplane is overhead.' });
      const table = [speed, angle, boom, boom, source, source, time, tones];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 375) return table[max(0, min(7, Math.round((y - 70) / 40)))](); if (x > 1130 && y > 440 && y < 850) return angle(); if (x > 1060) return null; const X = (x - X0) / k + FROM;
        if (y > 500 && y < 815) { if (X < lo || X > hi) return null; const t = S.arrive(X); return { title: `Sound sent from X = ${fx(X, 1)} km`, tex: tx`t=\frac XV+\frac{\sqrt{X^2+h^2}}{a}=${N(X / S.V)}+${N(hypot(X, S.h) / A)}=${N(t)}\ \text{s}`, say: S.B ? 'Near the lowest point of the curve the sound from a long piece of the path arrives almost at once. That is the boom.' : 'The curve only rises: sound arrives in the order in which it was sent.', ...(t > bot && t < tall ? { at: W(X, t) } : {}) }; }
        if (y > 445 || y < 40 || X < lo || X > hi) return null; if (hypot(x - px(0), y - GY) < 40) return S.B && !S.boom ? tones() : boom(); if (hypot(x - p[0], y - p[1]) < 40) return speed(); const Z = (GY - y) / k, d = v.x - X; if (S.mu && d > 0 && abs(abs(Z - S.h) - d * tan(S.mu)) * cos(S.mu) < 0.7) return angle(); const inside = S.mu ? d > 0 && abs(Z - S.h) < d * tan(S.mu) : true;
        return { title: inside ? 'Sound has been here' : 'Zone of silence', tex: S.mu ? tx`\left|z-h\right|${inside ? '<' : '>'}(x_{plane}-x)\tan\mu` : tx`M=${M2}<1`, say: inside ? (S.mu ? 'Inside the Mach cone. Every point here has already felt the airplane.' : 'Below the speed of sound every point feels the airplane, also those ahead of it.') : 'Outside the Mach cone nothing can tell that the airplane is coming.' };
      };
      terms(f, `sound from a point in still air at a = 340 m/s, the same at every height; no wind. A green circle every ${gap} s. The real boom also bends with the temperature.`);
      return S.B ? `The boom reaches the observer ${fx(S.delay, 1)} s after the airplane passes overhead. By then it is ${fx(S.ahead, 1)} km ahead.` : `Below the speed of sound there is no boom. The observer hears the airplane all the time, with a pitch of ${pitch(S)} times the one it sends.`;
    }
  });
})();
