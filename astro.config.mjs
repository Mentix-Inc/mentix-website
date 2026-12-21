import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://mentix.ai/',
  integrations: [react()],
  devToolbar: { enabled: false },
  server: { port: 4400, host: '127.0.0.1' },
  build: { outDir: './dist' },
});
