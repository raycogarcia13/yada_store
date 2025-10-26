import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: 'public',
  server: {
    port: 3050,
    open: '/views/login.html', // Open login page by default
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'public/views/login.html'),
        products: resolve(__dirname, 'public/views/products.html'),
        // Add other HTML files as needed
      },
    },
  },
});
