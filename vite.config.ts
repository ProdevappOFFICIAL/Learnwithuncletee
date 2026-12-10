import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import path from 'node:path';
import { defineConfig } from 'vite';
import vike from 'vike/plugin';
import { vercel } from 'vite-plugin-vercel/vite';

// On Vercel the adapter emits the Build Output API bundle. It is skipped for
// ordinary local builds: @vercel/nft tracing can take extremely long on
// Windows and is not needed to type-check or preview the SSR app.
const useVercel = Boolean(process.env.VERCEL || process.env.BUILD_VERCEL);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), vike(), useVercel ? vercel() : null],
  resolve: {
    alias: {
      '@': path.resolve('./src'),
    },
  },
  server: {
    // Same-origin dev: with VITE_API_URL=/api in .env.local, auth cookies
    // never cross ports and just work (avoids all SameSite/Secure issues).
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
    },
  },
});
