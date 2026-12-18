import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://gta6labo.com',
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
    routing: { prefixDefaultLocale: true },
  },
});
