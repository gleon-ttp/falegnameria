# Una scena per un mestiere nuovo

Copiare `scena_piscina.py` e tenere la struttura: `DURATA`, `PROVINI`, `costruisci(sc, lato)`, `posa(sc, t, lato)`. `posa` dipende solo da `t`: così ogni fotogramma si calcola da solo e il lavoro si divide e si riprende.
`scena_piscina.py` è una prova di funzionamento: acqua e mosaico sono buoni, giardino e muro sono segnaposto da rifare. Le texture dell'esempio (in `tex/`, da Poly Haven 2k): `cielo.hdr` = `kloofendal_48d_partly_cloudy_puresky`, `pietra_*` = `grey_stone_path`, `prato_*` = `leafy_grass` (secca: si passa la tinta verde).

## Che cosa rende vero un oggetto
- **Misure reali in metri** e proporzioni prese dalle foto.
- **Spigoli smussati** di 1-4 mm: quelli a coltello sembrano subito finti.
- **Texture grandi**: 4K, 8K per ciò che riempie lo schermo. A 1440p una 2K vicina alla camera si vede sfocata.
- **Venatura o posa giusta**: fibra nel verso del pezzo, fughe allineate, mai la stessa macchia ripetuta. Controllare tutte le facce: quelle di lato si stirano.
- **Imperfezioni**: colore e lucidità che variano, qualche oggetto intorno, un'ombra morbida.
- **Una luce principale di lato**, un riempimento debole, un filo di luce dietro. La luce tutta frontale appiattisce.
- **Profondità di campo** leggera: diaframma 8-11.

## Indirizzi dei materiali
`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/<1k|2k|4k|8k>/<nome>/<nome>_<diff|rough|nor_gl|disp>_<res>.jpg`
`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/<nome>_2k.hdr`; modelli con `render/falegnameria/mod.py <nome>`. Se un nome dà 404 non esiste: cercarne un altro, non insistere.

## Movimento
- Un solo piano sequenza, sempre avanti; mai fermarsi di colpo: `tra(t, a, b)` parte e arriva dolce.
- La camera non deve attraversare gli oggetti: controllare i provini a metà dei passaggi stretti.
- Le cose si aprono prima che esca ciò che contengono (cassetti dopo le ante).
- Il nome: grande quando arriva, poi posato e leggibile sul prodotto, senza coprirlo e senza uscire dallo schermo del telefono.
- Verticale: inquadratura propria, non un ritaglio dell'orizzontale.

## Riprese vere dentro il film
Per 2-3 passaggi di lavorazione, da Pexels in 4K, 0,6-0,9 s l'uno, incorniciati da qualcosa di 3D in primo piano che getta ombra e prende luce dalla ripresa: `render/falegnameria/spot4.py` (`componi`, `trucioli`, `davanti`) e le sagome di `maschere4.py`. Stessa tinta calda del film, marchi cancellati.
