import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: { outDir: '../backend/dist/ui', emptyOutDir: true, license: true },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
});
