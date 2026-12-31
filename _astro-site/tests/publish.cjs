// Run on the final Jekyll output, including the copied Astro homepage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../../_site'));
const files = fs
  .readdirSync(root, { recursive: true })
  .filter((f) => fs.statSync(path.join(root, f)).isFile());
const pages = files.filter((f) => f.endsWith('.html'));
const allowedPDFs = new Set(['CV.pdf', 'AntonioRuedaToicen.pdf']);
const unexpected = files.filter(
  (f) =>
    (/\.pdf$/i.test(f) && !allowedPDFs.has(f)) ||
    /(?:\.php|\.env|\.Rhistory|~)$/i.test(f) ||
    /(^|\/)(?:\.git|\.private|node_modules|_astro-site|vendor)(?:\/|$)/.test(f),
);
assert.deepEqual(unexpected, [], 'Review these files before publishing');
assert.ok(pages.includes('index.html') && pages.includes('archive/index.html'));

async function checkPages(browser) {
  const page = await browser.newPage({ javaScriptEnabled: false });
  // Inspect the built HTML without loading any subresources or following redirects.
  await page.route('**/*', (route) => route.abort());
  for (const file of pages) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const issues = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const errors = [];
      const policy = doc.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content || '';
      const directives = policy.split(';').map((part) => part.trim());
      for (const rule of [
        "default-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "object-src 'none'",
      ]) {
        if (!directives.includes(rule)) errors.push(rule);
      }
      if (!policy.includes('script-src ') || /unsafe-inline|unsafe-eval/.test(policy))
        errors.push('script policy');
      for (const el of doc.querySelectorAll('script[src], link[rel="stylesheet"]')) {
        const url = el.getAttribute('src') ?? el.getAttribute('href');
        if (!url || !/^\/(?!\/)/.test(url)) errors.push('non-local script or stylesheet');
      }
      for (const el of doc.querySelectorAll('[src], [href]')) {
        const url = el.getAttribute('src') ?? el.getAttribute('href');
        if (/^(?:http:|\/\/|javascript:)|[?&](?:pwd|access_token)=/i.test(url))
          errors.push('unsafe URL');
      }
      for (const frame of doc.querySelectorAll('iframe')) {
        if (!frame.hasAttribute('sandbox') || frame.referrerPolicy !== 'no-referrer')
          errors.push('unrestricted embed');
      }
      return errors;
    }, source);
    assert.deepEqual(issues, [], file);
  }
  console.log(`Checked ${files.length} output files and ${pages.length} page policies.`);
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await checkPages(browser);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
