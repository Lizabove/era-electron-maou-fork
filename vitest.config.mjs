import path from 'node:path';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    environment: 'node',
    setupFiles: ['./vitest.setup.js'],
    include: [
      'src/**/*.{test,spec}.js',
      'webpack-plugin/**/*.{test,spec}.js',
    ],
    exclude: [
      '**/node_modules/**',
      'example/**',
      'dist_electron/**',
    ],
  },
});
