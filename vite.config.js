import { defineConfig } from 'vite';
// percorsi relativi: il sito funziona anche in una sottocartella. docs/ è la cartella pubblicata da GitHub Pages
export default defineConfig({ base: './', build: { outDir: 'docs', chunkSizeWarningLimit: 800 } });
