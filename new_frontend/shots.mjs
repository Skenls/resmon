import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const URL = process.argv[2] || 'http://localhost:8099/';
const OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
});

const logs = [];
async function newPage(w, h, dsf = 1) {
  const page = await browser.newPage();
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dsf });
  await page.goto(URL, { waitUntil: 'networkidle0' });
  return page;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function slices(page, prefix, w, step = 900) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  let i = 0;
  for (let y = 0; y < total; y += step) {
    await page.screenshot({ path: `${OUT}/${prefix}-${i++}.png`, clip: { x: 0, y, width: w, height: Math.min(step, total - y) }, captureBeyondViewport: true });
  }
  console.log(prefix, 'height', total, 'slices', i);
}

// 1. Desktop light, mid-sweep then settled
{
  const page = await newPage(1280, 900);
  await sleep(500);
  await page.screenshot({ path: `${OUT}/sweep-mid.png`, clip: { x: 0, y: 300, width: 1280, height: 700 } });
  await sleep(2500);
  await slices(page, 'desktop-light', 1280);

  // 2. Hover over the second strip
  const strip = await page.$('[role="group"] .strip-edge');
  const box = await strip.boundingBox();
  await page.mouse.move(box.x + box.width * 0.62, box.y + box.height / 2);
  await sleep(300);
  await page.screenshot({ path: `${OUT}/hover.png`, clip: { x: 0, y: 380, width: 1280, height: 640 } });

  // 3. Keyboard scrubbing
  await page.mouse.move(5, 5);
  await sleep(150);
  await page.focus('[role="group"][tabindex="0"]');
  for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
  await sleep(250);
  await page.screenshot({ path: `${OUT}/keyboard.png`, clip: { x: 0, y: 380, width: 1280, height: 640 } });
  await page.keyboard.press('Escape');

  // 4. 1 min window + paused
  await page.click('[role="radio"]:first-child');
  await page.click('button[aria-pressed]');
  await sleep(800);
  await page.screenshot({ path: `${OUT}/window1-paused.png`, clip: { x: 0, y: 300, width: 1280, height: 720 } });

  // 5. Dark theme
  await page.click('button[aria-label^="Switch to dark"]');
  await page.click('button[aria-pressed]'); // resume
  await sleep(2500);
  await slices(page, 'desktop-dark', 1280);
  await page.close();
}

// 6. Mobile
{
  const page = await newPage(390, 844, 2);
  await sleep(3000);
  await slices(page, 'mobile-light', 390, 1100);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log('mobile horizontal overflow px:', overflow);
  await page.close();
}

// 7. Tablet width
{
  const page = await newPage(820, 1000);
  await sleep(3000);
