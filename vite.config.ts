import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { g92NotFoundPage, g92Pwa, g92Renew } from './src/kit/pwa.ts';

export default defineConfig({
  base: '/komari/',
  server: { port: 5176, strictPort: true },
  preview: { port: 5176, strictPort: true },
  build: { target: 'es2022', sourcemap: false },
  plugins: [
    VitePWA(
      g92Pwa('komari', {
        themeColor: '#1d1740',
        backgroundColor: '#1d1740',
        maxFileSizeMB: 3,
        renew: true,
      }),
    ),
    g92Renew(),
    g92NotFoundPage('komari'),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // the build server is much slower than a computer on a desk
    testTimeout: 60_000,
  },
});
