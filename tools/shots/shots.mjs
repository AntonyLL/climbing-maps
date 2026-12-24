// Usage: node shots.mjs <id> <site-url> <outDir> <w>x<h> [steps.json]
// Drives system Chrome headless at a phone viewport and saves named screenshots.
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync } from 'node:fs';

const [id, base, outDir, size = '390x844', stepsFile] = process.argv.slice(2);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id || '') || !outDir)
  throw Error('Usage: node shots.mjs <id> <site-url> <outDir> <w>x<h> [steps.json]');
const url = new URL(id + '/index.html', base.endsWith('/') ? base : base + '/').href;
const [width, height] = size.split('x').map(Number);
mkdirSync(outDir, { recursive: true });
const file = stepsFile || (id === 'redrock' && new URL('./steps-rr.json', import.meta.url));
const steps = file ? JSON.parse(readFileSync(file, 'utf8')) : [{ name: 'first' }];

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  if (process.env.SHOT_LANG) await page.evaluateOnNewDocument(language =>
    localStorage.setItem('cm-lang', language), process.env.SHOT_LANG);
  await page.goto(url, { waitUntil: 'load' });
  const settle = async ms => {
    try { await page.waitForFunction(() => window.__rr && window.__rr.map.loaded() && !window.__rr.map.isMoving(), { timeout: 20000 }); } catch {}
    await new Promise(r => setTimeout(r, ms));
  };
  await settle(2500);
  for (const s of steps) {
    if (s.eval) await page.evaluate(s.eval);
    if (s.click) await page.click(s.click);
    await settle(s.wait ?? 1800);
    await page.screenshot({ path: `${outDir}/${size}-${s.name}.png` });
    const metrics = await page.evaluate(() => {
      const rect = s => document.querySelector(s).getBoundingClientRect();
      const visible = (s, bottom) => [...document.querySelectorAll(s)].filter(e => {
        const r = e.getBoundingClientRect();
        return r.height && r.top >= 0 && r.bottom <= bottom;
      }).length;
      if (document.body.innerText.includes('[object Object]')) throw Error('Unlocalized data');
      return {lang:document.documentElement.lang, rows:visible('#cardBody .listRow',rect('#cardBody').bottom),
        map:rect('#card').top - rect('#top').bottom, routes:visible('.rt',innerHeight),
        buttons:visible('.actions button',rect('#cardBody').bottom),
        tools:[...document.querySelectorAll('#tools button')].map(b=>[b.offsetLeft,b.getBoundingClientRect().y,b.offsetHeight])};
    });
    console.log('saved', s.name, JSON.stringify(metrics));
  }
  const errors = await page.evaluate(() => window.__rr.errs);
  console.log('errs', JSON.stringify(errors));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
