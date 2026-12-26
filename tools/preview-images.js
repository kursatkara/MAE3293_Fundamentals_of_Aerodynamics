#!/usr/bin/env node
/*
  Link-preview images (1200 x 630, Open Graph / Twitter) rendered from the built pages
  with Playwright:  assets/<slug>-preview.png for each lesson and calculator, assets/<slug>-playground-preview.png for each playground, and assets/course-preview.png
  for the course home (made from the lesson previews, so run it after them).
  Run after `npm run build`:  node tools/preview-images.js [slug ...]   (playground:<slug> for a playground)
  A new lesson needs an entry in CARDS: the figure to show and how to set it up.
*/
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const course = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/course.json'), 'utf8'));

const CARDS = {
  'potential-flow-lifting-cylinder': {
    blurb: 'Elementary flows, half-bodies, the cylinder with circulation, and the Kutta–Joukowski theorem, computed live.',
    cols: '400px 1fr',
    setup: async p => {},
    figure: () => { const s = document.getElementById('lc_fig').cloneNode(true); s.setAttribute('viewBox', '0 0 760 600'); return s.outerHTML; }
  },
  'incompressible-flow-over-airfoils': {
    blurb: 'The Kutta condition, thin airfoil theory, the vortex panel method, and wind-tunnel data, computed live.',
    cols: '400px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('pm_fig').outerHTML
  },
  'finite-wings': {
    blurb: 'Downwash, induced drag, Prandtl’s lifting-line theory, taper and aspect ratio, computed live.',
    cols: '400px 1fr',
    setup: async p => { await p.click('#wg_pre button:nth-child(4)'); },
    figure: () => document.getElementById('wg_fig').outerHTML
  },
  'boundary-layers': {
    blurb: 'Laminar and turbulent boundary layers, transition, separation, and the drag of an airfoil, computed live.',
    cols: '400px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('fp_fig').outerHTML
  },
  'compressible-flow-preliminaries': {
    blurb: 'Perfect-gas thermodynamics, entropy, compressibility, and total conditions, computed live.',
    cols: '420px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('tc_fig').outerHTML
  },
  'normal-shock-waves': {
    blurb: 'Speed of sound, total and sonic conditions, the normal-shock relations, entropy, and the Pitot tube, computed live.',
    cols: '400px 1fr',
    setup: async p => { await p.fill('#ns_M', '2.5'); await p.dispatchEvent('#ns_M', 'input'); },
    figure: () => document.getElementById('ns_sch').outerHTML + document.getElementById('ns_fig').outerHTML
  },
  'oblique-shock-expansion-waves': {
    blurb: 'Mach waves, θ–β–M, Prandtl–Meyer fans, and shock-expansion theory for supersonic airfoils, computed live.',
    cols: '430px 1fr',
    setup: async p => { await p.click('#af_pre button:has-text("Diamond ε = 5°")'); },
    figure: () => { const s = document.getElementById('af_fig').cloneNode(true);
      s.setAttribute('viewBox', '196 60 584 350'); [...s.querySelectorAll('text')].forEach(t => { if (t.textContent.startsWith('slip')) t.remove(); }); return s.outerHTML; }
  },
  'isentropic-flow': {
    dir: 'calculators', eyebrow: 'MAE 3293 · Calculator', title: 'Isentropic Flow Calculator',
    blurb: 'Mach number, p₀/p, ρ₀/ρ, T₀/T and A/A* from any one of them, in place of Appendix A.',
    cols: '420px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('is_fig').outerHTML
  },
  'normal-shock': {
    dir: 'calculators', eyebrow: 'MAE 3293 · Calculator', title: 'Normal Shock Calculator',
    blurb: 'M₂, p₂/p₁, ρ₂/ρ₁, T₂/T₁, p₀,₂/p₀,₁ and the Pitot ratio from any one of them, in place of Appendix B.',
    cols: '420px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('ns_sch').outerHTML
  },
  'oblique-shock': {
    dir: 'calculators', eyebrow: 'MAE 3293 · Calculator', title: 'Oblique Shock Calculator',
    blurb: 'Any two of M₁, θ and β give the third, weak or strong, with the property ratios across the shock.',
    cols: '420px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('ob_sch').outerHTML + document.getElementById('ob_fig').outerHTML
  },
  'conical-shock': {
    dir: 'calculators', eyebrow: 'MAE 3293 · Calculator', title: 'Conical Shock Calculator',
    blurb: 'The Taylor–Maccoll solution: any two of M₁, the cone angle and the shock angle give the third, with the state on the surface.',
    cols: '420px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('cn_sch').outerHTML + document.getElementById('cn_fig').outerHTML
  },
  'prandtl-meyer-expansion': {
    dir: 'calculators', eyebrow: 'MAE 3293 · Calculator', title: 'Prandtl–Meyer Function Calculator',
    blurb: 'ν and μ in place of Appendix C, and M₂ with the pressure, density and temperature ratios for an expansion or an isentropic compression.',
    cols: '420px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('pm_sch').outerHTML
  },
  'supersonic-airfoils': {
    dir: 'calculators', eyebrow: 'MAE 3293 · Calculator', title: 'Supersonic Airfoils Calculator',
    blurb: 'Shock-expansion theory for a flat plate, a wedge and a diamond airfoil, with linear theory for comparison.',
    cols: '420px 1fr',
    setup: async p => {},
    figure: () => document.getElementById('fig').outerHTML
  },
  'nozzles-diffusers-wind-tunnels': {
    blurb: 'Area–Mach relation, choked flow, and normal shocks in a converging-diverging nozzle, computed live.',
    cols: '400px 1fr',
    setup: async p => { await p.click('#nz_pre button:nth-child(4)'); },
    figure: () => document.getElementById('nz_fig').outerHTML + document.getElementById('nz_p').outerHTML
  }
};

