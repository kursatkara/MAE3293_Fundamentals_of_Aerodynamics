#!/usr/bin/env node
/*
  PNG copies of the site icon, rendered from src/shared/favicon.svg with Playwright:
  assets/favicon-48.png (browser tabs that cannot show an SVG icon) and
  assets/apple-touch-icon.png (180 x 180, iPad and iPhone Home Screen).
  Run after changing the SVG:  npm run icons
*/
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const src = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'src/shared/favicon.svg')).toString('base64');

(async () => {
  const b = await chromium.launch();
  for (const [name, size] of [['favicon-48.png', 48], ['apple-touch-icon.png', 180]]) {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await p.setContent(`<body style="margin:0"><img src="${src}" width="${size}" height="${size}" style="display:block">`);
    await p.screenshot({ path: path.join(ROOT, 'assets', name) });
    console.log('assets/' + name); await p.close();
  }
  await b.close();
})();
