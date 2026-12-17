import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto('http://localhost:8099/', { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 2500));

const info = await page.evaluate(() => {
  const group = document.querySelector('[role="group"][tabindex="0"]');
  window.__ev = [];
  group.addEventListener('pointermove', (e) => window.__ev.push(['pm', Math.round(e.clientX), Math.round(e.clientY), e.target.tagName]));
  group.addEventListener('pointerleave', () => window.__ev.push(['leave']));
  const strip = group.querySelector('.strip-edge').getBoundingClientRect();
  return { strip: [strip.x, strip.y, strip.width, strip.height], scrollY: window.scrollY };
});
console.log('strip', info);

const x = info.strip[0] + info.strip[2] * 0.62;
const y = info.strip[1] + info.strip[3] / 2;
await page.mouse.move(x - 40, y);
await page.mouse.move(x, y, { steps: 6 });
await new Promise((r) => setTimeout(r, 400));
console.log('events', JSON.stringify(await page.evaluate(() => window.__ev.slice(-6))));
console.log('flag present:', await page.evaluate(() => !!document.querySelector('span.bg-ink.rounded-\\[3px\\]')));
console.log('status:', await page.evaluate(() => document.querySelector('#recorder-title').nextElementSibling.textContent));
await browser.close();
