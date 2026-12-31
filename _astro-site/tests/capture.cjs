const { chromium } = require('playwright');
const { join } = require('node:path');
const { mkdirSync } = require('node:fs');
const base = new URL(process.env.PREVIEW_URL || 'http://127.0.0.1:4372');
const output = join(__dirname, '../previews/homepage');

async function run() {
  mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
    page.setDefaultTimeout(5000);
    for (const [screen, width, height] of [
      ['desktop', 1440, 1120],
      ['mobile', 390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      const response = await page.goto(base.href);
      if (!response.ok()) throw new Error('Bad response: ' + response.status());
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((img) => img.decode()));
      });
      await page.screenshot({ path: join(output, screen + '.png'), fullPage: true });
      await page.screenshot({ path: join(output, screen + '-opening.png') });
    }
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
