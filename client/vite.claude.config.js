// Builds NutriMetric as a page that runs inside Claude, with no server: npm run build:claude
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  mode: 'claude',
  root: here('./claude'),
  publicDir: here('./public'),
  base: './',
  plugins: [react()],
  define: { 'process.env': {} },
  resolve: {
    dedupe: ['react', 'react-dom', 'react-router-dom'],
    alias: [
      { find: 'express', replacement: here('./claude/express.js') },
      { find: /^.*\/db\/index\.js$/, replacement: here('./claude/db.js') },
      { find: /^.*\/middleware\/auth\.js$/, replacement: here('./claude/auth.js') },
      { find: /^.*\/utils\/readReceipt\.js$/, replacement: here('./claude/readReceipt.js') },
    ],
  },
  build: {
    outDir: here('./dist-claude'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: { inlineDynamicImports: true, entryFileNames: 'app.js', assetFileNames: 'app[extname]' },
    },
  },
});
