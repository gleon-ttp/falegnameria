# Ballico S.r.l., landing page

Landing page 3D interattiva per la falegnameria Ballico (Zanè, VI). Vite, three.js, Lenis.

    npm install
    npm run dev      # sviluppo
    npm run build    # sito statico in docs/, pubblicato da GitHub Pages: rifarlo e committarlo a ogni modifica

## Prima di andare online
- `src/config.js`: telefono ed email sono provvisori, indirizzo da confermare.
- `public/foto/`: foto di esempio da Unsplash, da sostituire con lavori veri (stessi nomi file).
- Testi in `index.html` e `src/main.js`: far confermare servizi, legni e fasi di lavoro.
- Il modulo prepara una email (mailto): per l'invio diretto serve un servizio di posta.

## Struttura
- `src/three/wood.js` legno calcolato nel volume: ogni taglio mostra la venatura giusta
- `src/three/log.js` tronco e taglio geometrico
- `src/three/furniture.js` mobili come elenchi di tavole parametriche
- `src/three/boards.js` animazione delle tavole
- `src/three/stage.js` luci, camera, scroll
