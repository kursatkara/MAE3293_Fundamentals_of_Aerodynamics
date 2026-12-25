#!/usr/bin/env node
/*
  PNG copies of the site icon, rendered with Playwright:
  assets/favicon-48.png from src/shared/favicon.svg (browser tabs that cannot show an SVG icon) and
  assets/apple-touch-icon.png from src/shared/icon-large.svg (180 x 180, iPad and iPhone Home Screen; adds the expansion fan).
  Run after changing either SVG:  npm run icons
*/
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const uri = f => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'src/shared', f)).toString('base64');

(async () => {
  const b = await chromium.launch();
  for (const [name, svg, size] of [['favicon-48.png', 'favicon.svg', 48], ['apple-touch-icon.png', 'icon-large.svg', 180]]) {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await p.setContent(`<body style="margin:0"><img src="${uri(svg)}" width="${size}" height="${size}" style="display:block">`);
    await p.screenshot({ path: path.join(ROOT, 'assets', name) });
    console.log('assets/' + name); await p.close();
  }
  await b.close();
})();
