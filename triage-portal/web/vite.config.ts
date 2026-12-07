import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const api = process.env.TRIAGE_API || 'http://localhost:3002';
const proxy = { '/api': { target: api, changeOrigin: true } };

export default defineConfig({
  plugins: [react()],
  server: { port: 3003, host: true, proxy },
  preview: { port: 3003, host: true, proxy },
});
