// Start the local preview separately, then run node tests/hybrid.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = new URL(process.env.PREVIEW_URL || 'http://127.0.0.1:4372');

async function checkLayout(page) {
  const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(excess <= 0, 'Horizontal overflow of ' + excess + 'px at ' + page.url());
}

async function checkComposition(page, projects) {
  const seen = new Set();
  let previous;
  for (let turn = 0; turn <= projects.length; turn++) {
    if (turn) await page.locator('#shuffle').press('Space');
    const blocks = await page.locator('a.plane').evaluateAll((links) =>
      links.map((link) => {
        const row = document.getElementById(link.hash.slice(1));
        const label = link.querySelector('span');
        const rect = label.getBoundingClientRect();
        const tile = link.getBoundingClientRect();
        return {
          id: row.id,
          name: link.getAttribute('aria-label'),
          label: label.textContent.trim(),
          fits:
            link.scrollWidth <= link.clientWidth &&
            link.scrollHeight <= link.clientHeight &&
            label.scrollWidth <= label.clientWidth &&
            rect.left >= tile.left &&
            rect.right <= tile.right &&
            rect.top >= tile.top &&
            rect.bottom <= tile.bottom,
          color: getComputedStyle(link).backgroundColor,
          marker: getComputedStyle(row.querySelector('.marker')).backgroundColor,
          geometry: [link.offsetWidth, link.offsetHeight],
        };
      }),
    );
    assert.equal(new Set(blocks.map((block) => block.id)).size, 3);
    assert.equal(new Set(blocks.map((block) => block.color)).size, 3);
    for (const block of blocks) {
      const project = projects.find((item) => item.id === block.id);
      if (block.id === 'course') {
        assert.equal(block.label, 'Practical Computer Vision MOOC');
        assert.equal(block.name, block.label);
      }
      assert.equal(block.label, project.shortTitle);
      assert.ok(block.name.startsWith(block.label));
      assert.ok(block.name.includes(project.title));
      assert.ok(block.fits, 'Clipped block label: ' + block.label);
      assert.equal(block.color, block.marker);
      seen.add(block.id + block.color);
      if (previous) assert.notEqual(block.id, previous.find((item) => item.color === block.color).id);
    }
    if (previous) {
      assert.ok(blocks.some((block) => !previous.some((item) => item.id === block.id)));
      assert.notDeepEqual(
        blocks.map((block) => block.geometry),
        previous.map((block) => block.geometry),
      );
      assert.equal(await page.locator('#shuffle:focus').count(), 1);
      const notice = await page.locator('#status').textContent();
      assert.ok(
        blocks.every((block) => notice.includes(projects.find((item) => item.id === block.id).title)),
      );
    }
    previous = blocks;
  }
  assert.equal(seen.size, projects.length * 3);
  await page.locator('#shuffle').press('Space');

  const visibleLabels = page.locator('.plane span:visible');
  assert.equal(await visibleLabels.count(), 0, 'Project labels should start hidden');
  for (const plane of await page.locator('a.plane').all()) {
    await plane.hover();
    assert.equal(await visibleLabels.count(), 1);
    assert.ok(await plane.locator('span').isVisible());
    await page.mouse.move(0, 0);
    assert.equal(await visibleLabels.count(), 0, 'Project label remained after hover');
  }
  await page.locator('#shuffle').press('Shift+Tab');
  assert.ok(await page.locator('.plane:focus-visible span').isVisible());
  await page.keyboard.press('Tab');
  assert.equal(await visibleLabels.count(), 0);
}

