import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: '/luna-painel/vertical/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-vertical-static-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist-vertical');
          const srcVertical = path.resolve(__dirname, 'src/vertical');
          const srcAssets = path.resolve(__dirname, 'src/assets/images');
          const distImages = path.resolve(distDir, 'imagens');
          if (!fs.existsSync(distDir)) {
            return;
          }
          for (const arquivo of ['index.html', 'luna-vertical.webmanifest']) {
            const origem = path.resolve(srcVertical, arquivo);
            if (fs.existsSync(origem)) {
              fs.copyFileSync(origem, path.resolve(distDir, arquivo));
            }
          }
          if (fs.existsSync(srcAssets)) {
            fs.mkdirSync(distImages, {recursive: true});
            fs.cpSync(srcAssets, distImages, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      outDir: 'dist-vertical',
      emptyOutDir: true,
      cssCodeSplit: false,
      rollupOptions: {
        input: path.resolve(__dirname, 'src/vertical/main.tsx'),
        preserveEntrySignatures: 'exports-only',
        output: {
          format: 'es',
          entryFileNames: 'luna-vertical.js',
          chunkFileNames: 'chunks/[name]-[hash].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return 'luna-vertical.css';
            }
            return 'assets/[name]-[hash][extname]';
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
