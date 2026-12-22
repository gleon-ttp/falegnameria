# Ballico S.r.l., landing page

Landing page per la falegnameria Ballico (Zanè, VI). Vite e Lenis, nessun 3D calcolato sul dispositivo.

    npm install
    npm run dev      # sviluppo
    npm run build    # sito statico in docs/, pubblicato da GitHub Pages: rifarlo e committarlo a ogni modifica

## Come funziona
Lo scroll fa scorrere un piano sequenza già renderizzato con Blender (Cycles): un blocco di tavole piallate si apre, ci si passa in mezzo, si arriva all'armadio.
- `src/film.js` scarica e mostra i fotogrammi (`public/film/o` orizzontali, `public/film/v` verticali)
- `src/main.js` testi, scelta di mobile e legno, stanze, metodo, richiesta
- `public/film/*/arm_*.webp`, `com_*.webp` armadio e comodino nei cinque legni
- `render/` la scena: `prep.py` e `testate.py` preparano i materiali, `scena.py` costruisce tutto, `film.py o|v film|fermi` renderizza, `tinta.py` corregge ciliegio e noce, `monta.py` produce i fotogrammi per il computer e `video.py` il video per telefoni e tablet (`src/viaggio.js`); `ritorno.sh` ricava da quel video quello al contrario

## Prima di andare online
- `src/config.js`: telefono ed email sono provvisori, indirizzo da confermare.
- `public/foto/`: foto di esempio da Unsplash, da sostituire con lavori veri (stessi nomi file).
- Testi in `index.html` e `src/main.js`: far confermare servizi, legni e fasi di lavoro.
- Il modulo prepara una email (mailto): per l'invio diretto serve un servizio di posta.

## Crediti
- Legni, intonaco, pavimento, poltrona, pianta, vaso, libri: Poly Haven (CC0).
- Stanze: Unsplash.
