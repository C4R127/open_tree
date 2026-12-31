import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Rutas relativas: la carpeta dist funciona en cualquier dirección o subcarpeta.
  base: './',
  plugins: [react(), tailwindcss()],
  test: { include: ['pruebas/**/*.test.ts'] },
});
