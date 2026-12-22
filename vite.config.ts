import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const allowedHosts = (process.env.VITE_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Tesseract appends the model filename to its language directory.
        assetFileNames: ({ names }) =>
          names.includes('eng.traineddata.gz')
            ? 'assets/ocr/[hash]/[name][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: {
    allowedHosts,
    strictPort: true,
  },
});
