import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://digital-spaceti.me',
  output: 'static',
  build: { inlineStylesheets: 'always', assets: 'astro-assets' },
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
