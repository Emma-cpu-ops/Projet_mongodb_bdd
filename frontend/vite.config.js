import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le proxy redirige /api vers le backend Express (port 3000 par défaut).
// Ainsi, aucun problème de CORS en développement.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
