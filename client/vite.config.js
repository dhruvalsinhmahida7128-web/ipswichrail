import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development, /api calls are proxied to the Express server on :4000.
// In production, Express serves this built app and the API from one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:4000' },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
  },
});
