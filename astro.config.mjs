import { defineConfig } from 'astro/config';

// Russian lives at the root (/), English under /en/ - same URL scheme as the live site.
// SITE_URL / BASE_PATH let the same code deploy to the real domain (defaults) or to a
// subfolder such as GitHub Pages (https://<user>.github.io/<repo>/).
const site = process.env.SITE_URL || 'https://flyo405.com';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  // 'class' lets page styles reach the components they pass a class to (scribbles, cards, windows)
  scopedStyleStrategy: 'class',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
});
