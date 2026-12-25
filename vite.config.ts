import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/christmas-2026/',
  plugins: [react()],
  build: {
    target: 'esnext',
  },
});