// The playgrounds share one card: the figure at its first values. A slug may also be that of a lesson, so their images end in -playground.
course.playgrounds.forEach(P => { CARDS['playground:' + P.slug] = { dir: 'playgrounds', file: P.slug, eyebrow: 'MAE 3293 · Playground', title: P.title, blurb: P.summary, cols: '330px 1fr', setup: async p => {},
  figure: () => { const s = document.getElementById('pg_svg').cloneNode(true); s.querySelectorAll('.grip').forEach(e => e.remove()); return s.outerHTML; } }; });

async function card(b, L) {
  const C = CARDS[L.slug]; if (!C) { console.log('no CARDS entry for', L.slug); return; }
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.emulateMedia({ colorScheme: 'light' });
  await p.goto('file://' + path.join(ROOT, C.dir || 'lessons', (C.file || L.slug) + '.html')); await p.waitForTimeout(800);
  await p.evaluate(() => { try { localStorage.removeItem('theme'); } catch (e) {} document.documentElement.setAttribute('data-theme', 'light'); });
  await C.setup(p); await p.waitForTimeout(400);
  const fig = await p.evaluate(C.figure), name = C.file ? C.file + '-playground-preview.png' : L.slug + '-preview.png';
  await p.evaluate(([L, C, fig]) => {
    document.body.innerHTML = `<div style="width:1200px;height:630px;box-sizing:border-box;padding:40px 52px;display:grid;grid-template-columns:${C.cols};gap:28px;align-items:center;background:var(--bg);border-top:10px solid var(--accent)">
      <div style="display:flex;flex-direction:column;gap:18px">
        <p class="eyebrow" style="font-size:17px">${C.eyebrow}</p>
        <h1 style="font-size:${C.size}px;line-height:1.05">${L.title}</h1>
        <p style="font-size:21px;color:var(--muted);line-height:1.4">${C.blurb}</p>
        <p style="font-size:16px;color:var(--muted)">Kursat Kara · Oklahoma State University</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">${fig}</div></div>`;
    document.querySelectorAll('svg').forEach(s => { s.style.width = '100%'; s.style.height = 'auto'; s.style.minWidth = '0'; });
    document.body.style.padding = '0'; document.body.style.margin = '0';
  }, [{ title: C.title || L.title }, { size: C.file ? 42 : 52, cols: C.cols, blurb: C.blurb, eyebrow: C.eyebrow || 'MAE 3293 · Interactive lesson' }, fig]);
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(ROOT, 'assets', name) });
  console.log('assets/' + name); await p.close();
}

async function home(b) {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.emulateMedia({ colorScheme: 'light' });
  await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  const imgs = course.lessons.slice(-2).map(L => 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'assets', L.slug + '-preview.png')).toString('base64'));
  await p.evaluate(([imgs, n]) => {
    document.body.innerHTML = `<div style="width:1200px;height:630px;box-sizing:border-box;padding:40px 52px;display:grid;grid-template-columns:520px 520px;gap:56px;align-items:center;background:var(--bg);border-top:10px solid var(--accent)">
      <div style="display:flex;flex-direction:column;gap:18px">
        <p class="eyebrow" style="font-size:17px">MAE 3293 · Oklahoma State University</p>
        <h1 style="font-size:58px;line-height:1.05">Fundamentals of Aerodynamics</h1>
        <p style="font-size:22px;color:var(--muted);line-height:1.4">Interactive lessons in which every figure is computed live from the exact gas-dynamic relations.</p>
        <p style="font-size:16px;color:var(--muted)">Kursat Kara</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">${imgs.map(s => `<img src="${s}" style="width:100%;height:auto;border:1px solid var(--line);display:block">`).join('')}</div></div>`;
    document.body.style.padding = '0'; document.body.style.margin = '0';
  }, [imgs, course.lessons.length]);
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(ROOT, 'assets/course-preview.png') });
  console.log('assets/course-preview.png'); await p.close();
}

(async () => {
  const only = process.argv.slice(2);
  const b = await chromium.launch();
  for (const L of [...course.lessons, ...course.calculators.filter(C => !C.legacy), ...course.playgrounds.map(P => ({ slug: 'playground:' + P.slug }))]) if (!only.length || only.includes(L.slug)) await card(b, L);
  await home(b);
  await b.close();
})();
