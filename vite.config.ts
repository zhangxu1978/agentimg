import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3402,
    proxy: {
      '/api/agnes': {
        target: 'https://apihub.agnes-ai.com',
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/api\/agnes/, ''),
      },
      '/api/sensenova': {
        target: 'https://token.sensenova.cn',
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/api\/sensenova/, ''),
      },
      '/api/minimax': {
        target: 'https://api.minimaxi.com',
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/api\/minimax/, ''),
      },
    },
  },
});
