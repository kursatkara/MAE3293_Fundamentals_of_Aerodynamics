#!/usr/bin/env node
/*
  The table STEM of src/playgrounds/shock-reflection-interaction/figure.js: heights of the Mach stem from tools/mach-stem.c.
  For each Mach number it finds, by bisection on a coarse grid, the largest ramp angle with a steady pattern, and then solves for the
  height at five angles between the start of Mach reflection and that one. Takes about half an hour on four cores; it is not part of
  npm run check. Run:  node tools/mach-stem-table.js    (needs a C compiler; prints the rows to paste into figure.js)
*/
const { execFile, execFileSync } = require('child_process'), path = require('path'), os = require('os');
const { oblique, thetaMax, nsFromMn, D, R } = require('../src/shared/core.js'), g = 1.4, exe = path.join(os.tmpdir(), 'mach-stem');
execFileSync('cc', ['-O3', '-march=native', '-ffast-math', path.join(__dirname, 'mach-stem.c'), '-o', exe, '-lm']);
const bisect = (ok, a, b) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } return a; };
const twice = (M, th) => { const w = oblique(M, th, g, false), r = w.type === 'shock' && w.M2 > 1 ? oblique(w.M2, th, g, false) : null; return r && r.type === 'shock' ? w.p21 * r.p21 : null; };
const detach = M => bisect(t => twice(M, t) != null, 1e-3, thetaMax(M, g)), start = M => { const p = nsFromMn(M, g).p21, d = detach(M); return twice(M, d - 1e-6) < p ? d : bisect(t => twice(M, t) < p, 1e-3, d); };
let free = Math.min(4, os.cpus().length); const queue = [];
const run = (M, t, cells, time) => new Promise(done => { const go = () => { free--; execFile(exe, [M, t, oblique(M, t * D, g, false).beta * R, cells, time], (e, out) => { free++; if (queue.length) queue.shift()(); if (e) throw e; done(/UNSTART/.test(out) ? null : +out.match(/stem ([-\d.]+)\n$/)[1]); }); }; if (free > 0) go(); else queue.push(go); });
Promise.all([1.6, 1.8, 2, 2.2, 2.5, 3, 3.5, 4, 4.5].map(async M => {
  const on = start(M) * R; let a = on, b = Math.min(thetaMax(M, g) * R - 0.2, on + 13); for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (await run(M, m, 50, 24) == null) b = m; else a = m; }
  const h = await Promise.all([0.1, 0.3, 0.5, 0.7, 0.9].map(z => run(M, on + (a - on) * z, 80, 20))); console.log(JSON.stringify([M, +on.toFixed(2), +a.toFixed(2), h]));
}));
