import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Built as a single self-contained HTML file: the app has no backend, and
 * shipping one file means it can be opened from disk, hosted anywhere static,
 * or published as an artifact without a CDN in the loop.
 */
export default defineConfig({
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 4000,
reportCompressedSize: false,
  },
});
