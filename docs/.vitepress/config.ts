import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'chile-utils',
  description:
    'Chilean utilities for TypeScript: RUT, CLP/UF/UTM, feriados and territorial codes, with Angular and NestJS adapters.',
  base: '/chile-utils/',
  lang: 'en',
  cleanUrls: true,
  lastUpdated: true,
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Core', link: '/core/rut' },
      { text: 'Angular', link: '/angular/' },
      { text: 'NestJS', link: '/nestjs/' },
      { text: 'Sources', link: '/guide/sources' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Design principles', link: '/guide/design' },
          { text: 'Data sources', link: '/guide/sources' },
          { text: 'Resumen en español', link: '/guide/es' },
        ],
      },
      {
        text: 'Core · @planofocal/chile-utils',
        items: [
          { text: 'RUT', link: '/core/rut' },
          { text: 'Moneda (CLP, UF, UTM)', link: '/core/moneda' },
          { text: 'Feriados', link: '/core/feriados' },
          { text: 'Territorio', link: '/core/territorio' },
        ],
      },
      { text: 'Angular · @planofocal/ngx-chile', items: [{ text: 'Overview', link: '/angular/' }] },
      {
        text: 'NestJS · @planofocal/nestjs-chile',
        items: [{ text: 'Overview', link: '/nestjs/' }],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/marcorojas24/chile-utils' }],
    editLink: {
      pattern: 'https://github.com/marcorojas24/chile-utils/edit/main/docs/:path',
    },
    search: { provider: 'local' },
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Data: SUBDERE, BCN LeyChile, Dirección del Trabajo, CMF.',
    },
  },
});
