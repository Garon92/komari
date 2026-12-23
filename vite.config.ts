import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { g92NotFoundPage, g92Pwa } from './src/kit/pwa.ts';

export default defineConfig({
  base: '/komari/',
  server: { port: 5176, strictPort: true },
  preview: { port: 5176, strictPort: true },
  build: { target: 'es2022', sourcemap: false },
  plugins: [
    VitePWA(
      g92Pwa('komari', {
        description: 'Noční komiks s plácačkou: vyžeň komáry a hlavně nevzbuď tátu.',
        themeColor: '#1d1740',
        backgroundColor: '#1d1740',
        maxFileSizeMB: 3,
      }),
    ),
    g92NotFoundPage('komari'),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // how a sleepy bot fares – run with `SLOW=1 npx vitest run tests/balance.slow.test.ts`
    exclude: process.env.SLOW ? [] : ['tests/**/*.slow.test.ts'],
  },
});
