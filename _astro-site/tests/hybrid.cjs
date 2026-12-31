// Start the local preview separately, then run node tests/hybrid.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = new URL(process.env.PREVIEW_URL || 'http://127.0.0.1:4372');

async function checkLayout(page) {
  const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(excess <= 0, 'Horizontal overflow of ' + excess + 'px at ' + page.url());
}

async function checkHomepage(page, width, required) {
  const route = '/';
  console.log(route, width);
  await page.setViewportSize({ width, height: 900 });
  const response = await page.goto(new URL(route, base).href);
  assert.ok(response.ok(), 'HTTP ' + response.status());
  assert.equal(new URL(page.url()).pathname, route);
  const info = await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images];
    for (const img of images) img.loading = 'eager';
    await Promise.allSettled(images.map((img) => img.decode()));
    const links = [...document.links];
    return {
      hrefs: links.map((a) => a.href),
      missing: links
        .filter(
          (a) =>
            a.origin === location.origin &&
            a.pathname === location.pathname &&
            a.href.includes('#') &&
            !document.getElementById(decodeURIComponent(a.hash.slice(1))),
        )
        .map((a) => a.href),
      broken: images.filter((img) => !img.naturalWidth).map((img) => img.src),
      expanded: [...document.querySelectorAll('details[open]')].map((el) => el.id),
      smooth: getComputedStyle(document.documentElement).scrollBehavior === 'smooth',
    };
  });
  assert.deepEqual(info.broken, [], 'Broken images');
  assert.deepEqual(info.missing, [], 'Broken fragment links');
  assert.equal(await page.locator('#writing .archive-link').getAttribute('href'), '/archive/');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://digital-spaceti.me/');
  assert.equal(await page.locator('link[type="application/rss+xml"]').getAttribute('href'), '/feed.xml');
  assert.equal(await page.locator('meta[name="robots"][content*="noindex"]').count(), 0);
  assert.deepEqual(info.expanded, ['jaguar'], 'Only the jaguar project should start open');
  const jaguarLink = page.locator('#jaguar .actions a').first();
  assert.equal(await jaguarLink.getAttribute('href'), 'https://jaguaridentification.github.io/');
  assert.equal((await jaguarLink.innerText()).trim(), 'Visit project website');
  assert.equal(info.smooth, false, 'Smooth scrolling with reduced motion');
  for (const href of required) assert.ok(info.hrefs.includes(href), 'Missing link ' + href);
  const portrait = page.locator('.portrait');
  assert.equal(await portrait.count(), 1);
  assert.ok(await portrait.isVisible());
  assert.equal(await page.locator('.preview-bar').count(), 0);
  const filter = () => portrait.evaluate((img) => getComputedStyle(img).filter);
  assert.equal(await filter(), 'none', 'Portrait must start in colour');
  await portrait.hover();
  assert.equal(await filter(), 'none', 'Portrait must remain in colour on hover');
  await page.mouse.move(0, 0);
  assert.equal(await filter(), 'none', 'Portrait must remain in colour after hover');
  await checkLayout(page);

  const planes = page.locator('.plane');
  const geometry = () => planes.evaluateAll((els) => els.map((el) => [el.offsetWidth, el.offsetHeight]));
  const before = await geometry();
  await page.locator('#shuffle').press('Space');
  assert.notDeepEqual(await geometry(), before, 'Shuffle did not resize the colour planes');
  await checkLayout(page);
  for (const id of ['course', 'berlin', 'jaguar']) {
    const plane = page.locator('a.plane[href="#' + id + '"]');
    await plane.focus();
    assert.ok(await plane.evaluate((el) => el.matches(':focus')), 'Unfocusable plane ' + id);
    await page.keyboard.press('Enter');
    const project = page.locator('details#' + id);
    await page.waitForFunction((id) => {
      const el = document.getElementById(id);
      return el.open && (el.matches(':focus') || el.querySelector(':scope > summary:focus'));
    }, id);
    await checkLayout(page);
    const summary = project.locator('summary');
    await summary.press('Enter');
    assert.equal(await project.evaluate((el) => el.open), false, 'Could not close ' + id);
    await summary.press('Space');
    assert.equal(await project.evaluate((el) => el.open), true, 'Could not reopen ' + id);
    await checkLayout(page);
  }
}

async function main() {
  const { projects } = await import('../src/data/portfolio.ts');
  const required = projects.map((item) => item.url);
  required.push(
    'https://voxel51.com/blog/import-kaggle-datasets-into-fiftyone-and-publish-to-hugging-face-hub',
    'https://digital-spaceti.me/2017/10/10/boxCounting.html',
  );
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      acceptDownloads: false,
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort(),
    );
    for (const width of [320, 390, 768, 1024, 1440]) {
      await checkHomepage(page, width, required);
      assert.deepEqual(errors, [], 'Browser errors');
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(new URL('/?portrait=off#course', base).href);
    await page.locator('details#course[open]').waitFor();
    assert.ok(await page.locator('.portrait').isVisible());
    assert.equal(
      await page.locator('.portrait').evaluate((img) => getComputedStyle(img).filter),
      'none',
    );
    assert.deepEqual(errors, [], 'Browser errors');
    console.log('Full-colour portrait, keyboard navigation, reduced motion and project links passed.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
