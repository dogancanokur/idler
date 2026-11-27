import { defineConfig, type Plugin } from 'vitest/config';
import preact from '@preact/preset-vite';
import { generateManifest } from './scripts/gen-asset-manifest.mjs';

/** Dev sunucusu çalışırken public/assets değişirse manifest'i yeniden üretir. */
function assetManifest(): Plugin {
  return {
    name: 'idler-asset-manifest',
    configureServer(server) {
      const root = server.config.root;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const onChange = (file: string) => {
        const f = file.replace(/\\/g, '/');
        if (!f.includes('/public/assets/') || f.endsWith('/manifest.json')) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          const n = generateManifest(root);
          server.config.logger.info(`[assets] manifest yenilendi: ${n} dosya`);
          server.ws.send({ type: 'full-reload' });
        }, 200);
      };
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

// Tauri dev sunucusu sabit port bekler (src-tauri/tauri.conf.json -> devUrl).
export default defineConfig({
  plugins: [preact(), assetManifest()],
  base: './',
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 900 },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
