import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://alexwhite.com.au',
  build: { inlineStylesheets: 'always', assets: 'assets' },
  devToolbar: { enabled: false },
});
