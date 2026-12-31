// Run against the combined Jekyll site.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const origin = new URL(process.argv[2] || 'http://127.0.0.1:4000').origin;

async function checkBlog(browser) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 720 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  const retired = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.exposeFunction('reportPolicyError', (rule) => errors.push(rule));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      window.reportPolicyError(event.effectiveDirective);
    });
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (/\/(jquery|bootstrap)([.-][^/]*)?\.(js|css)$/i.test(url.pathname)) retired.push(url.href);
    return url.origin === origin ? route.continue() : route.abort();
  });

  const archive = await page.goto(origin + '/archive/');
  assert.equal(archive.status(), 200);
  assert.deepEqual(retired, [], 'Blog loaded a retired library');
  assert.equal(await page.evaluate(() => 'jQuery' in window || 'bootstrap' in window), false);
  const toggle = page.getByRole('button', { name: 'Toggle navigation', includeHidden: true });
  const home = page.locator('nav a', { hasText: /^Home$/i });
  assert.ok(await toggle.isVisible());
  assert.ok(await home.isHidden());
  await toggle.press('Enter');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  assert.ok(await home.isVisible());
  await home.press('Escape');
  assert.ok(await home.isHidden());
  assert.ok(await toggle.evaluate((button) => button === document.activeElement));
  await toggle.click();
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');

  await page.setViewportSize({ width: 1440, height: 720 });
  assert.ok(await toggle.isHidden());
  assert.ok(await home.isVisible());
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForFunction(() => document.querySelector('nav').getBoundingClientRect().bottom <= 0);
  await page.evaluate(() => window.scrollTo(0, 250));
  await page.waitForFunction(() => document.querySelector('nav').getBoundingClientRect().top >= 0);

  await page.setViewportSize({ width: 320, height: 720 });
  assert.ok(await home.isHidden());
  const post = page.locator('.post-preview a[href*="boxCounting"]');
  const postURL = new URL(await post.getAttribute('href'), origin);
  await post.click();
  await page.waitForURL(postURL.href);
  await page.locator('article').waitFor();
  const image = page.locator('article img').first();
  assert.ok(
    await image.evaluate((img) => {
      const rect = img.getBoundingClientRect();
      return rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth;
    }),
  );
  for (const direction of ['previous', 'next']) {
    const link = page.locator('.pager .' + direction + ' a');
    await link.waitFor({ state: 'visible' });
    assert.ok(await link.getAttribute('title'));
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const previous = page.locator('.pager .previous a');
  const destination = await previous.getAttribute('href');
  await previous.click();
  await page.waitForURL(new URL(destination, origin).href);
  await page.locator('article').waitFor();
  await page.locator('article math').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // The navigation should still work when the theme script can't load.
  await page.route('**/js/clean-blog*.js*', (route) => route.abort());
  await page.goto(origin + '/page2/');
  assert.ok(await toggle.isHidden());
  assert.ok(await home.isVisible());
  assert.ok(await page.locator('.pager a[href="/archive/"]').isVisible());
  assert.deepEqual(errors, []);
  assert.deepEqual(retired, []);
  console.log('Blog dependencies, mobile menu, scrolling, and post navigation passed.');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await checkBlog(browser);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
