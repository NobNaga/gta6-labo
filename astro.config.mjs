import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkMaps from './scripts/remark-maps.mjs';

export default defineConfig({
  markdown: { remarkPlugins: [remarkMaps] },
  integrations: [sitemap({
    filter: url => !/^\/(ja|en)\/(saved|search)\/?$/.test(new URL(url).pathname),
  })],
  site: 'https://gta6labo.com',
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
    routing: { prefixDefaultLocale: true },
  },
});
