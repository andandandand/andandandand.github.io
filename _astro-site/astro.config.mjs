import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://digital-spaceti.me',
  output: 'static',
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "object-src 'none'",
        "img-src 'self'",
        "font-src 'self'",
      ],
    },
  },
  build: { inlineStylesheets: 'always', assets: 'astro-assets' },
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
