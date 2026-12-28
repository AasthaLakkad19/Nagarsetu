import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// The proxy makes the browser talk to the API on the same origin, so login cookies just work (no CORS setup needed in dev).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5000', '/uploads': 'http://localhost:5000' } }
});
