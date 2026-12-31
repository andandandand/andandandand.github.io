# Digital Spacetime

This is the Astro homepage for [Digital Spacetime](https://digital-spaceti.me/). It pairs a Mondrian-inspired composition with expandable projects. GitHub Pages serves the static homepage alongside the existing Jekyll blog.

## Local review

Use Node.js 24.24.0 as pinned in `.nvmrc` or another version supported by the installed Astro release. Run `npm ci`, then `npm run build` and `npm run preview`. For editing with live reload use `npm run dev`.

The [local homepage](http://127.0.0.1:4372/) shows the Google Scholar portrait in its original colour. Updated desktop and mobile captures are in `previews/homepage`.

Hover over a coloured area or focus it with the keyboard to reveal its project name. A click or tap opens the matching project. Shuffle changes the proportions and rotates all four projects through the three areas. The row with the black marker moves into the composition on the next shuffle. Project descriptions and resource links use native HTML disclosures.

## Editing

- Edit the biography in `src/components/Home.astro` and the projects and profile links in `src/data/portfolio.ts`.
- The Markdown entries under `src/content/writing` link to the original tutorials and papers. Add a file with the same fields to list another publication. The schema in `src/content.config.ts` validates the metadata.
- The homepage credits the jaguar photograph. The Archivo license is included in `public/assets`.

## Verification

Run `npm run check` to validate the Astro components. With the built preview running and Chrome installed, `npm test` exercises the portrait before and after hover, keyboard navigation and reduced motion. Run `npm run capture` to refresh the screenshots.

For the blog, run `bundle exec jekyll serve` from the Pages repository root. From the Astro directory, run `node tests/blog.cjs` to check the menu, post navigation, and removal of the legacy libraries. Pass the server URL as an argument if it uses a different port.

After building the combined site with `bundle exec jekyll build`, run `node tests/publish.cjs` from the Astro directory. It reviews the generated HTML policies, external scripts and styles, embedded frames and unexpected public files. Pass a build directory if you used a custom destination. The two CV files are the only PDFs currently intended for publication.

The blog serves fonts locally from the Pages repository’s `fonts/` directory, with their Open Font Licenses. The Latin variable fonts come from `@fontsource-variable/lora` and `@fontsource-variable/open-sans` 6.0.2. The social icons use the WOFF2 font from `font-awesome` 4.3.0. These are static assets. To update them, verify the upstream packages, replace the fonts and licenses, then rebuild the theme with `npx grunt` from the repository root.

## Publishing

The [Pages repository](https://github.com/andandandand/andandandand.github.io) stores this source in `_astro-site/`. From that directory in a checkout, run `npm ci`, `npm run check` and `npm run build`. Review the preview and run the browser checks. Copy the build to the repository root with `cp -R dist/. ../`. Review both source and output changes before committing to `master`. A push to that branch publishes the site.

The root `index.html` must stay free of Jekyll front matter so Pages serves the Astro output directly. Jekyll generates `/archive/`, `/page2/`, the dated posts and `/feed.xml` separately. Those paths are only available on the combined site. Keep the root `CNAME` and existing archive assets in place.
