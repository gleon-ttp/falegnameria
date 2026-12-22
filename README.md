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
- `src/three/stage.js` luci, camera, scroll, passaggio dal capannone alla stanza dentro l'armadio
- `src/three/wood.js` i cinque legni: foto vere proiettate lungo la fibra di ogni tavola
- `src/three/log.js` tronco, taglio a mano e segagione
- `src/three/factory.js` segatrice, cataste, pantografo, abiti
- `src/three/room.js` la stanza del configuratore
- `src/three/furniture.js` armadio, tavolo, libreria, comodino come elenchi di tavole parametriche
- `src/three/boards.js` animazione delle tavole

## Crediti
- `public/tex/`: legni, corteccia, pavimenti e ambienti HDR di Poly Haven (CC0), colori dei legni ritoccati per la finitura a olio.
- `public/foto/`: Unsplash.
- Il capannone e le macchine sono una ricostruzione generica: da sostituire o adattare con foto vere dell'officina.
