import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

// Tauri dev sunucusu sabit port bekler (src-tauri/tauri.conf.json -> devUrl).
export default defineConfig({
  plugins: [preact()],
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  build: { target: 'es2022', sourcemap: false },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
