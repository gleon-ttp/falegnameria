import { defineConfig } from 'vite';
// percorsi relativi: il sito funziona anche dentro una sottocartella
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 800 } });
