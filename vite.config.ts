/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import autoprefixer from 'autoprefixer';
import tailwindcss from 'tailwindcss';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Resolve configs relative to this file so the dev server works from any cwd.
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));


export default defineConfig({
  root: here('.'),
  base: './', // relative asset URLs so dist/ also works as a published artifact
  plugins: [react()],
  build: { outDir: 'dist' },
  resolve: {
    alias: [],
  },
  css: {
    postcss: { plugins: [tailwindcss({ config: here('./tailwind.config.js') }), autoprefixer()] },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
