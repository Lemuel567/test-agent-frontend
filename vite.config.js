import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// While developing, requests to /api go to the backend. The browser then sees one site, just like in production.
const backend = process.env.BACKEND_URL ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, proxy: { '/api': backend } },
  build: { target: 'baseline-widely-available', sourcemap: false },
});