async function checkHomepage(page, width, required, projects) {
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
  assert.equal(await page.locator('header img, header a[href="#top"]').count(), 0);
  assert.deepEqual(await page.locator('header nav a').allInnerTexts(), ['Projects', 'Writing']);
  assert.deepEqual(
    await page.locator('main > section').evaluateAll((sections) => sections.map((section) => section.id)),
    ['projects', 'writing', 'papers', 'hackathons'],
  );
  assert.equal(await page.locator('.opening + #projects').count(), 1);
  assert.equal(await page.getByRole('heading', { name: 'About', exact: true }).count(), 0);
  const intro = page.locator('.opening > .intro#about');
  assert.equal(await intro.locator('h1').count(), 1);
  assert.equal(await intro.locator('.portrait').count(), 1);
  assert.equal(await page.locator('.social').count(), 1);
  assert.deepEqual(await intro.locator('.social a').allInnerTexts(), ['GitHub', 'Scholar', 'LinkedIn']);
  assert.deepEqual(await intro.locator('p').allInnerTexts(), [
    'I am an AI Researcher (PhD Candidate at Hasso Plattner Institute). I work in representation learning and its applications.',
    'At NVIDIA, I am Senior Developer Relations Manager focusing on Data Science and Agentic AI in EMEA.',
    'All opinions here are my own.',
  ]);
  assert.equal(await page.locator('#writing .archive-link').getAttribute('href'), '/archive/');
  const events = page.getByRole('region', { name: 'Hackathons' }).getByRole('link');
  assert.deepEqual(
    await events.evaluateAll((links) => links.map((link) => [
      link.querySelector('time').dateTime,
      link.querySelector('.entry-title').innerText,
      link.querySelector('.event-role').innerText,
      link.href,
    ])),
    [
      ['2026-10-18', 'Nebius Build Week Hackathon', 'Organizer · Nebius & NVIDIA',
        'https://www.picdrop.com/maxiwert/cUSocc2zUA'],
      ['2025-08-01', 'Food Waste Estimation Hackathon', 'Organizer · Voxel51 & HPI',
        'https://voxel51.com/events/food-waste-estimation-hackathon-computer-vision-for-sustainability-1-august-2025'],
    ],
  );
  assert.equal(await events.locator('.event-role:visible').count(), 2);
  assert.deepEqual(await events.locator('.source:visible').allInnerTexts(), ['Photos', 'Event page']);
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://digital-spaceti.me/',
  );
  assert.equal(await page.locator('link[type="application/rss+xml"]').getAttribute('href'), '/feed.xml');
  assert.equal(await page.locator('meta[name="robots"][content*="noindex"]').count(), 0);
  assert.deepEqual(info.expanded, ['course'], 'The first project should start open');
  const rows = page.locator('#projects details');
  assert.deepEqual(
    await rows.evaluateAll((items) => items.map((item) => [item.id, item.dataset.color])),
    [
      ['course', 'red'],
      ['berlin', 'blue'],
      ['jaguar', 'yellow'],
      ['clip', 'ink'],
    ],
  );
  const first = rows.first();
  assert.equal(await first.locator('h3').innerText(), 'Practical Computer Vision MOOC');
  assert.equal((await first.locator('.category').textContent()).trim(), 'openHPI / Online Course');
  assert.equal(await page.locator('.plane[data-color="red"]').getAttribute('href'), '#course');
  assert.equal(await page.locator('.plane[data-color="blue"]').getAttribute('href'), '#berlin');
  assert.equal(await page.locator('.plane[data-color="yellow"]').getAttribute('href'), '#jaguar');
  const credit = page.locator('footer .credit');
  assert.deepEqual((await credit.innerText()).split('\n'), [
    'Jaguar photograph by Bart van Dorp, CC BY 2.0.',
    'Procedural variant of Piet Mondrian’s Composition with Red, Blue and Yellow.',
  ]);
  assert.equal(
    await credit.getByRole('link', { name: 'Composition with Red, Blue and Yellow' }).getAttribute('href'),
    'https://en.wikipedia.org/wiki/Composition_with_Red,_Blue_and_Yellow',
  );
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

  await checkComposition(page, projects);
  const bootcamp = page.locator(
    '#course .actions a[href="https://github.com/andandandand/practical-computer-vision"]',
  );
  assert.equal(await bootcamp.count(), 1);
  assert.ok(await bootcamp.isVisible());
  assert.ok(await first.locator('.actions').evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.deepEqual(await first.locator('.actions a').allInnerTexts(), [
    'Open course',
    'YouTube Playlist',
    'Computer Vision Bootcamp repository',
  ]);
  const playlist = first.getByRole('link', { name: 'YouTube Playlist', exact: true });
  assert.ok(await playlist.isVisible(), 'The MOOC should link to the YouTube playlist');
  assert.equal(
    await playlist.getAttribute('href'),
    'https://youtube.com/playlist?list=PLf-F6yXx9sp9YgRLzuegQWxA71XD13tVH&si=BrlNOMEYuaNnuYIZ',
  );
  await checkLayout(page);
  const linked = await page
    .locator('a.plane')
    .evaluateAll((links) => links.map((link) => link.hash.slice(1)));
  for (const id of linked) {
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
    await page.exposeFunction('reportPolicyError', (rule) => errors.push(rule));
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) => {
        window.reportPolicyError(event.effectiveDirective);
      });
    });
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort(),
    );
    for (const width of [320, 390, 711, 768, 1024, 1062, 1440]) {
      await checkHomepage(page, width, required, projects);
      assert.deepEqual(errors, [], 'Browser errors');
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(new URL('/?portrait=off#jaguar', base).href);
    await page.locator('details#jaguar[open]').waitFor();
    const jaguarLink = page.locator('#jaguar .actions a').first();
    assert.equal(await jaguarLink.getAttribute('href'), 'https://jaguaridentification.github.io/');
    assert.equal((await jaguarLink.innerText()).trim(), 'Visit project website');
    assert.ok(await page.locator('.portrait').isVisible());
    assert.equal(
      await page.locator('.portrait').evaluate((img) => getComputedStyle(img).filter),
      'none',
    );
    assert.deepEqual(errors, [], 'Browser errors');
    console.log(
      'Header, About, portrait, shuffled project links, keyboard controls and reduced motion passed.',
    );
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
