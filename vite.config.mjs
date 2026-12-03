import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const pages = [
  'index.html',
  'projects.html',
  'insights.html',
  '404.html',
  'compare/index.html',
  'services/certificates-licenses.html',
  'services/china-visit.html',
  'services/customs-clearance.html',
  'services/import-export.html',
  'services/logo-design.html',
  'services/manufacturing.html',
  'services/market-research.html',
  'services/project-development.html',
  'services/quality-inspection.html',
  'services/warehousing-china.html'
];

const staticFiles = [
  '404.js',
  'script.js',
  'motion.js',
  'compare/compare.js',
  'projects.js',
  'insights.js',
  'services/service-language.js'
];

export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(pages.map((page) => [page.replace(/\.html$/, ''), resolve(page)]))
    }
  },
  plugins: [{
    name: 'copy-static-site-files',
    closeBundle() {
      mkdirSync(resolve('dist'), { recursive: true });
      for (const directory of ['assets', 'output']) {
        if (existsSync(resolve(directory))) cpSync(resolve(directory), resolve('dist', directory), { recursive: true });
      }
      for (const file of staticFiles) {
        if (existsSync(resolve(file))) {
          const destination = resolve('dist', file);
          mkdirSync(resolve(destination, '..'), { recursive: true });
          cpSync(resolve(file), destination);
        }
      }
    }
  }]
});
