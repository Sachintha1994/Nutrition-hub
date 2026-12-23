/**
 * Draws the app icon, splash image, favicon and Settings tab icon into assets/images.
 * Needs Playwright: npx --package=playwright node scripts/build-icons.js
 */
const path = require('path');
const { chromium } = require('playwright');

const BACKGROUND = '#090D16';
const OUT = path.join(__dirname, '../assets/images');

/** A progress ring around a leaf, in a 100 x 100 box. */
const mark = (mono) => {
  const paint = mono ? '#ffffff' : 'url(#g)';
  return `
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#10B981"/><stop offset="1" stop-color="#06B6D4"/>
  </linearGradient></defs>
  <circle cx="50" cy="50" r="40" fill="none" stroke="#ffffff" stroke-opacity="${mono ? 0.35 : 0.12}" stroke-width="10"/>
  <circle cx="50" cy="50" r="40" fill="none" stroke="${paint}" stroke-width="10" stroke-linecap="round"
    stroke-dasharray="188 252" transform="rotate(-90 50 50)"/>
  <mask id="vein"><rect width="100" height="100" fill="#fff"/>
    <path d="M30 72 C38 58 46 50 57 43" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/></mask>
  <path d="M33 65 C29 43 43 31 69 32 C70 57 57 71 37 67 Z" fill="${paint}" mask="url(#vein)"/>`;
};

const images = [
  // file, size, share of the canvas the mark fills, background, single colour
  ['icon.png', 1024, 0.66, BACKGROUND, false],
  ['android-icon-foreground.png', 1024, 0.48, null, false],
  ['android-icon-monochrome.png', 1024, 0.48, null, true],
  ['splash-icon.png', 512, 0.96, null, false],
  ['favicon.png', 48, 0.9, BACKGROUND, false],
];

/** Two sliders, to match the line style of the other tab icons. */
const settings = `<g fill="none" stroke="#000" stroke-width="2" stroke-linecap="round">
  <path d="M3 8 H10 M18 8 H21 M3 16 H6 M14 16 H21"/><circle cx="14" cy="8" r="3"/><circle cx="10" cy="16" r="3"/></g>`;

(async () => {
  const browser = await chromium.launch();
  for (const [file, size, share, background, mono] of images) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const box = 100 / share;
    const edge = (100 - box) / 2;
    await page.setContent(
      `<body style="margin:0;background:${background ?? 'transparent'}">
       <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" style="display:block"
         viewBox="${edge} ${edge} ${box} ${box}">${mark(mono)}</svg></body>`
    );
    await page.screenshot({ path: path.join(OUT, file), omitBackground: !background });
    await page.close();
  }
  for (const scale of [1, 2, 3]) {
    const size = 24 * scale;
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg"
        width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block">${settings}</svg></body>`
    );
    const suffix = scale === 1 ? '' : `@${scale}x`;
    await page.screenshot({ path: path.join(OUT, `tabIcons/settings${suffix}.png`), omitBackground: true });
    await page.close();
  }
  await browser.close();
})();
