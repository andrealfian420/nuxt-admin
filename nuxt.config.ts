import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2026-01-18',

  future: {
    compatibilityVersion: 4,
  },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  modules: [
    '@nuxt/icon',
    '@nuxt/ui',
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt',
  ],

  // temporary disable colormode, for future darkmode config
  ui: {
    colorMode: false,
  },

  routeRules: {
    '/admin/**': { ssr: false }, // all admin routes rendered with SPA mode
  },

  nitro: {
    experimental: {
      tasks: true, // enable scheduled tasks (cronjobs) — for future use
    },
    rollupConfig: {
      // Prevent Nitro from bundling Prisma — must be loaded as external
      external: ['@prisma/client', '.prisma/client'],
    },
  },
});
