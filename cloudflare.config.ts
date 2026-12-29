import { defineConfig } from 'cf/config';

export default defineConfig({
  accountId: '35bdd3482fea719ba663f91755de2b31',
  worker: {
    name: 'pendie',
    compatibilityDate: '2026-12-17',
    domains: ['pendie.trejodev.com'],
    workersDev: false,
    assets: {
      // Angular handles the routes, so a reload on /tabs/today must get index.html
      notFoundHandling: 'single-page-application',
    },
  },
});
